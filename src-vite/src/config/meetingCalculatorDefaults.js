/**
 * Defaults da calculadora de mesa (Gin Night / Arena Bier 1973).
 * Só alimenta o overlay branco — não altera checkout público.
 * Sócios vêm do roster (nome × função × obrigações × ordem).
 */
import { rosterToCalculatorPartners } from "./meetingRoster.js";

export const meetingCalculatorDefaults = {
  title: "8. Calculadora de Investimento, Marketing, Casa & Divisão por Evento",
  dek: "Totais atualizam na hora. Marketing antecipado (pré-venda) pode ser reembolsado antes do lucro. Rateio padrão: Infra+Projeto+Mkt 40% · Dono/Aporte 45% · Promoter 10% · Apoio 5% — tudo editável. Cenários 60/100/130%.",

  /** Snapshot “Base 100%” — cenários multiplicam vendas/público a partir daqui. */
  qtdIngressos: 120,
  precoIngresso: 55,
  qtdCamarotes: 4,
  precoCamarote: 260,
  publicoEstimado: 180,
  ticketMedioConsumo: 75,
  /** Se > 0, substitui publico × ticket médio. */
  consumoDireto: 0,

  cmvPercent: 30,
  /** Se > 0, substitui % sobre consumo. */
  cmvDireto: 0,

  equipeEvento: 3200,
  producaoSomInsumos: 1800,

  promotersPercent: 10,
  /** Se > 0, substitui % sobre ingressos+camarotes. */
  promotersDireto: 0,

  /** fixed | pctGross | pctMargin */
  houseMode: "pctGross",
  houseValue: 2500,
  housePercent: 20,

  capitalAportado: 0,
  /** abater | registrar */
  capitalMode: "abater",

  /**
   * Marketing antecipado / pré-venda (antes da venda de ingressos).
   * reembolsar = abate na conta do evento antes do lucro líquido.
   * registrar = só aparece no resumo, sem abater.
   */
  marketingAntecipado: 2500,
  marketingMode: "reembolsar",

  partners: rosterToCalculatorPartners(),
};
