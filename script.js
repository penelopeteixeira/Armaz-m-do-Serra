const root = document.documentElement;
const menuToggle = document.querySelector(".menu-toggle");
const mainNavigation = document.querySelector("#main-navigation");
const navigationLinks = document.querySelectorAll(".main-navigation a");
const mobileNavigation = document.querySelector(".mobile-bottom-navigation");

const ageGate = document.querySelector("#age-gate");
const ageGateConfirm = document.querySelector("#age-gate-confirm");
const ageGateDeny = document.querySelector("#age-gate-deny");
const ageGateContent = document.querySelector("#age-gate-content");
const ageGateDenied = document.querySelector("#age-gate-denied");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Age gate ---------- */

if (ageGate && ageGateConfirm && ageGateDeny && ageGateContent && ageGateDenied) {
  document.body.classList.add("age-gate-open");
  // O hero fica no estado inicial da coreografia até a confirmação de idade.
  root.classList.add("hero-pending");
  ageGateConfirm.focus();

  let gateClosed = false;

  const finishGate = () => {
    if (gateClosed) {
      return;
    }

    gateClosed = true;
    ageGate.hidden = true;
    ageGate.classList.remove("is-leaving");
    document.body.classList.remove("age-gate-open");
  };

  ageGateConfirm.addEventListener("click", () => {
    if (ageGate.classList.contains("is-leaving")) {
      return;
    }

    // Saída do gate e entrada do hero começam juntas: o título sobe
    // enquanto o véu ainda se dissolve, como um único gesto.
    ageGate.classList.add("is-leaving");
    root.classList.remove("hero-pending");
    root.classList.add("hero-play");

    // Quando a animação mais longa termina, remove a classe: o estado final é
    // igual ao estado padrão, e assim nenhuma animação concluída fica retendo
    // camadas na GPU.
    const heroImage = document.querySelector('[data-hero="image"] img');
    const endChoreography = () => root.classList.remove("hero-play");

    if (heroImage && !reducedMotion.matches) {
      heroImage.addEventListener("animationend", endChoreography, { once: true });
    }

    window.setTimeout(endChoreography, 2000);

    ageGate.addEventListener(
      "transitionend",
      (event) => {
        if (event.target === ageGate && event.propertyName === "opacity") {
          finishGate();
        }
      }
    );

    // Garantia caso transitionend não dispare (aba em segundo plano etc.).
    window.setTimeout(finishGate, 450);
  });

  ageGateDeny.addEventListener("click", () => {
    ageGateContent.hidden = true;
    ageGateDenied.hidden = false;

    const deniedTitle = ageGateDenied.querySelector("h2");

    if (deniedTitle) {
      deniedTitle.setAttribute("tabindex", "-1");
      deniedTitle.focus();
    }
  });

  ageGate.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") {
      return;
    }

    const focusableElements = ageGate.querySelectorAll(
      'button:not([hidden]), a[href], [tabindex]:not([tabindex="-1"])'
    );

    const visibleFocusableElements = Array.from(focusableElements).filter(
      (element) => !element.closest("[hidden]")
    );

    if (!visibleFocusableElements.length) {
      event.preventDefault();
      return;
    }

    const firstElement = visibleFocusableElements[0];
    const lastElement = visibleFocusableElements[visibleFocusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    }

    if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  });
}

/* ---------- Menu (tablet) ---------- */

if (menuToggle && mainNavigation) {
  const setMenu = (isOpen) => {
    mainNavigation.classList.toggle("is-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"
    );
    document.body.classList.toggle("menu-open", isOpen);
  };

  menuToggle.addEventListener("click", () => {
    setMenu(!mainNavigation.classList.contains("is-open"));
  });

  navigationLinks.forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mainNavigation.classList.contains("is-open")) {
      setMenu(false);
      menuToggle.focus();
    }
  });

  // Fecha ao tocar fora do painel.
  document.addEventListener("click", (event) => {
    if (
      mainNavigation.classList.contains("is-open") &&
      !mainNavigation.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      setMenu(false);
    }
  });
}

/* ---------- Seção atual na navegação ----------
   Só troca cor/estado (aria-current), sem movimento: acontece o tempo todo
   enquanto a pessoa rola, então não deve animar. */

const sectionLinks = Array.from(
  document.querySelectorAll('.main-navigation a[href^="#"], .mobile-bottom-navigation a[href^="#"]')
);

