import { currentShareUrl, readPromoterRef } from "./promoter.js";
import { track } from "./telemetry.js";

const TEMPLATE = `
  <div class="stage-base" aria-hidden="true"></div>
  <div class="bg-media" aria-hidden="true">
    <div class="bg-fallback" data-bg-fallback></div>
    <img class="bg-photo" data-bg-photo alt="" decoding="async" fetchpriority="high" />
    <video class="bg-video" data-video muted loop playsinline preload="none"></video>
  </div>
  <div class="scrim" aria-hidden="true"></div>
  <div class="floor-glow" aria-hidden="true"></div>

  <div class="atmosphere" aria-hidden="true">
    <div class="aurora aurora--l"></div>
    <div class="aurora aurora--r"></div>
  </div>
  <canvas class="haze" data-haze aria-hidden="true"></canvas>
  <div class="vignette" aria-hidden="true"></div>
  <div class="grain" aria-hidden="true"></div>

  <header class="topbar" data-chrome data-topbar>
    <div class="brand-lockup" aria-label="Arena Bier 1973 Bar e Bistrô">
      <p class="brand-lockup__primary" data-bind="brandPrimary"></p>
      <p class="brand-lockup__secondary" data-bind="brandSecondary"></p>
    </div>
    <div class="top-actions">
      <div class="arch-tag" data-bind="badge"></div>
      <button
        class="briefing-trigger"
        type="button"
        data-open-briefing
        aria-label="Abrir briefing técnico e pautas da reunião"
        title="Briefing / Pautas"
      >
        BRIEFING
      </button>
      <button class="replay" type="button" data-replay aria-label="Repetir animação de entrada" title="Repetir entrada">
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path d="M19.5 12a7.5 7.5 0 1 1-2.05-5.15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
          <path d="M19.7 4.8V9h-4.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
      </button>
    </div>
  </header>

  <div class="center hero-copy-backdrop">
    <p class="hero-next-seal" data-reveal data-next-seal>
      <span class="hero-next-seal__dot" aria-hidden="true"></span>
      <span data-bind="nextSeal"></span>
    </p>
    <p class="kicker hero-text-relief" data-reveal data-bind="micro"></p>
    <h1 class="title hero-text-relief" data-title></h1>
    <p class="edition hero-text-relief" data-reveal data-bind="subtitle"></p>
    <p class="dek hero-text-relief" data-reveal data-bind="dek"></p>
  </div>

  <div class="thumb" data-chrome data-thumb>
    <div class="glass glass-military-gold gold-22k-border floating-relief-glass">
      <p class="where" data-where></p>
      <p class="lot" data-bind="lot"></p>
      <div class="track" aria-hidden="true"><div class="fill" data-lot-fill></div></div>
      <p class="offer" data-bind="offer"></p>
      <ul class="hero-benefits" data-benefits></ul>
      <div data-cta-slot></div>
      <div data-share-slot></div>
      <p class="fine" data-bind="fine"></p>
    </div>
  </div>
`;

