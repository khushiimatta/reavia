import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import { SectionHeading, Reveal } from "../components/motion/Reveal";

export default function CollectionsPage() {
  const [collections, setCollections] = useState([]);

  useEffect(() => {
    api.get("/collections").then((r) => setCollections(r.data)).catch(() => {});
  }, []);

  return (
    <div data-testid="collections-page" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <SectionHeading eyebrow="Curated Edits" title={<>Collections shaped by <em className="text-[#B38F52]">occasion</em></>} />
      <p className="mt-5 max-w-lg text-sm font-light leading-relaxed text-stone-600">
        Each edit is styled by our atelier — the palette, the drape, the hour of day it belongs to.
      </p>
      <div className="mt-14 grid gap-6 sm:grid-cols-2">
        {collections.map((c, i) => (
          <Reveal key={c.collection_id} delay={i * 0.08}>
            <Link to={`/shop?occasion=${encodeURIComponent(c.name)}`} data-testid={`collection-${c.collection_id}`}
              className="group relative block aspect-[16/10] overflow-hidden bg-[#F4F0EA]">
              <img src={c.image} alt={c.name} className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105" loading="lazy" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-[#121212]/55 p-6 backdrop-blur-[2px]">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C8A265]">Occasion Edit</p>
                  <p className="mt-1 font-serif-body text-2xl text-[#FAF8F5]">{c.name}</p>
                </div>
                <ArrowRight size={18} className="text-[#C8A265] transition-transform duration-300 group-hover:translate-x-1" />
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
