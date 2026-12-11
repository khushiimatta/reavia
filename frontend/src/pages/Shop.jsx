import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { ProductCard } from "../components/shop/ProductCard";
import { SectionHeading, Reveal } from "../components/motion/Reveal";
import { SlidersHorizontal, X } from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL"];
const SORTS = [
  { key: "featured", label: "Featured" },
  { key: "newest", label: "Newest" },
  { key: "price_low", label: "Price: Low to High" },
  { key: "price_high", label: "Price: High to Low" },
  { key: "rating", label: "Top Rated" },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ categories: [], palettes: [], occasions: [] });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filters = useMemo(() => ({
    category: params.get("category") || "",
    palette: params.get("palette") || "",
    occasion: params.get("occasion") || "",
    size: params.get("size") || "",
    sort: params.get("sort") || "featured",
    q: params.get("q") || "",
  }), [params]);

  useEffect(() => { api.get("/products/meta").then((r) => setMeta(r.data)).catch(() => {}); }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && qs.set(k, v));
    qs.set("limit", "100");
    api.get(`/products?${qs.toString()}`)
      .then((r) => setProducts(r.data))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [filters]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  const clearAll = () => setParams({});

  const FilterGroup = ({ title, options, active, onPick }) => (
    <div className="border-b border-[#E7E2D9] py-5">
      <p className="text-[10px] uppercase tracking-[0.22em] text-stone-500">{title}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((opt) => (
          <button key={opt} data-testid={`filter-${title.toLowerCase()}-${opt.toLowerCase().replace(/\s+/g, "-")}`}
            onClick={() => onPick(active === opt ? "" : opt)}
            className={`border px-3.5 py-2 text-xs transition-colors duration-300 ${
              active === opt ? "border-[#121212] bg-[#121212] text-[#FAF8F5]" : "border-[#E7E2D9] hover:border-[#C8A265]"
            }`}>
            {opt}
          </button>
        ))}
      </div>
    </div>
  );

  const filterPanel = (
    <div data-testid="filter-panel">
      <div className="flex items-center justify-between">
        <p className="font-serif-body text-xl">Refine</p>
        {(filters.category || filters.palette || filters.occasion || filters.size) && (
          <button data-testid="clear-filters-button" onClick={clearAll} className="text-[11px] uppercase tracking-[0.18em] text-[#B38F52]">
            Clear all
          </button>
        )}
      </div>
      <FilterGroup title="Category" options={meta.categories} active={filters.category} onPick={(v) => setFilter("category", v)} />
      <FilterGroup title="Palette" options={meta.palettes} active={filters.palette} onPick={(v) => setFilter("palette", v)} />
      <FilterGroup title="Occasion" options={meta.occasions} active={filters.occasion} onPick={(v) => setFilter("occasion", v)} />
      <FilterGroup title="Size" options={SIZES} active={filters.size} onPick={(v) => setFilter("size", v)} />
    </div>
  );

  return (
    <div data-testid="shop-page" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading
          eyebrow={filters.q ? `Search — “${filters.q}”` : "The Edit"}
          title={filters.category || "Statement tops & quiet statements"}
        />
        <div className="flex items-center gap-4">
          <select
            data-testid="sort-select"
            value={filters.sort}
            onChange={(e) => setFilter("sort", e.target.value)}
            className="border border-[#E7E2D9] bg-transparent px-4 py-2.5 text-xs outline-none"
          >
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <button data-testid="filters-toggle-button" onClick={() => setFiltersOpen(true)} className="flex items-center gap-2 border border-[#E7E2D9] px-4 py-2.5 text-xs lg:hidden">
            <SlidersHorizontal size={13} /> Filters
          </button>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-12 gap-10">
        <aside className="hidden lg:col-span-3 lg:block">{filterPanel}</aside>
        <div className="col-span-12 lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[3/4] bg-[#F4F0EA]" />
                  <div className="mt-4 h-4 w-2/3 bg-[#F4F0EA]" />
                  <div className="mt-2 h-3 w-1/3 bg-[#F4F0EA]" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <Reveal>
              <div data-testid="empty-results" className="border border-[#E7E2D9] px-8 py-20 text-center">
                <p className="font-serif-body text-2xl">Nothing in this edit yet</p>
                <p className="mt-2 text-sm text-stone-500">Try clearing a filter — every colour is worth exploring.</p>
                <button data-testid="empty-clear-button" onClick={clearAll}
                  className="mt-6 border border-[#121212] px-6 py-3 text-[11px] uppercase tracking-[0.2em]">
                  View everything
                </button>
              </div>
            </Reveal>
          ) : (
            <div data-testid="product-grid" className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3">
              {products.map((p, i) => <ProductCard key={p.product_id} product={p} index={i} />)}
            </div>
          )}
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-[#121212]/40" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[85%] max-w-sm overflow-y-auto bg-[#FAF8F5] p-6">
            <button data-testid="filters-close-button" aria-label="Close filters" onClick={() => setFiltersOpen(false)} className="mb-4">
              <X size={20} />
            </button>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
