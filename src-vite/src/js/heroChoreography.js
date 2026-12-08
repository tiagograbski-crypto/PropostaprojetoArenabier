import gsap from "gsap";

/**
 * Entry Gate → handoff limpo para o Hero (#inicio).
 * Com lockUntilClick, permanece travado até [data-preloader-start].
 * Usa gsap.context() + revert() para cleanup rigoroso de memória.
 */
let timeline = null;
let ctx = null;
let reduced = false;
let rootEl = null;
let preloaderEl = null;
let lockUntilClick = true;
let onPreloaderDoneCb = null;
let onPreloaderRestartCb = null;
let startHandler = null;
let unlocked = false;

export function initHeroChoreography(
  root,
  {
    reducedMotion = false,
    preloader = null,
    lockUntilClick: lockGate = true,
    onPreloaderDone = null,
    onPreloaderRestart = null,
  } = {},
) {
  rootEl = root;
  preloaderEl = preloader || document.getElementById("preloader");
  reduced = reducedMotion;
  lockUntilClick = lockGate !== false;
  unlocked = false;
  if (onPreloaderDone) onPreloaderDoneCb = onPreloaderDone;
  if (onPreloaderRestart) onPreloaderRestartCb = onPreloaderRestart;

  disposeMotion();
  unbindStart();

  const heroBits = heroNodes(root);

  ctx = gsap.context(() => {
    prepareHeroHidden(heroBits);

    if (!preloaderEl) {
      revealHeroInstant(heroBits);
      onPreloaderDoneCb?.();
      return;
    }

    const flashes = preloaderEl.querySelectorAll(".preloader-beam");
    const title = preloaderEl.querySelector("[data-preloader-title]");
    const sheen = preloaderEl.querySelector(".preloader-lockup__sheen");
    const vignette = preloaderEl.querySelector("[data-preloader-vignette]");
    const scrim = preloaderEl.querySelector("[data-preloader-scrim]");
    const startBtn = preloaderEl.querySelector("[data-preloader-start]");
    const nextBtn = preloaderEl.querySelector("[data-preloader-next]");
    const gateBits = [
      preloaderEl.querySelector("[data-preloader-eyebrow]"),
      preloaderEl.querySelector(".preloader-lockup__primary"),
      preloaderEl.querySelector(".preloader-lockup__rule"),
      preloaderEl.querySelector(".preloader-lockup__secondary"),
      preloaderEl.querySelector("[data-preloader-event]"),
      preloaderEl.querySelector("[data-preloader-copy]"),
      startBtn,
      nextBtn,
      preloaderEl.querySelector("[data-preloader-note]"),
    ].filter(Boolean);

    document.documentElement.classList.add("preloader-locked");
    gsap.set(preloaderEl, {
      display: "flex",
      opacity: 1,
      scale: 1,
      pointerEvents: "auto",
    });
    preloaderEl.setAttribute("aria-hidden", "false");

    if (!reduced) {
      gsap.set(flashes, { opacity: 0, y: "-15%", scaleY: 0.2, transformOrigin: "50% 0%" });
      if (sheen) gsap.set(sheen, { opacity: 0, x: "-40%" });
    }
    if (title) gsap.set(title, { opacity: 1, scale: 1, "--reveal": "0%", clipPath: "none" });
    if (vignette) gsap.set(vignette, { opacity: reduced ? 0.7 : 0.55 });
    if (scrim) gsap.set(scrim, { opacity: 0 });
    gsap.set(gateBits, { opacity: 0, y: 22 });

    const replay = root.querySelector("[data-replay]");
    const briefing = root.querySelector("[data-open-briefing]");
    const cta = root.querySelector("[data-cta]");
    const lockTabs = (locked) => {
      const tab = locked ? -1 : 0;
      if (replay) replay.tabIndex = tab;
      if (briefing) briefing.tabIndex = tab;
      if (cta) cta.tabIndex = tab;
    };
    lockTabs(true);

    timeline = gsap.timeline({
      paused: true,
      defaults: { ease: "power2.out", force3D: true },
    });

    if (scrim) {
      timeline.to(scrim, { opacity: 1, duration: reduced ? 0.25 : 0.7, ease: "power1.out" }, 0);
    }

    if (!reduced && vignette) {
      timeline.fromTo(
        vignette,
        { opacity: 0.4 },
        { opacity: 0.72, duration: 0.4, ease: "sine.inOut" },
        0,
      );
    }

    if (!reduced) {
      timeline.to(
        flashes,
        {
          opacity: 0.85,
          y: "0%",
          scaleY: 1,
          duration: 0.55,
          stagger: 0.12,
          ease: "power3.out",
        },
        0.18,
      );
      timeline.to(
        flashes,
        {
          opacity: 0.22,
          duration: 0.45,
          stagger: 0.08,
          ease: "power1.in",
        },
        0.72,
      );
    }

    timeline.to(
      gateBits,
      {
        opacity: 1,
        y: 0,
        duration: reduced ? 0.22 : 0.58,
        stagger: reduced ? 0.025 : 0.055,
        ease: "power3.out",
      },
      reduced ? 0.05 : 0.62,
    );

    if (!reduced && sheen) {
      timeline.fromTo(
        sheen,
        { opacity: 0, x: "-40%" },
        { opacity: 1, x: "140%", duration: 0.55, ease: "power1.inOut" },
        1.05,
      );
      timeline.to(sheen, { opacity: 0, duration: 0.12 }, 1.5);
    }

    timeline.call(() => {
      startBtn?.focus?.({ preventScroll: true });
      if (!lockUntilClick) unlockAndExit(heroBits, lockTabs);
    });

    if (lockUntilClick) {
      startHandler = (event) => {
        if (unlocked) return;
        const preferAgenda = event?.currentTarget?.hasAttribute?.("data-preloader-next");
        unlockAndExit(heroBits, lockTabs, { preferAgenda });
      };
      startBtn?.addEventListener("click", startHandler);
      nextBtn?.addEventListener("click", startHandler);
    }
  }, root);

  return {
    play() {
      timeline?.play(0);
    },
    destroy: disposeMotion,
  };
}

