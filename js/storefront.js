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
  { id: "demo_tshirt_1", name: "Velocity Training T-Shirt", sku: "SPR-TSH-001", category: "T-Shirts", price: 34, quantity: 24, lowStockThreshold: 5, image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85", description: "Lightweight moisture-moving training tee for everyday workouts.", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_shorts_1", name: "Motion Flex Shorts", sku: "SPR-SHT-002", category: "Shorts", price: 42, quantity: 18, lowStockThreshold: 5, image: "https://images.unsplash.com/photo-1598971639058-fab3c3109a00?auto=format&fit=crop&w=900&q=85", description: "Flexible sports shorts with a comfortable everyday fit.", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_hoodie_1", name: "Apex Performance Hoodie", sku: "SPR-HOD-003", category: "Gym Clothes", price: 68, quantity: 14, lowStockThreshold: 4, image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85", description: "A warm performance layer for training and recovery.", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_shoe_1", name: "Stride Road Running Shoes", sku: "SPR-SHO-004", category: "Shoes", price: 96, quantity: 12, lowStockThreshold: 3, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85", description: "Responsive running shoes for road sessions and daily movement.", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_jacket_1", name: "Tempo Training Jacket", sku: "SPR-JKT-005", category: "Gym Clothes", price: 82, quantity: 9, lowStockThreshold: 3, image: "https://images.unsplash.com/photo-1544966503-7cc5ac882d5f?auto=format&fit=crop&w=900&q=85", description: "A lightweight jacket for warm-ups and outdoor training.", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_bag_1", name: "Core Gym Duffel", sku: "SPR-BAG-006", category: "Accessories", price: 58, quantity: 16, lowStockThreshold: 4, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85", description: "A streamlined carryall for gym gear and everyday essentials.", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_top_1", name: "Form Ribbed Training Top", sku: "SPR-TOP-007", category: "T-Shirts", price: 38, quantity: 20, lowStockThreshold: 5, image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85", description: "A fitted athletic top designed for comfortable movement.", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID },
  { id: "demo_bottle_1", name: "Trail Steel Bottle", sku: "SPR-BTL-008", category: "Accessories", price: 26, quantity: 30, lowStockThreshold: 8, image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85", description: "A durable insulated bottle for training sessions and commutes.", createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z", storeId: DEMO_STORE_ID }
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

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function getDemoInventory() {
  const saved = readJSON(DEMO_INVENTORY_KEY, null);
  if (Array.isArray(saved)) return saved;
  writeJSON(DEMO_INVENTORY_KEY, demoProducts);
  return clone(demoProducts);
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

function renderProductCard(product) {
  const unavailable = product.quantity <= 0;
  return `<article class="store-product-card">
    <a href="#product/${encodeURIComponent(product.id)}" aria-label="View ${escapeHTML(product.name)}">
      ${product.image ? `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy">` : `<div style="height:240px;background:#eef0f4"></div>`}
    </a>
    <div class="store-product-card-copy">
      <span class="store-product-category">${escapeHTML(product.category)}</span>
      <h3><a href="#product/${encodeURIComponent(product.id)}">${escapeHTML(product.name)}</a></h3>
      <p>${escapeHTML(product.description || "")}</p>
      <div class="store-product-footer"><strong class="store-product-price">${formatMoney(product.price)}</strong><span class="store-stock">${unavailable ? "Out of stock" : `${product.quantity} available`}</span></div>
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

function renderHome() {
  const products = getProducts();
  const categories = [...new Set(products.map((product) => product.category).filter(Boolean))];
  const featured = products.filter((product) => product.quantity > 0).slice(0, 4);
  main.innerHTML = `<section class="store-hero">
    <div class="storefront-container store-hero-grid">
      <div class="store-hero-copy">
        <span class="store-eyebrow">${isDemo ? "Sportswear collection" : "Official store"}</span>
        <h1>Move better. Wear better.</h1>
        <p>Discover ${isDemo ? "training apparel, footwear, and gym essentials" : escapeHTML(storeName) + "'s curated product collection"} made for active everyday life.</p>
        <div class="store-hero-actions"><a class="store-button" href="#shop">Shop collection</a><a class="store-button store-button-secondary" href="#cart">View cart</a></div>
      </div>
      <div class="store-hero-image"><img src="${isDemo ? "https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=1200&q=88" : "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=88"}" alt="${escapeHTML(storeName)} collection"></div>
    </div>
  </section>
  <section class="store-section"><div class="storefront-container">
    <div class="store-section-heading"><div><span class="store-eyebrow">Featured products</span><h2>Built for the next move</h2></div><a class="store-button store-button-secondary" href="#shop">Browse shop</a></div>
    ${featured.length
      ? `<div class="store-product-grid">${isPreview ? renderPreviewProduct(featured[0]) : featured.map(renderProductCard).join("")}</div>`
      : isPreview
        ? `<div class="store-product-grid">${renderPreviewProduct(products[0])}</div>`
        : `<div class="empty-store">This store is ready for products. Browse again when the owner adds its catalog.</div>`}
    ${categories.length ? `<div class="store-promo"><h2>Explore ${escapeHTML(categories.join(" · "))}</h2><p>Find equipment and apparel for training, recovery, and everyday movement.</p></div>` : ""}
  </div></section>`;
}

function renderShop() {
  main.innerHTML = `<section class="store-section"><div class="storefront-container">
    <div class="store-section-heading"><div><span class="store-eyebrow">Shop</span><h2>All products</h2><p>Browse the complete collection.</p></div></div>
    <div class="shop-toolbar"><input id="storeSearch" type="search" placeholder="Search products" aria-label="Search products"><select id="storeCategory" aria-label="Filter category"></select></div>
    <div class="category-pills" id="storeCategoryPills"></div>
    <div class="store-product-grid" id="storeProductGrid"></div>
  </div></section>`;
  const search = main.querySelector("#storeSearch");
  const categorySelect = main.querySelector("#storeCategory");
  const grid = main.querySelector("#storeProductGrid");
  const pills = main.querySelector("#storeCategoryPills");
  const products = getProducts();
  const categories = ["All", ...new Set(products.map((product) => product.category).filter(Boolean))];
  categorySelect.innerHTML = categories.map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
  pills.innerHTML = categories.map((category) => `<button class="category-pill${category === "All" ? " is-active" : ""}" type="button" data-category="${escapeHTML(category)}">${escapeHTML(category)}</button>`).join("");

  function renderFiltered() {
    const term = search.value.trim().toLowerCase();
    const category = categorySelect.value;
    const filtered = products.filter((product) => (
      (!term || `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(term))
      && (category === "All" || product.category === category)
    ));
    grid.innerHTML = filtered.length ? filtered.map(renderProductCard).join("") : `<div class="empty-store">No products match this search.</div>`;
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

function renderProduct(productId) {
  const product = getProducts().find((item) => item.id === productId);
  if (!product) {
    main.innerHTML = `<section class="store-section"><div class="storefront-container empty-store"><h1>Product unavailable</h1><a class="store-button" href="#shop">Return to shop</a></div></section>`;
    return;
  }
  main.innerHTML = `<section class="store-section"><div class="storefront-container product-detail-layout">
    <div class="product-gallery">${product.image ? `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}">` : `<div style="height:520px;background:#eef0f4"></div>`}</div>
    <div class="product-detail-copy">
      <span class="store-eyebrow">${escapeHTML(product.category)}</span>
      <h1>${escapeHTML(product.name)}</h1>
      <p class="product-detail-description">${escapeHTML(product.description || "A quality product from this store.")}</p>
      <div class="product-detail-price">${formatMoney(product.price)}</div>
      <p class="store-stock">${product.quantity > 0 ? `${product.quantity} available` : "Out of stock"}</p>
      <div class="quantity-row"><div class="quantity-control"><button type="button" id="detailMinus" aria-label="Decrease quantity">−</button><input id="detailQuantity" type="number" min="1" max="${Math.max(product.quantity, 1)}" value="1" aria-label="Quantity"><button type="button" id="detailPlus" aria-label="Increase quantity">+</button></div></div>
      <button class="store-button" id="addToCart" type="button"${product.quantity <= 0 ? " disabled" : ""}>Add to cart</button>
    </div>
  </div></section>`;
  const quantity = main.querySelector("#detailQuantity");
  const max = Math.max(product.quantity, 1);
  main.querySelector("#detailMinus").addEventListener("click", () => { quantity.value = String(Math.max(1, Number(quantity.value) - 1)); });
  main.querySelector("#detailPlus").addEventListener("click", () => { quantity.value = String(Math.min(max, Number(quantity.value) + 1)); });
  main.querySelector("#addToCart").addEventListener("click", () => {
    const requested = Math.max(1, Math.min(max, Number(quantity.value) || 1));
    const cart = getCart();
    const existing = cart.find((item) => item.productId === product.id);
    if (existing) existing.quantity = Math.min(max, existing.quantity + requested);
    else cart.push({ productId: product.id, quantity: requested });
    setCart(cart);
    window.location.hash = "#cart";
  });
}

function updateCartItem(productId, quantity) {
  const cart = getCart();
  const product = getProducts().find((item) => item.id === productId);
  const item = cart.find((candidate) => candidate.productId === productId);
  if (!item) return;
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
      ${item.product.image ? `<img src="${escapeHTML(item.product.image)}" alt="${escapeHTML(item.product.name)}">` : `<div style="width:100px;height:110px;background:#eef0f4"></div>`}
      <div><h3>${escapeHTML(item.product.name)}</h3><span class="cart-item-price">${formatMoney(item.product.price)} each</span></div>
      <div class="cart-item-actions"><div class="quantity-control"><button type="button" data-cart-minus="${escapeHTML(item.productId)}" aria-label="Decrease ${escapeHTML(item.product.name)}">−</button><input type="number" value="${item.quantity}" min="1" max="${item.product.quantity}" aria-label="Quantity for ${escapeHTML(item.product.name)}" data-cart-input="${escapeHTML(item.productId)}"><button type="button" data-cart-plus="${escapeHTML(item.productId)}" aria-label="Increase ${escapeHTML(item.product.name)}">+</button></div><button class="store-button store-button-danger" type="button" data-cart-remove="${escapeHTML(item.productId)}">Remove</button></div>
    </article>`).join("")}</div><aside class="cart-summary"><div class="cart-summary-row"><span>Subtotal</span><strong>${formatMoney(subtotal)}</strong></div><div class="cart-summary-row"><span>Payment</span><strong>Cash on Delivery</strong></div><div class="cart-summary-row cart-summary-total"><span>Total</span><strong>${formatMoney(subtotal)}</strong></div><a class="store-button" style="width:100%;margin-top:14px" href="#checkout">Proceed to checkout</a></aside></div>`
      : `<div class="empty-store"><h2>Your cart is empty</h2><a class="store-button" href="#shop">Browse products</a></div>`}
  </div></section>`;
  main.querySelectorAll("[data-cart-minus]").forEach((button) => button.addEventListener("click", () => {
    const item = getCart().find((candidate) => candidate.productId === button.dataset.cartMinus);
    if (item) updateCartItem(item.productId, item.quantity - 1);
  }));
  main.querySelectorAll("[data-cart-plus]").forEach((button) => button.addEventListener("click", () => {
    const item = getCart().find((candidate) => candidate.productId === button.dataset.cartPlus);
    if (item) updateCartItem(item.productId, item.quantity + 1);
  }));
  main.querySelectorAll("[data-cart-input]").forEach((input) => input.addEventListener("change", () => updateCartItem(input.dataset.cartInput, Number(input.value) || 1)));
  main.querySelectorAll("[data-cart-remove]").forEach((button) => button.addEventListener("click", () => {
    setCart(getCart().filter((item) => item.productId !== button.dataset.cartRemove));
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
      lineTotal: roundMoney(item.product.price * item.quantity)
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
      <aside class="cart-summary"><h3>Order summary</h3>${items.map((item) => `<div class="cart-summary-row"><span>${escapeHTML(item.product.name)} × ${item.quantity}</span><strong>${formatMoney(item.product.price * item.quantity)}</strong></div>`).join("")}<div class="cart-summary-row cart-summary-total"><span>Total</span><strong>${formatMoney(subtotal)}</strong></div><p class="store-stock">Payment method: Cash on Delivery</p></aside>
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
  const route = window.location.hash.replace(/^#/, "") || "home";
  if (route === "shop") renderShop();
  else if (route === "cart") renderCart();
  else if (route === "checkout") renderCheckout();
  else if (route.startsWith("product/")) renderProduct(decodeURIComponent(route.slice("product/".length)));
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
