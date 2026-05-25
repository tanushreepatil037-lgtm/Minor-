const catalog = Array.isArray(window.PRODUCT_CATALOG) ? window.PRODUCT_CATALOG : [];

const state = {
  search: "",
  gender: "All",
  categories: new Set(),
  usages: new Set(),
  colors: new Set(),
  minPrice: 0,
  maxPrice: 5000,
  sort: "recommended",
  page: 1,
  cart: loadState("blyss-cart", []),
  viewed: loadState("blyss-viewed", []),
  wishlist: new Set(loadState("blyss-wishlist", [])),
  viewingWishlist: false,
  loadingTimer: 0,
  toastTimer: 0,
};

const colorMap = {
  Black: "#1f1f1f",
  Blue: "#2d72d8",
  "Navy Blue": "#1b3d7a",
  White: "#f2f2f2",
  Red: "#d33d3d",
  Green: "#4f9c69",
  Yellow: "#d6ac17",
  Grey: "#8b939b",
  Brown: "#8a5a3d",
  Pink: "#df7fa0",
  Purple: "#8862c9",
  Orange: "#d18234",
  Beige: "#d7c3a1",
  Silver: "#b9c1c8",
  Gold: "#cfaa42",
  Maroon: "#7c243d",
  Copper: "#b87333",
  Cream: "#f3e7cf",
  "Grey Melange": "#aeb4ba",
  Magenta: "#c02a83",
  Olive: "#737a35",
  Steel: "#8f9aa3",
  Tan: "#c79b6b",
  Teal: "#16847f",
  Neutral: "#c6cbd1",
};

const categoryDisplayMap = {
  Apparel: "Clothes",
  Footwear: "Footwear",
  Accessories: "Accessories",
  "Free Items": "Free Items",
};

initializeTryOnLibrary(catalog);

const config = deriveCatalogConfig(catalog);

const nodes = {
  searchForm: document.getElementById("search-form"),
  searchInput: document.getElementById("search-input"),
  categoryFilters: document.getElementById("category-filters"),
  usageFilters: document.getElementById("usage-filters"),
  colorFilters: document.getElementById("color-filters"),
  genderFilters: document.getElementById("gender-filters"),
  priceRange: document.getElementById("price-range"),
  priceMin: document.getElementById("price-min"),
  priceFill: document.getElementById("price-fill"),
  priceValue: document.getElementById("price-value"),
  sortSelect: document.getElementById("sort-select"),
  activeFilters: document.getElementById("active-filters"),
  collectionGrid: document.getElementById("collection-grid"),
  resultsSummary: document.getElementById("results-summary"),
  resultsGrid: document.getElementById("results-grid"),
  recommendationsGrid: document.getElementById("recommendations-grid"),
  recommendationInsight: document.getElementById("recommendation-insight"),
  cartButton: document.getElementById("cart-button"),
  heroCartCta: document.getElementById("hero-cart-cta"),
  closeCart: document.getElementById("close-cart"),
  cartDrawer: document.getElementById("cart-drawer"),
  cartItems: document.getElementById("cart-items"),
  cartCount: document.getElementById("cart-count"),
  cartTotal: document.getElementById("cart-total"),
  checkoutButton: document.getElementById("checkout-button"),
  footerCheckout: document.getElementById("footer-checkout"),
  continueShopping: document.getElementById("continue-shopping"),
  loginButton: document.getElementById("login-button"),
  accountDropdown: document.getElementById("account-dropdown"),
  accountOrders: document.getElementById("account-orders"),
  accountWishlist: document.getElementById("account-wishlist"),
  accountSignout: document.getElementById("account-signout"),
  searchSuggestions: document.getElementById("search-suggestions"),
  hamburger: document.getElementById("hamburger"),
  quickNav: document.getElementById("quick-nav"),
  overlay: document.getElementById("overlay"),
  resetFilters: document.getElementById("reset-filters"),
  heroTitle: document.getElementById("hero-title"),
  heroDescription: document.getElementById("hero-description"),
  heroVisual: document.getElementById("hero-visual"),
  heroChips: document.getElementById("hero-chips"),
  heroProductCount: document.getElementById("hero-product-count"),
  heroRecommendationCount: document.getElementById("hero-recommendation-count"),
  heroCartItems: document.getElementById("hero-cart-items"),
  productModal: document.getElementById("product-modal"),
  modalBody: document.getElementById("modal-body"),
  closeModal: document.getElementById("close-modal"),
  loadingIndicator: document.getElementById("loading-indicator"),
  backToTop: document.getElementById("back-to-top"),
  toast: document.getElementById("toast"),
};

let tryOnObserver = null;
const preloadedTryOnImages = new Set();

initializeApp();

function initializeApp() {
  // Welcome toast after sign up
  const welcomeName = sessionStorage.getItem('blyss_welcome');
  if (welcomeName) {
    sessionStorage.removeItem('blyss_welcome');
    setTimeout(() => showToast(`Welcome to Blyss, ${welcomeName}! 🎉 Your account is ready.`), 600);
  }

  if (!catalog.length) {
    nodes.resultsGrid.innerHTML = `
      <div class="empty-state">
        <h3>Catalog unavailable</h3>
        <p class="empty-copy">The local product data could not be loaded. Make sure <code>catalog.js</code> is present beside the page.</p>
      </div>
    `;
    return;
  }

  state.minPrice = config.minPrice;
  state.maxPrice = config.maxPrice;
  nodes.priceMin.min = String(config.minPrice);
  nodes.priceMin.max = String(config.maxPrice);
  nodes.priceMin.value = String(config.minPrice);
  nodes.priceRange.min = String(config.minPrice);
  nodes.priceRange.max = String(config.maxPrice);
  nodes.priceRange.value = String(state.maxPrice);
  nodes.sortSelect.value = state.sort;
  updatePriceFill();

  bindEvents();
  renderApp();
  updateBackToTopVisibility();
}

