import { isStoreSuspended, readStores } from "./store-registry.js";
import { createProductRepository } from "./product-storage.js";
import { createOrderRepository, createOrderId, createOrderNumber, commitOrderAndInventory } from "./order-storage.js";
import { createCustomerRepository, isValidCustomerPhone, normalizeCustomerPhone } from "./customer-storage.js";
import { createInventoryMovementRepository, createInventoryMovementId } from "./inventory-storage.js";
import { applyStoreAppearance, readStoreAppearance } from "./store-appearance.js";

const DEMO_STORE_ID = "nova-demo-sportswear";
const DEMO_CART_KEY = "nova-demo-store-cart-v1";
const DEMO_ORDER_KEY = "nova-demo-store-orders-v1";
const DEMO_INVENTORY_KEY = "nova-demo-store-inventory-v1";

const demoProducts = [
  { id: "demo_tshirt_1", name: "Men's Performance T-Shirt", sku: "PACE-TSH-001", category: "T-Shirts", price: 25, quantity: 24, lowStockThreshold: 5, image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85", description: "A lightweight, sweat-wicking training tee built for comfortable movement from warm-up to cool-down.", sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black", "White", "Navy"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_top_1", name: "Oversized Gym T-Shirt", sku: "PACE-TSH-002", category: "T-Shirts", price: 30, quantity: 20, lowStockThreshold: 5, image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=85", description: "A relaxed-fit cotton-blend tee with room to move through lifting sessions and everyday wear.", sizes: ["S", "M", "L", "XL"], colors: ["Black", "Stone", "Olive"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_shorts_1", name: "Training Shorts", sku: "PACE-SHT-003", category: "Shorts", price: 28, quantity: 18, lowStockThreshold: 5, image: "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=900&q=85", description: "Breathable, flexible shorts with a secure waistband for high-energy training.", sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black", "Charcoal", "Navy"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_hoodie_1", name: "Sports Hoodie", sku: "PACE-HOD-004", category: "Hoodies", price: 45, quantity: 14, lowStockThreshold: 4, image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85", description: "A soft fleece-lined layer for early starts, post-workout recovery, and cooler days.", sizes: ["S", "M", "L", "XL", "XXL"], colors: ["Black", "Heather Grey", "Navy"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_shoe_1", name: "Running Shoes", sku: "PACE-SHO-005", category: "Footwear", price: 75, quantity: 12, lowStockThreshold: 3, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85", description: "Cushioned road-running shoes with a responsive feel for daily miles and tempo runs.", sizes: ["7", "8", "9", "10", "11", "12"], colors: ["Black / White", "White / Red"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_bottle_1", name: "Training Sneakers", sku: "PACE-SNK-006", category: "Footwear", price: 65, quantity: 30, lowStockThreshold: 4, image: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=85", description: "Stable, versatile training sneakers designed for gym circuits, strength work, and everyday movement.", sizes: ["7", "8", "9", "10", "11", "12"], colors: ["White / Black", "Black"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_jacket_1", name: "Gym Leggings", sku: "PACE-LGG-007", category: "Leggings", price: 35, quantity: 9, lowStockThreshold: 3, image: "https://images.unsplash.com/photo-1546483875-ad9014c88eba?auto=format&fit=crop&w=900&q=85", description: "Stretch leggings with a supportive high-rise fit for training, stretching, and recovery.", sizes: ["XS", "S", "M", "L", "XL"], colors: ["Black", "Charcoal", "Deep Plum"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_bag_1", name: "Sports Duffle Bag", sku: "PACE-BAG-008", category: "Accessories", price: 32, quantity: 16, lowStockThreshold: 4, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85", description: "A durable, roomy duffle with organized storage for training gear and daily essentials.", colors: ["Black", "Olive", "Navy"], createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID }
];

const main = document.querySelector("#storefrontMain");
const cartCount = document.querySelector("#storefrontCartCount");
const params = new URLSearchParams(window.location.search);
const storeSlug = params.get("store") || "sports-pace";
const isDemo = storeSlug === "sports-pace";
const isPreview = params.get("preview") === "1";
const legacyStore = storeSlug === "studio-sol" ? {
  id: "store_studio_sol",
  slug: "studio-sol",
  name: "Studio Sol",
  isBuiltInDemo: true
} : null;
const registeredStore = !isDemo
  ? readStores().find((store) => store.slug === storeSlug) || legacyStore
  : null;

if (!isDemo && !registeredStore) {
  main.innerHTML = `<section class="store-section"><div class="storefront-container empty-store"><h1>Store unavailable</h1><p>This store link could not be found in this browser.</p><a class="store-button" href="index.html">Return to Nova</a></div></section>`;
  throw new Error("Store link unavailable.");
}

const storeId = isDemo ? DEMO_STORE_ID : registeredStore.id;
const isSuspended = !isDemo && isStoreSuspended(storeId);
const legacySettings = registeredStore?.isBuiltInDemo
  ? readJSON(`nova-store-settings-v1:${storeId}`, {})
  : {};
const storeName = isDemo ? "PACE Sportswear" : legacySettings.business?.name || registeredStore.name;
const cartKey = isDemo ? DEMO_CART_KEY : `nova-storefront-cart-v1:${storeId}`;
document.title = `${storeName} · Nova Store`;
document.querySelector("#storefrontBrandName").textContent = storeName;
document.querySelector("#storefrontFooterName").textContent = storeName;
document.querySelector("#storefrontBrand").dataset.storeId = storeId;
const storefrontBrandMark = document.querySelector("#storefrontBrandMark");

function updateStoreAppearance(appearance) {
  if (isDemo) return;
  applyStoreAppearance(document.documentElement, appearance, storefrontBrandMark);
}

updateStoreAppearance(readStoreAppearance(storeId));
window.addEventListener("message", (event) => {
  if (event.source !== window.parent || event.data?.type !== "nova-storefront-preview" || event.data.storeId !== storeId) return;
  updateStoreAppearance(event.data.appearance);
});

function readJSON(key, fallback) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function bindDemoImageFallbacks(root) {
  if (!isDemo) return;
  root.querySelectorAll("img[data-demo-image]").forEach((image) => {
    image.addEventListener("error", () => {
      const fallback = document.createElement("div");
      fallback.className = "store-image-fallback";
      fallback.setAttribute("role", "img");
      fallback.setAttribute("aria-label", `${image.alt || "Product"} image unavailable`);
      fallback.textContent = "PACE SPORTSWEAR";
      image.replaceWith(fallback);
    }, { once: true });
  });
}

function cartItemKey(item) {
  return `${item.productId}|${item.size || ""}|${item.color || ""}`;
}

function addProductToCart(product, quantity = 1, options = {}) {
  if (!product || product.quantity < 1) return false;
  const cart = getCart();
  const nextItem = {
    productId: product.id,
    quantity: Math.min(product.quantity, Math.max(1, Number(quantity) || 1)),
    ...(options.size ? { size: options.size } : {}),
    ...(options.color ? { color: options.color } : {})
  };
  const existing = cart.find((item) => cartItemKey(item) === cartItemKey(nextItem));
  if (existing) existing.quantity = Math.min(product.quantity, existing.quantity + nextItem.quantity);
  else cart.push(nextItem);
  setCart(cart);
  return true;
}

function defaultProductOptions(product) {
  const sizes = product.sizes || [];
  return {
    size: sizes.includes("M") ? "M" : sizes.includes("9") ? "9" : sizes[0] || "",
    color: product.colors?.[0] || ""
  };
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function getDemoInventory() {
  const saved = readJSON(DEMO_INVENTORY_KEY, null);
  const savedById = new Map();
  if (Array.isArray(saved)) {
    saved.forEach((product) => {
      if (product && typeof product.id === "string" && !savedById.has(product.id)) {
        savedById.set(product.id, product);
      }
    });
  }
  const products = demoProducts.map((product) => {
    const savedProduct = savedById.get(product.id);
    const quantity = Number.isSafeInteger(savedProduct?.quantity) && savedProduct.quantity >= 0
      ? savedProduct.quantity
      : product.quantity;
    return {
      ...product,
      quantity,
      updatedAt: savedProduct?.updatedAt || product.updatedAt,
      availabilityStatus: quantity > 0 ? "In stock" : "Out of stock"
    };
  });
  if (JSON.stringify(saved) !== JSON.stringify(products)) writeJSON(DEMO_INVENTORY_KEY, products);
  return products;
}

function getProducts() {
  if (isDemo) return getDemoInventory();
  const repository = createProductRepository();
  return repository.getAll().filter((product) => product.storeId === storeId);
}

function setMerchantProducts(nextStoreProducts) {
  const base = createProductRepository();
  const retained = base.getAll().filter((product) => product.storeId !== storeId);
  base.save([...retained, ...nextStoreProducts.map((product) => ({ ...product, storeId }))]);
}

function getCart() {
  const cart = readJSON(cartKey, []);
  return Array.isArray(cart) ? cart : [];
}

function setCart(cart) {
  writeJSON(cartKey, cart);
  updateCartCount();
}

function updateCartCount() {
  cartCount.textContent = getCart().reduce((sum, item) => sum + item.quantity, 0);
}

function cartItems() {
  const products = getProducts();
  return getCart().map((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    return product ? { ...item, product } : null;
  }).filter(Boolean);
}

function renderProductCard(product, withDemoActions = false) {
  const unavailable = product.quantity <= 0;
  const options = defaultProductOptions(product);
  return `<article class="store-product-card${isDemo ? " store-product-card--demo" : ""}">
    <a href="#product/${encodeURIComponent(product.id)}" aria-label="View ${escapeHTML(product.name)}">
      ${product.image ? `<img${isDemo ? ' data-demo-image' : ""} src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy">` : `<div style="height:240px;background:#eef0f4"></div>`}
    </a>
    <div class="store-product-card-copy">
      <span class="store-product-category">${escapeHTML(product.category)}</span>
      <h3><a href="#product/${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a></h3>
      <p>${escapeHTML(product.description || "")}</p>
      <div class="store-product-footer"><strong class="store-product-price">${formatMoney(product.price)}</strong><span class="store-stock">${unavailable ? "Out of stock" : isDemo ? `${product.availabilityStatus || "In stock"} · ${product.quantity} available` : `${product.quantity} available`}</span></div>
      ${withDemoActions ? `<div class="store-product-card-actions">
        <small class="store-product-card-quick-variant">Quick add: ${escapeHTML([options.size, options.color].filter(Boolean).join(" · "))}</small>
        <a class="store-button store-button-secondary" href="#product/${encodeURIComponent(product.id)}">View Product</a>
        <button class="store-button" type="button" data-demo-add="${escapeHTML(product.id)}" title="Quick add ${escapeHTML(options.size ? `${options.size} · ` : "")}${escapeHTML(options.color)}"${unavailable ? " disabled" : ""}>Add to Cart</button>
      </div>` : ""}
    </div>
  </article>`;
}

function renderPreviewProduct(product) {
  const image = product?.image
    ? `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}">`
    : `<div class="store-preview-placeholder">${product ? "Product photo" : "Your product"}</div>`;
  const name = product?.name || "Your first product";
  const category = product?.category || "Product preview";
  const description = product?.description || "Add a product in Nova to show it in your storefront.";
  const price = product ? formatMoney(product.price) : "Set price in Products";
  return `<article class="store-product-card store-preview-product">
    ${image}
    <div class="store-product-card-copy">
      <span class="store-product-category">${escapeHTML(category)}</span>
      <h3>${escapeHTML(name)}</h3>
      <p>${escapeHTML(description)}</p>
      <div class="store-product-footer"><strong class="store-product-price">${escapeHTML(price)}</strong></div>
      <button class="store-button store-preview-add" type="button" disabled>Add to cart</button>
    </div>
  </article>`;
}

function bindDemoProductActions(root, products) {
  if (!isDemo) return;
  root.querySelectorAll("[data-demo-add]").forEach((button) => button.addEventListener("click", () => {
    const product = products.find((candidate) => candidate.id === button.dataset.demoAdd);
    if (product && addProductToCart(product, 1, defaultProductOptions(product))) {
      button.textContent = "Added to Cart";
    }
  }));
}

function renderHome() {
  const products = getProducts();
  const categories = [...new Set(products.map((product) => product.category).filter(Boolean))];
  const featured = products.filter((product) => product.quantity > 0).slice(0, 4);
  main.innerHTML = `<section class="store-hero">
    <div class="storefront-container store-hero-grid">
      <div class="store-hero-copy">
        <span class="store-eyebrow">${isDemo ? "PACE Sportswear · Training collection" : "Official store"}</span>
        <h1>${isDemo ? "Gear up for every goal." : "Move better. Wear better."}</h1>
        <p>${isDemo ? "Performance apparel, footwear, and training essentials made to move with you, in and out of the gym." : `Discover ${escapeHTML(storeName)}'s curated product collection made for active everyday life.`}</p>
        <div class="store-hero-actions"><a class="store-button" href="#shop">${isDemo ? "Shop Now" : "Shop collection"}</a><a class="store-button store-button-secondary" href="#cart">View cart</a></div>
      </div>
      <div class="store-hero-image"><img${isDemo ? ' data-demo-image' : ""} src="${isDemo ? "https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=1200&q=88" : "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=88"}" alt="${escapeHTML(storeName)} collection"></div>
    </div>
  </section>
  <section class="store-section"><div class="storefront-container">
    <div class="store-section-heading"><div><span class="store-eyebrow">Featured products</span><h2>${isDemo ? "Ready for your next session" : "Built for the next move"}</h2></div><a class="store-button store-button-secondary" href="#shop">Browse shop</a></div>
    ${featured.length
      ? `<div class="store-product-grid">${isPreview ? renderPreviewProduct(featured[0]) : featured.map((product) => renderProductCard(product, isDemo)).join("")}</div>`
      : isPreview
        ? `<div class="store-product-grid">${renderPreviewProduct(products[0])}</div>`
        : `<div class="empty-store">This store is ready for products. Browse again when the owner adds its catalog.</div>`}
    ${isDemo
      ? `<div class="store-category-section"><div class="store-section-heading"><div><span class="store-eyebrow">Find your fit</span><h2>Shop by category</h2></div></div><div class="store-category-grid">${categories.map((category) => `<a class="store-category-card" href="#shop/${encodeURIComponent(category)}"><span>${products.filter((product) => product.category === category).length} styles</span><strong>${escapeHTML(category)}</strong><span>Explore collection →</span></a>`).join("")}</div></div>`
      : categories.length
        ? `<div class="store-promo"><h2>Explore ${escapeHTML(categories.join(" · "))}</h2><p>Find equipment and apparel for training, recovery, and everyday movement.</p></div>`
        : ""}
  </div></section>`;
  bindDemoImageFallbacks(main);
  bindDemoProductActions(main, featured);
}

function renderShop(initialCategory = "All") {
  const products = getProducts();
  main.innerHTML = `<section class="store-section"><div class="storefront-container">
    <div class="store-section-heading"><div><span class="store-eyebrow">${isDemo ? "PACE Sportswear" : "Shop"}</span><h2>${isDemo ? `All ${products.length} products` : "All products"}</h2><p>Browse the complete collection.</p></div></div>
    <div class="shop-toolbar"><input id="storeSearch" type="search" placeholder="Search products" aria-label="Search products"><select id="storeCategory" aria-label="Filter category"></select></div>
    <div class="category-pills" id="storeCategoryPills"></div>
    <div class="store-product-grid" id="storeProductGrid"></div>
  </div></section>`;
  const search = main.querySelector("#storeSearch");
  const categorySelect = main.querySelector("#storeCategory");
  const grid = main.querySelector("#storeProductGrid");
  const pills = main.querySelector("#storeCategoryPills");
  const categories = ["All", ...new Set(products.map((product) => product.category).filter(Boolean))];
  const selectedCategory = categories.includes(initialCategory) ? initialCategory : "All";
  categorySelect.innerHTML = categories.map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
  categorySelect.value = selectedCategory;
  pills.innerHTML = categories.map((category) => `<button class="category-pill${category === selectedCategory ? " is-active" : ""}" type="button" data-category="${escapeHTML(category)}">${escapeHTML(category)}</button>`).join("");

  function renderFiltered() {
    const term = search.value.trim().toLowerCase();
    const category = categorySelect.value;
    const filtered = products.filter((product) => (
      (!term || `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(term))
      && (category === "All" || product.category === category)
    ));
    grid.innerHTML = filtered.length ? filtered.map((product) => renderProductCard(product, isDemo)).join("") : `<div class="empty-store">No products match this search.</div>`;
    bindDemoImageFallbacks(grid);
    bindDemoProductActions(grid, filtered);
  }
  search.addEventListener("input", renderFiltered);
  categorySelect.addEventListener("change", () => {
    pills.querySelectorAll("[data-category]").forEach((pill) => pill.classList.toggle("is-active", pill.dataset.category === categorySelect.value));
    renderFiltered();
  });
  pills.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    categorySelect.value = button.dataset.category;
    pills.querySelectorAll("[data-category]").forEach((pill) => pill.classList.toggle("is-active", pill === button));
    renderFiltered();
  });
  renderFiltered();
}

