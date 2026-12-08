# Arena Bier 1973 — Gin Night

Portal mobile-first da temporada na **Arena Bier 1973 Bar e Bistrô** (Chapecó). Abertura com **Gin Night (19 DEZ)** — Welcome Gin + taça exclusiva + 2º Gin com 80% OFF —, preloader jateado, hero + vidro militar/ouro 22K, credibilidade, experiência, ingressos, carrossel de capítulos, setores, FAQ e rodapé.

## Estrutura de pastas

```
├── index.html
├── package.json
├── vite.config.js
├── public/                 # assets estáticos
│   ├── brand/              # hero, OG, preloader, rodapé
│   ├── events/             # pôsteres 4:5 da agenda
│   ├── images/             # apoio + menu/
│   │   └── menu/           # fotos do cardápio
│   └── video/              # MP4 opcional do hero
├── src/
│   ├── config/             # eventConfig, briefing, calculadora
│   ├── js/                 # mounts e lógica
│   ├── styles/             # CSS (tema noite + briefing branco)
│   └── utils/              # Pix BR Code
└── .github/workflows/      # deploy GitHub Pages
```

Cada pasta de asset tem um `README.md` explicando o que colocar lá.

## Rodar no celular (mesma rede Wi-Fi)

```bash
npm install
npm run dev
```

O Vite sobe em `0.0.0.0:4731` e imprime um endereço **Network**. No celular, abra esse endereço. Exemplo: `http://192.168.0.12:4731`.

O computador e o celular precisam estar no mesmo Wi-Fi. Se a página não abrir, libere a porta **4731** no firewall.

Para achar o IP da máquina:

- macOS: `ipconfig getifaddr en0`
- Windows: `ipconfig` (IPv4 do adaptador Wi-Fi)
- Linux: `hostname -I`

## Build

```bash
npm run build
npm run preview
```

Na Vercel, o framework é Vite. O build publica a pasta `dist`. Não há variável de ambiente.

## GitHub Pages (deploy provisório)

O `vite.config.js` usa `base: './'` para assets relativos em qualquer subcaminho. Cada push em `main` dispara `.github/workflows/deploy.yml` (`npm ci` → `npm run build` → publica `dist/`).

No repositório: **Settings → Pages → Source: GitHub Actions**.

## Trocar o evento

Edite `src/config/eventConfig.js`: nome, data, textos, porcentagem do lote, link do ingresso e, se quiser, um `.mp4` de fundo (`videoSrc`). Sem vídeo, o palco fica com foto de hero, névoa e grão.

## Produção (obrigatório)

No mesmo `eventConfig.js`, preencha antes de publicar com checkout real:

- `pix.key` — chave Pix da casa (CNPJ, e-mail, EVP ou telefone `+55…`). Vazio = checkout sem QR (só handoff WhatsApp).
- `whatsappNumber` — só dígitos com DDI, ex. `5549999999999`. Usado no comprovante Pix e na lista VIP.

## Briefing / Pautas da reunião

No topo do hero, ao lado do ícone ↻ (que só repete a animação de entrada), o botão discreto **BRIEFING** abre a tela branca `#pauta-briefing-view` com a pauta de sociedade/operação/promoters. Atalho: `Alt+B`. Conteúdo editável em `src/config/meetingBriefing.js`.

No final da pauta há a **calculadora de mesa** (receitas, CMV, equipe, regra da casa, **marketing antecipado/pré-venda com reembolso**, capital, break-even, cenários 60/100/130% e rateio). Defaults em `src/config/meetingCalculatorDefaults.js`.

Participantes da data (nome, função, obrigações): `src/config/meetingRoster.js` — padrão sugerido Infra+Projeto+Mkt 40% · Dono/Aporte 45% · Promoter 10% · Apoio 5%.

## Arquitetura

- `src/config/eventConfig.js` — cópia e números (SSOT)
- `src/styles/hero-stage.css` — hero, vidro militar, ouro 22K, scrollbar
- `src/js/hazeCanvas.js` — névoa volumétrica em canvas
- `src/js/heroChoreography.js` — timeline GSAP e `replayIntro()`
- `src/js/mountHero.js` — monta o palco a partir do config
- `src/js/scheduleCarousel.js` — carrossel com drag, setas e progresso
- `src/styles/schedule-carousel.css` — carrossel com peek + setas Ouro 22K
- `src/js/mountTickets.js` / `mountTicketDrawer.js` — vitrine + Pix (configure `pix.key`)
- `src/js/mountMenuDrawer.js` — hub Bebidas/Comidas + cards com foto
- `src/js/glassSpotlight.js` — spotlight no cursor sobre o vidro (desktop)
- `src/js/mountVenue.js` / `floatingNav.js` — local e top bar
- `src/styles/site-chrome.css` — dobras, nav e drawer
- `src/main.js` — liga os módulos

O botão ↻ no topo repete a entrada. `prefers-reduced-motion` mostra o hero parado.
Fotos opcionais dos cards ficam em `public/events/`; sem arquivo, o card usa o gradiente atmosférico.

Cormorant Garamond e Plus Jakarta Sans estão embutidas via Fontsource.
