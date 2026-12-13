import { readStores } from "./store-registry.js";

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "Not available";
}

export function initSubscription(root, storeId) {
  const store = readStores().find((item) => item.id === storeId)
    || (storeId === "store_studio_sol" ? {
      id: storeId,
      name: "Studio Sol",
      plan: "Starter",
      subscriptionStatus: "Demo",
      isBuiltInDemo: true
    } : null);
  if (!store) {
    root.innerHTML = `<section class="settings-page"><h2>Subscription</h2><p>Your store record could not be found in this browser.</p></section>`;
    return () => {};
  }
  const hasTrial = Boolean(store.trialStart && store.trialExpires);
  const trialExpired = hasTrial && new Date(store.trialExpires).getTime() < Date.now();
  const trialDescription = hasTrial
    ? trialExpired ? "Your trial period has ended." : "Your one-month free trial is active."
    : "This built-in demo account has no trial record.";
  root.innerHTML = `<section class="settings-page" aria-labelledby="subscriptionTitle">
    <header class="settings-intro"><div><h2 id="subscriptionTitle">Subscription</h2><p>${hasTrial ? `One-month free trial and renewal information for ${store.name}.` : `Plan information for the ${store.name} demo store.`}</p></div></header>
    <div class="settings-grid">
      <article class="panel settings-card">
        <header class="settings-card-heading"><div><h3>Current plan</h3><p>Your included Nova plan.</p></div></header>
        <strong class="subscription-plan">${store.plan || "Starter"}</strong>
      </article>
      <article class="panel settings-card">
        <header class="settings-card-heading"><div><h3>Trial status</h3><p>${trialDescription}</p></div></header>
        <strong class="subscription-status">${store.subscriptionStatus || "Trial"}</strong>
      </article>
      <article class="panel settings-card settings-card--wide">
        <header class="settings-card-heading"><div><h3>Trial dates</h3><p>Renewal information.</p></div></header>
        <dl class="subscription-dates"><div><dt>Trial start</dt><dd>${formatDate(store.trialStart)}</dd></div><div><dt>Trial expiration</dt><dd>${formatDate(store.trialExpires)}</dd></div><div><dt>Subscription status</dt><dd>${store.subscriptionStatus || "Trial"}</dd></div></dl>
      </article>
      <article class="panel settings-card settings-card--wide">
        <header class="settings-card-heading"><div><h3>Payment instructions</h3><p>Wish Money integration is planned for a future release.</p></div></header>
        <p>${hasTrial ? "At the end of the trial, contact the Nova team to confirm renewal." : "Payment terms are not assigned to this built-in demo account."} This frontend demo does not collect payment or simulate a successful transaction.</p>
        <button class="button-primary" type="button" id="wishMoneyNotice">View future Wish Money instructions</button>
        <p class="settings-feedback" id="wishMoneyFeedback" role="status" hidden></p>
      </article>
    </div>
  </section>`;
  root.querySelector("#wishMoneyNotice").addEventListener("click", () => {
    const feedback = root.querySelector("#wishMoneyFeedback");
    feedback.textContent = "Future payment confirmation will be completed through the Wish Money flow. No payment is collected here.";
    feedback.hidden = false;
  });
  return () => {};
}
