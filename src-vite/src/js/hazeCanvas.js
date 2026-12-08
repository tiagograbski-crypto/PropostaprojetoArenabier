/**
 * Fumaça volumétrica 2D — soft puffs com screen blend.
 * Emissores calibrados para a foto do Hero (planos laterais + halo central).
 * Pausa com aba oculta / preloader; reduced-motion = frame estático.
 */

/** Emissores em % do palco (x0–x1, y0–y1). */
const EMITTERS = [
  {
    id: "left",
    x0: 0,
    x1: 0.34,
    y0: 0.08,
    y1: 0.4,
    /** Deriva px: +direita / −cima (ascensão térmica). */
    driftX: [15, 35],
    driftY: [-22, -10],
    cycle: [16, 20],
    opacityScale: 1,
    countShare: 0.4,
    wave: "thermal",
  },
  {
    id: "right",
    x0: 0.66,
    x1: 1,
    y0: 0.06,
    y1: 0.38,
    driftX: [-35, -15],
    driftY: [-14, -6],
    cycle: [19, 24],
    opacityScale: 1,
    countShare: 0.4,
    wave: "sine",
  },
  {
    id: "center",
    x0: 0.42,
    x1: 0.64,
    y0: 0.12,
    y1: 0.28,
    driftX: [-10, 10],
    driftY: [-12, -5],
    cycle: [18, 22],
    opacityScale: 0.5,
    countShare: 0.2,
    wave: "halo",
  },
];

const SPRITE_COUNT = 4;
const ROT_RAD_PER_SEC = 0.0008 * 60; /* ~0.0008 rad/frame @60fps */

