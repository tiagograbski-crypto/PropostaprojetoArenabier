/**
 * Entry Gate do carro-chefe (Réveillon / Baile de Máscaras).
 * Tela travada até o clique em INICIAR — Hero da próxima festa é resolvido à parte.
 */
export function mountPreloader(root, config) {
  const photoCfg = config.preloader || {};
  const gate = config.preloaderGate || {};
  const eyebrow = gate.eyebrow || "31 DEZ • RÉVEILLON CHAPECÓ";
  const primary =
    gate.brandTitle || photoCfg.title || config.brandPrimary || "ARENA BIER 1973";
  const secondary =
    gate.brandSubtitle || photoCfg.subtitle || config.brandSecondary || "BAR & BISTRÔ";
  const eventTitle = gate.eventTitle || "Baile de Máscaras";
  const eventCopy =
    gate.eventCopy ||
    "A virada de ano mais exclusiva da Rua Uruguai. Look claro, máscara de gala e brinde à meia-noite.";
  const ctaLabel = resolveGateCtaLabel(gate.ctaLabel);
  const microNote = gate.microNote || "Vagas limitadas • Evento +18";
  const nextNightHint =
    gate.nextNightHint ||
    config._nextNightHint ||
    "OU VER PRÓXIMA NOITE: 19 DEZ";
  const photo = normalizeAsset(photoCfg.image || "brand/preloader-reveillon.jpg");
  const photoUrl = resolveAsset(photo);

  root.classList.add("preloader--gate");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-labelledby", "preloader-event-title");
  root.dataset.lockUntilClick = gate.lockUntilClick === false ? "false" : "true";

  root.innerHTML = `
    <div class="preloader__wall" aria-hidden="true">
      <div class="preloader__photo" data-preloader-photo style="--preloader-photo: url('${photoUrl}')"></div>
      <div class="preloader__frost"></div>
      <div class="preloader__vignette" data-preloader-vignette></div>
      <div class="preloader-scrim-bottom" data-preloader-scrim aria-hidden="true"></div>
    </div>
    <div class="preloader__beams" aria-hidden="true">
      <div class="preloader-beam" data-flash="1">
        <span class="preloader-beam__halo"></span>
        <span class="preloader-beam__core"></span>
      </div>
      <div class="preloader-beam" data-flash="2">
        <span class="preloader-beam__halo"></span>
        <span class="preloader-beam__core"></span>
      </div>
      <div class="preloader-beam" data-flash="3">
        <span class="preloader-beam__halo"></span>
        <span class="preloader-beam__core"></span>
      </div>
    </div>
    <div class="preloader-lockup preloader-lockup--gate" data-preloader-title>
      <p class="preloader-lockup__kicker" data-preloader-eyebrow>${escapeHtml(eyebrow)}</p>
      <p class="preloader-lockup__primary">${escapeHtml(primary)}</p>
      <span class="preloader-lockup__rule" aria-hidden="true"></span>
      <p class="preloader-lockup__secondary">${escapeHtml(secondary)}</p>
      <h2 class="preloader-lockup__event-title font-editorial" id="preloader-event-title" data-preloader-event>
        ${escapeHtml(eventTitle)}
      </h2>
      <p class="preloader-lockup__copy" data-preloader-copy>${escapeHtml(eventCopy)}</p>
      <button
        class="preloader-lockup__cta btn-luxury-gold"
        type="button"
        data-preloader-start
        aria-label="${escapeHtml(ctaLabel)}"
      >
        <span data-preloader-cta-label>${escapeHtml(ctaLabel)}</span>
      </button>
      <button class="preloader-lockup__next" type="button" data-preloader-next>
        ${escapeHtml(nextNightHint)}
      </button>
      <p class="preloader-lockup__note micro-coord" data-preloader-note>${escapeHtml(microNote)}</p>
      <span class="preloader-lockup__sheen" aria-hidden="true"></span>
    </div>
  `;
}

/** SSOT do botão do Entry Gate — limpa rascunhos tipo "! iniciar4". */
function resolveGateCtaLabel(raw) {
  const fallback = "INICIAR";
  const cleaned = String(raw ?? "")
    .replace(/^!+\s*/u, "")
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/\d+$/u, "")
    .trim();
  if (!cleaned || /^iniciar$/iu.test(cleaned)) return fallback;
  return cleaned.toLocaleUpperCase("pt-BR");
}

function normalizeAsset(path) {
  return String(path || "")
    .replace(/^\.\//, "")
    .replace(/^\//, "");
}

function resolveAsset(path) {
  const clean = normalizeAsset(path);
  return new URL(`${import.meta.env.BASE_URL}${clean}`, window.location.href).href;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
