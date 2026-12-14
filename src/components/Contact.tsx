"use client";

import Image from "next/image";
import { IconFileText, IconBrandLinkedin, IconBrandGithub, IconArrowUpRight } from "@tabler/icons-react";
import WarpPipeLink from "@/components/WarpPipeLink";
import WorldLabel from "@/components/WorldLabel";
import WorldAmbience from "@/components/WorldAmbience";
import CaveFish from "@/components/CaveFish";
import { Button as StatefulButton } from "@/components/ui/stateful-button";
import { trackPortfolioEvent } from "@/lib/analytics";

export default function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-heading" className="underground-world relative overflow-hidden px-4">
      <Image src="/worlds/underground.webp" alt="" fill sizes="100vw" className="underground-world-art" />
      <div className="underground-atmosphere" aria-hidden="true" />
      <WorldAmbience world="underground" />
      <CaveFish />
      <WarpPipeLink href="/#top" label="Return to the level" className="contact-home-pipe absolute z-[20] hidden sm:block" />
      <div className="contact-vault-panel relative z-10 mx-auto">
        <div className="section-heading">
          <WorldLabel world={5} subtitle="Underground" tone="dark" />
          <h2 id="contact-heading">Let&apos;s build what&apos;s next.</h2>
        </div>
        <p className="contact-lead">Open to full-time software engineering opportunities.</p>
        <p className="contact-description">Tell me about your team and what you’re building. I’m based in New York and open to remote work.</p>
        <a href="mailto:qmviz23@gmail.com" className="contact-email no-underline" aria-label="Email Quintin at qmviz23@gmail.com">
          <span className="contact-gmail-icon" aria-hidden="true" />
          <span className="contact-address">qmviz23<wbr />@gmail.com</span> <IconArrowUpRight size={18} stroke={1.8} aria-hidden="true" />
        </a>
        <div className="contact-actions">
          <StatefulButton
            className="dev-button dev-button-primary"
            successLabel="Email copied"
            errorLabel="Could not copy. Select the email address above or use the email link."
            onClick={async () => {
              if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
              await navigator.clipboard.writeText("qmviz23@gmail.com");
            }}
          >Copy email</StatefulButton>
          <a href="/resume" className="dev-button dev-button-outline no-underline" onClick={() => trackPortfolioEvent("resume_click", { source: "contact" })}><IconFileText size={18} stroke={1.8} aria-hidden="true" />View résumé</a>
          <a href="https://www.linkedin.com/in/quintin-vizza/" target="_blank" rel="noopener noreferrer" className="dev-button dev-button-outline no-underline" aria-label="LinkedIn profile (opens in a new tab)" onClick={() => trackPortfolioEvent("nav_click", { target: "linkedin" })}><IconBrandLinkedin size={18} stroke={1.8} aria-hidden="true" />LinkedIn</a>
          <a href="https://github.com/Vizzaq23" target="_blank" rel="noopener noreferrer" className="dev-button dev-button-outline no-underline" aria-label="GitHub profile (opens in a new tab)" onClick={() => trackPortfolioEvent("nav_click", { target: "github" })}><IconBrandGithub size={18} stroke={1.8} aria-hidden="true" />GitHub</a>
        </div>
      </div>
    </section>
  );
}
