import { initDashboard } from "./dashboard.js";
import { initCustomers } from "./customers.js";
import { initInventory } from "./inventory.js";
import { initAnalytics } from "./analytics.js";
import { initSettings } from "./settings.js";
import { initPlanSelector } from "./plan-selector.js";
import { createInventoryMovementRepository } from "./inventory-storage.js";
import { initNavigation } from "./navigation.js";
import { createCustomerRepository } from "./customer-storage.js";
import { createOrderRepository } from "./order-storage.js";
import { initOrders } from "./orders.js";
import { createProductRepository, getStockStatus } from "./product-storage.js";
import { initProducts } from "./products.js";
import { createSettingsRepositoryForStore } from "./settings-storage.js";
import { formatNumber, setFormattingPreferences } from "./formatting.js";
import { logout, requireRole } from "./auth.js";
import { readStores } from "./store-registry.js";
import { initSubscription } from "./subscriptions.js";
import { initStoreAppearance } from "./store-appearance-page.js";
import { initOnboarding } from "./onboarding.js";

const currentSession = requireRole("store_owner");
if (!currentSession) throw new Error("Store Owner authentication required.");
const dashboardStoreId = currentSession.storeId;

const toastRegion = document.querySelector("#toastRegion");
function createStoreScopedRepository(repository, storeId) {
  return new Proxy(repository, {
    get(target, property) {
      if (property === "getAll") {
        return () => target.getAll().filter((record) => record.storeId === storeId);
      }
      if (property === "save") {
        return (nextRecords) => {
          const retained = target.getAll().filter((record) => record.storeId && record.storeId !== storeId);
          target.save([
            ...retained,
            ...nextRecords.map((record) => ({ ...record, storeId }))
          ]);
        };
      }
      if (property === "create") {
        return (values) => target.create({ ...values, storeId });
      }
      const value = target[property];
      return typeof value === "function" ? value.bind(target) : value;
    }
  });
}

const productRepository = createStoreScopedRepository(createProductRepository(), dashboardStoreId);
const orderRepository = createStoreScopedRepository(createOrderRepository(), dashboardStoreId);
const customerRepository = createStoreScopedRepository(createCustomerRepository(), dashboardStoreId);
const movementRepository = createStoreScopedRepository(createInventoryMovementRepository(), dashboardStoreId);
const registeredStore = readStores().find((store) => store.id === dashboardStoreId)
  || (dashboardStoreId === "store_studio_sol" ? {
    id: dashboardStoreId,
    slug: "studio-sol",
    name: "Studio Sol",
    ownerName: currentSession.displayName,
    email: "storeowner@example.com",
    isBuiltInDemo: true
  } : null);
const storeSettingsKey = `nova-store-settings-v1:${dashboardStoreId}`;
const settingsRepository = createSettingsRepositoryForStore(storeSettingsKey, registeredStore?.name || "Studio Sol");
const dashboardRoot = document.querySelector("#dashboardRoot");
const pageTitle = document.querySelector("#pageTitle");
const pageContext = document.querySelector("#pageContext");
const storeName = document.querySelector("#storeName");
const orderSearch = document.querySelector("#orderSearch");
const globalSearch = orderSearch.closest(".global-search");
const ordersNavCount = document.querySelector("#ordersNavCount");
const inventoryNavDot = document.querySelector("#inventoryNavDot");
let toastTimer;
let disposeCurrentPage = () => {};
let requestedOrderId = "";

function updateOrderNavigationCount() {
  ordersNavCount.textContent = formatNumber(orderRepository.getAll().length);
}

function updateInventoryNavigationIndicator() {
  const needsAttention = productRepository.getAll().some((product) => getStockStatus(product) !== "In Stock");
  const alertsEnabled = settingsRepository.getNotifications().lowStockAlerts;
  inventoryNavDot.hidden = !needsAttention || !alertsEnabled;
  inventoryNavDot.setAttribute("aria-label", !alertsEnabled
    ? "Low-stock alerts are disabled"
    : needsAttention
      ? "Products need restocking"
      : "All products are above their stock thresholds");
}

function updateApplicationIndicators() {
  updateOrderNavigationCount();
  updateInventoryNavigationIndicator();
}

function showNotice(message) {
  toastRegion.innerHTML = `<div class="toast-message" role="status">${message}</div>`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastRegion.replaceChildren();
  }, 3200);
}

function updatePageContext(page) {
  const pageSections = {
    Dashboard: "OVERVIEW",
    Products: "CATALOG",
    Orders: "ORDERS",
    Inventory: "INVENTORY",
    Customers: "CUSTOMERS",
    Analytics: "ANALYTICS",
    Settings: "SETTINGS",
    Subscription: "SUBSCRIPTION",
    Appearance: "STORE APPEARANCE",
    Onboarding: "GETTING STARTED"
  };
  const businessName = settingsRepository.getBusiness().name.trim().toLocaleUpperCase();
  pageContext.textContent = `${businessName} / ${pageSections[page] || "OVERVIEW"}`;
}

