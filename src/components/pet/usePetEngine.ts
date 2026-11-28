import { useCallback, useEffect, useRef, useState } from "react";
import type { PetConfig } from "./petConfig";
import type { PetState } from "./RetroPetSprite";

export interface PetEngineOutput {
  x: number;
  y: number;
  facing: "left" | "right";
  state: PetState;
  animFrame: 0 | 1 | 2 | 3;
  opticOffset: -1 | 0 | 1;
  blinking: boolean;
  glyph: string | null;
  announcement: string;
  yielding: boolean;
  pixelScale: number;
  reducedMotion: boolean;
  triggerClick: () => void;
}

interface ShelfTarget {
  el: HTMLElement;
  edge: "top" | "bottom";
  ratioX: number;
  minXOffset: number;
  maxXOffset: number;
}

const randBetween = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const GLYPHS_CLICK = ["nya", "^^", "✦", "♪"];
const GLYPHS_SCAN = ["?", "..", "◎"];
const GLYPHS_DANCE = ["♪", "nya~", "✦", "^^"];
const GLYPHS_LICK = ["~", "・"];
const GLYPHS_STRETCH = ["~", "nya~"];

const INTERACTIVE_SELECTOR = 'a, button, input, select, textarea, summary, [role="button"], .readmoon, label';

const SHELF_SPECS: Array<{ selector: string; edge: "top" | "bottom" }> = [
  { selector: "header.bar", edge: "bottom" },
  { selector: ".article", edge: "top" },
  { selector: ".specs", edge: "bottom" },
  { selector: ".files__wrap", edge: "top" },
  { selector: ".pager__a", edge: "top" },
  { selector: ".b-stats > div", edge: "top" },
  { selector: ".res > li", edge: "top" },
  { selector: ".latest > li", edge: "top" },
  { selector: ".th__main", edge: "top" },
  { selector: ".th__facts > div", edge: "top" },
  { selector: ".th__list", edge: "top" },
  { selector: ".post", edge: "top" },
  { selector: ".row", edge: "top" },
  { selector: ".filters", edge: "top" },
  { selector: ".kpis > div", edge: "top" },
  { selector: ".takeaways > li", edge: "top" },
  { selector: ".dls > li", edge: "top" },
  { selector: ".best", edge: "top" },
  { selector: ".certs > li", edge: "top" },
  { selector: ".profiles > li", edge: "top" },
  { selector: ".repos > li", edge: "top" },
  { selector: ".c", edge: "top" },
  { selector: ".spec", edge: "top" },
  { selector: ".tb__panel", edge: "top" },
  { selector: "footer.foot", edge: "top" },
];

function isInteractiveAtPoint(px: number, py: number): boolean {
  if (typeof document === "undefined" || !document.elementsFromPoint) return false;
  const stack = document.elementsFromPoint(px, py);
  for (const el of stack) {
    if (el.closest(".rmp-stage")) continue;
    if (el.matches(INTERACTIVE_SELECTOR) || el.closest(INTERACTIVE_SELECTOR)) return true;
  }
  return false;
}

function hasActiveSelection(): boolean {
  const sel = window.getSelection?.();
  return Boolean(sel && !sel.isCollapsed && sel.toString().length > 0);
}

/** On the 404 page, constrain the cat to walk along the spider-lily & torii portal baseline. */
function getNfGround(spriteHeight: number): { left: number; right: number; groundY: number } | null {
  if (typeof document === "undefined") return null;
  const field = document.querySelector<HTMLElement>(".nf__field");
  if (!field) return null;
  const r = field.getBoundingClientRect();
  const vh = window.innerHeight;
  const groundY = clamp(r.bottom - spriteHeight, 84, Math.max(84, vh - spriteHeight - 4));
  return { left: r.left, right: r.right, groundY };
}

