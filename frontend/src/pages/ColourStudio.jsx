import { Check, RotateCcw } from "lucide-react";
import { SHADES, UNDERTONES, useColourTheme } from "../context/ThemeContext";
import { Eyebrow, Reveal } from "../components/motion/Reveal";
import { toast } from "sonner";

export default function ColourStudio() {
  const { sel, setShade, setUndertone, reset, active } = useColourTheme();

  const confirm = () => {
    if (active) toast.success("Your colour theme is live across the site");
    else toast.info("Pick both a shade and an undertone");
  };

  return (
    <div data-testid="colour-studio-page" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="max-w-2xl">
        <Eyebrow>Personal Colour Studio</Eyebrow>
        <h1 className="mt-3 font-serif-display text-3xl font-normal tracking-tight sm:text-5xl">
          See REAVIA in <em className="cv-accent-text">your light.</em>
        </h1>
        <p className="mt-5 text-base font-light leading-relaxed text-stone-600">
          Choose your skin shade and undertone — the whole boutique gently re-themes itself to the tones that flatter you most. Change it anytime; it's saved for your next visit.
        </p>
      </div>

      <div className="mt-16 grid grid-cols-12 gap-12">
        <div className="col-span-12 lg:col-span-7">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.22em] text-stone-500">Step 1 — Skin shade</p>
            <div className="mt-5 flex flex-wrap gap-4" data-testid="shade-options">
              {SHADES.map((s) => (
                <button key={s.key} data-testid={`shade-${s.key}`} onClick={() => setShade(s.key)} aria-label={s.label}
                  className={`group flex flex-col items-center gap-2`}>
                  <span className={`grid h-16 w-16 place-items-center rounded-full border-2 transition-all duration-300 ${
                    sel.shade === s.key ? "border-[#121212] scale-110" : "border-[#E7E2D9] group-hover:border-[#C8A265]"
                  }`} style={{ background: s.hex }}>
                    {sel.shade === s.key && <Check size={20} className="text-[#121212]" />}
                  </span>
                  <span className="text-xs uppercase tracking-[0.14em] text-stone-600">{s.label}</span>
                </button>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.1} className="mt-12">
            <p className="text-xs uppercase tracking-[0.22em] text-stone-500">Step 2 — Undertone</p>
            <div className="mt-5 flex flex-wrap gap-3" data-testid="undertone-options">
              {UNDERTONES.map((u) => (
                <button key={u.key} data-testid={`undertone-${u.key}`} onClick={() => setUndertone(u.key)}
                  className={`flex items-center gap-3 border px-5 py-3.5 text-sm transition-all duration-300 ${
                    sel.undertone === u.key ? "border-[#121212] bg-[#121212] text-[#FAF8F5]" : "border-[#E7E2D9] hover:border-[#C8A265]"
                  }`}>
                  <span className="h-4 w-4 rounded-full" style={{ background: u.hex }} />
                  {u.label}
                  {sel.undertone === u.key && <Check size={14} />}
                </button>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.15} className="mt-10 flex gap-3">
            <button onClick={confirm} data-testid="apply-theme-button"
              className="bg-[#121212] px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors duration-300 cv-accent-bg hover:opacity-90">
              {active ? "Theme applied — keep browsing" : "Apply my theme"}
            </button>
            <button onClick={reset} data-testid="reset-theme-button"
              className="flex items-center gap-2 border border-[#E7E2D9] px-6 py-4 text-[11px] uppercase tracking-[0.2em] hover:border-[#C8A265]">
              <RotateCcw size={13} /> Reset
            </button>
          </Reveal>
        </div>

        <Reveal className="col-span-12 lg:col-span-5" delay={0.1}>
          <div className="cv-surface cv-border border p-8 shadow-[0_24px_60px_-30px_rgba(18,18,18,0.25)]">
            <p className="text-[10px] uppercase tracking-[0.22em] text-stone-400">Live preview</p>
            <div className="mt-6 flex items-end justify-between">
              <div>
                <p className="font-serif-display text-2xl">Aurelia Fluted Blouse</p>
                <p className="mt-1 text-sm cv-accent-text font-medium">₹3,490</p>
              </div>
              <span className="cv-accent-bg px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-white">Bestseller</span>
            </div>
            <div className="mt-6 h-px cv-border border-t" />
            <p className="mt-6 text-sm font-light leading-relaxed text-stone-600">
              Backgrounds, accents and surfaces across the site shift to this palette. Your pieces stay true — only the boutique around them changes.
            </p>
            <div className="mt-6 flex gap-2">
              {SHADES.map((s) => (
                <span key={s.key} className="h-8 flex-1 first:rounded-l last:rounded-r" style={{ background: s.hex, opacity: sel.shade === s.key ? 1 : 0.4 }} />
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