function applySettings() {
  const settings = settingsRepository.getAll();
  setFormattingPreferences(settings.preferences);
  document.documentElement.dataset.tableDensity = settings.appearance.tableDensity;
  storeName.textContent = settings.business.name;
  updatePageContext(pageTitle.textContent);
}

function onSettingsSaved() {
  applySettings();
  updateApplicationIndicators();
}

function navigateTo(page) {
  disposeCurrentPage();
  window.scrollTo(0, 0);
  pageTitle.textContent = page;
  updatePageContext(page);
  globalSearch.hidden = page !== "Dashboard";
  document.title = `${page} · Nova`;

  if (page === "Products") {
    disposeCurrentPage = initProducts(dashboardRoot, productRepository, updateInventoryNavigationIndicator);
    return;
  }
  if (page === "Orders") {
    const initialOrderId = requestedOrderId;
    requestedOrderId = "";
    disposeCurrentPage = initOrders(
      dashboardRoot,
      orderRepository,
      productRepository,
      updateApplicationIndicators,
      customerRepository,
      initialOrderId
    );
    return;
  }
  if (page === "Inventory") {
    disposeCurrentPage = initInventory(dashboardRoot, productRepository, movementRepository, updateInventoryNavigationIndicator);
    return;
  }
  if (page === "Customers") {
    disposeCurrentPage = initCustomers(
      dashboardRoot,
      customerRepository,
      orderRepository,
      updateApplicationIndicators,
      (orderId) => {
        requestedOrderId = orderId;
        document.querySelector('#sidebar [data-page="Orders"]').click();
      }
    );
    return;
  }
  if (page === "Analytics") {
    disposeCurrentPage = initAnalytics(
      dashboardRoot,
      orderRepository,
      productRepository,
      customerRepository,
      settingsRepository.getPreferences().defaultAnalyticsRange
    );
    return;
  }
  if (page === "Settings") {
    disposeCurrentPage = initSettings(
      dashboardRoot,
      settingsRepository,
      onSettingsSaved,
      () => window.location.reload()
    );
    return;
  }
  if (page === "Subscription") {
    disposeCurrentPage = initSubscription(dashboardRoot, dashboardStoreId);
    return;
  }
  if (page === "Appearance") {
    disposeCurrentPage = initStoreAppearance(dashboardRoot, dashboardStoreId, registeredStore);
    return;
  }
  if (page === "Onboarding") {
    disposeCurrentPage = initOnboarding(dashboardRoot, dashboardStoreId, registeredStore);
    return;
  }
  disposeCurrentPage = initDashboard(
    dashboardRoot,
    orderSearch,
    productRepository.getAll(),
    orderRepository.getAll(),
    customerRepository.getAll().length
  );
}

applySettings();
updateApplicationIndicators();
initNavigation({
  sidebar: document.querySelector("#sidebar"),
  menuToggle: document.querySelector("#menuToggle"),
  scrim: document.querySelector("#sidebarScrim"),
  onNotice: showNotice,
  onNavigate: navigateTo
});
initPlanSelector({
  toggle: document.querySelector("#planSelectorToggle"),
  popover: document.querySelector("#planPopover"),
  dialog: document.querySelector("#planDialog"),
  onNotice: showNotice
});

const notificationToggle = document.querySelector("#notificationToggle");
const notificationPanel = document.querySelector("#notificationPanel");
const profileToggle = document.querySelector("#profileToggle");
const profileMenu = document.querySelector("#profileMenu");
profileToggle.querySelector(".profile-copy strong").textContent = currentSession.displayName;
profileMenu.querySelector(".profile-menu-account strong").textContent = currentSession.displayName;
notificationToggle.addEventListener("click", () => {
  const isExpanded = notificationToggle.getAttribute("aria-expanded") === "true";
  notificationToggle.setAttribute("aria-expanded", String(!isExpanded));
  notificationPanel.hidden = isExpanded;
});

function closeProfileMenu(returnFocus = false) {
  profileToggle.setAttribute("aria-expanded", "false");
  profileMenu.hidden = true;
  if (returnFocus) profileToggle.focus();
}

profileToggle.addEventListener("click", () => {
  const isExpanded = profileToggle.getAttribute("aria-expanded") === "true";
  profileToggle.setAttribute("aria-expanded", String(!isExpanded));
  profileMenu.hidden = isExpanded;
});

document.querySelector("#profileSettings").addEventListener("click", () => {
  closeProfileMenu();
  document.querySelector('#sidebar [data-page="Settings"]').click();
});
document.querySelector("#profileLogout").addEventListener("click", logout);

document.addEventListener("click", (event) => {
  if (!event.target.closest(".notification-wrap")) {
    notificationToggle.setAttribute("aria-expanded", "false");
    notificationPanel.hidden = true;
  }
  if (!event.target.closest(".profile-wrap")) closeProfileMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && profileToggle.getAttribute("aria-expanded") === "true") {
    closeProfileMenu(true);
  }
});
