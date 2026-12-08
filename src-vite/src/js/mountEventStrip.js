/**
 * Event Strip — programação rápida (1 toque) estilo club calendar.
 */
import { reconcileUpcomingEvents } from "./resolveHeroConfig.js";
import { track } from "./telemetry.js";
import { readPromoterRef } from "./promoter.js";

export function mountEventStrip(root, config, { onOpenTickets } = {}) {
  const events = reconcileUpcomingEvents(config);
  if (!root || !events.length) return;

  root.classList.add("event-strip");
  root.innerHTML = `
    <div class="event-strip__inner">
      <p class="event-strip__label micro-coord">Programação</p>
      <div class="event-strip__rail" role="list" data-strip-rail></div>
    </div>
  `;

  const rail = root.querySelector("[data-strip-rail]");
  const activeId = config.activeEvent?.id || config.salesEvent?.id || "";

  for (const event of events) {
    const open = event.status === "open";
    const closed = event.status === "closed";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `event-strip__chip${open || event.id === activeId ? " is-active" : ""}${closed ? " is-closed" : ""}`;
    btn.setAttribute("role", "listitem");
    btn.dataset.eventId = event.id;
    btn.dataset.status = event.status || "locked";
    btn.innerHTML = `
      <span class="event-strip__dot" aria-hidden="true"></span>
      <span class="event-strip__date">${escapeHtml(shortDate(event))}</span>
      <span class="event-strip__name">${escapeHtml(shortTitle(event))}${open ? " (Ativo)" : ""}</span>
    `;
    btn.addEventListener("click", () => handleChip(event, { onOpenTickets, config }));
    rail.appendChild(btn);
  }

  syncSticky(root);
}

function handleChip(event, { onOpenTickets, config }) {
  track("select_event_strip", {
    event_name: event.title || "",
    pass_tier: event.id || "",
    value: null,
    promoter_ref: readPromoterRef(),
  });

  if (event.status === "open") {
    document.querySelector("#ingressos")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      onOpenTickets?.(
        event.defaultOpenTierId || config.defaultOpenTierId || "passe-individual",
      );
    }, 420);
    return;
  }

  const card = document.querySelector(`#agenda [data-event-id="${event.id}"]`);
  document.querySelector("#agenda")?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.setTimeout(() => {
    card?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    const vip = card?.querySelector("[data-vip]");
    if (vip && event.status === "locked") vip.click();
  }, 380);
}

function shortDate(event) {
  if (event.dateISO) {
    const iso = String(event.dateISO).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (iso) {
      const month = iso[2];
      const day = Number(iso[3]);
      if (month === "12") return `${day} DEZ`;
      if (month === "01") return `${day} JAN`;
    }
  }
  const label = String(event.dateLabel || "");
  const match = label.match(/(\d{1,2})\s*(DEZ|JAN)/i);
  if (match) return `${Number(match[1])} ${match[2].toUpperCase()}`;
  return "EM BREVE";
}

function shortTitle(event) {
  const title = String(event.title || "").trim();
  if (/gin/i.test(title)) return "Gin Night";
  if (/after/i.test(title)) return "After da Ceia";
  if (/noir|máscar|mascar/i.test(title)) return "Baile de Máscaras";
  if (/pagode/i.test(title)) return "Pagode no Palco";
  if (/karaok/i.test(title)) return "Noite do Karaokê";
  return title;
}

function syncSticky(root) {
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const past = window.scrollY > window.innerHeight * 0.55;
      root.classList.toggle("is-sticky-active", past);
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
