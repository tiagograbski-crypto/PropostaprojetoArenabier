/**
 * Overlay branco de Briefing / Pautas da Reunião (#pauta-briefing-view).
 * Navegação em abas (baixa carga cognitiva). Independente do tema noturno.
 */
import {
  BRIEFING_NOTES_STORAGE_KEY,
  meetingBriefing,
} from "../config/meetingBriefing.js";
import { meetingCalculatorDefaults } from "../config/meetingCalculatorDefaults.js";
import { mountMeetingCalculator } from "./mountMeetingCalculator.js";

export function createBriefingOverlay(host, briefing = meetingBriefing) {
  const data = briefing && typeof briefing === "object" ? briefing : meetingBriefing;
  const tabs = Array.isArray(data.tabs) ? data.tabs : [];
  const notesKey =
    data.notesStorageKey || BRIEFING_NOTES_STORAGE_KEY || "arena-bier-1973:briefing-notes";

  let open = false;
  let lastFocus = null;
  let calculator = null;
  let activeIndex = 0;
  let notesApi = { flush() {}, destroy() {} };

  const root = document.createElement("div");
  root.id = data.id || "pauta-briefing-view";
  root.className = "briefing-view";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `
    <div class="briefing-view__sheet" role="dialog" aria-modal="true" aria-labelledby="briefing-view-title" tabindex="-1" data-briefing-panel>
      <header class="briefing-view__head">
        <button class="briefing-view__back" type="button" data-briefing-close>
          ${escapeHtml(data.backLabel || "← Voltar ao site")}
        </button>
        <p class="briefing-view__kicker">${escapeHtml(data.kicker || "")}</p>
        <h1 class="briefing-view__title" id="briefing-view-title">${escapeHtml(data.title || "Pautas")}</h1>
        <p class="briefing-view__meta">
          <strong>${escapeHtml(data.venue || "")}</strong>
          ${data.city ? ` · ${escapeHtml(data.city)}` : ""}
        </p>
        ${data.intro ? `<p class="briefing-view__intro">${escapeHtml(data.intro)}</p>` : ""}
      </header>

      <div class="briefing-view__tabs-wrap">
        <div class="briefing-view__tablist" role="tablist" aria-label="Seções da pauta" data-briefing-tablist>
          ${tabs
            .map(
              (tab, index) => `
            <button
              type="button"
              class="briefing-view__tab${index === 0 ? " is-active" : ""}"
              role="tab"
              id="briefing-tab-${escapeHtml(tab.id)}"
              aria-controls="briefing-panel-${escapeHtml(tab.id)}"
              aria-selected="${index === 0 ? "true" : "false"}"
              tabindex="${index === 0 ? "0" : "-1"}"
              data-briefing-tab
              data-tab-index="${index}"
            >
              <span class="briefing-view__tab-index" aria-hidden="true">${index + 1}</span>
              <span class="briefing-view__tab-label">${escapeHtml(tab.label || `Aba ${index + 1}`)}</span>
            </button>`,
            )
            .join("")}
        </div>
      </div>

      <div class="briefing-view__body" data-briefing-body>
        ${tabs.map((tab, index) => renderTabPanel(tab, index, data)).join("")}
      </div>

      <div class="briefing-view__tab-nav" data-briefing-tab-nav>
        <button type="button" class="briefing-view__tab-nav-btn" data-tab-prev disabled>
          ← Anterior
        </button>
        <button type="button" class="briefing-view__tab-nav-btn briefing-view__tab-nav-btn--next" data-tab-next>
          Próxima aba →
        </button>
      </div>

      <footer class="briefing-view__foot">
        <p>${escapeHtml(data.footerNote || "")}</p>
        <button class="briefing-view__back briefing-view__back--foot" type="button" data-briefing-close>
          ${escapeHtml(data.backLabel || "← Voltar ao site")}
        </button>
      </footer>
    </div>
  `;

  host.appendChild(root);

  const panel = root.querySelector("[data-briefing-panel]");
  const tabButtons = [...root.querySelectorAll("[data-briefing-tab]")];
  const tabPanels = [...root.querySelectorAll("[data-briefing-tabpanel]")];
  const calcSlot = root.querySelector("[data-briefing-calculator-slot]");

  if (calcSlot) {
    // Título/lead já vêm da aba — evita H2 + dek duplicados (scroll gigante no mobile).
    calculator = mountMeetingCalculator(calcSlot, {
      ...meetingCalculatorDefaults,
      title: "",
      dek: "",
    });
  }

  root.querySelectorAll("[data-roster-name]").forEach((input) => {
    input.addEventListener("input", () => {
      const id = input.dataset.rosterPerson;
      const name = input.value.trim();
      calculator?.setPartnerName?.(id, name);
    });
  });

  root.querySelectorAll("[data-briefing-close]").forEach((btn) => {
    btn.addEventListener("click", close);
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = Number(btn.dataset.tabIndex);
      if (Number.isFinite(index)) selectTab(index, { focusTab: true });
    });
  });

  root.querySelector("[data-briefing-tablist]")?.addEventListener("keydown", onTabListKeydown);

  const prevBtn = root.querySelector("[data-briefing-tab-nav] [data-tab-prev]");
  const nextBtn = root.querySelector("[data-briefing-tab-nav] [data-tab-next]");
  prevBtn?.addEventListener("click", () => selectTab(activeIndex - 1, { focusTab: true }));
  nextBtn?.addEventListener("click", () => selectTab(activeIndex + 1, { focusTab: true }));

  notesApi = wireNotes(root, notesKey);

  document.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);
  selectTab(0, { focusTab: false, silent: true });

  function onTabListKeydown(event) {
    if (!tabs.length) return;
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    let next = activeIndex;
    if (event.key === "ArrowRight") next = (activeIndex + 1) % tabs.length;
    if (event.key === "ArrowLeft") next = (activeIndex - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    selectTab(next, { focusTab: true });
  }

  function selectTab(index, { focusTab = false, silent = false } = {}) {
    if (!tabs.length) return;
    const next = Math.max(0, Math.min(tabs.length - 1, index));
    activeIndex = next;

    tabButtons.forEach((btn, i) => {
      const selected = i === next;
      btn.classList.toggle("is-active", selected);
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) btn.focus({ preventScroll: true });
    });

    tabPanels.forEach((el, i) => {
      const selected = i === next;
      el.hidden = !selected;
      el.classList.toggle("is-active", selected);
    });

    if (prevBtn) prevBtn.disabled = next <= 0;
    if (nextBtn) nextBtn.disabled = next >= tabs.length - 1;

    // Compacta o cabeçalho longo nas abas densas (Sócios / Calculadora).
    root.classList.toggle("briefing-view--dense", next >= 2);

    if (!silent) {
      // Só o corpo das abas rola — cabeçalho/tabs/rodapé ficam fixos.
      const body = root.querySelector("[data-briefing-body]");
      if (body) body.scrollTop = 0;
      root.scrollTop = 0;
    }
  }

  function onKey(event) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === "hidden") notesApi.flush?.();
  }

  function onPageHide() {
    notesApi.flush?.();
  }

  function openOverlay() {
    if (open) return;
    lastFocus = document.activeElement;
    open = true;
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("briefing-open");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      panel?.focus?.({ preventScroll: true });
      root.scrollTop = 0;
      const body = root.querySelector("[data-briefing-body]");
      if (body) body.scrollTop = 0;
    });
  }

  function close() {
    if (!open) return;
    notesApi.flush?.();
    open = false;
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("briefing-open");
    document.body.style.overflow = "";
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus({ preventScroll: true });
    }
  }

  return {
    open: openOverlay,
    close,
    destroy() {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
      notesApi.flush?.();
      notesApi.destroy?.();
      notesApi = { flush() {}, destroy() {} };
      calculator?.destroy?.();
      calculator = null;
      close();
      root.remove();
    },
  };
}