export function createHazeCanvas(
  canvas,
  { reducedMotion = false, preloader = null } = {},
) {
  if (!canvas) {
    return {
      start() {},
      stop() {},
      reveal() {},
      conceal() {},
      destroy() {},
    };
  }

  const ctx = canvas.getContext("2d", { alpha: true });
  const host = canvas.parentElement ?? canvas;
  const sprites = Array.from({ length: SPRITE_COUNT }, (_, i) =>
    makeIrregularPuff(160, i * 1.618 + 0.37),
  );

  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;
  let running = false;
  let armed = false;
  let revealed = false;
  let inView = true;
  let last = 0;
  /** @type {Cloud[]} */
  let clouds = [];

  /**
   * @typedef {{
   *   emitterId: string,
   *   homeX: number, homeY: number,
   *   driftX: number, driftY: number,
   *   cycleSec: number, phase: number,
   *   radius: number, sprite: number,
   *   rot: number, rotDir: number,
   *   baseAlpha: number, opacityScale: number,
   *   scalePhase: number, lifePhase: number,
   *   wave: string,
   * }} Cloud
   */

  function resize() {
    const rect = host.getBoundingClientRect();
    const nextW = Math.max(1, rect.width);
    const nextH = Math.max(1, rect.height);
    const nextDpr = Math.min(
      window.devicePixelRatio || 1,
      nextW < 520 ? 1.15 : 1.4,
    );
    const jumped =
      Math.abs(nextW - width) > 14 || Math.abs(nextH - height) > 14;
    width = nextW;
    height = nextH;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (jumped || clouds.length === 0) seed();
  }

  function cloudBudget() {
    const saveData = navigator.connection?.saveData === true;
    const mobile = width < 768 || window.matchMedia("(max-width: 767px)").matches;
    if (saveData || reducedMotion) return 0;
    if (mobile) return 8;
    if (width < 520) return 12;
    return 16;
  }

  function seed() {
    const total = cloudBudget();
    const narrow = width < 520;
    clouds = [];
    if (total <= 0) return;

    for (const emitter of EMITTERS) {
      const n = Math.max(1, Math.round(total * emitter.countShare));
      for (let i = 0; i < n; i += 1) {
        const u = (i + 0.35 + Math.random() * 0.55) / n;
        const v = 0.15 + Math.random() * 0.7;
        const homeX = (emitter.x0 + (emitter.x1 - emitter.x0) * u) * width;
        const homeY = (emitter.y0 + (emitter.y1 - emitter.y0) * v) * height;
        const radius = narrow
          ? 110 + Math.random() * 130
          : 140 + Math.random() * 160;

        clouds.push({
          emitterId: emitter.id,
          homeX,
          homeY,
          driftX: lerp(emitter.driftX[0], emitter.driftX[1], Math.random()),
          driftY: lerp(emitter.driftY[0], emitter.driftY[1], Math.random()),
          cycleSec: lerp(emitter.cycle[0], emitter.cycle[1], Math.random()),
          phase: Math.random() * Math.PI * 2,
          radius,
          sprite: i % SPRITE_COUNT,
          rot: Math.random() * Math.PI * 2,
          rotDir: Math.random() > 0.5 ? 1 : -1,
          baseAlpha: 0.22 + Math.random() * 0.28,
          opacityScale: emitter.opacityScale,
          scalePhase: Math.random() * Math.PI * 2,
          lifePhase: Math.random() * Math.PI * 2,
          wave: emitter.wave,
        });
      }
    }
  }

  function sampleMotion(cloud, nowSec) {
    const t = nowSec / cloud.cycleSec + cloud.phase;
    const swing = Math.sin(t * Math.PI * 2);
    const swing2 = Math.sin(t * Math.PI * 2 + 1.1);

    let x = cloud.homeX;
    let y = cloud.homeY;

    if (cloud.wave === "thermal") {
      /* Esquerda: deriva → + leve ascensão */
      x += cloud.driftX * (0.5 + 0.5 * swing);
      y += cloud.driftY * (0.45 + 0.55 * swing2);
    } else if (cloud.wave === "sine") {
      /* Direita: deriva ← + ondulação vertical */
      x += cloud.driftX * (0.5 + 0.5 * swing);
      y += cloud.driftY * 0.35 + Math.sin(t * Math.PI * 2 + cloud.phase) * 12;
    } else {
      /* Halo central: balanço curto */
      x += cloud.driftX * swing * 0.55;
      y += cloud.driftY * (0.4 + 0.4 * swing2);
    }

    return { x, y };
  }

  function drawFrame(now, dtSec) {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "screen";

    const nowSec = now * 0.001;
    const live = !reducedMotion && revealed;

    for (let i = 0; i < clouds.length; i += 1) {
      const cloud = clouds[i];
      if (live) {
        cloud.rot += ROT_RAD_PER_SEC * cloud.rotDir * dtSec;
        cloud.lifePhase += dtSec * 0.35;
        cloud.scalePhase += dtSec * 0.28;
      }

      const { x, y } = sampleMotion(cloud, live ? nowSec : cloud.phase);
      const breathe = 0.95 + 0.085 * (1 + Math.sin(cloud.scalePhase));
      /* 0.95–1.12 */
      const scale = Math.min(1.12, Math.max(0.95, breathe));
      const lifeFade = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(cloud.lifePhase));
      const alpha = cloud.baseAlpha * cloud.opacityScale * lifeFade;

      const size = cloud.radius * 2 * scale;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(cloud.rot);
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        sprites[cloud.sprite],
        -size * 0.5,
        -size * 0.5,
        size,
        size,
      );
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    drawFrame(now, dt);
    raf = requestAnimationFrame(frame);
  }

  function canRun() {
    if (!armed || !revealed || reducedMotion) return false;
    if (!inView) return false;
    if (document.hidden) return false;
    if (preloaderVisible()) return false;
    if (cloudBudget() === 0) return false;
    return true;
  }

  function preloaderVisible() {
    if (!preloader) return false;
    if (preloader.getAttribute("aria-hidden") === "true") return false;
    const style = window.getComputedStyle(preloader);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function startLoop() {
    if (running || !canRun()) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function arm() {
    armed = true;
    if (width < 2) resize();
    canvas.classList.remove("is-live");
    if (reducedMotion) {
      /* Névoa estática sutil — sem loop. */
      revealed = true;
      drawFrame(performance.now(), 0);
      canvas.classList.add("is-live", "is-static");
      return;
    }
    /* Espera o preloader; se já sumiu, revela já. */
    if (!preloaderVisible()) reveal();
  }

  function reveal() {
    if (!armed) arm();
    revealed = true;
    canvas.classList.add("is-live");
    canvas.classList.toggle("is-static", reducedMotion);
    if (reducedMotion) {
      drawFrame(performance.now(), 0);
      stopLoop();
      return;
    }
    if (!document.hidden) startLoop();
  }

  function conceal() {
    revealed = false;
    canvas.classList.remove("is-live");
    stopLoop();
    ctx.clearRect(0, 0, width, height);
  }

  function onVisibility() {
    if (document.hidden) stopLoop();
    else if (canRun()) startLoop();
  }

  const observer = new ResizeObserver(() => {
    resize();
    if (reducedMotion && revealed) drawFrame(performance.now(), 0);
  });
  observer.observe(host);
  document.addEventListener("visibilitychange", onVisibility);

  const io =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(
          ([entry]) => {
            inView = Boolean(entry?.isIntersecting);
            if (!inView) stopLoop();
            else if (canRun()) startLoop();
          },
          { root: null, threshold: 0.08 },
        )
      : null;
  io?.observe(host);

  const mq = window.matchMedia("(max-width: 767px)");
  const onMq = () => {
    seed();
    if (!canRun()) stopLoop();
    else if (revealed) startLoop();
  };
  mq.addEventListener?.("change", onMq);

  resize();

  return {
    /** Prepara canvas; ainda não anima se o preloader estiver ativo. */
    start: arm,
    stop: stopLoop,
    /** Fade-in CSS 1.2s + inicia RAF (chamado no fim do preloader). */
    reveal,
    /** Para o loop e some a fumaça (replay do preloader). */
    conceal,
    destroy() {
      stopLoop();
      observer.disconnect();
      io?.disconnect();
      mq.removeEventListener?.("change", onMq);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Textura irregular: vários núcleos de gradiente radial multi-stop,
 * sem borda dura — núcleo champagne dissolvendo até transparente.
 */
function makeIrregularPuff(size, seed) {
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const g = sprite.getContext("2d");
  const cx = size * 0.5;
  const cy = size * 0.5;

  for (let i = 0; i < 6; i += 1) {
    const ang = seed + i * 1.13;
    const dist = size * (0.04 + (i % 3) * 0.05);
    const ox = cx + Math.cos(ang) * dist;
    const oy = cy + Math.sin(ang * 1.27) * dist * 0.85;
    const radius = size * (0.32 + ((i * 17) % 5) * 0.035);
    const gradient = g.createRadialGradient(ox, oy, 0, ox, oy, radius);
    gradient.addColorStop(0, "rgba(236, 223, 200, 0.14)");
    gradient.addColorStop(0.28, "rgba(236, 223, 200, 0.09)");
    gradient.addColorStop(0.55, "rgba(236, 223, 200, 0.045)");
    gradient.addColorStop(0.78, "rgba(236, 223, 200, 0.015)");
    gradient.addColorStop(1, "rgba(236, 223, 200, 0)");
    g.fillStyle = gradient;
    g.beginPath();
    g.arc(ox, oy, radius, 0, Math.PI * 2);
    g.fill();
  }

  return sprite;
}
