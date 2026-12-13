export const DEFAULT_STORE_APPEARANCE = Object.freeze({
  logo: "",
  primary: "#171B34",
  secondary: "#635BFF",
  background: "#F7F8FC",
  text: "#1E293B",
  button: "#635BFF"
});

export function getStoreAppearanceKey(storeId) {
  return `nova-store-appearance-v1:${storeId}`;
}

export function normalizeStoreAppearance(value) {
  const appearance = value && typeof value === "object" ? value : {};
  const normalized = { ...DEFAULT_STORE_APPEARANCE };
  for (const key of ["primary", "secondary", "background", "text", "button"]) {
    if (typeof appearance[key] === "string" && /^#[\da-f]{6}$/i.test(appearance[key])) {
      normalized[key] = appearance[key].toUpperCase();
    }
  }
  if (typeof appearance.logo === "string"
    && appearance.logo.length <= 1_400_000
    && /^data:image\/(?:png|jpeg|webp);base64,[\da-z+/]+=*$/i.test(appearance.logo)) {
    normalized.logo = appearance.logo;
  }
  return normalized;
}

export function readStoreAppearance(storeId) {
  try {
    const saved = window.localStorage.getItem(getStoreAppearanceKey(storeId));
    return normalizeStoreAppearance(saved ? JSON.parse(saved) : null);
  } catch {
    return { ...DEFAULT_STORE_APPEARANCE };
  }
}

export function saveStoreAppearance(storeId, value) {
  const appearance = normalizeStoreAppearance(value);
  window.localStorage.setItem(getStoreAppearanceKey(storeId), JSON.stringify(appearance));
  return appearance;
}

export function applyStoreAppearance(root, value, logoElement) {
  const appearance = normalizeStoreAppearance(value);
  const channels = appearance.button.slice(1).match(/\w\w/g).map((channel) => {
    const component = parseInt(channel, 16) / 255;
    return component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
  });
  const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  root.style.setProperty("--store-primary", appearance.primary);
  root.style.setProperty("--store-secondary", appearance.secondary);
  root.style.setProperty("--store-background", appearance.background);
  root.style.setProperty("--store-text", appearance.text);
  root.style.setProperty("--store-button", appearance.button);
  root.style.setProperty("--store-button-text", luminance > 0.179 ? "#20232F" : "#FFFFFF");
  if (logoElement) {
    if (appearance.logo) {
      logoElement.innerHTML = `<img src="${appearance.logo}" alt="">`;
      logoElement.setAttribute("aria-label", "Store logo");
    } else {
      logoElement.textContent = "N";
      logoElement.setAttribute("aria-label", "Store home");
    }
  }
}
