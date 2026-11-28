import type { CSSProperties } from "react";

export type PetState =
  | "sit"
  | "walk"
  | "scan"
  | "inspect"
  | "lick"
  | "stretch"
  | "dance"
  | "react-click";

export interface RetroPetSpriteProps {
  state: PetState;
  animFrame: 0 | 1 | 2 | 3;
  opticOffset: -1 | 0 | 1;
  blinking: boolean;
  facing: "left" | "right";
  pixelScale: number;
  showGroundShadow: boolean;
}

/**
 * 25x20 16-bit pixel-art Red-Scarf Kuro-Neko:
 * - walk / inspect: agile trot with fluttering spider-lily scarf ribbons & white socks
 * - sit / scan: upright seated stray pose with curled tail, blinking & ear-twitch
 * - lick: seated paw-grooming animation (lifts white front paw, dips head, flicks tongue)
 * - dance: stands up tall on hind legs and busts a 4-frame alternating-paw jig!
 */
export function RetroPetSprite({
  state,
  animFrame,
  opticOffset,
  blinking,
  facing,
  pixelScale,
  showGroundShadow,
}: RetroPetSpriteProps) {
  const isWalking = state === "walk" || state === "inspect";
  const isSeated = state === "sit" || state === "scan";
  const isLicking = state === "lick";
  const isStretching = state === "stretch";
  const isDancing = state === "dance";
  const isHappy = state === "react-click";

  const widthPx = Math.round(25 * pixelScale);
  const heightPx = Math.round(20 * pixelScale);
  const style = {
    width: `${widthPx}px`,
    height: `${heightPx}px`,
    transform: facing === "left" ? "scaleX(-1)" : "scaleX(1)",
  } as CSSProperties;

  // ── POSE 1: CUTE 3/4 STANDING KITTY BOUNCE-DANCE ─────────────────────
  if (isDancing) {
    const leanX = animFrame === 0 ? -1 : animFrame === 2 ? 1 : 0;
    const bounceY = animFrame === 3 ? -2 : animFrame === 1 ? -1 : 0;
    const leftPawUp = animFrame === 0 || animFrame === 1 || animFrame === 3;
    const rightPawUp = animFrame === 2 || animFrame === 1 || animFrame === 3;
    const tailSw = animFrame % 2 === 0 ? 0 : -1;
    const rib = animFrame === 1 || animFrame === 3 ? -1 : 0;

    return (
      <span className="rmp-sprite rmp-sprite--dance">
        {showGroundShadow && <span className="rmp-sprite__shadow" aria-hidden="true" />}
        <svg
          viewBox="0 0 25 20"
          shapeRendering="crispEdges"
          className="rmp-sprite__svg"
          style={style}
          aria-hidden="true"
        >
          <g transform={`translate(${leanX}, ${bounceY})`}>
            {/* Swishing curved tail behind haunches */}
            <rect x="6" y="14" width="3" height="2" fill="var(--pet-fur)" />
            <rect x="4" y={12 + tailSw} width="2" height="3" fill="var(--pet-fur)" />
            <rect x="3" y={10 + tailSw} width="2" height="2" fill="var(--pet-fur-hi)" />
            <rect x="4" y={9 + tailSw} width="1" height="1" fill="var(--pet-moon)" />

            {/* Same K3 ears & head (3/4 angle) */}
            <rect x="11" y="2" width="1" height="2" fill="var(--pet-out)" />
            <rect x="12" y="3" width="1" height="1" fill="var(--pet-lily)" />
            <rect x="17" y="2" width="1" height="2" fill="var(--pet-out)" />
            <rect x="16" y="3" width="1" height="1" fill="var(--pet-lily)" />

            <rect x="11" y="4" width="7" height="5" fill="var(--pet-fur)" />
            <rect x="10" y="5" width="1" height="3" fill="var(--pet-out)" />
            <rect x="18" y="5" width="1" height="3" fill="var(--pet-out)" />
            <rect x="12" y="4" width="4" height="1" fill="var(--pet-fur-hi)" />

            {/* Happy ^ ^ eyes + pink nose */}
            <rect x="13" y="6" width="2" height="1" fill="var(--pet-gold)" />
            <rect x="16" y="6" width="2" height="1" fill="var(--pet-gold)" />
            <rect x="15" y="7" width="1" height="1" fill="var(--pet-lily)" />

            {/* Flowing red scarf & suzu bell */}
            <rect x="7" y={9 + rib} width="4" height="1" fill="var(--pet-lily)" />
            <rect x="6" y={10 + rib} width="3" height="1" fill="var(--pet-lily)" opacity="0.88" />
            <rect x="11" y="9" width="7" height="2" fill="var(--pet-lily)" />
            <rect x="16" y="10" width="1" height="1" fill="var(--pet-gold)" />

            {/* Plump pear-shaped upright cat body */}
            <rect x="10" y="11" width="7" height="2" fill="var(--pet-fur)" />
            <rect x="9" y="13" width="8" height="4" fill="var(--pet-fur)" />
            <rect x="11" y="12" width="3" height="3" fill="var(--pet-fur-hi)" opacity="0.55" />
            <rect x="9" y="17" width="8" height="1" fill="var(--pet-out)" />

            {/* Cute little front white paws doing an excited jig */}
            {leftPawUp ? (
              <>
                <rect x="9" y="10" width="2" height="2" fill="var(--pet-fur)" />
                <rect x="9" y="9" width="2" height="1" fill="var(--pet-moon)" />
              </>
            ) : (
              <>
                <rect x="10" y="12" width="2" height="2" fill="var(--pet-fur)" />
                <rect x="10" y="14" width="2" height="1" fill="var(--pet-moon)" />
              </>
            )}

            {rightPawUp ? (
              <>
                <rect x="17" y="10" width="2" height="2" fill="var(--pet-fur)" />
                <rect x="18" y="9" width="2" height="1" fill="var(--pet-moon)" />
              </>
            ) : (
              <>
                <rect x="16" y="12" width="2" height="2" fill="var(--pet-fur)" />
                <rect x="17" y="14" width="2" height="1" fill="var(--pet-moon)" />
              </>
            )}
          </g>

          {/* Two-step hopping hind feet */}
          <rect x="10" y={animFrame === 0 ? 17 : 18} width="2" height="1" fill="var(--pet-fur)" />
          <rect x="10" y={animFrame === 0 ? 18 : 19} width="2" height="1" fill="var(--pet-moon)" />
          <rect x="14" y={animFrame === 2 ? 17 : 18} width="2" height="1" fill="var(--pet-fur)" />
          <rect x="14" y={animFrame === 2 ? 18 : 19} width="2" height="1" fill="var(--pet-moon)" />
        </svg>
      </span>
    );
  }

  // ── POSE 1B: LAZY BOW STRETCH ───────────────────────────────────────
  if (isStretching) {
    const dip = animFrame === 1 || animFrame === 2 ? 1 : 0;
    const tailSw = animFrame % 2 === 0 ? 0 : -1;

    return (
      <span className="rmp-sprite rmp-sprite--stretch">
        {showGroundShadow && <span className="rmp-sprite__shadow" aria-hidden="true" />}
        <svg
          viewBox="0 0 25 20"
          shapeRendering="crispEdges"
          className="rmp-sprite__svg"
          style={style}
          aria-hidden="true"
        >
          {/* Tail raised high in graceful S-curve */}
          <rect x="4" y={9 + dip} width="2" height="2" fill="var(--pet-fur)" />
          <rect x="3" y={6 + tailSw} width="2" height="3" fill="var(--pet-fur)" />
          <rect x="4" y={4 + tailSw} width="2" height="2" fill="var(--pet-fur-hi)" />
          <rect x="5" y={3 + tailSw} width="1" height="1" fill="var(--pet-moon)" />

          {/* Raised hindquarters & sloping spine */}
          <rect x="5" y={10 + dip} width="5" height="5" fill="var(--pet-fur)" />
          <rect x="6" y={10 + dip} width="3" height="1" fill="var(--pet-fur-hi)" />
          <rect x="9" y={12 + dip} width="4" height="4" fill="var(--pet-fur)" />
          <rect x="12" y={14 + dip} width="4" height="3" fill="var(--pet-fur)" />

          {/* Hind legs standing tall with white socks */}
          <rect x="5" y="15" width="2" height="4" fill="var(--pet-fur)" />
          <rect x="5" y="19" width="2" height="1" fill="var(--pet-moon)" />
          <rect x="8" y="15" width="1" height="4" fill="var(--pet-out)" />
          <rect x="8" y="19" width="1" height="1" fill="var(--pet-moon)" />

          {/* Low stretched head + happy squint */}
          <g transform={`translate(0, ${dip})`}>
            <rect x="15" y="9" width="1" height="2" fill="var(--pet-out)" />
            <rect x="16" y="10" width="1" height="1" fill="var(--pet-lily)" />
            <rect x="20" y="9" width="1" height="2" fill="var(--pet-out)" />
            <rect x="19" y="10" width="1" height="1" fill="var(--pet-lily)" />
            <rect x="15" y="11" width="6" height="4" fill="var(--pet-fur)" />
            <rect x="14" y="12" width="1" height="2" fill="var(--pet-out)" />
            <rect x="21" y="12" width="1" height="2" fill="var(--pet-out)" />
            <rect x="16" y="13" width="2" height="1" fill="var(--pet-gold)" />
            <rect x="19" y="13" width="2" height="1" fill="var(--pet-gold)" />

            {/* Red scarf + bell */}
            <rect x="14" y="15" width="6" height="2" fill="var(--pet-lily)" />
            <rect x="11" y="14" width="3" height="1" fill="var(--pet-lily)" opacity="0.88" />
            <rect x="19" y="16" width="1" height="1" fill="var(--pet-gold)" />
          </g>

          {/* Front paws stretched far forward along the floor */}
          <rect x="15" y="17" width="4" height="2" fill="var(--pet-fur)" />
          <rect x="19" y="18" width="2" height="1" fill="var(--pet-fur)" />
          <rect x="20" y="19" width="2" height="1" fill="var(--pet-moon)" />
          <rect x="22" y="18" width="1" height="1" fill="var(--pet-moon)" />
        </svg>
      </span>
    );
  }

  // ── POSE 2: SEATED (SIT / SCAN / LICK PAWS) ───────────────────────────
  if (isSeated || isLicking) {
    const headDip = isLicking && (animFrame === 1 || animFrame === 3) ? 1 : 0;
    const pawLift = isLicking && (animFrame === 1 || animFrame === 2) ? -1 : 0;
    const earTwitch =
      (state === "scan" && animFrame === 2) || (state === "sit" && opticOffset !== 0) ? 1 : 0;
    const tailTipY = animFrame === 1 || animFrame === 2 ? 13 : 14;
    const tailTipX = animFrame === 2 ? 4 : 5;
    const eyeX1 = 13 + opticOffset;
    const eyeX2 = 16 + opticOffset;

    return (
      <span className={`rmp-sprite rmp-sprite--${state}`}>
        {showGroundShadow && <span className="rmp-sprite__shadow" aria-hidden="true" />}
        <svg
          viewBox="0 0 25 20"
          shapeRendering="crispEdges"
          className="rmp-sprite__svg"
          style={style}
          aria-hidden="true"
        >
          {/* Tail curled neatly around haunch with calm tip sway */}
          <rect x="6" y="16" width="3" height="2" fill="var(--pet-fur)" />
          <rect x={tailTipX} y={tailTipY} width="2" height="3" fill="var(--pet-fur-hi)" />
          <rect x={tailTipX + 1} y={tailTipY - 1} width="1" height="1" fill="var(--pet-moon)" />

          {/* Seated upright torso */}
          <rect x="9" y="11" width="7" height="7" fill="var(--pet-fur)" />
          <rect x="10" y="12" width="2" height="4" fill="var(--pet-fur-hi)" opacity="0.55" />
          <rect x="9" y="18" width="8" height="1" fill="var(--pet-out)" />

          {/* Scarf ribbon hanging down back while seated */}
          <rect x="9" y="11" width="2" height="3" fill="var(--pet-lily)" opacity="0.88" />

          {/* Seated head (dips rhythmically when licking paws) */}
          <g transform={`translate(0, ${headDip})`}>
            <rect x="11" y={3 + earTwitch} width="1" height="2" fill="var(--pet-out)" />
            <rect x="12" y={4 + earTwitch} width="1" height="1" fill="var(--pet-lily)" />
            <rect x="17" y="3" width="1" height="2" fill="var(--pet-out)" />
            <rect x="16" y="4" width="1" height="1" fill="var(--pet-lily)" />

            <rect x="11" y="5" width="7" height="5" fill="var(--pet-fur)" />
            <rect x="10" y="6" width="1" height="3" fill="var(--pet-out)" />
            <rect x="18" y="6" width="1" height="3" fill="var(--pet-out)" />

            {/* Eyes: happy squint when licking, blink, or scan */}
            {isLicking ? (
              <>
                <rect x="13" y="7" width="2" height="1" fill="var(--pet-gold)" />
                <rect x="16" y="7" width="2" height="1" fill="var(--pet-gold)" />
                {/* Tiny pink/lily tongue flick on downbeat */}
                {(animFrame === 1 || animFrame === 3) && (
                  <rect x="17" y="9" width="1" height="1" fill="var(--pet-lily)" />
                )}
              </>
            ) : blinking ? (
              <>
                <rect x={eyeX1} y="8" width="1" height="1" fill="var(--pet-gold)" opacity="0.7" />
                <rect x={eyeX2} y="8" width="1" height="1" fill="var(--pet-gold)" opacity="0.7" />
              </>
            ) : (
              <>
                <rect x={eyeX1} y="7" width="1" height="2" fill="var(--pet-gold)" />
                <rect x={eyeX2} y="7" width="1" height="2" fill="var(--pet-gold)" />
              </>
            )}

            {/* Wrapped red scarf + bell */}
            <rect x="11" y="10" width="7" height="1" fill="var(--pet-lily)" />
            <rect x="16" y="11" width="1" height="1" fill="var(--pet-gold)" />
          </g>

          {/* Back planted paw */}
          <rect x="10" y="18" width="2" height="1" fill="var(--pet-moon)" />

          {/* Front paw: either resting neatly or lifted up to lick! */}
          {isLicking ? (
            <>
              <rect x="16" y={12 + pawLift} width="2" height="2" fill="var(--pet-fur)" />
              <rect x="17" y={11 + pawLift} width="2" height="1" fill="var(--pet-moon)" />
            </>
          ) : (
            <rect x="15" y="18" width="2" height="1" fill="var(--pet-moon)" />
          )}
        </svg>
      </span>
    );
  }

  // ── POSE 3: WALKING / INSPECTING / HOPPING (K3 SIDE VIEW) ─────────────
  const bob = isHappy ? -2 : isWalking && (animFrame === 1 || animFrame === 3) ? -1 : 0;
  const r1 = isWalking ? (animFrame % 2 === 0 ? 0 : -1) : isHappy ? -1 : 0;
  const r2 = isWalking ? (animFrame % 2 === 0 ? -1 : 0) : isHappy ? -1 : 0;
  const eyeX1 = 17 + opticOffset;
  const eyeX2 = 20 + opticOffset;

  return (
    <span className={`rmp-sprite rmp-sprite--${state}`}>
      {showGroundShadow && <span className="rmp-sprite__shadow" aria-hidden="true" />}
      <svg
        viewBox="0 0 25 20"
        shapeRendering="crispEdges"
        className="rmp-sprite__svg"
        style={style}
        aria-hidden="true"
      >
        <g transform={`translate(0, ${bob})`}>
          {/* Curved tail */}
          <rect x="4" y="11" width="2" height="1" fill="var(--pet-fur)" />
          <rect x="2" y="9" width="2" height="2" fill="var(--pet-fur)" />
          <rect x="1" y={7 + r1} width="2" height="2" fill="var(--pet-fur-hi)" />
          <rect x="2" y={6 + r1} width="1" height="1" fill="var(--pet-moon)" />

          {/* Fluttering spider-lily scarf ribbons */}
          <rect x="10" y={10 + r1} width="4" height="1" fill="var(--pet-lily)" />
          <rect x="8" y={11 + r2} width="3" height="1" fill="var(--pet-lily)" opacity="0.88" />

          {/* Sleek body */}
          <rect x="6" y="11" width="10" height="5" fill="var(--pet-fur)" />
          <rect x="7" y="11" width="5" height="1" fill="var(--pet-fur-hi)" />
          <rect x="6" y="16" width="10" height="1" fill="var(--pet-out)" />

          {/* Head & pointed ears */}
          <rect x="15" y="4" width="1" height="2" fill="var(--pet-out)" />
          <rect x="16" y="5" width="1" height="1" fill="var(--pet-lily)" />
          <rect x="21" y="4" width="1" height="2" fill="var(--pet-out)" />
          <rect x="20" y="5" width="1" height="1" fill="var(--pet-lily)" />
          <rect x="15" y="6" width="7" height="5" fill="var(--pet-fur)" />
          <rect x="14" y="7" width="1" height="3" fill="var(--pet-out)" />
          <rect x="22" y="7" width="1" height="3" fill="var(--pet-out)" />

          {/* Eyes */}
          {isHappy ? (
            <>
              <rect x="17" y="8" width="2" height="1" fill="var(--pet-gold)" />
              <rect x="20" y="8" width="2" height="1" fill="var(--pet-gold)" />
            </>
          ) : blinking ? (
            <>
              <rect x={eyeX1} y="9" width="1" height="1" fill="var(--pet-gold)" opacity="0.7" />
              <rect x={eyeX2} y="9" width="1" height="1" fill="var(--pet-gold)" opacity="0.7" />
            </>
          ) : (
            <>
              <rect x={eyeX1} y="8" width="1" height="2" fill="var(--pet-gold)" />
              <rect x={eyeX2} y="8" width="1" height="2" fill="var(--pet-gold)" />
            </>
          )}

          {/* Wrapped scarf collar + suzu bell */}
          <rect x="14" y="11" width="7" height="2" fill="var(--pet-lily)" />
          <rect x="19" y="12" width="1" height="1" fill="var(--pet-gold)" />
        </g>

        {/* Paws (4-frame trot stride with white socks) */}
        <rect x={7 + (isWalking && animFrame === 1 ? -1 : 0)} y="17" width="2" height="2" fill="var(--pet-fur)" />
        <rect x={7 + (isWalking && animFrame === 1 ? -1 : 0)} y="19" width="2" height="1" fill="var(--pet-moon)" />
        <rect x={10 + (isWalking && animFrame === 3 ? 1 : 0)} y="17" width="1" height="2" fill="var(--pet-out)" />
        <rect x={14 + (isWalking && animFrame === 3 ? 1 : 0)} y="17" width="2" height="2" fill="var(--pet-fur)" />
        <rect x={14 + (isWalking && animFrame === 3 ? 1 : 0)} y="19" width="2" height="1" fill="var(--pet-moon)" />
        <rect x={17 + (isWalking && animFrame === 1 ? -1 : 0)} y="17" width="1" height="2" fill="var(--pet-out)" />
      </svg>
    </span>
  );
}