function computeShelfXBounds(
  el: HTMLElement,
  spriteWidth: number,
  padLeft: number,
  padRight: number,
  vw: number
): { minX: number; maxX: number; valid: boolean } {
  const rect = el.getBoundingClientRect();
  let left = Math.max(padLeft, rect.left + 8);
  let right = Math.min(vw - padRight - spriteWidth, rect.right - spriteWidth - 8);

  // For the topbar, stay cleanly in open space between nav links/brand and right-side icons
  if (el.matches("header.bar")) {
    const links = el.querySelector<HTMLElement>(".links");
    const mark = el.querySelector<HTMLElement>(".mark");
    const end = el.querySelector<HTMLElement>(".end");
    const leftAnchor = links && links.offsetParent ? links.getBoundingClientRect().right : mark?.getBoundingClientRect().right ?? rect.left;
    const rightAnchor = end?.getBoundingClientRect().left ?? rect.right;
    left = Math.max(left, leftAnchor + 14);
    right = Math.min(right, rightAnchor - spriteWidth - 14);
  }

  return { minX: left, maxX: right, valid: right >= left + 12 };
}

function getShelfCoords(
  shelf: ShelfTarget,
  spriteWidth: number,
  spriteHeight: number,
  padLeft: number,
  padRight: number,
  vw: number,
  vh: number
): { x: number; y: number; inView: boolean } {
  const rect = shelf.el.getBoundingClientRect();
  const y = (shelf.edge === "bottom" ? rect.bottom : rect.top) - spriteHeight;
  const inView = rect.width > 0 && rect.height > 0 && y >= 18 && y <= vh - spriteHeight - 6;
  const { minX, maxX, valid } = computeShelfXBounds(shelf.el, spriteWidth, padLeft, padRight, vw);
  const rawX = minX + (maxX - minX) * shelf.ratioX;
  const x = valid ? clamp(rawX, minX, maxX) : clamp(rect.left + 12, padLeft, Math.max(padLeft, vw - padRight - spriteWidth));
  return { x, y, inView: inView && valid };
}

function collectVisibleShelves(
  spriteWidth: number,
  spriteHeight: number,
  padLeft: number,
  padRight: number,
  vw: number,
  vh: number
): ShelfTarget[] {
  if (typeof document === "undefined") return [];
  const results: ShelfTarget[] = [];

  for (const spec of SHELF_SPECS) {
    const els = document.querySelectorAll<HTMLElement>(spec.selector);
    for (const el of els) {
      const rect = el.getBoundingClientRect();
      if (rect.width < spriteWidth + 28 || rect.height <= 0) continue;
      const y = (spec.edge === "bottom" ? rect.bottom : rect.top) - spriteHeight;
      if (y < 20 || y > vh - spriteHeight - 10) continue;
      const bounds = computeShelfXBounds(el, spriteWidth, padLeft, padRight, vw);
      if (!bounds.valid) continue;
      const midY = y + spriteHeight / 2;
      const midX = (bounds.minX + bounds.maxX) / 2 + spriteWidth / 2;
      if (midX > vw - 110 && midY > vh - 110) continue;
      results.push({
        el,
        edge: spec.edge,
        ratioX: randBetween(0.15, 0.85),
        minXOffset: bounds.minX,
        maxXOffset: bounds.maxX,
      });
    }
  }

  return results;
}

