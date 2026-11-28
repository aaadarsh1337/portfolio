import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { RetroPet } from "./RetroPet";
import type { DeepPartial, PetConfig } from "./petConfig";

/**
 * Mounts the React retro machine pet outside Astro's inline island bootstrap so
 * the site's strict hash-only Content-Security-Policy remains untouched.
 */
export function mountRetroPet(targetId = "rmp-pet-root", config?: DeepPartial<PetConfig>) {
  const host = document.getElementById(targetId);
  if (!host || host.dataset.mounted === "1") return;
  host.dataset.mounted = "1";

  const boot = () => {
    createRoot(host).render(createElement(RetroPet, { config }));
  };

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(boot, { timeout: 600 });
  } else {
    setTimeout(boot, 120);
  }
}
