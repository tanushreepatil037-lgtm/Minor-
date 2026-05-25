// Theme Color Switcher — Blyss (session-only)

const THEME_STORAGE_KEY = "blyss-theme";

const BLYSS_THEMES = [
  { id: "coral", name: "Coral", color: "#E8633A", isDefault: true },
  { id: "ocean", name: "Ocean", color: "#1A7FA8" },
  { id: "forest", name: "Forest", color: "#2E7D52" },
  { id: "plum", name: "Plum", color: "#7B3FA0" },
  { id: "rose", name: "Rose", color: "#D4547A" },
  { id: "midnight", name: "Midnight", color: "#1C3557" },
  { id: "amber", name: "Amber", color: "#D4900A" },
  { id: "slate", name: "Slate", color: "#4A6080" },
];

const requestedThemeId = new URLSearchParams(window.location.search).get("theme");
let activeThemeId = BLYSS_THEMES.some((theme) => theme.id === requestedThemeId)
  ? requestedThemeId
  : sessionStorage.getItem(THEME_STORAGE_KEY) || "coral";

function parseHex(hex) {
  const raw = hex.replace("#", "").trim();
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function toHex({ r, g, b }) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
}

function shiftHex(hex, amount) {
  const { r, g, b } = parseHex(hex);
  const factor = amount / 100;
  if (factor < 0) {
    const t = 1 + factor;
    return toHex({ r: r * t, g: g * t, b: b * t });
  }
  return toHex({
    r: r + (255 - r) * factor,
    g: g + (255 - g) * factor,
    b: b + (255 - b) * factor,
  });
}

function hexAlpha(hex, alpha) {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getLuminance(hex) {
  const { r, g, b } = parseHex(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function applyTheme(themeId, { persist = true } = {}) {
  const theme = BLYSS_THEMES.find((t) => t.id === themeId) || BLYSS_THEMES[0];
  activeThemeId = theme.id;
  const root = document.documentElement;
  const isDarkAccent = getLuminance(theme.color) < 0.22;

  root.style.setProperty("--brand", theme.color);
  root.style.setProperty("--color-accent", theme.color);
  root.style.setProperty("--brand-deep", shiftHex(theme.color, -14));
  root.style.setProperty("--brand-light", shiftHex(theme.color, 22));
  root.style.setProperty("--brand-soft", hexAlpha(theme.color, 0.15));
  root.style.setProperty("--brand-08", hexAlpha(theme.color, 0.08));
  root.style.setProperty("--brand-12", hexAlpha(theme.color, 0.12));
  root.style.setProperty("--brand-18", hexAlpha(theme.color, 0.18));
  root.style.setProperty("--brand-22", hexAlpha(theme.color, 0.22));
  root.style.setProperty("--brand-28", hexAlpha(theme.color, 0.28));
  root.style.setProperty("--brand-55", hexAlpha(theme.color, 0.55));
  root.style.setProperty(
    "--brand-hero-label",
    isDarkAccent ? shiftHex(theme.color, 42) : theme.color
  );
  root.style.setProperty(
    "--brand-on-hero",
    isDarkAccent ? shiftHex(theme.color, 48) : shiftHex(theme.color, 18)
  );
  root.dataset.theme = theme.id;
  root.dataset.themeContrast = isDarkAccent ? "dark" : "light";
  root.dataset.heroEyebrow = isDarkAccent ? "light" : "accent";

  if (persist) {
    sessionStorage.setItem(THEME_STORAGE_KEY, theme.id);
  }

  const swatchRoot = document.getElementById("theme-swatches");
  swatchRoot?.querySelectorAll(".theme-swatch").forEach((btn) => {
    const selected = btn.dataset.theme === theme.id;
    btn.classList.toggle("theme-swatch--active", selected);
    btn.setAttribute("aria-selected", selected ? "true" : "false");
  });

  window.dispatchEvent(new CustomEvent("blyss-theme-change", { detail: { theme } }));
}

function renderThemeSwatches(container) {
  container.innerHTML = BLYSS_THEMES.map((theme) => `
    <button
      type="button"
      class="theme-swatch"
      data-theme="${theme.id}"
      role="option"
      aria-selected="${theme.id === activeThemeId}"
      aria-label="${theme.name}${theme.isDefault ? " (default)" : ""}"
      style="--swatch-color: ${theme.color}"
    >
      <span class="theme-swatch-circle" aria-hidden="true">
        <span class="theme-swatch-ring" aria-hidden="true"></span>
      </span>
      <span class="theme-swatch-label-block">
        <span class="theme-swatch-label">${theme.name}</span>
        ${theme.isDefault ? '<span class="theme-swatch-sublabel">Default</span>' : ""}
      </span>
    </button>
  `).join("");

  container.querySelectorAll(".theme-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(btn.dataset.theme);
    });
  });
}

function setThemePanelOpen(open) {
  const panel = document.getElementById("theme-panel");
  const toggle = document.getElementById("theme-switcher-toggle");
  if (!panel || !toggle) return;

  panel.classList.toggle("theme-panel--open", open);
  panel.setAttribute("aria-hidden", open ? "false" : "true");
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  toggle.classList.toggle("theme-switcher-toggle--hidden", open);
  document.body.classList.toggle("theme-panel-open", open);
}

function initThemeSwitcher() {
  const swatches = document.getElementById("theme-swatches");
  if (swatches) renderThemeSwatches(swatches);
  applyTheme(activeThemeId, { persist: false });

  const toggle = document.getElementById("theme-switcher-toggle");
  const closeBtn = document.getElementById("theme-panel-close");
  const panel = document.getElementById("theme-panel");

  toggle?.addEventListener("click", () => {
    const willOpen = !panel?.classList.contains("theme-panel--open");
    setThemePanelOpen(willOpen);
  });

  closeBtn?.addEventListener("click", () => setThemePanelOpen(false));

  document.addEventListener("click", (event) => {
    if (!panel?.classList.contains("theme-panel--open")) return;
    const clickedInside = panel.contains(event.target) || toggle.contains(event.target);
    if (!clickedInside) {
      setThemePanelOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setThemePanelOpen(false);
  });

  window.addEventListener(
    "scroll",
    () => {
      if (panel?.classList.contains("theme-panel--open")) {
        setThemePanelOpen(false);
      }
    },
    { passive: true }
  );

  requestAnimationFrame(() => {
    document.documentElement.classList.add("theme-transitions-ready");
  });
}

window.getBlyssThemeColor = function getBlyssThemeColor() {
  return getComputedStyle(document.documentElement).getPropertyValue("--brand").trim() || "#E8633A";
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initThemeSwitcher);
} else {
  initThemeSwitcher();
}
