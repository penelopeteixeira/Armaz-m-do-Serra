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

/* ---------- Motion por scroll: direção editorial, Nível 2 ----------
   Ritmo da página (alto · silêncio · médio · médio · alto · silêncio):

   Hero ........... ALTO    entrada CSS + saída em camadas de profundidade
   Sobre .......... SILÊNCIO leitura: texto, pilares e marcas parados
   Produtos ....... MÉDIO   uma revelação (o card principal) + profundidade
                            dentro das molduras dos demais
   Presentes ...... MÉDIO   a colagem se arruma e para; o texto não se move
   Como funciona .. ALTO    narrativa: o filete percorre os passos e
                            preenche cada número quando chega nele
   Loja, FAQ, CTA . SILÊNCIO mapa, perguntas e o convite final em repouso
   Rodapé ......... assinatura: a marca d'água desliza de leve

   Tudo com scrub (o progresso É a posição do scroll), então rolar para cima
   devolve exatamente os estados anteriores. Sem pin, sem normalizeScroll,
   sem toggleActions. Os deslocamentos usam a propriedade CSS `translate`
   (independente de `transform`), para nunca brigar com a entrada do hero
   nem com o hover dos produtos. */

const SCRUB = 0.4; // segundos para alcançar o scroll: suaviza a roda sem perder precisão

