"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";

export default function PageContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const content = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (document.documentElement.dataset.sceneryPaused === "true" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const transition = content.current?.animate([{ opacity: 0.93 }, { opacity: 1 }], {
      duration: 160,
      easing: "ease-out",
    });
    return () => transition?.cancel();
  }, [pathname]);

  return <main ref={content} id="main-content" tabIndex={-1}>{children}</main>;
}
