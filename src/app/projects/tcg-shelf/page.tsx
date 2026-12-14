import { projects } from "@/data/projects";
import { pageMetadata } from "@/lib/page-metadata";
import ProjectPage from "../ProjectPage";
import styles from "../case.module.css";

export const metadata = pageMetadata(
  "/projects/tcg-shelf",
  "One Piece TCG Shelf — Engineering case study",
  "How I built a card catalog, protected collectors’ private data and calculated partial estimates when a price was missing.",
  "tcg-shelf",
);

const source = "https://github.com/Vizzaq23/TCG/blob/9034da17caf0ec35283544436b205ff631d281a1/lib/prices/";

export default function TcgCaseStudy() {
  const project = projects.find(p => p.id === "tcg-shelf")!;
  return (
    <ProjectPage project={project} role="I built a catalog and collection tracker for One Piece cards. As a collector, I wanted to tell similar printings apart and see how much of my shelf I could actually price.">
      <section>
        <h2>One card number, four results</h2>
        <p>One of the three tiny cards on the map is OP01-001. When I checked on December 13, 2026, that search returned four entries. The card number alone couldn’t identify a printing. The catalog keeps those records separate so a collector can choose the right one.</p>
        <p><a href="https://tcg-lyart.vercel.app/browse?q=OP01-001">Find OP01-001 in the public catalog ↗</a></p>
        <p>You can browse signed out, even if current prices are unavailable. Saving a collection requires an account. The recorded demo shows the collection and sharing workflow.</p>
      </section>

      <section id="valuation">
        <h2>What is a shelf worth when a price is missing?</h2>
        <p>This example comes from the valuation test. The prices are sample inputs.</p>
        <dl className={styles.example}>
          <div><dt>Three priced copies</dt><dd>3 × $1</dd></div>
          <div><dt>Two unpriced copies</dt><dd>2 × ?</dd></div>
          <div><dt>Known subtotal</dt><dd>$3</dd></div>
        </dl>
        <p>The two unpriced copies still belong to the collection. I leave their line total unknown and count that holding separately. A zero would claim to know what those cards are worth.</p>
        <p>I calculate in integer cents, multiply by quantity and use an owner’s manual estimate when one exists. The test expects 300 cents, one priced holding and one unpriced holding.</p>
        <p><a href={source + "collection-value.test.ts#L38-L64"}>Read the test ↗</a> · <a href={source + "collection-value.ts#L64-L118"}>Inspect the calculation ↗</a></p>
      </section>

      <section>
        <h2>My part in the build</h2>
        <p>I built the interface, TypeScript API routes, PostgreSQL data model, Supabase authentication and storage, and the price sync. The app supports public shelves, trade offers and a storefront.</p>
        <ol className={styles.architecture}>
          <li><strong>Browser</strong>React catalog and collection</li>
          <li><strong>Next.js</strong>API routes and authentication</li>
          <li><strong>PostgreSQL</strong>Holdings and access policies</li>
        </ol>
        <h3>Keep private values off public shelves</h3>
        <p>Supabase Auth identifies the collector. Protected routes and PostgreSQL Row Level Security scope access to the account. Public profiles expose a limited view, so sharing a shelf doesn’t have to share the owner’s private valuation.</p>
        <h3>Keep the catalog available between price updates</h3>
        <p>A server job fetches JustTCG data, keeping credentials off the client. The catalog reads cached variants by printing and condition. Estimates can lag the market. A raw card’s price is labeled separately when the collector owns a graded copy.</p>
        <h3>What I verified</h3>
        <p>On September 10, 2026, 13 focused tests passed across pricing, collection value and safe redirects. I still need to verify multi-account behavior and database policies together, and make the age of each quote easier to judge.</p>
      </section>
    </ProjectPage>
  );
}
