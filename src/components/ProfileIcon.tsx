import Image from "next/image";
import { Database } from "lucide-react";

// Devicon original SVGs (MIT), https://github.com/devicons/devicon/tree/master/icons.
// SQL is a language, so use a neutral database symbol rather than a vendor logo.
export const technologies = [
  ["TypeScript", "typescript"], ["React", "react"], ["Next.js", "nextjs"],
  ["Python", "python"], ["C#", "csharp"], ["SQL", "sql"],
] as const;

type Slug = typeof technologies[number][1];

export default function ProfileIcon({ slug }: { slug: Slug }) {
  return (
    <span aria-hidden="true" data-mark={slug}>
      {slug === "sql"
        ? <Database size={28} strokeWidth={2} color="#215c80" />
        : <Image src={`/profile-icons/${slug}.svg`} width={28} height={28} alt="" unoptimized />}
    </span>
  );
}
