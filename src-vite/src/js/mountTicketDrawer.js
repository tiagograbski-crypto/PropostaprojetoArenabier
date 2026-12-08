/**
 * Checkout Pix otimista — 2 toques: escolher passe → Pix Instantâneo.
 * BR Code EMV nativo + QR local (qrcode) + WhatsApp com ?ref=.
 */
import QRCode from "qrcode";
import { buildPixPayload, buildPixTxId } from "../utils/pixBrCode.js";
import { readPromoterRef, capturePromoterRef } from "./promoter.js";
import { track } from "./telemetry.js";

export function createTicketDrawer(host, config) {
  const block = config.tickets ?? {};
  const tiers = Array.isArray(config.ticketTiers) ? config.ticketTiers : [];
  const param = block.promoterParam || "ref";
  let selectedId =
    config.defaultOpenTierId ||
    tiers.find((t) => t.featured)?.id ||
    tiers[0]?.id ||
    "";
  let qty = 1;
  let open = false;
  let step = "select";
  let lastFocus = null;
  let lastPayload = "";
  let lastTxId = "";
  let lastValue = null;

  const promoterFromUrl =
    capturePromoterRef(param) ||
    readPromoterRef() ||
    block.promoterDefault ||
    "Lista Oficial";

  const root = document.createElement("div");
  root.className = "drawer";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `
    <div class="drawer__scrim" data-drawer-close tabindex="-1"></div>
    <div
      class="drawer__panel glass-military-gold gold-22k-border floating-relief-glass"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      tabindex="-1"
      data-drawer-panel
    >
      <div class="drawer__handle" aria-hidden="true"></div>
      <header class="drawer__head">
        <h2 class="drawer__title" id="drawer-title">${escapeHtml(block.drawerTitle ?? "Escolher ingresso")}</h2>
        <button class="drawer__x" type="button" data-drawer-close aria-label="Fechar">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
          </svg>
        </button>
      </header>
      <div data-step-select>
        <p class="drawer__hint">${escapeHtml(block.drawerHint ?? "Pix na hora · ingresso no WhatsApp")}</p>
        <div class="drawer__summary glass-military-gold gold-22k-border" data-summary></div>
        <div class="drawer__tiers" role="radiogroup" aria-label="Tipos de ingresso" data-tiers></div>
        <div class="drawer__qty">
          <span>Quantidade</span>
          <div class="drawer__stepper">
            <button type="button" data-qty="-1" aria-label="Diminuir">−</button>
            <strong data-qty-value>1</strong>
            <button type="button" data-qty="1" aria-label="Aumentar">+</button>
          </div>
        </div>
        <label class="drawer__promoter">
          <span>Indicacao / promoter</span>
          <input type="text" data-promoter value="${escapeHtml(promoterFromUrl)}" maxlength="80" />
        </label>
        <p class="drawer__total" data-total></p>
        <button class="drawer__confirm cta btn-luxury-gold" type="button" data-confirm>
          <span>${escapeHtml(block.confirmLabel ?? "PAGAR COM PIX")}</span>
        </button>
      </div>
      <div data-step-pix hidden>
        <p class="drawer__hint">Pix Instantâneo · 1 toque para copiar · WhatsApp da casa já montado</p>
        <div class="pix-checkout glass-military-gold gold-22k-border">
          <p class="pix-checkout__demo micro-coord" data-pix-demo hidden>Modo demonstração — configure eventConfig.pix.key</p>
          <p class="pix-checkout__kicker micro-coord">QR CODE PIX</p>
          <div class="pix-checkout__qr" data-pix-qr></div>
          <p class="pix-checkout__amount font-editorial" data-pix-amount></p>
          <p class="pix-checkout__order" data-pix-order></p>
          <code class="pix-checkout__code" data-pix-code></code>
          <button class="pix-checkout__copy btn-luxury-gold" type="button" data-pix-copy>
            <span>COPIAR CÓDIGO PIX</span>
          </button>
          <button class="pix-checkout__wa glass-military-gold gold-22k-border" type="button" data-pix-wa>
            <span>ENVIAR COMPROVANTE NO WHATSAPP</span>
          </button>
          <button class="pix-checkout__back" type="button" data-pix-back>Voltar aos passes</button>
        </div>
      </div>
      <p class="drawer__status" data-status hidden></p>
    </div>
  `;

  host.appendChild(root);

  const tiersNode = root.querySelector("[data-tiers]");
  const qtyValue = root.querySelector("[data-qty-value]");
  const totalNode = root.querySelector("[data-total]");
  const statusNode = root.querySelector("[data-status]");
  const summaryNode = root.querySelector("[data-summary]");
  const confirmBtn = root.querySelector("[data-confirm]");
  const promoterInput = root.querySelector("[data-promoter]");
  const panel = root.querySelector("[data-drawer-panel]");
  const stepSelect = root.querySelector("[data-step-select]");
  const stepPix = root.querySelector("[data-step-pix]");
  const pixQr = root.querySelector("[data-pix-qr]");
  const pixAmount = root.querySelector("[data-pix-amount]");
  const pixOrder = root.querySelector("[data-pix-order]");
  const pixCode = root.querySelector("[data-pix-code]");
  const pixCopy = root.querySelector("[data-pix-copy]");
  const pixWa = root.querySelector("[data-pix-wa]");
  const pixBack = root.querySelector("[data-pix-back]");
  const pixDemo = root.querySelector("[data-pix-demo]");
  const titleNode = root.querySelector("#drawer-title");

  renderTiers();
  updateSummary();

  root.querySelectorAll("[data-drawer-close]").forEach((el) => {
    el.addEventListener("click", close);
  });

  root.querySelectorAll("[data-qty]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = Number(btn.getAttribute("data-qty")) || 0;
      qty = Math.max(1, Math.min(8, qty + delta));
      qtyValue.textContent = String(qty);
      updateSummary();
      statusNode.hidden = true;
    });
  });

  confirmBtn.addEventListener("click", () => {
    const tier = tiers.find((t) => t.id === selectedId);
    if (!tier) {
      statusNode.hidden = false;
      statusNode.textContent = "Selecione um ingresso para continuar.";
      return;
    }
    const promoter = String(promoterInput?.value || "").trim() || block.promoterDefault;
    try {
      sessionStorage.setItem("arena1973_promoter_ref", promoter);
    } catch {
      /* ignore */
    }
    const unit = tierAmount(tier);
    const total = unit != null ? unit * qty : null;
    track("select_vip_pass", {
      event_name: config.eventName || "",
      pass_tier: tier.id,
      value: total,
      promoter_ref: promoter,
    });
    showPixStep(tier, total, promoter);
  });

  pixCopy.addEventListener("click", async () => {
    const code = lastPayload || pixCode.textContent || "";
    try {
      await navigator.clipboard.writeText(code);
      pixCopy.classList.add("is-copied");
      pixCopy.querySelector("span").textContent = "CÓDIGO COPIADO";
      track("copy_pix_code", {
        event_name: config.eventName || "",
        pass_tier: selectedId,
        value: lastValue,
        txid: lastTxId,
        promoter_ref: readPromoterRef(),
      });
      window.setTimeout(() => {
        pixCopy.classList.remove("is-copied");
        pixCopy.querySelector("span").textContent = "COPIAR CÓDIGO PIX";
      }, 1800);
    } catch {
      statusNode.hidden = false;
      statusNode.textContent = "Selecione o código e copie manualmente.";
    }
  });

  pixWa.addEventListener("click", () => {
    const tier = tiers.find((t) => t.id === selectedId);
    const promoter = String(promoterInput?.value || "").trim() || readPromoterRef();
    const unit = tierAmount(tier);
    const totalLabel = unit != null ? formatBRL(unit * qty) : tierPriceLabel(tier);
    const shareUrl = buildShareUrl(param);
    const phone = String(config.whatsappNumber || "").replace(/\D/g, "");
    const hasPix = Boolean(String(config.pix?.key || "").trim());
    const message = hasPix
      ? [
          `Olá Arena Bier 1973! Segue meu pedido Pix:`,
          `${tier?.name || "Ingresso"} × ${qty} · ${totalLabel}`,
          `TxId: ${lastTxId || "—"}`,
          `Promoter/ref: ${promoter || "—"}`,
          `Código Pix já copiado.`,
          `Link: ${shareUrl}`,
        ].join("\n")
      : [
          `Olá Arena Bier 1973! Quero garantir meu passe:`,
          `${tier?.name || "Ingresso"} × ${qty} · ${totalLabel}`,
          `Promoter/ref: ${promoter || "—"}`,
          `Link: ${shareUrl}`,
        ].join("\n");

    if (!phone) {
      statusNode.hidden = false;
      statusNode.textContent =
        "Configure eventConfig.whatsappNumber (DDI + número) para abrir o chat da casa.";
      return;
    }

    const href = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(href, "_blank", "noopener,noreferrer");
    track("share_whatsapp_group", {
      event_name: config.eventName || "",
      pass_tier: selectedId,
      value: unit != null ? unit * qty : null,
      txid: lastTxId,
      promoter_ref: promoter,
      channel: hasPix ? "pix_handoff" : "whatsapp_handoff",
    });
  });

  pixBack.addEventListener("click", () => {
    setStep("select");
  });

  document.addEventListener("keydown", onKey);

  function onKey(event) {
    if (event.key === "Escape" && open) close();
  }

  function setStep(next) {
    step = next;
    stepSelect.hidden = next !== "select";
    stepPix.hidden = next !== "pix";
    if (titleNode) {
      titleNode.textContent =
        next === "pix" ? "Pix Instantâneo" : block.drawerTitle ?? "Escolher ingresso";
    }
  }

  async function showPixStep(tier, total, promoter) {
    const unit = tierAmount(tier);
    const amountValue = total != null ? total : unit;
    const amountLabel = amountValue != null ? formatBRL(amountValue) : tierPriceLabel(tier);
    const txid = buildPixTxId(tier.txPrefix || "PASS", promoter);
    const pixKey = String(config.pix?.key || "").trim();
    const demoMode = !pixKey;

    if (pixDemo) pixDemo.hidden = !demoMode;

    lastTxId = txid;
    lastValue = amountValue;
    pixAmount.textContent = amountLabel;
    pixOrder.textContent = `${tier.name} × ${qty} · ${txid}`;
    pixQr.innerHTML = "";
    pixCode.textContent = "";
    lastPayload = "";

    if (demoMode) {
      /* Sem chave Pix real: não gera QR com CNPJ falso (risco de pagamento errado). */
      pixCopy.hidden = true;
      pixCode.hidden = true;
      pixQr.innerHTML =
        `<p class="pix-checkout__qr-fallback">Sem chave Pix — só handoff no WhatsApp.</p>`;
      if (pixWa) {
        pixWa.querySelector("span").textContent = "PEDIR PASSE NO WHATSAPP";
      }
      setStep("pix");
      statusNode.hidden = true;
      return;
    }

    pixCopy.hidden = false;
    pixCode.hidden = false;
    if (pixWa) {
      pixWa.querySelector("span").textContent = "ENVIAR COMPROVANTE NO WHATSAPP";
    }

    let payload = "";
    try {
      payload = buildPixPayload({
        pixKey,
        merchantName: config.pix?.merchantName || "ARENA BIER 1973",
        merchantCity: config.pix?.merchantCity || "CHAPECO",
        amount: amountValue,
        txid,
        description: tier.name || config.eventName || "",
      });
    } catch (error) {
      statusNode.hidden = false;
      statusNode.textContent = error?.message || "Não foi possível gerar o Pix.";
      return;
    }

    lastPayload = payload;
    pixCode.textContent = payload;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", "QR Code Pix");
    try {
      await QRCode.toCanvas(canvas, payload, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 200,
        color: { dark: "#000000", light: "#ffffff" },
      });
      pixQr.appendChild(canvas);
    } catch {
      pixQr.innerHTML = `<div class="pix-checkout__qr-fallback" aria-hidden="true">PIX</div>`;
    }

    setStep("pix");
    statusNode.hidden = true;
  }

  function renderTiers() {
    tiersNode.replaceChildren();
    for (const tier of tiers) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "drawer-tier";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", tier.id === selectedId ? "true" : "false");
      btn.dataset.tierId = tier.id;
      btn.innerHTML = `
        <span class="drawer-tier__meta">
          <strong>${escapeHtml(tier.name)}</strong>
          <span>${escapeHtml(tier.detail || "")}</span>
        </span>
        <span class="drawer-tier__price">${escapeHtml(tierPriceLabel(tier))}</span>
      `;
      if (tier.id === selectedId) btn.classList.add("is-selected");
      btn.addEventListener("click", () => {
        selectedId = tier.id;
        renderTiers();
        updateSummary();
        statusNode.hidden = true;
        track("select_vip_pass", {
          event_name: config.eventName || "",
          pass_tier: tier.id,
          value: tierAmount(tier),
          promoter_ref: readPromoterRef(),
          phase: "browse",
        });
      });
      tiersNode.appendChild(btn);
    }
  }

  function updateSummary() {
    const tier = tiers.find((t) => t.id === selectedId);
    if (!tier) {
      totalNode.textContent = "";
      summaryNode.innerHTML = "";
      return;
    }

    const unit = tierAmount(tier);
    const total = unit != null ? unit * qty : null;
    const packLabel = qty === 1 ? "pacote" : "pacotes";
    const guests = Number(tier.guests) > 0 ? Number(tier.guests) * qty : qty;
    const guestLabel = guests === 1 ? "pessoa" : "pessoas";
    totalNode.textContent =
      total != null
        ? `${formatBRL(total)} · ${qty} ${packLabel} · ${guests} ${guestLabel}`
        : `${tierPriceLabel(tier)} · ${qty} ${packLabel}`;

    const included =
      tier.included ||
      block.includedSummary ||
      "1º Gin grátis + Taça + Tábua de Boas-Vindas + 2º Gin 80% OFF até 00h30";
    const benefitList =
      (Array.isArray(tier.benefits) && tier.benefits.length && tier.benefits) ||
      (Array.isArray(block.benefits) && block.benefits.length && block.benefits) ||
      [];
    summaryNode.innerHTML = `
      <p class="drawer__summary-kicker">INCLUSO NESTE INGRESSO</p>
      <p class="drawer__summary-copy">${escapeHtml(included)}</p>
      ${
        benefitList.length
          ? `<ul class="drawer__benefits">${benefitList
              .map((item) => `<li>${escapeHtml(item)}</li>`)
              .join("")}</ul>`
          : ""
      }
    `;
  }

  function openDrawer(tierId) {
    lastFocus = document.activeElement;
    if (tierId && tiers.some((t) => t.id === tierId)) selectedId = tierId;
    setStep("select");
    renderTiers();
    updateSummary();
    statusNode.hidden = true;
    open = true;
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("drawer-open");
    requestAnimationFrame(() => {
      const first = tiersNode.querySelector(".is-selected") || panel;
      first?.focus?.();
    });
  }

  function close() {
    open = false;
    setStep("select");
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("drawer-open");
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus();
    }
  }

  return {
    open: openDrawer,
    close,
    destroy() {
      document.removeEventListener("keydown", onKey);
      close();
      root.remove();
    },
  };
}

function buildShareUrl(param) {
  try {
    const url = new URL(window.location.href);
    const ref = readPromoterRef();
    if (ref && !url.searchParams.get(param)) url.searchParams.set(param, ref);
    return url.href;
  } catch {
    return window.location.href;
  }
}

function tierAmount(tier) {
  if (typeof tier?.price === "number" && Number.isFinite(tier.price)) return tier.price;
  const raw = String(tier?.price ?? "").replace(/[^\d,.-]/g, "");
  if (!raw) return null;
  const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function tierPriceLabel(tier) {
  if (tier?.priceLabel) return String(tier.priceLabel);
  const amount = tierAmount(tier);
  return amount != null ? formatBRL(amount) : String(tier?.price ?? "");
}

function formatBRL(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
