import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Bookmark, Share2, ShoppingBag, Star } from "lucide-react";
import { toast } from "sonner";
import { api, inr } from "../lib/api";
import { useShop } from "../context/ShopContext";
import { ProductCard } from "../components/shop/ProductCard";
import { MaskedLines, Reveal, Eyebrow, SectionHeading, ease } from "../components/motion/Reveal";

const HERO_IMG = "https://images.unsplash.com/photo-1740069730187-ecb90018bed2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwyfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85";
const HERO_DETAIL = "https://images.unsplash.com/photo-1779406970957-71df0abe57f8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHw0fHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85";
const MARQUEE = "ATELIER EDITIONS  ·  PURE SILK & CUPRO DRAPERY  ·  REAVIA STATEMENT TOPS  ·  DESIGNED IN BOMBAY  ·  ARCHITECTURAL SILHOUETTES  ·  INDIA-WIDE COMPLIMENTARY SHIPPING OVER ₹2,500  ·  ";

// Pinterest-style visual moodboard categories
const MOODBOARDS = [
  { name: "Sundowner & Soiree", img: HERO_IMG, link: "/shop?occasion=Sundowner+%26+Soiree", tall: true },
  { name: "Warm Earth Palette", img: "https://images.unsplash.com/photo-1571513800374-df1bbe650e56?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHwxfHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85", link: "/shop?palette=Warm+Earth" },
  { name: "Campus Chic & Brunch", img: "https://images.unsplash.com/photo-1751385489358-05fbf5fafb0c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwzfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85", link: "/shop?occasion=Campus+Chic+%26+Brunch" },
  { name: "Cool Monochrome", img: "https://images.unsplash.com/photo-1645996830718-127f7e4f74fc?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHw0fHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85", link: "/shop?palette=Cool+Monochrome", tall: true },
  { name: "Effortless Layering", img: "https://images.unsplash.com/photo-1589351189946-b8eb5e170ba6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwxfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85", link: "/shop" },
  { name: "Gallery Evenings", img: "https://images.unsplash.com/photo-1659522761084-79196b64abe4?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHx3b21hbiUyMHdlYXJpbmclMjBjaGljJTIwc2lsayUyMHRvcCUyMGZhc2hpb24lMjBzdHVkaW8lMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85", link: "/shop?occasion=Gallery+Evenings+%26+Dinner" },
];

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  return (
    <section ref={ref} data-testid="hero-section" className="relative overflow-hidden cv-border border-b grain">
      <div className="mx-auto grid max-w-7xl grid-cols-12 gap-6 px-4 pb-16 pt-14 sm:px-6 lg:gap-10 lg:px-8 lg:pt-20">
        <div className="col-span-12 flex flex-col justify-between lg:col-span-7 lg:pr-12">
          <div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.2 }}>
              <Eyebrow>Atelier Edit · Winter 2026</Eyebrow>
            </motion.div>
            <h1 data-testid="hero-headline" className="mt-6 font-serif-display text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl lg:text-[4.4rem]">
              <MaskedLines delay={0.3} lines={[<>Tops that speak</>, <>in <em className="cv-accent-text">silhouettes,</em></>, <>not noise.</>]} />
            </h1>
            <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 0.9 }}
              className="mt-7 max-w-md text-base font-light leading-relaxed text-stone-600 sm:text-lg">
              Statement tops drafted like architecture and draped like poetry — quiet luxury, calibrated for Indian light and Indian skin.
            </motion.p>
          </div>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease, delay: 1.1 }}
            className="mt-10 flex flex-wrap items-center gap-4">
            <Link to="/shop" data-testid="hero-shop-cta"
              className="group inline-flex items-center gap-3 bg-[#121212] px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors duration-300 cv-accent-bg">
              Shop statement tops <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link to="/outfit-studio" data-testid="hero-studio-cta"
              className="link-underline inline-flex items-center gap-2 px-2 py-4 text-[11px] uppercase tracking-[0.22em] text-stone-700">
              Enter the Outfit Studio
            </Link>
          </motion.div>
        </div>
        <div className="relative col-span-12 mt-10 lg:col-span-5 lg:mt-0">
          <motion.div initial={{ clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} transition={{ duration: 1.3, ease, delay: 0.45 }}
            className="relative aspect-[3/4] overflow-hidden bg-[#F4F0EA]">
            <motion.img src={HERO_IMG} alt="REAVIA muse wearing an organza statement top in warm afternoon light" data-testid="hero-image"
              className="h-full w-full object-cover" style={{ y: imgY }} initial={{ scale: 1.15 }} animate={{ scale: 1.05 }} transition={{ duration: 1.6, ease, delay: 0.45 }} />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 24, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: -4 }} transition={{ duration: 0.9, ease, delay: 1.2 }}
            className="absolute -left-6 bottom-10 hidden w-36 border cv-border bg-white p-2 shadow-[0_18px_40px_-20px_rgba(18,18,18,0.35)] sm:block lg:-left-14">
            <img src={HERO_DETAIL} alt="Sheer organza atelier detail" className="aspect-square w-full object-cover" />
            <p className="mt-2 font-serif-body text-xs italic text-stone-600">organza, hand-fluted</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function PinCard({ pin }) {
  const [saved, setSaved] = useState(false);
  const save = (e) => {
    e.preventDefault();
    setSaved((s) => !s);
    toast.success(saved ? "Removed from your board" : "Saved to your board");
  };
  const share = async (e) => {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(`${pin.title} — REAVIA ${pin.product_id ? `${window.location.origin}/product/${pin.product_id}` : window.location.origin}`);
      toast.success("Pin link copied");
    } catch { /* ignore */ }
  };
  const inner = (
    <div data-testid={`pin-${pin.pin_id}`} className="group relative overflow-hidden bg-[#F4F0EA]">
      <img src={pin.image} alt={pin.title} className="w-full object-cover transition-transform duration-1000 group-hover:scale-105" style={{ aspectRatio: `1/${pin.ratio}` }} loading="lazy" />
      <div className="absolute inset-0 bg-[#121212]/0 transition-colors duration-500 group-hover:bg-[#121212]/35" />
      <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
        <button onClick={save} data-testid={`pin-save-${pin.pin_id}`} aria-label="Save pin"
          className={`grid h-9 w-9 place-items-center rounded-full shadow ${saved ? "cv-accent-bg text-white" : "bg-white/95 text-stone-800"}`}>
          <Bookmark size={15} className={saved ? "fill-current" : ""} />
        </button>
        <button onClick={share} data-testid={`pin-share-${pin.pin_id}`} aria-label="Share pin" className="grid h-9 w-9 place-items-center rounded-full bg-white/95 text-stone-800 shadow">
          <Share2 size={15} />
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-0 translate-y-2 p-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <p className="text-sm font-light text-[#FAF8F5]">{pin.title}</p>
        {pin.product_id && (
          <span className="mt-2 inline-flex items-center gap-2 bg-white/95 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-stone-800">
            <ShoppingBag size={11} /> Shop · {inr(pin.price)}
          </span>
        )}
      </div>
    </div>
  );
  return pin.product_id ? <Link to={`/product/${pin.product_id}`}>{inner}</Link> : inner;
}

