/**
 * Carrossel de programação + modal VIP (front simulado).
 * Desktop: drag-to-scroll, setas Ouro 22K e barra de progresso.
 */

import { reconcileUpcomingEvents } from "./resolveHeroConfig.js";
import { track } from "./telemetry.js";
import { readPromoterRef } from "./promoter.js";

const LOCK_ICON = `
  <svg class="schedule-card__lock" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"></rect>
    <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
  </svg>
`;

export function mountScheduleCarousel(root, config, { onOpenTickets } = {}) {
  const schedule = {
    ...(config.schedule ?? {}),
    whatsappNumber: config.whatsappNumber || "",
  };
  const events = reconcileUpcomingEvents(config);

  root.innerHTML = `
    <div class="schedule__inner site-shell">
      <header class="schedule__head">
        <div class="schedule__head-copy">
          <p class="schedule__micro">${escapeHtml(schedule.microTag ?? "TEMPORADA")}</p>
          <h2 class="schedule__title">${escapeHtml(schedule.title ?? "PRÓXIMOS CAPÍTULOS")}</h2>
        </div>
        <div class="schedule__arrows" aria-label="Controles do carrossel">
          <button class="schedule-arrow glass-military-gold gold-22k-border" type="button" data-nav="prev" aria-label="Capítulo anterior">
            <span aria-hidden="true">‹</span>
          </button>
          <button class="schedule-arrow glass-military-gold gold-22k-border" type="button" data-nav="next" aria-label="Próximo capítulo">
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </header>
      <div class="schedule__rail">
        <div class="schedule__track" data-track role="list"></div>
      </div>
      <div class="schedule__progress" aria-hidden="true">
        <span class="schedule__progress-fill" data-progress></span>
      </div>
    </div>
  `;

  const rail = root.querySelector("[data-track]");
  const fragment = document.createDocumentFragment();

  for (const event of events) {
    fragment.appendChild(buildCard(event));
  }

  rail.appendChild(fragment);
  wireCarousel(root, rail);
  wireActions(root, schedule, events, onOpenTickets);
  hydratePhotos(root);
}

function buildCard(event) {
  const open = event.status === "open";
  const closed = event.status === "closed";
  const article = document.createElement("article");
  article.className = `schedule-card schedule-card--${open ? "open" : "locked"}`;
  article.dataset.eventId = event.id;
  article.setAttribute("role", "listitem");

  const theme = sanitizeTheme(event.theme);
  const visual = document.createElement("div");
  visual.className = `schedule-card__visual schedule-card__visual--${theme}`;
  visual.dataset.photo = event.image || "";
  visual.setAttribute("aria-hidden", "true");

  const veil = document.createElement("div");
  veil.className = "schedule-card__veil";
  veil.setAttribute("aria-hidden", "true");

  const fog = document.createElement("div");
  fog.className = "schedule-card__fog";
  fog.setAttribute("aria-hidden", "true");

  const badge = document.createElement("div");
  badge.className = "schedule-card__badge arch-tag";
  if (open) {
    badge.textContent = event.badge || "VENDAS ABERTAS";
  } else {
    badge.innerHTML = `${LOCK_ICON}<span></span>`;
    badge.querySelector("span").textContent =
      event.badge || (closed ? "ENCERRADO" : "EM BREVE");
  }

  const body = document.createElement("div");
  body.className = "schedule-card__body";

  const date = document.createElement("p");
  date.className = "schedule-card__date";
  date.textContent = event.dateLabel || "";

  const name = document.createElement("h3");
  name.className = "schedule-card__name";
  name.textContent = event.title || "";

  const copy = document.createElement("p");
  copy.className = "schedule-card__copy";
  copy.textContent = event.subtitle || "";

  body.append(date, name, copy);

  /* Hierarquia de 3 níveis: mídia + data/preço + título/copy — sem lista de benefícios no card. */
  if (open) {
    const offer = document.createElement("div");
    offer.className = "schedule-card__offer";
    const sold = Math.max(0, Math.min(100, Number(event.soldPercent) || 0));
    offer.innerHTML = `
      <p class="schedule-card__price">
        ${event.compareAt ? `<s>${escapeHtml(event.compareAt)}</s>` : ""}
        <strong>${escapeHtml(event.price || "")}</strong>
        ${sold ? `<span class="schedule-card__scarcity">${sold}% esgotado</span>` : ""}
      </p>
      <div class="schedule-card__meter" aria-hidden="true">
        <span class="schedule-card__fill" style="width:${sold}%"></span>
      </div>
    `;
    body.append(offer);
  }

  const cta = document.createElement(open && toSafeUrl(event.ticketUrl) ? "a" : "button");
  cta.className = open
    ? "schedule-card__cta schedule-card__cta--solid btn-luxury-gold"
    : "schedule-card__cta schedule-card__cta--outline";
  if (open) {
    cta.innerHTML = `<span>${escapeHtml(event.ctaLabel || "GARANTIR LOTE PROMO")}</span>`;
  } else {
    cta.textContent = event.ctaLabel || (closed ? "VER PRÓXIMAS" : "ENTRAR NA LISTA VIP");
  }

  if (open) {
    const href = toSafeUrl(event.ticketUrl);
    if (href) {
      cta.href = href;
    } else {
      cta.type = "button";
      cta.dataset.ticket = event.id;
      cta.dataset.tier =
        event.defaultOpenTierId || "passe-individual";
    }
  } else if (closed) {
    cta.type = "button";
    cta.dataset.closed = event.id;
  } else {
    cta.type = "button";
    cta.dataset.vip = event.id;
  }

  body.append(cta);
  article.append(visual, veil, fog, badge, body);
  return article;
}

