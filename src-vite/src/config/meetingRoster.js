/**
 * Participantes da data — nome × função real × obrigações.
 * Ordenados por `dutyOrder` (menor = obrigação mais prioritária na cascata).
 * % padrão: Infra+Projeto+Marketing ~40% · Dono/Aporte ~45% · Promoter ~10% · Apoio ~5%.
 */
export const meetingRoster = {
  eventLabel: "Gin Night — 19 DEZ (evento-teste)",
  dek: "Lista daquela data: quem é quem, o que entrega e em que ordem de obrigação. Ajuste nomes na mesa; a ordem segue a Cascata Justa (inclui marketing antecipado antes do lucro).",

  participants: [
    {
      id: "infra-projeto-mkt",
      dutyOrder: 1,
      name: "",
      role: "Infraestrutura + Projeto + Marketing (montagem e execução)",
      obligations: [
        "Entregar infraestrutura técnica/visual do portal e do projeto da noite.",
        "Montar e executar o marketing da data (criativos, campanha, canais) até a abertura de vendas e durante a pré-venda.",
        "Definir e registrar o teto de marketing antecipado (antes da venda de ingressos) e quem adiantou o valor.",
        "Conferir na conta do evento o reembolso/abatimento desse marketing antes da divisão do lucro líquido.",
      ],
      pct: 40,
    },
    {
      id: "dono-aporte",
      dutyOrder: 2,
      name: "",
      role: "Dono do espaço / Aporte da casa",
      obligations: [
        "Definir a regra da casa nesta data (fixo, % receita ou % margem).",
        "Liberar setores, som, energia e equipe base do endereço.",
        "Se houver aporte além da casa: valor, finalidade e se abate antes do lucro.",
      ],
      pct: 45,
    },
    {
      id: "promoter-marcos",
      dutyOrder: 3,
      name: "Marcos",
      role: "Promoter / captação (conversão real)",
      obligations: [
        "Captação com links ?ref= e comissão só sobre venda validada (Pix + porta).",
        "Alinhar divulgação ao tom oficial e às ofertas da casa.",
        "Sem corte por promessa de público sem conversão.",
      ],
      pct: 10,
    },
    {
      id: "apoio-virt",
      dutyOrder: 4,
      name: "Virt",
      role: "Apoio operacional / Virt",
      obligations: [
        "Apoio pontual na data conforme combinado na mesa.",
        "Não acumular obrigação de marketing antecipado nem de regra da casa.",
      ],
      pct: 5,
    },
  ],
};

/** Sócios da calculadora derivados do roster. */
export function rosterToCalculatorPartners(roster = meetingRoster) {
  return (roster.participants || [])
    .slice()
    .sort((a, b) => (a.dutyOrder || 99) - (b.dutyOrder || 99))
    .map((p) => ({
      id: p.id,
      name: p.name || "",
      role: p.role || "",
      obligations: Array.isArray(p.obligations)
        ? p.obligations.join(" ")
        : String(p.obligations || ""),
      dutyOrder: Number(p.dutyOrder) || 99,
      pct: Number(p.pct) || 0,
    }));
}
