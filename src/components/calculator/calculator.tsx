"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useState, type CSSProperties } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  ChevronDown,
  Clipboard,
  Lock,
  RotateCcw,
  Save,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
import { GameSelect } from "@/components/games/game-select";
import { NumberField } from "@/components/ui/number-field";
import { Button } from "@/components/ui/button";
import {
  conversionMethods,
  convertSensitivity,
  getMethodAvailability,
  type ConversionMethodId,
  type ConversionSuccess,
} from "@/lib/conversion/engine";
import {
  defaultSourceGameId,
  defaultTargetGameId,
  getConvertibleGames,
  getGame,
} from "@/lib/games/registry";
import type { GameDefinition } from "@/lib/games/types";
import { cn } from "@/lib/cn";
import { formatMeasure, formatSensitivity, parseDecimal } from "@/lib/format";
import { saveCalculatorProfile } from "@/app/actions";
import { aspectFromResolution, type MonitorAxis } from "@/lib/conversion/fov";
import { ScopeTable } from "./scope-table";
import { ScreenFields } from "./screen-fields";
import { RollingNumber } from "@/components/ui/rolling-number";

// Three.js only loads in the browser, after the calculator is interactive.
const AimRing = dynamic(() => import("./aim-ring").then((mod) => mod.AimRing), {
  ssr: false,
  loading: () => (
    <div className="ring-stage is-loading" aria-hidden="true">
      <span className="ring-fallback" />
    </div>
  ),
});

const convertibleGames = getConvertibleGames();

interface CalculatorProps {
  canSave: boolean;
  initial?: {
    sourceGameId?: string;
    targetGameId?: string;
    sensitivity?: string;
    dpi?: string;
  };
}

function fovFor(game: GameDefinition): string {
  if (!game.fov) return "";
  return String(game.fov.fixed ?? game.fov.default);
}

function gameFromId(id: string | undefined, fallback: string): GameDefinition {
  const game = id ? getGame(id) : undefined;
  return game && game.yaw ? game : (getGame(fallback) as GameDefinition);
}

