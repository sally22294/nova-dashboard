const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const header = document.querySelector(".site-header, .storefront-header");
const hero = document.querySelector(".hero-section");
const supportsReveal = !reducedMotion && "IntersectionObserver" in window;
let revealObserver;

function prepareRevealDelays(scope = document) {
  const gridSelector = ".stores-intro, .store-grid, .feature-grid, .preview-layout, .process-grid, .pricing-grid, .faq-list, .public-section-grid, .contact-info-list, .store-category-grid, .store-product-grid";
  const grids = Array.from(scope.querySelectorAll(gridSelector));
  if (scope.nodeType === Node.ELEMENT_NODE && scope.matches(gridSelector)) grids.unshift(scope);
  grids.forEach((grid) => {
    Array.from(grid.children).forEach((item, index) => {
      if (item.hasAttribute("data-reveal")) item.style.setProperty("--reveal-delay", `${index * 80}ms`);
    });
  });
  scope.querySelectorAll(".preview-side-link").forEach((item, index) => {
    item.style.setProperty("--reveal-delay", `${index * 80}ms`);
  });
}

function observeReveals(scope = document) {
  if (!revealObserver) return;
  const items = [];
  if (scope.nodeType === Node.ELEMENT_NODE && scope.matches("[data-reveal]")) items.push(scope);
  items.push(...scope.querySelectorAll("[data-reveal]"));
  items.forEach((item) => revealObserver.observe(item));
}

if (header) {
  let scrollFrame = 0;
  const updateHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
    scrollFrame = 0;
  };
  window.addEventListener("scroll", () => {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateHeader);
  }, { passive: true });
  updateHeader();
}

const siteMenuToggle = document.querySelector(".site-menu-toggle");
const siteNav = document.querySelector(".site-nav");
if (siteMenuToggle && siteNav) {
  const closeSiteMenu = (returnFocus = false) => {
    siteNav.classList.remove("is-open");
    siteMenuToggle.setAttribute("aria-expanded", "false");
    siteMenuToggle.setAttribute("aria-label", "Open navigation");
    if (returnFocus) siteMenuToggle.focus();
  };

  siteMenuToggle.addEventListener("click", () => {
    const isOpen = siteMenuToggle.getAttribute("aria-expanded") === "true";
    if (isOpen) {
      closeSiteMenu();
      return;
    }
    siteNav.classList.add("is-open");
    siteMenuToggle.setAttribute("aria-expanded", "true");
    siteMenuToggle.setAttribute("aria-label", "Close navigation");
    siteNav.querySelector("a")?.focus({ preventScroll: true });
  });

  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeSiteMenu();
  });

  document.addEventListener("click", (event) => {
    if (!siteMenuToggle.contains(event.target) && !siteNav.contains(event.target)) closeSiteMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && siteMenuToggle.getAttribute("aria-expanded") === "true") {
      closeSiteMenu(true);
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 780) closeSiteMenu();
  });
}

if (hero && !reducedMotion) {
  const heroSteps = Array.from(hero.querySelectorAll("[data-hero-step]"));
  const stepDelays = { eyebrow: 0, title: 90, description: 180, actions: 270, capabilities: 360, image: 450, panel: 540 };
  heroSteps.forEach((element) => {
    element.style.setProperty("--hero-delay", `${stepDelays[element.dataset.heroStep] || 0}ms`);
  });
}

if (supportsReveal) {
  root.classList.add("js");
  prepareRevealDelays();
  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });

  observeReveals();
  const storefrontMain = document.querySelector("#storefrontMain");
  if (storefrontMain) {
    const revealMutationObserver = new MutationObserver((records) => {
      records.forEach((record) => {
        if (record.target.nodeType === Node.ELEMENT_NODE) prepareRevealDelays(record.target);
        record.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) observeReveals(node);
        });
      });
    });
    revealMutationObserver.observe(storefrontMain, { childList: true, subtree: true });
  }

  if (hero) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => hero.classList.add("hero-ready"));
    });
    window.setTimeout(() => {
      hero.querySelector(".hero-image")?.classList.add("is-floating");
      hero.querySelector(".hero-store-panel")?.classList.add("is-floating");
    }, 1700);
  }

  const chartLine = document.querySelector(".preview-chart-line");
  if (chartLine && typeof chartLine.getTotalLength === "function") {
    chartLine.style.setProperty("--chart-length", chartLine.getTotalLength());
  }
} else if (hero) {
  hero.classList.add("hero-ready");
}

const contactForm = document.querySelector("#contactForm");
if (contactForm) {
  const fields = ["contactName", "contactEmail", "contactSubject", "contactMessage"]
    .map((id) => contactForm.querySelector(`#${id}`))
    .filter(Boolean);

  const validateField = (field) => {
    const value = field.value.trim();
    let message = "";
    if (!value) {
      message = field.id === "contactSubject" ? "Add a subject or choose a topic." : `Enter your ${field.id === "contactName" ? "name" : field.id === "contactMessage" ? "message" : "email address"}.`;
    } else if (field.id === "contactEmail" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      message = "Enter a valid email address.";
    }

    field.setAttribute("aria-invalid", String(Boolean(message)));
    const messageTarget = contactForm.querySelector(`[data-field-error="${field.id}"]`);
    if (messageTarget) messageTarget.textContent = message;
    return !message;
  };

  fields.forEach((field) => {
    field.addEventListener("blur", () => validateField(field));
    field.addEventListener("input", () => {
      if (field.hasAttribute("aria-invalid") || field.value.trim()) validateField(field);
    });
  });

  contactForm.querySelectorAll("[data-contact-topic]").forEach((topic) => {
    topic.addEventListener("click", () => {
      contactForm.querySelectorAll("[data-contact-topic]").forEach((other) => {
        const selected = other === topic;
        other.classList.toggle("is-active", selected);
        other.setAttribute("aria-pressed", String(selected));
      });
      const subject = contactForm.querySelector("#contactSubject");
      subject.value = topic.dataset.contactTopic;
      validateField(subject);
      subject.focus();
    });
  });

  contactForm.addEventListener("submit", () => {
    fields.forEach(validateField);
    contactForm.classList.add("is-submitting");
    window.setTimeout(() => {
      contactForm.classList.remove("is-submitting");
      const success = contactForm.querySelector("#contactSuccess");
      if (success && !success.hidden) contactForm.classList.add("is-success");
    }, 320);
  });
}

const cartBadge = document.querySelector("#storefrontCartCount");
const storeToast = document.querySelector("#storefrontToast");
if (cartBadge) {
  let toastTimer = 0;
  const bumpCartBadge = () => {
    cartBadge.classList.remove("is-bump");
    window.requestAnimationFrame(() => cartBadge.classList.add("is-bump"));
    window.setTimeout(() => cartBadge.classList.remove("is-bump"), 500);
  };
  const announceAddedToCart = () => {
    if (storeToast) {
      storeToast.textContent = "Added to cart";
      storeToast.classList.add("is-visible");
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => storeToast.classList.remove("is-visible"), 2400);
    }
  };

  let previousCount = cartBadge.textContent;
  const cartBadgeObserver = new MutationObserver(() => {
    const nextCount = cartBadge.textContent;
    if (nextCount === previousCount) return;
    const increased = Number(nextCount) > Number(previousCount);
    previousCount = nextCount;
    bumpCartBadge();
    if (increased) announceAddedToCart();
  });
  cartBadgeObserver.observe(cartBadge, { childList: true, characterData: true, subtree: true });
}
