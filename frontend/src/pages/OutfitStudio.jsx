import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BookmarkPlus, RotateCcw, Share2, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, inr, formatApiError } from "../lib/api";
import { useShop } from "../context/ShopContext";
import { useAuth } from "../context/AuthContext";
import { Eyebrow, ease } from "../components/motion/Reveal";

const SLOTS = [
  { key: "top", label: "Statement Top" },
  { key: "bottom", label: "Bottoms" },
  { key: "shoes", label: "Shoes" },
  { key: "accessory", label: "Accessories" },
];

// flat-lay stage positions (percentages) — matches backend FLATLAY_POS
const POS = {
  top: { left: "10%", top: "4%", width: "80%", height: "34%", zIndex: 1 },
  bottom: { left: "14%", top: "38%", width: "72%", height: "34%", zIndex: 2 },
  shoes: { left: "30%", top: "70%", width: "40%", height: "24%", zIndex: 3 },
  accessory: { left: "66%", top: "14%", width: "26%", height: "20%", zIndex: 4 },
};

export default function OutfitStudio() {
  const { addToCart } = useShop();
  const { user } = useAuth();
  const [catalog, setCatalog] = useState({ tops: [], styling_items: [] });
  const [activeSlot, setActiveSlot] = useState("top");
  const [outfit, setOutfit] = useState({ top: null, bottom: null, shoes: null, accessory: null });
  const [saving, setSaving] = useState(false);
  const [outfitName, setOutfitName] = useState("");

  useEffect(() => {
    api.get("/outfit-studio/items").then((r) => setCatalog(r.data)).catch(() => {});
  }, []);

  const itemsForSlot = useMemo(() => {
    if (activeSlot === "top") {
      return catalog.tops.map((p) => ({ id: p.product_id, name: p.name, image: p.images?.[0], price: p.price, purchasable: true, product_id: p.product_id }));
    }
    return catalog.styling_items
      .filter((i) => i.slot === activeSlot)
      .map((i) => ({ id: i.item_id, name: i.name, image: i.image, price: null, purchasable: false, note: i.note }));
  }, [activeSlot, catalog]);

  const pick = (item) => setOutfit((o) => ({ ...o, [activeSlot]: o[activeSlot]?.id === item.id ? null : item }));
  const removeLayer = (slot) => setOutfit((o) => ({ ...o, [slot]: null }));
  const reset = () => setOutfit({ top: null, bottom: null, shoes: null, accessory: null });
  const chosen = SLOTS.map((s) => outfit[s.key]).filter(Boolean);
  const purchasable = chosen.filter((i) => i.purchasable);
  const total = purchasable.reduce((s, i) => s + (i.price || 0), 0);

  const addAll = () => {
    if (purchasable.length === 0) { toast.error("Add a REAVIA top to your look first"); return; }
    purchasable.forEach((p) => addToCart({ product_id: p.product_id, size: "S", color: "Default", qty: 1 }));
    toast.success("REAVIA pieces added to your bag — confirm size & colour there");
  };

  const save = async () => {
    if (!user) { toast.error("Sign in to save your looks"); return; }
    if (chosen.length === 0) { toast.error("Style at least one piece first"); return; }
    setSaving(true);
    try {
      await api.post("/outfits", { name: outfitName || "Untitled Look", items: chosen });
      toast.success("Look saved to your wardrobe");
      setOutfitName("");
    } catch (err) { toast.error(formatApiError(err, "Could not save this look")); }
    finally { setSaving(false); }
  };

  const share = async () => {
    const text = `My REAVIA look: ${chosen.map((i) => i.name).join(" + ")}`;
    try {
      if (navigator.share) await navigator.share({ title: "My REAVIA Look", text, url: window.location.href });
      else { await navigator.clipboard.writeText(`${text} — ${window.location.href}`); toast.success("Look copied — share it anywhere"); }
    } catch { /* dismissed */ }
  };

  return (
    <div data-testid="outfit-studio-page" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Signature Experience</Eyebrow>
          <h1 className="mt-3 font-serif-display text-3xl font-normal tracking-tight sm:text-4xl">
            The REAVIA <em className="cv-accent-text">Outfit Studio</em>
          </h1>
          <p className="mt-3 max-w-lg text-sm font-light leading-relaxed text-stone-600">
            Build a look piece by piece on the flat-lay. Tap any garment to swap it — the rest of your look stays untouched. REAVIA tops can be taken home; companion pieces are atelier inspiration.
          </p>
        </div>
        <div className="flex gap-3">
          <button data-testid="studio-reset-button" onClick={reset} className="flex items-center gap-2 border cv-border px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] hover:border-[#C8A265]">
            <RotateCcw size={13} /> Reset
          </button>
          <button data-testid="studio-share-button" onClick={share} className="flex items-center gap-2 border cv-border px-4 py-2.5 text-[11px] uppercase tracking-[0.18em] hover:border-[#C8A265]">
            <Share2 size={13} /> Share
          </button>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-12 gap-8">
        {/* flat-lay stage */}
        <div className="col-span-12 lg:col-span-6">
          <div data-testid="outfit-canvas" className="sticky top-32 cv-surface cv-border border p-6">
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.22em] text-stone-500">Flat-lay · tap a garment to change it</p>
              {chosen.length > 0 && <span className="text-[10px] uppercase tracking-[0.16em] cv-accent-text">{chosen.length} piece{chosen.length>1?"s":""}</span>}
            </div>
            <div className="flatlay-stage mt-4 aspect-[4/5] overflow-hidden bg-[#EFEAE1]">
              {SLOTS.map((slot) => {
                const item = outfit[slot.key];
                const pos = POS[slot.key];
                return (
                  <div key={slot.key} data-testid={`flatlay-slot-${slot.key}`} className="flatlay-item"
                    style={{ ...pos, position: "absolute" }}
                    onClick={() => setActiveSlot(slot.key)}
                    title={item ? `Change ${slot.label}` : `Choose ${slot.label}`}>
                    <AnimatePresence mode="wait">
                      {item ? (
                        <motion.div key={item.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ duration: 0.35, ease }} className="relative h-full w-full">
                          <img src={item.image} alt={item.name} />
                          <button data-testid={`remove-${slot.key}`} aria-label={`Remove ${slot.label}`}
                            onClick={(e) => { e.stopPropagation(); removeLayer(slot.key); }}
                            className="absolute -right-2 -top-2 z-10 grid h-7 w-7 place-items-center rounded-full bg-[#121212] text-[#FAF8F5] shadow hover:bg-[#B38F52]">
                            <Trash2 size={12} />
                          </button>
                          <span className="absolute bottom-1 left-1 bg-[#121212]/70 px-2 py-1 text-[8px] uppercase tracking-[0.14em] text-[#FAF8F5] backdrop-blur-[1px]">
                            {item.purchasable ? inr(item.price) : "Inspiration"}
                          </span>
                        </motion.div>
                      ) : (
                        <div className="grid h-full w-full place-items-center border border-dashed border-stone-300/70 bg-white/40">
                          <p className="text-center text-[9px] uppercase tracking-[0.18em] text-stone-400">{slot.label}<br />+ add</p>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 border-t cv-border pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-stone-600">Purchasable total</span>
                <span data-testid="studio-total" className="font-medium">{inr(total)}</span>
              </div>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-stone-400">
                {chosen.length - purchasable.length} inspiration piece(s) — not for sale
              </p>
              <div className="mt-4 flex gap-3">
                <button data-testid="studio-add-all-button" onClick={addAll}
                  className="flex flex-1 items-center justify-center gap-2 bg-[#121212] px-4 py-3.5 text-[11px] uppercase tracking-[0.2em] text-[#FAF8F5] transition-colors duration-300 cv-accent-bg">
                  <ShoppingBag size={14} /> Add REAVIA pieces
                </button>
                <button data-testid="studio-save-button" onClick={save} disabled={saving}
                  className="flex items-center gap-2 border border-[#121212] px-4 py-3.5 text-[11px] uppercase tracking-[0.2em] disabled:opacity-50">
                  <BookmarkPlus size={14} /> Save
                </button>
              </div>
              {user ? (
                <input value={outfitName} onChange={(e) => setOutfitName(e.target.value)} data-testid="outfit-name-input"
                  placeholder="Name this look (optional)"
                  className="mt-3 w-full border cv-border bg-white px-4 py-2.5 text-sm outline-none focus:border-[#C8A265]" />
              ) : (
                <p className="mt-3 text-xs font-light text-stone-500">
                  <Link to="/auth" className="cv-accent-text underline">Sign in</Link> to save and revisit your looks.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* selection rail */}
        <div className="col-span-12 lg:col-span-6">
          <div className="flex flex-wrap gap-2" data-testid="slot-tabs">
            {SLOTS.map((slot) => (
              <button key={slot.key} data-testid={`slot-tab-${slot.key}`} onClick={() => setActiveSlot(slot.key)}
                className={`border px-5 py-3 text-[11px] uppercase tracking-[0.2em] transition-colors duration-300 ${
                  activeSlot === slot.key ? "border-[#121212] bg-[#121212] text-[#FAF8F5]" : "cv-border hover:border-[#C8A265]"
                }`}>
                {slot.label}
                {outfit[slot.key] && <span className="ml-2 cv-accent-text">●</span>}
              </button>
            ))}
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3">
            {itemsForSlot.length === 0 && (
              <p className="col-span-full border cv-border px-6 py-12 text-center text-sm font-light text-stone-500 cv-surface">
                The atelier is curating this shelf — check back soon.
              </p>
            )}
            {itemsForSlot.map((item) => {
              const active = outfit[activeSlot]?.id === item.id;
              return (
                <button key={item.id} data-testid={`studio-item-${item.id}`} onClick={() => pick(item)} className="group text-left">
                  <div className={`relative aspect-[3/4] overflow-hidden border-2 transition-colors duration-300 ${active ? "border-[#C8A265]" : "border-transparent"}`}>
                    <img src={item.image} alt={item.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                    {active && (
                      <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full cv-accent-bg text-[10px] text-white">✓</span>
                    )}
                  </div>
                  <p className="mt-2 text-sm leading-tight">{item.name}</p>
                  <p className={`mt-0.5 text-[10px] uppercase tracking-[0.16em] ${item.purchasable ? "text-stone-700" : "cv-accent-text"}`}>
                    {item.purchasable ? `REAVIA · ${inr(item.price)}` : "Styling inspiration"}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
