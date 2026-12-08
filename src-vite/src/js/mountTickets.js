/**
 * Boutique VIP Metal Passes + regras rápidas da noite.
 */
export function mountTickets(root, config, { onSelectTier } = {}) {
  const block = config.tickets ?? {};
  const tiers = Array.isArray(config.ticketTiers) ? config.ticketTiers : [];
  const rules = config.nightRules ?? {};

  root.innerHTML = `
    <div class="tickets__inner site-shell">
      ${renderNightRules(rules)}
      <header class="tickets__head">
        <p class="tickets__micro micro-coord">${escapeHtml(block.microTag ?? "INGRESSOS")}</p>
        <h2 class="tickets__title font-editorial">${escapeHtml(block.title ?? "ESCOLHA SEU INGRESSO")}</h2>
        <p class="tickets__dek">${escapeHtml(block.dek ?? "")}</p>
      </header>
      <div class="vip-pass-grid" role="list"></div>
    </div>
  `;

  const grid = root.querySelector(".vip-pass-grid");
  const fragment = document.createDocumentFragment();

  for (const tier of tiers) {
    fragment.appendChild(buildVipPass(tier, onSelectTier));
  }

  grid.appendChild(fragment);
}

function renderNightRules(rules) {
  const items = Array.isArray(rules.items) ? rules.items : [];
  if (!items.length) return "";

  return `
    <aside class="night-rules glass-military-gold gold-22k-border" aria-label="${escapeHtml(rules.microTag || "Regras rápidas da noite")}">
      <p class="micro-coord night-rules__tag">${escapeHtml(rules.microTag || "REGRAS RÁPIDAS DA NOITE")}</p>
      <div class="night-rules__grid">
        ${items
          .map(
            (item) => `
          <div class="night-rules__item">
            <strong class="night-rules__title micro-coord">${escapeHtml(item.title)}</strong>
            <p class="night-rules__copy">${escapeHtml(item.copy)}</p>
          </div>`,
          )
          .join("")}
      </div>
    </aside>
  `;
}

function buildVipPass(tier, onSelectTier) {
  const card = document.createElement("article");
  const featured = Boolean(tier.featured);
  card.className = `vip-metal-pass glass-military-gold gold-22k-border${featured ? " vip-metal-pass--featured" : ""}`;
  card.setAttribute("role", "listitem");
  card.dataset.tierId = tier.id;

  const perks = Array.isArray(tier.perks) ? tier.perks : Array.isArray(tier.benefits) ? tier.benefits : [];
  const priceNumber = String(
    tier.priceDisplay ||
      (typeof tier.price === "number" ? tier.price : stripCurrency(tier.price)) ||
      "",
  );
  const priceAria = tier.priceLabel || (priceNumber ? `R$ ${priceNumber}` : "");
  const compare = tier.compareLabel || (tier.compareAt ? `DE ${tier.compareAt}` : "");
  const cta = tier.ctaLabel || "GARANTIR INGRESSO";

  card.innerHTML = `
    <div class="vip-metal-pass__head">
      <span class="micro-coord vip-metal-pass__series">${escapeHtml(tier.series || "SÉRIE 1973 • LOTE 01")}</span>
      <span class="micro-coord vip-metal-pass__seal${featured ? " vip-metal-pass__seal--hot" : ""}">${escapeHtml(tier.statusSeal || "DISPONÍVEL")}</span>
    </div>
    <h3 class="vip-metal-pass__name font-editorial">${escapeHtml(tier.name)}</h3>
    ${tier.detail ? `<p class="vip-metal-pass__detail">${escapeHtml(tier.detail)}</p>` : ""}
    <div class="vip-metal-pass__value">
      ${compare ? `<span class="vip-metal-pass__was">${escapeHtml(compare)}</span>` : ""}
      <p class="vip-metal-pass__price font-editorial" aria-label="${escapeHtml(priceAria)}">
        <sup>R$</sup><span>${escapeHtml(priceNumber)}</span>
      </p>
    </div>
    <ul class="vip-metal-pass__perks">
      ${perks
        .map(
          (perk) => `
        <li><span class="vip-metal-pass__diamond" aria-hidden="true">◆</span><span>${escapeHtml(perk)}</span></li>`,
        )
        .join("")}
    </ul>
    <div class="vip-metal-pass__perforation" aria-hidden="true">
      <span class="vip-metal-pass__notch vip-metal-pass__notch--left"></span>
      <span class="vip-metal-pass__dash"></span>
      <span class="vip-metal-pass__notch vip-metal-pass__notch--right"></span>
    </div>
    <div class="vip-metal-pass__stub">
      <button class="vip-metal-pass__cta btn-luxury-gold" type="button" data-open-tier="${escapeHtml(tier.id)}">
        <span>${escapeHtml(cta)}</span>
      </button>
    </div>
  `;

  card.querySelector("[data-open-tier]").addEventListener("click", () => {
    onSelectTier?.(tier.id);
  });

  return card;
}

function stripCurrency(value) {
  return String(value ?? "")
    .replace(/R\$\s*/i, "")
    .replace(",00", "")
    .trim();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