export function mountHero(root, config, { onOpenTickets } = {}) {
  root.innerHTML = TEMPLATE;
  const brand = config.venueLegal || "Arena Bier 1973 Bar e Bistrô";
  root.setAttribute("aria-label", `${config.eventName} — ${brand}`);
  document.title = `${config.eventName} — ${brand}`;

  const text = {
    brandPrimary: config.brandPrimary || "ARENA BIER 1973",
    brandSecondary: config.brandSecondary || "BAR & BISTRÔ",
    badge: config.lotBadge,
    micro: config.microTag,
    subtitle: config.eventSubtitle,
    fine: config.finePrint,
    nextSeal: buildNextSeal(config),
  };

  for (const [key, value] of Object.entries(text)) {
    const node = root.querySelector(`[data-bind="${key}"]`);
    if (node) node.textContent = value ?? "";
  }

  const nextSeal = root.querySelector("[data-next-seal]");
  if (nextSeal) nextSeal.hidden = !text.nextSeal;

  mountAddress(root.querySelector("[data-where]"), config);

  const lines = titleLines(config.eventName);
  const title = root.querySelector("[data-title]");
  if (title) {
    const longest = lines.reduce((max, line) => Math.max(max, line.length), 1);
    title.style.setProperty("--title-vw", `${Math.max(7.4, Math.min(13.2, 124 / longest))}vw`);

    for (const line of lines) {
      const span = document.createElement("span");
      span.className = "title-line";
      span.textContent = line;
      title.appendChild(span);
    }

    const sheen = document.createElement("span");
    sheen.className = "title-sheen";
    sheen.setAttribute("data-sheen", "");
    sheen.setAttribute("aria-hidden", "true");
    for (const line of lines) {
      const span = document.createElement("span");
      span.className = "title-line";
      span.textContent = line;
      sheen.appendChild(span);
    }
    title.appendChild(sheen);
  }

  const dek = root.querySelector("[data-bind='dek']");
  if (dek) writeDek(dek, config.subheadline);

  const locked = config.activeEvent?.status === "locked";
  const showLot =
    !locked &&
    Boolean(config.lotLabel) &&
    config.lotSoldPercent != null &&
    Number.isFinite(Number(config.lotSoldPercent));
  const sold = showLot ? clampPercent(config.lotSoldPercent) : 0;
  const lot = root.querySelector("[data-bind='lot']");
  const lotFill = root.querySelector("[data-lot-fill]");
  const track = lotFill?.closest(".track");
  if (lot) {
    lot.textContent = showLot ? `${config.lotLabel} — ${sold}% esgotado` : "";
    lot.hidden = !showLot;
  }
  if (lotFill) lotFill.style.width = showLot ? `${sold}%` : "0%";
  if (track) track.hidden = !showLot;

  const offer = root.querySelector("[data-bind='offer']");
  if (offer) {
    offer.replaceChildren();
    if (config.priceCompareAt) {
      const was = document.createElement("s");
      was.textContent = config.priceCompareAt;
      offer.append(was, document.createTextNode(" "));
    }
    if (config.priceLabel) {
      const price = document.createElement("strong");
      price.textContent = config.priceLabel;
      offer.append(price);
      if (config.offerLabel) {
        offer.append(document.createTextNode(" — "));
        offer.append(document.createTextNode(config.offerLabel));
      }
    } else if (config.offerLabel) {
      offer.append(document.createTextNode(config.offerLabel));
    }
    offer.hidden = !offer.textContent.trim();
  }

  const benefitsNode = root.querySelector("[data-benefits]");
  const benefits = Array.isArray(config.includedBenefits) ? config.includedBenefits : [];
  if (benefitsNode) {
    benefitsNode.replaceChildren();
    for (const benefit of benefits) {
      const li = document.createElement("li");
      li.textContent = benefit;
      benefitsNode.appendChild(li);
    }
    benefitsNode.hidden = benefits.length === 0;
  }

  if (config.heroTheme) {
    root.dataset.heroTheme = config.heroTheme;
  }

  mountCta(root.querySelector("[data-cta-slot]"), config, onOpenTickets);
  mountWhatsappShare(root.querySelector("[data-share-slot]"), config);
  mountHeroImage(root.querySelector("[data-bg-photo]"), config.heroImage);
  mountVideo(root.querySelector("[data-video]"), config.videoSrc);
}

function mountAddress(node, config) {
  if (!node) return;
  const label = config.addressLine || "Rua Uruguai, Centro — Chapecó/SC";
  const mapUrl = toSafeUrl(config.mapUrl || config.venueBlock?.mapUrl || "");
  if (!mapUrl) {
    node.textContent = label;
    return;
  }
  const link = document.createElement("a");
  link.className = "where__link";
  link.href = mapUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = `${label} ↗`;
  node.replaceChildren(link);
}

function mountWhatsappShare(slot, config) {
  if (!slot) return;
  const share = config.whatsappShare ?? {};
  const label = share.label || "CHAMAR A GALERA NO WHATSAPP";
  const message =
    share.message ||
    "Bora no Esquenta de Gin do Arena Bier 1973 dia 19/12? Tem 1º Gin grátis + Tábua de Boas-Vindas + 2º Gin com 80% OFF. Olha aqui: ";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "hero-whatsapp glass-military-gold gold-22k-border floating-relief-glass";
  btn.innerHTML = `
    <svg class="hero-whatsapp__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12.04 2c-5.5 0-9.96 4.45-9.96 9.93 0 1.75.46 3.45 1.34 4.95L2 22l5.27-1.38a9.94 9.94 0 0 0 4.77 1.21h.01c5.49 0 9.95-4.46 9.95-9.94C22 6.45 17.53 2 12.04 2zm5.79 14.22c-.24.68-1.4 1.25-1.93 1.33-.49.07-1.12.1-1.81-.11-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.2-4.93-4.39-.14-.19-1.16-1.54-1.16-2.94 0-1.4.73-2.09.99-2.38.26-.29.57-.36.76-.36h.55c.17 0 .41-.07.64.49.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.28.48-.14.17-.3.38-.43.51-.14.14-.29.29-.12.56.16.27.73 1.2 1.56 1.94 1.08.96 1.98 1.26 2.26 1.4.28.14.44.12.6-.07.17-.19.7-.81.89-1.09.19-.28.38-.23.64-.14.26.1 1.66.78 1.94.93.28.14.47.21.54.33.07.12.07.69-.17 1.37z"/>
    </svg>
    <span>${label}</span>
  `;
  btn.addEventListener("click", () => {
    const url = currentShareUrl(config.tickets?.promoterParam || "ref");
    const text = encodeURIComponent(`${message}${url}`);
    const phone = String(config.whatsappNumber || "").replace(/\D/g, "");
    const href = phone
      ? `https://wa.me/${phone}?text=${text}`
      : `https://api.whatsapp.com/send?text=${text}`;
    window.open(href, "_blank", "noopener,noreferrer");
    track("share_whatsapp_group", {
      event_name: config.eventName || "",
      pass_tier: config.defaultOpenTierId || "",
      value: null,
      promoter_ref: readPromoterRef(),
      channel: "hero_share",
    });
  });
  slot.replaceChildren(btn);
}

