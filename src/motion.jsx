import { motion } from "framer-motion";
import { useEffect } from "react";
import Lenis from "lenis";

export const easeOut = [0.22, 1, 0.36, 1];

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1 });
    let id = 0;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      const href = a?.getAttribute("href");
      if (!a || !href || href === "#") return;
      const el = document.querySelector(href);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -70 }); }
    };
    document.addEventListener("click", onClick);
    window.__lenis = lenis;
    return () => { cancelAnimationFrame(id); lenis.destroy(); document.removeEventListener("click", onClick); };
  }, []);
  return null;
}

export function Reveal({ children, delay = 0, className = "", y = 18 }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 1, delay, ease: easeOut }}>
      {children}
    </motion.div>
  );
}

export function Arrow({ className = "" }) {
  return <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
