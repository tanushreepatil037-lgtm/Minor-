// Mood-Based Shopping — Blyss
// Depends on state, config, catalog, renderApp, showToast from script.js

const MOODS = [
  {
    id: "chill",
    label: "Chill",
    emoji: "😌",
    color: "#4a90d9",
    darkBg: "linear-gradient(135deg, #1a2a3a, #1e3a5a 58%, #1a2e4a)",
    headline: "Easy style for easy days.",
    description: "Relaxed picks for when you just want to feel good.",
    usages: ["Casual"],
    genders: [],
    colors: ["Blue", "White", "Grey"],
    ariaDesc: "Casual usage, blue, white, and grey colors",
  },
  {
    id: "bold",
    label: "Bold",
    emoji: "🔥",
    color: "#c0392b",
    darkBg: "linear-gradient(135deg, #2a0a0a, #5a1a1a 58%, #3a0e0e)",
    headline: "Make them look twice.",
    description: "Statement pieces that command attention.",
    usages: ["Sports", "Casual"],
    genders: [],
    colors: ["Red", "Black"],
    ariaDesc: "Sports and Casual usage, red and black colors",
  },
  {
    id: "romantic",
    label: "Romantic",
    emoji: "🌸",
    color: "#c0607a",
    darkBg: "linear-gradient(135deg, #2a1020, #4a1a30 58%, #3a1228)",
    headline: "Dressed in feelings.",
    description: "Soft, feminine pieces that speak without words.",
    usages: ["Casual", "Smart Casual"],
    genders: ["Women"],
    colors: ["Pink", "White", "Beige"],
    ariaDesc: "Women's Casual and Smart Casual, pink, white, and beige colors",
  },
  {
    id: "adventurous",
    label: "Adventurous",
    emoji: "🏕️",
    color: "#3a7a4a",
    darkBg: "linear-gradient(135deg, #0e2018, #1a3a22 58%, #142a1c)",
    headline: "Gear up. Go further.",
    description: "Rugged, ready-for-anything picks for the explorer in you.",
    usages: ["Sports", "Casual"],
    genders: [],
    colors: ["Green", "Brown", "Beige"],
    ariaDesc: "Sports and Casual usage, green, brown, and beige colors",
  },
  {
    id: "professional",
    label: "Professional",
    emoji: "💼",
    color: "#4a5a6a",
    darkBg: "linear-gradient(135deg, #141e28, #1e2e3e 58%, #182430)",
    headline: "Confidence, tailored.",
    description: "Sharp, polished looks that mean business.",
    usages: ["Formal", "Smart Casual"],
    genders: [],
    colors: ["Black", "White", "Grey", "Blue"],
    ariaDesc: "Formal and Smart Casual usage, black, white, grey, and blue colors",
  },
  {
    id: "party",
    label: "Party",
    emoji: "🎉",
    color: "#7a3aaa",
    darkBg: "linear-gradient(135deg, #1a0a2a, #3a1060 58%, #280a40)",
    headline: "Tonight, you're the main character.",
    description: "Bold, glamorous picks for a night to remember.",
    usages: [],
    genders: ["Women", "Unisex"],
    colors: ["Purple", "Black", "Red"],
    ariaDesc: "Women's and Unisex styles, purple, black, and red colors",
  },
  {
    id: "cozy",
    label: "Cozy",
    emoji: "☕",
    color: "#8a5a30",
    darkBg: "linear-gradient(135deg, #1e1208, #3a2010 58%, #2a1808)",
    headline: "Comfort is the new luxury.",
    description: "Soft, warm pieces made for staying in and feeling good.",
    usages: ["Casual"],
    genders: [],
    colors: ["Brown", "Beige", "Grey"],
    ariaDesc: "Casual usage, brown, beige, and grey colors",
  },
  {
    id: "fresh",
    label: "Fresh",
    emoji: "🌿",
    color: "#2a9a6a",
    darkBg: "linear-gradient(135deg, #0a1e18, #0e3028 58%, #0c2820)",
    headline: "New day, new you.",
    description: "Clean, light picks that feel like a breath of fresh air.",
    usages: ["Casual"],
    genders: [],
    colors: ["White", "Green", "Pink"],
    ariaDesc: "Casual usage, white, green, and pink colors",
  },
];

const SESSION_KEY = "blyss-mood";

const requestedMoodId = new URLSearchParams(window.location.search).get("mood");
let activeMoodId = MOODS.some((mood) => mood.id === requestedMoodId)
  ? requestedMoodId
  : sessionStorage.getItem(SESSION_KEY) || null;
let moodAppliedFilters = { usages: [], genders: [], colors: [] };

function initMoodBar() {
  renderMoodChips();
  syncMoodScrollFade();
  if (activeMoodId) {
    const mood = MOODS.find((m) => m.id === activeMoodId);
    if (mood) applyMoodFilters(mood, { silent: true });
  }

  // Clear mood on sign-out
  const signoutBtn = document.getElementById("account-signout");
  if (signoutBtn) {
    signoutBtn.addEventListener("click", () => {
      if (activeMoodId) clearMood({ silent: true });
    });
  }
}

