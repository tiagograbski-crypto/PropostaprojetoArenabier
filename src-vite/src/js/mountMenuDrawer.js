/**
 * Cardápio Noturno — hub Bebidas/Comidas + lista tablet com fotos.
 * Campos internos (costEstimate, targetCmvMax, notes) nunca vão para a UI.
 */
import { track } from "./telemetry.js";

const PUBLIC_ITEM_KEYS = new Set([
  "id",
  "name",
  "detail",
  "price",
  "compareAtPrice",
  "portionSize",
  "includedItems",
  "promoLabel",
  "ribbon",
  "badge",
  "image",
]);
const FILTER_ALL = "todos";
const VIEW_HUB = "hub";
const VIEW_WORLD = "world";

export function createMenuDrawer(host, config) {
  const menu = config.menuDrawer ?? {};
  const gate = menu.menuGate ?? {};
  const hubCards = Array.isArray(menu.categoriesHub) ? menu.categoriesHub : [];
  const worlds = menu.worlds && typeof menu.worlds === "object" ? menu.worlds : {};
  const worldIds = Object.keys(worlds);
  const backLabel = menu.backToHubLabel || "← 2 Menus";
  const eyebrow = menu.eyebrow || menu.microTag || "BAR & BISTRÔ • NOITE";

  let view = VIEW_HUB;
  let activeWorld = worldIds[0] || "bebidas";
  let activeTab = FILTER_ALL;
  let open = false;
  let menuDragAbort = null;

  const root = document.createElement("div");
  root.className = "menu-drawer";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `
    <div class="menu-drawer__scrim" data-menu-close tabindex="-1"></div>
    <aside
      class="menu-drawer__panel glass-military-gold gold-22k-border floating-relief-glass"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-drawer-title"
      tabindex="-1"
      data-menu-panel
    >
      <div class="menu-drawer__stage" data-menu-stage>
        <div class="menu-drawer__gallery" data-menu-gallery aria-hidden="true">
          <div class="menu-drawer__gallery-photo" data-menu-gallery-photo></div>
          <div class="menu-drawer__gallery-scrim"></div>
        </div>
        <div class="menu-drawer__chrome">
          <header class="menu-drawer__head">
            <div>
              <p class="micro-coord menu-drawer__kicker">${escapeHtml(eyebrow)}</p>
              <h2 class="menu-drawer__title font-editorial" id="menu-drawer-title">${escapeHtml(menu.title || "Cardápio Noturno")}</h2>
            </div>
            <button class="menu-drawer__x" type="button" data-menu-close aria-label="Fechar cardápio">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
              </svg>
            </button>
          </header>
          <div class="menu-drawer__nav" data-menu-nav hidden></div>
          <div class="menu-drawer__body" data-menu-body></div>
          <p class="menu-drawer__note micro-coord">${escapeHtml(menu.note || "Preços sujeitos a alteração · +18 no bar")}</p>
        </div>
      </div>
    </aside>
  `;

  host.appendChild(root);

  const stage = root.querySelector("[data-menu-stage]");
  const galleryPhoto = root.querySelector("[data-menu-gallery-photo]");
  const navNode = root.querySelector("[data-menu-nav]");
  const bodyNode = root.querySelector("[data-menu-body]");
  const panel = root.querySelector("[data-menu-panel]");
  const titleNode = root.querySelector("#menu-drawer-title");
  const kickerNode = root.querySelector(".menu-drawer__kicker");

  applyGalleryBackground();
  render();

  root.querySelectorAll("[data-menu-close]").forEach((el) => {
    el.addEventListener("click", close);
  });
  document.addEventListener("keydown", onKey);

  function onKey(event) {
    if (event.key === "Escape" && open) {
      if (view === VIEW_WORLD) {
        showHub();
        return;
      }
      close();
    }
  }

  function applyGalleryBackground() {
    const src = resolveAsset(gate.backgroundImage || "./images/menu/galeria-casa.jpg");
    if (!galleryPhoto || !src) return;
    galleryPhoto.style.setProperty("--menu-gallery-photo", `url("${src}")`);
  }

  function currentWorld() {
    return worlds[activeWorld] || { label: activeWorld, tabs: [] };
  }

  function currentTabs() {
    const tabs = currentWorld().tabs;
    return Array.isArray(tabs) ? tabs : [];
  }

  function showHub() {
    view = VIEW_HUB;
    activeTab = FILTER_ALL;
    render();
    panel.scrollTop = 0;
  }

  function enterWorld(worldId) {
    if (!worlds[worldId]) return;
    activeWorld = worldId;
    activeTab = FILTER_ALL;
    view = VIEW_WORLD;
    render();
    panel.scrollTop = 0;
    track("open_menu_world", {
      event_name: config.eventName || "",
      promoter_ref: config._promoterRef || "",
      pass_tier: worldId,
    });
  }

  function render() {
    stage.dataset.view = view;
    if (view === VIEW_HUB) {
      kickerNode.textContent = eyebrow;
      titleNode.textContent = gate.title || menu.title || "Cardápio Noturno";
      navNode.hidden = true;
      navNode.replaceChildren();
      renderHub();
      return;
    }

    const world = currentWorld();
    kickerNode.textContent = world.label || activeWorld;
    titleNode.textContent = world.label === "Bebidas" ? "Menu de Bebidas" : "Menu de Comidas";
    navNode.hidden = false;
    renderNav();
    renderCatalog();
  }

  function renderHub() {
    const cards = hubCards.length
      ? hubCards
      : worldIds.map((id) => ({
          id,
          eyebrow: id.toUpperCase(),
          title: worlds[id]?.label || id,
          copy: "",
          cta: `EXPLORAR ${String(worlds[id]?.label || id).toUpperCase()}`,
        }));

    bodyNode.innerHTML = `
      <p class="menu-drawer__dek menu-drawer__dek--hub">${escapeHtml(gate.dek || menu.dek || "")}</p>
      <div class="menu-drawer__hub" data-menu-hub>
        ${cards
          .map(
            (card) => `
          <button
            type="button"
            class="menu-drawer__hub-card"
            data-menu-world="${escapeHtml(card.id)}"
          >
            <span class="micro-coord menu-drawer__hub-eyebrow">${escapeHtml(card.eyebrow || "")}</span>
            <strong class="menu-drawer__hub-title font-editorial">${escapeHtml(card.title || "")}</strong>
            <span class="menu-drawer__hub-copy">${escapeHtml(card.copy || "")}</span>
            <span class="menu-drawer__hub-cta">${escapeHtml(card.cta || "EXPLORAR")}</span>
          </button>`,
          )
          .join("")}
      </div>
    `;

    bodyNode.querySelectorAll("[data-menu-world]").forEach((btn) => {
      btn.addEventListener("click", () => enterWorld(btn.getAttribute("data-menu-world")));
    });
  }

  function renderNav() {
    navNode.innerHTML = `
      <button type="button" class="menu-drawer__back" data-menu-back>${escapeHtml(backLabel)}</button>
      <div class="menu-drawer__world-switch" role="tablist" aria-label="Menus">
        ${worldIds
          .map((id) => {
            const label = worlds[id]?.label || id;
            const active = id === activeWorld;
            return `<button
              type="button"
              class="menu-drawer__world-tab${active ? " is-active" : ""}"
              role="tab"
              aria-selected="${active ? "true" : "false"}"
              data-menu-switch="${escapeHtml(id)}"
            >${escapeHtml(label)}</button>`;
          })
          .join("")}
      </div>
      <div class="menu-drawer__tabs" role="tablist" aria-label="Filtros do cardápio" data-menu-tabs></div>
    `;

    navNode.querySelector("[data-menu-back]")?.addEventListener("click", showHub);
    navNode.querySelectorAll("[data-menu-switch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-menu-switch");
        if (id && id !== activeWorld) enterWorld(id);
      });
    });

    const tabsNode = navNode.querySelector("[data-menu-tabs]");
    const categoryTabs = currentTabs();
    const filterTabs = [
      { id: FILTER_ALL, label: "Todos" },
      ...categoryTabs.map((tab) => ({ id: tab.id, label: tab.label })),
    ];

    for (const tab of filterTabs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "menu-drawer__tab";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", tab.id === activeTab ? "true" : "false");
      btn.textContent = tab.label;
      if (tab.id === activeTab) btn.classList.add("is-active");
      btn.addEventListener("click", () => {
        activeTab = tab.id;
        render();
      });
      tabsNode.appendChild(btn);
    }
  }

  function collectItems() {
    const categoryTabs = currentTabs();
    if (activeTab === FILTER_ALL) {
      return categoryTabs.flatMap((tab) =>
        (Array.isArray(tab.items) ? tab.items : []).map((item) => ({
          ...item,
          _category: tab.label,
        })),
      );
    }
    const tab = categoryTabs.find((entry) => entry.id === activeTab);
    return (Array.isArray(tab?.items) ? tab.items : []).map((item) => ({
      ...item,
      _category: tab?.label || "",
    }));
  }

  function renderCatalog() {
    const items = collectItems();
    if (!items.length) {
      bodyNode.innerHTML = `<p class="menu-drawer__empty">Cardápio em atualização.</p>`;
      return;
    }

    bodyNode.innerHTML = `
      <div class="menu-drawer__rail">
        <ul class="menu-drawer__track" data-menu-grid role="list">
          ${items.map((raw) => renderCard(raw)).join("")}
        </ul>
      </div>
      <p class="menu-drawer__peek-hint micro-coord" aria-hidden="true">Deslize para ver mais</p>
    `;

    bodyNode.querySelectorAll("[data-menu-photo]").forEach((img) => {
      img.addEventListener(
        "error",
        () => {
          const media = img.closest("[data-menu-media]");
          img.remove();
          media?.classList.add("is-fallback");
        },
        { once: true },
      );
      img.addEventListener(
        "load",
        () => {
          if (!img.naturalWidth) {
            img.remove();
            img.closest("[data-menu-media]")?.classList.add("is-fallback");
            return;
          }
          img.classList.add("is-ready");
          img.closest("[data-menu-media]")?.classList.add("has-photo");
        },
        { once: true },
      );
    });

    const trackNode = bodyNode.querySelector("[data-menu-grid]");
    if (trackNode) {
      menuDragAbort?.abort();
      menuDragAbort = new AbortController();
      wireMenuDragScroll(trackNode, menuDragAbort.signal);
    }
  }

  function renderCard(raw) {
    const item = pickPublicItem(raw);
    const src = resolveAsset(item.image);
    const ribbonText = item.ribbon || item.badge;
    const ribbon = ribbonText
      ? `<span class="menu-card-ribbon micro-coord">${escapeHtml(ribbonText)}</span>`
      : "";
    const compareAt = item.compareAtPrice
      ? `<span class="menu-card-price__compare">${escapeHtml(item.compareAtPrice)}</span>`
      : "";
    const portion = item.portionSize
      ? `<span class="menu-card-portion">${escapeHtml(item.portionSize)}</span>`
      : "";
    /* 1 linha sob o título: promo ganha prioridade; senão inclusos/detail. */
    const supportLine = item.promoLabel || item.includedItems || item.detail;
    const supportClass = item.promoLabel ? "menu-card-promo" : "menu-card-included";

    return `
      <li class="menu-drawer__card menu-card" data-menu-item="${escapeHtml(item.id || item.name)}" role="listitem">
        <div class="menu-drawer__media menu-card-media${src ? "" : " is-fallback"}" data-menu-media>
          <div class="menu-drawer__fallback" aria-hidden="true">
            <span class="menu-drawer__fallback-mark">1973</span>
          </div>
          ${
            src
              ? `<img
                  class="menu-drawer__photo"
                  data-menu-photo
                  src="${escapeHtml(src)}"
                  alt=""
                  width="640"
                  height="480"
                  loading="lazy"
                  decoding="async"
                />`
              : ""
          }
          ${ribbon}
          <div class="menu-card-media__meta">
            <div class="menu-card-price">
              ${compareAt}
              <span class="menu-card-price__now font-editorial">${escapeHtml(item.price || "")}</span>
            </div>
            ${portion}
          </div>
        </div>
        <div class="menu-drawer__card-body menu-card-body">
          <strong class="menu-drawer__item-name">${escapeHtml(item.name)}</strong>
          ${
            supportLine
              ? `<p class="menu-drawer__item-detail ${supportClass}">${escapeHtml(supportLine)}</p>`
              : ""
          }
        </div>
      </li>`;
  }

  function pickPublicItem(raw) {
    const out = {
      id: "",
      name: "",
      detail: "",
      price: "",
      compareAtPrice: "",
      portionSize: "",
      includedItems: "",
      promoLabel: "",
      ribbon: "",
      badge: "",
      image: "",
    };
    if (!raw || typeof raw !== "object") return out;
    for (const key of PUBLIC_ITEM_KEYS) {
      if (raw[key] != null && String(raw[key]).trim() !== "") out[key] = String(raw[key]).trim();
    }
    return out;
  }

  function openDrawer() {
    open = true;
    showHub();
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("menu-drawer-open");
    track("open_menu_drawer", {
      event_name: config.eventName || "",
      promoter_ref: config._promoterRef || "",
    });
    requestAnimationFrame(() => panel?.focus?.());
  }

  function close() {
    open = false;
    view = VIEW_HUB;
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("menu-drawer-open");
  }

  return {
    open: openDrawer,
    close,
    destroy() {
      document.removeEventListener("keydown", onKey);
      menuDragAbort?.abort();
      menuDragAbort = null;
      close();
      root.remove();
    },
  };
}

function wireMenuDragScroll(track, signal) {
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startLeft = 0;
  const opts = signal ? { signal } : undefined;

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
    { capture: true, signal },
  );
}

function normalizeAsset(path) {
  return String(path || "")
    .replace(/^\.\//, "")
    .replace(/^\//, "")
    .trim();
}

function resolveAsset(path) {
  const clean = normalizeAsset(path);
  if (!clean) return "";
  return new URL(`${import.meta.env.BASE_URL}${clean}`, window.location.href).href;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