export function usePetEngine(config: PetConfig): PetEngineOutput {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pixelScale, setPixelScale] = useState(config.appearance.pixelScaleDesktop);

  const [pos, setPos] = useState({ x: 24, y: 500 });
  const [facing, setFacing] = useState<"left" | "right">("right");
  const [state, setState] = useState<PetState>("sit");
  const [animFrame, setAnimFrame] = useState<0 | 1 | 2 | 3>(0);
  const [opticOffset, setOpticOffset] = useState<-1 | 0 | 1>(0);
  const [blinking, setBlinking] = useState(false);
  const [glyph, setGlyph] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [yielding, setYielding] = useState(false);

  const sim = useRef({
    x: 24,
    y: 500,
    targetX: 24,
    targetY: 500,
    inertiaY: 0,
    facing: "right" as "left" | "right",
    state: "sit" as PetState,
    cursorX: -9999,
    cursorY: -9999,
    cursorActiveAt: 0,
    lastScrollY: 0,
    nextDecisionAt: 0,
    nextBlinkAt: 0,
    blinkUntil: 0,
    stepTimer: 0,
    reactUntil: 0,
    inspectUntil: 0,
    yieldCheckAt: 0,
    yielding: false,
    clickCount: 0,
    restingShelf: null as ShelfTarget | null,
    targetShelf: null as ShelfTarget | null,
  });

  const glyphTimeout = useRef<number | null>(null);

  const showGlyph = useCallback(
    (text: string) => {
      if (!config.appearance.showGlyphBlip) return;
      if (glyphTimeout.current) window.clearTimeout(glyphTimeout.current);
      setGlyph(text);
      glyphTimeout.current = window.setTimeout(() => setGlyph(null), config.behavior.blipDurationMs);
    },
    [config.appearance.showGlyphBlip, config.behavior.blipDurationMs]
  );

  const spriteWidth = Math.round(25 * pixelScale);
  const spriteHeight = Math.round(20 * pixelScale);

  const getBounds = useCallback(() => {
    const pad = config.movement.edgePaddingPx;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const nf = getNfGround(spriteHeight);
    if (nf) {
      const minX = Math.max(pad.left, nf.left + Math.min(vw * 0.1, 90));
      const maxX = Math.max(minX, Math.min(vw - pad.right - spriteWidth, nf.right - spriteWidth - 18));
      return { minX, maxX, minY: nf.groundY, maxY: nf.groundY, vw, vh, on404Ground: true };
    }
    const minX = pad.left;
    const maxX = Math.max(minX, vw - pad.right - spriteWidth);
    const minY = Math.max(pad.top, vh - config.movement.bottomBandPx - spriteHeight);
    const maxY = Math.max(minY, vh - pad.bottom - spriteHeight);
    return { minX, maxX, minY, maxY, vw, vh, on404Ground: false };
  }, [config.movement.bottomBandPx, config.movement.edgePaddingPx, spriteHeight, spriteWidth]);

  // Pick a visible DOM shelf (topbar / cards / specs / footer) or safe floor waypoint
  const pickWaypoint = useCallback((): { x: number; y: number; shelf: ShelfTarget | null } => {
    const { minX, maxX, minY, maxY, vw, vh, on404Ground } = getBounds();
    const pad = config.movement.edgePaddingPx;

    if (on404Ground) {
      return {
        x: randBetween(minX, maxX),
        y: minY,
        shelf: null,
      };
    }

    const shelves = collectVisibleShelves(spriteWidth, spriteHeight, pad.left, pad.right, vw, vh);
    if (shelves.length > 0 && Math.random() < 0.65) {
      // Sample evenly across visible heights so upper/mid shelves are visited as much as bottom ones
      const chosen = shelves[Math.floor(Math.random() * shelves.length)];
      const coords = getShelfCoords(chosen, spriteWidth, spriteHeight, pad.left, pad.right, vw, vh);
      if (coords.inView) {
        return { x: coords.x, y: coords.y, shelf: chosen };
      }
    }

    const wideDesktop = vw >= 1180;
    for (let attempt = 0; attempt < 6; attempt++) {
      let wx: number;
      let wy: number;

      if (wideDesktop && Math.random() < 0.45) {
        const gutterWidth = Math.max(44, (vw - 940) / 2 - spriteWidth - pad.left);
        const onLeft = Math.random() < 0.5;
        wx = onLeft
          ? randBetween(minX, minX + Math.min(gutterWidth, 160))
          : randBetween(Math.max(maxX - Math.min(gutterWidth, 160), minX), maxX);
        wy = randBetween(Math.max(pad.top, vh * 0.22), maxY);
      } else {
        wx = randBetween(minX, maxX);
        wy = randBetween(minY, maxY);
      }

      const cx = clamp(wx, minX, maxX);
      const cy = clamp(wy, pad.top, maxY);

      if (cx > vw - 110 && cy > vh - 110) continue;

      if (
        !config.movement.avoidInteractiveElements ||
        !isInteractiveAtPoint(cx + spriteWidth / 2, cy + spriteHeight / 2)
      ) {
        return { x: cx, y: cy, shelf: null };
      }
    }

    return {
      x: clamp(randBetween(minX, Math.max(minX, maxX - 90)), minX, maxX),
      y: clamp(randBetween(minY, maxY), minY, maxY),
      shelf: null,
    };
  }, [config.movement.avoidInteractiveElements, config.movement.edgePaddingPx, getBounds, spriteHeight, spriteWidth]);

  // Initialize reduced-motion, initial position, resize and selection listeners
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener("change", syncMotion);

    const syncScale = () => {
      const mobile = window.innerWidth < 760;
      setPixelScale(mobile ? config.appearance.pixelScaleMobile : config.appearance.pixelScaleDesktop);
    };
    syncScale();

    const { minX, maxX, minY, maxY, vw, vh, on404Ground } = getBounds();
    const pad = config.movement.edgePaddingPx;
    let startX = on404Ground ? clamp(vw * 0.58, minX, maxX) : clamp(minX + 12, minX, maxX);
    let startY = on404Ground ? minY : clamp(maxY - 6, minY, maxY);
    let initialShelf: ShelfTarget | null = null;

    if (!on404Ground) {
      const shelves = collectVisibleShelves(spriteWidth, spriteHeight, pad.left, pad.right, vw, vh);
      const upperOrMid = shelves.find((sh) => {
        const c = getShelfCoords(sh, spriteWidth, spriteHeight, pad.left, pad.right, vw, vh);
        return c.inView && c.y < vh * 0.82;
      });
      if (upperOrMid && Math.random() < 0.65) {
        const c = getShelfCoords(upperOrMid, spriteWidth, spriteHeight, pad.left, pad.right, vw, vh);
        if (c.inView) {
          startX = c.x;
          startY = c.y;
          initialShelf = upperOrMid;
        }
      }
    }

    sim.current.x = startX;
    sim.current.y = startY;
    sim.current.targetX = startX;
    sim.current.targetY = startY;
    sim.current.restingShelf = initialShelf;
    sim.current.targetShelf = null;
    sim.current.lastScrollY = window.scrollY;
    const now = performance.now();
    sim.current.nextDecisionAt = now + randBetween(1200, 2400);
    sim.current.nextBlinkAt = now + randBetween(...config.behavior.blinkIntervalMs);
    setPos({ x: startX, y: startY });

    const onResize = () => {
      syncScale();
      const b = getBounds();
      sim.current.x = clamp(sim.current.x, b.minX, b.maxX);
      sim.current.y = clamp(sim.current.y, 20, b.maxY);
      sim.current.targetX = clamp(sim.current.targetX, b.minX, b.maxX);
      sim.current.targetY = clamp(sim.current.targetY, 20, b.maxY);
      setPos({ x: sim.current.x, y: sim.current.y });
    };
    window.addEventListener("resize", onResize, { passive: true });

    const onSelectionChange = () => {
      if (!config.movement.avoidInteractiveElements) return;
      const active = hasActiveSelection();
      if (active !== sim.current.yielding) {
        sim.current.yielding = active;
        setYielding(active);
      }
    };
    document.addEventListener("selectionchange", onSelectionChange);

    return () => {
      mq.removeEventListener("change", syncMotion);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("selectionchange", onSelectionChange);
      if (glyphTimeout.current) window.clearTimeout(glyphTimeout.current);
    };
  }, [
    config.appearance.pixelScaleDesktop,
    config.appearance.pixelScaleMobile,
    config.behavior.blinkIntervalMs,
    config.movement.avoidInteractiveElements,
    config.movement.edgePaddingPx,
    getBounds,
    spriteHeight,
    spriteWidth,
  ]);

  // Natural click reactions (perk/chirp, paw groom, stretch, or curious glance). Dance stays random.
  const triggerClick = useCallback(() => {
    const s = sim.current;
    const now = performance.now();
    s.clickCount += 1;
    const roll = Math.random();

    if (roll < 0.42) {
      const g = GLYPHS_CLICK[Math.floor(Math.random() * GLYPHS_CLICK.length)];
      s.state = "react-click";
      s.reactUntil = now + 760;
      s.nextDecisionAt = now + randBetween(1600, 2600);
      setState("react-click");
      setOpticOffset(0);
      setBlinking(false);
      showGlyph(g);
      setAnnouncement(`Kuro-Neko perks up (${g})`);
    } else if (roll < 0.72) {
      const g = GLYPHS_LICK[Math.floor(Math.random() * GLYPHS_LICK.length)];
      s.state = "lick";
      s.reactUntil = now + randBetween(1600, 2300);
      s.nextDecisionAt = s.reactUntil + 500;
      setState("lick");
      setOpticOffset(0);
      setBlinking(false);
      showGlyph(g);
      setAnnouncement(`Kuro-Neko grooms its paws (${g})`);
    } else if (roll < 0.88) {
      const g = GLYPHS_STRETCH[Math.floor(Math.random() * GLYPHS_STRETCH.length)];
      s.state = "stretch";
      s.reactUntil = now + randBetween(1600, 2200);
      s.nextDecisionAt = s.reactUntil + 450;
      setState("stretch");
      setOpticOffset(0);
      setBlinking(false);
      showGlyph(g);
      setAnnouncement(`Kuro-Neko stretches (${g})`);
    } else {
      const g = GLYPHS_SCAN[Math.floor(Math.random() * GLYPHS_SCAN.length)];
      const look: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
      s.state = "scan";
      s.nextDecisionAt = now + randBetween(1500, 2200);
      setState("scan");
      setOpticOffset(look);
      setBlinking(false);
      showGlyph(g);
      setAnnouncement(`Kuro-Neko looks around (${g})`);
    }
  }, [showGlyph]);

  // Interactive listeners (cursor ear flick & inspect, smooth inertial scrolling)
  useEffect(() => {
    if (reducedMotion) return;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const s = sim.current;
      s.cursorX = e.clientX;
      s.cursorY = e.clientY;
      s.cursorActiveAt = performance.now();

      if (s.state === "sit") {
        const cx = s.x + spriteWidth / 2;
        const cy = s.y + spriteHeight / 2;
        if (Math.hypot(e.clientX - cx, e.clientY - cy) < 320) {
          const nextFacing = e.clientX < cx ? "left" : "right";
          if (nextFacing !== s.facing) {
            s.facing = nextFacing;
            setFacing(nextFacing);
          }
          setOpticOffset(e.clientX < cx ? -1 : 1);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const s = sim.current;
      const cx = s.x + spriteWidth / 2;
      const cy = s.y + spriteHeight / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (dist <= spriteWidth) return;
      if (s.state === "sit" || s.state === "scan") {
        const nextFacing = e.clientX < cx ? "left" : "right";
        s.facing = nextFacing;
        setFacing(nextFacing);
        setOpticOffset(e.clientX < cx ? -1 : 1);
      }
    };

    const onScroll = () => {
      const s = sim.current;
      const delta = window.scrollY - s.lastScrollY;
      s.lastScrollY = window.scrollY;
      if (getNfGround(spriteHeight)) return;
      const factor = s.restingShelf ? 0.05 : 0.14;
      const limit = s.restingShelf ? 3 : 6;
      s.inertiaY = clamp(s.inertiaY - delta * factor, -limit, limit);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reducedMotion, spriteHeight, spriteWidth]);

  // Main animation + DOM-shelf + state machine loop
  useEffect(() => {
    if (reducedMotion) {
      setState("sit");
      setAnimFrame(0);
      setBlinking(false);
      setYielding(false);
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    let scanPhase = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const s = sim.current;
      const pad = config.movement.edgePaddingPx;
      const b = getBounds();

      // Smoothly damp inertial scroll lag
      if (Math.abs(s.inertiaY) > 0.08) {
        s.inertiaY *= Math.pow(0.84, dt * 60);
      } else {
        s.inertiaY = 0;
      }

      if (config.movement.avoidInteractiveElements && now >= s.yieldCheckAt) {
        s.yieldCheckAt = now + 180;
        const shouldYield =
          hasActiveSelection() || isInteractiveAtPoint(s.x + spriteWidth / 2, s.y + spriteHeight / 2);
        if (shouldYield !== s.yielding) {
          s.yielding = shouldYield;
          setYielding(shouldYield);
        }
      }

      // Subtle eye blink while sitting/walking
      if (s.state === "sit" || s.state === "walk") {
        if (s.blinkUntil > 0 && now >= s.blinkUntil) {
          s.blinkUntil = 0;
          setBlinking(false);
        } else if (now >= s.nextBlinkAt) {
          s.blinkUntil = now + 135;
          s.nextBlinkAt = now + randBetween(...config.behavior.blinkIntervalMs);
          setBlinking(true);
        }
      } else if (s.blinkUntil > 0) {
        s.blinkUntil = 0;
        setBlinking(false);
      }

      // Keep anchored to 404 flower/torii baseline OR current DOM shelf
      let posUpdated = false;
      if (b.on404Ground) {
        s.restingShelf = null;
        s.targetShelf = null;
        s.inertiaY = 0;
        const clampedX = clamp(s.x, b.minX, b.maxX);
        s.targetX = clamp(s.targetX, b.minX, b.maxX);
        s.targetY = b.minY;
        if (Math.abs(s.y - b.minY) > 0.5 || clampedX !== s.x) {
          s.x = clampedX;
          s.y = b.minY;
          posUpdated = true;
        }
      } else if (s.restingShelf) {
        const sc = getShelfCoords(s.restingShelf, spriteWidth, spriteHeight, pad.left, pad.right, b.vw, b.vh);
        if (!sc.inView) {
          s.restingShelf = null;
          const next = pickWaypoint();
          s.targetX = next.x;
          s.targetY = next.y;
          s.targetShelf = next.shelf;
          s.state = "walk";
          setState("walk");
          setOpticOffset(0);
        } else if (Math.abs(s.y - sc.y) > 0.5) {
          s.y = sc.y;
          posUpdated = true;
        }
      } else if (s.targetShelf && (s.state === "walk" || s.state === "inspect")) {
        const sc = getShelfCoords(s.targetShelf, spriteWidth, spriteHeight, pad.left, pad.right, b.vw, b.vh);
        if (!sc.inView) {
          const next = pickWaypoint();
          s.targetX = next.x;
          s.targetY = next.y;
          s.targetShelf = next.shelf;
        } else {
          s.targetX = sc.x;
          s.targetY = sc.y;
        }
      }

      // 1. Timed action completion (lick / dance / stretch / click -> settle into sit)
      if (
        (s.state === "react-click" ||
          s.state === "lick" ||
          s.state === "stretch" ||
          s.state === "dance") &&
        now >= s.reactUntil
      ) {
        s.state = "sit";
        setState("sit");
        setAnimFrame(0);
        setOpticOffset(0);
      }

      // 2. Cursor inspection (approaches within safe bounds, stops 58px clear)
      const cx = s.x + spriteWidth / 2;
      const cy = s.y + spriteHeight / 2;
      const cursorDist = Math.hypot(s.cursorX - cx, s.cursorY - cy);
      const cursorFresh = now - s.cursorActiveAt < 1400;

      if (
        cursorFresh &&
        cursorDist < config.movement.cursorInspectRadiusPx &&
        cursorDist > config.movement.cursorStopDistancePx &&
        s.state !== "react-click" &&
        s.state !== "stretch" &&
        s.state !== "dance" &&
        now > s.inspectUntil
      ) {
        const angle = Math.atan2(s.cursorY - cy, s.cursorX - cx);
        const stopAt = config.movement.cursorStopDistancePx;
        const tx = clamp(s.cursorX - Math.cos(angle) * stopAt - spriteWidth / 2, b.minX, b.maxX);
        const ty = b.on404Ground
          ? b.minY
          : clamp(s.cursorY - Math.sin(angle) * stopAt - spriteHeight / 2, 24, b.maxY);
        s.restingShelf = null;
        s.targetShelf = null;
        s.targetX = tx;
        s.targetY = ty;
        s.state = "inspect";
        s.inspectUntil = now + 4600;
        setState("inspect");
      }

      // 3. Movement toward target waypoint (walk or inspect)
      if (s.state === "walk" || s.state === "inspect") {
        const dx = s.targetX - s.x;
        const dy = s.targetY - s.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= 2.5) {
          s.x = s.targetX;
          s.y = s.targetY;
          if (s.targetShelf) {
            s.restingShelf = s.targetShelf;
            s.targetShelf = null;
          }
          setPos({ x: s.x, y: s.y + s.inertiaY });
          setAnimFrame(0);
          if (s.state === "inspect") {
            s.state = "scan";
            s.nextDecisionAt = now + 1900;
            setState("scan");
            showGlyph(GLYPHS_SCAN[0]);
          } else {
            s.state = "sit";
            s.nextDecisionAt = now + randBetween(...config.behavior.decisionIntervalMs);
            setState("sit");
          }
        } else {
          const step = Math.min(dist, config.movement.walkSpeedPx * dt);
          s.x += (dx / dist) * step;
          s.y += (dy / dist) * step;
          const nextFacing = dx < -1 ? "left" : dx > 1 ? "right" : s.facing;
          if (nextFacing !== s.facing) {
            s.facing = nextFacing;
            setFacing(nextFacing);
          }
          setPos({ x: s.x, y: s.y + s.inertiaY });

          if (now - s.stepTimer >= config.movement.walkFrameMs) {
            s.stepTimer = now;
            setAnimFrame((f) => (((f + 1) % 4) as 0 | 1 | 2 | 3));
          }
        }
        return;
      }

      if (posUpdated || Math.abs(s.inertiaY) > 0.08) {
        setPos({ x: s.x, y: s.y + s.inertiaY });
      }

      // 4. Frame animations for lick, dance, stretch, sit/scan
      if (s.state === "dance" && now - s.stepTimer >= 165) {
        s.stepTimer = now;
        setAnimFrame((f) => (((f + 1) % 4) as 0 | 1 | 2 | 3));
      } else if (s.state === "lick" && now - s.stepTimer >= 230) {
        s.stepTimer = now;
        setAnimFrame((f) => (((f + 1) % 4) as 0 | 1 | 2 | 3));
      } else if (s.state === "stretch" && now - s.stepTimer >= 280) {
        s.stepTimer = now;
        setAnimFrame((f) => (((f + 1) % 4) as 0 | 1 | 2 | 3));
      } else if ((s.state === "scan" || s.state === "sit") && now - s.stepTimer >= 420) {
        s.stepTimer = now;
        setAnimFrame((f) => (((f + 1) % 4) as 0 | 1 | 2 | 3));
        if (s.state === "scan") {
          scanPhase = (scanPhase + 1) % 4;
          const seq: (-1 | 0 | 1)[] = [-1, 0, 1, 0];
          setOpticOffset(seq[scanPhase]);
        }
      }

      // 5. Spontaneous next behavior decision
      if (now >= s.nextDecisionAt) {
        s.nextDecisionAt = now + randBetween(...config.behavior.decisionIntervalMs);
        const w = config.behavior.weights;
        const total = w.walk + w.sit + w.scan + w.lick + w.stretch + w.dance;
        let r = Math.random() * total;

        if ((r -= w.walk) < 0) {
          const wp = pickWaypoint();
          s.restingShelf = null;
          s.targetX = wp.x;
          s.targetY = wp.y;
          s.targetShelf = wp.shelf;
          s.state = "walk";
          const nextFacing = wp.x < s.x - 4 ? "left" : wp.x > s.x + 4 ? "right" : s.facing;
          if (nextFacing !== s.facing) {
            s.facing = nextFacing;
            setFacing(nextFacing);
          }
          setState("walk");
          setOpticOffset(0);
        } else if ((r -= w.sit) < 0) {
          s.state = "sit";
          setState("sit");
          setOpticOffset(0);
        } else if ((r -= w.scan) < 0) {
          s.state = "scan";
          setState("scan");
          if (Math.random() < 0.4) {
            showGlyph(GLYPHS_SCAN[Math.floor(Math.random() * GLYPHS_SCAN.length)]);
          }
        } else if ((r -= w.lick) < 0) {
          s.state = "lick";
          s.reactUntil = now + randBetween(2200, 3400);
          s.nextDecisionAt = s.reactUntil + 400;
          setState("lick");
          setOpticOffset(0);
          if (Math.random() < 0.45) {
            showGlyph(GLYPHS_LICK[Math.floor(Math.random() * GLYPHS_LICK.length)]);
          }
        } else if ((r -= w.stretch) < 0) {
          s.state = "stretch";
          s.reactUntil = now + randBetween(1800, 2500);
          s.nextDecisionAt = s.reactUntil + 450;
          setState("stretch");
          setOpticOffset(0);
          if (Math.random() < 0.4) {
            showGlyph(GLYPHS_STRETCH[Math.floor(Math.random() * GLYPHS_STRETCH.length)]);
          }
        } else {
          s.state = "dance";
          s.reactUntil = now + randBetween(2000, 3000);
          s.nextDecisionAt = s.reactUntil + 400;
          setState("dance");
          setOpticOffset(0);
          showGlyph(GLYPHS_DANCE[Math.floor(Math.random() * GLYPHS_DANCE.length)]);
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [config, getBounds, pickWaypoint, reducedMotion, showGlyph, spriteHeight, spriteWidth]);

  return {
    x: pos.x,
    y: pos.y,
    facing,
    state,
    animFrame,
    opticOffset,
    blinking,
    glyph,
    announcement,
    yielding,
    pixelScale,
    reducedMotion,
    triggerClick,
  };
}