function buildNextSeal(config) {
  const locked = config.activeEvent?.status === "locked";
  const prefix = locked ? "EM BREVE" : "PRÓXIMA NOITE";
  const when = String(config.eventSubtitle || config.activeEvent?.dateLabel || "").trim();
  if (!when) return `${prefix}`;
  return `${prefix} • ${when}`;
}

function titleLines(name) {
  const raw = String(name ?? "").trim();
  const explicit = raw.split(/\n/).map((line) => line.trim()).filter(Boolean);
  if (explicit.length > 1) return explicit;
  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length === 2 || words.length === 3) return words;
  return [raw || "ARENA BIER 1973"];
}

function writeDek(node, copy) {
  if (!node) return;
  const text = String(copy ?? "").trim();
  const parts = text.split(/\.\s+/).filter(Boolean);
  node.replaceChildren();

  if (parts.length <= 1) {
    node.textContent = text;
    return;
  }

  parts.forEach((part, index) => {
    const chunk = part.endsWith(".") ? part : `${part}.`;
    node.append(document.createTextNode(chunk));
    if (index < parts.length - 1) node.append(document.createElement("br"));
  });
}

function mountCta(slot, config, onOpenTickets) {
  if (!slot) return;
  const href = toSafeUrl(config.ticketUrl);
  const locked = config.activeEvent?.status === "locked";
  const cta = document.createElement(href ? "a" : "button");
  cta.className = "cta btn-luxury-gold";
  cta.setAttribute("data-cta", "");
  if (href) {
    cta.href = href;
  } else {
    cta.type = "button";
    cta.addEventListener("click", () => {
      if (locked) {
        const eventId = config.activeEvent?.id;
        document.querySelector("#agenda")?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => {
          document
            .querySelector(`#agenda [data-vip="${eventId}"]`)
            ?.click?.();
        }, 420);
        return;
      }
      const tierId =
        config.defaultOpenTierId ||
        config.ticketTiers?.find((t) => !t.featured)?.id ||
        config.ticketTiers?.[0]?.id;
      onOpenTickets?.(tierId);
    });
  }

  const label = document.createElement("span");
  label.textContent = config.ctaLabel;
  cta.append(label);
  slot.replaceChildren(cta);
}

function mountHeroImage(img, src) {
  const media = img?.closest(".bg-media");
  if (!img || !src) {
    img && (img.hidden = true);
    media?.classList.remove("has-photo");
    media?.classList.add("has-fallback");
    return;
  }

  const resolved = resolveAsset(src);
  img.alt = "";
  img.addEventListener(
    "load",
    () => {
      img.classList.add("is-ready");
      media?.classList.add("has-photo");
      media?.classList.remove("has-fallback");
    },
    { once: true },
  );
  img.addEventListener(
    "error",
    () => {
      img.hidden = true;
      media?.classList.remove("has-photo");
      media?.classList.add("has-fallback");
    },
    { once: true },
  );
  img.src = resolved;
}

function mountVideo(video, src) {
  if (!video) return;
  const media = video.closest(".bg-media");
  const safe = toSafeUrl(src);

  if (!safe || document.documentElement.classList.contains("is-reduced")) {
    video.hidden = true;
    media?.classList.remove("has-video");
    return;
  }

  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.src = safe;
  video.addEventListener(
    "loadeddata",
    () => {
      video.classList.add("is-ready");
      media?.classList.add("has-video");
    },
    { once: true },
  );
  video.addEventListener(
    "error",
    () => {
      video.hidden = true;
      video.removeAttribute("src");
      media?.classList.remove("has-video");
    },
    { once: true },
  );
  video.play().catch(() => {
    video.hidden = true;
    media?.classList.remove("has-video");
  });
}

function clampPercent(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(100, Math.max(0, Math.round(number)));
}

function toSafeUrl(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed, window.location.origin);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
  } catch {
    return "";
  }
  return "";
}

function resolveAsset(path) {
  const clean = String(path).replace(/^\.\//, "").replace(/^\//, "");
  return new URL(`${import.meta.env.BASE_URL}${clean}`, window.location.href).href;
}