function renderProductOptions(id, label, options) {
  if (!options?.length) return "";
  return `<label class="product-option">${label}<select id="${id}" required><option value="">Select ${label.toLowerCase()}</option>${options.map((option) => `<option value="${escapeHTML(option)}">${escapeHTML(option)}</option>`).join("")}</select></label>`;
}

function renderProduct(productId) {
  const products = getProducts();
  const product = products.find((item) => item.id === productId);
  if (!product) {
    main.innerHTML = `<section class="store-section"><div class="storefront-container empty-store"><h1>Product unavailable</h1><a class="store-button" href="#shop">Return to shop</a></div></section>`;
    return;
  }
  const relatedProducts = isDemo
    ? [
      ...products.filter((item) => item.id !== product.id && item.category === product.category),
      ...products.filter((item) => item.id !== product.id && item.category !== product.category)
    ].slice(0, 4)
    : [];
  main.innerHTML = `<section class="store-section"><div class="storefront-container product-detail-layout">
    <div class="product-gallery">${product.image ? `<img${isDemo ? ' data-demo-image' : ""} src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}">` : `<div style="height:520px;background:#eef0f4"></div>`}</div>
    <div class="product-detail-copy">
      <span class="store-eyebrow">${escapeHTML(product.category)}</span>
      <h1>${escapeHTML(product.name)}</h1>
      <p class="product-detail-description">${escapeHTML(product.description || "A quality product from this store.")}</p>
      <div class="product-detail-price">${formatMoney(product.price)}</div>
      <p class="store-stock">${product.quantity > 0 ? isDemo ? `${product.availabilityStatus || "In stock"} · ${product.quantity} available` : `${product.quantity} available` : "Out of stock"}</p>
      ${isDemo ? `<div class="product-option-grid">${renderProductOptions("detailSize", "Size", product.sizes)}${renderProductOptions("detailColor", "Color", product.colors)}</div><p class="checkout-error" id="productError" role="alert" hidden></p>` : ""}
      <div class="quantity-row"><div class="quantity-control"><button type="button" id="detailMinus" aria-label="Decrease quantity">−</button><input id="detailQuantity" type="number" min="1" max="${Math.max(product.quantity, 1)}" value="1" aria-label="Quantity"><button type="button" id="detailPlus" aria-label="Increase quantity">+</button></div></div>
      <button class="store-button" id="addToCart" type="button"${product.quantity <= 0 ? " disabled" : ""}>Add to cart</button>
    </div>
  </div></section>
  ${relatedProducts.length ? `<section class="store-section"><div class="storefront-container">
    <div class="store-section-heading"><div><span class="store-eyebrow">More to explore</span><h2>Related Products</h2></div></div>
    <div class="store-product-grid">${relatedProducts.map((item) => renderProductCard(item, true)).join("")}</div>
  </div></section>` : ""}`;
  bindDemoImageFallbacks(main);
  bindDemoProductActions(main, relatedProducts);
  const quantity = main.querySelector("#detailQuantity");
  const max = Math.max(product.quantity, 1);
  main.querySelector("#detailMinus").addEventListener("click", () => { quantity.value = String(Math.max(1, Number(quantity.value) - 1)); });
  main.querySelector("#detailPlus").addEventListener("click", () => { quantity.value = String(Math.min(max, Number(quantity.value) + 1)); });
  main.querySelector("#addToCart").addEventListener("click", () => {
    const requested = Math.max(1, Math.min(max, Number(quantity.value) || 1));
    const options = isDemo
      ? { size: main.querySelector("#detailSize")?.value, color: main.querySelector("#detailColor")?.value }
      : {};
    if (isDemo && ((product.sizes?.length && !options.size) || (product.colors?.length && !options.color))) {
      const error = main.querySelector("#productError");
      error.textContent = "Choose an available size and color before adding this item.";
      error.hidden = false;
      return;
    }
    if (!addProductToCart(product, requested, options)) return;
    window.location.hash = "#cart";
  });
}

function updateCartItem(itemKey, quantity) {
  const cart = getCart();
  const item = cart.find((candidate) => cartItemKey(candidate) === itemKey);
  if (!item) return;
  const product = getProducts().find((candidate) => candidate.id === item.productId);
  item.quantity = Math.max(1, Math.min(product?.quantity || 1, quantity));
  setCart(cart);
  renderCart();
}

function renderCart() {
  const items = cartItems();
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  main.innerHTML = `<section class="store-section"><div class="storefront-container">
    <div class="store-section-heading"><div><span class="store-eyebrow">Shopping cart</span><h2>Your cart</h2></div><a class="store-button store-button-secondary" href="#shop">Continue shopping</a></div>
    ${items.length ? `<div class="cart-layout"><div class="cart-items">${items.map((item) => `<article class="cart-item">
      ${item.product.image ? `<img${isDemo ? ' data-demo-image' : ""} src="${escapeHTML(item.product.image)}" alt="${escapeHTML(item.product.name)}">` : `<div style="width:100px;height:110px;background:#eef0f4"></div>`}
      <div><h3>${escapeHTML(item.product.name)}</h3>${item.size || item.color ? `<span class="cart-item-variant">${[item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`].filter(Boolean).map(escapeHTML).join(" · ")}</span>` : ""}<span class="cart-item-price">${formatMoney(item.product.price)} each</span></div>
      <div class="cart-item-actions"><div class="quantity-control"><button type="button" data-cart-minus="${escapeHTML(cartItemKey(item))}" aria-label="Decrease ${escapeHTML(item.product.name)}">−</button><input type="number" value="${item.quantity}" min="1" max="${item.product.quantity}" aria-label="Quantity for ${escapeHTML(item.product.name)}" data-cart-input="${escapeHTML(cartItemKey(item))}"><button type="button" data-cart-plus="${escapeHTML(cartItemKey(item))}" aria-label="Increase ${escapeHTML(item.product.name)}">+</button></div><button class="store-button store-button-danger" type="button" data-cart-remove="${escapeHTML(cartItemKey(item))}">Remove</button></div>
    </article>`).join("")}</div><aside class="cart-summary"><div class="cart-summary-row"><span>Subtotal</span><strong>${formatMoney(subtotal)}</strong></div><div class="cart-summary-row"><span>Payment</span><strong>Cash on Delivery</strong></div><div class="cart-summary-row cart-summary-total"><span>Total</span><strong>${formatMoney(subtotal)}</strong></div><a class="store-button" style="width:100%;margin-top:14px" href="#checkout">Proceed to checkout</a></aside></div>`
      : `<div class="empty-store"><h2>Your cart is empty</h2><a class="store-button" href="#shop">Browse products</a></div>`}
  </div></section>`;
  bindDemoImageFallbacks(main);
  main.querySelectorAll("[data-cart-minus]").forEach((button) => button.addEventListener("click", () => {
    const item = getCart().find((candidate) => cartItemKey(candidate) === button.dataset.cartMinus);
    if (item) updateCartItem(button.dataset.cartMinus, item.quantity - 1);
  }));
  main.querySelectorAll("[data-cart-plus]").forEach((button) => button.addEventListener("click", () => {
    const item = getCart().find((candidate) => cartItemKey(candidate) === button.dataset.cartPlus);
    if (item) updateCartItem(button.dataset.cartPlus, item.quantity + 1);
  }));
  main.querySelectorAll("[data-cart-input]").forEach((input) => input.addEventListener("change", () => updateCartItem(input.dataset.cartInput, Number(input.value) || 1)));
  main.querySelectorAll("[data-cart-remove]").forEach((button) => button.addEventListener("click", () => {
    setCart(getCart().filter((item) => cartItemKey(item) !== button.dataset.cartRemove));
    renderCart();
  }));
  if (!items.length) updateCartCount();
}