export function Calculator({ canSave, initial }: CalculatorProps) {
  const initialSource = gameFromId(initial?.sourceGameId, defaultSourceGameId);
  const initialTarget = gameFromId(initial?.targetGameId, defaultTargetGameId);

  const [sourceId, setSourceId] = useState(initialSource.id);
  const [targetId, setTargetId] = useState(initialTarget.id);
  const [sourceSensitivity, setSourceSensitivity] = useState(
    initial?.sensitivity ?? String(initialSource.defaultSensitivity),
  );
  const [dpi, setDpi] = useState(initial?.dpi ?? "800");
  const [targetDpi, setTargetDpi] = useState(initial?.dpi ?? "800");
  const [sameDpi, setSameDpi] = useState(true);
  const [method, setMethod] = useState<ConversionMethodId>("cm360");
  const [sourceFov, setSourceFov] = useState(fovFor(initialSource));
  const [targetFov, setTargetFov] = useState(fovFor(initialTarget));
  const [monitorDistance, setMonitorDistance] = useState("50");
  const [monitorAxis, setMonitorAxis] = useState<MonitorAxis>("horizontal");
  const [sourceWidth, setSourceWidth] = useState("1920");
  const [sourceHeight, setSourceHeight] = useState("1080");
  const [targetWidth, setTargetWidth] = useState("1920");
  const [targetHeight, setTargetHeight] = useState("1080");
  const sourceAspect = aspectFromResolution(parseDecimal(sourceWidth), parseDecimal(sourceHeight));
  const targetAspect = aspectFromResolution(parseDecimal(targetWidth), parseDecimal(targetHeight));
  const [copied, setCopied] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<{
    status: "ok" | "error";
    message: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const sourceGame = getGame(sourceId) ?? initialSource;
  const targetGame = getGame(targetId) ?? initialTarget;
  const availability = getMethodAvailability(sourceGame, targetGame);
  const selectedAvailability = availability.find(
    (item) => item.method.id === method,
  );
  const activeMethod: ConversionMethodId =
    selectedAvailability?.available === true ? method : "cm360";

  const sensitivityNumber = parseDecimal(sourceSensitivity);
  const dpiNumber = parseDecimal(dpi);
  const targetDpiNumber = sameDpi ? dpiNumber : parseDecimal(targetDpi);
  const monitorFraction = parseDecimal(monitorDistance) / 100;

  const outcome = convertSensitivity({
    sourceGameId: sourceGame.id,
    targetGameId: targetGame.id,
    sourceSensitivity: sensitivityNumber,
    sourceDpi: dpiNumber,
    targetDpi: targetDpiNumber,
    method: activeMethod,
    sourceFov: sourceFov ? parseDecimal(sourceFov) : undefined,
    targetFov: targetFov ? parseDecimal(targetFov) : undefined,
    monitorDistance: monitorFraction,
    monitorAxis,
    sourceAspectRatio: sourceAspect,
    targetAspectRatio: targetAspect,
  });

  const result = outcome.ok ? outcome : null;

  function fieldError(field: string): string | undefined {
    if (!outcome.ok && outcome.error.field === field) {
      return outcome.error.message;
    }
    return undefined;
  }

  function selectSource(gameId: string) {
    const game = getGame(gameId);
    setSourceId(gameId);
    if (game) setSourceFov(fovFor(game));
    setSaveState(null);
  }

  function selectTarget(gameId: string) {
    const game = getGame(gameId);
    setTargetId(gameId);
    if (game) setTargetFov(fovFor(game));
    setSaveState(null);
  }

  function swap() {
    if (!result) return;
    const nextSourceSens = formatSensitivity(
      result.targetSensitivity,
      result.targetGame.sensitivity.decimals,
    );
    setSourceId(targetId);
    setTargetId(sourceId);
    setSourceSensitivity(nextSourceSens);
    setSourceFov(targetFov);
    setTargetFov(sourceFov);
    setSourceWidth(targetWidth);
    setSourceHeight(targetHeight);
    setTargetWidth(sourceWidth);
    setTargetHeight(sourceHeight);
    if (!sameDpi) {
      const nextSourceDpi = String(result.targetDpi);
      const nextTargetDpi = String(result.sourceDpi);
      setDpi(nextSourceDpi);
      setTargetDpi(nextTargetDpi);
    }
    setSaveState(null);
  }

  function reset() {
    const source = getGame(defaultSourceGameId) as GameDefinition;
    const target = getGame(defaultTargetGameId) as GameDefinition;
    setSourceId(source.id);
    setTargetId(target.id);
    setSourceSensitivity(String(source.defaultSensitivity));
    setDpi("800");
    setTargetDpi("800");
    setSameDpi(true);
    setMethod("cm360");
    setSourceFov(fovFor(source));
    setTargetFov(fovFor(target));
    setMonitorDistance("50");
    setMonitorAxis("horizontal");
    setSourceWidth("1920");
    setSourceHeight("1080");
    setTargetWidth("1920");
    setTargetHeight("1080");
    setSaveState(null);
  }

  async function copyText(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied("error");
      window.setTimeout(() => setCopied(null), 2200);
    }
  }

  async function copyShareLink() {
    if (!result) return;
    const params = new URLSearchParams({
      game: result.sourceGame.id,
      target: result.targetGame.id,
      sens: String(result.sourceSensitivity),
      dpi: String(result.sourceDpi),
      method: result.method,
    });
    await copyText("share", `${window.location.origin}/?${params.toString()}`);
  }

  async function handleSave() {
    if (!result) return;
    setSaving(true);
    setSaveState(null);
    const sourceFovNumber = sourceFov ? parseDecimal(sourceFov) : undefined;
    const response = await saveCalculatorProfile({
      name: `${result.sourceGame.shortName} → ${result.targetGame.shortName}`,
      gameId: result.sourceGame.id,
      dpi: result.sourceDpi,
      sensitivity: result.sourceSensitivity,
      method: result.method,
      fov:
        sourceFovNumber !== undefined && Number.isFinite(sourceFovNumber)
          ? sourceFovNumber
          : undefined,
      cm360: result.sourceCm360,
      notes: "",
    });
    setSaving(false);
    setSaveState({
      status: response.ok ? "ok" : "error",
      message: response.message,
    });
  }

  const selectedMethod = conversionMethods.find(
    (item) => item.id === activeMethod,
  );
  const methodDisabled = selectedAvailability?.available === false;
  const resultValue = result
    ? formatSensitivity(
        result.targetSensitivityRounded,
        result.targetGame.sensitivity.decimals,
      )
    : "—";
  const methodLabel =
    activeMethod === "cm360"
      ? "Distancia 360°"
      : activeMethod === "fov-aware"
        ? "Focal length"
        : `Monitor ${monitorDistance || "0"}%`;

  return (
    <section
      className="plate overflow-hidden"
      aria-labelledby="calculator-title"
      data-testid="calculator"
    >
      <h2 id="calculator-title" className="sr-only">
        Conversión de sensibilidad
      </h2>

      <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        {/* ── Entrada ── */}
        <div className="flex flex-col gap-6 p-5 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <span className="label">Tu configuración</span>
            <button
              type="button"
              onClick={reset}
              className="btn btn-ghost btn-sm"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reiniciar
            </button>
          </div>

          <div className="grid gap-2">
            <GameSelect
              label="Juego de origen"
              games={convertibleGames}
              value={sourceId}
              onChange={selectSource}
              excludeId={undefined}
            />
            <div className="flex items-center gap-3" aria-hidden="false">
              <span className="h-px flex-1 bg-[var(--line)]" aria-hidden="true" />
              <button
                type="button"
                onClick={swap}
                disabled={!result}
                className="btn btn-secondary btn-sm btn-icon"
                aria-label="Intercambiar juego de origen y destino"
                title="Intercambiar origen y destino"
              >
                <ArrowLeftRight className="size-4 rotate-90" aria-hidden="true" />
              </button>
              <span className="h-px flex-1 bg-[var(--line)]" aria-hidden="true" />
            </div>
            <GameSelect
              label="Juego de destino"
              games={convertibleGames}
              value={targetId}
              onChange={selectTarget}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Sensibilidad en el juego"
              value={sourceSensitivity}
              onChange={setSourceSensitivity}
              unit={sourceGame.sensitivity.unit ?? "sens"}
              step={sourceGame.sensitivity.step}
              min={0}
              hint={sourceGame.sensitivity.note}
              error={fieldError("sourceSensitivity")}
            />
            <NumberField
              label="DPI del ratón"
              value={dpi}
              onChange={setDpi}
              unit="DPI"
              step={1}
              min={1}
              max={32000}
              error={fieldError("sourceDpi")}
            />
          </div>

          <p className="calc-sentence">
            Juegas a{" "}
            <strong className="font-semibold text-[var(--fg)]">{sourceGame.shortName}</strong>{" "}
            con{" "}
            <span className="mono text-[var(--fg)]">{sourceSensitivity || "—"}</span> a{" "}
            <span className="mono text-[var(--fg)]">{dpi || "—"}</span> DPI.{" "}
            {result ? (
              <>
                Eso son{" "}
                <span className="mono text-[var(--accent-fg)]">
                  {formatMeasure(result.sourceCm360)} cm
                </span>{" "}
                de alfombrilla por cada giro completo.
              </>
            ) : null}
          </p>
        </div>

        {/* ── Resultado ── */}
        <div className="calc-grid-bg relative flex flex-col gap-5 border-t border-[var(--line)] bg-[var(--bg-subtle)] p-5 sm:p-8 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between gap-3">
            <span className="label">Sensibilidad en {targetGame.shortName}</span>
            <span
              className={
                targetGame.verification === "verified"
                  ? "badge badge-success"
                  : "badge badge-warning"
              }
            >
              {targetGame.verification === "verified" ? "Verificado" : "Experimental"}
            </span>
          </div>

          <div>
            <output
              className="result-number block"
              aria-live="polite"
              aria-atomic="true"
            >
              <span className="sr-only" data-testid="target-sensitivity">
                {resultValue}
              </span>
              <RollingNumber value={resultValue} />
            </output>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                disabled={!result}
                onClick={() => result && copyText("sens", resultValue)}
                aria-label="Copiar sensibilidad de destino"
              >
                {copied === "sens" ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Clipboard className="size-3.5" aria-hidden="true" />
                )}
                {copied === "sens" ? "Copiada" : "Copiar"}
              </Button>
              <span className="chip">
                {targetGame.sensitivity.unit ?? "sens"} · {methodLabel}
              </span>
            </div>
          </div>

          {result ? <PrecisionNote result={result} /> : null}

          <div className="grid items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-1 xl:grid-cols-[auto_minmax(0,1fr)]">
          <div className="mx-auto w-[210px] sm:mx-0 lg:mx-auto xl:mx-0">
            <AimRing
              turnKey={`${resultValue}-${targetId}`}
              label={result ? `${formatMeasure(result.targetCm360Rounded)} cm` : "—"}
            />
          </div>
          <dl
            className="grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-[var(--line)] bg-[var(--line)]"
            aria-live="polite"
          >
            <Metric
              label="cm/360 origen"
              value={result ? `${formatMeasure(result.sourceCm360)} cm` : "—"}
            />
            <Metric
              label="cm/360 destino"
              value={result ? `${formatMeasure(result.targetCm360)} cm` : "—"}
            />
            <Metric
              label="eDPI origen"
              value={result ? formatMeasure(result.sourceEdpi, 0) : "—"}
            />
            <Metric
              label="eDPI destino"
              value={result ? formatMeasure(result.targetEdpi, 0) : "—"}
            />
          </dl>
          </div>
        </div>
      </div>

      {!result || result.warnings.length > 0 || (methodDisabled && method !== activeMethod) ? (
        <div className="border-t border-[var(--line)] px-5 py-4 sm:px-8">
          {!result ? (
            <p className="text-sm font-medium text-[var(--danger)]" role="alert">
              {outcome.ok ? "" : outcome.error.message}
            </p>
          ) : null}
          {result && result.warnings.length > 0 ? (
            <ul className="grid gap-1.5">
              {result.warnings.map((warning) => (
                <li
                  key={warning}
                  className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--warning-line)] bg-[var(--warning-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--fg-soft)]"
                >
                  <AlertTriangle className="mt-0.5 size-3 shrink-0 text-[var(--warning)]" aria-hidden="true" />
                  {warning}
                </li>
              ))}
            </ul>
          ) : null}
          {methodDisabled && method !== activeMethod ? (
            <p className="mt-2 text-xs text-[var(--warning)]">
              El método seleccionado no está disponible; se muestra distancia 360°.
            </p>
          ) : null}
        </div>
      ) : null}

      <details className="disclosure" data-testid="advanced">
        <summary>
          <span className="flex items-center gap-2.5">
            <SlidersHorizontal className="size-4 text-[var(--faint)]" aria-hidden="true" />
            <span>Ajustes avanzados</span>
            <span className="hidden font-normal text-[var(--faint)] sm:inline">
              método, FOV, pantalla, DPI de destino y miras
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className="chip chip-accent">{methodLabel}</span>
            <ChevronDown className="disclosure__chev size-4 text-[var(--faint)]" aria-hidden="true" />
          </span>
        </summary>

        <div className="grid gap-6 border-t border-[var(--line)] p-5 sm:p-8">
          <fieldset>
            <legend className="flex w-full flex-wrap items-baseline justify-between gap-2">
              <span className="text-[0.95rem] font-semibold">Qué quieres conservar</span>
              <span className="text-xs text-[var(--faint)]">
                Los métodos no son intercambiables
              </span>
            </legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {availability.map(({ method: item, available, reason }) => {
                const checked = activeMethod === item.id;
                return (
                  <label key={item.id} className="method-card">
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[0.875rem] font-semibold">
                        <input
                          type="radio"
                          name="conversion-method"
                          value={item.id}
                          checked={checked}
                          disabled={!available}
                          onChange={() => setMethod(item.id)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={cn(
                            "grid size-4 place-items-center rounded-full border",
                            checked
                              ? "border-[var(--accent)] bg-[var(--accent)]"
                              : "border-[var(--line-strong)]",
                          )}
                        >
                          {checked ? (
                            <span className="size-1.5 rounded-full bg-[var(--on-accent)]" />
                          ) : null}
                        </span>
                        {item.name}
                      </span>
                      {item.id === "cm360" ? <span className="badge">base</span> : null}
                    </span>
                    <span className="pl-6 text-xs leading-relaxed text-[var(--muted)]">
                      {item.shortDescription}
                    </span>
                    {!available ? (
                      <span className="pl-6 text-xs leading-relaxed text-[var(--faint)]">
                        {reason}
                      </span>
                    ) : null}
                  </label>
                );
              })}
            </div>
            {result ? (
              <p className="mt-3 text-xs leading-relaxed text-[var(--faint)]">
                {selectedMethod?.preserves} No conserva:{" "}
                {selectedMethod?.doesNotPreserve.toLowerCase()}
              </p>
            ) : null}
          </fieldset>

          {activeMethod === "monitor-distance" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="field-label" id="monitor-axis-label">
                  Medir la distancia en
                </span>
                <div
                  className="segmented"
                  role="group"
                  aria-labelledby="monitor-axis-label"
                >
                  {(["horizontal", "vertical"] as const).map((axis) => (
                    <button
                      key={axis}
                      type="button"
                      onClick={() => setMonitorAxis(axis)}
                      aria-pressed={monitorAxis === axis}
                      className="capitalize"
                    >
                      {axis}
                    </button>
                  ))}
                </div>
                <p className="field-hint">Vertical no depende del ancho del monitor.</p>
              </div>
              <NumberField
                label="Distancia de monitor"
                value={monitorDistance}
                onChange={setMonitorDistance}
                unit="%"
                step={5}
                min={0}
                max={100}
                error={fieldError("monitorDistance")}
                hint="Desde el centro: 0% es focal length y 100% el borde."
              />
            </div>
          ) : null}

          <div>
            <div className="field-label">
              <span>DPI de destino</span>
              <span className="text-xs font-normal text-[var(--faint)]">
                {sameDpi ? "mismo que origen" : "personalizado"}
              </span>
            </div>
            <div
              className="segmented max-w-md"
              style={{ "--seg-index": sameDpi ? 0 : 1 } as CSSProperties}
            >
              <button type="button" onClick={() => setSameDpi(true)} aria-pressed={sameDpi}>
                Usar {dpi || "—"} DPI
              </button>
              <button type="button" onClick={() => setSameDpi(false)} aria-pressed={!sameDpi}>
                Otro DPI
              </button>
            </div>
            {!sameDpi ? (
              <div className="mt-3 max-w-md">
                <NumberField
                  label="DPI del ratón en destino"
                  value={targetDpi}
                  onChange={setTargetDpi}
                  unit="DPI"
                  step={1}
                  min={1}
                  max={32000}
                  error={fieldError("targetDpi")}
                />
              </div>
            ) : null}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="grid gap-3">
              <span className="label">Pantalla · {sourceGame.shortName}</span>
              <ScreenFields
                game={sourceGame}
                width={sourceWidth}
                height={sourceHeight}
                fov={sourceFov}
                onWidthChange={setSourceWidth}
                onHeightChange={setSourceHeight}
                onFovChange={setSourceFov}
                fovError={fieldError("fov")}
              />
            </div>
            <div className="grid gap-3">
              <span className="label">Pantalla · {targetGame.shortName}</span>
              <ScreenFields
                game={targetGame}
                width={targetWidth}
                height={targetHeight}
                fov={targetFov}
                onWidthChange={setTargetWidth}
                onHeightChange={setTargetHeight}
                onFovChange={setTargetFov}
              />
            </div>
          </div>

          <ScopeTable
            game={targetGame}
            hipFov={parseDecimal(targetFov)}
            aspectRatio={targetAspect}
            method={activeMethod}
            monitorDistance={monitorFraction}
            monitorAxis={monitorAxis}
          />

          {result ? (
            <p className="mono text-xs text-[var(--faint)]">
              {formatMeasure(result.sourceDegreesPerCount, 5)}°/count →{" "}
              {formatMeasure(result.targetDegreesPerCount, 5)}°/count
              {activeMethod !== "cm360"
                ? ` · FOV ${formatMeasure(result.sourceFov ?? 0, 1)}° → ${formatMeasure(result.targetFov ?? 0, 1)}°`
                : ""}
            </p>
          ) : null}
        </div>
      </details>

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line)] px-5 py-4 sm:px-8">
        <Button
          variant="secondary"
          size="sm"
          disabled={!result || copied === "share"}
          onClick={copyShareLink}
        >
          {copied === "share" ? (
            <Check className="size-3.5" aria-hidden="true" />
          ) : (
            <Share2 className="size-3.5" aria-hidden="true" />
          )}
          {copied === "share" ? "Enlace copiado" : "Compartir"}
        </Button>

        {canSave ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSave}
            disabled={!result || saving}
          >
            <Save className="size-3.5" aria-hidden="true" />
            {saving ? "Guardando…" : "Guardar en mi cuenta"}
          </Button>
        ) : (
          <Link href="/login?next=/" className="btn btn-ghost btn-sm">
            <Lock className="size-3.5" aria-hidden="true" />
            Entra para guardar perfiles
          </Link>
        )}

        <p className="w-full text-xs leading-relaxed text-[var(--faint)] sm:ml-auto sm:w-auto sm:max-w-[46ch] sm:text-right">
          La matemática es exacta; la sensación también depende del FOV, el zoom
          y la aceleración.
        </p>

        {saveState ? (
          <p
            role="status"
            className={cn(
              "w-full rounded-[var(--radius-sm)] border px-3 py-2 text-xs leading-relaxed",
              saveState.status === "ok"
                ? "border-[var(--success-line)] bg-[var(--success-soft)] text-[var(--success)]"
                : "border-[var(--danger-line)] bg-[var(--danger-soft)] text-[var(--danger)]",
            )}
          >
            {saveState.message}
          </p>
        ) : null}

        {copied === "error" ? (
          <p className="w-full text-xs text-[var(--danger)]" role="status">
            No se pudo copiar al portapapeles. Revisa los permisos del navegador.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 bg-[var(--surface)] px-3.5 py-2.5">
      <dt className="label truncate">{label}</dt>
      <dd className="mono whitespace-nowrap text-[0.95rem] font-medium">{value}</dd>
    </div>
  );
}