function bindEvents() {
  nodes.searchInput.addEventListener("input", (event) => {
    applySearch(event.target.value);
    renderSearchSuggestions(event.target.value);
  });

  nodes.searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    applySearch(nodes.searchInput.value, { revealResults: true });
    flashLoading();
  });

  nodes.priceRange.addEventListener("input", () => {
    if (Number(nodes.priceRange.value) < Number(nodes.priceMin.value)) {
      nodes.priceRange.value = nodes.priceMin.value;
    }
    state.maxPrice = Number(nodes.priceRange.value);
    updatePriceFill();
    flashLoading();
    renderApp();
  });

  nodes.priceMin.addEventListener("input", () => {
    if (Number(nodes.priceMin.value) > Number(nodes.priceRange.value)) {
      nodes.priceMin.value = nodes.priceRange.value;
    }
    state.minPrice = Number(nodes.priceMin.value);
    updatePriceFill();
    flashLoading();
    renderApp();
  });

  nodes.sortSelect.addEventListener("change", (event) => {
    state.sort = event.target.value;
    flashLoading();
    renderApp();
  });

  nodes.resetFilters.addEventListener("click", () => {
    resetFilters();
    showToast("Filters cleared. Showing the full catalog again.");
  });

  [nodes.cartButton, nodes.heroCartCta].forEach((node) => {
    if (node) {
      node.addEventListener("click", () => {
        if (typeof openCart === "function") {
          openCart();
        }
      });
    }
  });

  if (nodes.closeCart) {
    nodes.closeCart.addEventListener("click", () => {
      if (typeof closeCart === "function") {
        closeCart();
      }
    });
  }
  nodes.overlay.addEventListener("click", () => {
    if (typeof closeCart === "function") {
      closeCart();
    }
    closeModal();
  });

  nodes.checkoutButton.addEventListener("click", () => {
    if (typeof runCheckoutFlow === "function") {
      runCheckoutFlow();
    }
  });
  nodes.footerCheckout.addEventListener("click", () => {
    if (typeof runCheckoutFlow === "function") {
      runCheckoutFlow();
    }
  });
  nodes.continueShopping.addEventListener("click", () => {
    if (typeof closeCart === "function") {
      closeCart();
    }
  });
  nodes.loginButton.addEventListener("click", () => {
    const isLoggedIn = nodes.loginButton.dataset.loggedIn === "true";
    if (isLoggedIn) {
      const isHidden = nodes.accountDropdown.hidden;
      nodes.accountDropdown.hidden = !isHidden;
      nodes.loginButton.querySelector(".chevron")?.classList.toggle("open", !isHidden);
      // close cart if open
      if (!isHidden && typeof closeCart === "function") closeCart();
    } else {
      nodes.loginButton.innerHTML = `My Account <span class="chevron" aria-hidden="true">&#9660;</span>`;
      nodes.loginButton.dataset.loggedIn = "true";
      nodes.accountDropdown.hidden = true;
      if (typeof closeCart === "function") closeCart();
      showToast("Signed in successfully.");
    }
  });

  if (nodes.accountSignout) {
    nodes.accountSignout.addEventListener("click", () => {
      nodes.loginButton.innerHTML = "Sign In";
      nodes.loginButton.dataset.loggedIn = "false";
      nodes.accountDropdown.hidden = true;
      nodes.loginButton.querySelector(".chevron")?.classList.remove("open");
      showToast("Signed out.");
    });
  }

  if (nodes.accountOrders) {
    nodes.accountOrders.addEventListener("click", () => {
      if (nodes.loginButton.dataset.loggedIn !== "true") {
        showToast("Sign in first to view orders.", "warn");
        nodes.loginButton.click();
        return;
      }
      nodes.accountDropdown.hidden = true;
      if (typeof openCart === "function") {
        openCart();
      }
      showToast(state.cart.length
        ? "Opening your cart to review recent orders."
        : "No orders yet. Add items to cart and checkout to place your first order.");
    });
  }

  if (nodes.accountWishlist) {
    nodes.accountWishlist.addEventListener("click", () => {
      if (nodes.loginButton.dataset.loggedIn !== "true") {
        showToast("Sign in first to view your wishlist.", "warn");
        nodes.loginButton.click();
        return;
      }
      nodes.accountDropdown.hidden = true;
      if (!state.wishlist.size) {
        showToast("Your wishlist is empty. Add favorites to save them.");
        return;
      }
      state.viewingWishlist = true;
      state.page = 1;
      renderApp();
      document.getElementById("catalog-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      showToast(`Showing ${state.wishlist.size} wishlist item${state.wishlist.size !== 1 ? "s" : ""}.`);
    });
  }

  document.addEventListener("click", (event) => {
    if (nodes.accountDropdown && !nodes.accountDropdown.hidden) {
      if (!nodes.accountDropdown.contains(event.target) && event.target !== nodes.loginButton) {
        nodes.accountDropdown.hidden = true;
      }
    }
  });

  if (nodes.hamburger) {
    nodes.hamburger.addEventListener("click", () => {
      const expanded = nodes.hamburger.getAttribute("aria-expanded") === "true";
      nodes.hamburger.setAttribute("aria-expanded", String(!expanded));
      nodes.quickNav.classList.toggle("open", !expanded);
    });
  }

  nodes.searchInput.addEventListener("blur", () => {
    setTimeout(() => { nodes.searchSuggestions.hidden = true; }, 150);
  });

  nodes.searchSuggestions.addEventListener("click", (event) => {
    const item = event.target.closest(".suggestion-item");
    if (!item) return;
    const value = item.dataset.value;
    nodes.searchInput.value = value;
    nodes.searchSuggestions.hidden = true;
    applySearch(value, { revealResults: true });
    flashLoading();
  });

  initActiveNavTracking();

  const filtersToggle = document.getElementById("filters-toggle");
  const filtersPanel = document.getElementById("filters-panel");
  if (filtersToggle && filtersPanel) {
    filtersToggle.addEventListener("click", () => {
      const open = filtersPanel.classList.toggle("open");
      filtersToggle.setAttribute("aria-expanded", String(open));
      filtersToggle.textContent = open ? "\u2715 Close Filters" : "\uD83D\uDD27 Filters & Sort";
    });
  }

  nodes.closeModal.addEventListener("click", closeModal);
  nodes.productModal.addEventListener("close", () => {
    if (!nodes.cartDrawer.classList.contains("open")) {
      nodes.overlay.hidden = true;
    }
  });

  document.addEventListener("click", handleDocumentClick);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (typeof closeCart === "function") {
        closeCart();
      }
      closeModal();
    }
  });

  document.addEventListener(
    "error",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement) || target.dataset.fallbackApplied === "true") {
        return;
      }

      target.dataset.fallbackApplied = "true";
      target.src = createPlaceholderDataUri(target.alt || "Product image");
      target.classList.add("image-fallback");
      const wrap = target.closest(".product-image-wrap, .hero-product, .collection-thumbs, .cart-item, .related-card, .modal-image");
      if (wrap) {
        wrap.classList.add("image-fallback-wrap");
      }
    },
    true,
  );

  window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });
  nodes.backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function handleDocumentClick(event) {
  const actionNode = event.target.closest("[data-action]");
  if (!actionNode) {
    return;
  }

  const { action, value, id } = actionNode.dataset;

  if (action === "toggle-wishlist") {
    const pid = Number(id);
    if (state.wishlist.has(pid)) {
      state.wishlist.delete(pid);
      showToast("Removed from wishlist.");
    } else {
      state.wishlist.add(pid);
      showToast("Added to wishlist!");
    }
    persistState("blyss-wishlist", [...state.wishlist]);
    renderApp();
    return;
  }

  if (action === "toggle-gender") {
    state.gender = value;
    state.page = 1;
    flashLoading();
    renderApp();
    return;
  }

  if (action === "toggle-category") {
    toggleSetValue(state.categories, value);
    state.page = 1;
    flashLoading();
    renderApp();
    return;
  }

  if (action === "toggle-usage") {
    toggleSetValue(state.usages, value);
    state.page = 1;
    flashLoading();
    renderApp();
    return;
  }

  if (action === "toggle-color") {
    toggleSetValue(state.colors, value);
    state.page = 1;
    flashLoading();
    renderApp();
    return;
  }

  if (action === "remove-filter") {
    clearFilterToken(value);
    flashLoading();
    renderApp();
    return;
  }

  if (action === "quick-category") {
    state.categories.clear();
    state.categories.add(value);
    flashLoading();
    renderApp();
    document.getElementById("catalog-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  if (action === "toggle-tryon") {
    toggleCardTryOn(actionNode.closest(".product-card"), Number(id));
    return;
  }

  if (action === "tryon-gender") {
    switchCardTryOnGender(actionNode.closest(".product-card"), Number(id), value);
    return;
  }

  if (action === "toggle-modal-tryon") {
    toggleModalTryOn(Number(id));
    return;
  }

  if (action === "modal-tryon-gender") {
    switchModalTryOnGender(Number(id), value);
    return;
  }

  if (action === "add-to-cart") {
    if (typeof addToCart === "function") {
      addToCart(Number(id));
    }
    // button feedback
    const btn = actionNode;
    if (btn.classList.contains("add-to-cart-btn")) {
      btn.textContent = "\u2713 Added";
      btn.classList.add("in-cart");
    }
    return;
  }

  if (action === "close-cart") {
    if (typeof closeCart === "function") {
      closeCart();
    }
    return;
  }

  if (action === "clear-cart" || action === "clear-cart-confirm") {
    state.cart = [];
    persistState("blyss-cart", state.cart);
    renderApp();
    showToast("Cart cleared.");
    if (typeof closeCart === "function") closeCart();
    return;
  }

  if (action === "open-product") {
    openProductModal(Number(id));
    return;
  }

  if (action === "cart-step") {
    if (typeof updateCartQuantity === "function") {
      updateCartQuantity(Number(id), Number(value));
    }
  }

  if (action === "remove-from-cart") {
    const item = state.cart.find((entry) => entry.id === Number(id));
    if (item) {
      item.qty = 0;
      state.cart = state.cart.filter((entry) => entry.qty > 0);
      persistState("blyss-cart", state.cart);
      renderApp();
      if (!state.cart.length) {
        showToast("Item removed. Cart is now empty.");
        closeCart();
      } else {
        showToast("Item removed from cart.");
      }
    }
  }
}

function renderApp() {
  renderStaticFilters();

  const filtered = getFilteredProducts();
  const recommendations = getRecommendations(filtered);

  renderHero(recommendations.length ? recommendations : filtered.slice(0, 3), filtered, recommendations);
  renderCollections();
  renderActiveFilters();
  renderRecommendationInsight(filtered, recommendations);
  renderRecommendations(recommendations);
  renderResults(filtered);
  if (typeof renderCart === "function") {
    renderCart();
  }
  preloadVisibleTryOnImages();
}

function renderStaticFilters() {
  nodes.genderFilters.innerHTML = ["All", ...config.genders]
    .map((gender) => `
      <button
        class="chip ${state.gender === gender ? "active" : ""}"
        type="button"
        data-action="toggle-gender"
        data-value="${gender}"
      >${gender}</button>
    `)
    .join("");

  nodes.categoryFilters.innerHTML = config.categories
    .map((category) => filterButtonMarkup("toggle-category", category, config.categoryCounts[category], state.categories.has(category)))
    .join("");

  nodes.usageFilters.innerHTML = config.usages
    .map((usage) => {
      const count = config.usageCounts[usage] || 0;
      return filterButtonMarkup("toggle-usage", usage, count, state.usages.has(usage));
    })
    .join("");

  nodes.colorFilters.innerHTML = config.colors
    .map((color) => {
      const lightSwatches = new Set(["White", "Beige", "Silver", "Neutral"]);
      return `
        <button
          class="chip color-chip ${state.colors.has(color) ? "active" : ""}"
          style="--swatch:${colorMap[color] || colorMap.Neutral}"
          type="button"
          data-action="toggle-color"
          data-value="${color}"
          ${lightSwatches.has(color) ? 'data-light-swatch="true"' : ""}
        >${color}</button>
      `;
    })
    .join("");

  nodes.priceValue.textContent = `${formatPrice(state.minPrice)} – ${formatPrice(state.maxPrice)}`;

  // Stagger mood-applied filter chips with pop-in animation
  if (typeof window.getActiveMoodId === "function" && window.getActiveMoodId()) {
    const moodChips = [
      ...nodes.usageFilters.querySelectorAll(".filter-option.active"),
      ...nodes.colorFilters.querySelectorAll(".chip.active"),
    ];
    moodChips.forEach((el, i) => {
      el.classList.add("mood-applied");
      el.style.animationDelay = `${i * 50}ms`;
    });
  }
}

function renderHero(items, filtered, recommendations) {
  const featured = items.slice(0, 3);
  const favoriteCategory = inferPreferredValue("masterCategory") || featured[0]?.masterCategory || "Apparel";
  const favoriteUsage = inferPreferredValue("usage") || featured[0]?.usage || "Everyday";
  const activeMood = typeof window.getActiveMoodDetails === "function"
    ? window.getActiveMoodDetails()
    : null;

  nodes.heroTitle.textContent = activeMood
    ? activeMood.headline
    : buildHeroHeadline(favoriteCategory, favoriteUsage);
  nodes.heroDescription.textContent = activeMood
    ? activeMood.description
    : state.search
      ? `Showing smarter matches for "${state.search}" with live filtering and refreshed recommendations.`
      : "Browse best matches, compare details quickly, and add the right product to cart with confidence.";

  nodes.heroChips.innerHTML = config.categories
    .slice(0, 4)
    .map((category) => `
      <button
        class="chip ${state.categories.has(category) ? "active" : ""}"
        type="button"
        data-action="quick-category"
        data-value="${category}"
      >${displayCategory(category)}</button>
    `)
    .join("");

  nodes.heroVisual.innerHTML = featured
    .map((product, index) => `
      <article class="hero-product hero-product-fade" style="animation-delay:${index * 80}ms">
        <div class="hero-product-img-wrap">
          <img src="${getImagePath(product)}" alt="${product.name}" loading="lazy" />
        </div>
        <div class="hero-product-label">
          <strong>${getHeroThumbTitle(product)}</strong>
          <span>${getHeroThumbSubtitle(product)}</span>
        </div>
      </article>
    `)
    .join("");

  nodes.heroProductCount.textContent = String(filtered.length);
  nodes.heroRecommendationCount.textContent = String(recommendations.length);
  const cartCount = typeof getCartCount === "function"
    ? getCartCount()
    : state.cart.reduce((sum, item) => sum + item.qty, 0);
  nodes.heroCartItems.textContent = String(cartCount);
  animateStatNumbers();
}

function renderCollections() {
  const collectionOrder = ["Apparel", "Footwear", "Accessories"];
  const tones = {
    Apparel: "warm",
    Footwear: "cool",
    Accessories: "gold",
  };

  nodes.collectionGrid.innerHTML = collectionOrder
    .filter((category) => config.categoryCounts[category])
    .map((category) => {
      const products = catalog.filter((item) => item.masterCategory === category).slice(0, 3);
      const count = config.categoryCounts[category];
      return `
        <article class="collection-card ${tones[category] || ""}">
          <div class="collection-meta">
            <p class="eyebrow">${count} item${count !== 1 ? "s" : ""} available</p>
            <h3>${displayCategory(category)}</h3>
            <p>${collectionDescription(category)}</p>
            <button class="collection-explore-btn" type="button" data-action="quick-category" data-value="${category}">
              Explore ${displayCategory(category)}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </div>
          <div class="collection-thumbs">
            ${products.map((product) => `<img src="${getImagePath(product)}" alt="${product.name}" loading="lazy" onerror="this.style.display='none'" />`).join("")}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderActiveFilters() {
  const tokens = [];

  if (state.search) {
    tokens.push({ label: `Search: ${state.search}`, value: "search:reset" });
  }

  if (state.gender !== "All") {
    tokens.push({ label: state.gender, value: `gender:${state.gender}` });
  }

  if (state.viewingWishlist) {
    tokens.push({ label: `Wishlist (${state.wishlist.size})`, value: "wishlist:view" });
  }

  state.categories.forEach((category) => tokens.push({ label: displayCategory(category), value: `category:${category}` }));
  state.usages.forEach((usage) => tokens.push({ label: usage, value: `usage:${usage}` }));
  state.colors.forEach((color) => tokens.push({ label: color, value: `color:${color}` }));

  if (state.maxPrice < config.maxPrice) {
    tokens.push({ label: `Up to ${formatPrice(state.maxPrice)}`, value: "price:reset" });
  }

  nodes.activeFilters.innerHTML = tokens.length
    ? tokens
        .map((token) => `
          <button class="active-filter-pill" type="button" data-action="remove-filter" data-value="${token.value}">
            ${token.label} x
          </button>
        `)
        .join("")
    : `<span class="muted-label">No filters applied. Recommendations are adapting to your recent browsing and cart activity.</span>`;
}

function renderRecommendationInsight(filtered, recommendations) {
  const preferredCategory = inferPreferredValue("masterCategory");
  const preferredUsage = inferPreferredValue("usage");
  const preferredColor = inferPreferredValue("color");

  const reasons = [];
  if (state.search) {
    reasons.push(`search: "${state.search}"`);
  }
  if (preferredCategory) {
    reasons.push(`recent interest in ${displayCategory(preferredCategory).toLowerCase()}`);
  }
  if (preferredUsage) {
    reasons.push(`${preferredUsage.toLowerCase()} style browsing`);
  }
  if (preferredColor) {
    reasons.push(`${preferredColor.toLowerCase()} color preference`);
  }

  const moodPrefix = typeof window.getMoodInsightPrefix === "function" ? window.getMoodInsightPrefix() : null;
  const summary = moodPrefix
    ? moodPrefix
    : (reasons.length
      ? `Updating from ${reasons.slice(0, 3).join(", ")}.`
      : "Picks will improve as you search, browse, and add items to cart.");

  const matchCount = filtered.length;

  nodes.recommendationInsight.innerHTML = `
    <div class="insight-card">
      <div class="insight-card-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2a7 7 0 0 1 7 7c0 3.5-2.5 6-4 7.5V18a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-1.5C7.5 15 5 12.5 5 9a7 7 0 0 1 7-7z"/>
          <line x1="9" y1="21" x2="15" y2="21"/>
          <line x1="9" y1="23" x2="15" y2="23"/>
        </svg>
      </div>
      <div class="insight-card-body">
        <strong>
          <span class="insight-pulse" aria-hidden="true"></span>
          ${recommendations.length} AI pick${recommendations.length !== 1 ? "s" : ""} ready
        </strong>
        <p class="micro-copy">
          ${summary}
          <button class="insight-why" type="button" title="Your browsing and cart activity shapes these picks. No personal data leaves your device.">Why am I seeing this?</button>
        </p>
        <span class="muted-label" style="font-size:0.82rem">${matchCount} product${matchCount !== 1 ? "s" : ""} match your current filters.</span>
      </div>
    </div>
  `;

  document.querySelector(".insight-why")?.addEventListener("click", () => {
    showToast("Picks are based on your search terms, viewed products, and cart — all stored locally on your device only.");
  });
}

function renderRecommendations(items) {
  if (!items.length) {
    nodes.recommendationsGrid.innerHTML = `
      <div class="empty-state">
        <h3>No recommendation matches yet</h3>
        <p class="empty-copy">Try widening the price range or clearing one of the active filters.</p>
      </div>
    `;
    return;
  }

  nodes.recommendationsGrid.innerHTML = items.slice(0, 4).map((product, index) => productCardMarkup(product, true, index)).join("");
}

function renderResults(items) {
  const PAGE_SIZE = 24;
  const count = items.length;
  nodes.resultsSummary.textContent = state.search
    ? `${count} result${count !== 1 ? "s" : ""} for "${state.search}"`
    : `${count} product${count !== 1 ? "s" : ""} available`;

  if (!count) {
    nodes.resultsGrid.innerHTML = `
      <div class="empty-state empty-state-rich" role="status">
        <div class="empty-icon" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </div>
        <h3>No products match your filters</h3>
        <p class="empty-copy">Try searching for "shirt", "watch", "bag", or "shoes", or clear a filter to widen results.</p>
        <button class="primary-button" type="button" style="width:auto;flex:none;margin-top:4px" onclick="resetFilters()">Clear all filters</button>
      </div>
    `;
    return;
  }

  const visible = items.slice(0, state.page * PAGE_SIZE);
  const hasMore = visible.length < count;

  nodes.resultsGrid.innerHTML = visible.map((product, index) => productCardMarkup(product, false, index)).join("");

  const existing = document.getElementById("load-more-btn");
  if (existing) existing.remove();

  if (hasMore) {
    const btn = document.createElement("button");
    btn.id = "load-more-btn";
    btn.className = "load-more-btn";
    btn.textContent = `Show more (${count - visible.length} remaining)`;
    btn.addEventListener("click", () => {
      state.page += 1;
      renderResults(items);
    });
    nodes.resultsGrid.insertAdjacentElement("afterend", btn);
  }
}

function openProductModal(productId) {
  const product = catalog.find((item) => item.id === productId);
  if (!product) return;

  pushViewedProduct(product.id);
  const related = getProductRecommendations(product, 4);
  const stars = renderStars(product.rating);
  const mrp = Math.round(product.price * 1.2);
  const discount = Math.round(((mrp - product.price) / mrp) * 100);
  const tryOn = getTryOnAvailability(product);
  const tryOnGender = resolveTryOnGender(product);

  const metaFields = [
    { label: "Brand", value: product.brand },
    { label: "Type", value: product.articleType },
    { label: "Color", value: product.color },
    { label: "Usage", value: product.usage },
    { label: "For", value: product.gender },
  ];

  nodes.modalBody.innerHTML = `
    <div class="modal-image-panel">
      <div class="modal-image-stage" data-tryon-mode="product" data-tryon-gender="${tryOnGender}">
        <img class="modal-image" src="${getImagePath(product)}" alt="${product.name}" data-original-src="${getImagePath(product)}" />
        <span class="tryon-model-label" aria-live="polite">Model view</span>
      </div>
      ${tryOn ? `
        ${hasBothTryOnGenders(product) ? renderTryOnGenderToggle(product.id, tryOnGender, "modal-tryon-gender", "modal") : ""}
        <button class="modal-tryon-button" type="button" data-action="toggle-modal-tryon" data-id="${product.id}" aria-label="See this item on a model">
          &#10024; See This On a Model
        </button>
      ` : ""}
    </div>
    <div class="modal-copy">
      <p class="eyebrow">${displayCategory(product.masterCategory)}</p>
      <h3>${cleanProductName(product.name)}</h3>
      <div class="modal-meta-tags">
        ${metaFields.map((f) => `<span class="modal-meta-tag"><span class="modal-meta-label">${f.label}</span>${f.value}</span>`).join("")}
      </div>
      <div class="modal-price-row">
        <div class="price-block">
          <strong class="price">${formatPrice(product.price)}</strong>
          <span class="mrp-price">${formatPrice(mrp)}</span>
          <span class="discount-badge">${discount}% off</span>
        </div>
        <span class="rating">${stars} <span class="rating-num">${product.rating}</span> <span class="muted-label">(${product.reviews} reviews)</span></span>
      </div>
      <div class="badge-row">
        ${(product.badges || []).filter((b) => !["Fall","Summer","Winter","Spring"].includes(b)).map((b) => `<span class="badge">${b}</span>`).join("")}
      </div>
      <div id="sf-modal-size-section" class="sf-modal-size-section">
        ${(function() {
          const sfProfile = typeof window.sfLoadSizeProfile === 'function' ? window.sfLoadSizeProfile() : null;
          const sfSize = sfProfile && typeof window.sfGetSizeForProduct === 'function' ? window.sfGetSizeForProduct(product, sfProfile) : null;
          if (sfSize) {
            return `<div class="sf-modal-rec">&#x1F4CF; Your recommended size: <strong>${sfSize}</strong></div>`;
          }
          return `<a class="sf-modal-link" href="#" onclick="event.preventDefault(); if(window.sfOpenSizeFinder) window.sfOpenSizeFinder();">Not sure about your size? &rarr; Get your size recommendation</a>`;
        })()}
      </div>
      <div class="card-actions" style="margin-top:14px">
        <button class="primary-button" type="button" data-action="add-to-cart" data-id="${product.id}">Add to Cart</button>
        <button class="ghost-button secondary" type="button" data-action="quick-category" data-value="${product.masterCategory}">See Similar ${product.articleType}s</button>
      </div>
      ${(function() {
        const sfProfile = typeof window.sfLoadSizeProfile === 'function' ? window.sfLoadSizeProfile() : null;
        if (sfProfile) {
          return `<a class="sf-retake-link" href="#" onclick="event.preventDefault(); if(window.sfOpenSizeFinder) window.sfOpenSizeFinder();">Not right? Retake size quiz</a>`;
        }
        return '';
      })()}
      <div class="related-heading">
        <strong>You may also like</strong>
        <p class="micro-copy">Similar category, style, and color matches.</p>
      </div>
      <div class="related-row">
        ${related.map((item) => {
          const itemMrp = Math.round(item.price * 1.2);
          return `
            <button class="related-card" type="button" data-action="open-product" data-id="${item.id}">
              <img src="${getImagePath(item)}" alt="${item.name}" loading="eager" onerror="this.src='${createPlaceholderDataUri(item.name)}'" />
              <strong>${item.brand}</strong>
              <p class="micro-copy">${item.articleType}</p>
              <div class="related-price-row">
                <span class="related-price">${formatPrice(item.price)}</span>
                <button class="related-add-btn" type="button" data-action="add-to-cart" data-id="${item.id}" aria-label="Add ${item.name} to cart">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                </button>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    </div>
  `;

  renderApp();
  nodes.overlay.hidden = false;
  nodes.productModal.showModal();
  nodes.productModal.scrollTop = 0;
  nodes.modalBody.scrollTop = 0;
}

function closeModal() {
  if (nodes.productModal.open) {
    nodes.productModal.close();
  }
}

function getFilteredProducts() {
  const term = normalizeSearchTerm(state.search);

  const filtered = catalog.filter((product) => {
    const searchText = normalizeSearchTerm(
      `${product.name} ${product.brand} ${product.gender} ${product.masterCategory} ${product.subCategory} ${product.articleType} ${product.color} ${product.usage} ${product.season} ${product.year} ${(product.badges || []).join(" ")}`,
    );
    const matchesSearch = !term || searchText.includes(term);
    const matchesGender = state.gender === "All" || product.gender === state.gender;
    const matchesCategory = !state.categories.size || state.categories.has(product.masterCategory);
    const matchesUsage = !state.usages.size || state.usages.has(product.usage);
    const matchesColor = !state.colors.size || state.colors.has(product.color);
    const matchesPrice = product.price >= state.minPrice && product.price <= state.maxPrice;

    const matchesWishlist = !state.viewingWishlist || state.wishlist.has(product.id);
    return matchesSearch && matchesGender && matchesCategory && matchesUsage && matchesColor && matchesPrice && matchesWishlist;
  });

  return filtered.sort((left, right) => sortProducts(left, right));
}

function getRecommendations(filteredProducts) {
  const source = filteredProducts.length ? filteredProducts : catalog;
  return [...source]
    .sort((left, right) => recommendationScore(right) - recommendationScore(left))
    .filter((product) => !state.cart.some((item) => item.id === product.id))
    .slice(0, 8);
}

function getProductRecommendations(product, limit) {
  return catalog
    .filter((item) => item.id !== product.id)
    .sort((left, right) => contextualRecommendationScore(right, product) - contextualRecommendationScore(left, product))
    .slice(0, limit);
}

function recommendationScore(product) {
  let score = (product.rating || 0) * 10;

  if (state.search) {
    const term = normalizeSearchTerm(state.search);
    if (normalizeSearchTerm(product.name).includes(term)) {
      score += 25;
    }
    if (normalizeSearchTerm(`${product.brand} ${product.articleType}`).includes(term)) {
      score += 15;
    }
  }

  if (state.gender !== "All" && product.gender === state.gender) {
    score += 16;
  }
  if (state.categories.has(product.masterCategory)) {
    score += 20;
  }
  if (state.usages.has(product.usage)) {
    score += 14;
  }
  if (state.colors.has(product.color)) {
    score += 12;
  }

  const preferredCategory = inferPreferredValue("masterCategory");
  const preferredUsage = inferPreferredValue("usage");
  const preferredColor = inferPreferredValue("color");

  if (preferredCategory && product.masterCategory === preferredCategory) {
    score += 22;
  }
  if (preferredUsage && product.usage === preferredUsage) {
    score += 12;
  }
  if (preferredColor && product.color === preferredColor) {
    score += 9;
  }
  if (state.viewed.includes(product.id)) {
    score += 10;
  }

  if (typeof window.getMoodScoreBoost === "function") {
    score += window.getMoodScoreBoost(product);
  }

  return score;
}

function contextualRecommendationScore(candidate, baseProduct) {
  let score = recommendationScore(candidate);

  if (candidate.masterCategory === baseProduct.masterCategory) {
    score += 40;
  }
  if (candidate.subCategory === baseProduct.subCategory) {
    score += 24;
  }
  if (candidate.articleType === baseProduct.articleType) {
    score += 20;
  }
  if (candidate.usage === baseProduct.usage) {
    score += 18;
  }
  if (candidate.color === baseProduct.color) {
    score += 14;
  }
  if (candidate.gender === baseProduct.gender) {
    score += 12;
  }
  if (candidate.brand === baseProduct.brand) {
    score += 10;
  }

  score -= Math.abs(candidate.price - baseProduct.price) / 200;
  return score;
}

function sortProducts(left, right) {
  if (state.sort === "price-asc") {
    return left.price - right.price;
  }
  if (state.sort === "price-desc") {
    return right.price - left.price;
  }
  if (state.sort === "rating") {
    return right.rating - left.rating || right.reviews - left.reviews;
  }
  if (state.sort === "newest") {
    return right.year - left.year || right.rating - left.rating;
  }

  return recommendationScore(right) - recommendationScore(left);
}

function getTryOnAvailability(product) {
  if (!product || !product.tryOnImageUrl) return null;
  if (!isTryOnEligibleProduct(product)) return null;
  if (typeof product.tryOnImageUrl === "string") {
    return { women: product.tryOnImageUrl, men: "" };
  }
  const women = product.tryOnImageUrl.women || "";
  const men = product.tryOnImageUrl.men || "";
  return women || men ? { women, men } : null;
}

function hasBothTryOnGenders(product) {
  const tryOn = getTryOnAvailability(product);
  return Boolean(tryOn?.women && tryOn?.men);
}

function resolveTryOnGender(product, preferred = "") {
  const tryOn = getTryOnAvailability(product);
  if (!tryOn) return "women";
  const requested = String(preferred || state.gender || "").toLowerCase();
  if (requested === "men" && tryOn.men) return "men";
  if (requested === "women" && tryOn.women) return "women";
  if (state.gender === "Men" && tryOn.men) return "men";
  if (tryOn.women) return "women";
  return "men";
}

function getTryOnImage(product, gender) {
  const tryOn = getTryOnAvailability(product);
  if (!tryOn) return "";
  const resolved = resolveTryOnGender(product, gender);
  return tryOn[resolved] || tryOn.women || tryOn.men || "";
}

function renderTryOnGenderToggle(productId, activeGender, action, scope) {
  return `
    <div class="tryon-gender-toggle tryon-gender-toggle--${scope}" role="group" aria-label="Model gender">
      <button class="tryon-gender-pill ${activeGender === "women" ? "active" : ""}" type="button" data-action="${action}" data-id="${productId}" data-value="women" aria-label="Show women's model" aria-pressed="${activeGender === "women" ? "true" : "false"}">&#9792; Women</button>
      <button class="tryon-gender-pill ${activeGender === "men" ? "active" : ""}" type="button" data-action="${action}" data-id="${productId}" data-value="men" aria-label="Show men's model" aria-pressed="${activeGender === "men" ? "true" : "false"}">&#9794; Men</button>
    </div>
  `;
}

function toggleCardTryOn(card, productId) {
  const product = catalog.find((item) => item.id === productId);
  const area = card?.querySelector(".product-image-area");
  const image = card?.querySelector(".product-image");
  const button = card?.querySelector(".tryon-badge");
  if (!product || !area || !image || !button) return;

  const isModel = area.dataset.tryonMode === "model";
  const nextMode = isModel ? "product" : "model";
  const gender = resolveTryOnGender(product, area.dataset.tryonGender);
  const nextSrc = isModel ? image.dataset.originalSrc : getTryOnImage(product, gender);
  if (!nextSrc) return;

  area.classList.add("tryon-loading");
  flipTryOnImage(area, image, nextSrc, () => {
    area.dataset.tryonMode = nextMode;
    area.dataset.tryonGender = gender;
    area.classList.toggle("tryon-mode", nextMode === "model");
    button.innerHTML = nextMode === "model" ? "&#8592; Back" : "&#10024; Try It";
    button.setAttribute("aria-label", nextMode === "model" ? "Return to product image" : "See this item on a model");
    syncTryOnGenderPills(area, gender);
  });
}

function switchCardTryOnGender(card, productId, gender) {
  const product = catalog.find((item) => item.id === productId);
  const area = card?.querySelector(".product-image-area");
  const image = card?.querySelector(".product-image");
  if (!product || !area || !image || area.dataset.tryonMode !== "model") return;
  const resolved = resolveTryOnGender(product, gender);
  const nextSrc = getTryOnImage(product, resolved);
  if (!nextSrc) return;
  area.dataset.tryonGender = resolved;
  crossfadeTryOnImage(area, image, nextSrc);
  syncTryOnGenderPills(area, resolved);
}

function toggleModalTryOn(productId) {
  const product = catalog.find((item) => item.id === productId);
  const stage = nodes.modalBody.querySelector(".modal-image-stage");
  const image = stage?.querySelector(".modal-image");
  const button = nodes.modalBody.querySelector(".modal-tryon-button");
  if (!product || !stage || !image || !button) return;

  const isModel = stage.dataset.tryonMode === "model";
  const nextMode = isModel ? "product" : "model";
  const gender = resolveTryOnGender(product, stage.dataset.tryonGender);
  const nextSrc = isModel ? image.dataset.originalSrc : getTryOnImage(product, gender);
  if (!nextSrc) return;

  stage.classList.add("tryon-loading");
  crossfadeTryOnImage(stage, image, nextSrc, () => {
    stage.dataset.tryonMode = nextMode;
    stage.dataset.tryonGender = gender;
    stage.classList.toggle("tryon-mode", nextMode === "model");
    button.innerHTML = nextMode === "model" ? "&#8592; Back to Product Image" : "&#10024; See This On a Model";
    button.setAttribute("aria-label", nextMode === "model" ? "Return to product image" : "See this item on a model");
    nodes.modalBody.querySelector(".tryon-gender-toggle")?.classList.toggle("is-visible", nextMode === "model");
    syncTryOnGenderPills(nodes.modalBody, gender);
  });
}

function switchModalTryOnGender(productId, gender) {
  const product = catalog.find((item) => item.id === productId);
  const stage = nodes.modalBody.querySelector(".modal-image-stage");
  const image = stage?.querySelector(".modal-image");
  if (!product || !stage || !image || stage.dataset.tryonMode !== "model") return;
  const resolved = resolveTryOnGender(product, gender);
  const nextSrc = getTryOnImage(product, resolved);
  if (!nextSrc) return;
  stage.dataset.tryonGender = resolved;
  crossfadeTryOnImage(stage, image, nextSrc);
  syncTryOnGenderPills(nodes.modalBody, resolved);
}

function flipTryOnImage(stage, image, src, afterSwap) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || window.matchMedia("(max-width: 640px)").matches) {
    crossfadeTryOnImage(stage, image, src, afterSwap);
    return;
  }
  stage.classList.add("tryon-flipping-out");
  window.setTimeout(() => {
    setTryOnImage(stage, image, src, afterSwap);
    stage.classList.remove("tryon-flipping-out");
    stage.classList.add("tryon-flipping-in");
    window.setTimeout(() => stage.classList.remove("tryon-flipping-in"), 130);
  }, 120);
}

function crossfadeTryOnImage(stage, image, src, afterSwap) {
  image.classList.add("tryon-image-fading");
  window.setTimeout(() => {
    setTryOnImage(stage, image, src, () => {
      image.classList.remove("tryon-image-fading");
      afterSwap?.();
    });
  }, 80);
}

function setTryOnImage(stage, image, src, afterLoad) {
  image.classList.remove("tryon-image-ready");
  image.classList.add("tryon-awaiting-image");
  const loader = new Image();
  loader.onload = () => {
    image.src = src;
    image.classList.remove("tryon-awaiting-image");
    stage.classList.remove("tryon-loading");
    requestAnimationFrame(() => image.classList.add("tryon-image-ready"));
    afterLoad?.();
  };
  loader.onerror = () => {
    image.classList.remove("tryon-awaiting-image");
    stage.classList.remove("tryon-loading");
    afterLoad?.();
  };
  loader.src = src;
}

function syncTryOnGenderPills(root, activeGender) {
  root.querySelectorAll(".tryon-gender-pill").forEach((pill) => {
    const active = pill.dataset.value === activeGender;
    pill.classList.toggle("active", active);
    pill.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

function preloadVisibleTryOnImages() {
  const targets = document.querySelectorAll(".product-image-area[data-product-id]");
  if (!("IntersectionObserver" in window)) {
    targets.forEach((target) => preloadTryOnForProduct(Number(target.dataset.productId)));
    return;
  }
  if (!tryOnObserver) {
    tryOnObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        preloadTryOnForProduct(Number(entry.target.dataset.productId));
        tryOnObserver.unobserve(entry.target);
      });
    }, { rootMargin: "160px" });
  }
  targets.forEach((target) => tryOnObserver.observe(target));
}

function preloadTryOnForProduct(productId) {
  const product = catalog.find((item) => item.id === productId);
  const tryOn = getTryOnAvailability(product);
  if (!tryOn) return;
  [tryOn.women, tryOn.men].filter(Boolean).forEach((src) => {
    if (preloadedTryOnImages.has(src)) return;
    preloadedTryOnImages.add(src);
    const image = new Image();
    image.src = src;
  });
}

function productCardMarkup(product, emphasize, index) {
  const isInCart = state.cart.some((item) => item.id === product.id);
  const isWishlisted = (state.wishlist || new Set()).has(product.id);
  const mrp = Math.round(product.price * 1.2);
  const discount = Math.round(((mrp - product.price) / mrp) * 100);
  const stars = renderStars(product.rating);
  const relevantBadges = (product.badges || []).filter((b) => b !== "Fall" && b !== "Summer" && b !== "Winter" && b !== "Spring").slice(0, 1);
  const tryOn = getTryOnAvailability(product);
  const tryOnGender = resolveTryOnGender(product);
  return `
    <article class="product-card ${emphasize ? "featured-card" : ""}" style="animation-delay:${index * 45}ms">
      <div class="product-image-area" data-product-id="${product.id}" data-tryon-mode="product" data-tryon-gender="${tryOnGender}">
        <button class="product-spotlight" type="button" data-action="open-product" data-id="${product.id}" aria-label="View details for ${product.name}">
          <div class="product-image-wrap">
            <img class="product-image" src="${getImagePath(product)}" alt="${product.name}" loading="lazy" data-original-src="${getImagePath(product)}" />
          </div>
        </button>
        <button class="wishlist-btn ${isWishlisted ? "wishlisted" : ""}" type="button" data-action="toggle-wishlist" data-id="${product.id}" aria-label="${isWishlisted ? "Remove from wishlist" : "Add to wishlist"}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="${isWishlisted ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
        ${tryOn ? `
          <button class="tryon-badge" type="button" data-action="toggle-tryon" data-id="${product.id}" aria-label="See this item on a model">
            &#10024; Try It
          </button>
          <span class="tryon-model-label" aria-live="polite">Model view</span>
          ${hasBothTryOnGenders(product) ? renderTryOnGenderToggle(product.id, tryOnGender, "tryon-gender", "card") : ""}
        ` : ""}
        ${relevantBadges.length ? `<div class="card-badge-overlay">${relevantBadges.map((b) => `<span class="badge">${b}</span>`).join("")}</div>` : ""}
      </div>
      <div class="product-body">
        <h3 class="product-title">${cleanProductName(product.name)}</h3>
        <p class="product-copy">${product.brand} &middot; ${product.articleType}</p>
        <div class="stat-row">
          <div class="price-block">
            <strong class="price">${formatPrice(product.price)}</strong>
            <span class="mrp-price">${formatPrice(mrp)}</span>
            <span class="discount-badge">${discount}% off</span>
          </div>
          <span class="rating">${stars} <span class="rating-num">${product.rating}</span></span>
        </div>
        <div class="card-actions">
          <button
            class="primary-button add-to-cart-btn ${isInCart ? "in-cart" : ""}"
            type="button"
            data-action="add-to-cart"
            data-id="${product.id}"
          >${isInCart ? "&#10003; Added" : "Add to Cart"}</button>
          <button class="ghost-button secondary" type="button" data-action="open-product" data-id="${product.id}">Details</button>
        </div>
      </div>
    </article>
  `;
}

function filterButtonMarkup(action, value, count, isActive) {
  const LOW_COUNT_THRESHOLD = 5;
  const isLow = count < LOW_COUNT_THRESHOLD;
  return `
    <button
      class="filter-option ${isActive ? "active" : ""} ${isLow && !isActive ? "low-count" : ""}"
      type="button"
      data-action="${action}"
      data-value="${value}"
    >
      <span>${action === "toggle-category" ? displayCategory(value) : value}</span>
      <span class="option-count">${count}</span>
    </button>
  `;
}

function inferPreferredValue(key) {
  const relevantIds = [
    ...state.viewed,
    ...state.cart.flatMap((item) => Array(item.qty).fill(item.id)),
  ];

  const counts = new Map();

  relevantIds.forEach((id) => {
    const product = catalog.find((item) => item.id === id);
    if (!product || !product[key]) {
      return;
    }

    counts.set(product[key], (counts.get(product[key]) || 0) + 1);
  });

  let winner = "";
  let highest = 0;
  counts.forEach((count, value) => {
    if (count > highest) {
      winner = value;
      highest = count;
    }
  });

  return winner;
}

function pushViewedProduct(productId) {
  state.viewed = [productId, ...state.viewed.filter((id) => id !== productId)].slice(0, 12);
  persistState("blyss-viewed", state.viewed);
}

function clearFilterToken(token) {
  const [type, value] = token.split(":");

  if (type === "search") {
    state.search = "";
    nodes.searchInput.value = "";
  }
  if (type === "gender") {
    state.gender = "All";
  }
  if (type === "category") {
    state.categories.delete(value);
  }
  if (type === "usage") {
    state.usages.delete(value);
  }
  if (type === "color") {
    state.colors.delete(value);
  }
  if (type === "price") {
    state.minPrice = config.minPrice;
    state.maxPrice = config.maxPrice;
    nodes.priceMin.value = String(config.minPrice);
    nodes.priceRange.value = String(config.maxPrice);
    updatePriceFill();
  }
  if (type === "wishlist") {
    state.viewingWishlist = false;
  }
}

function toggleSetValue(setRef, value) {
  if (setRef.has(value)) {
    setRef.delete(value);
  } else {
    setRef.add(value);
  }
}

function resetFilters() {
  state.search = "";
  state.gender = "All";
  state.categories.clear();
  state.usages.clear();
  state.colors.clear();
  state.viewingWishlist = false;
  state.minPrice = config.minPrice;
  state.maxPrice = config.maxPrice;
  state.sort = "recommended";
  state.page = 1;
  nodes.searchInput.value = "";
  nodes.priceMin.value = String(config.minPrice);
  nodes.priceRange.value = String(config.maxPrice);
  nodes.sortSelect.value = "recommended";
  updatePriceFill();
  flashLoading();
  renderApp();
}

function applySearch(value, options = {}) {
  state.search = normalizeSearchTerm(value);
  state.page = 1;
  nodes.searchInput.value = String(value || "").replace(/\s+/g, " ").trimStart();
  flashLoading();
  renderApp();

  if (options.revealResults) {
    document.getElementById("catalog-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function normalizeSearchTerm(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function formatPrice(value) {
  return `Rs ${new Intl.NumberFormat("en-IN").format(Math.round(value || 0))}`;
}

function getImagePath(product) {
  return `enhanced-images/${product.id}.jpg`;
}

function displayCategory(category) {
  return categoryDisplayMap[category] || category;
}

function collectionDescription(category) {
  if (category === "Apparel") {
    return "T-shirts, shirts, tops, dresses, and more from the connected clothes catalog.";
  }
  if (category === "Footwear") {
    return "Shoes, sandals, flats, and flip flops from the connected footwear catalog.";
  }
  if (category === "Accessories") {
    return "Watches, bags, belts, and other add-ons from the connected accessories catalog.";
  }
  return "Connected catalog products ready to browse.";
}

function flashLoading() {
  nodes.loadingIndicator.hidden = false;
  nodes.loadingIndicator.innerHTML = `
    <span class="loading-spinner" aria-hidden="true"></span>
    Updating results…
  `;
  clearTimeout(state.loadingTimer);
  state.loadingTimer = window.setTimeout(() => {
    nodes.loadingIndicator.hidden = true;
  }, 400);
}

function showToast(message, type) {
  const icon = type === "warn" ? "\u26A0\uFE0F" : "\u2713";
  nodes.toast.innerHTML = `<span class="toast-icon" aria-hidden="true">${icon}</span><span>${message}</span>`;
  nodes.toast.hidden = false;
  nodes.toast.classList.add("show");
  nodes.toast.dataset.type = type || "success";

  clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    nodes.toast.classList.remove("show");
    nodes.toast.hidden = true;
  }, 3000);
}

function updateBackToTopVisibility() {
  nodes.backToTop.classList.toggle("visible", window.scrollY > 360);
}

function createPlaceholderDataUri(label) {
  const safeLabel = String(label).slice(0, 28);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff4eb" />
          <stop offset="100%" stop-color="#e5fbfa" />
        </linearGradient>
      </defs>
      <rect width="240" height="280" rx="28" fill="url(#g)" />
      <circle cx="120" cy="100" r="42" fill="#ffb08a" />
      <rect x="54" y="164" width="132" height="16" rx="8" fill="#1b2430" opacity="0.18" />
      <rect x="74" y="194" width="92" height="12" rx="6" fill="#1b2430" opacity="0.12" />
      <text x="120" y="238" fill="#5b6575" font-size="14" font-family="Segoe UI, Arial, sans-serif" text-anchor="middle">${safeLabel}</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function loadState(key, fallback) {
  try {
    return JSON.parse(window.localStorage.getItem(key)) ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function persistState(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function initializeTryOnLibrary(items) {
  const launchProducts = items
    .filter(isTryOnEligibleProduct)
    .sort((left, right) => (right.rating - left.rating) || (right.reviews - left.reviews))
    .slice(0, 50);

  launchProducts.forEach((product) => {
    if (product.tryOnImageUrl) return;
    product.tryOnImageUrl = {
      women: createTryOnDataUri(product, "women"),
      men: createTryOnDataUri(product, "men"),
    };
  });
}

function isTryOnEligibleProduct(product) {
  if (product.masterCategory !== "Apparel") return false;
  const allowedTypes = new Set(["tshirts", "shirts", "trousers", "shorts", "dresses", "tops", "skirts", "jeans"]);
  const normalizedType = String(product.articleType || "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  return allowedTypes.has(normalizedType);
}

function createTryOnDataUri(product, gender) {
  const garment = colorMap[product.color] || colorMap.Neutral;
  const accent = gender === "men" ? "#2f5f8f" : "#a74778";
  const skin = gender === "men" ? "#b9825a" : "#c98f68";
  const title = escapeSvgText(product.name || product.articleType || "Blyss style").slice(0, 34);
  const type = escapeSvgText(product.articleType || "Style");
  const isLower = /trouser|short|jean|skirt/i.test(product.articleType || "");
  const isDress = /dress/i.test(product.articleType || "");

  const garmentShape = isDress
    ? `<path d="M130 154 L178 154 L198 300 L110 300 Z" fill="${garment}" opacity="0.96"/><path d="M138 142 C142 126 166 126 170 142 L178 154 H130 Z" fill="${garment}"/>`
    : isLower
      ? `<path d="M126 176 H154 L148 315 H116 Z" fill="${garment}"/><path d="M162 176 H190 L202 315 H170 Z" fill="${garment}"/>`
      : `<path d="M118 142 C136 126 170 126 188 142 L204 228 L176 236 L170 178 L136 178 L130 236 L102 228 Z" fill="${garment}"/>`;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 420">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fffaf4"/>
          <stop offset="1" stop-color="#eef8f6"/>
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#3b291c" flood-opacity="0.18"/>
        </filter>
      </defs>
      <rect width="320" height="420" rx="28" fill="url(#bg)"/>
      <circle cx="245" cy="84" r="72" fill="${accent}" opacity="0.08"/>
      <ellipse cx="160" cy="372" rx="86" ry="16" fill="#1b2430" opacity="0.1"/>
      <g filter="url(#shadow)">
        <path d="M138 113 C126 124 120 147 116 184 L104 284" stroke="${skin}" stroke-width="18" stroke-linecap="round" fill="none"/>
        <path d="M182 113 C194 124 200 147 204 184 L216 284" stroke="${skin}" stroke-width="18" stroke-linecap="round" fill="none"/>
        <path d="M140 224 L126 342" stroke="#2b3138" stroke-width="18" stroke-linecap="round"/>
        <path d="M180 224 L194 342" stroke="#2b3138" stroke-width="18" stroke-linecap="round"/>
        <path d="M130 116 C130 96 146 82 160 82 C174 82 190 96 190 116 L184 224 H136 Z" fill="#f1d0b8"/>
        <circle cx="160" cy="62" r="32" fill="${skin}"/>
        <path d="M126 62 C132 28 188 28 194 64 C182 48 144 48 126 62 Z" fill="#2a211d"/>
        ${garmentShape}
        <path d="M128 154 C146 164 174 164 192 154" stroke="#fff" stroke-width="4" opacity="0.45" fill="none"/>
      </g>
      <rect x="34" y="342" width="252" height="44" rx="14" fill="#fff" opacity="0.82"/>
      <text x="160" y="362" text-anchor="middle" font-family="Trebuchet MS, Segoe UI, sans-serif" font-size="13" font-weight="700" fill="#1b2430">${type} model view</text>
      <text x="160" y="380" text-anchor="middle" font-family="Trebuchet MS, Segoe UI, sans-serif" font-size="11" fill="#6a6f7c">${title}</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function escapeSvgText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function deriveCatalogConfig(items) {
  const catalogColors = new Set(uniqueValues(items, "color"));
  const knownColors = Object.keys(colorMap).filter((color) => color !== "Neutral" && catalogColors.has(color));
  const extraColors = [...catalogColors].filter((color) => !colorMap[color]).sort((a, b) => a.localeCompare(b));

  return {
    minPrice: Math.min(0, ...items.map((item) => item.price)),
    maxPrice: Math.max(...items.map((item) => item.price)),
    genders: uniqueValues(items, "gender").filter((value) => ["Men", "Women", "Unisex"].includes(value)),
    categories: uniqueValues(items, "masterCategory").filter((value) => configVisibleCategory(value)),
    usages: uniqueValues(items, "usage").slice(0, 8),
    colors: [...knownColors, ...extraColors],
    categoryCounts: countBy(items.filter((item) => configVisibleCategory(item.masterCategory)), "masterCategory"),
    usageCounts: countBy(items, "usage"),
  };
}

function configVisibleCategory(category) {
  return ["Apparel", "Footwear", "Accessories"].includes(category);
}

function uniqueValues(items, key) {
  return [...new Set(items.map((item) => item[key]).filter(Boolean))];
}

function countBy(items, key) {
  return items.reduce((counts, item) => {
    counts[item[key]] = (counts[item[key]] || 0) + 1;
    return counts;
  }, {});
}

function renderSearchSuggestions(raw) {
  const term = normalizeSearchTerm(raw);
  const suggestionsEl = nodes.searchSuggestions;

  if (!term || term.length < 2) {
    suggestionsEl.hidden = true;
    return;
  }

  const seen = new Set();
  const results = [];

  for (const product of catalog) {
    if (results.length >= 8) break;
    const fields = [
      { value: product.name, type: "Product" },
      { value: product.brand, type: "Brand" },
      { value: product.articleType, type: "Type" },
      { value: product.color, type: "Color" },
      { value: product.usage, type: "Usage" },
    ];
    for (const field of fields) {
      const normalized = normalizeSearchTerm(field.value);
      if (normalized.includes(term) && !seen.has(normalized)) {
        seen.add(normalized);
        results.push(field);
        break;
      }
    }
  }

  if (!results.length) {
    suggestionsEl.hidden = true;
    return;
  }

  suggestionsEl.innerHTML = results
    .map((r) => `<li class="suggestion-item" role="option" data-value="${r.value}">${r.value}<span class="suggestion-type">${r.type}</span></li>`)
    .join("");
  suggestionsEl.hidden = false;
}

function initActiveNavTracking() {
  const sections = ["collections-section", "recommendations-section", "catalog-section"];
  const links = document.querySelectorAll(".nav-link");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          links.forEach((link) => {
            link.classList.toggle("active", link.dataset.section === entry.target.id);
          });
        }
      });
    },
    { threshold: 0.3 }
  );

  sections.forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

function buildHeroHeadline(category, usage) {
  const activeUsages = [...state.usages];
  const activeCategories = [...state.categories];
  const activeGender = state.gender !== "All" ? state.gender : null;

  const usageLabel = activeUsages.length === 1
    ? activeUsages[0]
    : usage || "everyday";

  const categoryLabel = activeCategories.length === 1
    ? displayCategory(activeCategories[0])
    : displayCategory(category);

  const genderPrefix = activeGender && activeGender !== "Unisex" ? `${activeGender}'s ` : (activeGender === "Unisex" ? "Unisex " : "");

  const usageHeadlines = {
    Casual: `${genderPrefix}${categoryLabel} for effortless casual style.`,
    Sports: `${genderPrefix}${categoryLabel} built for performance & sport.`,
    Formal: `${genderPrefix}${categoryLabel} curated for sharp formal looks.`,
    Ethnic: `${genderPrefix}${categoryLabel} celebrating traditional style.`,
    Party: `${genderPrefix}${categoryLabel} ready for your next night out.`,
    Travel: `${genderPrefix}${categoryLabel} picked for travel & adventure.`,
  };

  return usageHeadlines[usageLabel]
    || `${genderPrefix}${categoryLabel} picks tuned for ${String(usageLabel).toLowerCase()} shopping.`;
}

function animateStatNumbers() {
  document.querySelectorAll(".stat-num").forEach((el) => {
    const target = parseInt(el.textContent, 10);
    if (isNaN(target)) return;
    const duration = 400;
    const start = performance.now();
    const from = parseInt(el.dataset.prev || "0", 10);
    el.dataset.prev = String(target);

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(from + (target - from) * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

function updatePriceFill() {
  if (!nodes.priceFill || !nodes.priceMin || !nodes.priceRange) return;
  const min = config.minPrice;
  const max = config.maxPrice;
  const low = Number(nodes.priceMin.value);
  const high = Number(nodes.priceRange.value);
  const leftPct = ((low - min) / (max - min)) * 100;
  const rightPct = ((high - min) / (max - min)) * 100;
  nodes.priceFill.style.left = `${leftPct}%`;
  nodes.priceFill.style.width = `${rightPct - leftPct}%`;
}

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return (
    "\u2605".repeat(full) +
    (half ? "\u00bd" : "") +
    "\u2606".repeat(empty)
  );
}

function getProductColorWords() {
  const fromConfig = typeof config !== "undefined" && Array.isArray(config.colors)
    ? config.colors
    : [];
  const defaults = [
    "Black", "White", "Blue", "Red", "Green", "Yellow", "Pink", "Purple", "Brown",
    "Beige", "Grey", "Gray", "Orange", "Navy", "Teal", "Maroon", "Olive", "Cream",
    "Gold", "Silver", "Neutral", "Multi", "Bronze", "Copper", "Charcoal", "Ivory",
  ];
  return new Set([...defaults, ...fromConfig].map((c) => String(c).toLowerCase()));
}

function cleanProductName(name) {
  const words = String(name || "")
    .split(/\s+/)
    .filter(Boolean);

  const deduped = words.filter((word, i, arr) => {
    if (i === 0) return true;
    return word.toLowerCase() !== arr[i - 1].toLowerCase();
  });

  const colorWords = getProductColorWords();
  const seenColors = new Set();
  return deduped
    .filter((word) => {
      const lower = word.toLowerCase();
      if (!colorWords.has(lower)) return true;
      if (seenColors.has(lower)) return false;
      seenColors.add(lower);
      return true;
    })
    .join(" ");
}

function getHeroThumbTitle(product) {
  const type = product.articleType || displayCategory(product.masterCategory) || "Product";
  const color = product.color || "";
  if (color) return `${type} · ${color}`;
  return type;
}

function getHeroThumbSubtitle(product) {
  const gender = product.gender && product.gender !== "Unisex" ? product.gender : "";
  const brand = product.brand || "";
  return [gender, brand].filter(Boolean).join(" · ") || brand;
}
// This code adds a fashion AI chatbot to your existing site

// ==================== SIMPLE CHATBOT ADDITION ====================
// This adds a working chatbot to your site

const API_URL = 'http://localhost:5000/api';

// Create chatbot UI
function addChatbot() {
    // Check if chatbot already exists
    if (document.getElementById('chatbot-widget')) return;
    
    // Create chatbot HTML
    const chatbotHTML = `
        <div id="chatbot-widget" style="position: fixed; bottom: 24px; right: 24px; z-index: 55;">
            <button id="chat-toggle" style="background: linear-gradient(135deg, #ff7a59, #ef5b3a); color: white; border: none; border-radius: 50px; padding: 14px 24px; cursor: pointer; font-weight: bold; box-shadow: 0 4px 12px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 8px;">
                💬 Style Assistant
            </button>
            <div id="chat-window" style="display: none; position: fixed; bottom: 90px; right: 24px; width: 350px; height: 500px; background: white; border-radius: 16px; box-shadow: 0 10px 40px rgba(0,0,0,0.2); flex-direction: column; overflow: hidden; z-index: 55;">
                <div style="background: linear-gradient(135deg, #ff7a59, #ef5b3a); padding: 16px; color: white; display: flex; justify-content: space-between; align-items: center;">
                    <strong style="font-size: 16px;">✨ Fashion AI Assistant</strong>
                    <button id="chat-close" style="background: none; border: none; color: white; font-size: 24px; cursor: pointer;">&times;</button>
                </div>
                <div id="chat-messages" style="flex: 1; overflow-y: auto; padding: 16px; background: #f5efe6;">
                    <div style="background: white; padding: 12px; border-radius: 12px; margin-bottom: 8px; max-width: 85%;">
                        👋 Hey there! I'm your style assistant.<br><br>
                        Try asking:<br>
                        • "Show me summer dresses"<br>
                        • "What's under $100?"<br>
                        • "Recommend something formal"
                    </div>
                </div>
                <div style="padding: 12px; border-top: 1px solid #eee; display: flex; gap: 8px; background: white;">
                    <input type="text" id="chat-input" placeholder="Ask me about fashion..." style="flex: 1; padding: 10px; border: 1px solid #ddd; border-radius: 24px; outline: none;">
                    <button id="chat-send" style="background: #ff7a59; color: white; border: none; border-radius: 24px; padding: 8px 16px; cursor: pointer;">Send</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', chatbotHTML);
    
    // Get elements
    const toggle = document.getElementById('chat-toggle');
    const chatWindow = document.getElementById('chat-window');
    const closeBtn = document.getElementById('chat-close');
    const sendBtn = document.getElementById('chat-send');
    const input = document.getElementById('chat-input');
    const messages = document.getElementById('chat-messages');
    
    // Toggle chat window
    if (toggle) {
        toggle.onclick = () => {
            if (chatWindow.style.display === 'flex') {
                chatWindow.style.display = 'none';
            } else {
                chatWindow.style.display = 'flex';
            }
        };
    }
    
    // Close chat
    if (closeBtn) {
        closeBtn.onclick = () => {
            chatWindow.style.display = 'none';
        };
    }
    
    // Send message function
    function sendMessage() {
        const message = input.value.trim();
        if (!message) return;
        
        // Add user message
        messages.innerHTML += `
            <div style="text-align: right; margin-bottom: 8px;">
                <div style="background: #ff7a59; color: white; padding: 10px 14px; border-radius: 18px; display: inline-block; max-width: 80%;">
                    ${escapeHtml(message)}
                </div>
            </div>
        `;
        input.value = '';
        messages.scrollTop = messages.scrollHeight;
        
        // Add loading indicator
        const loadingId = 'loading-' + Date.now();
        messages.innerHTML += `
            <div id="${loadingId}" style="margin-bottom: 8px;">
                <div style="background: white; padding: 10px 14px; border-radius: 18px; display: inline-block; color: #999;">
                    🤖 Typing...
                </div>
            </div>
        `;
        messages.scrollTop = messages.scrollHeight;
        
        // Send to backend
        fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: message })
        })
        .then(response => response.json())
        .then(data => {
            // Remove loading indicator
            const loadingEl = document.getElementById(loadingId);
            if (loadingEl) loadingEl.remove();
            
            // Add bot response
            messages.innerHTML += `
                <div style="margin-bottom: 8px;">
                    <div style="background: white; padding: 10px 14px; border-radius: 18px; display: inline-block; max-width: 80%; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
                        ${escapeHtml(data.response)}
                    </div>
                </div>
            `;
            messages.scrollTop = messages.scrollHeight;
        })
        .catch(error => {
            // Remove loading indicator
            const loadingEl = document.getElementById(loadingId);
            if (loadingEl) loadingEl.remove();
            
            // Show error
            messages.innerHTML += `
                <div style="margin-bottom: 8px;">
                    <div style="background: #ffe0e0; padding: 10px 14px; border-radius: 18px; display: inline-block; color: #d33; max-width: 80%;">
                                                        ❌ Cannot connect to backend. Make sure it's running on port 5000
                                                    </div>
                                                </div>
                                            `;
                                            messages.scrollTop = messages.scrollHeight;
                                        });
                                    }
                                    
                                    // Send on button click
                                    if (sendBtn) {
                                        sendBtn.onclick = sendMessage;
                                    }
                                    
                                    // Send on Enter key
                                    if (input) {
                                        input.onkeypress = (e) => {
                                            if (e.key === 'Enter') {
                                                sendMessage();
                                            }
                                        };
                                    }
                                }
                                
                                // Helper function
                                function escapeHtml(text) {
                                    const div = document.createElement('div');
                                    div.textContent = text;
                                    return div.innerHTML;
                                }
                                
                                // Initialize chatbot when page loads
                                if (document.readyState === 'loading') {
                                    document.addEventListener('DOMContentLoaded', addChatbot);
                                } else {
                                    addChatbot();
                                }