import { describe, expect, it } from "vitest";
import {
  cm360For,
  convertSensitivity,
  roundToDecimals,
  roundingReport,
  sensitivityForCm360,
} from "./engine";
import { games, getGame } from "@/lib/games/registry";
import { isConvertible } from "@/lib/games/types";

/*
 * Precisión del motor. La matemática es la de la spec:
 *   cm360 = (360 × 2.54) / (DPI × sens × yaw)
 * Aquí se comprueba con valores exactos (fracciones) y con la tolerancia de
 * un doble IEEE-754, muy por debajo de una micra.
 */

const MICRON_IN_CM = 1e-4;

describe("cm/360 con valores exactos", () => {
  it("CS2 a 800 DPI y 1.0 da exactamente 914.4 / 17.6 cm", () => {
    expect(cm360For(800, 1, 0.022)).toBeCloseTo(914.4 / 17.6, 12);
  });

  it("Valorant 0.4 a 800 DPI da exactamente 914.4 / 22.4 cm", () => {
    expect(cm360For(800, 0.4, 0.07)).toBeCloseTo(914.4 / 22.4, 12);
  });

  it("Overwatch 2 a 1600 DPI y 5 da 914.4 / 52.8 cm", () => {
    expect(cm360For(1600, 5, 0.0066)).toBeCloseTo(914.4 / 52.8, 12);
  });

  it("Rainbow Six usa 0.0001 rad sin redondear la constante", () => {
    const r6 = getGame("r6-siege");
    expect(r6?.yaw).toBeCloseTo((0.0001 * 180) / Math.PI, 15);
  });

  it("Diabotical usa exactamente 1/60 de grado", () => {
    expect(getGame("diabotical")?.yaw).toBe(1 / 60);
  });
});

describe("equivalencias publicadas entre juegos", () => {
  const convert = (from: string, to: string, sens: number) => {
    const result = convertSensitivity({
      sourceGameId: from,
      targetGameId: to,
      sourceSensitivity: sens,
      sourceDpi: 800,
      method: "cm360",
    });
    if (!result.ok) throw new Error(result.error.message);
    return result.targetSensitivity;
  };

  it.each([
    ["cs2", "valorant", 1, 0.022 / 0.07],
    ["cs2", "apex-legends", 1, 1],
    ["cs2", "overwatch-2", 1, 0.022 / 0.0066],
    ["cs2", "call-of-duty", 1, 0.022 / 0.0066],
    ["cs2", "deadlock", 1, 0.5],
    ["cs2", "the-finals", 1, 22],
    ["cs2", "arc-raiders", 1, 16],
    ["cs2", "diabotical", 1, 1.32],
    ["cs2", "marvel-rivals", 1, 0.022 / 0.0175],
    ["cs2", "fortnite", 1, 0.022 / 0.005555],
    ["valorant", "overwatch-2", 0.35, (0.35 * 0.07) / 0.0066],
  ])("%s %d → %s", (from, to, sens, expected) => {
    expect(convert(from as string, to as string, sens as number)).toBeCloseTo(
      expected as number,
      12,
    );
  });
});

describe("todos los juegos convertibles", () => {
  const convertible = games.filter(isConvertible);

  it("hay al menos 30 juegos con conversión", () => {
    expect(convertible.length).toBeGreaterThanOrEqual(30);
  });

  it.each(convertible.map((game) => [game.id, game] as const))(
    "%s: ida y vuelta sin perder ni una micra",
    (_id, game) => {
      for (const dpi of [400, 800, 1600, 3200]) {
        for (const cm of [15, 25.4, 34.6, 51.95454545, 90]) {
          const sens = sensitivityForCm360(dpi, cm, game.yaw);
          expect(Number.isFinite(sens)).toBe(true);
          expect(Math.abs(cm360For(dpi, sens, game.yaw) - cm)).toBeLessThan(
            MICRON_IN_CM,
          );
        }
      }
    },
  );

  it.each(games.map((game) => [game.id, game] as const))(
    "%s: datos coherentes y con fuente",
    (_id, game) => {
      expect(game.engine.length).toBeGreaterThan(0);
      expect(game.sensitivity.min).toBeLessThan(game.sensitivity.max);
      expect(game.defaultSensitivity).toBeGreaterThanOrEqual(game.sensitivity.min);
      expect(game.defaultSensitivity).toBeLessThanOrEqual(game.sensitivity.max);
      // El paso del input no puede ser más fino que los decimales que se muestran.
      expect(
        Math.abs(roundToDecimals(game.sensitivity.step, game.sensitivity.decimals) - game.sensitivity.step),
      ).toBeLessThan(1e-12);
      if (game.verification === "pending") {
        expect(game.yaw).toBeUndefined();
        expect(game.notes.length).toBeGreaterThan(0);
      } else {
        expect(game.yaw).toBeGreaterThan(0);
        expect(game.yawSource?.url).toMatch(/^https:\/\//);
      }
    },
  );

  it("los identificadores no se repiten", () => {
    expect(new Set(games.map((game) => game.id)).size).toBe(games.length);
  });
});

describe("redondeo y desviación", () => {
  it("redondea sin arrastrar errores binarios", () => {
    expect(roundToDecimals(0.125, 2)).toBe(0.13);
    expect(roundToDecimals(1.0049999, 2)).toBe(1);
    expect(roundToDecimals(3.3333333333, 2)).toBe(3.33);
  });

  it("informa de la desviación real en mm por giro", () => {
    const report = roundingReport(800, 0.314285714, 0.07, 3);
    expect(report.rounded).toBe(0.314);
    const expectedMm = (cm360For(800, 0.314, 0.07) - cm360For(800, 0.314285714, 0.07)) * 10;
    expect(report.errorMm).toBeCloseTo(expectedMm, 12);
    expect(report.errorMm).toBeGreaterThan(0);
  });

  it("la conversión devuelve el cm/360 que dará el valor redondeado", () => {
    const result = convertSensitivity({
      sourceGameId: "cs2",
      targetGameId: "valorant",
      sourceSensitivity: 1,
      sourceDpi: 800,
      method: "cm360",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.targetSensitivityRounded).toBe(0.314);
    expect(result.targetCm360Rounded).toBeCloseTo(cm360For(800, 0.314, 0.07), 12);
    expect(Math.abs(result.roundingErrorMm)).toBeLessThan(0.5);
    // Sin redondeo, el destino reproduce el origen con precisión de doble.
    expect(Math.abs(result.targetCm360 - result.sourceCm360)).toBeLessThan(1e-9);
  });

  it("si el juego solo admite enteros, la desviación lo refleja", () => {
    const result = convertSensitivity({
      sourceGameId: "cs2",
      targetGameId: "r6-siege",
      sourceSensitivity: 1.1,
      sourceDpi: 800,
      method: "cm360",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Number.isInteger(result.targetSensitivityRounded)).toBe(true);
    expect(result.roundingErrorMm).not.toBe(0);
  });
});