function renderTabPanel(tab, index, data) {
  const id = tab.id || `tab-${index}`;
  const bullets =
    Array.isArray(tab.bullets) && tab.bullets.length
      ? `<ul class="briefing-view__list">${tab.bullets
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join("")}</ul>`
      : "";

  const cascade =
    Array.isArray(tab.cascade) && tab.cascade.length
      ? `<div class="briefing-view__cascade">
          <h3 class="briefing-view__cascade-title">${escapeHtml(tab.cascadeTitle || "Cascata")}</h3>
          <ol class="briefing-view__cascade-list">
            ${tab.cascade.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
          </ol>
        </div>`
      : "";

  const roster = tab.roster ? renderRoster(tab.roster) : "";
  const calculatorSlot = tab.showCalculator
    ? `<div data-briefing-calculator-slot></div>`
    : "";
  const notes = tab.showNotes ? renderNotes(data) : "";

  return `
    <section
      class="briefing-view__tabpanel${index === 0 ? " is-active" : ""}"
      role="tabpanel"
      id="briefing-panel-${escapeHtml(id)}"
      aria-labelledby="briefing-tab-${escapeHtml(id)}"
      data-briefing-tabpanel
      data-tab-index="${index}"
      ${index === 0 ? "" : "hidden"}
      tabindex="0"
    >
      <h2 class="briefing-view__section-title">${escapeHtml(tab.label || "")}</h2>
      ${
        tab.resolveTitle
          ? `<p class="briefing-view__resolve">${escapeHtml(tab.resolveTitle)}</p>`
          : ""
      }
      ${tab.lead ? `<p class="briefing-view__p">${escapeHtml(tab.lead)}</p>` : ""}
      ${bullets}
      ${cascade}
      ${roster}
      ${calculatorSlot}
      ${notes}
    </section>`;
}