function formatDeviation(mm: number): string {
  const abs = Math.abs(mm);
  const sign = mm > 0 ? "+" : "−";
  if (abs < 0.001) return "0 µm";
  if (abs < 1) return `${sign}${formatMeasure(abs * 1000, 0)} µm`;
  return `${sign}${formatMeasure(abs, 2)} mm`;
}

function PrecisionNote({ result }: { result: ConversionSuccess }) {
  const exact = Math.abs(result.roundingErrorMm) < 0.001;
  return (
    <p className="text-xs leading-relaxed text-[var(--muted)]" data-testid="precision-note">
      {exact ? (
        <>
          <span className="font-semibold text-[var(--accent-fg)]">Exacto.</span> El
          valor que escribes en {result.targetGame.shortName} da el mismo giro sin
          desviarse ni una micra.
        </>
      ) : (
        <>
          <span className="font-semibold text-[var(--fg)]">
            {formatDeviation(result.roundingErrorMm)} por vuelta.
          </span>{" "}
          {result.targetGame.shortName} solo admite {result.targetGame.sensitivity.decimals}{" "}
          {result.targetGame.sensitivity.decimals === 1 ? "decimal" : "decimales"}: el
          valor exacto es{" "}
          <span className="mono text-[var(--fg)]">
            {formatSensitivity(result.targetSensitivity, 6)}
          </span>{" "}
          y el redondeado da {formatMeasure(result.targetCm360Rounded, 3)} cm/360 (
          {formatMeasure(Math.abs(result.roundingErrorPercent), 3)}%).
        </>
      )}
    </p>
  );
}
