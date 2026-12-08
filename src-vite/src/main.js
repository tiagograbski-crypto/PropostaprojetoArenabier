import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-600-italic.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "./styles/tailwind.css";
import "./styles/hero-stage.css";
import "./styles/schedule-carousel.css";
import "./styles/site-chrome.css";
import "./styles/boutique-editorial.css";
import "./styles/surface-pacing.css";
import "./styles/briefing-view.css";

import { eventConfig } from "./config/eventConfig.js";
import { meetingBriefing } from "./config/meetingBriefing.js";
import { resolveHeroConfig } from "./js/resolveHeroConfig.js";
import { capturePromoterRef } from "./js/promoter.js";
import { track } from "./js/telemetry.js";
import { mountHero } from "./js/mountHero.js";
import { mountPreloader } from "./js/mountPreloader.js";
import { createHazeCanvas } from "./js/hazeCanvas.js";
import { initHeroChoreography, replayIntro } from "./js/heroChoreography.js";
import { mountScheduleCarousel } from "./js/scheduleCarousel.js";
import { mountTickets } from "./js/mountTickets.js";
import { mountVenue } from "./js/mountVenue.js";
import { createTicketDrawer } from "./js/mountTicketDrawer.js";
import { createMenuDrawer } from "./js/mountMenuDrawer.js";
import { createBriefingOverlay } from "./js/mountBriefingOverlay.js";
import { mountFloatingNav } from "./js/floatingNav.js";
import { mountEventStrip } from "./js/mountEventStrip.js";
import { mountSupportFolds } from "./js/mountSupportFolds.js";
import { initGlassSpotlight } from "./js/glassSpotlight.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reducedMotion) {
  document.documentElement.classList.add("is-reduced");
}

const promoterRef = capturePromoterRef(eventConfig.tickets?.promoterParam || "ref");
const hero = document.querySelector("#inicio");
const preloader = document.querySelector("#preloader");
const app = document.querySelector("#app");

if (!hero || !app) {
  throw new Error("Elemento #inicio ou #app não encontrado.");
}

const heroConfig = resolveHeroConfig(eventConfig);
const nextNightHint = `OU VER PRÓXIMA NOITE: ${shortNextNight(heroConfig)}`;

if (preloader) {
  mountPreloader(preloader, {
    ...eventConfig,
    _nextNightHint: nextNightHint,
  });
}

const salesConfig = {
  ...eventConfig,
  upcomingEvents: heroConfig.upcomingEvents,
  activeEvent: heroConfig.activeEvent,
  salesEvent: heroConfig.salesEvent,
  defaultOpenTierId: heroConfig.defaultOpenTierId,
  _promoterRef: promoterRef,
};

const drawer = createTicketDrawer(document.body, salesConfig);
const menuDrawer = createMenuDrawer(document.body, salesConfig);
const briefingOverlay = createBriefingOverlay(document.body, meetingBriefing);
const openTickets = (tierId) => drawer.open(tierId);

mountHero(hero, heroConfig, { onOpenTickets: openTickets });

hero.querySelector("[data-open-briefing]")?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  briefingOverlay.open();
});

document.addEventListener("keydown", (event) => {
  if (!(event.altKey && event.key.toLowerCase() === "b")) return;
  if (event.target?.closest?.("input, textarea, [contenteditable]")) return;
  event.preventDefault();
  briefingOverlay.open();
});

const eventStrip = document.querySelector("#event-strip");
if (eventStrip) {
  mountEventStrip(eventStrip, salesConfig, { onOpenTickets: openTickets });
}

track("view_event_hero", {
  event_name: heroConfig.eventName || "",
  pass_tier: heroConfig.defaultOpenTierId || "",
  value: null,
  promoter_ref: promoterRef,
});

mountSupportFolds(
  {
    proof: document.querySelector("#proof"),
    experience: document.querySelector("#experiencia"),
    sectors: document.querySelector("#mapa"),
    faq: document.querySelector("#faq"),
    footer: document.querySelector("#footer"),
  },
  salesConfig,
);

const tickets = document.querySelector("#ingressos");
if (tickets) {
  if (heroConfig.salesEvent) {
    mountTickets(tickets, salesConfig, { onSelectTier: openTickets });
  } else {
    tickets.innerHTML = `
      <div class="tickets__inner site-shell">
        <header class="tickets__head">
          <p class="tickets__micro micro-coord">PASSES VIP</p>
          <h2 class="tickets__title font-editorial">LOTES EM BREVE</h2>
          <p class="tickets__dek">Entre na lista VIP da próxima festa na agenda — avisamos antes de abrir o lote.</p>
        </header>
      </div>
    `;
  }
}

const schedule = document.querySelector("#agenda");
if (schedule) {
  mountScheduleCarousel(schedule, salesConfig, { onOpenTickets: openTickets });
}

const venue = document.querySelector("#local");
if (venue) {
  mountVenue(venue, salesConfig);
}

mountFloatingNav(app, { onOpenMenu: () => menuDrawer.open() });
initGlassSpotlight(document);

const hazeNode = hero.querySelector("[data-haze]");
const haze = hazeNode
  ? createHazeCanvas(hazeNode, { reducedMotion, preloader })
  : { start() {}, reveal() {}, conceal() {}, destroy() {} };
const choreography = initHeroChoreography(hero, {
  reducedMotion,
  preloader,
  lockUntilClick: eventConfig.preloaderGate?.lockUntilClick !== false,
  onPreloaderDone: () => haze.reveal(),
  onPreloaderRestart: () => haze.conceal(),
});

hero.querySelector("[data-replay]")?.addEventListener("click", () => {
  replayIntro();
});

function boot() {
  haze.start();
  choreography.play();
}

const fontsReady = document.fonts?.ready ?? Promise.resolve();

Promise.race([
  fontsReady,
  new Promise((resolve) => {
    window.setTimeout(resolve, 900);
  }),
]).then(boot);

function shortNextNight(config) {
  const label = String(config.eventSubtitle || config.activeEvent?.dateLabel || "19 DEZ");
  const match = label.match(/\d{1,2}\s*DEZ|\d{1,2}\s*JAN/i);
  return (match ? match[0] : "19 DEZ").toUpperCase().replace(/\s+/g, " ");
}
