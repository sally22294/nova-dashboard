export const STORE_REGISTRY_KEY = "nova-store-registry-v1";
export const STORE_ACCOUNTS_KEY = "nova-store-accounts-v1";
export const ADMIN_STORE_STATUS_KEY = "nova-admin-store-status-v1";
export const ADMIN_USER_STATUS_KEY = "nova-admin-user-status-v1";
const RESERVED_STORE_SLUGS = new Set(["sports-pace", "studio-sol"]);

function readStatusMap(key) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export function isStoreSuspended(storeId) {
  return readStatusMap(ADMIN_STORE_STATUS_KEY)[storeId] === "Suspended";
}

export function isUserSuspended(username) {
  return readStatusMap(ADMIN_USER_STATUS_KEY)[username] === "Suspended";
}

export function createStoreId() {
  if (globalThis.crypto?.randomUUID) return `store_${globalThis.crypto.randomUUID().replace(/-/g, "")}`;
  return `store_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createStoreSlug(storeName) {
  const base = String(storeName).trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 45) || "nova-store";
  const stores = readStores();
  if (!RESERVED_STORE_SLUGS.has(base) && !stores.some((store) => store.slug === base)) return base;
  let suffix = 2;
  while (RESERVED_STORE_SLUGS.has(`${base}-${suffix}`) || stores.some((store) => store.slug === `${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

export function readStores() {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORE_REGISTRY_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function readAccounts() {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORE_ACCOUNTS_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function usernameExists(username) {
  const normalized = String(username).trim().toLowerCase();
  if (normalized === "superadmin" || normalized === "storeowner") return true;
  return readAccounts().some((account) => account.username.toLowerCase() === normalized);
}

export function slugExists(slug) {
  const normalized = String(slug).toLowerCase();
  return RESERVED_STORE_SLUGS.has(normalized)
    || readStores().some((store) => store.slug.toLowerCase() === normalized);
}

export function registerStore(values) {
  const username = String(values.username).trim();
  if (usernameExists(username)) throw new Error("This username is already in use.");
  if (slugExists(createStoreSlug(values.storeName))) throw new Error("This store slug is already in use.");

  const now = new Date();
  const storeId = createStoreId();
  const slug = createStoreSlug(values.storeName);
  const store = {
    id: storeId,
    slug,
    name: String(values.storeName).trim(),
    ownerName: String(values.fullName).trim(),
    email: String(values.email).trim(),
    status: "Active",
    plan: "Starter",
    trialStart: now.toISOString(),
    trialExpires: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    subscriptionStatus: "Trial",
    createdAt: now.toISOString(),
    published: false
  };
  const account = {
    username,
    password: String(values.password),
    role: "store_owner",
    displayName: String(values.fullName).trim(),
    storeId
  };

  const stores = readStores();
  const accounts = readAccounts();
  window.localStorage.setItem(STORE_REGISTRY_KEY, JSON.stringify([...stores, store]));
  window.localStorage.setItem(STORE_ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
  window.localStorage.setItem(`nova-store-settings-v1:${storeId}`, JSON.stringify({
    schemaVersion: 1,
    business: { name: store.name, email: store.email, phone: "", address: "", description: "" },
    preferences: { currency: "USD", dateFormat: "mdy", numberFormat: "en-US", defaultAnalyticsRange: "30" },
    appearance: { tableDensity: "comfortable" },
    notifications: { lowStockAlerts: true, orderUpdates: true, customerUpdates: true }
  }));
  return { store, account };
}
