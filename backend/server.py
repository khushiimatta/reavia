import asyncio
import os
import logging
import hashlib
import secrets
import uuid
from contextlib import suppress
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
import requests
from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, Query, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel
from pydantic import BaseModel, Field, ConfigDict, EmailStr

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
JWT_ALGORITHM = "HS256"

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("user_id", ASCENDING)], name="user_id", unique=True), IndexModel([("email", ASCENDING)], name="email", unique=True)],
    "user_sessions": [IndexModel([("session_token", ASCENDING)], name="session_token", unique=True), IndexModel([("expires_at", ASCENDING)], name="session_ttl", expireAfterSeconds=0)],
    "products": [IndexModel([("product_id", ASCENDING)], name="product_id", unique=True), IndexModel([("slug", ASCENDING)], name="slug", unique=True), IndexModel([("category", ASCENDING)], name="category"), IndexModel([("palette_family", ASCENDING)], name="palette"), IndexModel([("is_new", ASCENDING), ("is_bestseller", ASCENDING), ("is_featured", ASCENDING)], name="flags")],
    "orders": [IndexModel([("order_id", ASCENDING)], name="order_id", unique=True), IndexModel([("user_id", ASCENDING)], name="order_user"), IndexModel([("checkout_id", ASCENDING)], name="order_checkout", unique=True, sparse=True)],
    "carts": [IndexModel([("cart_id", ASCENDING)], name="cart_id", unique=True)],
    "checkout_attempts": [IndexModel([("checkout_id", ASCENDING)], name="checkout_attempt", unique=True)],
    "wishlists": [IndexModel([("user_id", ASCENDING)], name="wish_user", unique=True)],
    "newsletter_subscribers": [IndexModel([("email", ASCENDING)], name="nl_email", unique=True)],
    "reviews": [IndexModel([("product_id", ASCENDING)], name="rev_product")],
    "saved_outfits": [IndexModel([("user_id", ASCENDING)], name="outfit_user")],
    "login_attempts": [IndexModel([("identifier", ASCENDING)], name="la_id")],
    "journal_articles": [IndexModel([("article_id", ASCENDING)], name="article_id", unique=True)],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI()
api_router = APIRouter(prefix="/api")

# ---------------------------------------------------------------- helpers

def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": now_utc() + timedelta(minutes=15), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": now_utc() + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, user_id: str, email: str) -> None:
    response.set_cookie("access_token", create_access_token(user_id, email), httponly=True, secure=True, samesite="none", max_age=900, path="/")
    response.set_cookie("refresh_token", create_refresh_token(user_id), httponly=True, secure=True, samesite="none", max_age=604800, path="/")


def is_admin_email(email: str) -> bool:
    allowed = [e.strip().lower() for e in os.environ.get("ADMIN_EMAILS", "").split(",") if e.strip()]
    return email.lower() in allowed


async def public_user(user_doc: dict) -> dict:
    role = "admin" if user_doc.get("role") == "admin" or is_admin_email(user_doc.get("email", "")) else "customer"
    return {"user_id": user_doc["user_id"], "email": user_doc["email"], "name": user_doc.get("name", ""), "picture": user_doc.get("picture"), "role": role}


async def get_current_user(request: Request) -> dict:
    # 1) Google OAuth session token (cookie or bearer)
    token = request.cookies.get("session_token")
    if token:
        doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
        if doc:
            exp = doc["expires_at"]
            if isinstance(exp, str):
                exp = datetime.fromisoformat(exp)
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if exp > now_utc():
                user = await db.users.find_one({"user_id": doc["user_id"]}, {"_id": 0})
                if user:
                    return await public_user(user)
    # 2) JWT access token
    jwt_token = request.cookies.get("access_token")
    auth = request.headers.get("Authorization", "")
    if not jwt_token and auth.startswith("Bearer "):
        jwt_token = auth[7:]
    if jwt_token:
        try:
            payload = jwt.decode(jwt_token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
            if payload.get("type") == "access":
                user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
                if user:
                    return await public_user(user)
        except jwt.InvalidTokenError:
            pass
    raise HTTPException(status_code=401, detail="Not authenticated")


async def get_admin_user(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ---------------------------------------------------------------- auth models

class RegisterInput(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    name: str = Field(min_length=1, max_length=80)


class LoginInput(BaseModel):
    email: EmailStr
    password: str


# ---------------------------------------------------------------- auth routes

@api_router.post("/auth/register")
async def register(data: RegisterInput, response: Response):
    email = data.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    doc = {"user_id": user_id, "email": email, "name": data.name, "password_hash": hash_password(data.password),
           "role": "admin" if is_admin_email(email) else "customer", "addresses": [], "created_at": now_utc()}
    await db.users.insert_one(doc)
    set_auth_cookies(response, user_id, email)
    return await public_user(doc)


@api_router.post("/auth/login")
async def login(data: LoginInput, request: Request, response: Response):
    email = data.email.lower()
    ident = f"{request.client.host if request.client else 'unknown'}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": ident}, {"_id": 0})
    if attempt and attempt.get("count", 0) >= 5:
        locked_until = attempt.get("locked_until")
        if isinstance(locked_until, datetime):
            if locked_until.tzinfo is None:
                locked_until = locked_until.replace(tzinfo=timezone.utc)
            if locked_until > now_utc():
                raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not user.get("password_hash") or not verify_password(data.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": ident},
            {"$inc": {"count": 1}, "$set": {"locked_until": now_utc() + timedelta(minutes=15)}},
            upsert=True,
        )
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    await db.login_attempts.delete_one({"identifier": ident})
    set_auth_cookies(response, user["user_id"], email)
    return await public_user(user)


@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/")
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"ok": True}


