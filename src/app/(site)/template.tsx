"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Transizione tra pagine: solo dissolvenza.
 * (Niente transform sul contenitore: romperebbe gli elementi "pinned" di GSAP.)
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}
