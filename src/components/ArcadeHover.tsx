"use client";

import { useEffect, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useReducedMotion, useSpring } from "motion/react";

/** Small, interruptible cartridge tilt; links and keyboard focus remain native. */
export default function ArcadeHover({ children, className, as = "article", label, illuminated = false }: {
  children: ReactNode;
  className?: string;
  as?: "article" | "aside";
  label?: string;
  illuminated?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(0, { stiffness: 260, damping: 24 });
  const lightX = useSpring(80, { stiffness: 180, damping: 30 });
  const lightY = useSpring(0, { stiffness: 180, damping: 30 });
  const sheen = useMotionTemplate`radial-gradient(circle at ${lightX}% ${lightY}%, #fff0b82b, transparent 60%)`;
  const reset = () => { rotateX.set(0); rotateY.set(0); };

  useEffect(() => {
    if (reducedMotion) { rotateX.jump(0); rotateY.jump(0); }
  }, [reducedMotion, rotateX, rotateY]);

  const followPointer = (event: PointerEvent<HTMLElement>) => {
    if (reducedMotion || event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (illuminated) {
      lightX.set((event.clientX - bounds.left) / bounds.width * 100);
      lightY.set((event.clientY - bounds.top) / bounds.height * 100);
    }
    rotateX.set((.5 - (event.clientY - bounds.top) / bounds.height) * 5);
    rotateY.set(((event.clientX - bounds.left) / bounds.width - .5) * 5);
  };
  const Surface = as === "aside" ? motion.aside : motion.article;
  return <Surface className={className} aria-label={label} data-arcade-hover=""
    style={{ rotateX, rotateY, transformPerspective: 1000, transformStyle: illuminated ? "preserve-3d" : undefined }}
    onPointerMove={followPointer} onPointerLeave={reset} onPointerCancel={reset} onFocusCapture={reset}>
    {children}
    {illuminated && <motion.div aria-hidden="true" className="card-light" style={{ background: sheen }} />}
  </Surface>;
}
