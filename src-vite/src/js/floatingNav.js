/**
 * Navegação híbrida 2026 — sticky glass + Cardápio Bistrô off-canvas.
 */

const LINKS = [
  { id: "inicio", label: "Início" },
  { id: "experiencia", label: "A Casa" },
  { id: "agenda", label: "Programação" },
  { id: "ingressos", label: "Passes VIP" },
  { id: "local", label: "Local" },
];

export function mountFloatingNav(host, { onOpenMenu } = {}) {
  const bar = document.createElement("header");
  bar.className = "site-topbar glass-military-gold gold-22k-border floating-relief-glass";
  bar.setAttribute("aria-label", "Navegação do evento");
  bar.innerHTML = `
    <div class="site-topbar__inner">
      <a class="site-topbar__brand" href="#inicio" data-nav-link="inicio">
        <span class="site-topbar__brand-primary">ARENA BIER 1973</span>
        <span class="site-topbar__brand-secondary">BAR &amp; BISTRÔ</span>
      </a>
      <nav class="site-topbar__nav" aria-label="Seções">
        <ul class="site-topbar__list">
          ${LINKS.map(
            (link) => `
            <li>
              <a class="site-topbar__link" href="#${link.id}" data-nav-link="${link.id}">
                ${link.label}
              </a>
            </li>`,
          ).join("")}
        </ul>
      </nav>
      <button class="site-topbar__menu btn-luxury-gold" type="button" data-open-menu>
        <span>CARDÁPIO BISTRÔ</span>
      </button>
    </div>
  `;
  host.appendChild(bar);

  let visible = false;
  let ticking = false;

  const syncVisibility = () => {
    const pastHero = window.scrollY > window.innerHeight * 0.42;
    setVisible(pastHero);
  };

  const setVisible = (next) => {
    if (visible === next) return;
    visible = next;
    bar.classList.toggle("is-visible", next);
    document.documentElement.classList.toggle("has-site-topbar", next);
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      syncVisibility();
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  syncVisibility();

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleEntries = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      const top = visibleEntries[0];
      if (!top?.target?.id) return;
      bar.querySelectorAll("[data-nav-link]").forEach((link) => {
        const active = link.dataset.navLink === top.target.id;
        link.classList.toggle("is-active", active);
      });
    },
    { rootMargin: "-20% 0px -55% 0px", threshold: [0.15, 0.4, 0.65] },
  );

  for (const link of LINKS) {
    const section = document.getElementById(link.id);
    if (section) observer.observe(section);
  }

  bar.querySelectorAll("[data-nav-link]").forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const id = anchor.dataset.navLink;
      const section = document.getElementById(id);
      if (!section) return;
      event.preventDefault();
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  bar.querySelector("[data-open-menu]")?.addEventListener("click", () => {
    onOpenMenu?.();
  });

  return {
    destroy() {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
      document.documentElement.classList.remove("has-site-topbar");
      bar.remove();
    },
  };
}
