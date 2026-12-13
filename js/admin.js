import { logout, requireRole } from "./auth.js";
import { CONTACT_MESSAGES_KEY } from "./contact.js";
import {
  ADMIN_STORE_STATUS_KEY,
  ADMIN_USER_STATUS_KEY,
  readAccounts,
  readStores
} from "./store-registry.js";

const session = requireRole("superadmin");
if (!session) throw new Error("Super Admin authentication required.");
document.querySelector("#adminSession").textContent = session.displayName;

const SUBSCRIPTION_STATUS_KEY = "nova-admin-subscription-status-v1";
const PLATFORM_SETTINGS_KEY = "nova-admin-platform-settings-v1";
const STORE_DATA = [
  { id: "store_studio_sol", name: "Studio Sol", owner: "Alex Morgan", created: "2026-10-01", status: "Active", plan: "Starter", email: "storeowner@example.com" },
  { id: "store_north_home", name: "North & Home", owner: "Mina Cole", created: "2026-10-18", status: "Pending", plan: "Growth", email: "mina@example.com" },
  { id: "store_vega_style", name: "Vega Style", owner: "Sam Rivera", created: "2026-11-02", status: "Active", plan: "Pro", email: "sam@example.com" },
  { id: "store_olive_goods", name: "Olive Goods", owner: "Nora Ellis", created: "2026-11-12", status: "Suspended", plan: "Starter", email: "nora@example.com" }
];

