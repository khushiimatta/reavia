import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { inr } from "../../lib/api";
import { useShop } from "../../context/ShopContext";
import { ease } from "../motion/Reveal";

export function ProductCard({ product, index = 0 }) {
  const { wishlist, toggleWishlist } = useShop();
  const discount = product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0;
  const wished = wishlist.includes(product.product_id);
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease, delay: (index % 4) * 0.07 }}
    >
      <Link to={`/product/${product.product_id}`} data-testid={`product-card-${product.product_id}`} className="group block">
        <div className="pd-img-wrap relative aspect-[3/4] overflow-hidden bg-[#F4F0EA]">
          <img src={product.images?.[0]} alt={product.name} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          {product.images?.[1] && (
            <img src={product.images[1]} alt="" aria-hidden className="img-alt absolute inset-0 h-full w-full object-cover" loading="lazy" />
          )}
          {product.tag && (
            <span className="absolute left-3 top-3 bg-[#FAF8F5]/90 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-stone-700">
              {product.tag}
            </span>
          )}
          <button
            data-testid={`wishlist-btn-${product.product_id}`}
            aria-label="Toggle wishlist"
            onClick={(e) => { e.preventDefault(); toggleWishlist(product.product_id); }}
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-[#FAF8F5]/90 text-stone-700 opacity-0 transition-opacity duration-300 hover:text-[#B38F52] focus:opacity-100 group-hover:opacity-100"
          >
            <Heart size={15} className={wished ? "fill-[#C8A265] text-[#C8A265]" : ""} />
          </button>
        </div>
        <div className="pt-4">
          <h4 className="font-serif-body text-lg leading-tight">{product.name}</h4>
          <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-stone-500">{product.palette_family}</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-sm font-medium tracking-tight text-stone-900">{inr(product.price)}</span>
            {discount > 0 && (
              <>
                <span className="text-xs text-stone-400 line-through">{inr(product.mrp)}</span>
                <span className="text-xs text-[#B38F52]">{discount}% off</span>
              </>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