@api_router.get("/auth/me")
async def auth_me(user: dict = Depends(get_current_user)):
    return user


@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    response.set_cookie("access_token", create_access_token(user["user_id"], user["email"]), httponly=True, secure=True, samesite="none", max_age=900, path="/")
    return {"ok": True}


# ---------------- Emergent-managed Google OAuth ----------------

@api_router.get("/auth/google/session")
async def google_session(session_id: str = Query(...), response: Response = None):
    resp = requests.get(
        "https://api.emergent.sh/auth/v1/env/oauth/session-data",
        headers={"X-Session-ID": session_id},
        timeout=10,
    )
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session_id")
    data = resp.json()
    email = data["email"].lower()
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one({"user_id": user_id}, {"$set": {"name": data.get("name", existing.get("name")), "picture": data.get("picture")}})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({"user_id": user_id, "email": email, "name": data.get("name", ""), "picture": data.get("picture"),
                                   "role": "admin" if is_admin_email(email) else "customer", "addresses": [], "created_at": now_utc()})
    await db.user_sessions.insert_one({"user_id": user_id, "session_token": data["session_token"], "expires_at": now_utc() + timedelta(days=7), "created_at": now_utc()})
    response.set_cookie("session_token", data["session_token"], httponly=True, secure=True, samesite="none", max_age=604800, path="/")
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return await public_user(user)


# ---------------------------------------------------------------- products

@api_router.get("/products")
async def list_products(
    category: Optional[str] = None,
    palette: Optional[str] = None,
    occasion: Optional[str] = None,
    size: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    q: Optional[str] = None,
    sort: str = "featured",
    limit: int = Query(48, ge=1, le=100),
):
    query: dict = {"is_active": True}
    if category:
        query["category"] = category
    if palette:
        query["palette_family"] = palette
    if occasion:
        query["occasions"] = occasion
    if size:
        query["sizes.size"] = size
    if min_price is not None or max_price is not None:
        price_q = {}
        if min_price is not None:
            price_q["$gte"] = min_price
        if max_price is not None:
            price_q["$lte"] = max_price
        query["price"] = price_q
    if q:
        query["$or"] = [{"name": {"$regex": q, "$options": "i"}}, {"description": {"$regex": q, "$options": "i"}}, {"sku": {"$regex": q, "$options": "i"}}]
    sort_map = {
        "price_low": [("price", ASCENDING)],
        "price_high": [("price", DESCENDING)],
        "rating": [("rating", DESCENDING)],
        "newest": [("created_at", DESCENDING)],
        "featured": [("is_featured", DESCENDING), ("is_bestseller", DESCENDING), ("created_at", DESCENDING)],
    }
    cursor = db.products.find(query, {"_id": 0}).sort(sort_map.get(sort, sort_map["featured"])).limit(limit)
    return await cursor.to_list(limit)


@api_router.get("/products/meta")
async def product_meta():
    categories = await db.products.distinct("category", {"is_active": True})
    palettes = await db.products.distinct("palette_family", {"is_active": True})
    occasions = await db.products.distinct("occasions", {"is_active": True})
    return {"categories": sorted(categories), "palettes": sorted(palettes), "occasions": sorted(occasions)}


@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"product_id": product_id, "is_active": True}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    reviews = await db.reviews.find({"product_id": product_id}, {"_id": 0}).sort("created_at", -1).limit(12).to_list(12)
    related = await db.products.find(
        {"product_id": {"$ne": product_id}, "is_active": True, "$or": [{"category": product["category"]}, {"palette_family": product["palette_family"]}]},
        {"_id": 0},
    ).limit(4).to_list(4)
    return {**product, "reviews": reviews, "related": related}


@api_router.get("/collections")
async def list_collections():
    return await db.collections.find({}, {"_id": 0}).to_list(50)


# ---------------------------------------------------------------- reviews

class ReviewInput(BaseModel):
    product_id: str
    rating: int = Field(ge=1, le=5)
    title: str = Field(max_length=120)
    body: str = Field(max_length=1200)


