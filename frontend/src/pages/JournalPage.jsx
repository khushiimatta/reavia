import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { SectionHeading, Reveal } from "../components/motion/Reveal";

export default function JournalPage() {
  const [articles, setArticles] = useState([]);

  useEffect(() => {
    api.get("/journal").then((r) => setArticles(r.data)).catch(() => {});
  }, []);

  return (
    <div data-testid="journal-page" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <SectionHeading eyebrow="The REAVIA Journal" title={<>Essays on <em className="text-[#B38F52]">dressing well</em></>} />
      <p className="mt-5 max-w-lg text-sm font-light leading-relaxed text-stone-600">
        Styling notes, palette guides and atelier letters — written slowly, like everything else we make.
      </p>
      <div className="mt-14 grid gap-10 lg:grid-cols-2">
        {articles.map((a, i) => (
          <Reveal key={a.article_id} delay={i * 0.1}>
            <article data-testid={`journal-article-${a.article_id}`} className="group grid grid-cols-5 gap-6 border-b border-[#E7E2D9] pb-10">
              <div className="col-span-2 overflow-hidden bg-[#F4F0EA]">
                <img src={a.image_url} alt={a.title} className="aspect-[3/4] w-full object-cover transition-transform duration-1000 group-hover:scale-105" loading="lazy" />
              </div>
              <div className="col-span-3 flex flex-col justify-center">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#B38F52]">{a.category} · {a.read_time}</p>
                <h2 className="mt-2 font-serif-body text-2xl leading-snug">{a.title}</h2>
                <p className="mt-3 text-sm font-light leading-relaxed text-stone-600">{a.summary}</p>
                <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-stone-500">Full essay arriving with the print edition</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