const initScrollMotion = () => {
  const { gsap, ScrollTrigger } = window;

  if (!gsap || !ScrollTrigger) {
    return; // sem a biblioteca, o site fica no estado final (estático)
  }

  gsap.registerPlugin(ScrollTrigger);

  // Curva do projeto (--ease-out: cubic-bezier(0.23, 1, 0.32, 1)).
  if (window.CustomEase) {
    gsap.registerPlugin(window.CustomEase);
    window.CustomEase.create("brand-out", "0.23, 1, 0.32, 1");
  } else {
    gsap.registerEase("brand-out", gsap.parseEase("power3.out"));
  }

  // Barra de endereço do mobile não dispara recálculo (evita saltos).
  ScrollTrigger.config({ ignoreMobileResize: true });

  const mm = gsap.matchMedia();
  const move = (y, x = "0px") => ({ translate: `${x} ${y}` });

  mm.add(
    {
      desktop: "(min-width: 961px)",
      tablet: "(min-width: 721px) and (max-width: 960px)",
      mobile: "(max-width: 720px)",
      motion: "(prefers-reduced-motion: no-preference)",
    },
    (context) => {
      const { desktop, tablet, mobile, motion } = context.conditions;
      const wide = desktop || tablet;

      /* Como funciona: o número se preenche de latão. É mudança de cor,
         não de posição, então fica também com movimento reduzido. */
      const stepsGrid = document.querySelector(".steps-grid");
      const steps = gsap.utils.toArray(".step-card");
      const fill = (number) =>
        gsap.fromTo(
          number,
          { color: "rgba(224, 189, 133, 0)" },
          { color: "rgba(224, 189, 133, 0.92)", ease: "none" }
        );

      if (!motion) {
        steps.forEach((step) => {
          const number = step.querySelector(".step-number");

          if (number) {
            gsap.fromTo(
              number,
              { color: "rgba(224, 189, 133, 0)" },
              {
                color: "rgba(224, 189, 133, 0.92)",
                ease: "none",
                scrollTrigger: { trigger: step, start: "top 75%", end: "top 55%", scrub: true },
              }
            );
          }
        });

        return;
      }

      /* 1. Hero → Sobre (desktop/tablet). Profundidade na saída: o título
         sobe mais rápido que a página, linha a linha (a primeira viaja mais);
         o arco fica para trás; a legenda, que está "na frente", sobe mais.
         Ritmo: começa no topo e termina quando o hero sai. */
      if (wide && document.querySelector(".hero-section")) {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: ".hero-section",
            start: "top top",
            end: "bottom top",
            scrub: SCRUB,
          },
        });

        tl.fromTo(".hero-title .line:nth-child(1)", move("0px"), move("-90px"), 0)
          .fromTo(".hero-title .line:nth-child(2)", move("0px"), move("-66px"), 0)
          .fromTo(".hero-title .line:nth-child(3)", move("0px"), move("-46px"), 0)
          .fromTo('[data-hero="copy"], [data-hero="actions"]', move("0px"), move("-28px"), 0)
          .fromTo(".hero-arch", move("0%"), move("9%"), 0)
          .fromTo(".hero-visual figcaption", move("0px"), move("-70px"), 0);
      }

      /* 2. Produtos — a única revelação de imagem da página.
         O card principal (Vinhos) abre como uma janela que se alarga até a
         moldura, sempre parcialmente visível (nada fica escondido de quem
         rola rápido). Termina antes do card chegar ao centro da tela. */
      const featureMedia = document.querySelector(".product-card-feature .product-media");

      if (featureMedia) {
        const inset = mobile ? "6% 5% 6% 5%" : "12% 9% 12% 9%";

        gsap.fromTo(
          featureMedia,
          { clipPath: `inset(${inset} round 0.4rem)` },
          {
            clipPath: "inset(0% 0% 0% 0% round 0.4rem)",
            ease: "brand-out",
            scrollTrigger: {
              trigger: featureMedia,
              start: "top 92%",
              end: mobile ? "top 45%" : "top 30%",
              scrub: SCRUB,
            },
          }
        );
      }

      /* Os outros cinco cards não "entram": já estão lá. A foto desliza
         dentro da própria moldura enquanto o card atravessa a tela —
         profundidade discreta, linear, só em telas largas. */
      if (wide) {
        root.classList.add("has-frame-depth");

        gsap.utils.toArray(".product-card:not(.product-card-feature) .product-image").forEach((img) => {
          gsap.fromTo(img, move("-4.5%"), {
            ...move("4.5%"),
            ease: "none",
            scrollTrigger: {
              trigger: img.closest(".product-card"),
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          });
        });
      }

      /* 3. Presentes (desktop) — a colagem se arruma. As quatro fotos chegam
         de alturas diferentes e se acomodam na composição quando a galeria
         alcança o terço superior; daí em diante ficam paradas para a leitura.
         O arco (primeira foto) é o lead e viaja mais. */
      if (desktop) {
        const gallery = gsap.utils.toArray(".gallery-grid img");
        const from = ["150px", "70px", "190px", "110px"];

        if (gallery.length) {
          const tl = gsap.timeline({
            defaults: { ease: "brand-out" },
            scrollTrigger: {
              trigger: ".gallery-grid",
              start: "top bottom",
              end: "top 22%",
              scrub: SCRUB,
            },
          });

          gallery.forEach((img, i) => {
            tl.fromTo(img, move(from[i % from.length]), { ...move("0px"), duration: 1 }, i === 0 ? 0 : 0.06 + i * 0.03);
          });
        }
      }

      /* 4. Como funciona — causa e efeito. O filete de latão percorre o topo
         e cada número se preenche no instante em que o filete o alcança.
         Textos e títulos ficam parados (são lidos). No mobile os passos
         empilham: o filete corre sozinho e cada número se preenche ao
         cruzar a parte de cima da tela. */
      if (stepsGrid && steps.length) {
        if (wide) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: stepsGrid,
              start: "top 82%",
              end: "top 40%",
              scrub: SCRUB,
            },
          });

          tl.fromTo(stepsGrid, { "--rule": 0 }, { "--rule": 1, duration: 1, ease: "none" }, 0);

          // Cada número começa quando o filete chega à borda da sua coluna.
          steps.forEach((step, i) => {
            const number = step.querySelector(".step-number");
            if (number) {
              const at = step.offsetLeft / stepsGrid.offsetWidth;
              tl.add(fill(number).duration(0.16), Math.min(at, 0.84));
            }
          });
        } else {
          gsap.fromTo(
            stepsGrid,
            { "--rule": 0 },
            {
              "--rule": 1,
              ease: "none",
              scrollTrigger: { trigger: stepsGrid, start: "top 88%", end: "top 60%", scrub: SCRUB },
            }
          );

          steps.forEach((step) => {
            const number = step.querySelector(".step-number");
            if (number) {
              gsap.fromTo(
                number,
                { color: "rgba(224, 189, 133, 0)" },
                {
                  color: "rgba(224, 189, 133, 0.92)",
                  ease: "none",
                  scrollTrigger: { trigger: step, start: "top 72%", end: "top 52%", scrub: SCRUB },
                }
              );
            }
          });
        }
      }

      /* 5. Rodapé — assinatura. A marca d'água desliza na horizontal
         enquanto o rodapé entra, linear, cortada pelo próprio parágrafo. */
      const wordmark = document.querySelector(".footer-wordmark > span");

      if (wordmark) {
        gsap.fromTo(
          wordmark,
          { xPercent: mobile ? 5 : 8 },
          {
            xPercent: mobile ? -2 : -4,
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

      return () => root.classList.remove("has-frame-depth");
    }
  );

  // Imagens lazy mudam a altura da página ao carregar: recalcula as posições.
  window.addEventListener("load", () => ScrollTrigger.refresh());
};

initScrollMotion();