function placeMerchantOrder(items, values) {
  if (isStoreSuspended(storeId)) {
    throw new Error("This store is temporarily unavailable and cannot accept orders.");
  }
  const productBase = createProductRepository();
  const orderBase = createOrderRepository();
  const customerBase = createCustomerRepository();

  const productRepository = {
    getAll: () => productBase.getAll().filter((product) => product.storeId === storeId),
    save: (nextProducts) => {
      const retained = productBase.getAll().filter((product) => product.storeId !== storeId);
      productBase.save([...retained, ...nextProducts.map((product) => ({ ...product, storeId }))]);
    }
  };
  const orderRepository = {
    getAll: () => orderBase.getAll().filter((order) => order.storeId === storeId),
    save: (nextOrders) => {
      const retained = orderBase.getAll().filter((order) => order.storeId !== storeId);
      orderBase.save([...retained, ...nextOrders.map((order) => ({ ...order, storeId }))]);
    }
  };
  const currentProducts = productRepository.getAll();
  for (const item of items) {
    const product = currentProducts.find((candidate) => candidate.id === item.productId);
    if (!product || product.quantity < item.quantity) throw new Error(`${item.product.name} does not have enough available stock.`);
  }

  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.product.price * item.quantity, 0));
  const now = new Date().toISOString();
  const order = {
    id: createOrderId(),
    orderNumber: createOrderNumber(orderRepository.getAll()),
    customerName: values.name,
    customerEmail: "",
    customerPhone: values.phone,
    items: items.map((item) => ({
      productId: item.productId,
      productName: item.product.name,
      sku: item.product.sku,
      unitPrice: item.product.price,
      quantity: item.quantity,
      lineTotal: roundMoney(item.product.price * item.quantity)
    })),
    subtotal,
    discount: 0,
    total: subtotal,
    paymentMethod: "Cash",
    paymentStatus: "Unpaid",
    orderStatus: "Pending",
    inventoryApplied: true,
    notes: `COD delivery · ${values.city} · ${values.address}${values.notes ? ` · ${values.notes}` : ""}`,
    storeId,
    createdAt: now,
    updatedAt: now
  };
  const nextProducts = currentProducts.map((product) => {
    const item = items.find((candidate) => candidate.productId === product.id);
    return item ? { ...product, quantity: product.quantity - item.quantity, updatedAt: now } : product;
  });
  commitOrderAndInventory(productRepository, orderRepository, nextProducts, [...orderRepository.getAll(), order]);

  const allCustomers = customerBase.getAll();
  const storeCustomers = allCustomers.filter((customer) => customer.storeId === storeId);
  const phone = normalizeCustomerPhone(values.phone);
  const existingCustomer = storeCustomers.find((customer) => normalizeCustomerPhone(customer.phone) === phone);
  const customer = {
    ...existingCustomer,
    id: existingCustomer?.id || `cus_storefront_${Date.now().toString(36)}`,
    storeId,
    name: values.name,
    email: existingCustomer?.email || "",
    phone: values.phone,
    address: values.address,
    notes: `City: ${values.city}${values.notes ? ` · ${values.notes}` : ""}`,
    createdAt: existingCustomer?.createdAt || now,
    updatedAt: now
  };
  const customerWarnings = [];
  try {
    customerBase.save([
      ...allCustomers.filter((record) => record.storeId !== storeId),
      ...storeCustomers.filter((record) => record.id !== existingCustomer?.id),
      customer
    ]);
  } catch (error) {
    customerWarnings.push(`The order was placed, but the customer record could not be saved: ${error.message}`);
  }

  const movementRepository = createInventoryMovementRepository();
  const warnings = [...customerWarnings];
  items.forEach((item) => {
    const previousProduct = currentProducts.find((product) => product.id === item.productId);
    const newQuantity = previousProduct.quantity - item.quantity;
    try {
      movementRepository.append({
        id: createInventoryMovementId(),
        storeId,
        productId: item.productId,
        productName: item.product.name,
        sku: item.product.sku,
        type: "stock_out",
        quantity: item.quantity,
        previousQuantity: previousProduct.quantity,
        newQuantity,
        reason: "Other",
        notes: `Cash on Delivery storefront order ${order.orderNumber}`,
        createdAt: now
      });
    } catch (error) {
      warnings.push(`The order was placed, but inventory history for ${item.product.name} could not be saved: ${error.message}`);
    }
  });
  return { order, warnings };
}

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function placeDemoOrder(items, values) {
  const inventory = getDemoInventory();
  for (const item of items) {
    const product = inventory.find((candidate) => candidate.id === item.productId);
    if (!product || product.quantity < item.quantity) throw new Error(`${item.product.name} does not have enough available stock.`);
  }
  const nextInventory = inventory.map((product) => {
    const item = items.find((candidate) => candidate.productId === product.id);
    return item ? { ...product, quantity: product.quantity - item.quantity, updatedAt: new Date().toISOString() } : product;
  });
  writeJSON(DEMO_INVENTORY_KEY, nextInventory);

  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.product.price * item.quantity, 0));
  const now = new Date().toISOString();
  const previousOrders = readJSON(DEMO_ORDER_KEY, []);
  const orderNumber = `DEMO-${String(previousOrders.length + 1).padStart(4, "0")}`;
  const order = {
    id: `demo_order_${Date.now().toString(36)}`,
    orderNumber,
    customerName: values.name,
    customerPhone: values.phone,
    city: values.city,
    address: values.address,
    notes: values.notes,
    items: items.map((item) => ({
      productId: item.productId,
      productName: item.product.name,
      quantity: item.quantity,
      unitPrice: item.product.price,
      lineTotal: roundMoney(item.product.price * item.quantity),
      ...(item.size ? { size: item.size } : {}),
      ...(item.color ? { color: item.color } : {})
    })),
    paymentMethod: "Cash on Delivery",
    subtotal,
    total: subtotal,
    createdAt: now
  };
  writeJSON(DEMO_ORDER_KEY, [...previousOrders, order]);
  return order;
}

