// Cart and Payment functionality for Blyss
// Depends on global state, catalog, nodes, and utility functions from script.js

const RAZORPAY_KEY_ID = 'rzp_test_ShnxLaQWBrqdYv';

function renderCart() {
  const count = getCartCount();
  const total = getCartTotal();

  nodes.cartCount.textContent = String(count);
  nodes.cartTotal.textContent = formatPrice(total);

  nodes.checkoutButton.disabled = !state.cart.length;
  nodes.checkoutButton.classList.toggle("btn-disabled", !state.cart.length);

  const headerActions = document.getElementById("cart-header-actions");
  headerActions.innerHTML = `
    <button class="cart-close-btn" type="button" aria-label="Close cart" data-action="close-cart">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
    </button>
  `;

  if (!state.cart.length) {
    nodes.cartItems.innerHTML = `
      <div class="empty-state">
        <h3>Your cart is empty</h3>
        <p class="empty-copy">Add a product from recommendations or the catalog to continue to checkout.</p>
      </div>
    `;
    return;
  }

  nodes.cartItems.innerHTML = state.cart
    .map(({ id, qty }) => {
      const product = catalog.find((item) => item.id == id);
      if (!product) return "";
      return `
        <article class="cart-item">
          <img src="${getImagePath(product)}" alt="${product.name}" loading="lazy" />
          <div class="cart-item-info">
            <strong class="cart-item-name">${product.name}</strong>
            <p class="micro-copy">${product.brand} &middot; ${product.articleType}</p>
            <div class="qty-controls">
              <button type="button" aria-label="Decrease quantity" data-action="cart-step" data-id="${product.id}" data-value="-1">&#8722;</button>
              <span>${qty}</span>
              <button type="button" aria-label="Increase quantity" data-action="cart-step" data-id="${product.id}" data-value="1">&#43;</button>
            </div>
          </div>
          <div class="cart-item-actions">
            <strong>${formatPrice(product.price * qty)}</strong>
            <button type="button" class="remove-button" aria-label="Remove ${product.name}" data-action="remove-from-cart" data-id="${product.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  nodes.cartItems.insertAdjacentHTML("beforeend", `
    <button class="clear-cart-btn" type="button" data-action="clear-cart-confirm">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
      Clear all items
    </button>
  `);
}

function openCart() {
  if (nodes.accountDropdown) {
    nodes.accountDropdown.hidden = true;
  }
  nodes.loginButton?.querySelector(".chevron")?.classList.remove("open");
  document.body.classList.add("cart-open");
  nodes.cartDrawer.classList.add("open");
  nodes.cartDrawer.setAttribute("aria-hidden", "false");
  nodes.overlay.hidden = false;
}

function closeCart() {
  document.body.classList.remove("cart-open");
  nodes.cartDrawer.classList.remove("open");
  nodes.cartDrawer.setAttribute("aria-hidden", "true");
  if (!nodes.productModal.open) {
    nodes.overlay.hidden = true;
  }
}

function addToCart(productId) {
  const product = catalog.find((item) => item.id == productId);
  if (!product) {
    showToast("Product not found!");
    return;
  }

  const existing = state.cart.find((item) => item.id == productId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id: productId, qty: 1 });
  }

  persistState("blyss-cart", state.cart);
  renderApp();
  closeModal();
  openCart();
  showToast(`${product.brand} added to cart.`);
}

function updateCartQuantity(productId, delta) {
  const item = state.cart.find((entry) => entry.id == productId);
  if (!item) return;

  const newQty = item.qty + delta;
  if (newQty < 1) {
    state.cart = state.cart.filter((entry) => entry.id != productId);
    persistState("blyss-cart", state.cart);
    renderApp();
    showToast(state.cart.length ? "Item removed from cart." : "Cart is now empty.");
    return;
  }

  item.qty = newQty;
  persistState("blyss-cart", state.cart);
  renderApp();
}

function runCheckoutFlow() {
  if (!state.cart.length) {
    showToast("Your cart is empty. Add a few items first.", "warn");
    openCart();
    return;
  }

  const loginBtn = document.getElementById("login-button");
  const isLoggedIn = loginBtn && loginBtn.dataset.loggedIn === "true";
  if (!isLoggedIn) {
    showToast("Please sign in to proceed to checkout.", "warn");
    if (typeof closeCart === "function") closeCart();
    loginBtn?.click();
    return;
  }

  const count = getCartCount();
  const total = getCartTotal();
  const amountInPaise = Math.round(total * 100);

  if (typeof window.Razorpay !== "function") {
    showToast("Payment gateway is not available right now. Please reload and try again.");
    return;
  }

  const options = {
    key: RAZORPAY_KEY_ID,
    amount: amountInPaise,
    currency: "INR",
    name: "Blyss",
    description: `Payment for ${count} item${count > 1 ? "s" : ""}`,
    image: "",
    handler: function (response) {
      state.cart = [];
      persistState("blyss-cart", state.cart);
      renderApp();
      closeCart();
      showToast("Payment completed successfully! Order confirmed.");
    },
    prefill: { name: "", email: "", contact: "" },
    notes: { address: "" },
    theme: { color: typeof window.getBlyssThemeColor === "function" ? window.getBlyssThemeColor() : "#E8633A" },
    modal: {
      ondismiss: function () {
        showToast("Payment window closed.");
      }
    }
  };

  const rzp = new window.Razorpay(options);
  rzp.on("payment.failed", function () {
    showToast("Payment failed. Please try again.");
  });
  rzp.open();
}

function getCartCount() {
  return state.cart.reduce((sum, item) => sum + item.qty, 0);
}

function getCartTotal() {
  return state.cart.reduce((sum, item) => {
    const product = catalog.find((entry) => entry.id == item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", renderCart);
} else {
  renderCart();
}
