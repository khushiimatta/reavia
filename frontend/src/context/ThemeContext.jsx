import { createContext, useContext, useEffect, useState } from "react";

// Personal Colour Studio: 5 shades x 4 undertones = 20 light, airy themes
export const SHADES = [
  { key: "porcelain", label: "Porcelain", hex: "#F5E8E0" },
  { key: "sand", label: "Sand", hex: "#EDD5C0" },
  { key: "honey", label: "Honey", hex: "#DDB08A" },
  { key: "almond", label: "Almond", hex: "#B98A62" },
  { key: "espresso", label: "Espresso", hex: "#7A4B32" },
];

export const UNDERTONES = [
  { key: "warm", label: "Warm", hex: "#E0A94F" },
  { key: "cool", label: "Cool", hex: "#9FB4C8" },
  { key: "neutral", label: "Neutral", hex: "#C8B8A8" },
  { key: "olive", label: "Olive", hex: "#A8A878" },
];

// 20 themes — all light & airy. bg, surface, accent, accentText
const THEMES = {
  porcelain: {
    warm:    { bg: "#FBF5F0", surface: "#FFFDFB", accent: "#C08552", accentText: "#8A5A30", border: "#EFDFD2" },
    cool:    { bg: "#F6F5F7", surface: "#FDFCFD", accent: "#8FA3B8", accentText: "#5A7089", border: "#E3E3E8" },
    neutral: { bg: "#F8F5F2", surface: "#FEFCFB", accent: "#B09A88", accentText: "#7A6753", border: "#EAE3DC" },
    olive:   { bg: "#F7F6F0", surface: "#FDFDFA", accent: "#9A9A6E", accentText: "#6E6E46", border: "#E8E7DA" },
  },
  sand: {
    warm:    { bg: "#FBF1E6", surface: "#FFFCF8", accent: "#C07A3A", accentText: "#8A4F1E", border: "#EFDDC8" },
    cool:    { bg: "#F4F3F6", surface: "#FCFBFD", accent: "#8898AE", accentText: "#566A82", border: "#E2E0E6" },
    neutral: { bg: "#F7F2EC", surface: "#FEFB F7".replace(" ",""), accent: "#A98E74", accentText: "#75604A", border: "#EAE0D4" },
    olive:   { bg: "#F6F4E8", surface: "#FCFBF5", accent: "#94944F", accentText: "#66663A", border: "#E8E5CE" },
  },
  honey: {
    warm:    { bg: "#FAEDE0", surface: "#FFFBF5", accent: "#BE7433", accentText: "#854D1A", border: "#EDD7BE" },
    cool:    { bg: "#F2F1F4", surface: "#FBFAFC", accent: "#8292A8", accentText: "#52647C", border: "#E0DEE4" },
    neutral: { bg: "#F6F0E8", surface: "#FDFAF5", accent: "#A4886A", accentText: "#705A44", border: "#E8DCCC" },
    olive:   { bg: "#F5F2E2", surface: "#FCFAF3", accent: "#8E8E45", accentText: "#606033", border: "#E6E3C8" },
  },
  almond: {
    warm:    { bg: "#F8E8D6", surface: "#FEF9F1", accent: "#B56A28", accentText: "#7E4715", border: "#EBD0B4" },
    cool:    { bg: "#F0EEF1", surface: "#FAF9FB", accent: "#7B8AA0", accentText: "#4D5C73", border: "#DEDCE1" },
    neutral: { bg: "#F4EDE2", surface: "#FCF8F1", accent: "#9C7D5C", accentText: "#685139", border: "#E6D8C2" },
    olive:   { bg: "#F3F0DC", surface: "#FBF8F0", accent: "#86863B", accentText: "#58582C", border: "#E4E0BC" },
  },
  espresso: {
    warm:    { bg: "#F6E2CC", surface: "#FDF7EC", accent: "#AB5F1E", accentText: "#753F10", border: "#E9C8A8" },
    cool:    { bg: "#EEECEF", surface: "#F9F8FA", accent: "#748398", accentText: "#475467", border: "#DCDBE0" },
    neutral: { bg: "#F2EADC", surface: "#FBF6ED", accent: "#93714C", accentText: "#60482E", border: "#E4D4B8" },
    olive:   { bg: "#F1EDD5", surface: "#FAF7EB", accent: "#7E7E32", accentText: "#505026", border: "#E2DEB0" },
  },
};

const ThemeCtx = createContext(null);
const LS_KEY = "reavia_colour_theme";

export function ThemeProvider({ children }) {
  const [sel, setSel] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || { shade: null, undertone: null }; }
    catch { return { shade: null, undertone: null }; }
  });

  useEffect(() => {
    const root = document.documentElement;
    const t = sel.shade && sel.undertone ? THEMES[sel.shade]?.[sel.undertone] : null;
    if (t) {
      root.style.setProperty("--cv-bg", t.bg);
      root.style.setProperty("--cv-surface", t.surface);
      root.style.setProperty("--cv-accent", t.accent);
      root.style.setProperty("--cv-accent-text", t.accentText);
      root.style.setProperty("--cv-border", t.border);
      root.setAttribute("data-colour-theme", `${sel.shade}-${sel.undertone}`);
    } else {
      ["--cv-bg","--cv-surface","--cv-accent","--cv-accent-text","--cv-border"].forEach((v) => root.style.removeProperty(v));
      root.removeAttribute("data-colour-theme");
    }
    localStorage.setItem(LS_KEY, JSON.stringify(sel));
  }, [sel]);

  const setShade = (s) => setSel((p) => ({ ...p, shade: p.shade === s ? null : s }));
  const setUndertone = (u) => setSel((p) => ({ ...p, undertone: p.undertone === u ? null : u }));
  const reset = () => setSel({ shade: null, undertone: null });
  const active = sel.shade && sel.undertone;

  return (
    <ThemeCtx.Provider value={{ sel, setShade, setUndertone, reset, active }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export const useColourTheme = () => useContext(ThemeCtx);