const sectionIds = [...new Set(sectionLinks.map((link) => link.getAttribute("href").slice(1)))];
const sections = sectionIds
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if ("IntersectionObserver" in window && sections.length) {
  let currentId = "";

  const setCurrent = (id) => {
    if (id === currentId) {
      return;
    }

    currentId = id;

    sectionLinks.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    // Mantém a pílula ativa visível na barra inferior do mobile.
    if (mobileNavigation && mobileNavigation.scrollWidth > mobileNavigation.clientWidth) {
      const activeLink = mobileNavigation.querySelector(`a[href="#${id}"]`);

      if (activeLink) {
        const target =
          activeLink.offsetLeft - (mobileNavigation.clientWidth - activeLink.offsetWidth) / 2;

        mobileNavigation.scrollTo({
          left: Math.max(0, target),
          behavior: reducedMotion.matches ? "auto" : "smooth",
        });
      }
    }
  };

  const visible = new Map();

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visible.set(entry.target.id, entry.target);
        } else {
          visible.delete(entry.target.id);
        }
      });

      // A seção ativa é a primeira (em ordem do documento) que cruza a faixa central.
      const active = sections.find((section) => visible.has(section.id));

      if (active) {
        setCurrent(active.id);
      }
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );

  sections.forEach((section) => observer.observe(section));
}

/* ---------- Transições entre seções, controladas pelo scroll ----------
   GSAP + ScrollTrigger com scrub: o progresso de cada timeline É a posição
   do scroll. Rolar para cima devolve exatamente os estados anteriores, e
   inverter no meio só muda o sentido, sem reinício. Nada de toggleActions.
   Scroll nativo: sem pin, sem normalizeScroll, sem bloquear a rolagem.

   Elenco (skill choreograph): só ganha movimento o que tem papel.
   Títulos, textos, FAQ, mapa e marcas ficam parados: são leitura ou
   interação, e um fade em cada seção seria ruído. */

const SCRUB = 0.4; // segundos para alcançar o scroll: suaviza a roda do mouse sem perder precisão

