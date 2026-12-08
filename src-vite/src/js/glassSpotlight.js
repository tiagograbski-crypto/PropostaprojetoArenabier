/**
 * Spotlight discreto no cursor sobre .glass-military-gold (desktop).
 */
export function initGlassSpotlight(root = document) {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!finePointer.matches) return { destroy() {} };

  const onMove = (event) => {
    const card = event.target.closest?.(".glass-military-gold");
    if (!card || !root.contains(card)) return;
    const rect = card.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    card.style.setProperty("--mouse-x", `${x}%`);
    card.style.setProperty("--mouse-y", `${y}%`);
    card.classList.add("has-spotlight");
  };

  const onLeave = (event) => {
    const card = event.target.closest?.(".glass-military-gold");
    card?.classList.remove("has-spotlight");
  };

  root.addEventListener("mousemove", onMove, { passive: true });
  root.addEventListener("mouseleave", onLeave, true);

  return {
    destroy() {
      root.removeEventListener("mousemove", onMove);
      root.removeEventListener("mouseleave", onLeave, true);
    },
  };
}