@api_router.post("/reviews")
async def create_review(data: ReviewInput, user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"product_id": data.product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    doc = {"review_id": f"rev_{uuid.uuid4().hex[:10]}", "product_id": data.product_id, "user_id": user["user_id"],
           "user_name": user.get("name") or "REAVIA Customer", "rating": data.rating, "title": data.title, "body": data.body,
           "verified": False, "created_at": now_utc()}
    await db.reviews.insert_one(doc)
    agg = await db.reviews.aggregate([
        {"$match": {"product_id": data.product_id}},
        {"$group": {"_id": None, "avg": {"$avg": "$rating"}, "count": {"$sum": 1}}},
    ]).to_list(1)
    if agg:
        await db.products.update_one({"product_id": data.product_id}, {"$set": {"rating": round(agg[0]["avg"], 1), "reviews_count": agg[0]["count"]}})
    doc.pop("_id", None)
    return doc


# ---------------------------------------------------------------- cart & wishlist

class CartItem(BaseModel):
    product_id: str
    size: str
    color: str
    qty: int = Field(ge=1, le=10)


GUEST_CART_COOKIE = "reavia_guest_cart"


def _token_hash(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def create_guest_order_token(order_id: str) -> str:
    payload = {"sub": order_id, "type": "guest_order", "exp": now_utc() + timedelta(days=30)}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


async def _optional_user(request: Request) -> Optional[dict]:
    try:
        return await get_current_user(request)
    except HTTPException:
        return None


async def _cart_owner(cart_id: str, request: Request, response: Response) -> dict:
    user = await _optional_user(request)
    guest_token = request.cookies.get(GUEST_CART_COOKIE)
    if not user and not guest_token:
        guest_token = secrets.token_urlsafe(32)
        response.set_cookie(GUEST_CART_COOKIE, guest_token, httponly=True, secure=True, samesite="none",
                            max_age=60 * 60 * 24 * 30, path="/")
    existing = await db.carts.find_one({"cart_id": cart_id}, {"_id": 0})
    if user:
        owner = {"owner_user_id": user["user_id"]}
        if existing and existing.get("owner_user_id") == user["user_id"]:
            return owner
        if existing and guest_token and existing.get("owner_token_hash") == _token_hash(guest_token):
            await db.carts.update_one({"cart_id": cart_id, "owner_token_hash": _token_hash(guest_token)},
                                      {"$set": owner, "$unset": {"owner_token_hash": ""}})
            return owner
        if existing and not existing.get("owner_user_id") and not existing.get("owner_token_hash"):
            legacy_filter = {
                "cart_id": cart_id,
                "$and": [
                    {"$or": [{"owner_user_id": {"$exists": False}}, {"owner_user_id": None}]},
                    {"$or": [{"owner_token_hash": {"$exists": False}}, {"owner_token_hash": None}]},
                ],
            }
            claimed = await db.carts.update_one(legacy_filter, {"$set": owner})
            if claimed.modified_count == 1:
                return owner
            refreshed = await db.carts.find_one({"cart_id": cart_id}, {"_id": 0})
            if refreshed and refreshed.get("owner_user_id") == user["user_id"]:
                return owner
        if existing:
            raise HTTPException(status_code=403, detail="This cart belongs to another session.")
        return owner
    token_hash = _token_hash(guest_token)
    owner = {"owner_token_hash": token_hash}
    if existing:
        if existing.get("owner_user_id"):
            raise HTTPException(status_code=403, detail="Please sign in to access this cart.")
        if existing.get("owner_token_hash") == token_hash:
            return owner
        if not existing.get("owner_token_hash"):
            legacy_filter = {
                "cart_id": cart_id,
                "$and": [
                    {"$or": [{"owner_user_id": {"$exists": False}}, {"owner_user_id": None}]},
                    {"$or": [{"owner_token_hash": {"$exists": False}}, {"owner_token_hash": None}]},
                ],
            }
            claimed = await db.carts.update_one(legacy_filter, {"$set": owner})
            if claimed.modified_count == 1:
                return owner
            refreshed = await db.carts.find_one({"cart_id": cart_id}, {"_id": 0})
            if refreshed and refreshed.get("owner_token_hash") == token_hash:
                return owner
        raise HTTPException(status_code=403, detail="This cart belongs to another session.")
    return owner


@api_router.get("/cart/{cart_id}")
async def get_cart(cart_id: str, request: Request, response: Response):
    owner = await _cart_owner(cart_id, request, response)
    cart = await db.carts.find_one({"cart_id": cart_id, **owner}, {"_id": 0})
    return cart or {"cart_id": cart_id, "items": []}


@api_router.put("/cart/{cart_id}")
async def put_cart(cart_id: str, items: List[CartItem], request: Request, response: Response):
    owner = await _cart_owner(cart_id, request, response)
    doc = {"cart_id": cart_id, **owner, "items": [i.model_dump() for i in items], "updated_at": now_utc()}
    await db.carts.update_one({"cart_id": cart_id, **owner}, {"$set": doc}, upsert=True)
    return {"cart_id": cart_id, "items": doc["items"], "updated_at": doc["updated_at"]}


@api_router.get("/wishlist")
async def get_wishlist(user: dict = Depends(get_current_user)):
    doc = await db.wishlists.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return doc or {"user_id": user["user_id"], "product_ids": []}


@api_router.put("/wishlist")
async def put_wishlist(product_ids: List[str], user: dict = Depends(get_current_user)):
    doc = {"user_id": user["user_id"], "product_ids": product_ids, "updated_at": now_utc()}
    await db.wishlists.update_one({"user_id": user["user_id"]}, {"$set": doc}, upsert=True)
    return doc


# ---------------------------------------------------------------- checkout & orders

class Address(BaseModel):
    full_name: str
    phone: str = Field(min_length=10, max_length=15)
    line1: str
    line2: Optional[str] = None
    city: str
    state: str
    pincode: str = Field(min_length=6, max_length=6)


class CheckoutInput(BaseModel):
    cart_id: str
    checkout_id: str = Field(min_length=16, max_length=80)
    address: Address
    email: EmailStr
    payment_method: Literal["cod"] = "cod"
    coupon_code: Optional[str] = None


@api_router.post("/coupons/validate")
async def validate_coupon(code: str = Query(...), subtotal: float = Query(...)):
    coupon = await db.coupons.find_one({"code": code.upper(), "is_active": True}, {"_id": 0})
    if not coupon:
        raise HTTPException(status_code=404, detail="Invalid coupon code")
    if coupon.get("min_order") and subtotal < coupon["min_order"]:
        raise HTTPException(status_code=400, detail=f"Minimum order ₹{coupon['min_order']} for this coupon")
    discount = round(subtotal * coupon["percent"] / 100) if coupon.get("percent") else coupon.get("amount", 0)
    return {"code": coupon["code"], "discount": min(float(subtotal), float(discount)), "label": coupon.get("label", coupon["code"])}


@api_router.post("/checkout")
async def checkout(data: CheckoutInput, request: Request, response: Response):
    existing_order = await db.orders.find_one({"checkout_id": data.checkout_id}, {"_id": 0})
    if existing_order:
        if not existing_order.get("user_id"):
            existing_order["guest_access_token"] = create_guest_order_token(existing_order["order_id"])
        return existing_order
    prior_attempt = await db.checkout_attempts.find_one({"checkout_id": data.checkout_id}, {"_id": 0})
    if prior_attempt and prior_attempt.get("status") == "rolled_back":
        await db.checkout_attempts.delete_one({"checkout_id": data.checkout_id, "status": "rolled_back"})
    elif prior_attempt:
        raise HTTPException(status_code=409, detail="This checkout is already being processed. Please wait before retrying.")
    owner = await _cart_owner(data.cart_id, request, response)
    cart = await db.carts.find_one({"cart_id": data.cart_id, **owner}, {"_id": 0})
    if not cart or not cart.get("items"):
        raise HTTPException(status_code=400, detail="Your cart is empty. Please add an item before checkout.")
    try:
        items = [CartItem.model_validate(item) for item in cart["items"]]
    except Exception:
        raise HTTPException(status_code=400, detail="Your cart contains invalid items. Please update your cart.")

    line_items, subtotal = [], 0.0
    for item in items:
        product = await db.products.find_one({"product_id": item.product_id, "is_active": True}, {"_id": 0})
        if not product:
            raise HTTPException(status_code=400, detail=f"Product unavailable: {item.product_id}")
        size_entry = next((x for x in product.get("sizes", []) if x["size"] == item.size), None)
        if not size_entry:
            raise HTTPException(status_code=400, detail=f"Size {item.size} unavailable for {product['name']}")
        if size_entry.get("stock", 0) < item.qty:
            raise HTTPException(status_code=409, detail=f"Only {size_entry.get('stock', 0)} left of {product['name']} in size {item.size}")
        if not any(x["name"] == item.color for x in product.get("colors", [])):
            raise HTTPException(status_code=400, detail=f"Colour unavailable for {product['name']}")
        line_items.append({"product_id": product["product_id"], "name": product["name"], "sku": product.get("sku"),
                           "size": item.size, "color": item.color, "qty": item.qty, "price": product["price"],
                           "image": product["images"][0] if product.get("images") else None})
        subtotal += float(product["price"]) * item.qty

    settings = await db.settings.find_one({"key": "store"}, {"_id": 0}) or {}
    shipping = 0 if subtotal >= float(settings.get("free_shipping_above", 2500)) else float(settings.get("shipping_charge", 99))
    discount = 0.0
    if data.coupon_code:
        coupon = await db.coupons.find_one({"code": data.coupon_code.upper(), "is_active": True}, {"_id": 0})
        if not coupon:
            raise HTTPException(status_code=400, detail="This coupon is invalid or has expired.")
        if coupon.get("min_order") and subtotal < float(coupon["min_order"]):
            raise HTTPException(status_code=400, detail=f"Minimum order ₹{coupon['min_order']} required for this coupon.")
        raw = round(subtotal * float(coupon.get("percent", 0)) / 100) if coupon.get("percent") else float(coupon.get("amount", 0))
        discount = min(subtotal, raw)
    total = max(0.0, subtotal - discount + shipping)
    user = await _optional_user(request)
    order_id = f"RV-{datetime.now(timezone.utc).strftime('%y%m%d')}-{secrets.token_hex(3).upper()}"
    guest_access_token = None if user else create_guest_order_token(order_id)
    order = {"order_id": order_id, "checkout_id": data.checkout_id, "user_id": user["user_id"] if user else None,
             "email": data.email.lower(), "items": line_items, "address": data.address.model_dump(),
             "subtotal": subtotal, "discount": discount, "shipping": shipping, "total": total,
             "payment_method": "cod", "payment_status": "pending", "status": "confirmed", "created_at": now_utc()}
    try:
        await db.checkout_attempts.insert_one({
            "checkout_id": data.checkout_id, "status": "reserving",
            "cart_id": data.cart_id, "owner": owner, "started_at": now_utc()
        })
    except Exception:
        already_saved = await db.orders.find_one({"checkout_id": data.checkout_id}, {"_id": 0})
        if already_saved:
            if not already_saved.get("user_id"):
                already_saved["guest_access_token"] = create_guest_order_token(already_saved["order_id"])
            return already_saved
        raise HTTPException(status_code=409, detail="This checkout is already being processed. Please wait a moment before retrying.")
    try:
        for item in items:
            reservation = {
                "checkout_id": data.checkout_id,
                "reservation_id": uuid.uuid4().hex,
                "size": item.size,
                "qty": item.qty,
            }
            result = await db.products.update_one(
                {"product_id": item.product_id,
                 "sizes": {"$elemMatch": {"size": item.size, "stock": {"$gte": item.qty}}}},
                {"$inc": {"sizes.$.stock": -item.qty},
                 "$push": {"checkout_reservations": reservation}})
            if result.modified_count != 1:
                raise HTTPException(status_code=409, detail=f"Stock changed for {item.product_id}, size {item.size}. Please review your cart.")
        await db.checkout_attempts.update_one({"checkout_id": data.checkout_id},
            {"$set": {"status": "stock_reserved", "reserved_at": now_utc()}})
        await db.orders.insert_one(order)
        await _recover_checkout_attempt(
            {"checkout_id": data.checkout_id, "cart_id": data.cart_id, "owner": owner},
            force=True,
        )
    except Exception as exc:
        saved = await db.orders.find_one({"checkout_id": data.checkout_id}, {"_id": 0})
        if saved:
            if not saved.get("user_id"):
                saved["guest_access_token"] = create_guest_order_token(saved["order_id"])
            return saved
        await _recover_checkout_attempt(
            {"checkout_id": data.checkout_id},
            force=True,
        )
        if isinstance(exc, HTTPException):
            raise
        logger.exception("Checkout failed for %s", data.checkout_id)
        raise HTTPException(status_code=500, detail="We couldn't complete your order. Your cart has been kept; please try again.")

    order.pop("_id", None)
    order.pop("guest_access_token_hash", None)
    if guest_access_token:
        order["guest_access_token"] = guest_access_token
    return order

@api_router.get("/orders")
async def my_orders(user: dict = Depends(get_current_user)):
    return await db.orders.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)


@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, request: Request, email: Optional[str] = None, access_token: Optional[str] = None):
    order = await db.orders.find_one({"order_id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    user = await _optional_user(request)
    if order.get("user_id"):
        if user and (user["user_id"] == order["user_id"] or user.get("role") == "admin"):
            return order
        raise HTTPException(status_code=403, detail="Not authorised to view this order")
    if access_token:
        try:
            payload = jwt.decode(access_token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        except jwt.InvalidTokenError:
            payload = {}
        if payload.get("type") == "guest_order" and payload.get("sub") == order_id:
            order.pop("guest_access_token_hash", None)
            return order
    # Backward compatibility for guest orders created before signed access tokens.
    stored_hash = order.get("guest_access_token_hash")
    if access_token and stored_hash and secrets.compare_digest(_token_hash(access_token), stored_hash):
        order.pop("guest_access_token_hash", None)
        return order
    if email and order.get("email") == email.lower():
        order.pop("guest_access_token_hash", None)
        return order
    raise HTTPException(status_code=403, detail="This order can only be viewed from the checkout session that placed it.")


# ---------------------------------------------------------------- newsletter

@api_router.post("/newsletter")
async def subscribe(email: EmailStr = Query(...)):
    await db.newsletter_subscribers.update_one({"email": email.lower()}, {"$set": {"email": email.lower(), "subscribed_at": now_utc()}}, upsert=True)
    return {"ok": True}


# ---------------------------------------------------------------- outfit studio

@api_router.get("/outfit-studio/items")
async def studio_items():
    styling = await db.styling_items.find({"is_active": True}, {"_id": 0}).to_list(100)
    purchasable = await db.products.find({"is_active": True}, {"_id": 0, "product_id": 1, "name": 1, "price": 1, "images": 1, "category": 1}).to_list(100)
    return {"tops": [{**p, "purchasable": True} for p in purchasable], "styling_items": styling}


class OutfitSaveInput(BaseModel):
    name: str = Field(max_length=80)
    items: List[dict]


@api_router.post("/outfits")
async def save_outfit(data: OutfitSaveInput, user: dict = Depends(get_current_user)):
    doc = {"outfit_id": f"out_{uuid.uuid4().hex[:10]}", "user_id": user["user_id"], "name": data.name, "items": data.items, "created_at": now_utc()}
    await db.saved_outfits.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/outfits")
async def my_outfits(user: dict = Depends(get_current_user)):
    return await db.saved_outfits.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)


@api_router.delete("/outfits/{outfit_id}")
async def delete_outfit(outfit_id: str, user: dict = Depends(get_current_user)):
    result = await db.saved_outfits.delete_one({"outfit_id": outfit_id, "user_id": user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Outfit not found")
    return {"ok": True}


# ---------------------------------------------------------------- journal

@api_router.get("/journal")
async def journal_list():
    return await db.journal_articles.find({"status": "published"}, {"_id": 0}).sort("published_at", -1).to_list(20)


# ---------------------------------------------------------------- admin

@api_router.get("/admin/orders")
async def admin_orders(admin: dict = Depends(get_admin_user)):
    return await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)


@api_router.patch("/admin/orders/{order_id}")
async def admin_update_order(order_id: str, status: str = Query(...), admin: dict = Depends(get_admin_user)):
    result = await db.orders.update_one({"order_id": order_id}, {"$set": {"status": status, "updated_at": now_utc()}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"ok": True}


@api_router.get("/admin/stats")
async def admin_stats(admin: dict = Depends(get_admin_user)):
    return {
        "products": await db.products.count_documents({"is_active": True}),
        "orders": await db.orders.count_documents({}),
        "customers": await db.users.count_documents({}),
        "subscribers": await db.newsletter_subscribers.count_documents({}),
    }


@api_router.get("/admin/customers")
async def admin_customers(admin: dict = Depends(get_admin_user)):
    return await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(200)


# ---------------------------------------------------------------- seed

PRODUCTS = [
    {
        "product_id": "rv-st-01", "slug": "aurelia-fluted-chiffon-blouse", "name": "Aurelia Fluted Chiffon Blouse",
        "sku": "RV-ST-01", "category": "Statement Tops", "tag": "Bestseller", "is_bestseller": True, "is_featured": True, "is_new": False,
        "price": 3490, "mrp": 4290, "palette_family": "Neutral Champagne",
        "colors": [{"name": "Champagne Ivory", "hex": "#EAE3D2"}, {"name": "Dusty Nude", "hex": "#D8C5B8"}, {"name": "Noir", "hex": "#1A1A1A"}],
        "sizes": [{"size": "XS", "stock": 8}, {"size": "S", "stock": 12}, {"size": "M", "stock": 10}, {"size": "L", "stock": 6}, {"size": "XL", "stock": 4}],
        "occasions": ["Sundowner & Soiree", "Festive Luxe & Cocktails"],
        "fit": "Fluid drape with structural high collar", "fabric": "100% Silk-Touch Cupro Chiffon",
        "wash_care": "Dry clean only. Cool iron on reverse. Store on padded hanger.",
        "model_stats": "Model is 5'9\" and wears size S",
        "description": "An ode to golden-hour light. The Aurelia blouse pairs a sculpted high collar with cascading fluted panels that move like silk on air. Cut in our signature cupro chiffon, it holds an architectural line while feeling weightless against the skin.",
        "images": ["https://images.unsplash.com/photo-1740069730187-ecb90018bed2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwyfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85",
                   "https://images.unsplash.com/photo-1779406970957-71df0abe57f8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHw0fHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85"],
        "video_url": None, "rating": 4.9, "reviews_count": 38, "is_active": True,
    },
    {
        "product_id": "rv-st-02", "slug": "celeste-sculpted-noir-shell-top", "name": "Celeste Sculpted Noir Shell Top",
        "sku": "RV-ST-02", "category": "Statement Tops", "tag": "Signature Cut", "is_bestseller": False, "is_featured": True, "is_new": False,
        "price": 2990, "mrp": 3690, "palette_family": "Cool Monochrome",
        "colors": [{"name": "Deep Obsidian", "hex": "#121212"}, {"name": "Alabaster White", "hex": "#F7F5F0"}],
        "sizes": [{"size": "XS", "stock": 10}, {"size": "S", "stock": 14}, {"size": "M", "stock": 12}, {"size": "L", "stock": 8}, {"size": "XL", "stock": 5}],
        "occasions": ["Gallery Evenings & Dinner", "Date Night & Concerts"],
        "fit": "Architectural high-neck sleeveless silhouette", "fabric": "Structured Double-Knit Modal Crepe",
        "wash_care": "Gentle machine wash cold. Lay flat to dry.",
        "model_stats": "Model is 5'8\" and wears size S",
        "description": "Minimalism with intent. The Celeste shell is drafted with a high sculpted neckline and a clean sleeveless line that frames the shoulders — a quiet-power piece for gallery evenings and after-hours dinners.",
        "images": ["https://images.unsplash.com/photo-1645996830718-127f7e4f74fc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHw0fHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85",
                   "https://images.unsplash.com/photo-1659522761084-79196b64abe4?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85"],
        "video_url": None, "rating": 4.8, "reviews_count": 42, "is_active": True,
    },
    {
        "product_id": "rv-st-03", "slug": "elysia-draped-satin-column-blouse", "name": "Elysia Draped Satin Column Blouse",
        "sku": "RV-ST-03", "category": "Party Tops", "tag": "Limited Edition", "is_bestseller": False, "is_featured": True, "is_new": True,
        "price": 3890, "mrp": 4690, "palette_family": "Warm Earth",
        "colors": [{"name": "Champagne Rose", "hex": "#CDB3A6"}, {"name": "Tuscan Ochre", "hex": "#B2824C"}, {"name": "Pale Pearl", "hex": "#F3EFEA"}],
        "sizes": [{"size": "XS", "stock": 5}, {"size": "S", "stock": 9}, {"size": "M", "stock": 7}, {"size": "L", "stock": 4}, {"size": "XL", "stock": 2}],
        "occasions": ["Festive Luxe & Cocktails", "Sundowner & Soiree"],
        "fit": "Bias-cut liquid silhouette with cascading cuffs", "fabric": "Heavy Weight Luster Mulberry Silk Blend",
        "wash_care": "Dry clean only. Steam, never iron directly.",
        "model_stats": "Model is 5'9\" and wears size S",
        "description": "Liquid silk, cut on the bias. The Elysia falls in an uninterrupted column with cuffs that cascade like poured champagne — our most limited run of the season.",
        "images": ["https://images.unsplash.com/photo-1664076458686-3449062080ac?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwxfHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85",
                   "https://images.unsplash.com/photo-1571513800374-df1bbe650e56?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHwxfHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85"],
        "video_url": None, "rating": 5.0, "reviews_count": 27, "is_active": True,
    },
    {
        "product_id": "rv-st-04", "slug": "valeria-romantic-tiered-ruffle-top", "name": "Valeria Romantic Tiered Ruffle Top",
        "sku": "RV-ST-04", "category": "Everyday Elevated Tops", "tag": "New Season", "is_bestseller": False, "is_featured": False, "is_new": True,
        "price": 3190, "mrp": 3890, "palette_family": "Neutral Champagne",
        "colors": [{"name": "Soft Blush Lilac", "hex": "#DECED3"}, {"name": "Ivory Bone", "hex": "#FAF8F5"}],
        "sizes": [{"size": "XS", "stock": 12}, {"size": "S", "stock": 16}, {"size": "M", "stock": 14}, {"size": "L", "stock": 9}, {"size": "XL", "stock": 6}],
        "occasions": ["Campus Chic & Brunch", "Gallery Openings & Creative Work"],
        "fit": "Relaxed poetic tiers with smocked gathered cuffs", "fabric": "Handwoven Featherlight Cotton Batiste",
        "wash_care": "Hand wash cold with mild detergent. Shade dry.",
        "model_stats": "Model is 5'7\" and wears size XS",
        "description": "Poetry in tiers. Handwoven cotton batiste falls in soft romantic ruffles with smocked cuffs — effortless for campus mornings and slow brunches that turn into evenings.",
        "images": ["https://images.unsplash.com/photo-1751385489358-05fbf5fafb0c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwzfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85",
                   "https://images.pexels.com/photos/19909750/pexels-photo-19909750.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"],
        "video_url": None, "rating": 4.7, "reviews_count": 31, "is_active": True,
    },
    {
        "product_id": "rv-st-05", "slug": "seraphina-sculpted-studio-corset-blouse", "name": "Seraphina Sculpted Studio Corset Blouse",
        "sku": "RV-ST-05", "category": "Corset Tops", "tag": "Trending", "is_bestseller": True, "is_featured": True, "is_new": False,
        "price": 3690, "mrp": 4490, "palette_family": "Cool Monochrome",
        "colors": [{"name": "Oatmeal Milk", "hex": "#E8E2D8"}, {"name": "Midnight Charcoal", "hex": "#1F1D1A"}],
        "sizes": [{"size": "XS", "stock": 7}, {"size": "S", "stock": 11}, {"size": "M", "stock": 9}, {"size": "L", "stock": 5}, {"size": "XL", "stock": 3}],
        "occasions": ["Date Night & Concerts", "Gallery Evenings & Dinner"],
        "fit": "Flexible internal boning with square neckline", "fabric": "Italian Linen-Tencel Structured Twill",
        "wash_care": "Dry clean recommended. Do not tumble dry.",
        "model_stats": "Model is 5'8\" and wears size S",
        "description": "Structure without restriction. The Seraphina corset blouse uses flexible internal boning and a sculpted square neckline in breathable linen-tencel twill — corsetry, reimagined for real life.",
        "images": ["https://images.unsplash.com/photo-1659522761084-79196b64abe4?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85",
                   "https://images.unsplash.com/photo-1645996830718-127f7e4f74fc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHw0fHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85"],
        "video_url": None, "rating": 4.9, "reviews_count": 54, "is_active": True,
    },
    {
        "product_id": "rv-st-06", "slug": "marlowe-golden-ochre-atelier-jacket-top", "name": "Marlowe Golden Ochre Atelier Jacket-Top",
        "sku": "RV-ST-06", "category": "Occasion Wear", "tag": "Editor's Pick", "is_bestseller": False, "is_featured": False, "is_new": True,
        "price": 4290, "mrp": 5190, "palette_family": "Warm Earth",
        "colors": [{"name": "Gilded Ochre", "hex": "#C8A265"}, {"name": "Espresso Brown", "hex": "#30261E"}],
        "sizes": [{"size": "XS", "stock": 4}, {"size": "S", "stock": 8}, {"size": "M", "stock": 6}, {"size": "L", "stock": 4}, {"size": "XL", "stock": 2}],
        "occasions": ["Gallery Openings & Creative Work", "Festive Luxe & Cocktails"],
        "fit": "Structured wrap silhouette with tortoiseshell buckle", "fabric": "Raw Filament Silk with Cotton Weave",
        "wash_care": "Dry clean only.",
        "model_stats": "Model is 5'9\" and wears size M",
        "description": "Part jacket, part top, entirely statement. The Marlowe wraps and fastens with a tortoiseshell buckle in raw filament silk — made for gallery openings and creative rooms.",
        "images": ["https://images.unsplash.com/photo-1571513800374-df1bbe650e56?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHwxfHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85",
                   "https://images.unsplash.com/photo-1664076458686-3449062080ac?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwxfHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85"],
        "video_url": None, "rating": 5.0, "reviews_count": 19, "is_active": True,
    },
]

JOURNAL = [
    {"article_id": "journal_01", "title": "On Subversive Femininity: Why the Statement Top is Modern Armor",
     "category": "Essay & Styling", "read_time": "4 min read", "status": "published",
     "summary": "Moving past uniform minimalism to rediscover texture, volume, and deliberate romanticism.",
     "image_url": "https://images.unsplash.com/photo-1751385489358-05fbf5fafb0c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwzfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85",
     "published_at": datetime(2026, 12, 1, tzinfo=timezone.utc)},
    {"article_id": "journal_02", "title": "Skin Tone Friendly Tones: Dressing in Warm Sand, Champagne & Muted Rose",
     "category": "Palette Guide", "read_time": "5 min read", "status": "published",
     "summary": "How our studio calibrated undertones to complement deep olive, golden, and wheatish complexions.",
     "image_url": "https://images.unsplash.com/photo-1571513800374-df1bbe650e56?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHwxfHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85",
     "published_at": datetime(2026, 11, 18, tzinfo=timezone.utc)},
]

STYLING_ITEMS = [
    {"item_id": "sty-b-01", "slot": "bottom", "name": "Ivory Wide-Leg Silk Trouser", "purchasable": False,
     "image": "https://images.unsplash.com/photo-1589351189946-b8eb5e170ba6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwxfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85",
     "palette_family": "Neutral Champagne", "note": "Styling inspiration", "is_active": True},
    {"item_id": "sty-b-02", "slot": "bottom", "name": "Noir Pleated Midi Skirt", "purchasable": False,
     "image": "https://images.pexels.com/photos/41274612/pexels-photo-41274612.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
     "palette_family": "Cool Monochrome", "note": "Styling inspiration", "is_active": True},
    {"item_id": "sty-s-01", "slot": "shoes", "name": "Champagne Satin Mule", "purchasable": False,
     "image": "https://images.unsplash.com/photo-1779406970957-71df0abe57f8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHw0fHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85",
     "palette_family": "Neutral Champagne", "note": "Styling inspiration", "is_active": True},
    {"item_id": "sty-a-01", "slot": "accessory", "name": "Gold Vermeil Sculptural Hoops", "purchasable": False,
     "image": "https://images.pexels.com/photos/19909750/pexels-photo-19909750.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
     "palette_family": "Warm Earth", "note": "Styling inspiration", "is_active": True},
]


async def seed_data() -> None:
    if await db.products.count_documents({}) == 0:
        for p in PRODUCTS:
            p["created_at"] = now_utc()
        await db.products.insert_many(PRODUCTS)
        logger.info("Seeded %d products", len(PRODUCTS))
    if await db.journal_articles.count_documents({}) == 0:
        await db.journal_articles.insert_many(JOURNAL)
    if await db.styling_items.count_documents({}) == 0:
        await db.styling_items.insert_many(STYLING_ITEMS)
    if await db.settings.count_documents({"key": "store"}) == 0:
        await db.settings.insert_one({"key": "store", "free_shipping_above": 2500, "shipping_charge": 99,
                                      "whatsapp_number": "+919999999999", "cod_enabled": True})
    if await db.coupons.count_documents({}) == 0:
        await db.coupons.insert_one({"code": "REAVIA10", "percent": 10, "min_order": 2000, "label": "Welcome offer — 10% off", "is_active": True})
    if await db.collections.count_documents({}) == 0:
        await db.collections.insert_many([
            {"collection_id": "col-01", "name": "Sundowner & Soiree", "kind": "occasion",
             "image": "https://images.unsplash.com/photo-1740069730187-ecb90018bed2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwyfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85"},
            {"collection_id": "col-02", "name": "Gallery Evenings & Dinner", "kind": "occasion",
             "image": "https://images.unsplash.com/photo-1645996830718-127f7e4f74fc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHw0fHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85"},
            {"collection_id": "col-03", "name": "Campus Chic & Brunch", "kind": "occasion",
             "image": "https://images.unsplash.com/photo-1751385489358-05fbf5fafb0c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwzfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85"},
            {"collection_id": "col-04", "name": "Festive Luxe & Cocktails", "kind": "occasion",
             "image": "https://images.unsplash.com/photo-1664076458686-3449062080ac?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwxfHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85"},
        ])


async def _recover_checkout_attempt(attempt: dict, force: bool = False) -> None:
    """Finish or safely roll back a journalled checkout after an interruption."""
    checkout_id = attempt.get("checkout_id")
    if not checkout_id:
        return
    if not force:
        started = attempt.get("started_at")
        if isinstance(started, str):
            try:
                started = datetime.fromisoformat(started)
            except ValueError:
                started = None
        if isinstance(started, datetime):
            if started.tzinfo is None:
                started = started.replace(tzinfo=timezone.utc)
            if started > now_utc() - timedelta(minutes=5):
                return

    order = await db.orders.find_one({"checkout_id": checkout_id}, {"_id": 0, "order_id": 1})
    products = await db.products.find(
        {"checkout_reservations.checkout_id": checkout_id},
        {"_id": 0, "product_id": 1, "checkout_reservations": 1},
    ).to_list(500)

    for product in products:
        for reservation in product.get("checkout_reservations", []):
            if reservation.get("checkout_id") != checkout_id:
                continue
            marker = {
                "checkout_id": checkout_id,
                "reservation_id": reservation["reservation_id"],
                "size": reservation["size"],
                "qty": reservation["qty"],
            }
            update = {"$pull": {"checkout_reservations": marker}}
            if not order:
                update["$inc"] = {f"sizes.$[matched].stock": int(reservation["qty"])}
            query = {
                "product_id": product["product_id"],
                "checkout_reservations": marker,
            }
            if not order:
                query["sizes"] = {"$elemMatch": {"size": reservation["size"]}}
            options = {"array_filters": [{"matched.size": reservation["size"]}]} if not order else {}
            await db.products.update_one(query, update, **options)

    if order:
        await db.checkout_attempts.update_one(
            {"checkout_id": checkout_id},
            {"$set": {"status": "committed", "order_id": order.get("order_id"),
                      "recovered_at": now_utc()}},
        )
        await db.carts.update_one(
            {"cart_id": attempt.get("cart_id"), **attempt.get("owner", {})},
            {"$set": {"items": [], "status": "converted", "updated_at": now_utc()}},
        )
    else:
        await db.checkout_attempts.update_one(
            {"checkout_id": checkout_id},
            {"$set": {"status": "rolled_back", "recovered_at": now_utc()}},
        )


async def recover_pending_checkouts() -> None:
    """Recover stale attempts on startup; recent attempts are left for live requests."""
    attempts = await db.checkout_attempts.find(
        {"status": {"$in": ["reserving", "stock_reserved"]}},
        {"_id": 0},
    ).to_list(500)
    for attempt in attempts:
        try:
            await _recover_checkout_attempt(attempt)
        except Exception:
            logger.exception("Could not recover checkout attempt %s", attempt.get("checkout_id"))


@app.on_event("startup")
async def startup():
    await ensure_indexes()
    await recover_pending_checkouts()
    asyncio.create_task(seed_data())


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