function unlockAndExit(heroBits, lockTabs, { preferAgenda = false } = {}) {
  if (unlocked || !preloaderEl) return;
  unlocked = true;
  unbindStart();

  const startBtn = preloaderEl.querySelector("[data-preloader-start]");
  const nextBtn = preloaderEl.querySelector("[data-preloader-next]");
  if (startBtn) startBtn.disabled = true;
  if (nextBtn) nextBtn.disabled = true;

  const lockup = preloaderEl.querySelector("[data-preloader-title]");
  const scrim = preloaderEl.querySelector("[data-preloader-scrim]");
  const flashes = preloaderEl.querySelectorAll(".preloader-beam");
  const heroPack = [heroBits.topbar, ...heroBits.reveals, heroBits.title, heroBits.thumb].filter(
    Boolean,
  );

  const exit = gsap.timeline({
    defaults: { ease: "power2.inOut", force3D: true },
    onComplete: () => {
      destroyPreloaderAndOpenHero(heroBits, lockTabs);
      onPreloaderDoneCb?.();
      if (preferAgenda) {
        window.setTimeout(() => {
          document.querySelector("#event-strip")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      }
    },
  });

  /* 1) Tipografia + CTA sobem e dissolvem */
  if (lockup) {
    exit.to(
      lockup,
      {
        opacity: 0,
        y: reduced ? -8 : -18,
        duration: reduced ? 0.18 : 0.42,
        ease: "power2.in",
      },
      0,
    );
  }

  /* 2) Scrim e feixes recuam — revela a foto antes do fade total */
  if (scrim) {
    exit.to(scrim, { opacity: 0, duration: reduced ? 0.2 : 0.5, ease: "power1.in" }, 0.05);
  }
  if (!reduced && flashes.length) {
    exit.to(flashes, { opacity: 0, duration: 0.35, stagger: 0.04 }, 0.08);
  }

  /* 3) Cortina do preloader */
  exit.to(
    preloaderEl,
    {
      opacity: 0,
      scale: reduced ? 1 : 1.025,
      duration: reduced ? 0.22 : 0.55,
      ease: "power2.inOut",
    },
    reduced ? 0.08 : 0.16,
  );

  /* 4) Hero entra em overlap — handoff contínuo */
  if (heroBits.media && !reduced) {
    exit.fromTo(
      heroBits.media,
      { scale: 1.04 },
      { scale: 1, duration: 0.85, ease: "power2.out" },
      0.22,
    );
  }

  exit.fromTo(
    heroPack,
    { opacity: 0, y: 18 },
    {
      opacity: 1,
      y: 0,
      duration: reduced ? 0.22 : 0.52,
      stagger: reduced ? 0 : 0.055,
      ease: "power3.out",
    },
    reduced ? 0.1 : 0.28,
  );
  exit.set([heroBits.topbar, heroBits.thumb].filter(Boolean), { pointerEvents: "auto" });
  exit.call(() => lockTabs?.(false));
}

export function replayIntro() {
  if (!rootEl || !preloaderEl) return;

  onPreloaderRestartCb?.();
  disposeMotion();
  unbindStart();
  unlocked = false;

  const heroBits = heroNodes(rootEl);
  prepareHeroHidden(heroBits);

  preloaderEl.style.display = "flex";
  preloaderEl.style.visibility = "visible";
  preloaderEl.style.pointerEvents = "auto";
  preloaderEl.setAttribute("aria-hidden", "false");
  const startBtn = preloaderEl.querySelector("[data-preloader-start]");
  const nextBtn = preloaderEl.querySelector("[data-preloader-next]");
  if (startBtn) startBtn.disabled = false;
  if (nextBtn) nextBtn.disabled = false;

  const choreography = initHeroChoreography(rootEl, {
    reducedMotion: reduced,
    preloader: preloaderEl,
    lockUntilClick,
    onPreloaderDone: onPreloaderDoneCb,
    onPreloaderRestart: onPreloaderRestartCb,
  });
  choreography.play();
}

function unbindStart() {
  if (!preloaderEl || !startHandler) return;
  preloaderEl.querySelector("[data-preloader-start]")?.removeEventListener("click", startHandler);
  preloaderEl.querySelector("[data-preloader-next]")?.removeEventListener("click", startHandler);
  startHandler = null;
}

function disposeMotion() {
  timeline?.kill();
  timeline = null;
  ctx?.revert();
  ctx = null;
}

function destroyPreloaderAndOpenHero(heroBits, lockTabs) {
  if (!preloaderEl) return;
  gsap.set(preloaderEl, { display: "none", pointerEvents: "none", opacity: 0 });
  preloaderEl.setAttribute("aria-hidden", "true");
  document.documentElement.classList.remove("preloader-locked");
  gsap.set([heroBits.topbar, heroBits.thumb].filter(Boolean), { pointerEvents: "auto" });
  lockTabs?.(false);
}

function heroNodes(root) {
  return {
    topbar: root.querySelector("[data-topbar]"),
    thumb: root.querySelector("[data-thumb]"),
    title: root.querySelector("[data-title]"),
    reveals: [...root.querySelectorAll("[data-reveal]")],
    media: root.querySelector(".bg-media"),
  };
}

function prepareHeroHidden(bits) {
  gsap.set([bits.topbar, bits.thumb, bits.title, ...bits.reveals].filter(Boolean), {
    opacity: 0,
    y: 12,
    pointerEvents: "none",
  });
  if (bits.title) gsap.set(bits.title, { "--reveal": "0%" });
}

function revealHeroInstant(bits) {
  gsap.set([bits.topbar, bits.thumb, bits.title, ...bits.reveals].filter(Boolean), {
    opacity: 1,
    y: 0,
    pointerEvents: "auto",
  });
  if (bits.title) gsap.set(bits.title, { "--reveal": "0%", clipPath: "none" });
  document.documentElement.classList.remove("preloader-locked");
}
