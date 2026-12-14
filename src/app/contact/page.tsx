import { pageMetadata } from "@/lib/page-metadata";
import Contact from "@/components/Contact";
import WorldMotion from "@/components/WorldMotion";

export const metadata = pageMetadata(
  "/contact",
  "Contact",
  "Get in touch with Quintin Vizza about software engineering and hardware projects. Find my email, résumé and professional profiles.",
  "contact",
);

export default function ContactPage() {
  return <><WorldMotion /><h1 className="sr-only">Contact Quintin Vizza</h1><Contact /></>;
}
