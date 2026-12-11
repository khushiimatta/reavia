import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Star } from "lucide-react";
import { toast } from "sonner";
import { api, inr } from "../lib/api";
import { useShop } from "../context/ShopContext";
import { ProductCard } from "../components/shop/ProductCard";
import { MaskedLines, Reveal, Eyebrow, SectionHeading, ease } from "../components/motion/Reveal";

const HERO_IMG = "https://images.unsplash.com/photo-1740069730187-ecb90018bed2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwyfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85";
const HERO_DETAIL = "https://images.unsplash.com/photo-1779406970957-71df0abe57f8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHw0fHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85";
const MARQUEE = "ATELIER EDITIONS  ·  PURE SILK & CUPRO DRAPERY  ·  REAVIA STATEMENT TOPS  ·  DESIGNED IN BOMBAY  ·  ARCHITECTURAL SILHOUETTES  ·  INDIA-WIDE COMPLIMENTARY SHIPPING OVER ₹2,500  ·  ";

const PALETTES = [
  { key: "Warm Earth", hex: "#C8A265", desc: "Gilded ochre, champagne rose, terracotta dusk" },
  { key: "Neutral Champagne", hex: "#EAE3D2", desc: "Ivory bone, dusty nude, warm sand" },
  { key: "Cool Monochrome", hex: "#1A1A1A", desc: "Deep obsidian, alabaster, midnight charcoal" },
];

const OCCASION_TILES = [
  { name: "Sundowner & Soiree", img: HERO_IMG },
  { name: "Gallery Evenings & Dinner", img: "https://images.unsplash.com/photo-1645996830718-127f7e4f74fc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHw0fHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85" },
  { name: "Campus Chic & Brunch", img: "https://images.unsplash.com/photo-1751385489358-05fbf5fafb0c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwzfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85" },
];

