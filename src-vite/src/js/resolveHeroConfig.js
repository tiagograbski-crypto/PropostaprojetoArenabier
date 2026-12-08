/**
 * Hero = próxima festa pela data atual (calendário local).
 * Preloader = carro-chefe (Réveillon), independente do Hero.
 */

export function reconcileUpcomingEvents(config, now = new Date()) {
  const events = Array.isArray(config.upcomingEvents) ? config.upcomingEvents : [];
  const today = startOfLocalDay(now);

  return events.map((event) => {
    const at = parseEventDate(event);
    if (!at) return { ...event };
    /* Qualquer noite já passada sai do fluxo VIP / vendas abertas. */
    if (at < today && event.status !== "closed") {
      return {
        ...event,
        status: "closed",
        badge: event.closedBadge || "ENCERRADO",
        ctaLabel: event.closedCtaLabel || "VER PRÓXIMAS",
      };
    }
    return { ...event };
  });
}

export function resolveNextEvent(config, now = new Date()) {
  const events = reconcileUpcomingEvents(config, now);
  if (!events.length) return null;

  const sorted = events
    .map((event) => ({ event, at: parseEventDate(event) }))
    .filter((entry) => entry.at)
    .sort((a, b) => a.at - b.at);

  if (!sorted.length) return events[0];

  const today = startOfLocalDay(now);
  const upcoming = sorted.find((entry) => entry.at >= today);
  return (upcoming || sorted[sorted.length - 1]).event;
}

export function resolveSalesEvent(config, now = new Date()) {
  const events = reconcileUpcomingEvents(config, now);
  return events.find((event) => event.status === "open") || null;
}

export function resolveHeroConfig(config, now = new Date()) {
  const reconciled = reconcileUpcomingEvents(config, now);
  const next = resolveNextEvent({ ...config, upcomingEvents: reconciled }, now);
  if (!next) {
    return {
      ...config,
      upcomingEvents: reconciled,
      activeEvent: null,
      salesEvent: null,
    };
  }

  const open = next.status === "open";
  const heroImage = normalizeAsset(next.heroImage || next.image || config.heroImage);
  const salesEvent = resolveSalesEvent({ ...config, upcomingEvents: reconciled }, now);

  if (!open) {
    return {
      ...config,
      upcomingEvents: reconciled,
      activeEvent: next,
      salesEvent,
      eventName: next.title || config.eventName,
      eventSubtitle: next.dateLabel || config.eventSubtitle,
      microTag: next.heroMicro || next.badge || config.microTag,
      subheadline: next.heroDek || next.subtitle || config.subheadline,
      lotBadge: next.badge || "EM BREVE",
      lotLabel: "",
      lotSoldPercent: null,
      priceLabel: "",
      priceCompareAt: "",
      offerLabel: next.offerLabel || next.subtitle || "",
      includedBenefits: Array.isArray(next.benefits) ? next.benefits : [],
      ctaLabel: next.ctaLabel || "ENTRAR NA LISTA VIP",
      ticketUrl: next.ticketUrl || "",
      finePrint: next.finePrint || "Lista VIP · aviso antes de abrir o lote · Evento +18",
      heroImage,
      heroTheme: next.theme || "noir",
      defaultOpenTierId: "",
      whatsappShare: {
        ...(config.whatsappShare || {}),
        message:
          next.shareMessage ||
          config.whatsappShare?.message ||
          `Bora no ${next.title} do Arena Bier 1973? Olha aqui: `,
      },
    };
  }

  return {
    ...config,
    upcomingEvents: reconciled,
    activeEvent: next,
    salesEvent,
    eventName: next.title || config.eventName,
    eventSubtitle: next.dateLabel || config.eventSubtitle,
    microTag: next.heroMicro || next.badge || config.microTag,
    subheadline: next.heroDek || next.subtitle || config.subheadline,
    lotBadge: next.badge || config.lotBadge,
    lotLabel: next.lotLabel || config.lotLabel,
    lotSoldPercent: next.soldPercent ?? config.lotSoldPercent,
    priceLabel: next.price || config.priceLabel,
    priceCompareAt: next.compareAt || config.priceCompareAt,
    offerLabel: next.offerLabel || config.offerLabel,
    includedBenefits: Array.isArray(next.benefits) ? next.benefits : config.includedBenefits,
    ctaLabel: next.ctaLabel || config.ctaLabel,
    ticketUrl: next.ticketUrl || "",
    finePrint: next.finePrint || config.finePrint,
    heroImage,
    heroTheme: next.theme || "gin",
    defaultOpenTierId:
      next.defaultOpenTierId ||
      config.defaultOpenTierId ||
      config.ticketTiers?.find((tier) => !tier.featured)?.id ||
      config.ticketTiers?.[0]?.id ||
      "",
    whatsappShare: {
      ...(config.whatsappShare || {}),
      message:
        next.shareMessage ||
        config.whatsappShare?.message ||
        `Bora no ${next.title} do Arena Bier 1973? Olha aqui: `,
    },
  };
}

/** Parse YYYY-MM-DD as local calendar day (avoids UTC off-by-one in Brazil). */
export function parseEventDate(event) {
  if (event?.dateISO) {
    const match = String(event.dateISO).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]) - 1;
      const day = Number(match[3]);
      const local = new Date(year, month, day);
      if (
        local.getFullYear() === year &&
        local.getMonth() === month &&
        local.getDate() === day
      ) {
        return local;
      }
    }
  }

  const label = String(event?.dateLabel || "");
  const match = label.match(/(\d{1,2})\s*(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)/i);
  if (!match) return null;

  const day = Number(match[1]);
  const month = MONTHS[match[2].toUpperCase()];
  if (!Number.isFinite(day) || month == null) return null;

  const year = Number(event.year) || new Date().getFullYear();
  return new Date(year, month, day);
}

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function normalizeAsset(path) {
  return String(path || "")
    .replace(/^\.\//, "")
    .replace(/^\//, "");
}

const MONTHS = {
  JAN: 0,
  FEV: 1,
  MAR: 2,
  ABR: 3,
  MAI: 4,
  JUN: 5,
  JUL: 6,
  AGO: 7,
  SET: 8,
  OUT: 9,
  NOV: 10,
  DEZ: 11,
};
