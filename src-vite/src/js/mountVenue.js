/**
 * Dobra Local — endereço e prova de lugar (Centro de Chapecó).
 */
export function mountVenue(root, config) {
  const block = config.venueBlock ?? {};
  const mapUrl = sanitizeHttpUrl(block.mapUrl);

  root.innerHTML = `
    <div class="venue__inner site-shell">
      <header class="venue__head">
        <p class="venue__micro">${escapeHtml(block.microTag ?? "LOCAL")}</p>
        <h2 class="venue__title">${escapeHtml(block.title ?? "RUA URUGUAI")}</h2>
        <p class="venue__dek">${escapeHtml(block.dek ?? "")}</p>
      </header>
      <div class="venue__glass glass-military-gold gold-22k-border">
        ${
          mapUrl
            ? `<a class="venue__address venue__address--link" href="${mapUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.address ?? config.addressLine ?? "")} ↗</a>`
            : `<p class="venue__address">${escapeHtml(block.address ?? config.addressLine ?? "")}</p>`
        }
        <p class="venue__hours">${escapeHtml(block.hours ?? "")}</p>
        ${
          mapUrl
            ? `<a class="venue__map" href="${mapUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.mapLabel ?? "Abrir rota no Maps")}</a>`
            : ""
        }
      </div>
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
