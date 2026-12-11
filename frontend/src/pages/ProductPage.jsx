import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Heart, Minus, Plus, Ruler, Star } from "lucide-react";
import { toast } from "sonner";
import { api, inr, formatApiError } from "../lib/api";
import { useShop } from "../context/ShopContext";
import { useAuth } from "../context/AuthContext";
import { ProductCard } from "../components/shop/ProductCard";
import { Reveal, Eyebrow } from "../components/motion/Reveal";

const SIZE_GUIDE = [
  { size: "XS", bust: "32–33", waist: "24–25", hip: "34–35" },
  { size: "S", bust: "34–35", waist: "26–27", hip: "36–37" },
  { size: "M", bust: "36–37", waist: "28–29", hip: "38–39" },
  { size: "L", bust: "38–40", waist: "30–32", hip: "40–42" },
  { size: "XL", bust: "41–43", waist: "33–35", hip: "43–45" },
];

export default function ProductPage() {
  const { id } = useParams();
  const { addToCart, wishlist, toggleWishlist } = useShop();
  const { user, loginWithGoogle } = useAuth();
  const [product, setProduct] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [size, setSize] = useState(null);
  const [color, setColor] = useState(null);
  const [qty, setQty] = useState(1);
  const [openAcc, setOpenAcc] = useState("fabric");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [review, setReview] = useState({ rating: 5, title: "", body: "" });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setProduct(null);
    setNotFound(false);
    setSize(null);
    setColor(null);
    setActiveImg(0);
    api.get(`/products/${id}`)
      .then((r) => {
        setProduct(r.data);
        setColor(r.data.colors?.[0]?.name || null);
        try {
          const viewed = JSON.parse(localStorage.getItem("reavia_recent") || "[]");
          const next = [r.data.product_id, ...viewed.filter((x) => x !== r.data.product_id)].slice(0, 8);
          localStorage.setItem("reavia_recent", JSON.stringify(next));
        } catch { /* ignore */ }
      })
      .catch(() => setNotFound(true));
  }, [id]);

  if (notFound) {
    return (
      <div data-testid="product-not-found" className="mx-auto max-w-7xl px-4 py-32 text-center sm:px-6">
        <p className="font-serif-body text-3xl">This piece has left the atelier</p>
        <Link to="/shop" className="link-underline mt-6 inline-block text-[11px] uppercase tracking-[0.22em] text-stone-700">Back to the edit</Link>
      </div>
    );
  }
  if (!product) {
    return (
      <div className="mx-auto max-w-7xl animate-pulse px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-12 gap-10">
          <div className="col-span-12 aspect-[3/4] bg-[#F4F0EA] lg:col-span-7" />
          <div className="col-span-12 lg:col-span-5">
            <div className="h-6 w-1/2 bg-[#F4F0EA]" />
            <div className="mt-4 h-10 w-3/4 bg-[#F4F0EA]" />
            <div className="mt-6 h-24 bg-[#F4F0EA]" />
          </div>
        </div>
      </div>
    );
  }

  const discount = product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0;
  const selectedSize = product.sizes.find((s) => s.size === size);
  const lowStock = selectedSize && selectedSize.stock > 0 && selectedSize.stock <= 4;

  const add = () => {
    if (!size) {
      toast.error("Please select a size first");
      return;
    }
    addToCart({ product_id: product.product_id, size, color, qty });
    toast.success(`${product.name} added to your bag`);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post("/reviews", { product_id: product.product_id, ...review });
      toast.success("Thank you — your review is live");
      setReview({ rating: 5, title: "", body: "" });
      const r = await api.get(`/products/${id}`);
      setProduct(r.data);
    } catch (err) {
      toast.error(formatApiError(err, "Sign in to leave a review"));
    } finally {
      setSubmittingReview(false);
    }
  };

  const Accordion = ({ id: accId, title, children }) => (
    <div className="border-b border-[#E7E2D9]">
      <button data-testid={`accordion-${accId}`} onClick={() => setOpenAcc(openAcc === accId ? "" : accId)}
        className="flex w-full items-center justify-between py-4 text-left">
        <span className="text-[11px] uppercase tracking-[0.2em] text-stone-700">{title}</span>
        {openAcc === accId ? <Minus size={14} /> : <Plus size={14} />}
      </button>
      {openAcc === accId && <div className="pb-5 text-sm font-light leading-relaxed text-stone-600">{children}</div>}
    </div>
  );

  return (
    <div data-testid="product-page" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <p className="text-[10px] uppercase tracking-[0.22em] text-stone-400">
        <Link to="/" className="hover:text-[#B38F52]">Home</Link> / <Link to="/shop" className="hover:text-[#B38F52]">Shop</Link> / {product.name}
      </p>
      <div className="mt-6 grid grid-cols-12 gap-10">
        <div className="col-span-12 lg:col-span-7">
          <div className="relative aspect-[3/4] overflow-hidden bg-[#F4F0EA]">
            <img src={product.images[activeImg]} alt={product.name} data-testid="product-main-image" className="h-full w-full object-cover" />
            {product.tag && (
              <span className="absolute left-4 top-4 bg-[#FAF8F5]/90 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-stone-700">{product.tag}</span>
            )}
          </div>
          <div className="mt-3 flex gap-3">
            {product.images.map((img, i) => (
              <button key={i} data-testid={`thumbnail-${i}`} onClick={() => setActiveImg(i)}
                className={`aspect-[3/4] w-20 overflow-hidden border ${activeImg === i ? "border-[#121212]" : "border-transparent"}`}>
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
            {product.video_url && (
              <div className="grid aspect-[3/4] w-20 place-items-center border border-[#E7E2D9] text-[10px] uppercase tracking-widest text-stone-400">Video</div>
            )}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <Eyebrow>{product.category} · {product.sku}</Eyebrow>
          <h1 data-testid="product-name" className="mt-3 font-serif-display text-3xl font-normal leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
          <div className="mt-3 flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-sm">
              <Star size={14} className="fill-[#C8A265] text-[#C8A265]" /> {product.rating}
            </span>
            <span className="text-xs text-stone-400">{product.reviews_count} reviews</span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span data-testid="product-price" className="text-2xl font-medium tracking-tight">{inr(product.price)}</span>
            {discount > 0 && (
              <>
                <span className="text-base text-stone-400 line-through">{inr(product.mrp)}</span>
                <span className="bg-[#F4EBE3] px-2 py-1 text-xs text-[#44342D]">{discount}% off</span>
              </>
            )}
          </div>
          <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-stone-400">MRP inclusive of all taxes</p>
          <p className="mt-5 text-sm font-light leading-relaxed text-stone-600">{product.description}</p>

          <div className="mt-7">
            <p className="text-[11px] uppercase tracking-[0.2em] text-stone-700">Colour — {color}</p>
            <div className="mt-3 flex gap-3">
              {product.colors.map((c) => (
                <button key={c.name} data-testid={`color-swatch-${c.name.toLowerCase().replace(/\s+/g, "-")}`}
                  onClick={() => setColor(c.name)} aria-label={c.name}
                  className={`h-9 w-9 rounded-full border-2 transition-colors ${color === c.name ? "border-[#121212]" : "border-[#E7E2D9]"}`}
                  style={{ background: c.hex }} />
              ))}
            </div>
          </div>

          <div className="mt-7">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.2em] text-stone-700">Size {size && `— ${size}`}</p>
              <button data-testid="size-guide-button" onClick={() => setSizeGuideOpen(true)} className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#B38F52]">
                <Ruler size={13} /> Size guide
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {product.sizes.map((s) => (
                <button key={s.size} data-testid={`size-btn-${s.size}`} onClick={() => s.stock > 0 && setSize(s.size)} disabled={s.stock === 0}
                  className={`grid h-11 w-14 place-items-center border text-sm transition-colors duration-300 ${
                    s.stock === 0 ? "cursor-not-allowed border-[#EDE8DF] text-stone-300 line-through"
                    : size === s.size ? "border-[#121212] bg-[#121212] text-[#FAF8F5]" : "border-[#E7E2D9] hover:border-[#C8A265]"
                  }`}>
                  {s.size}
                </button>
              ))}
            </div>
            {lowStock && <p data-testid="low-stock-note" className="mt-2 text-xs text-[#B38F52]">Only {selectedSize.stock} left in this size</p>}
            {size && selectedSize?.stock === 0 && <p className="mt-2 text-xs text-stone-400">Out of stock in this size</p>}
          </div>

          <div className="mt-8 flex gap-3">
            <div className="flex items-center border border-[#E7E2D9]">
              <button data-testid="qty-minus" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))} className="px-3.5 py-3"><Minus size={14} /></button>
              <span data-testid="qty-display" className="w-8 text-center text-sm">{qty}</span>
              <button data-testid="qty-plus" aria-label="Increase quantity" onClick={() => setQty(Math.min(10, qty + 1))} className="px-3.5 py-3"><Plus size={14} /></button>
            </div>
            <button data-testid="add-to-cart-button" onClick={add}
              className="flex-1 bg-[#121212] px-6 py-3.5 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors duration-300 hover:bg-[#B38F52]">
              Add to bag — {inr(product.price * qty)}
            </button>
            <button data-testid="pdp-wishlist-button" aria-label="Toggle wishlist" onClick={() => toggleWishlist(product.product_id)}
              className="border border-[#E7E2D9] px-4 hover:border-[#C8A265]">
              <Heart size={16} className={wishlist.includes(product.product_id) ? "fill-[#C8A265] text-[#C8A265]" : ""} />
            </button>
          </div>
          <div className="mt-4 flex gap-4 text-[10px] uppercase tracking-[0.18em] text-stone-400">
            <span>Free shipping over ₹2,500</span><span>·</span><span>COD available</span><span>·</span><span>7-day returns</span>
          </div>

          <div className="mt-8">
            <Accordion id="fabric" title="Fabric & Wash Care">
              <p><span className="font-medium">Fabric:</span> {product.fabric}</p>
              <p className="mt-2"><span className="font-medium">Care:</span> {product.wash_care}</p>
            </Accordion>
            <Accordion id="fit" title="Fit & Model">
              <p><span className="font-medium">Fit:</span> {product.fit}</p>
              <p className="mt-2"><span className="font-medium">Model:</span> {product.model_stats}</p>
            </Accordion>
            <Accordion id="delivery" title="Delivery & Returns">
              <p>Ships within 48 hours from our Bombay atelier. Delivery in 3–6 working days across India. Free shipping over ₹2,500; ₹99 otherwise. 7-day easy returns on unworn pieces with tags intact. Cash on Delivery available.</p>
            </Accordion>
          </div>
        </div>
      </div>

      {/* reviews */}
      <section data-testid="reviews-section" className="mt-24 grid grid-cols-12 gap-10 border-t border-[#E7E2D9] pt-16">
        <div className="col-span-12 lg:col-span-5">
          <Eyebrow>Muse Reviews</Eyebrow>
          <h2 className="mt-3 font-serif-display text-2xl font-normal sm:text-3xl">What our muses say</h2>
          <div className="mt-8 space-y-6">
            {product.reviews.length === 0 && <p className="text-sm font-light text-stone-500">Be the first to review this piece.</p>}
            {product.reviews.map((r) => (
              <div key={r.review_id} data-testid={`review-${r.review_id}`} className="border-b border-[#EDE8DF] pb-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{r.user_name}</p>
                  <span className="flex items-center gap-1 text-xs text-[#B38F52]">
                    {Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={11} className="fill-[#C8A265] text-[#C8A265]" />)}
                  </span>
                </div>
                <p className="mt-1 font-serif-body text-lg">{r.title}</p>
                <p className="mt-1 text-sm font-light leading-relaxed text-stone-600">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="col-span-12 lg:col-span-6 lg:col-start-7">
          <div className="border border-[#E7E2D9] bg-[#FAF7F2] p-8">
            <p className="font-serif-body text-xl">Write a review</p>
            {user ? (
              <form onSubmit={submitReview} className="mt-5 space-y-4" data-testid="review-form">
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase tracking-[0.18em] text-stone-500">Rating</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} data-testid={`review-star-${n}`} onClick={() => setReview({ ...review, rating: n })} aria-label={`${n} stars`}>
                      <Star size={16} className={n <= review.rating ? "fill-[#C8A265] text-[#C8A265]" : "text-stone-300"} />
                    </button>
                  ))}
                </div>
                <input value={review.title} onChange={(e) => setReview({ ...review, title: e.target.value })} required
                  data-testid="review-title-input" placeholder="Review title"
                  className="w-full border border-[#E7E2D9] bg-white px-4 py-3 text-sm outline-none focus:border-[#C8A265]" />
                <textarea value={review.body} onChange={(e) => setReview({ ...review, body: e.target.value })} required rows={4}
                  data-testid="review-body-input" placeholder="How did it fit, feel, move?"
                  className="w-full border border-[#E7E2D9] bg-white px-4 py-3 text-sm outline-none focus:border-[#C8A265]" />
                <button type="submit" data-testid="review-submit-button" disabled={submittingReview}
                  className="bg-[#121212] px-8 py-3.5 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] disabled:opacity-50">
                  {submittingReview ? "Posting…" : "Post review"}
                </button>
              </form>
            ) : (
              <div className="mt-5">
                <p className="text-sm font-light text-stone-600">Sign in to share your experience with this piece.</p>
                <div className="mt-4 flex gap-3">
                  <Link to="/auth" data-testid="review-signin-link" className="border border-[#121212] px-6 py-3 text-[11px] uppercase tracking-[0.2em]">Sign in</Link>
                  <button onClick={loginWithGoogle} data-testid="review-google-button" className="text-[11px] uppercase tracking-[0.2em] text-[#B38F52]">Continue with Google</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* related */}
      {product.related.length > 0 && (
        <section data-testid="related-products" className="mt-24 border-t border-[#E7E2D9] pt-16">
          <div className="flex items-end justify-between">
            <div>
              <Eyebrow>Complete the look</Eyebrow>
              <h2 className="mt-3 font-serif-display text-2xl font-normal sm:text-3xl">Pairs beautifully with</h2>
            </div>
            <Link to="/outfit-studio" className="link-underline hidden text-[11px] uppercase tracking-[0.2em] text-stone-700 sm:block">Style it in the Studio</Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {product.related.map((p, i) => <ProductCard key={p.product_id} product={p} index={i} />)}
          </div>
        </section>
      )}

      {sizeGuideOpen && (
        <div data-testid="size-guide-modal" className="fixed inset-0 z-[70] grid place-items-center p-4">
          <div className="absolute inset-0 bg-[#121212]/50 backdrop-blur-sm" onClick={() => setSizeGuideOpen(false)} />
          <div className="relative w-full max-w-lg bg-[#FAF8F5] p-8">
            <div className="flex items-center justify-between">
              <p className="font-serif-body text-2xl">Size Guide <span className="text-sm text-stone-400">(inches)</span></p>
              <button data-testid="size-guide-close" onClick={() => setSizeGuideOpen(false)} aria-label="Close size guide">✕</button>
            </div>
            <table className="mt-6 w-full text-sm">
              <thead>
                <tr className="border-b border-[#E7E2D9] text-left text-[10px] uppercase tracking-[0.2em] text-stone-500">
                  <th className="py-3">Size</th><th>Bust</th><th>Waist</th><th>Hip</th>
                </tr>
              </thead>
              <tbody>
                {SIZE_GUIDE.map((r) => (
                  <tr key={r.size} className="border-b border-[#EDE8DF]">
                    <td className="py-3 font-medium">{r.size}</td><td>{r.bust}</td><td>{r.waist}</td><td>{r.hip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-xs font-light text-stone-500">Between sizes? Our drapes are forgiving — size down for structure, up for flow.</p>
          </div>
        </div>
      )}
    </div>
  );
}
