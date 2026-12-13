import {
  DEFAULT_STORE_APPEARANCE,
  readStoreAppearance,
  saveStoreAppearance
} from "./store-appearance.js";

const colorFields = [
  ["primary", "Primary brand color"],
  ["secondary", "Secondary brand color"],
  ["background", "Page background"],
  ["text", "Text color"],
  ["button", "Button background"]
];
const maximumLogoSize = 1024 * 1024;
const allowedLogoTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

function showFeedback(element, message, isError = false) {
  element.textContent = message;
  element.hidden = !message;
  element.classList.toggle("appearance-feedback--error", isError);
  element.setAttribute("role", isError ? "alert" : "status");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function storefrontUrl(store) {
  if (!store?.slug) return "";
  const url = new URL("store.html", window.location.href);
  url.searchParams.set("store", store.slug);
  return url.href;
}

export function initStoreAppearance(root, storeId, store) {
  if (!store) {
    root.innerHTML = `<section class="appearance-page"><h2>Store appearance</h2><p class="appearance-feedback appearance-feedback--error" role="alert">Your store details could not be loaded. Return to the dashboard and try again.</p></section>`;
    return () => {};
  }

  const saved = readStoreAppearance(storeId);
  root.innerHTML = `<section class="appearance-page">
    <header class="appearance-intro">
      <div><h2>Store appearance</h2><p>Choose your storefront logo and colors. Changes are saved for this store only.</p></div>
    </header>
    <div class="appearance-grid">
      <article class="panel appearance-controls">
        <div class="appearance-panel-heading"><h3>Branding</h3><p>Personalize how customers see your store.</p></div>
        <div class="appearance-control-body">
          <section class="appearance-logo-section" aria-labelledby="appearanceLogoTitle">
            <h4 id="appearanceLogoTitle">Store logo</h4>
            <div class="appearance-logo-row">
              <div class="appearance-logo-preview" id="appearanceLogoPreview" aria-label="Logo preview"></div>
              <div class="appearance-logo-actions">
                <label class="button-secondary appearance-file-button" for="appearanceLogoFile">Upload logo</label>
                <input id="appearanceLogoFile" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp">
                <button class="button-text" id="removeAppearanceLogo" type="button">Remove logo</button>
              </div>
            </div>
            <p class="appearance-help">PNG, JPG, JPEG, or WebP. Maximum file size: 1 MB.</p>
          </section>
          <section class="appearance-colors" aria-labelledby="appearanceColorsTitle">
            <h4 id="appearanceColorsTitle">Brand colors</h4>
            ${colorFields.map(([name, label]) => `<label class="appearance-color-field" for="storeColor-${name}"><span>${label}</span><input id="storeColor-${name}" name="${name}" type="color"></label>`).join("")}
          </section>
          <p class="appearance-feedback" id="appearanceFeedback" aria-live="polite" hidden></p>
          <div class="appearance-actions">
            <button class="button-secondary" id="resetStoreAppearance" type="button">Reset to default</button>
            <button class="button-primary" id="saveStoreAppearance" type="button">Save changes</button>
          </div>
        </div>
      </article>
      <div class="appearance-preview-column">
        <article class="panel appearance-preview-panel">
          <div class="appearance-panel-heading"><div><h3>Live storefront preview</h3><p>Preview of your actual store using its current products and appearance.</p></div></div>
          <iframe class="appearance-store-preview" id="storeAppearancePreview" title="Live preview of your storefront"></iframe>
        </article>
        <article class="panel appearance-link-panel">
          <div><h3>Your store link</h3><p>This GitHub Pages-compatible link opens your storefront in this browser.</p><a id="storefrontPublicLink" href="${storefrontUrl(store) || "#"}" target="_blank" rel="noopener">${storefrontUrl(store) || "Store link unavailable"}</a></div>
          <button class="button-secondary" id="copyStorefrontLink" type="button"${storefrontUrl(store) ? "" : " disabled"}>Copy store link</button>
          <p class="appearance-feedback" id="storeLinkFeedback" aria-live="polite" hidden></p>
        </article>
      </div>
    </div>
  </section>`;

  const appearance = { ...saved };
  const frame = root.querySelector("#storeAppearancePreview");
  const logoPreview = root.querySelector("#appearanceLogoPreview");
  const fileInput = root.querySelector("#appearanceLogoFile");
  const feedback = root.querySelector("#appearanceFeedback");
  const frameUrl = storefrontUrl(store);
  const previewUrl = new URL(frameUrl);
  previewUrl.searchParams.set("preview", "1");
  frame.src = `${previewUrl.href}#home`;

  function renderLogo() {
    logoPreview.innerHTML = appearance.logo
      ? `<img src="${appearance.logo}" alt="Uploaded store logo">`
      : `<span>${escapeHTML(store.name.slice(0, 1).toUpperCase())}</span>`;
    root.querySelector("#removeAppearanceLogo").disabled = !appearance.logo;
  }

  function syncControls() {
    colorFields.forEach(([name]) => {
      root.querySelector(`[name="${name}"]`).value = appearance[name];
    });
    renderLogo();
    frame.contentWindow?.postMessage({
      type: "nova-storefront-preview",
      storeId,
      appearance: { ...appearance }
    }, "*");
  }

  frame.addEventListener("load", syncControls);
  colorFields.forEach(([name]) => {
    root.querySelector(`[name="${name}"]`).addEventListener("input", (event) => {
      appearance[name] = event.currentTarget.value.toUpperCase();
      showFeedback(feedback, "");
      syncControls();
    });
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const extension = file.name.split(".").pop().toLowerCase();
    const validExtension = ["png", "jpg", "jpeg", "webp"].includes(extension);
    if ((!allowedLogoTypes.has(file.type) && !(file.type === "" && validExtension)) || !validExtension) {
      showFeedback(feedback, "Choose a PNG, JPG, JPEG, or WebP image.", true);
      fileInput.value = "";
      return;
    }
    if (file.size > maximumLogoSize) {
      showFeedback(feedback, "Choose a logo smaller than 1 MB.", true);
      fileInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") {
        showFeedback(feedback, "The selected logo could not be read.", true);
        return;
      }
      appearance.logo = reader.result;
      showFeedback(feedback, "Logo preview updated. Save changes to apply it to your storefront.");
      syncControls();
    });
    reader.addEventListener("error", () => showFeedback(feedback, "The selected logo could not be read.", true));
    reader.readAsDataURL(file);
  });

  root.querySelector("#removeAppearanceLogo").addEventListener("click", () => {
    appearance.logo = "";
    fileInput.value = "";
    showFeedback(feedback, "Logo removed from the preview. Save changes to apply it to your storefront.");
    syncControls();
  });

  root.querySelector("#saveStoreAppearance").addEventListener("click", () => {
    try {
      Object.assign(appearance, saveStoreAppearance(storeId, appearance));
      showFeedback(feedback, "Your storefront appearance has been saved.");
      syncControls();
    } catch (error) {
      showFeedback(feedback, `Could not save your appearance: ${error.message}`, true);
    }
  });

  root.querySelector("#resetStoreAppearance").addEventListener("click", () => {
    Object.assign(appearance, DEFAULT_STORE_APPEARANCE);
    try {
      Object.assign(appearance, saveStoreAppearance(storeId, appearance));
      showFeedback(feedback, "Default storefront appearance restored.");
      syncControls();
    } catch (error) {
      showFeedback(feedback, `Could not reset your appearance: ${error.message}`, true);
    }
  });

  const linkFeedback = root.querySelector("#storeLinkFeedback");
  root.querySelector("#copyStorefrontLink").addEventListener("click", async () => {
    const url = root.querySelector("#storefrontPublicLink").href;
    try {
      await navigator.clipboard.writeText(url);
      showFeedback(linkFeedback, "Store link copied.");
    } catch {
      const input = document.createElement("textarea");
      input.value = url;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.append(input);
      input.select();
      const copied = document.execCommand("copy");
      input.remove();
      showFeedback(linkFeedback, copied ? "Store link copied." : "Could not copy the link. Select and copy the URL above.", !copied);
    }
  });

  syncControls();
  return () => frame.removeEventListener("load", syncControls);
}