function wireCarousel(root, track) {
  const prev = root.querySelector('[data-nav="prev"]');
  const next = root.querySelector('[data-nav="next"]');
  const progress = root.querySelector("[data-progress]");

  const step = (dir) => {
    const card = track.querySelector(".schedule-card");
    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "14") || 14;
    const width = card ? card.getBoundingClientRect().width + gap : 325;
    track.scrollBy({ left: dir * width, behavior: "smooth" });
  };

  prev?.addEventListener("click", () => step(-1));
  next?.addEventListener("click", () => step(1));

  const sync = () => {
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const ratio = maxScroll === 0 ? 0 : Math.min(1, Math.max(0, track.scrollLeft / maxScroll));
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next) next.disabled = track.scrollLeft >= maxScroll - 2;
    if (progress) {
      const thumb = Math.max(18, Math.min(100, (track.clientWidth / Math.max(1, track.scrollWidth)) * 100));
      progress.style.width = `${thumb}%`;
      progress.style.marginLeft = `${ratio * (100 - thumb)}%`;
    }
  };

  track.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", sync, { passive: true });
  wireDragScroll(track);
  sync();
}

function wireDragScroll(track) {
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startLeft = 0;
  const abort = new AbortController();
  const opts = { signal: abort.signal };

  const onDown = (event) => {
    if (event.button !== 0) return;
    dragging = true;
    moved = false;
    startX = event.clientX;
    startLeft = track.scrollLeft;
    track.classList.add("is-dragging");
    track.style.scrollSnapType = "none";
  };

  const onMove = (event) => {
    if (!dragging) return;
    const dx = event.clientX - startX;
    if (Math.abs(dx) > 6) moved = true;
    track.scrollLeft = startLeft - dx;
  };

  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    track.classList.remove("is-dragging");
    track.style.scrollSnapType = "";
  };

  track.addEventListener("mousedown", onDown, opts);
  window.addEventListener("mousemove", onMove, opts);
  window.addEventListener("mouseup", onUp, opts);

  track.addEventListener(
    "click",
    (event) => {
      if (!moved) return;
      event.preventDefault();
      event.stopPropagation();
      moved = false;
    },
    { capture: true, signal: abort.signal },
  );

  return () => abort.abort();
}

function wireActions(root, schedule, events, onOpenTickets) {
  ensureVipModal(schedule);

  root.addEventListener("click", (event) => {
    const vipBtn = event.target.closest("[data-vip]");
    if (vipBtn) {
      const item = events.find((entry) => entry.id === vipBtn.dataset.vip);
      openVipModal(item, schedule);
      return;
    }

    const closedBtn = event.target.closest("[data-closed]");
    if (closedBtn) {
      const nextLocked = events.find((entry) => entry.status === "locked");
      if (nextLocked) {
        openVipModal(nextLocked, schedule);
      }
      return;
    }

    const ticketBtn = event.target.closest("[data-ticket]");
    if (ticketBtn) {
      const tierId = ticketBtn.dataset.tier || "passe-individual";
      if (onOpenTickets) {
        onOpenTickets(tierId);
        return;
      }
      const heroCta = document.querySelector("#inicio [data-cta]");
      heroCta?.scrollIntoView({ behavior: "smooth", block: "center" });
      heroCta?.focus?.({ preventScroll: true });
    }
  });
}

