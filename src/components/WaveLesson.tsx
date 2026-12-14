"use client";

import { useState, type RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { hullTarget, type HullSample } from "@/lib/hull";
import { useMapCover } from "@/lib/map-motion";
import styles from "./wave-lesson.module.css";

// /castle, December 13 2026, 352 ms into the idle sample at (712, 177).
const example: HullSample = { left: -.5154, right: -.5824, angle: .32, lift: 1.95 };
const signed = (value: number, precision = 2) => value.toFixed(precision).replace("-", "−");

function Plot({ sample }: { sample: HullSample }) {
  const { left, right, angle, lift } = sample;
  const target = hullTarget(left, right);
  const delta = Math.min(36, Math.max(-36, (left - right) * 180));
  const explanation = Math.abs(left - right) < .001 ? "The two ends are almost level."
    : left > right ? "The water is higher on the left, so the right side tips down."
    : "The water is higher on the right, so the left side tips down.";
  return (
    <>
      <figure className={styles.diagram}>
        <svg viewBox="0 0 360 144" role="img" aria-label={explanation + " The height difference is exaggerated."}>
          <path d={`M0 ${83-delta} L68 ${83-delta} Q180 83 292 ${83+delta} H360 V144 H0Z`} fill="#1446a0"/>
          <path d={`M68 ${83-delta} L292 ${83+delta}`} stroke="#7fd4f5" strokeWidth="2" strokeDasharray="4 4"/>
          <g transform={`rotate(${angle} 180 75)`}>
            <path d="M49 63H311L280 102H86Z" fill="#fff4db" stroke="#0a1a4a" strokeWidth="3"/>
            <path d="M140 63V43H205V63M157 43V34H179V43" fill="#ffcf76" stroke="#0a1a4a" strokeWidth="3"/>
            <path d="M67 83H293" stroke="#0a1a4a" strokeWidth="2"/>
          </g>
          {[[68, 83 - delta], [292, 83 + delta]].map(([x, y]) =>
            <g key={x}><path d={`M${x} 26 V${y}`} stroke="#7fd4f5" strokeWidth="2" strokeDasharray="3 3"/>
              <circle cx={x} cy={y} r="6" fill="#ffcf76" stroke="#0a1a4a" strokeWidth="2"/>
            </g>)}
          <g fill="#e0f7ff" textAnchor="middle" fontSize="15" fontWeight="700">
            <text x="68" y="19">Left {signed(left, 4)}</text>
            <text x="292" y="19">Right {signed(right, 4)}</text>
          </g>
        </svg>
        <figcaption>Two water readings in simulation units. The diagram magnifies the difference.</figcaption>
      </figure>
      <p>{explanation} The boat eases toward the target to soften each change.</p>
      <table>
        <thead><tr><th scope="col">Hull</th><th scope="col">Target</th><th scope="col">Shown</th></tr></thead>
        <tbody>
          <tr><th scope="row">Tilt</th><td>{signed(target.angle)}°</td><td>{signed(angle)}°</td></tr>
          <tr><th scope="row">Vertical shift</th><td>{signed(target.lift)}</td><td>{signed(lift)}</td></tr>
        </tbody>
      </table>
      <details>
        <summary>How the numbers work</summary>
        <p>The left reading minus the right, times seven, gives the target tilt. I limit it to nine degrees either way. Positive angles turn clockwise.</p>
        <p>The sum times −1.8 gives the vertical shift. I limit it to 3.5 map units each way. Positive values move down on this map.</p>
      </details>
    </>
  );
}

export default function WaveLesson({ latest }: { latest: RefObject<HullSample | null> }) {
  const [sample, setSample] = useState<HullSample | null>(null);
  useMapCover(!!sample);
  return (
    <Dialog.Root open={!!sample} onOpenChange={open => {
      const canvas = document.querySelector<HTMLCanvasElement>("[data-castle-ocean]");
      const live = canvas && !canvas.hidden && document.documentElement.dataset.sceneryPaused !== "true" && latest.current;
      setSample(open ? live || example : null);
    }}>
      <Dialog.Trigger type="button">Why does the boat tilt?</Dialog.Trigger>
      {sample && <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay}/>
        <Dialog.Content className={styles.lesson}>
          <div className={styles.bar}>
            <Dialog.Title>Why does the boat tilt?</Dialog.Title>
            <Dialog.Close aria-label="Close wave explanation">×</Dialog.Close>
          </div>
          <div className={styles.body}>
            <Dialog.Description>
              {sample === example ? "Recorded on this map on December 13, 2026." : "The map is frozen at the last frame you saw."}
              {" "}I sample the water at both ends of the hull.
            </Dialog.Description>
            <Plot sample={sample} />
            <Dialog.Close className={styles.back}>Back to the map</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>}
    </Dialog.Root>
  );
}