function readStatuses() {
  try {
    return JSON.parse(window.localStorage.getItem(ADMIN_STORE_STATUS_KEY) || "{}");
  } catch {
    return {};
  }
}
function storesWithStatus() {
  const statuses = readStatuses();
  const registered = readStores().map((store) => ({
    id: store.id,
    name: store.name,
    owner: store.ownerName,
    created: store.createdAt?.slice(0, 10),
    status: store.status,
    plan: store.plan || "Starter",
    email: store.email,
    trialExpires: store.trialExpires,
    subscriptionStatus: store.subscriptionStatus
  }));
  const merged = [...STORE_DATA.filter((store) => store.id !== "store_studio_sol"), ...registered];
  return merged.map((store) => ({ ...store, status: statuses[store.id] || store.status }));
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
function stat(label, value) {
  return `<article class="admin-stat"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong></article>`;
}
function renderOverview() {
  const stores = storesWithStatus();
  return `<div class="admin-grid">
    ${stat("Total registered stores", stores.length)}
    ${stat("Active stores", stores.filter((store) => store.status === "Active").length)}
    ${stat("Pending stores", stores.filter((store) => store.status === "Pending").length)}
    ${stat("Suspended stores", stores.filter((store) => store.status === "Suspended").length)}
    ${stat("Registered users", "5")}
    ${stat("Platform orders", "1,384")}
    ${stat("Platform revenue", "$94,260")}
    ${stat("Paid subscriptions", stores.filter((store) => store.plan !== "Starter").length)}
  </div>
  <section class="admin-panel"><h2>Subscription overview</h2><div class="admin-grid"><article class="admin-stat"><span>Starter</span><strong>2</strong></article><article class="admin-stat"><span>Growth</span><strong>1</strong></article><article class="admin-stat"><span>Pro</span><strong>1</strong></article></div></section>`;
}
function renderStores() {
  const rows = storesWithStatus().map((store) => `<tr><td>${escapeHTML(store.name)}</td><td>${escapeHTML(store.owner)}</td><td>${escapeHTML(store.created)}</td><td><span class="admin-badge ${store.status.toLowerCase()}">${escapeHTML(store.status)}</span></td><td>${escapeHTML(store.plan)}</td><td>${escapeHTML(store.trialExpires ? new Date(store.trialExpires).toLocaleDateString() : "Not registered")}</td><td>${escapeHTML(store.subscriptionStatus || "Trial")}</td><td><button class="admin-action" type="button" data-store-details="${store.id}">View</button> <button class="admin-action" type="button" data-store-status="${store.id}" data-next-status="${store.status === "Suspended" ? "Active" : "Suspended"}">${store.status === "Suspended" ? "Activate" : "Suspend"}</button></td></tr>`).join("");
  return `<section class="admin-panel"><h2>Registered stores</h2><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Store</th><th>Owner</th><th>Created</th><th>Status</th><th>Plan</th><th>Trial expires</th><th>Subscription</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div><div id="storeDetails"></div></section>`;
}
function renderUsers() {
  let statuses = {};
  try { statuses = JSON.parse(window.localStorage.getItem(ADMIN_USER_STATUS_KEY) || "{}"); } catch { statuses = {}; }
  const users = [
    ["superadmin", "Super Admin", "Full platform access", "Active"],
    ["storeowner", "Store Owner", "Studio Sol", "Active"],
    ...readAccounts().map((account) => [account.username, "Store Owner", readStores().find((store) => store.id === account.storeId)?.name || "Registered store", "Active"])
  ];
  return `<section class="admin-panel"><h2>Platform users</h2><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Username</th><th>Role</th><th>Scope</th><th>Status</th><th>Access</th></tr></thead><tbody>${users.map((row) => {
    const status = row[0] === "superadmin" ? "Active" : (statuses[row[0]] || row[3]);
    const cannotToggle = row[0] === "superadmin";
    return `<tr>${row.slice(0, 3).map((value) => `<td>${escapeHTML(value)}</td>`).join("")}<td><span class="admin-badge ${status.toLowerCase()}">${escapeHTML(status)}</span></td><td>${cannotToggle ? "Always active" : `<button class="admin-action" type="button" data-user-status="${escapeHTML(row[0])}" data-next-status="${status === "Suspended" ? "Active" : "Suspended"}">${status === "Suspended" ? "Activate" : "Suspend"}</button>`}</td></tr>`;
  }).join("")}</tbody></table></div></section>`;
}
function renderSubscriptions() {
  let statuses = {};
  try { statuses = JSON.parse(window.localStorage.getItem(SUBSCRIPTION_STATUS_KEY) || "{}"); } catch { statuses = {}; }
  const registered = readStores();
  const plans = [["Starter", "Configured by platform", `${registered.filter((store) => (store.plan || "Starter") === "Starter").length + 1} stores`],
    ["Growth", "Configured by platform", `${registered.filter((store) => store.plan === "Growth").length} stores`],
    ["Pro", "Configured by platform", `${registered.filter((store) => store.plan === "Pro").length} stores`]];
  return `<section class="admin-panel"><h2>Subscription management</h2><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Plan</th><th>Reference price</th><th>Assigned stores</th><th>Status</th><th>Manage</th></tr></thead><tbody>${plans.map((row) => {
    const status = statuses[row[0]] || "Active";
    return `<tr>${row.map((value) => `<td>${escapeHTML(value)}</td>`).join("")}<td><span class="admin-badge">${escapeHTML(status)}</span></td><td><button class="admin-action" type="button" data-subscription-status="${escapeHTML(row[0])}" data-next-status="${status === "Paused" ? "Active" : "Paused"}">${status === "Paused" ? "Activate" : "Pause"}</button></td></tr>`;
  }).join("")}</tbody></table></div></section>`;
}
function renderAnalytics() {
  return `<div class="admin-grid">${stat("Store growth", "+18.4%")}${stat("Orders overview", "1,384")}${stat("Platform revenue", "$94,260")}${stat("Active platform users", "4")}</div><section class="admin-panel"><h2>Platform activity</h2><p>Demo summary: store registrations, order volume, and revenue are available for administrative review only.</p></section>`;
}
function renderSettings() {
  let settings = { name: "Nova", currency: "USD", status: "Demo environment" };
  try { settings = { ...settings, ...JSON.parse(window.localStorage.getItem(PLATFORM_SETTINGS_KEY) || "{}") }; } catch {}
  return `<section class="admin-panel"><h2>General platform settings</h2><form class="admin-settings-form" id="adminSettingsForm"><label>Platform name<input id="platformName" value="${escapeHTML(settings.name)}"></label><label>Default platform currency<select id="platformCurrency"><option${settings.currency === "USD" ? " selected" : ""}>USD</option><option${settings.currency === "EUR" ? " selected" : ""}>EUR</option><option${settings.currency === "GBP" ? " selected" : ""}>GBP</option></select></label><label>Platform status<select id="platformStatus"><option${settings.status === "Demo environment" ? " selected" : ""}>Demo environment</option><option${settings.status === "Maintenance" ? " selected" : ""}>Maintenance</option></select></label><p id="adminSettingsStatus" role="status"></p><button class="button button-primary" type="submit">Save settings</button></form></section>`;
}
function renderMessages() {
  let messages = [];
  try { messages = JSON.parse(window.localStorage.getItem(CONTACT_MESSAGES_KEY) || "[]"); } catch { messages = []; }
  if (!messages.length) return `<section class="admin-panel"><h2>Contact messages</h2><p class="admin-empty">No contact messages have been submitted.</p></section>`;
  return `<section class="admin-panel"><h2>Contact messages</h2><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Subject</th><th>Message</th><th>Submitted</th></tr></thead><tbody>${messages.map((item) => `<tr><td>${escapeHTML(item.name)}</td><td>${escapeHTML(item.email)}</td><td>${escapeHTML(item.subject)}</td><td>${escapeHTML(item.message)}</td><td>${escapeHTML(new Date(item.createdAt).toLocaleString())}</td></tr>`).join("")}</tbody></table></div></section>`;
}

const pageRenderers = {
  overview: ["Overview", renderOverview],
  stores: ["Store Management", renderStores],
  users: ["User Management", renderUsers],
  subscriptions: ["Subscription Management", renderSubscriptions],
  analytics: ["Platform Analytics", renderAnalytics],
  settings: ["Platform Settings", renderSettings],
  messages: ["Contact Messages", renderMessages]
};

function renderAdminPage(page) {
  const entry = pageRenderers[page] || pageRenderers.overview;
  document.querySelector("#adminPageTitle").textContent = entry[0];
  document.querySelector("#adminContent").innerHTML = entry[1]();
  document.querySelectorAll("[data-admin-page]").forEach((button) => {
    const active = button.dataset.adminPage === page;
    button.classList.toggle("is-active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
}
document.querySelector("#adminNav").addEventListener("click", (event) => {
  const button = event.target.closest("[data-admin-page]");
  if (button) renderAdminPage(button.dataset.adminPage);
});
document.querySelector("#adminContent").addEventListener("click", (event) => {
  const detailsButton = event.target.closest("[data-store-details]");
  if (detailsButton) {
    const store = storesWithStatus().find((item) => item.id === detailsButton.dataset.storeDetails);
    if (store) {
      const details = document.querySelector("#storeDetails");
      if (details) details.innerHTML = `<section class="admin-panel"><h2>${escapeHTML(store.name)} details</h2><p><strong>Owner:</strong> ${escapeHTML(store.owner)} (${escapeHTML(store.email)})</p><p><strong>Created:</strong> ${escapeHTML(store.created)} · <strong>Status:</strong> ${escapeHTML(store.status)} · <strong>Plan:</strong> ${escapeHTML(store.plan)}</p></section>`;
    }
  }
  const button = event.target.closest("[data-store-status]");
  if (button) {
    const statuses = readStatuses();
    statuses[button.dataset.storeStatus] = button.dataset.nextStatus;
    window.localStorage.setItem(ADMIN_STORE_STATUS_KEY, JSON.stringify(statuses));
    renderAdminPage("stores");
  }
  const userButton = event.target.closest("[data-user-status]");
  if (userButton) {
    let statuses = {};
    try { statuses = JSON.parse(window.localStorage.getItem(ADMIN_USER_STATUS_KEY) || "{}"); } catch {}
    statuses[userButton.dataset.userStatus] = userButton.dataset.nextStatus;
    window.localStorage.setItem(ADMIN_USER_STATUS_KEY, JSON.stringify(statuses));
    renderAdminPage("users");
  }
  const subscriptionButton = event.target.closest("[data-subscription-status]");
  if (subscriptionButton) {
    let statuses = {};
    try { statuses = JSON.parse(window.localStorage.getItem(SUBSCRIPTION_STATUS_KEY) || "{}"); } catch {}
    statuses[subscriptionButton.dataset.subscriptionStatus] = subscriptionButton.dataset.nextStatus;
    window.localStorage.setItem(SUBSCRIPTION_STATUS_KEY, JSON.stringify(statuses));
    renderAdminPage("subscriptions");
  }
});
document.querySelector("#adminContent").addEventListener("submit", (event) => {
  if (event.target.id !== "adminSettingsForm") return;
  event.preventDefault();
  const settings = {
    name: document.querySelector("#platformName").value.trim() || "Nova",
    currency: document.querySelector("#platformCurrency").value,
    status: document.querySelector("#platformStatus").value
  };
  window.localStorage.setItem(PLATFORM_SETTINGS_KEY, JSON.stringify(settings));
  document.querySelector("#adminSettingsStatus").textContent = "Platform settings saved for demo.";
});
document.querySelector("#adminLogout").addEventListener("click", logout);
document.querySelector("#adminHome").addEventListener("click", () => window.location.assign("index.html"));
renderAdminPage("overview");