const initScrollMotion = () => {
  const { gsap, ScrollTrigger } = window;

  if (!gsap || !ScrollTrigger) {
    return; // sem a biblioteca, o site fica no estado final (estático)
  }

  gsap.registerPlugin(ScrollTrigger);

  // Curva do projeto (--ease-out: cubic-bezier(0.23, 1, 0.32, 1)), sem
  // aproximar com um ease embutido do GSAP.
  if (window.CustomEase) {
    gsap.registerPlugin(window.CustomEase);
    window.CustomEase.create("brand-out", "0.23, 1, 0.32, 1");
  } else {
    gsap.registerEase("brand-out", gsap.parseEase("power3.out"));
  }
  // Barra de endereço do mobile não dispara recálculo (evita saltos).
  ScrollTrigger.config({ ignoreMobileResize: true });

  const mm = gsap.matchMedia();

  mm.add(
    {
      desktop: "(min-width: 721px) and (prefers-reduced-motion: no-preference)",
      mobile: "(max-width: 720px) and (prefers-reduced-motion: no-preference)",
    },
    (context) => {
      const { desktop } = context.conditions;
      // Mobile: deslocamentos menores e sem parallax (colunas viram pilha,
      // a tela é estreita e o dedo rola rápido).
      const k = desktop ? 1 : 0.6;
      // Mesma curva do token --ease-out do style.css. Dentro do scrub ela
      // molda o trecho de rolagem, não o tempo.
      const ease = "brand-out";

      /* 1. Hero → Sobre (só desktop): o hero se desfaz em camadas.
         Lead: título (linhas sobem em velocidades diferentes, a primeira mais).
         Support: texto e botões acompanham, sem esmaecer (legibilidade).
         Arco desce devagar (mais fundo), legenda sobe rápido (mais perto).
         Usa a propriedade CSS independente `translate`, não `transform`:
         as animações CSS da entrada usam transform nos mesmos elementos, e
         as duas se somam em vez de brigar. Por isso a timeline existe desde
         o início e nunca "salta" para a posição do scroll ao ser criada. */
      if (desktop && document.querySelector(".hero-section")) {
        const lift = (selector, from, to) =>
          tl.fromTo(selector, { translate: `0px ${from}` }, { translate: `0px ${to}` }, 0);

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: ".hero-section",
            start: "top top",
            end: "bottom top",
            scrub: SCRUB,
          },
        });

        lift(".hero-title .line:nth-child(1)", "0px", "-90px");
        lift(".hero-title .line:nth-child(2)", "0px", "-66px");
        lift(".hero-title .line:nth-child(3)", "0px", "-46px");
        lift('[data-hero="copy"], [data-hero="actions"]', "0px", "-28px");
        lift(".hero-arch", "0%", "9%");
        lift(".hero-visual figcaption", "0px", "-70px");
      }

      /* 2. Sobre: os três pilares sobem em onda.
         Distâncias decrescentes (lead viaja mais) e intervalos que encolhem. */
      const aboutCards = gsap.utils.toArray(".about-card");

      if (aboutCards.length) {
        const tl = gsap.timeline({
          defaults: { ease },
          scrollTrigger: {
            trigger: ".about-cards",
            start: "top 88%",
            end: "top 52%",
            scrub: SCRUB,
          },
        });

        [36, 28, 22].forEach((distance, i) => {
          if (aboutCards[i]) {
            tl.fromTo(
              aboutCards[i],
              { y: distance * k, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.6 },
              [0, 0.16, 0.28][i]
            );
          }
        });
      }

      /* 3. Produtos: cada foto abre de baixo para cima (clip-path) enquanto o
         card sobe. A coluna define o atraso, recalculado a cada resize
         (start como função), então a onda corre da esquerda para a direita
         em qualquer largura. A imagem em si fica livre para o hover. */
      const productCards = gsap.utils.toArray(".product-card");
      const columnOf = (card) => {
        const left = card.getBoundingClientRect().left;
        const lefts = [...new Set(productCards.map((c) => Math.round(c.getBoundingClientRect().left)))].sort(
          (a, b) => a - b
        );
        return Math.max(0, lefts.indexOf(Math.round(left)));
      };

      productCards.forEach((card) => {
        const media = card.querySelector(".product-media");
        const content = card.querySelector(".product-card-content");

        const tl = gsap.timeline({
          defaults: { ease },
          scrollTrigger: {
            trigger: card,
            start: () => `top ${96 - columnOf(card) * 5}%`,
            end: () => `top ${62 - columnOf(card) * 5}%`,
            scrub: SCRUB,
            invalidateOnRefresh: true,
          },
        });

        tl.fromTo(card, { y: 48 * k }, { y: 0, duration: 1 }, 0);

        if (media) {
          tl.fromTo(
            media,
            { clipPath: "inset(22% 0% 0% 0% round 0.4rem)" },
            { clipPath: "inset(0% 0% 0% 0% round 0.4rem)", duration: 1 },
            0
          );
        }

        if (content) {
          tl.fromTo(content, { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.35);
        }
      });

      /* 4. Presentes (só desktop): parallax contínuo da galeria. Cada foto
         corre a uma velocidade; o arco (primeira) viaja mais. Linear porque
         é movimento constante ligado ao scroll. */
      if (desktop) {
        const galleryImages = gsap.utils.toArray(".gallery-grid img");
        const travel = [70, -40, 46, -56];

        if (galleryImages.length) {
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: ".gifts-section",
              start: "top bottom",
              end: "bottom top",
              scrub: SCRUB,
            },
          });

          galleryImages.forEach((img, i) => {
            const t = travel[i % travel.length];
            tl.fromTo(img, { y: t / 2 }, { y: -t / 2 }, 0);
          });
        }
      }

      /* 5. Como funciona: causa e efeito. O filete de latão percorre o topo e
         cada passo surge quando o filete chega à sua coluna. No mobile os
         passos empilham, então o filete corre e os passos seguem em ordem. */
      const stepsGrid = document.querySelector(".steps-grid");
      const steps = gsap.utils.toArray(".step-card");

      if (stepsGrid && steps.length) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stepsGrid,
            start: "top 86%",
            end: desktop ? "top 40%" : "bottom 70%",
            scrub: SCRUB,
          },
        });

        tl.fromTo(stepsGrid, { "--rule": 0 }, { "--rule": 1, duration: 1, ease: "none" }, 0);

        steps.forEach((step, i) => {
          const at = [0.02, 0.3, 0.55][i] ?? i * 0.25;
          const number = step.querySelector(".step-number");
          const text = step.querySelectorAll("h3, p");

          if (number) {
            tl.fromTo(number, { y: 40 * k, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease }, at);
          }

          if (text.length) {
            tl.fromTo(text, { y: 14 * k, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease }, at + 0.08);
          }
        });
      }

      /* 6. CTA final: o cartão "abre" (clip-path com o mesmo raio) e o
         conteúdo sobe junto, na mesma família de tempo. */
      const finalCard = document.querySelector(".final-cta-card");

      if (finalCard) {
        const tl = gsap.timeline({
          defaults: { ease },
          scrollTrigger: {
            trigger: finalCard,
            start: "top 92%",
            end: "top 50%",
            scrub: SCRUB,
          },
        });

        tl.fromTo(
          finalCard,
          { clipPath: `inset(8% ${desktop ? 6 : 3}% 8% ${desktop ? 6 : 3}% round 0.75rem)` },
          { clipPath: "inset(0% 0% 0% 0% round 0.75rem)", duration: 1 },
          0
        ).fromTo(
          ".final-cta-content, .final-cta-box",
          { y: 30 * k },
          { y: 0, duration: 1 },
          0
        );
      }

      /* 7. Rodapé: a marca d'água desliza na horizontal enquanto o rodapé
         entra. Decoração, linear, cortada pelo próprio parágrafo. */
      const wordmark = document.querySelector(".footer-wordmark > span");

      if (wordmark) {
        gsap.fromTo(
          wordmark,
          { xPercent: 8 * k },
          {
            xPercent: -4 * k,
            ease: "none",
            scrollTrigger: {
              trigger: ".site-footer",
              start: "top bottom",
              end: "bottom bottom",
              scrub: SCRUB,
            },
          }
        );
      }
    }
  );

  // Imagens lazy mudam a altura da página ao carregar: recalcula as posições.
  window.addEventListener("load", () => ScrollTrigger.refresh());
};

initScrollMotion();