export default function Home() {
  const { products } = useShop();
  const [articles, setArticles] = useState([]);
  const [pins, setPins] = useState([]);
  const [nlEmail, setNlEmail] = useState("");

  useEffect(() => {
    api.get("/journal").then((r) => setArticles(r.data)).catch(() => {});
    api.get("/inspiration").then((r) => setPins(r.data)).catch(() => {});
  }, []);

  const bestsellers = products.filter((p) => p.is_bestseller);
  const featured = products.filter((p) => p.is_featured);

  const subscribe = async (e) => {
    e.preventDefault();
    if (!nlEmail.includes("@")) { toast.error("Please enter a valid email address"); return; }
    try { await api.post(`/newsletter?email=${encodeURIComponent(nlEmail)}`); toast.success("Welcome to the Atelier list"); setNlEmail(""); }
    catch { toast.error("Could not subscribe right now"); }
  };

  return (
    <div data-testid="home-page">
      <Hero />

      <div data-testid="editorial-marquee" className="overflow-hidden border-b cv-border bg-white/60 py-4">
        <div className="animate-marquee flex w-max whitespace-nowrap font-serif-body text-xs uppercase tracking-[0.25em] text-stone-700">
          {[0, 1].map((n) => (<span key={n} className="pr-6">{MARQUEE}</span>))}
        </div>
      </div>

      {/* Pinterest-style moodboard categories */}
      <section data-testid="moodboard-categories" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="flex items-end justify-between">
          <SectionHeading eyebrow="Shop the Mood" title={<>Visual edits, <em className="cv-accent-text">pinned for you</em></>} />
          <Reveal delay={0.1}>
            <Link to="/collections" data-testid="all-moodboards-link" className="link-underline hidden text-[11px] uppercase tracking-[0.22em] text-stone-700 sm:block">All moodboards</Link>
          </Reveal>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {MOODBOARDS.map((m, i) => (
            <Reveal key={m.name} delay={i * 0.06} className={m.tall ? "row-span-2" : ""}>
              <Link to={m.link} data-testid={`moodboard-${m.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                className={`group relative block overflow-hidden bg-[#F4F0EA] ${m.tall ? "aspect-[3/5]" : "aspect-[4/3]"}`}>
                <img src={m.img} alt={m.name} className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" loading="lazy" />
                <div className="absolute inset-0 bg-[#121212]/20 transition-colors duration-500 group-hover:bg-[#121212]/40" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="font-serif-body text-lg text-[#FAF8F5] drop-shadow">{m.name}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#EAE3D2]">
                    Shop the mood <ArrowRight size={11} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* shoppable products */}
      <section data-testid="featured-collection" className="border-y cv-border bg-white/50">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="grid grid-cols-12 items-end gap-6">
            <div className="col-span-12 lg:col-span-8">
              <SectionHeading eyebrow="The Collection" title={<>Pieces drafted with <em className="cv-accent-text">intent</em></>} />
            </div>
            <Reveal className="col-span-12 lg:col-span-4 lg:text-right" delay={0.15}>
              <Link to="/shop" data-testid="view-all-products-link" className="link-underline inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-stone-700">
                View the full edit <ArrowRight size={13} />
              </Link>
            </Reveal>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {(featured.length ? featured : products).slice(0, 4).map((p, i) => (<ProductCard key={p.product_id} product={p} index={i} />))}
          </div>
        </div>
      </section>

      {/* Pinterest-style masonry inspiration feed */}
      <section data-testid="inspiration-feed" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <SectionHeading eyebrow="Trending Inspiration" title={<>Your fashion <em className="cv-accent-text">moodboard</em></>} />
        <p className="mt-4 max-w-md text-sm font-light text-stone-600">Save what you love, share what inspires you, shop what moves you.</p>
        <div className="masonry mt-12" data-testid="masonry-grid">
          {pins.map((pin) => (<div key={pin.pin_id} className="masonry-item"><PinCard pin={pin} /></div>))}
        </div>
      </section>

      {/* bestsellers */}
      <section data-testid="bestsellers" className="border-y cv-border bg-[#121212] text-[#FAF8F5]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="flex items-end justify-between">
            <Reveal>
              <p className="text-xs uppercase tracking-[0.22em] text-[#C8A265]">Most Loved</p>
              <h2 className="mt-3 font-serif-display text-2xl font-normal tracking-tight sm:text-3xl lg:text-4xl">The pieces our muses reorder</h2>
            </Reveal>
            <Reveal delay={0.1} className="hidden sm:block">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-stone-400">
                <Star size={13} className="fill-[#C8A265] text-[#C8A265]" /> Rated 4.9 by 200+ muses
              </div>
            </Reveal>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-x-5 gap-y-10 lg:grid-cols-2">
            {(bestsellers.length ? bestsellers : products).slice(0, 2).map((p, i) => (
              <motion.div key={p.product_id} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.8, ease, delay: i * 0.12 }}>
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

      {/* journal */}
      <section data-testid="journal-preview" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <SectionHeading eyebrow="The Journal" title="Essays on dressing well" />
        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          {articles.slice(0, 2).map((a, i) => (
            <Reveal key={a.article_id} delay={i * 0.1}>
              <Link to="/journal" data-testid={`journal-card-${a.article_id}`} className="group grid grid-cols-5 gap-6">
                <div className="col-span-2 overflow-hidden bg-[#F4F0EA]">
                  <img src={a.image_url} alt={a.title} className="aspect-[3/4] w-full object-cover transition-transform duration-1000 group-hover:scale-105" loading="lazy" />
                </div>
                <div className="col-span-3 flex flex-col justify-center">
                  <p className="text-[10px] uppercase tracking-[0.22em] cv-accent-text">{a.category} · {a.read_time}</p>
                  <h4 className="mt-2 font-serif-body text-xl leading-snug sm:text-2xl">{a.title}</h4>
                  <p className="mt-2 text-sm font-light leading-relaxed text-stone-600">{a.summary}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* newsletter */}
      <section data-testid="newsletter-section" className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="grid grid-cols-12 items-center gap-8 border cv-border bg-[#121212] px-6 py-14 sm:px-12">
          <div className="col-span-12 lg:col-span-7">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C8A265]">The Atelier List</p>
            <h2 className="mt-3 font-serif-display text-2xl font-normal tracking-tight text-[#FAF8F5] sm:text-3xl">First looks, private drops, styling notes.</h2>
            <p className="mt-3 max-w-md text-sm font-light text-stone-400">One considered letter a week. No noise — like our clothes.</p>
          </div>
          <form onSubmit={subscribe} className="col-span-12 lg:col-span-5" data-testid="newsletter-form">
            <div className="flex border border-stone-700 focus-within:border-[#C8A265]">
              <input type="email" value={nlEmail} onChange={(e) => setNlEmail(e.target.value)} data-testid="newsletter-email-input"
                placeholder="your@email.com" className="w-full bg-transparent px-5 py-4 text-sm text-[#FAF8F5] outline-none placeholder:text-stone-500" />
              <button type="submit" data-testid="newsletter-submit-button"
                className="shrink-0 cv-accent-bg px-6 text-[11px] uppercase tracking-[0.2em] text-white transition-opacity duration-300 hover:opacity-90">Join</button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
