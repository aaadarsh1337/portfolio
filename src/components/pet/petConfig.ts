/**
 * Configuration for the Red-Scarf Kuro-Neko Pet.
 * Override any subset via props on <RetroPet config={...} />.
 */

export type PetPalette = "kuro-lunar" | "blood-moon";

export interface PetConfig {
  appearance: {
    /** Pixel multiplier on desktop viewports (>= 760px). 2.2 => ~55x44px (25x20 grid). */
    pixelScaleDesktop: number;
    /** Pixel multiplier on compact/mobile viewports (< 760px). 1.85 => ~46x37px. */
    pixelScaleMobile: number;
    /** Palette preset harmonized with Night, Dawn, and Blood Moon themes. */
    palette: PetPalette;
    /** Crisp pixel ground shadow underneath the cat. */
    showGroundShadow: boolean;
    /** Tiny CRT glyph blip on click / scan / dance / scroll reactions. */
    showGlyphBlip: boolean;
  };
  movement: {
    /** Walking speed in px/s. */
    walkSpeedPx: number;
    /** Step interval for snappy pixel-art frames (ms). */
    walkFrameMs: number;
    /** Safe margin from viewport edges so the cat stays cleanly in view. */
    edgePaddingPx: { top: number; right: number; bottom: number; left: number };
    /** Preferred vertical roaming band height from bottom of viewport (px). */
    bottomBandPx: number;
    /** Minimum distance to keep from the user's cursor so it never blocks clicks. */
    cursorStopDistancePx: number;
    /** Radius within which the cat notices and inspects the cursor (px). */
    cursorInspectRadiusPx: number;
    /** Yield pointer-events when crossing over links, buttons, or active text selection. */
    avoidInteractiveElements: boolean;
  };
  behavior: {
    /** How often the decision loop ticks while sitting/idle (ms). */
    decisionIntervalMs: [number, number];
    /** Probability weights for choosing the next state when arriving/sitting. */
    weights: {
      walk: number;
      sit: number;
      scan: number;
      lick: number;
      stretch: number;
      dance: number;
    };
    /** Minimum & maximum interval between subtle eye blinks while calm (ms). */
    blinkIntervalMs: [number, number];
    /** Cooldown between scroll reactions (ms) so scrolling stays calm. */
    scrollCooldownMs: number;
    /** Duration a click/reaction glyph stays visible (ms). */
    blipDurationMs: number;
  };
}

export const DEFAULT_PET_CONFIG: PetConfig = {
  appearance: {
    pixelScaleDesktop: 2.2,
    pixelScaleMobile: 1.85,
    palette: "kuro-lunar",
    showGroundShadow: false,
    showGlyphBlip: true,
  },
  movement: {
    walkSpeedPx: 50,
    walkFrameMs: 150,
    edgePaddingPx: { top: 84, right: 24, bottom: 18, left: 24 },
    bottomBandPx: 120,
    cursorStopDistancePx: 58,
    cursorInspectRadiusPx: 215,
    avoidInteractiveElements: true,
  },
  behavior: {
    decisionIntervalMs: [2400, 5000],
    weights: {
      walk: 0.4,
      sit: 0.18,
      scan: 0.12,
      lick: 0.12,
      stretch: 0.09,
      dance: 0.09,
    },
    blinkIntervalMs: [2600, 5800],
    scrollCooldownMs: 2400,
    blipDurationMs: 1200,
  },
};

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Array<unknown> ? T[K] : T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export function mergePetConfig(overrides?: DeepPartial<PetConfig>): PetConfig {
  if (!overrides) return DEFAULT_PET_CONFIG;
  return {
    appearance: { ...DEFAULT_PET_CONFIG.appearance, ...overrides.appearance },
    movement: {
      ...DEFAULT_PET_CONFIG.movement,
      ...overrides.movement,
      edgePaddingPx: {
        ...DEFAULT_PET_CONFIG.movement.edgePaddingPx,
        ...overrides.movement?.edgePaddingPx,
      },
    },
    behavior: {
      ...DEFAULT_PET_CONFIG.behavior,
      ...overrides.behavior,
      weights: {
        ...DEFAULT_PET_CONFIG.behavior.weights,
        ...overrides.behavior?.weights,
      },
    },
  };
}
