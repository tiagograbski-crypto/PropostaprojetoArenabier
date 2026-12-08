/**
 * Unit economics puro da calculadora de mesa (sem DOM).
 * Cascata: custos op. → promoters → casa → capital (se abater) → marketing antecipado (se reembolsar) → lucro.
 */

export function computeMeetingEconomics(input) {
  const qtdIngressos = num(input.qtdIngressos);
  const precoIngresso = num(input.precoIngresso);
  const qtdCamarotes = num(input.qtdCamarotes);
  const precoCamarote = num(input.precoCamarote);
  const publicoEstimado = num(input.publicoEstimado);
  const ticketMedioConsumo = num(input.ticketMedioConsumo);
  const consumoDireto = num(input.consumoDireto);

  const receitaIngressos = qtdIngressos * precoIngresso;
  const receitaCamarotes = qtdCamarotes * precoCamarote;
  const receitaConsumo =
    consumoDireto > 0 ? consumoDireto : publicoEstimado * ticketMedioConsumo;
  const receitaBruta = receitaIngressos + receitaCamarotes + receitaConsumo;

  const cmvDireto = num(input.cmvDireto);
  const cmvPercent = num(input.cmvPercent);
  const cmv =
    cmvDireto > 0 ? cmvDireto : receitaConsumo * (Math.max(0, cmvPercent) / 100);

  const equipeEvento = num(input.equipeEvento);
  const producaoSomInsumos = num(input.producaoSomInsumos);

  const promotersDireto = num(input.promotersDireto);
  const promotersPercent = num(input.promotersPercent);
  const basePromoters = receitaIngressos + receitaCamarotes;
  const promoters =
    promotersDireto > 0
      ? promotersDireto
      : basePromoters * (Math.max(0, promotersPercent) / 100);

  const custosOperacionais = cmv + equipeEvento + producaoSomInsumos;
  const custosAntesCasa = custosOperacionais + promoters;
  const margemAntesCasa = receitaBruta - custosAntesCasa;

  const houseMode = String(input.houseMode || "pctGross");
  const houseValue = num(input.houseValue);
  const housePercent = Math.max(0, num(input.housePercent));
  let casa = 0;
  if (houseMode === "fixed") {
    casa = houseValue;
  } else if (houseMode === "pctMargin") {
    casa = Math.max(0, margemAntesCasa) * (housePercent / 100);
  } else {
    casa = receitaBruta * (housePercent / 100);
  }

  const capitalAportado = Math.max(0, num(input.capitalAportado));
  const capitalMode = String(input.capitalMode || "abater");
  const capitalAbatido =
    capitalMode === "abater" && capitalAportado > 0 ? capitalAportado : 0;

  const marketingAntecipado = Math.max(0, num(input.marketingAntecipado));
  const marketingMode = String(input.marketingMode || "reembolsar");
  const marketingReembolso =
    marketingMode === "reembolsar" && marketingAntecipado > 0
      ? marketingAntecipado
      : 0;

  const totalCustosComissoesCasa =
    custosOperacionais + promoters + casa + marketingAntecipado;
  const totalCustosCasaPromoters =
    custosAntesCasa + casa + capitalAbatido + marketingReembolso;
  const lucroLiquido = receitaBruta - totalCustosCasaPromoters;

  const partners = Array.isArray(input.partners) ? input.partners : [];
  const pctSum = partners.reduce((sum, p) => sum + num(p.pct), 0);
  const partnerRows = partners.map((p) => {
    const pct = num(p.pct);
    const value = lucroLiquido * (pct / 100);
    return {
      id: p.id,
      name: p.name || "",
      role: p.role || "",
      pct,
      value: Number.isFinite(value) ? value : 0,
    };
  });

  const breakEven = estimateBreakEven({
    receitaBruta,
    lucroLiquido,
    qtdIngressos,
    precoIngresso,
    receitaCamarotes,
    receitaConsumo,
    custosAntesCasa,
    casa,
    capitalAbatido,
    marketingReembolso,
    houseMode,
    housePercent,
    houseValue,
  });

  return {
    receitaIngressos,
    receitaCamarotes,
    receitaConsumo,
    receitaBruta,
    cmv,
    equipeEvento,
    producaoSomInsumos,
    promoters,
    custosOperacionais,
    custosAntesCasa,
    margemAntesCasa,
    casa,
    capitalAportado,
    capitalAbatido,
    capitalMode,
    marketingAntecipado,
    marketingReembolso,
    marketingMode,
    totalCustosComissoesCasa,
    totalCustosCasaPromoters,
    lucroLiquido: Number.isFinite(lucroLiquido) ? lucroLiquido : 0,
    partners: partnerRows,
    pctSum,
    pctOk: Math.abs(pctSum - 100) < 0.05,
    breakEven,
  };
}

function estimateBreakEven(ctx) {
  const covered = ctx.lucroLiquido >= 0;
  const abatimentos = ctx.capitalAbatido + ctx.marketingReembolso;
  const otherRevenue = ctx.receitaCamarotes + ctx.receitaConsumo;
  const price = Math.max(0, ctx.precoIngresso);
  let ticketsNeeded = null;
  if (price > 0) {
    const houseOnGross = ctx.houseMode === "pctGross" ? ctx.housePercent / 100 : 0;
    if (ctx.houseMode === "pctGross") {
      const target =
        (ctx.custosAntesCasa + abatimentos - otherRevenue * (1 - houseOnGross)) /
        Math.max(0.0001, 1 - houseOnGross);
      ticketsNeeded = Math.max(0, Math.ceil(target / price));
    } else if (ctx.houseMode === "fixed") {
      const need =
        ctx.custosAntesCasa + ctx.houseValue + abatimentos - otherRevenue;
      ticketsNeeded = Math.max(0, Math.ceil(need / price));
    } else {
      const needMargem =
        abatimentos > 0
          ? abatimentos / Math.max(0.0001, 1 - ctx.housePercent / 100)
          : 0;
      const needRevenue = ctx.custosAntesCasa + needMargem;
      const needTickets = (needRevenue - otherRevenue) / price;
      ticketsNeeded = Math.max(0, Math.ceil(needTickets));
    }
  }

  const capitalCoverage =
    ctx.capitalAbatido > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((ctx.lucroLiquido + ctx.capitalAbatido) / ctx.capitalAbatido) * 100,
          ),
        )
      : null;

  const marketingCoverage =
    ctx.marketingReembolso > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((ctx.lucroLiquido + ctx.marketingReembolso) / ctx.marketingReembolso) *
              100,
          ),
        )
      : null;

  return {
    covered,
    ticketsNeeded,
    currentTickets: ctx.qtdIngressos,
    capitalCoverage,
    marketingCoverage,
    label: covered
      ? "Break-even coberto — resultado ≥ zero"
      : ticketsNeeded != null
        ? `Break-even ≈ ${ticketsNeeded} ingressos (hoje: ${ctx.qtdIngressos})`
        : "Abaixo do break-even",
  };
}

export function applyScenario(baseState, factor) {
  const f = Number(factor);
  const safe = Number.isFinite(f) && f > 0 ? f : 1;
  return {
    ...baseState,
    qtdIngressos: Math.round(num(baseState.qtdIngressos) * safe),
    qtdCamarotes: Math.round(num(baseState.qtdCamarotes) * safe),
    publicoEstimado: Math.round(num(baseState.publicoEstimado) * safe),
    consumoDireto:
      num(baseState.consumoDireto) > 0
        ? round2(num(baseState.consumoDireto) * safe)
        : num(baseState.consumoDireto),
  };
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