function syncMoodScrollFade() {
  const scrollWrap = document.querySelector(".mood-chips-scroll");
  const chips = document.getElementById("mood-chips");
  if (!scrollWrap || !chips) return;

  const update = () => {
    const canScroll = chips.scrollWidth > chips.clientWidth + 4;
    const atEnd = chips.scrollLeft + chips.clientWidth >= chips.scrollWidth - 4;
    scrollWrap.classList.toggle("is-scrollable", canScroll && !atEnd);
  };

  chips.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

function renderMoodChips() {
  const container = document.getElementById("mood-chips");
  if (!container) return;
  container.classList.toggle("mood-chips--active", Boolean(activeMoodId));

  container.innerHTML = MOODS.map((mood) => {
    const isActive = mood.id === activeMoodId;
    return `
      <button
        class="mood-chip ${isActive ? "mood-chip--active" : ""} ${activeMoodId && !isActive ? "mood-chip--inactive" : ""}"
        type="button"
        data-mood="${mood.id}"
        style="--mood-color:${mood.color}"
        aria-label="Shop in ${mood.label} mood"
        aria-pressed="${isActive}"
      >
        <span class="mood-chip-emoji" aria-hidden="true">${mood.emoji}</span>
        <span class="mood-chip-label">${mood.label}</span>
      </button>
    `;
  }).join("");

  syncMoodScrollFade();

  container.querySelectorAll(".mood-chip").forEach((btn) => {
    btn.addEventListener("click", () => handleMoodClick(btn.dataset.mood));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleMoodClick(btn.dataset.mood);
      }
    });
  });

  updateChipOpacity();
}

function handleMoodClick(moodId) {
  if (activeMoodId === moodId) {
    clearMood();
  } else {
    const mood = MOODS.find((m) => m.id === moodId);
    if (mood) selectMood(mood);
  }
}

function selectMood(mood) {
  activeMoodId = mood.id;
  sessionStorage.setItem(SESSION_KEY, mood.id);

  // Check for gender conflict
  const hasConflict = mood.genders.length > 0 &&
    state.gender !== "All" &&
    !mood.genders.includes(state.gender);

  const notice = document.getElementById("mood-notice");

  if (hasConflict) {
    notice.textContent = "Some mood filters were adjusted to match your current settings.";
    notice.hidden = false;
    applyMoodFilters(mood, { skipGender: true });
  } else {
    notice.hidden = true;
    applyMoodFilters(mood);
  }

  renderMoodChips();
  announceToScreenReader(`${mood.label} mood applied. Filters updated to ${mood.ariaDesc}.`);
}

function applyMoodFilters(mood, options = {}) {
  // Check minimum product count with full filters
  const testFilters = buildMoodFilterSet(mood, options);
  const testCount = countMoodProducts(testFilters);

  const notice = document.getElementById("mood-notice");

  if (testCount < 6 && testCount > 0) {
    // Relax: remove color filters, keep usage
    const relaxed = buildMoodFilterSet(mood, { ...options, noColors: true });
    applyFiltersToState(relaxed, mood);
    notice.textContent = `Not enough ${mood.label} picks right now — showing closest matches.`;
    notice.hidden = false;
  } else if (testCount === 0) {
    // Apply only usage, no color or gender
    const minimal = buildMoodFilterSet(mood, { ...options, noColors: true, skipGender: true });
    applyFiltersToState(minimal, mood);
    notice.textContent = `Not enough ${mood.label} picks right now — showing closest matches.`;
    notice.hidden = false;
  } else {
    applyFiltersToState(testFilters, mood);
    if (!options.silent) notice.hidden = true;
  }

  updateHero(mood);
  updateCollectionTint(mood.color);
  state.page = 1;
  renderApp();
}

function buildMoodFilterSet(mood, options = {}) {
  return {
    usages: mood.usages,
    genders: options.skipGender ? [] : mood.genders,
    colors: options.noColors ? [] : mood.colors,
  };
}

function countMoodProducts(filters) {
  return catalog.filter((p) => {
    const matchUsage = !filters.usages.length || filters.usages.includes(p.usage);
    const matchGender = !filters.genders.length || filters.genders.includes(p.gender);
    const matchColor = !filters.colors.length || filters.colors.includes(p.color);
    return matchUsage && matchGender && matchColor;
  }).length;
}

function applyFiltersToState(filters, mood) {
  // Merge with existing — add mood filters on top
  moodAppliedFilters = { usages: [...filters.usages], genders: [...filters.genders], colors: [...filters.colors] };

  filters.usages.forEach((u) => state.usages.add(u));
  filters.colors.forEach((c) => state.colors.add(c));

  if (filters.genders.length === 1) {
    // Only override gender if not already set to something compatible
    if (state.gender === "All") state.gender = filters.genders[0];
  }
}

