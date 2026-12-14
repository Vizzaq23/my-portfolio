import { projects } from "@/data/projects";
import { renderPreview } from "../renderPreview";

const pages = [
  { id: "home", title: "Quintin Vizza", category: "Software engineer" },
  { id: "castle", title: "The Castle", category: "Explore nine projects" },
  { id: "player-stats", title: "Player stats", category: "Experience & education" },
  { id: "contact", title: "Get in touch", category: "Contact Quintin Vizza" },
];

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [...pages, ...projects].map(({ id }) => ({ slug: id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projects.find(p => p.id === slug);
  const entry = project ?? pages.find(page => page.id === slug);
  if (!entry) return new Response(null, { status: 404 });
  return renderPreview(entry.title, entry.category, project?.id ?? "gate");
}
