import { readStoreAppearance } from "./store-appearance.js";

function readProgress(storeId) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(`nova-store-onboarding-v1:${storeId}`) || "{}");
    return {
      completed: saved.completed && typeof saved.completed === "object" ? saved.completed : {},
      ready: saved.ready === true
    };
  } catch {
    return { completed: {}, ready: false };
  }
}

function storefrontUrl(store) {
  if (!store?.slug) return "";
  const url = new URL("store.html", window.location.href);
  url.searchParams.set("store", store.slug);
  return url.href;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

export function initOnboarding(root, storeId, store) {
  if (!store) {
    root.innerHTML = `<section class="onboarding-page"><h2>Store setup</h2><p class="onboarding-feedback onboarding-feedback--error" role="alert">Your store details could not be loaded. Return to the dashboard and try again.</p></section>`;
    return () => {};
  }

  const progress = readProgress(storeId);
  const details = {
    name: store.name || "",
    email: store.email || "",
    phone: store.phone || ""
  };
  root.innerHTML = `<section class="onboarding-page">
    <header class="onboarding-intro">
      <div><span class="onboarding-kicker">A few steps to get started</span><h2>Welcome to Nova, ${escapeHTML(store.ownerName || "store owner")}.</h2><p>Set up the essentials for your store. You can leave at any time and continue later.</p></div>
      <button class="button-secondary" id="onboardingDashboard" type="button">Return to dashboard</button>
    </header>
    <p class="onboarding-progress" id="onboardingProgress" aria-live="polite"></p>
    <div class="onboarding-steps">
      <article class="panel onboarding-step" data-onboarding-step="welcome">
        <span class="onboarding-step-number">01</span><div><h3>Welcome to Nova</h3><p>Your workspace brings store products, orders, inventory, customers, and performance into one place.</p></div>
        <button class="button-primary" data-complete-step="welcome" type="button">Continue</button>
      </article>
      <article class="panel onboarding-step" data-onboarding-step="details">
        <span class="onboarding-step-number">02</span><div class="onboarding-step-copy"><h3>Confirm store details</h3><p>These details identify your store in Nova.</p>
          <form id="onboardingDetailsForm" class="onboarding-details-form">
            <label>Store name<input name="name" maxlength="100" required></label>
            <label>Business email<input name="email" type="email" maxlength="160"></label>
            <label>Business phone<input name="phone" type="tel" maxlength="40"></label>
            <button class="button-primary" type="submit">Save store details</button>
          </form>
        </div>
      </article>
      <article class="panel onboarding-step" data-onboarding-step="logo">
        <span class="onboarding-step-number">03</span><div><h3>Add a store logo <span class="onboarding-optional">Optional</span></h3><p>Add or change your logo in Store Appearance. You can skip this for now.</p></div>
        <div class="onboarding-step-actions"><button class="button-secondary" id="onboardingAppearance" type="button">Open Appearance</button><button class="button-text" data-complete-step="logo" type="button">Skip for now</button></div>
      </article>
      <article class="panel onboarding-step" data-onboarding-step="product">
        <span class="onboarding-step-number">04</span><div><h3>Add your first product <span class="onboarding-optional">Optional</span></h3><p>Use the existing Products section to add items to your catalog.</p></div>
        <div class="onboarding-step-actions"><button class="button-secondary" id="onboardingProducts" type="button">Go to Products</button><button class="button-text" data-complete-step="product" type="button">Skip for now</button></div>
      </article>
      <article class="panel onboarding-step" data-onboarding-step="preview">
        <span class="onboarding-step-number">05</span><div><h3>Preview your storefront</h3><p>Open your store link to review its current products and appearance.</p></div>
        <div class="onboarding-step-actions"><a class="button-secondary" href="${escapeHTML(storefrontUrl(store) || "#")}" target="_blank" rel="noopener">Open storefront</a><button class="button-text" data-complete-step="preview" type="button">Mark as reviewed</button></div>
      </article>
      <article class="panel onboarding-step" data-onboarding-step="ready">
        <span class="onboarding-step-number">06</span><div><h3>Mark your store as ready</h3><p>This updates readiness in this browser only. Demo registration and store data are browser-local and do not sync across browsers or devices.</p></div>
        <button class="button-primary" id="markStoreReady" type="button">Mark store ready</button>
      </article>
    </div>
    <p class="onboarding-feedback" id="onboardingFeedback" role="status" aria-live="polite" hidden></p>
  </section>`;

  const feedback = root.querySelector("#onboardingFeedback");
  const progressLabel = root.querySelector("#onboardingProgress");
  const requiredSteps = ["welcome", "details", "preview"];

  function showFeedback(message, isError = false) {
    feedback.textContent = message;
    feedback.hidden = !message;
    feedback.classList.toggle("onboarding-feedback--error", isError);
    feedback.setAttribute("role", isError ? "alert" : "status");
  }

  function saveProgress() {
    window.localStorage.setItem(`nova-store-onboarding-v1:${storeId}`, JSON.stringify(progress));
    const completedCount = Object.entries(progress.completed).filter(([step, complete]) => step !== "ready" && complete).length;
    progressLabel.textContent = `${completedCount} of 5 setup steps completed${progress.ready ? " · Store marked ready" : ""}`;
    root.querySelectorAll("[data-onboarding-step]").forEach((step) => {
      const stepId = step.dataset.onboardingStep;
      step.classList.toggle("is-complete", Boolean(progress.completed[stepId]) || (stepId === "ready" && progress.ready));
    });
    root.querySelector("#markStoreReady").textContent = progress.ready ? "Store is ready" : "Mark store ready";
    root.querySelector("#markStoreReady").disabled = progress.ready;
  }

  function navigateTo(page) {
    document.querySelector(`#sidebar [data-page="${page}"]`).click();
  }

  root.querySelector("#onboardingDashboard").addEventListener("click", () => navigateTo("Dashboard"));
  root.querySelector("#onboardingAppearance").addEventListener("click", () => navigateTo("Appearance"));
  root.querySelector("#onboardingProducts").addEventListener("click", () => navigateTo("Products"));
  root.querySelectorAll("[data-complete-step]").forEach((button) => {
    button.addEventListener("click", () => {
      progress.completed[button.dataset.completeStep] = true;
      try {
        saveProgress();
        showFeedback("Your setup progress has been saved.");
      } catch (error) {
        showFeedback(`Could not save your progress: ${error.message}`, true);
      }
    });
  });

  const detailsForm = root.querySelector("#onboardingDetailsForm");
  Object.entries(details).forEach(([name, value]) => { detailsForm.elements.namedItem(name).value = value; });
  detailsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(detailsForm));
    values.name = values.name.trim();
    values.email = values.email.trim();
    values.phone = values.phone.trim();
    if (!values.name) {
      showFeedback("Enter a store name.", true);
      return;
    }
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      showFeedback("Enter a valid business email address.", true);
      return;
    }
    try {
      const stores = JSON.parse(window.localStorage.getItem("nova-store-registry-v1") || "[]");
      const storeIsRegistered = stores.some((candidate) => candidate.id === storeId);
      if (!storeIsRegistered && !store.isBuiltInDemo) throw new Error("Store record not found.");
      if (storeIsRegistered) {
        const updatedStores = stores.map((candidate) => candidate.id === storeId
          ? { ...candidate, name: values.name, email: values.email, phone: values.phone }
          : candidate);
        window.localStorage.setItem("nova-store-registry-v1", JSON.stringify(updatedStores));
      }
      const settingsKey = `nova-store-settings-v1:${storeId}`;
      const settings = JSON.parse(window.localStorage.getItem(settingsKey) || "{}");
      settings.business = {
        ...(settings.business || {}),
        name: values.name,
        email: values.email,
        phone: values.phone
      };
      window.localStorage.setItem(settingsKey, JSON.stringify(settings));
      Object.assign(store, { name: values.name, email: values.email, phone: values.phone });
      document.querySelector("#storeName").textContent = values.name;
      detailsForm.elements.namedItem("name").value = values.name;
      progress.completed.details = true;
      saveProgress();
      showFeedback("Store details saved.");
    } catch (error) {
      showFeedback(`Could not save store details: ${error.message}`, true);
    }
  });

  root.querySelector("#markStoreReady").addEventListener("click", () => {
    const missing = requiredSteps.filter((step) => !progress.completed[step]);
    if (missing.length) {
      showFeedback("Complete the welcome, store details, and storefront review steps first.", true);
      return;
    }
    try {
      const stores = JSON.parse(window.localStorage.getItem("nova-store-registry-v1") || "[]");
      const storeIsRegistered = stores.some((candidate) => candidate.id === storeId);
      if (!storeIsRegistered && !store.isBuiltInDemo) throw new Error("Store record not found.");
      if (storeIsRegistered) {
        const updatedStores = stores.map((candidate) => candidate.id === storeId
          ? { ...candidate, published: true }
          : candidate);
        window.localStorage.setItem("nova-store-registry-v1", JSON.stringify(updatedStores));
      }
      progress.ready = true;
      progress.completed.ready = true;
      saveProgress();
      showFeedback("Your store is marked ready in this browser. Its browser-local storefront link may not resolve in other browsers or devices.");
    } catch (error) {
      showFeedback(`Could not update store readiness: ${error.message}`, true);
    }
  });

  if (readStoreAppearance(storeId).logo) progress.completed.logo = true;
  try {
    saveProgress();
  } catch (error) {
    showFeedback(`Could not load setup progress: ${error.message}`, true);
  }
  return () => {};
}