function clearMood(options = {}) {
  const prevMood = MOODS.find((m) => m.id === activeMoodId);
  activeMoodId = null;
  sessionStorage.removeItem(SESSION_KEY);

  // Remove only the filters that were applied by the mood
  moodAppliedFilters.usages.forEach((u) => state.usages.delete(u));
  moodAppliedFilters.colors.forEach((c) => state.colors.delete(c));
  if (moodAppliedFilters.genders.length === 1 && state.gender === moodAppliedFilters.genders[0]) {
    state.gender = "All";
  }
  moodAppliedFilters = { usages: [], genders: [], colors: [] };

  const notice = document.getElementById("mood-notice");
  if (notice) notice.hidden = true;

  resetHero();
  clearCollectionTint();
  renderMoodChips();
  state.page = 1;
  renderApp();

  if (!options.silent) {
    showToast("Mood cleared. Showing all products.");
    announceToScreenReader("Mood cleared. Showing all products.");
  }
}

function updateHero(mood) {
  const heroCard = document.querySelector(".hero-card");
  const heroTitle = document.getElementById("hero-title");
  const heroDesc = document.getElementById("hero-description");
  if (!heroCard || !heroTitle || !heroDesc) return;

  // Fade out
  heroTitle.style.transition = "opacity 0.2s ease";
  heroDesc.style.transition = "opacity 0.2s ease";
  heroTitle.style.opacity = "0";
  heroDesc.style.opacity = "0";

  setTimeout(() => {
    heroTitle.textContent = mood.headline;
    heroDesc.textContent = mood.description;
    heroTitle.style.opacity = "1";
    heroDesc.style.opacity = "1";
  }, 220);

  // Transition background
  heroCard.style.transition = "background 0.5s ease";
  heroCard.style.background = mood.darkBg;
}

function resetHero() {
  const heroCard = document.querySelector(".hero-card");
  const heroTitle = document.getElementById("hero-title");
  const heroDesc = document.getElementById("hero-description");
  if (!heroCard) return;

  heroCard.style.transition = "background 0.5s ease";
  heroCard.style.background = "";

  if (heroTitle) {
    heroTitle.style.opacity = "0";
    setTimeout(() => {
      heroTitle.textContent = "Find products that match your style faster.";
      heroTitle.style.opacity = "1";
    }, 220);
  }
  if (heroDesc) {
    heroDesc.style.opacity = "0";
    setTimeout(() => {
      heroDesc.textContent = "Browse best matches, compare details quickly, and add the right product to cart with confidence.";
      heroDesc.style.opacity = "1";
    }, 220);
  }
}

function updateCollectionTint(color) {
  let style = document.getElementById("mood-tint-style");
  if (!style) {
    style = document.createElement("style");
    style.id = "mood-tint-style";
    document.head.appendChild(style);
  }
  style.textContent = `
    .collection-card::after {
      content: "";
      position: absolute;
      inset: 0;
      background: ${color};
      opacity: 0.25;
      border-radius: inherit;
      pointer-events: none;
      transition: opacity 0.4s ease;
    }
  `;
}

function clearCollectionTint() {
  const style = document.getElementById("mood-tint-style");
  if (style) style.textContent = "";
}

function updateChipOpacity() {
  const chips = document.querySelectorAll(".mood-chip");
  const container = document.getElementById("mood-chips");
  container?.classList.toggle("mood-chips--active", Boolean(activeMoodId));
  chips.forEach((chip) => {
    const isInactive = Boolean(activeMoodId) && chip.dataset.mood !== activeMoodId;
    chip.classList.toggle("mood-chip--inactive", isInactive);
    chip.style.opacity = "";
  });
}

function announceToScreenReader(message) {
  const live = document.getElementById("mood-live");
  if (!live) return;
  live.textContent = "";
  requestAnimationFrame(() => { live.textContent = message; });
}

// Patch renderRecommendationInsight to include mood context
const _origRenderApp = typeof renderApp === "function" ? renderApp : null;

function getMoodInsightPrefix() {
  if (!activeMoodId) return null;
  const mood = MOODS.find((m) => m.id === activeMoodId);
  if (!mood) return null;
  return `Curated for your ${mood.label} ${mood.emoji} mood. Showing ${mood.ariaDesc}.`;
}

// Expose for script.js to call
window.getMoodInsightPrefix = getMoodInsightPrefix;
window.getActiveMoodId = () => activeMoodId;
window.getActiveMoodDetails = () => MOODS.find((m) => m.id === activeMoodId) || null;

// Boost mood-matching products in recommendation score
window.getMoodScoreBoost = function (product) {
  if (!activeMoodId) return 0;
  const mood = MOODS.find((m) => m.id === activeMoodId);
  if (!mood) return 0;
  let boost = 0;
  if (mood.usages.includes(product.usage)) boost += 30;
  if (mood.colors.includes(product.color)) boost += 20;
  if (mood.genders.length && mood.genders.includes(product.gender)) boost += 15;
  return boost;
};

// Init after DOM ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initMoodBar);
} else {
  initMoodBar();
}
