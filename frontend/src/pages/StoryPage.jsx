import { SectionHeading, Reveal } from "../components/motion/Reveal";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const IMG_ATELIER = "https://images.unsplash.com/photo-1779406970957-71df0abe57f8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzl8MHwxfHNlYXJjaHw0fHxmYXNoaW9uJTIwbW9kZWwlMjBwb3J0cmFpdCUyMGx1eHVyeSUyMGNsb3RoaW5nJTIwYWVzdGhldGljJTIwY3JlYW0lMjByb3NlfGVufDB8fHx8MTc5NjEzOTA3NHww&ixlib=rb-4.1.0&q=85";
const IMG_STREET = "https://images.pexels.com/photos/19909750/pexels-photo-19909750.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
const IMG_SUN = "https://images.pexels.com/photos/41274612/pexels-photo-41274612.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
const IMG_LAYER = "https://images.unsplash.com/photo-1589351189946-b8eb5e170ba6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA3MDB8MHwxfHNlYXJjaHwxfHx3b21hbiUyMGVsZWdhbnQlMjBzdGF0ZW1lbnQlMjBibG91c2UlMjBvdXRkb29yJTIwc3RyZWV0JTIwc3R5bGUlMjBlZGl0b3JpYWx8ZW58MHx8fHwxNzk2MTM5MDc0fDA&ixlib=rb-4.1.0&q=85";

const VALUES = [
  { title: "Small batches", body: "Every style is cut in limited runs. When a piece sells out, it rarely returns — the atelier moves to the next silhouette." },
  { title: "Conscious cloth", body: "Cupro, mulberry silk, handwoven cotton and linen-tencel — fibres chosen for drape, breathability and Indian summers." },
  { title: "Calibrated colour", body: "Our neutrals are tested against golden, olive and deep undertones, so champagne reads warm — never washed out." },
];

export default function StoryPage() {
  return (
    <div data-testid="story-page" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="grid grid-cols-12 gap-10">
        <div className="col-span-12 lg:col-span-6">
          <SectionHeading eyebrow="Our Story" title={<>A quiet house for <em className="text-[#B38F52]">loud silhouettes</em></>} />
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-lg text-base font-light leading-relaxed text-stone-600">
              REAVIA began in a single-room Bombay atelier with a borrowed drafting table and one conviction: the right top can carry an entire look. Not a wardrobe of noise — a small shelf of pieces that speak clearly.
            </p>
            <p className="mt-4 max-w-lg text-base font-light leading-relaxed text-stone-600">
              We drape on real bodies, finish seams by hand, and cut only what we can craft well. From Bandra cafés to Bangalore rooftops, our muses move through long Indian days — our clothes are built to move with them, photograph beautifully, and last beyond the season.
            </p>
          </Reveal>
          <Reveal delay={0.18} className="mt-10">
            <Link to="/shop" data-testid="story-shop-cta"
              className="group inline-flex items-center gap-3 bg-[#121212] px-8 py-4 text-[11px] uppercase tracking-[0.22em] text-[#FAF8F5] transition-colors duration-300 hover:bg-[#B38F52]">
              Discover the edit <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
        <Reveal className="col-span-12 lg:col-span-6" delay={0.12}>
          <div className="grid grid-cols-2 gap-4">
            <img src={IMG_ATELIER} alt="Atelier craftsmanship" className="aspect-[3/4] w-full object-cover" loading="lazy" />
            <img src={IMG_STREET} alt="REAVIA muse on the street" className="mt-10 aspect-[3/4] w-full object-cover" loading="lazy" />
          </div>
        </Reveal>
      </div>

      <div className="mt-24 grid gap-8 border-t border-[#E7E2D9] pt-16 lg:grid-cols-3">
        {VALUES.map((v, i) => (
          <Reveal key={v.title} delay={i * 0.1}>
            <div className="border border-[#E7E2D9] bg-[#FAF7F2] p-8">
              <p className="font-mono-meta text-xs text-[#B38F52]">0{i + 1}</p>
              <p className="mt-3 font-serif-body text-2xl">{v.title}</p>
              <p className="mt-3 text-sm font-light leading-relaxed text-stone-600">{v.body}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-24 grid grid-cols-12 items-center gap-10">
        <Reveal className="col-span-12 lg:col-span-5">
          <img src={IMG_SUN} alt="Sunlit editorial" className="aspect-[4/5] w-full object-cover" loading="lazy" />
        </Reveal>
        <div className="col-span-12 lg:col-span-6 lg:col-start-7">
          <SectionHeading eyebrow="The Craft" title="Designed in Bombay, worn everywhere" />
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-md text-base font-light leading-relaxed text-stone-600">
              Our studio sits above a fabric market older than the city around it. Pattern-makers with thirty years of muscle memory work beside designers who grew up on the internet — the tension between them is the REAVIA signature: architectural lines, feminine softness, nothing disposable.
            </p>
          </Reveal>
        </div>
      </div>

      <Reveal className="mt-24">
        <img src={IMG_LAYER} alt="Effortless layering editorial" className="aspect-[16/7] w-full object-cover" loading="lazy" />
      </Reveal>
    </div>
  );
}