function renderNotes(data) {
  return `
    <div class="briefing-notes" data-briefing-notes>
      <div class="briefing-notes__toolbar">
        <p class="briefing-notes__status" data-notes-status aria-live="polite">Pronto</p>
        <div class="briefing-notes__actions">
          <button type="button" class="briefing-notes__btn" data-notes-copy>Copiar</button>
          <button type="button" class="briefing-notes__btn briefing-notes__btn--danger" data-notes-clear>Limpar</button>
        </div>
      </div>
      <label class="briefing-notes__label" for="briefing-notes-field">
        Anotações da mesa
      </label>
      <textarea
        id="briefing-notes-field"
        class="briefing-notes__field"
        rows="12"
        maxlength="20000"
        data-notes-field
        placeholder="${escapeHtml(data.notesPlaceholder || "Anote o combinado da mesa…")}"
        spellcheck="true"
      ></textarea>
      <p class="briefing-notes__hint">${escapeHtml(data.notesHint || "")}</p>
    </div>`;
}

function wireNotes(root, storageKey) {
  const field = root.querySelector("[data-notes-field]");
  const status = root.querySelector("[data-notes-status]");
  const copyBtn = root.querySelector("[data-notes-copy]");
  const clearBtn = root.querySelector("[data-notes-clear]");
  if (!field) return { flush() {}, destroy() {} };

  let saveTimer = null;
  let statusTimer = null;
  let lastPersisted = null;

  try {
    const saved = window.localStorage.getItem(storageKey);
    if (typeof saved === "string") {
      field.value = saved;
      lastPersisted = saved;
    }
  } catch {
    setStatus("Sem armazenamento local");
  }

  field.addEventListener("input", () => {
    setStatus("Salvando…");
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      persistNotes(field.value);
    }, 280);
  });

  field.addEventListener("blur", () => {
    flush();
  });

  copyBtn?.addEventListener("click", async () => {
    flush();
    const text = field.value;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        field.focus();
        field.select();
        document.execCommand("copy");
        field.setSelectionRange(field.value.length, field.value.length);
      }
      setStatus("Copiado");
    } catch {
      setStatus("Não foi possível copiar");
    }
  });

  clearBtn?.addEventListener("click", () => {
    const ok = window.confirm(
      "Limpar as anotações desta mesa neste aparelho? Essa ação não tem volta.",
    );
    if (!ok) return;
    field.value = "";
    persistNotes("");
    setStatus("Limpo");
    field.focus();
  });

  function flush() {
    window.clearTimeout(saveTimer);
    saveTimer = null;
    if (field.value !== lastPersisted) persistNotes(field.value);
  }

  function persistNotes(value) {
    try {
      window.localStorage.setItem(storageKey, value);
      lastPersisted = value;
      setStatus("Salvo");
    } catch {
      setStatus("Falha ao salvar");
    }
  }

  function setStatus(label) {
    if (!status) return;
    status.textContent = label;
    status.classList.toggle("is-saved", label === "Salvo");
    window.clearTimeout(statusTimer);
    if (label === "Salvo" || label === "Copiado" || label === "Limpo") {
      statusTimer = window.setTimeout(() => {
        status.textContent = "Salvo";
        status.classList.add("is-saved");
      }, 1600);
    }
  }

  return {
    flush,
    destroy() {
      flush();
      window.clearTimeout(saveTimer);
      window.clearTimeout(statusTimer);
    },
  };
}

function renderRoster(roster) {
  const people = (Array.isArray(roster.participants) ? roster.participants : [])
    .slice()
    .sort((a, b) => (Number(a.dutyOrder) || 99) - (Number(b.dutyOrder) || 99));

  return `
    <div class="briefing-roster" data-briefing-roster>
      <p class="briefing-roster__event">${escapeHtml(roster.eventLabel || "Evento da data")}</p>
      <ol class="briefing-roster__list">
        ${people
          .map((person, index) => {
            const obligations = Array.isArray(person.obligations) ? person.obligations : [];
            return `
          <li class="briefing-roster__card" data-roster-id="${escapeHtml(person.id || "")}">
            <div class="briefing-roster__order" aria-hidden="true">${escapeHtml(person.dutyOrder || index + 1)}º</div>
            <div class="briefing-roster__main">
              <label class="briefing-roster__name-field">
                <span>Nome na data</span>
                <input
                  type="text"
                  maxlength="80"
                  data-roster-name
                  data-roster-person="${escapeHtml(person.id || "")}"
                  value="${escapeHtml(person.name || "")}"
                  placeholder="Preencher na mesa"
                  autocomplete="name"
                />
              </label>
              <p class="briefing-roster__role"><span>Função real</span> ${escapeHtml(person.role || "")}</p>
              <p class="briefing-roster__pct-hint">% sugerido no rateio: <strong>${escapeHtml(String(person.pct ?? 0))}%</strong></p>
              <p class="briefing-roster__obs-title">Obrigações nesta data</p>
              <ul class="briefing-roster__obs">
                ${obligations.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
              </ul>
            </div>
          </li>`;
          })
          .join("")}
      </ol>
    </div>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
