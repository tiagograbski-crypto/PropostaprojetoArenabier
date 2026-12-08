/**
 * Dobras de apoio: credibilidade, lookbook, mapa, FAQ e rodapé.
 */
export function mountSupportFolds(roots, config) {
  if (roots.proof) mountProof(roots.proof, config.credibility ?? []);
  if (roots.experience) mountExperience(roots.experience, config.experience ?? {});
  if (roots.sectors) mountSectors(roots.sectors, config.sectors ?? {});
  if (roots.faq) mountFaq(roots.faq, config.faq ?? {});
  if (roots.footer) mountFooter(roots.footer, config);
}

function mountProof(root, items) {
  root.innerHTML = `
    <div class="proof__wrap site-shell">
      <div class="proof__inner glass-military-gold gold-22k-border">
        ${items
          .map(
            (item) => `
          <div class="proof__item">
            <strong class="proof__value">${escapeHtml(item.value)}</strong>
            <span class="proof__label">${escapeHtml(item.label)}</span>
          </div>`,
          )
          .join("")}
      </div>
    </div>
  `;
}

function mountExperience(root, block) {
  const hero = block.heroCard ?? {};
  const food = block.foodCard ?? {};
  const gift = block.giftCard ?? {};
  const metaUrl = block.metaUrl || "";

  root.innerHTML = `
    <div class="lookbook__stage">
      <p class="lookbook__watermark font-editorial" aria-hidden="true">${escapeHtml(block.watermark || "1973")}</p>
      <div class="lookbook__inner site-shell">
        <header class="lookbook__head">
          <div class="lookbook__head-copy">
            <p class="micro-coord lookbook__micro">${escapeHtml(block.microTag ?? "")}</p>
            <h2 class="lookbook__title font-editorial">${escapeHtml(block.title ?? "")}</h2>
          </div>
          ${
            metaUrl
              ? `<a class="micro-coord lookbook__meta lookbook__meta--link" href="${escapeHtml(metaUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.meta ?? "")}</a>`
              : `<p class="micro-coord lookbook__meta">${escapeHtml(block.meta ?? "")}</p>`
          }
        </header>

        <div class="lookbook__grid">
          <article class="lookbook-card lookbook-card--hero gold-22k-border" data-photo="${escapeHtml(hero.image || "")}">
            <div class="lookbook-card__media lookbook-card__media--gin" aria-hidden="true"></div>
            <div class="lookbook-card__scrim" aria-hidden="true"></div>
            <span class="lookbook-card__tag micro-coord">${escapeHtml(hero.tag || "")}</span>
            <div class="lookbook-card__panel glass-military-gold">
              <h3 class="lookbook-card__title font-editorial">${escapeHtml(hero.title || "")}</h3>
              <p class="lookbook-card__copy">${escapeHtml(hero.copy || "")}</p>
              ${hero.accent ? `<p class="lookbook-card__accent micro-coord">${escapeHtml(hero.accent)}</p>` : ""}
            </div>
          </article>

          <div class="lookbook__stack">
            <article class="lookbook-card lookbook-card--food gold-22k-border" data-photo="${escapeHtml(food.image || "")}">
              <div class="lookbook-card__media lookbook-card__media--food" aria-hidden="true"></div>
              <div class="lookbook-card__scrim lookbook-card__scrim--soft" aria-hidden="true"></div>
              <span class="lookbook-card__tag micro-coord">${escapeHtml(food.tag || "")}</span>
              <div class="lookbook-card__body">
                <h3 class="lookbook-card__title font-editorial">${escapeHtml(food.title || "")}</h3>
                <p class="lookbook-card__copy">${escapeHtml(food.copy || "")}</p>
              </div>
            </article>

            <article class="lookbook-card lookbook-card--gift gold-22k-border" data-photo="${escapeHtml(gift.image || "")}">
              <div class="lookbook-card__media lookbook-card__media--gift" aria-hidden="true"></div>
              <div class="lookbook-card__scrim lookbook-card__scrim--soft" aria-hidden="true"></div>
              <span class="lookbook-card__tag micro-coord">${escapeHtml(gift.tag || "")}</span>
              <div class="lookbook-card__body">
                <h3 class="lookbook-card__title font-editorial">${escapeHtml(gift.title || "")}</h3>
                <p class="lookbook-card__copy">${escapeHtml(gift.copy || "")}</p>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  `;

  hydrateLookbookPhotos(root);
}

function hydrateLookbookPhotos(root) {
  root.querySelectorAll("[data-photo]").forEach((card) => {
    const src = card.dataset.photo;
    if (!src) return;
    const media = card.querySelector(".lookbook-card__media");
    if (!media) return;
    const resolved = resolveAsset(src);
    const img = new Image();
    img.onload = () => {
      media.style.backgroundImage = `url("${resolved}")`;
      card.classList.add("has-photo");
    };
    img.onerror = () => {
      card.classList.remove("has-photo");
      media.style.backgroundImage = "";
    };
    img.src = resolved;
  });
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

function mountSectors(root, block) {
  root.innerHTML = `
    <div class="fold__inner site-shell">
      <header class="fold__head">
        <p class="fold__micro micro-coord">${escapeHtml(block.microTag ?? "")}</p>
        <h2 class="fold__title font-editorial">${escapeHtml(block.title ?? "")}</h2>
        <p class="fold__dek">${escapeHtml(block.dek ?? "")}</p>
      </header>
      <div class="sectors__grid">
        ${(block.items ?? [])
          .map(
            (item) => `
          <article class="sectors__card glass-military-gold gold-22k-border">
            <span class="arch-tag">${escapeHtml(item.title)}</span>
            <p class="sectors__copy">${escapeHtml(item.copy)}</p>
          </article>`,
          )
          .join("")}
      </div>
    </div>
  `;
}

function mountFaq(root, block) {
  root.innerHTML = `
    <div class="fold__inner site-shell">
      <header class="fold__head">
        <p class="fold__micro micro-coord">${escapeHtml(block.microTag ?? "")}</p>
        <h2 class="fold__title font-editorial">${escapeHtml(block.title ?? "")}</h2>
      </header>
      <div class="faq__list">
        ${(block.items ?? [])
          .map(
            (item, index) => `
          <details class="faq__item glass-military-gold gold-22k-border" ${index === 0 ? "open" : ""}>
            <summary class="faq__q">${escapeHtml(item.q)}</summary>
            <p class="faq__a">${escapeHtml(item.a)}</p>
          </details>`,
          )
          .join("")}
      </div>
    </div>
  `;
}

function mountFooter(root, config) {
  const footer = config.footer ?? {};
  const mapUrl = sanitizeHttpUrl(config.mapUrl || config.venueBlock?.mapUrl || "");
  const line = footer.line || "";
  const photo = normalizeAsset(footer.image || "brand/footer-arena-wall.jpg");
  const photoUrl = resolveAsset(photo).replace(/'/g, "%27");

  root.classList.add("site-footer--brand-wall");
  root.innerHTML = `
    <div class="site-footer__media" aria-hidden="true" style="--footer-photo: url('${photoUrl}')"></div>
    <div class="site-footer__veil" aria-hidden="true"></div>
    <div class="site-footer__inner site-shell">
      <p class="micro-coord site-footer__micro">${escapeHtml(footer.microTag || "A CASA • CHAPECÓ")}</p>
      <p class="site-footer__brand font-editorial">${escapeHtml(footer.legal ?? config.venueLegal ?? "")}</p>
      ${
        mapUrl
          ? `<a class="site-footer__line site-footer__link" href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(line)} ↗</a>`
          : `<p class="site-footer__line">${escapeHtml(line)}</p>`
      }
      ${
        mapUrl
          ? `<a class="site-footer__cta micro-coord" href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(footer.mapLabel || "Abrir rota no Maps")}</a>`
          : ""
      }
      <p class="site-footer__note">${escapeHtml(footer.note ?? "")}</p>
    </div>
  `;
}

function sanitizeHttpUrl(value) {
  try {
    const url = new URL(String(value ?? ""));
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
  } catch {
    /* ignore */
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
