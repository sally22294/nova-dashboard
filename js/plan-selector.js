export const DEMO_PLAN_STORAGE_KEY = "nova-dashboard.demo-plan.v1";

const plans = [
  {
    id: "starter",
    name: "Starter",
    price: 0,
    description: "For small stores getting started.",
    features: [
      "Dashboard overview",
      "Product management",
      "Order management",
      "Basic inventory management",
      "Customer management"
    ]
  },
  {
    id: "growth",
    name: "Growth",
    price: 19,
    description: "For growing stores that need better business insights.",
    popular: true,
    features: [
      "Everything in Starter",
      "Advanced analytics and revenue insights",
      "Inventory movement history",
      "Customer order history",
      "Data export",
      "Business settings and preferences"
    ]
  },
  {
    id: "pro",
    name: "Pro",
    price: 49,
    description: "For established stores seeking a complete management experience.",
    features: [
      "Everything in Growth",
      "Advanced product and order insights",
      "Detailed customer analytics",
      "Full inventory oversight",
      "Priority-style support (demo label)"
    ]
  }
];

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function formatPrice(price) {
  return `$${price}/month`;
}

function readSelectedPlan() {
  try {
    const savedPlan = window.localStorage.getItem(DEMO_PLAN_STORAGE_KEY);
    return plans.some((plan) => plan.id === savedPlan) ? savedPlan : "starter";
  } catch {
    return "starter";
  }
}

function renderPopoverPlan(plan, storeName) {
  const initial = storeName.trim().charAt(0).toUpperCase() || "S";
  return `<div class="plan-popover-store">
      <span class="store-avatar" aria-hidden="true">${escapeHTML(initial)}</span>
      <span><strong>${escapeHTML(storeName)}</strong><small>Store workspace</small></span>
    </div>
    <div class="plan-popover-demo"><span class="status-pulse" aria-hidden="true"></span><span>Demo Store</span></div>
    <section class="plan-popover-plan" aria-label="Current plan">
      <span class="plan-popover-heading">
        <strong>${plan.name}</strong>
        <span class="plan-demo-badge">Demo</span>
      </span>
      <strong class="plan-popover-price">${formatPrice(plan.price)}</strong>
      <p>${escapeHTML(plan.description)}</p>
    </section>
    <button class="plan-view-all" id="viewAllPlans" type="button">View all plans</button>`;
}

function renderPlanCard(plan) {
  return `<article class="plan-card${plan.popular ? " plan-card--popular" : ""}" data-plan-card="${plan.id}">
    ${plan.popular ? '<span class="plan-popular-badge">Most Popular</span>' : ""}
    <header class="plan-card-header">
      <div><h3>${plan.name}</h3><p>${escapeHTML(plan.description)}</p></div>
      <strong class="plan-card-price">${plan.price === 0 ? "$0" : `$${plan.price}`}<small>/ month</small></strong>
    </header>
    <ul>${plan.features.map((feature) => `<li>${escapeHTML(feature)}</li>`).join("")}</ul>
    <button class="plan-select-button" type="button" data-select-plan="${plan.id}"></button>
  </article>`;
}

export function initPlanSelector({ toggle, popover, dialog, onNotice }) {
  const cards = dialog.querySelector("#planCards");
  const closeButton = dialog.querySelector("#closePlanDialog");
  let selectedPlanId = readSelectedPlan();
  let popoverCloseTimer = 0;

  function getSelectedPlan() {
    return plans.find((plan) => plan.id === selectedPlanId);
  }

  function updatePlanUI() {
    const selectedPlan = getSelectedPlan();
    toggle.querySelector("#currentPlanLabel").textContent = `${selectedPlan.name} · ${formatPrice(selectedPlan.price)}`;
    popover.innerHTML = renderPopoverPlan(selectedPlan, toggle.querySelector("#storeName").textContent);
    cards.querySelectorAll("[data-plan-card]").forEach((card) => {
      const isSelected = card.dataset.planCard === selectedPlanId;
      const button = card.querySelector("[data-select-plan]");
      card.classList.toggle("is-selected", isSelected);
      card.setAttribute("aria-current", isSelected ? "true" : "false");
      button.textContent = isSelected ? "Current demo plan" : `Select ${plans.find((plan) => plan.id === card.dataset.planCard).name}`;
      button.disabled = isSelected;
    });
    toggle.setAttribute("aria-label", `Current demo plan: ${selectedPlan.name}, ${formatPrice(selectedPlan.price)}`);
  }

  function closePopover(returnFocus = false) {
    if (popover.hidden) return;
    toggle.setAttribute("aria-expanded", "false");
    popover.classList.remove("is-open");
    window.clearTimeout(popoverCloseTimer);
    popoverCloseTimer = window.setTimeout(() => {
      if (toggle.getAttribute("aria-expanded") !== "true") popover.hidden = true;
    }, 180);
    if (returnFocus) toggle.focus();
  }

  function positionPopover() {
    if (popover.hidden) return;
    if (window.innerWidth <= 680) {
      popover.style.removeProperty("width");
      popover.style.removeProperty("left");
      popover.style.removeProperty("top");
      return;
    }
    const rect = toggle.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const height = popover.offsetHeight;
    let top = rect.top - height - 8;
    if (top < 12) top = Math.min(rect.bottom + 8, window.innerHeight - height - 12);
    popover.style.width = `${width}px`;
    popover.style.left = `${left}px`;
    popover.style.top = `${Math.max(12, top)}px`;
  }

  function openPopover() {
    window.clearTimeout(popoverCloseTimer);
    popover.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    popover.style.removeProperty("width");
    popover.style.removeProperty("left");
    popover.style.removeProperty("top");
    positionPopover();
    window.requestAnimationFrame(() => {
      popover.classList.add("is-open");
      popover.querySelector("a, button")?.focus({ preventScroll: true });
    });
  }

  function closeDialog(returnFocus = true) {
    if (dialog.open) dialog.close();
    if (returnFocus) toggle.focus();
  }

  cards.innerHTML = plans.map(renderPlanCard).join("");
  updatePlanUI();

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    if (isOpen) closePopover();
    else openPopover();
  });

  popover.addEventListener("click", (event) => {
    const action = event.target.closest("a, button");
    if (!action) return;
    if (action.id === "viewAllPlans") {
      closePopover();
      dialog.showModal();
      closeButton.focus();
      return;
    }
    closePopover();
  });

  cards.addEventListener("click", (event) => {
    const button = event.target.closest("[data-select-plan]");
    if (!button || button.disabled) return;

    selectedPlanId = button.dataset.selectPlan;
    try {
      window.localStorage.setItem(DEMO_PLAN_STORAGE_KEY, selectedPlanId);
    } catch {
      selectedPlanId = readSelectedPlan();
      updatePlanUI();
      onNotice("This browser could not save the demo plan selection.");
      return;
    }
    updatePlanUI();
    closeDialog();
    onNotice(`${getSelectedPlan().name} plan selected for demo.`);
  });

  closeButton.addEventListener("click", () => closeDialog());
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialog();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener("close", () => toggle.focus());

  document.addEventListener("click", (event) => {
    if (!toggle.contains(event.target) && !popover.contains(event.target)) closePopover();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (dialog.open) {
      event.preventDefault();
      closeDialog();
      return;
    }
    if (toggle.getAttribute("aria-expanded") === "true") {
      closePopover(true);
    }
  });

  window.addEventListener("resize", positionPopover);
  document.addEventListener("scroll", positionPopover, { capture: true, passive: true });

  document.body.appendChild(popover);
}
