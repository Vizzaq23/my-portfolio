"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { HeroVideoDialog } from "@/components/magicui/hero-video-dialog";
import { trackPortfolioEvent } from "@/lib/analytics";

type Props = { id: string; title: string; image: string; imageAlt: string };

function DemoPlayer({ src, title, poster }: { src: string; title: string; poster: string }) {
  const [mediaState, setMediaState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (attempt > 0) player.current?.focus();
  }, [attempt]);
  useEffect(() => {
    if (mediaState !== "loading") return;
    const timeout = window.setTimeout(() => setMediaState("error"), 15000);
    return () => window.clearTimeout(timeout);
  }, [mediaState, attempt]);
  return <>
    <div className="demo-dialog-screen">
      <video key={attempt} ref={player} tabIndex={0} onCanPlay={() => setMediaState("ready")} onPlaying={() => setMediaState("ready")} onWaiting={() => setMediaState("loading")} onError={() => setMediaState("error")} className="h-full w-full" controls autoPlay muted playsInline preload="metadata" poster={poster} aria-label={`${title} silent demonstration`}>
        <source src={src} type="video/mp4" onError={() => setMediaState("error")} />
        Your browser cannot play this video. <a href={src}>Download the demo</a>.
      </video>
    </div>
    <div className="demo-dialog-status">
      <p role="status">{mediaState === "loading" ? "Loading demo…" : mediaState === "error" ? "The demo could not load. Try again or open it directly." : ""}</p>
      {mediaState === "error" && <button type="button" className="mr-4 min-h-11 font-semibold underline" onClick={() => { setMediaState("loading"); setAttempt(value => value + 1); }}>Retry demo</button>}
      <a className="inline-flex min-h-11 items-center font-semibold underline" href={src} target="_blank" rel="noopener noreferrer">Open video directly ↗<span className="sr-only"> (opens in a new tab)</span></a>
    </div>
  </>;
}

export default function ProjectDemo({ id, title, image, imageAlt }: Props) {
  if (id === "pinball") {
    return <figure className="mt-4">
      <Image src="/demos/pinball-reveal.webp" alt="A close look at the hockey rink, bumpers and switches on our pinball playfield"
        width={596} height={318} className="w-full rounded" unoptimized />
      <figcaption className="mt-3 text-sm leading-relaxed">
        Our team’s capstone machine translates playfield switches into points on a digital scoreboard.{" "}
        <a href="https://www.linkedin.com/feed/update/urn:li:activity:7453827527732539392/"
          target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline">
          Watch the 21-second showcase on LinkedIn ↗<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </figcaption>
    </figure>;
  }
  if (id !== "tcg-shelf" && id !== "adaptive-shooter") return <figure className="mt-4">
    <div className="relative aspect-video overflow-hidden rounded border border-slate-300 bg-slate-950">
      <Image src={image} alt={imageAlt} fill sizes="(max-width: 1279px) 90vw, 380px" className="object-contain" unoptimized={image.endsWith(".svg")} loading="lazy" />
    </div>
    <figcaption className="mt-2 text-sm text-slate-600">{imageAlt}</figcaption>
  </figure>;
  const tcg = id === "tcg-shelf";
  const recording = tcg ? "/demos/tcg-20260911" : "/demos/trainer-20260911";
  const src = recording + ".mp4";
  const poster = recording + ".jpg";
  const description = (tcg ? "30-second walkthrough" : "41-second gameplay walkthrough") + " · Silent · September 2026";
  return <figure className="mt-4">
    <noscript>
      <a href={src} className="block font-semibold underline">
        <Image src={poster} width={640} height={360} alt="" className="w-full" unoptimized />
        <span className="inline-flex min-h-11 items-center">Watch the recording ↗</span>
      </a>
    </noscript>
    <HeroVideoDialog videoSrc={src} thumbnailSrc={poster} thumbnailAlt={`${title} demonstration frame`} title={title}
      description={description} animationStyle="from-center"
      onOpenChange={open => { if (open) trackPortfolioEvent("project_demo_play", { project_id: id, title }); }}>
      <DemoPlayer src={src} title={title} poster={poster} />
    </HeroVideoDialog>
    <figcaption className="mt-2 text-sm leading-relaxed text-slate-600">
      {description}
      <details className="mt-1">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold underline">About this demo</summary>
        <p>{tcg ? "The recording moves from Journey to a collector’s overview, then shows a public shelf and the card catalog. You can try the catalog without signing in." : "The menu reads AI Aim Balancer. The recording shows Flick and Tracking practice and a Flick results screen from a later local build. The playable prototype is an earlier version."}</p>
        <a className="inline-flex min-h-11 items-center underline" href={src}>Open the recording directly ↗</a>
      </details>
    </figcaption>
  </figure>;
}
