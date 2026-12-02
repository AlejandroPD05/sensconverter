"use client";

import { useState, type CSSProperties } from "react";
import { RollingNumber } from "@/components/ui/rolling-number";
import { convertSensitivity, type ConversionSuccess } from "@/lib/conversion/engine";
import { formatMeasure, formatSensitivity } from "@/lib/format";

/** Real conversions from the engine; the visitor picks one, nothing cycles. */
const EXAMPLES = [
  { sourceGameId: "cs2", targetGameId: "valorant", sourceSensitivity: 1 },
  { sourceGameId: "valorant", targetGameId: "overwatch-2", sourceSensitivity: 0.35 },
  { sourceGameId: "apex-legends", targetGameId: "cs2", sourceSensitivity: 2 },
  { sourceGameId: "overwatch-2", targetGameId: "apex-legends", sourceSensitivity: 5 },
]
  .map((pair) =>
    convertSensitivity({ ...pair, sourceDpi: 800, method: "cm360" }),
  )
  .filter((outcome): outcome is ConversionSuccess => outcome.ok);

const TICKS = Array.from({ length: 72 }, (_, index) => index);

export function HeroScope() {
  const [index, setIndex] = useState(0);

  const current = EXAMPLES[index];
  if (!current) return null;

  const target = formatSensitivity(
    current.targetSensitivityRounded,
    current.targetGame.sensitivity.decimals,
  );
  const source = formatSensitivity(
    current.sourceSensitivity,
    current.sourceGame.sensitivity.decimals,
  );
  const cm360 = formatMeasure(current.sourceCm360, 1);

  return (
    <figure className="scope" aria-label="Mira con conversiones reales del motor">
      <div className="scope__dial-wrap">
        <svg
          className="scope__dial"
          viewBox="0 0 200 200"
          aria-hidden="true"
          style={{ "--turn": `${index * 45}deg` } as CSSProperties}
        >
          <circle cx="100" cy="100" r="98" className="scope__rim" />
          <circle cx="100" cy="100" r="62" className="scope__ring" />
          {TICKS.map((tick) => (
            <line
              key={tick}
              x1="100"
              y1="3"
              x2="100"
              y2={tick % 6 === 0 ? 14 : 8}
              className={
                tick === 0
                  ? "scope__tick is-mark"
                  : tick % 6 === 0
                    ? "scope__tick is-major"
                    : "scope__tick"
              }
              transform={`rotate(${tick * 5} 100 100)`}
            />
          ))}
        </svg>
        <span className="scope__cross is-h" aria-hidden="true" />
        <span className="scope__cross is-v" aria-hidden="true" />

        <div className="scope__readout">
          <p className="scope__from">
            {current.sourceGame.shortName} <span className="mono">{source}</span> a{" "}
            <span className="mono">{current.sourceDpi}</span> DPI
          </p>
          <p className="scope__value">
            <RollingNumber value={target} />
          </p>
          <p className="scope__to">en {current.targetGame.shortName}</p>
          <p className="scope__cm mono">
            <RollingNumber value={cm360} /> cm/360
          </p>
          <p className="sr-only" aria-live="polite">
            {current.sourceGame.name} {source} a {current.sourceDpi} DPI equivale a{" "}
            {current.targetGame.name} {target}, {cm360} centímetros por giro.
          </p>
        </div>
      </div>

      <div className="scope__pairs" role="group" aria-label="Elige un ejemplo">
        {EXAMPLES.map((example, step) => (
          <button
            key={example.sourceGame.id}
            type="button"
            className="scope__pair"
            aria-pressed={step === index}
            onClick={() => setIndex(step)}
          >
            {example.sourceGame.shortName} a {example.targetGame.shortName}
          </button>
        ))}
      </div>
    </figure>
  );
}
