/**
 * Pauta / Briefing Técnico — reunião de abertura Arena Bier 1973.
 * Conteúdo em abas curtas (baixa carga cognitiva). Editável sem mexer no tema noturno.
 * Participantes da data: ver `meetingRoster.js`.
 */
import { meetingRoster } from "./meetingRoster.js";

/** Chave estável das anotações da mesa (não renomear — evita perda de rascunhos). */
export const BRIEFING_NOTES_STORAGE_KEY = "arena-bier-1973:briefing-notes";

export const meetingBriefing = {
  id: "pauta-briefing-view",
  triggerLabel: "BRIEFING",
  triggerAria: "Abrir briefing técnico e pautas da reunião",
  backLabel: "← Voltar ao site",
  title: "Pautas da Reunião",
  venue: "Arena Bier 1973 Bar e Bistrô",
  city: "Chapecó/SC",
  kicker: "Mesa ao vivo · uma aba por tema · anotações salvas no aparelho",
  intro:
    "Fluxo de mesa: abra a reunião do zero, resolva casa e sócios, rode os números e anote o combinado. Pouco texto por aba.",

  notesStorageKey: BRIEFING_NOTES_STORAGE_KEY,
  notesPlaceholder:
    "Escreva aqui o que a mesa decidiu (papéis, %, teto de mkt, pendências). Salva sozinho neste aparelho.",
  notesHint: "Autosave local · Copiar cola no Cursor · Limpar pede confirmação",

  tabs: [
    {
      id: "abertura",
      label: "Abertura",
      resolveTitle: "O que resolver aqui",
      lead: "Postura colaborativa com o dono do espaço e os parceiros — a base visual já existe; o que fecha a conta fecha juntos.",
      bullets: [
        "Portal e visual foram adiantados por iniciativa própria — prova de produto, não contrato fechado.",
        "Chegar à mesa com postura de parceria: ouvir a casa, alinhar sócios e só então fechar números.",
        "Decisões de mesa prevalecem sobre qualquer texto de prévia.",
        "Sair com: papéis claros, custo da noite, cascata de valores e o próximo passo.",
        "Evento-teste sugerido: Gin Night (19 DEZ) — confirmar ou trocar antes de divulgar.",
      ],
    },
    {
      id: "casa-equipe",
      label: "Casa & Equipe",
      resolveTitle: "O que resolver aqui",
      lead: "O que o grupo precisa fechar sobre o espaço físico, bar/cozinha, equipe, regras da casa e o que vai para a noite.",
      bullets: [
        "Capacidade e setores: salão, bistrô, camarotes, palco/pista — lotação segura e VIP.",
        "Portaria / painel: entrada, fila, +18, guarda-volumes e saída de emergência.",
        "Bar no pico: chopp, drinks e gins — estoque e tempo de serviço sustentáveis.",
        "Cozinha no pico: petiscos, tábuas e molhos — sem prato pesado de madrugada.",
        "Equipe: quem fecha, quantos no bar/cozinha/porta, horários de montagem e corte.",
        "Regra da casa nesta data: fixo, % receita ou % margem — valor antes do rateio dos sócios.",
        "Som, volume, janela de atração e ofertas relâmpago (quem autoriza e até quando).",
        "Lista curta do que a casa entrega na noite vs. o que o evento contrata à parte.",
      ],
    },
    {
      id: "socios-marketing",
      label: "Sócios & Marketing",
      resolveTitle: "O que resolver aqui",
      lead: "Sociedade por evento: papéis, cascata do lucro líquido e regra do marketing antecipado.",
      bullets: [
        "Modelo = sociedade por evento (conta própria por data), não sociedade eterna.",
        "Dono / aporte: casa, equipe base, energia, som — e capital se houver.",
        "Infra + projeto + marketing: portal, Pix, campanha, criativos e pré-venda (~40% sugerido).",
        "Marcos: promoter — comissão só com venda validada (?ref= + Pix/porta).",
        "Virt: apoio pontual — sem acumular mkt antecipado nem regra da casa.",
        "Cascata Justa: equipe → casa → capital (se abater) → mkt antecipado (se reembolsar) → promoters → lucro.",
        "Marketing adiantado antes das vendas: reembolso na conta da noite, antes do lucro líquido.",
        "Ata mínima: teto de mkt, quem adiantou, % casa, % de cada participante.",
      ],
      cascadeTitle: "Ordem da conta (lembrar na mesa)",
      cascade: [
        "1º Equipe & operação da noite",
        "2º Espaço / dono da casa",
        "3º Aporte de capital (se abater)",
        "4º Marketing antecipado (se reembolsar)",
        "5º Promoters por conversão real",
        "6º Lucro líquido dos participantes",
      ],
      roster: meetingRoster,
    },
    {
      id: "calculadora",
      label: "Calculadora",
      resolveTitle: "O que resolver aqui",
      lead: "Cenários, custos, casa e rateio — totais atualizam na hora. Confira se a soma dos % fecha 100%.",
      bullets: [],
      showCalculator: true,
    },
    {
      id: "anotacoes",
      label: "Anotações",
      resolveTitle: "O que resolver aqui",
      lead: "Campo livre da mesa. Autosave neste aparelho · Copiar · Limpar (com confirmação).",
      bullets: [],
      showNotes: true,
    },
  ],

  footerNote:
    "Uso interno da reunião · Arena Bier 1973 Bar e Bistrô · Chapecó/SC · Não substitui contrato.",
};