const INSTAGRAM = [
  { img: HERO_IMG, caption: "Aurelia catching golden hour in Bandra", likes: "1.4k" },
  { img: HERO_DETAIL, caption: "Atelier notes: organic body contouring", likes: "980" },
  { img: OCCASION_TILES[1].img, caption: "Celeste styled for after-hours", likes: "2.1k" },
  { img: "https://images.unsplash.com/photo-1664076458686-3449062080ac?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwxfHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85", caption: "True neutrals, warm undertones", likes: "1.7k" },
];

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);

  return (
    <section ref={ref} data-testid="hero-section" className="relative overflow-hidden border-b border-[#E7E2D9] grain">
      <div className="mx-auto grid max-w-7xl grid-cols-12 gap-6 px-4 pb-16 pt-14 sm:px-6 lg:gap-10 lg:px-8 lg:pt-20">
        <div className="col-span-12 flex flex-col justify-between lg:col-span-7 lg:pr-12">
          <div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.2 }}>
              <Eyebrow>Atelier Edit · Winter 2026</Eyebrow>
            </motion.div>
            <h1 data-testid="hero-headline" className="mt-6 font-serif-display text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl lg:text-[4.4rem]">
              <MaskedLines
                delay={0.3}
                lines={[
                  <>Tops that speak</>,
                  <>in <em className="text-[#B38F52]">silhouettes,</em></>,
                  <>not noise.</>,
                ]}
              />
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease, delay: 0.9 }}
              className="mt-7 max-w-md text-base font-light leading-relaxed text-stone-600 sm:text-lg"
            >
              Statement tops drafted like architecture and draped like poetry — quiet luxury, calibrated for Indian light and Indian skin.
            </motion.p>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease, delay: 1.1 }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <Link to="/shop" data-testid="hero-shop-cta"
              className="group inline-flex items-center gap-3 bg-[#121212] px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors duration-300 hover:bg-[#B38F52]">
              Shop statement tops
              <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link to="/outfit-studio" data-testid="hero-studio-cta"
              className="link-underline inline-flex items-center gap-2 px-2 py-4 text-[11px] uppercase tracking-[0.22em] text-stone-700">
              Enter the Outfit Studio
            </Link>
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.4 }}
            className="mt-14 hidden items-end gap-10 lg:flex"
          >
            <div>
              <p className="font-serif-display text-3xl">40+</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-stone-500">Atelier styles</p>
            </div>
            <div className="h-10 w-px bg-[#E7E2D9]" />
            <div>
              <p className="font-serif-display text-3xl">4.9</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-stone-500">Muse rating</p>
            </div>
            <div className="h-10 w-px bg-[#E7E2D9]" />
            <div>
              <p className="font-serif-display text-3xl">7-day</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-stone-500">Easy returns</p>
            </div>
          </motion.div>
        </div>
        <div className="relative col-span-12 mt-10 lg:col-span-5 lg:mt-0">
          <motion.div
            initial={{ clipPath: "inset(100% 0 0 0)" }}
            animate={{ clipPath: "inset(0% 0 0 0)" }}
            transition={{ duration: 1.3, ease, delay: 0.45 }}
            className="relative aspect-[3/4] overflow-hidden bg-[#F4F0EA]"
          >
            <motion.img
              src={HERO_IMG}
              alt="REAVIA muse wearing an organza statement top in warm afternoon light"
              data-testid="hero-image"
              className="h-full w-full object-cover"
              style={{ y: imgY }}
              initial={{ scale: 1.15 }}
              animate={{ scale: 1.05 }}
              transition={{ duration: 1.6, ease, delay: 0.45 }}
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 24, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -4 }}
            transition={{ duration: 0.9, ease, delay: 1.2 }}
            className="absolute -left-6 bottom-10 hidden w-36 border border-[#E7E2D9] bg-[#FAF8F5] p-2 shadow-[0_18px_40px_-20px_rgba(18,18,18,0.35)] sm:block lg:-left-14"
          >
            <img src={HERO_DETAIL} alt="Sheer organza atelier detail" className="aspect-square w-full object-cover" />
            <p className="mt-2 font-serif-body text-xs italic text-stone-600">organza, hand-fluted</p>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.5 }}
            className="absolute -right-1 top-6 hidden rotate-90 text-[10px] uppercase tracking-[0.3em] text-stone-500 lg:block"
          >
            01 / 06 — The Aurelia
          </motion.p>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { products } = useShop();
  const [articles, setArticles] = useState([]);
  const [palette, setPalette] = useState("Warm Earth");
  const [nlEmail, setNlEmail] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/journal").then((r) => setArticles(r.data)).catch(() => {});
  }, []);

  const bestsellers = products.filter((p) => p.is_bestseller);
  const newArrivals = products.filter((p) => p.is_new);
  const featured = products.filter((p) => p.is_featured);
  const paletteProducts = products.filter((p) => p.palette_family === palette);

  const subscribe = async (e) => {
    e.preventDefault();
    if (!nlEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    try {
      await api.post(`/newsletter?email=${encodeURIComponent(nlEmail)}`);
      toast.success("Welcome to the Atelier list");
      setNlEmail("");
    } catch {
      toast.error("Could not subscribe right now");
    }
  };

  return (
    <div data-testid="home-page">
      <Hero />

      {/* editorial marquee */}
      <div data-testid="editorial-marquee" className="overflow-hidden border-b border-[#E7E2D9] bg-[#FAF7F2] py-4">
        <div className="animate-marquee flex w-max whitespace-nowrap font-serif-body text-xs uppercase tracking-[0.25em] text-stone-700">
          {[0, 1].map((n) => (
            <span key={n} className="pr-6">{MARQUEE}</span>
          ))}
        </div>
      </div>

      {/* featured collection */}
      <section data-testid="featured-collection" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-12 items-end gap-6">
          <div className="col-span-12 lg:col-span-8">
            <SectionHeading eyebrow="02 — The Collection" title={<>Pieces drafted with <em className="text-[#B38F52]">intent</em></>} />
          </div>
          <Reveal className="col-span-12 lg:col-span-4 lg:text-right" delay={0.15}>
            <Link to="/shop" data-testid="view-all-products-link" className="link-underline inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-stone-700">
              View the full edit <ArrowRight size={13} />
            </Link>
          </Reveal>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {(featured.length ? featured : products).slice(0, 4).map((p, i) => (
            <ProductCard key={p.product_id} product={p} index={i} />
          ))}
        </div>
      </section>

      {/* new arrivals + occasion bento */}
      <section data-testid="new-arrivals" className="border-y border-[#E7E2D9] bg-[#F4F0EA]/60">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <SectionHeading eyebrow="03 — New Arrivals" title="Fresh from the cutting table" />
          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3">
            {(newArrivals.length ? newArrivals : products).slice(0, 3).map((p, i) => (
              <ProductCard key={p.product_id} product={p} index={i} />
            ))}
          </div>

          <div data-testid="shop-by-occasion" className="mt-24">
            <SectionHeading eyebrow="04 — Shop by Occasion" title="Dressed for every hour" />
            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-3">
              {OCCASION_TILES.map((tile, i) => (
                <Reveal key={tile.name} delay={i * 0.1}>
                  <Link
                    to={`/shop?occasion=${encodeURIComponent(tile.name)}`}
                    data-testid={`occasion-tile-${i}`}
                    className="group relative block aspect-[4/5] overflow-hidden bg-[#EAE3D2]"
                  >
                    <img src={tile.img} alt={tile.name} className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" loading="lazy" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-[#121212]/55 p-5 backdrop-blur-[2px]">
                      <p className="font-serif-body text-xl text-[#FAF8F5]">{tile.name}</p>
                      <ArrowRight size={16} className="text-[#C8A265] transition-transform duration-300 group-hover:translate-x-1" />
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* shop by colour palette */}
      <section data-testid="shop-by-palette" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-12 gap-10">
          <div className="col-span-12 lg:col-span-4">
            <SectionHeading eyebrow="05 — Colour, Kindly" title={<>Palettes that love <em className="text-[#B38F52]">your light</em></>} />
            <Reveal delay={0.15}>
              <p className="mt-5 max-w-sm text-sm font-light leading-relaxed text-stone-600">
                Every REAVIA shade is calibrated against warm, cool and neutral undertones — golden, olive and deep complexions included. Explore what draws you; there are no rules here, only inspiration.
              </p>
            </Reveal>
            <div className="mt-8 flex flex-col gap-3">
              {PALETTES.map((p) => (
                <button
                  key={p.key}
                  data-testid={`filter-palette-${p.key.toLowerCase().replace(/\s+/g, "-")}`}
                  onClick={() => setPalette(p.key)}
                  className={`flex items-center justify-between border px-5 py-4 text-left transition-colors duration-300 ${
                    palette === p.key ? "border-[#121212] bg-[#121212] text-[#FAF8F5]" : "border-[#E7E2D9] hover:border-[#C8A265]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="h-4 w-4 rounded-full border border-stone-300" style={{ background: p.hex }} />
                    <span className="font-serif-body text-lg">{p.key}</span>
                  </span>
                  <span className={`text-[10px] uppercase tracking-[0.18em] ${palette === p.key ? "text-[#C8A265]" : "text-stone-400"}`}>
                    {products.filter((x) => x.palette_family === p.key).length} pieces
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="col-span-12 lg:col-span-8">
            <div className="grid grid-cols-2 gap-x-5 gap-y-10">
              {(paletteProducts.length ? paletteProducts : products).slice(0, 4).map((p, i) => (
                <ProductCard key={p.product_id} product={p} index={i} />
              ))}
            </div>
            <Reveal className="mt-10 lg:text-right">
              <Link to={`/shop?palette=${encodeURIComponent(palette)}`} data-testid="palette-view-all-link"
                className="link-underline inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-stone-700">
                Shop the {palette} palette <ArrowRight size={13} />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* bestsellers */}
      <section data-testid="bestsellers" className="border-y border-[#E7E2D9] bg-[#121212] text-[#FAF8F5]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="flex items-end justify-between">
            <Reveal>
              <p className="text-xs uppercase tracking-[0.22em] text-[#C8A265]">06 — Most Loved</p>
              <h2 className="mt-3 font-serif-display text-2xl font-normal tracking-tight sm:text-3xl lg:text-4xl">
                The pieces our muses reorder
              </h2>
            </Reveal>
            <Reveal delay={0.1} className="hidden sm:block">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-stone-400">
                <Star size={13} className="fill-[#C8A265] text-[#C8A265]" /> Rated 4.9 by 200+ muses
              </div>
            </Reveal>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-2 xl:grid-cols-2">
            {(bestsellers.length ? bestsellers : products).slice(0, 2).map((p, i) => (
              <motion.div key={p.product_id} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.8, ease, delay: i * 0.12 }}>
                <Link to={`/product/${p.product_id}`} data-testid={`bestseller-${p.product_id}`} className="group grid grid-cols-2 gap-6">
                  <div className="pd-img-wrap relative aspect-[3/4] overflow-hidden bg-stone-800">
                    <img src={p.images?.[0]} alt={p.name} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                    {p.images?.[1] && <img src={p.images[1]} alt="" aria-hidden className="img-alt absolute inset-0 h-full w-full object-cover" loading="lazy" />}
                  </div>
                  <div className="flex flex-col justify-between py-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A265]">{p.tag}</p>
                      <h4 className="mt-2 font-serif-body text-xl leading-tight sm:text-2xl">{p.name}</h4>
                      <p className="mt-2 hidden text-sm font-light leading-relaxed text-stone-400 sm:block">{p.fit}</p>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="text-base font-medium">{inr(p.price)}</span>
                      <span className="text-xs text-stone-500 line-through">{inr(p.mrp)}</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* outfit studio promo */}
      <section data-testid="outfit-studio-promo" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-12 items-center gap-10">
          <div className="col-span-12 lg:col-span-6">
            <Reveal>
              <Eyebrow>07 — Signature Experience</Eyebrow>
              <h2 className="mt-3 font-serif-display text-2xl font-normal tracking-tight sm:text-3xl lg:text-4xl">
                The REAVIA <em className="text-[#B38F52]">Outfit Studio</em>
              </h2>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-5 max-w-md text-base font-light leading-relaxed text-stone-600">
                A styling atelier in your pocket. Pair a statement top with silk trousers, pleated skirts, sculptural hoops and mules — build the look, save it, share it, and take home exactly the pieces you love.
              </p>
            </Reveal>
            <Reveal delay={0.2} className="mt-8">
              <Link to="/outfit-studio" data-testid="studio-promo-cta"
                className="group inline-flex items-center gap-3 border border-[#121212] px-8 py-4 text-[11px] uppercase tracking-[0.22em] transition-colors duration-300 hover:bg-[#121212] hover:text-[#FAF8F5]">
                Start styling <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Reveal>
          </div>
          <Reveal className="col-span-12 lg:col-span-6" delay={0.15}>
            <div className="grid grid-cols-3 gap-3">
              {[HERO_IMG, OCCASION_TILES[1].img, HERO_DETAIL].map((img, i) => (
                <div key={i} className={`overflow-hidden bg-[#F4F0EA] ${i === 1 ? "mt-8" : ""}`}>
                  <img src={img} alt="" className="aspect-[3/4] w-full object-cover" loading="lazy" />
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* brand story */}
      <section data-testid="brand-story" className="border-y border-[#E7E2D9] bg-[#F4F0EA]/60">
        <div className="mx-auto grid max-w-7xl grid-cols-12 items-center gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <Reveal className="col-span-12 lg:col-span-5">
            <div className="overflow-hidden">
              <img src={HERO_DETAIL} alt="Atelier craftsmanship" className="aspect-[4/5] w-full object-cover" loading="lazy" />
            </div>
          </Reveal>
          <div className="col-span-12 lg:col-span-6 lg:col-start-7">
            <SectionHeading eyebrow="08 — The House" title="Slow fashion, sharp silhouettes" />
            <Reveal delay={0.12}>
              <p className="mt-5 text-base font-light leading-relaxed text-stone-600">
                REAVIA began in a small Bombay atelier with a single belief: a top can carry an entire look. We cut in small batches, drape on real bodies, and finish every seam by hand — quiet luxury without the noise, priced to be lived in.
              </p>
            </Reveal>
            <Reveal delay={0.2} className="mt-8">
              <Link to="/story" data-testid="story-link" className="link-underline inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-stone-700">
                Read our story <ArrowRight size={13} />
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* instagram */}
      <section data-testid="instagram-gallery" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="flex items-end justify-between">
          <SectionHeading eyebrow="09 — @reavia.in" title="Worn by our muses" />
          <Reveal delay={0.1}>
            <a href="https://instagram.com/reavia.in" target="_blank" rel="noopener noreferrer" data-testid="follow-instagram-link"
              className="link-underline hidden text-[11px] uppercase tracking-[0.22em] text-stone-700 sm:block">
              Follow the house
            </a>
          </Reveal>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {INSTAGRAM.map((post, i) => (
            <Reveal key={i} delay={i * 0.08}>
              <div data-testid={`instagram-post-${i}`} className="group relative aspect-square overflow-hidden bg-[#F4F0EA]">
                <img src={post.img} alt={post.caption} className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" loading="lazy" />
                <div className="absolute inset-0 flex flex-col justify-end bg-[#121212]/50 p-4 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <p className="text-xs font-light text-[#FAF8F5]">{post.caption}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[#C8A265]">{post.likes} likes</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* journal */}
      <section data-testid="journal-preview" className="border-y border-[#E7E2D9] bg-[#FAF7F2]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <SectionHeading eyebrow="10 — The Journal" title="Essays on dressing well" />
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            {articles.slice(0, 2).map((a, i) => (
              <Reveal key={a.article_id} delay={i * 0.1}>
                <Link to="/journal" data-testid={`journal-card-${a.article_id}`} className="group grid grid-cols-5 gap-6">
                  <div className="col-span-2 overflow-hidden bg-[#F4F0EA]">
                    <img src={a.image_url} alt={a.title} className="aspect-[3/4] w-full object-cover transition-transform duration-1000 group-hover:scale-105" loading="lazy" />
                  </div>
                  <div className="col-span-3 flex flex-col justify-center">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#B38F52]">{a.category} · {a.read_time}</p>
                    <h4 className="mt-2 font-serif-body text-xl leading-snug sm:text-2xl">{a.title}</h4>
                    <p className="mt-2 text-sm font-light leading-relaxed text-stone-600">{a.summary}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* newsletter */}
      <section data-testid="newsletter-section" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="grid grid-cols-12 items-center gap-8 border border-[#E7E2D9] bg-[#121212] px-6 py-14 sm:px-12">
          <div className="col-span-12 lg:col-span-7">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C8A265]">The Atelier List</p>
            <h2 className="mt-3 font-serif-display text-2xl font-normal tracking-tight text-[#FAF8F5] sm:text-3xl">
              First looks, private drops, styling notes.
            </h2>
            <p className="mt-3 max-w-md text-sm font-light text-stone-400">
              One considered letter a week. No noise — like our clothes.
            </p>
          </div>
          <form onSubmit={subscribe} className="col-span-12 lg:col-span-5" data-testid="newsletter-form">
            <div className="flex border border-stone-700 focus-within:border-[#C8A265]">
              <input
                type="email"
                value={nlEmail}
                onChange={(e) => setNlEmail(e.target.value)}
                data-testid="newsletter-email-input"
                placeholder="your@email.com"
                className="w-full bg-transparent px-5 py-4 text-sm text-[#FAF8F5] outline-none placeholder:text-stone-500"
              />
              <button type="submit" data-testid="newsletter-submit-button"
                className="shrink-0 bg-[#C8A265] px-6 text-[11px] uppercase tracking-[0.2em] text-[#121212] transition-colors duration-300 hover:bg-[#EAE3D2]">
                Join
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