function renderCheckout() {
  const items = cartItems();
  if (!items.length) {
    main.innerHTML = `<section class="store-section"><div class="storefront-container empty-store"><h1>Your cart is empty</h1><a class="store-button" href="#shop">Browse products</a></div></section>`;
    return;
  }
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  main.innerHTML = `<section class="store-section"><div class="storefront-container">
    <div class="store-section-heading"><div><span class="store-eyebrow">Checkout</span><h2>Cash on Delivery</h2></div></div>
    <div class="checkout-layout">
      <form class="checkout-form" id="checkoutForm" novalidate>
        <label>Customer name<input name="name" type="text" autocomplete="name" required></label>
        <label>Phone number<input name="phone" type="tel" autocomplete="tel" required></label>
        <label>City<input name="city" type="text" autocomplete="address-level2" required></label>
        <label>Full delivery address<textarea name="address" autocomplete="street-address" required></textarea></label>
        <label>Order notes <span>(optional)</span><textarea name="notes"></textarea></label>
        <p class="checkout-error" id="checkoutError" role="alert" hidden></p>
        <button class="store-button" type="submit">Place COD order</button>
      </form>
      <aside class="cart-summary"><h3>Order summary</h3>${items.map((item) => `<div class="cart-summary-row"><span>${escapeHTML(item.product.name)}${item.size || item.color ? `<small>${[item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`].filter(Boolean).map(escapeHTML).join(" · ")}</small>` : ""} × ${item.quantity}</span><strong>${formatMoney(item.product.price * item.quantity)}</strong></div>`).join("")}<div class="cart-summary-row cart-summary-total"><span>Total</span><strong>${formatMoney(subtotal)}</strong></div><p class="store-stock">Payment method: Cash on Delivery</p></aside>
    </div>
  </div></section>`;

  main.querySelector("#checkoutForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    values.name = values.name?.trim();
    values.phone = values.phone?.trim();
    values.city = values.city?.trim();
    values.address = values.address?.trim();
    values.notes = values.notes?.trim();
    const error = main.querySelector("#checkoutError");
    if (!values.name || !values.phone || !values.city || !values.address) {
      error.textContent = "Complete your name, phone, city, and delivery address.";
      error.hidden = false;
      return;
    }
    if (!isValidCustomerPhone(values.phone)) {
      error.textContent = "Enter a valid phone number with 7 to 15 digits.";
      error.hidden = false;
      return;
    }
    try {
      const result = isDemo
        ? { order: placeDemoOrder(items, values), warnings: [] }
        : placeMerchantOrder(items, values);
      setCart([]);
      renderConfirmation(result.order, result.warnings);
    } catch (checkoutError) {
      error.textContent = checkoutError.message;
      error.hidden = false;
    }
  });
}

function renderConfirmation(order, warnings = []) {
  main.innerHTML = `<section class="store-section"><div class="storefront-container"><div class="checkout-confirmation">
    <span class="store-eyebrow">Order confirmed</span>
    <h1>Thank you, ${escapeHTML(order.customerName)}.</h1>
    <p>Your Cash on Delivery order <strong>${escapeHTML(order.orderNumber)}</strong> has been placed.</p>
    <p class="store-stock">Payment is due when the order is delivered.</p>
    ${warnings.length ? `<p class="checkout-error" role="status">${warnings.map(escapeHTML).join("<br>")}</p>` : ""}
    <a class="store-button" href="#shop">Continue shopping</a>
  </div></div></section>`;
  window.scrollTo(0, 0);
}

function renderRoute() {
  const [route, ...routeParts] = (window.location.hash.replace(/^#/, "") || "home").split("/");
  if (route === "shop") renderShop(routeParts.length ? decodeURIComponent(routeParts.join("/")) : "All");
  else if (route === "cart") renderCart();
  else if (route === "checkout") renderCheckout();
  else if (route === "product") renderProduct(decodeURIComponent(routeParts.join("/")));
  else renderHome();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  updateCartCount();
}

if (isSuspended) {
  document.title = "Store unavailable · Nova Store";
  main.innerHTML = `<section class="store-section"><div class="storefront-container empty-store"><h1>Store temporarily unavailable</h1><p>This store is not currently accepting orders.</p><a class="store-button" href="index.html">Return to Nova</a></div></section>`;
} else {
  window.addEventListener("hashchange", renderRoute);
  renderRoute();
}
