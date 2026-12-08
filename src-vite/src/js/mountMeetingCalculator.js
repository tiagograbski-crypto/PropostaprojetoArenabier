/**
 * Calculadora interativa na tela branca de pautas (mesa / reunião).
 */
import { meetingCalculatorDefaults } from "../config/meetingCalculatorDefaults.js";
import {
  applyScenario,
  computeMeetingEconomics,
} from "./meetingCalculatorMath.js";

export function mountMeetingCalculator(host, defaults = meetingCalculatorDefaults) {
  if (!host) return { destroy() {} };

  const seed = cloneState(defaults);
  let baseSnapshot = cloneState(seed);
  let state = cloneState(seed);
  let partnerSeq = state.partners.length + 1;

  const root = document.createElement("section");
  root.className = "briefing-view__section briefing-calc";
  root.id = "briefing-calculadora";
  const titleHtml = defaults.title
    ? `<h2 class="briefing-view__section-title">${escapeHtml(defaults.title)}</h2>`
    : "";
  const dekHtml = defaults.dek
    ? `<p class="briefing-view__p">${escapeHtml(defaults.dek)}</p>`
    : "";
  root.innerHTML = `
    ${titleHtml}
    ${dekHtml}

    <div class="briefing-calc__scenarios" role="group" aria-label="Cenários rápidos">
      <span class="briefing-calc__scenarios-label">Cenários rápidos</span>
      <button type="button" class="briefing-calc__scenario" data-scenario="0.6">Cenário 60% (Cautela)</button>
      <button type="button" class="briefing-calc__scenario" data-scenario="1">Cenário 100% (Base)</button>
      <button type="button" class="briefing-calc__scenario" data-scenario="1.3">Cenário 130% (Lotado)</button>
      <button type="button" class="briefing-calc__scenario briefing-calc__scenario--ghost" data-save-base>Salvar como Base 100%</button>
    </div>

    <div class="briefing-calc__grid">
      <fieldset class="briefing-calc__card">
        <legend>Receitas estimadas</legend>
        ${moneyPair("qtdIngressos", "Qtd. ingressos/passes", "precoIngresso", "Preço ingresso (R$)")}
        ${moneyPair("qtdCamarotes", "Qtd. camarotes/mesas", "precoCamarote", "Preço camarote (R$)")}
        ${moneyPair("publicoEstimado", "Público estimado", "ticketMedioConsumo", "Ticket médio consumo (R$)")}
        <label class="briefing-calc__field briefing-calc__field--full">
          <span>Consumo direto (R$) — se &gt; 0, substitui público × ticket</span>
          <input type="number" inputmode="decimal" min="0" step="1" data-field="consumoDireto" />
        </label>
      </fieldset>

      <fieldset class="briefing-calc__card">
        <legend>Custos &amp; captação</legend>
        ${moneyPair("cmvPercent", "CMV bar/cozinha (%)", "cmvDireto", "CMV direto (R$) opcional")}
        <label class="briefing-calc__field briefing-calc__field--full">
          <span>Funcionários / equipe do evento (R$)</span>
          <input type="number" inputmode="decimal" min="0" step="50" data-field="equipeEvento" />
        </label>
        <label class="briefing-calc__field briefing-calc__field--full">
          <span>Produção, som &amp; insumos (R$)</span>
          <input type="number" inputmode="decimal" min="0" step="50" data-field="producaoSomInsumos" />
        </label>
        ${moneyPair("promotersPercent", "Comissão promoters (%)", "promotersDireto", "Comissão direta (R$) opcional")}
      </fieldset>

      <fieldset class="briefing-calc__card">
        <legend>Regra da casa / dono do espaço</legend>
        <label class="briefing-calc__field briefing-calc__field--full">
          <span>Modo</span>
          <select data-field="houseMode">
            <option value="fixed">Valor fixo (R$)</option>
            <option value="pctGross">% sobre receita bruta</option>
            <option value="pctMargin">% sobre margem / resultado</option>
          </select>
        </label>
        <label class="briefing-calc__field" data-house-fixed>
          <span>Valor fixo da casa (R$)</span>
          <input type="number" inputmode="decimal" min="0" step="50" data-field="houseValue" />
        </label>
        <label class="briefing-calc__field" data-house-pct>
          <span>% da casa</span>
          <input type="number" inputmode="decimal" min="0" max="100" step="0.5" data-field="housePercent" />
        </label>
        <p class="briefing-calc__hint">Valor exato da casa: <strong data-out="casa">R$ 0</strong></p>
      </fieldset>

      <fieldset class="briefing-calc__card">
        <legend>Aporte de capital (opcional)</legend>
        <label class="briefing-calc__field briefing-calc__field--full">
          <span>Capital aportado (R$)</span>
          <input type="number" inputmode="decimal" min="0" step="100" data-field="capitalAportado" />
        </label>
        <label class="briefing-calc__field briefing-calc__field--full">
          <span>Tratamento do aporte</span>
          <select data-field="capitalMode">
            <option value="abater">Abater / devolver capital antes do lucro</option>
            <option value="registrar">Apenas registrar aporte no resumo</option>
          </select>
        </label>
      </fieldset>

      <fieldset class="briefing-calc__card">
        <legend>Marketing antecipado / pré-venda</legend>
        <label class="briefing-calc__field briefing-calc__field--full">
          <span>Marketing antecipado antes da venda de ingressos (R$)</span>
          <input type="number" inputmode="decimal" min="0" step="50" data-field="marketingAntecipado" />
        </label>
        <label class="briefing-calc__field briefing-calc__field--full">
          <span>Tratamento do marketing antecipado</span>
          <select data-field="marketingMode">
            <option value="reembolsar">Reembolsar ao responsável do adiantamento na conta do evento (antes do lucro)</option>
            <option value="registrar">Apenas registrar no resumo (não abater)</option>
          </select>
        </label>
        <p class="briefing-calc__hint">Faz parte da entrega de infraestrutura + projeto + marketing. Valor reembolsado aparece no resumo antes do rateio.</p>
      </fieldset>
    </div>

    <div class="briefing-calc__results" aria-live="polite">
      <div class="briefing-calc__kpi">
        <span class="briefing-calc__kpi-label">Receita bruta total</span>
        <strong class="briefing-calc__kpi-value" data-out="receitaBruta">R$ 0</strong>
      </div>
      <div class="briefing-calc__kpi">
        <span class="briefing-calc__kpi-label">Custos + mkt antecipado + comissões + casa</span>
        <strong class="briefing-calc__kpi-value" data-out="totalCustosMkt">R$ 0</strong>
      </div>
      <div class="briefing-calc__kpi">
        <span class="briefing-calc__kpi-label">Reembolso marketing antecipado</span>
        <strong class="briefing-calc__kpi-value" data-out="mktReembolso">R$ 0</strong>
      </div>
      <div class="briefing-calc__kpi">
        <span class="briefing-calc__kpi-label">Total abatido na conta (custos + casa + capital + mkt se reembolsar)</span>
        <strong class="briefing-calc__kpi-value" data-out="totalCustos">R$ 0</strong>
      </div>
      <div class="briefing-calc__kpi briefing-calc__kpi--accent">
        <span class="briefing-calc__kpi-label">Lucro líquido final (a dividir)</span>
        <strong class="briefing-calc__kpi-value" data-out="lucro">R$ 0</strong>
      </div>
      <p class="briefing-calc__breakeven" data-out="breakeven"></p>
      <p class="briefing-calc__detail" data-out="detail"></p>
      <div class="briefing-calc__payouts" data-out="payouts"></div>
    </div>

    <div class="briefing-calc__partners">
      <div class="briefing-calc__partners-head">
        <h3 class="briefing-calc__partners-title">Sócios da data — nome, função, obrigações e rateio</h3>
        <button type="button" class="briefing-calc__add" data-add-partner>+ Participante</button>
      </div>
      <p class="briefing-calc__partners-hint">Ordenados pela obrigação na Cascata Justa (1º resolve a noite → depois divide lucro). Nomes preenchidos na seção 3.1 sobem automaticamente para cá.</p>
      <p class="briefing-calc__pct-alert" data-pct-alert hidden></p>
      <div class="briefing-calc__partners-table" data-partners-table></div>
    </div>
  `;

  host.appendChild(root);

  const partnersTable = root.querySelector("[data-partners-table]");
  const pctAlert = root.querySelector("[data-pct-alert]");

  root.addEventListener("input", onFieldChange);
  root.addEventListener("change", onFieldChange);
  root.addEventListener("click", onClick);

  sortPartners();
  syncInputsFromState();
  renderPartners();
  recalculate();

  function onFieldChange(event) {
    const field = event.target?.dataset?.field;
    if (!field) return;
    if (event.target.tagName === "SELECT") {
      state[field] = event.target.value;
    } else {
      state[field] = parseNum(event.target.value);
    }
    toggleHouseFields();
    recalculate();
  }

  function onClick(event) {
    const scenarioBtn = event.target.closest("[data-scenario]");
    if (scenarioBtn) {
      const factor = Number(scenarioBtn.dataset.scenario);
      state = applyScenario(baseSnapshot, factor);
      syncInputsFromState();
      renderPartners();
      recalculate();
      root.querySelectorAll("[data-scenario]").forEach((btn) => {
        btn.classList.toggle("is-active", btn === scenarioBtn);
      });
      return;
    }

    if (event.target.closest("[data-save-base]")) {
      baseSnapshot = cloneState(state);
      root.querySelectorAll("[data-scenario]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.scenario === "1");
      });
      return;
    }

    if (event.target.closest("[data-add-partner]")) {
      const nextOrder =
        Math.max(0, ...state.partners.map((p) => Number(p.dutyOrder) || 0)) + 1;
      state.partners.push({
        id: `p${partnerSeq++}`,
        name: "",
        role: "Função na data",
        obligations: "Descrever obrigações desta data",
        dutyOrder: nextOrder,
        pct: 0,
      });
      sortPartners();
      renderPartners();
      recalculate();
      return;
    }

    const remove = event.target.closest("[data-remove-partner]");
    if (remove) {
      const id = remove.dataset.removePartner;
      state.partners = state.partners.filter((p) => p.id !== id);
      sortPartners();
      renderPartners();
      recalculate();
    }
  }

  function onPartnerInput(event) {
    const row = event.target.closest("[data-partner-id]");
    if (!row) return;
    const id = row.dataset.partnerId;
    const partner = state.partners.find((p) => p.id === id);
    if (!partner) return;
    const key = event.target.dataset.partnerField;
    if (!key) return;
    if (key === "pct" || key === "dutyOrder") {
      partner[key] = parseNum(event.target.value);
      if (key === "dutyOrder") {
        sortPartners();
        renderPartners();
      }
    } else {
      partner[key] = event.target.value;
    }
    recalculate();
  }

  function sortPartners() {
    state.partners.sort(
      (a, b) => (Number(a.dutyOrder) || 99) - (Number(b.dutyOrder) || 99),
    );
  }

  function syncInputsFromState() {
    root.querySelectorAll("[data-field]").forEach((input) => {
      const key = input.dataset.field;
      if (key in state) input.value = state[key];
    });
    toggleHouseFields();
  }

  function toggleHouseFields() {
    const fixed = root.querySelector("[data-house-fixed]");
    const pct = root.querySelector("[data-house-pct]");
    const mode = state.houseMode;
    if (fixed) fixed.hidden = mode !== "fixed";
    if (pct) pct.hidden = mode === "fixed";
  }

  function renderPartners() {
    partnersTable.innerHTML = state.partners
      .map(
        (p) => `
        <article class="briefing-calc__partner-card" data-partner-id="${escapeHtml(p.id)}">
          <div class="briefing-calc__partner-card-top">
            <label class="briefing-calc__field">
              <span>Ordem obrigação</span>
              <input type="number" inputmode="numeric" min="1" max="20" step="1" data-partner-field="dutyOrder" value="${escapeHtml(p.dutyOrder ?? 99)}" aria-label="Ordem de obrigação" />
            </label>
            <label class="briefing-calc__field">
              <span>% rateio</span>
              <input type="number" inputmode="decimal" min="0" max="100" step="0.5" data-partner-field="pct" value="${escapeHtml(p.pct)}" aria-label="Percentual" />
            </label>
            <strong class="briefing-calc__partner-money" data-partner-value>${formatBRL(0)}</strong>
            <button type="button" class="briefing-calc__remove" data-remove-partner="${escapeHtml(p.id)}" aria-label="Remover participante">×</button>
          </div>
          <label class="briefing-calc__field briefing-calc__field--full">
            <span>Nome na data</span>
            <input type="text" maxlength="80" data-partner-field="name" value="${escapeHtml(p.name)}" placeholder="Preencher na mesa" aria-label="Nome do participante" />
          </label>
          <label class="briefing-calc__field briefing-calc__field--full">
            <span>Função real no evento</span>
            <input type="text" maxlength="120" data-partner-field="role" value="${escapeHtml(p.role)}" aria-label="Função" />
          </label>
          <label class="briefing-calc__field briefing-calc__field--full">
            <span>Obrigações nesta data</span>
            <textarea rows="2" maxlength="600" data-partner-field="obligations" aria-label="Obrigações">${escapeHtml(p.obligations || "")}</textarea>
          </label>
        </article>`,
      )
      .join("");
    partnersTable.querySelectorAll("[data-partner-field]").forEach((input) => {
      input.addEventListener("input", onPartnerInput);
    });
  }

  function recalculate() {
    const result = computeMeetingEconomics(state);
    setText("receitaBruta", formatBRL(result.receitaBruta));
    setText("totalCustosMkt", formatBRL(result.totalCustosComissoesCasa));
    setText(
      "mktReembolso",
      result.marketingMode === "reembolsar"
        ? formatBRL(result.marketingReembolso)
        : `${formatBRL(result.marketingAntecipado)} (só registro)`,
    );
    setText("totalCustos", formatBRL(result.totalCustosCasaPromoters));
    setText("lucro", formatBRL(result.lucroLiquido));
    setText("casa", formatBRL(result.casa));
    setText("breakeven", result.breakEven.label);

    const detailParts = [
      `Ingressos ${formatBRL(result.receitaIngressos)} · Camarotes ${formatBRL(result.receitaCamarotes)} · Consumo ${formatBRL(result.receitaConsumo)}`,
      `CMV ${formatBRL(result.cmv)} · Equipe ${formatBRL(result.equipeEvento)} · Produção ${formatBRL(result.producaoSomInsumos)} · Promoters ${formatBRL(result.promoters)} · Casa ${formatBRL(result.casa)}`,
      `Mkt antecipado ${formatBRL(result.marketingAntecipado)}${
        result.marketingMode === "reembolsar"
          ? ` → reembolso ${formatBRL(result.marketingReembolso)}`
          : " (não abatido)"
      }`,
    ];
    if (result.capitalAportado > 0) {
      detailParts.push(
        result.capitalMode === "abater"
          ? `Capital abatido: ${formatBRL(result.capitalAbatido)}`
          : `Capital registrado: ${formatBRL(result.capitalAportado)}`,
      );
    }
    setText("detail", detailParts.join(" · "));

    const payouts = root.querySelector('[data-out="payouts"]');
    if (payouts) {
      payouts.innerHTML = `
        <p class="briefing-calc__payouts-title">Lucro líquido final por participante</p>
        <ul class="briefing-calc__payouts-list">
          ${result.partners
            .map((row) => {
              const label = row.name?.trim() || row.role || "Participante";
              return `<li><span>${escapeHtml(label)} <em>(${escapeHtml(String(row.pct))}%)</em></span><strong>${formatBRL(row.value)}</strong></li>`;
            })
            .join("")}
        </ul>`;
    }

    const lucroNode = root.querySelector('[data-out="lucro"]');
    lucroNode?.classList.toggle("is-negative", result.lucroLiquido < 0);
    lucroNode?.classList.toggle("is-positive", result.lucroLiquido >= 0);

    if (!result.pctOk) {
      pctAlert.hidden = false;
      pctAlert.textContent = `Soma dos % = ${formatPct(result.pctSum)} (diferente de 100%). O rateio em R$ usa os % informados mesmo assim.`;
    } else {
      pctAlert.hidden = true;
      pctAlert.textContent = "";
    }

    result.partners.forEach((row) => {
      const el = partnersTable.querySelector(
        `[data-partner-id="${cssEscape(row.id)}"] [data-partner-value]`,
      );
      if (el) el.textContent = formatBRL(row.value);
    });
  }

  function setText(key, value) {
    const node = root.querySelector(`[data-out="${key}"]`);
    if (node) node.textContent = value;
  }

  return {
    setPartnerName(id, name) {
      const partner = state.partners.find((p) => p.id === id);
      if (!partner) return;
      partner.name = String(name || "");
      const input = partnersTable.querySelector(
        `[data-partner-id="${cssEscape(id)}"] [data-partner-field="name"]`,
      );
      if (input && input.value !== partner.name) input.value = partner.name;
      recalculate();
    },
    destroy() {
      root.remove();
    },
  };
}

function moneyPair(a, la, b, lb) {
  return `
    <label class="briefing-calc__field">
      <span>${escapeHtml(la)}</span>
      <input type="number" inputmode="decimal" min="0" step="1" data-field="${escapeHtml(a)}" />
    </label>
    <label class="briefing-calc__field">
      <span>${escapeHtml(lb)}</span>
      <input type="number" inputmode="decimal" min="0" step="0.5" data-field="${escapeHtml(b)}" />
    </label>
  `;
}

function cloneState(source) {
  return {
    ...source,
    partners: Array.isArray(source.partners)
      ? source.partners.map((p) => ({
          ...p,
          obligations: p.obligations || "",
          dutyOrder: Number(p.dutyOrder) || 99,
        }))
      : [],
  };
}

function parseNum(value) {
  const n = Number(String(value).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function formatBRL(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatPct(value) {
  return `${Number(value || 0).toLocaleString("pt-BR", {
    maximumFractionDigits: 1,
  })}%`;
}

function cssEscape(value) {
  if (typeof CSS !== "undefined" && CSS.escape) return CSS.escape(String(value));
  return String(value).replace(/"/g, '\\"');
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
