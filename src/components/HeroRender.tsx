import { preload } from "react-dom";
import type { ReactNode } from "react";

export default function HeroRender({ children, className }: { children: ReactNode; className: string }) {
  preload("/worlds/home-magicpixel/woodland-grove.png", { as: "image" });
  return <div className={className}>{children}</div>;
}