function ensureVipModal(schedule) {
  if (document.getElementById("vip-modal")) return;

  const modal = document.createElement("div");
  modal.id = "vip-modal";
  modal.className = "vip-modal";
  modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="vip-modal__panel glass-military-gold gold-22k-border" role="dialog" aria-modal="true" aria-labelledby="vip-modal-title">
      <div class="vip-modal__top">
        <div>
          <p class="vip-modal__kicker">Arena Bier 1973</p>
          <h3 class="vip-modal__title" id="vip-modal-title">${escapeHtml(schedule.vipModalTitle || "Lista VIP")}</h3>
        </div>
        <button class="vip-modal__close" type="button" data-vip-close aria-label="Fechar">
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg>
        </button>
      </div>
      <p class="vip-modal__copy">${escapeHtml(schedule.vipModalCopy || "")}</p>
      <p class="vip-modal__event" data-vip-event></p>
      <form class="vip-modal__form" data-vip-form novalidate>
        <div class="vip-modal__field">
          <label for="vip-name">Nome</label>
          <input id="vip-name" name="name" type="text" autocomplete="name" required maxlength="80" placeholder="Seu nome" />
        </div>
        <div class="vip-modal__field">
          <label for="vip-whatsapp">WhatsApp</label>
          <input id="vip-whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" placeholder="(49) 99999-9999" />
        </div>
        <button class="vip-modal__submit btn-luxury-gold" type="submit"><span>ENTRAR NA LISTA</span></button>
      </form>
      <p class="vip-modal__success" data-vip-success>${escapeHtml(schedule.vipSuccess || "Você entrou na lista.")}</p>
    </div>
  `;

  document.body.appendChild(modal);

  const form = modal.querySelector("[data-vip-form]");
  const close = () => closeVipModal();

  modal.addEventListener("click", (event) => {
    if (event.target === modal || event.target.closest("[data-vip-close]")) close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) close();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const whatsapp = String(data.get("whatsapp") || "").trim();
    const digits = whatsapp.replace(/\D/g, "");
    if (!name || digits.length < 10) {
      const tel = form.querySelector("#vip-whatsapp");
      tel?.setCustomValidity("Informe um WhatsApp válido com DDD.");
      tel?.reportValidity();
      return;
    }
    form.querySelector("#vip-whatsapp")?.setCustomValidity("");

    const eventLabel = modal.querySelector("[data-vip-event]")?.textContent || "";
    const housePhone = String(schedule.whatsappNumber || "").replace(/\D/g, "");
    const message = [
      `Olá Arena Bier 1973! Quero entrar na lista VIP.`,
      `Nome: ${name}`,
      `WhatsApp: ${digits}`,
      `Evento: ${eventLabel}`,
      `Ref: ${readPromoterRef() || "Lista Oficial"}`,
    ].join("\n");

    track("join_future_vip_list", {
      event_name: eventLabel,
      pass_tier: modal.dataset.eventId || "",
      value: null,
      promoter_ref: readPromoterRef(),
    });

    if (housePhone) {
      window.open(
        `https://wa.me/${housePhone}?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener,noreferrer",
      );
      modal.classList.add("is-success");
      const success = modal.querySelector("[data-vip-success]");
      if (success) {
        success.textContent =
          schedule.vipSuccess || "Abrimos o WhatsApp da casa com seus dados.";
      }
      window.setTimeout(close, 1600);
      return;
    }

    /* Sem número da casa: handoff pelo WhatsApp do convidado (share sheet). */
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
    modal.classList.add("is-success");
    const success = modal.querySelector("[data-vip-success]");
    if (success) {
      success.textContent =
        "Abrimos o WhatsApp com sua mensagem — envie para a casa para confirmar a lista.";
    }
    window.setTimeout(close, 2200);
  });
}

function openVipModal(event, schedule) {
  const modal = document.getElementById("vip-modal");
  if (!modal) return;

  modal.dataset.eventId = event?.id || "";
  modal.querySelector("[data-vip-event]").textContent = event
    ? `${event.dateLabel || ""} · ${event.title || ""}`
    : "";
  modal.querySelector("[data-vip-success]").textContent =
    schedule.vipSuccess || "Você entrou na lista.";
  modal.classList.remove("is-success");
  modal.querySelector("[data-vip-form]")?.reset();
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  window.setTimeout(() => modal.querySelector("#vip-name")?.focus(), 40);
}

function closeVipModal() {
  const modal = document.getElementById("vip-modal");
  if (!modal) return;
  modal.classList.remove("is-open", "is-success");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function hydratePhotos(root) {
  const visuals = root.querySelectorAll("[data-photo]");
  for (const visual of visuals) {
    const src = visual.dataset.photo;
    if (!src) continue;

    const resolved = resolveAsset(src);
    const img = new Image();
    img.onload = () => {
      /* Evita SPA fallback HTML (200) ser tratado como foto válida. */
      if (!img.naturalWidth) return;
      visual.style.setProperty("--event-photo", `url("${resolved}")`);
      visual.classList.add("has-photo");
    };
    img.onerror = () => {
      /* Mantém o gradiente atmosférico — sem asset quebrado. */
    };
    img.src = resolved;
  }
}

function resolveAsset(path) {
  const clean = String(path).replace(/^\.\//, "").replace(/^\//, "");
  return new URL(`${import.meta.env.BASE_URL}${clean}`, window.location.href).href;
}

function sanitizeTheme(theme) {
  const allowed = new Set(["gin", "ember", "noir", "blackout"]);
  return allowed.has(theme) ? theme : "gin";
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

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
