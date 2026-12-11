import { motion } from "framer-motion";

export const ease = [0.22, 1, 0.36, 1];

export function MaskedLines({ lines, className = "", lineClassName = "", delay = 0 }) {
  return (
    <span className={`block ${className}`}>
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span
            className={`block ${lineClassName}`}
            initial={{ y: "112%" }}
            animate={{ y: "0%" }}
            transition={{ duration: 0.9, ease, delay: delay + i * 0.13 }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function Reveal({ children, delay = 0, y = 28, className = "" }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.9, ease, delay }}
    >
      {children}
    </motion.div>
  );
}

export function Eyebrow({ children, className = "" }) {
  return (
    <p data-testid="eyebrow-label" className={`text-xs uppercase tracking-[0.22em] font-semibold text-stone-500 ${className}`}>
      {children}
    </p>
  );
}

export function SectionHeading({ eyebrow, title, className = "" }) {
  return (
    <Reveal className={className}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-3 font-serif-display text-2xl sm:text-3xl lg:text-4xl font-normal tracking-tight leading-[1.15]">
        {title}
      </h2>
    </Reveal>
  );
}
