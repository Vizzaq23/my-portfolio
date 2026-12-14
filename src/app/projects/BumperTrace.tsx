"use client";

import { useState } from "react";
import { scoreSignals } from "@/lib/bumper";
import styles from "./case.module.css";

export default function BumperTrace() {
  const [secondBumper, setSecondBumper] = useState(false);
  const [step, setStep] = useState(0);
  const events = scoreSignals([
    { at: 0, bumper: "A" },
    { at: 120, bumper: secondBumper ? "B" : "A" },
    { at: 340, bumper: "A" },
  ]);
  const current = events[step - 1];
  return (
    <div className={styles.trace}>
      <div className={styles.score}>
        <span>Score</span><output aria-label="Total points">{String(current?.total ?? 0).padStart(4, "0")}</output>
      </div>
      <ol className={styles.timeline} aria-label="Example switch signals">
        {events.map(({ at, bumper, points }, i) =>
          <li key={at} aria-current={i === step - 1 ? "step" : undefined}>
            <span>{at} ms</span>
            <strong>Bumper {bumper}</strong>
            <span>{i < step ? points ? "+500" : "Ignored" : "?"}</span>
          </li>)}
      </ol>
      <p role="status">{!current ? "Start with the machine at rest. Step through each signal at your own pace."
        : current.elapsed === null ? `First hit on ${current.bumper}. Add 500 points.`
        : `${current.elapsed} ms since the last score on ${current.bumper}. ${current.points ? "Ready again. Add 500 points." : "Still cooling down. The clock keeps running from the last accepted hit."}`}</p>
      <noscript><p>Open the full example below to follow both scoring paths.</p></noscript>
      <div className={styles.commands}>
        <button onClick={() => setStep(step === events.length ? 0 : step + 1)} type="button">
          {step === events.length ? "Reset score" : `Send signal ${step + 1}`}
        </button>
        <label>
          <input type="checkbox" checked={secondBumper} onChange={e => { setStep(0); setSecondBumper(e.target.checked); }} />
          Send the second hit to B
        </label>
      </div>
      <details>
        <summary>Read the full example</summary>
        <p>On A, the first hit scores 500. At 120 ms, A ignores the repeat. At 340 ms it scores again for a total of 1,000. Send the 120 ms hit to B and all three count, for 1,500 points.</p>
      </details>
    </div>
  );
}
