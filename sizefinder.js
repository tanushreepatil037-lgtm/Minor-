// ── Smart Size Finder ──────────────────────────────────────────────────────

const SF_KEY = 'blyss_size_profile';
const SF_DRAFT_KEY = 'blyss_size_draft';

const TOPS_MATRIX = {
  'under158-under50': { slim: 'XS', regular: 'S',   oversized: 'M'   },
  'under158-50-65':   { slim: 'S',  regular: 'M',   oversized: 'L'   },
  '158-165-under50':  { slim: 'XS', regular: 'S',   oversized: 'M'   },
  '158-165-50-65':    { slim: 'S',  regular: 'M',   oversized: 'L'   },
  '166-175-50-65':    { slim: 'S',  regular: 'M',   oversized: 'L'   },
  '166-175-65-80':    { slim: 'M',  regular: 'L',   oversized: 'XL'  },
  '166-175-80-95':    { slim: 'L',  regular: 'XL',  oversized: 'XXL' },
  '176-185-65-80':    { slim: 'M',  regular: 'L',   oversized: 'XL'  },
  '176-185-80-95':    { slim: 'L',  regular: 'XL',  oversized: 'XXL' },
  'over185-any':      { slim: 'L',  regular: 'XL',  oversized: 'XXL' },
  'any-over95':       { slim: 'XL', regular: 'XXL', oversized: '3XL' },
};

const WEIGHT_FALLBACK = {
  'under50': { slim: 'XS', regular: 'S',   oversized: 'M'   },
  '50-65':   { slim: 'S',  regular: 'M',   oversized: 'L'   },
  '65-80':   { slim: 'M',  regular: 'L',   oversized: 'XL'  },
  '80-95':   { slim: 'L',  regular: 'XL',  oversized: 'XXL' },
  'over95':  { slim: 'XL', regular: 'XXL', oversized: '3XL' },
};

const FOOTWEAR_MAP = {
  'under158': 'UK 4–5',
  '158-165':  'UK 5–6',
  '166-175':  'UK 6–7',
  '176-185':  'UK 7–9',
  'over185':  'UK 9–11',
};

const TOPS_TYPES    = new Set(['tshirts','shirts','tops','dresses','kurtas','kurta','saree','sarees','blouses','blouse','sweatshirts','sweatshirt','sweaters','sweater','jackets','jacket','coats','coat']);
const BOTTOMS_TYPES = new Set(['trousers','jeans','shorts','skirts','skirt','leggings','legging','trackpants','trackpant']);
const FOOTWEAR_CATS = new Set(['footwear']);
const ACCESSORY_CATS = new Set(['accessories']);

function sfNormalizeType(t) {
  return String(t || '').toLowerCase().replace(/[^a-z]/g, '');
}

function calculateSizes(height, weight, fit) {
  // Priority: over95 weight → over185 height → exact match → weight fallback
  let row;
  if (weight === 'over95') {
    row = TOPS_MATRIX['any-over95'];
  } else if (height === 'over185') {
    row = TOPS_MATRIX['over185-any'];
  } else {
    row = TOPS_MATRIX[`${height}-${weight}`] || WEIGHT_FALLBACK[weight] || WEIGHT_FALLBACK['65-80'];
  }

  const tops = row[fit] || row.regular;
  const SHIFT = { XS: 'S', S: 'M', M: 'L', L: 'XL', XL: 'XXL', XXL: '3XL', '3XL': '3XL' };
  const bottoms = fit === 'oversized' ? (SHIFT[tops] || tops) : tops;
  const footwear = FOOTWEAR_MAP[height] || FOOTWEAR_MAP['166-175'];

  return { tops, bottoms, footwear };
}

function getSizeForProduct(product, profile) {
  if (!profile) return null;
  const cat  = sfNormalizeType(product.masterCategory || '');
  const type = sfNormalizeType(product.articleType || '');
  if (ACCESSORY_CATS.has(cat)) return null;
  if (FOOTWEAR_CATS.has(cat)) {
    const note = profile.fitPreference === 'oversized' ? ' (consider sizing up)' : '';
    return profile.calculatedSizes.footwear + note;
  }
  if (BOTTOMS_TYPES.has(type)) return profile.calculatedSizes.bottoms;
  if (TOPS_TYPES.has(type) || cat === 'apparel') return profile.calculatedSizes.tops;
  return null;
}

// ── Session storage ────────────────────────────────────────────────────────

function loadSizeProfile() {
  try { return JSON.parse(sessionStorage.getItem(SF_KEY)); } catch { return null; }
}
function saveSizeProfile(p) { sessionStorage.setItem(SF_KEY, JSON.stringify(p)); }
function loadDraft()        { try { return JSON.parse(sessionStorage.getItem(SF_DRAFT_KEY)); } catch { return null; } }
function saveDraft(d)       { sessionStorage.setItem(SF_DRAFT_KEY, JSON.stringify(d)); }
function clearSizeProfile() { sessionStorage.removeItem(SF_KEY); sessionStorage.removeItem(SF_DRAFT_KEY); }

// ── DOM refs ───────────────────────────────────────────────────────────────

const sfBar        = document.getElementById('size-finder-bar');
const sfConfirmed  = document.getElementById('size-finder-confirmed');
const sfBarBtn     = document.getElementById('size-finder-bar-btn');
const sfEditBtn    = document.getElementById('size-finder-edit-btn');
const sfOverlay    = document.getElementById('size-finder-overlay');
const sfPopup      = document.getElementById('size-finder-popup');
const sfClose      = document.getElementById('sf-close');
const sfProgressEl = document.getElementById('sf-progress');
const sfResumeNote = document.getElementById('sf-resume-note');
const sfLive       = document.getElementById('size-live');

const sfStepEls = [
  document.getElementById('sf-step-1'),
  document.getElementById('sf-step-2'),
  document.getElementById('sf-step-3'),
  document.getElementById('sf-step-result'),
];

const sfNext1      = document.getElementById('sf-next-1');
const sfNext2      = document.getElementById('sf-next-2');
const sfSubmit     = document.getElementById('sf-submit');
const sfBack2      = document.getElementById('sf-back-2');
const sfBack3      = document.getElementById('sf-back-3');
const sfShopBtn    = document.getElementById('sf-start-shopping');
const sfHeightUnit = document.getElementById('sf-height-unit');
const sfWeightUnit = document.getElementById('sf-weight-unit');

let sfCurrentStep = 1;
let sfAnswers = { height: null, weight: null, fit: null };
let sfHeightInFt = true;
let sfWeightInKg = true;

// ── Open / close ───────────────────────────────────────────────────────────

function openSizeFinder(startStep) {
  const profile = loadSizeProfile();
  const draft   = loadDraft();

  if (profile) {
    sfAnswers = { height: profile.height, weight: profile.weight, fit: profile.fitPreference };
    sfResumeNote.hidden = true;
  } else if (draft) {
    sfAnswers = { height: draft.height || null, weight: draft.weight || null, fit: draft.fit || null };
    sfResumeNote.hidden = false;
  } else {
    sfAnswers = { height: null, weight: null, fit: null };
    sfResumeNote.hidden = true;
  }

  restorePills();

  // Hide ALL steps first, then show the target one
  sfStepEls.forEach(el => { el.hidden = true; el.className = 'sf-step'; });

  const step = startStep || (draft ? (draft.lastStep || 1) : 1);
  sfCurrentStep = step;
  sfStepEls[step - 1].hidden = false;
  updateProgress(step);

  sfOverlay.hidden = false;
  sfOverlay.setAttribute('aria-hidden', 'false');
  sfPopup.hidden = false;
  sfPopup.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  sfClose.focus();
}

function closeSizeFinder() {
  sfPopup.hidden = true;
  sfPopup.setAttribute('aria-hidden', 'true');
  sfOverlay.hidden = true;
  sfOverlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

// ── Restore pill selections ────────────────────────────────────────────────

function restorePills() {
  // Height / weight pills
  document.querySelectorAll('.sf-pill').forEach(btn => {
    const isActive = sfAnswers[btn.dataset.q] === btn.dataset.val;
    btn.classList.toggle('sf-pill--active', isActive);
    btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
  });
  // Fit cards (use aria-checked only, no sf-pill--active)
  document.querySelectorAll('.sf-fit-card').forEach(btn => {
    const isActive = sfAnswers.fit === btn.dataset.val;
    btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
  });
  updateNextBtn(1);
  updateNextBtn(2);
  updateNextBtn(3);
}

// ── Step transitions ───────────────────────────────────────────────────────

function showStep(to, from, direction) {
  const fromEl = from != null ? sfStepEls[from - 1] : null;
  const toEl   = sfStepEls[to - 1];

  if (fromEl) {
    const outClass = direction === 'back' ? 'sf-slide-out-right' : 'sf-slide-out-left';
    fromEl.classList.add(outClass);
    fromEl.addEventListener('animationend', () => {
      fromEl.hidden = true;
      fromEl.classList.remove(outClass);
    }, { once: true });
  }

  toEl.hidden = false;
  const inClass = direction === 'back' ? 'sf-slide-in-left' : 'sf-slide-in-right';
  toEl.classList.add(inClass);
  toEl.addEventListener('animationend', () => toEl.classList.remove(inClass), { once: true });

  sfCurrentStep = to;
  updateProgress(to);
  if (to <= 3) sfProgressEl.setAttribute('aria-label', `Step ${to} of 3`);
}

function updateProgress(step) {
  document.querySelectorAll('.sf-dot').forEach(dot => {
    const s = Number(dot.dataset.step);
    dot.classList.toggle('sf-dot--active', s === step);
    dot.classList.toggle('sf-dot--done', s < step);
  });
}

function updateNextBtn(step) {
  const map = { 1: sfNext1, 2: sfNext2, 3: sfSubmit };
  const key = { 1: 'height', 2: 'weight', 3: 'fit' };
  const btn = map[step];
  if (btn) btn.disabled = !sfAnswers[key[step]];
}

// ── Pill / fit-card selection ──────────────────────────────────────────────

document.querySelectorAll('.sf-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    const { q, val } = btn.dataset;
    sfAnswers[q] = val;
    document.querySelectorAll(`.sf-pill[data-q="${q}"]`).forEach(b => {
      b.classList.remove('sf-pill--active');
      b.setAttribute('aria-checked', 'false');
    });
    btn.classList.add('sf-pill--active');
    btn.setAttribute('aria-checked', 'true');
    updateNextBtn({ height: 1, weight: 2 }[q]);
    saveDraft({ ...sfAnswers, lastStep: sfCurrentStep });
  });
});

document.querySelectorAll('.sf-fit-card').forEach(btn => {
  btn.addEventListener('click', () => {
    sfAnswers.fit = btn.dataset.val;
    document.querySelectorAll('.sf-fit-card').forEach(b => b.setAttribute('aria-checked', 'false'));
    btn.setAttribute('aria-checked', 'true');
    updateNextBtn(3);
    saveDraft({ ...sfAnswers, lastStep: sfCurrentStep });
  });
});

// ── Navigation ─────────────────────────────────────────────────────────────

sfNext1.addEventListener('click', () => showStep(2, 1, 'forward'));
sfNext2.addEventListener('click', () => showStep(3, 2, 'forward'));
sfBack2.addEventListener('click', () => showStep(1, 2, 'back'));
sfBack3.addEventListener('click', () => showStep(2, 3, 'back'));

sfSubmit.addEventListener('click', () => {
  sfSubmit.style.transform = 'scale(0.95)';
  setTimeout(() => { sfSubmit.style.transform = ''; }, 150);

  const sizes = calculateSizes(sfAnswers.height, sfAnswers.weight, sfAnswers.fit);
  const profile = {
    height: sfAnswers.height,
    weight: sfAnswers.weight,
    fitPreference: sfAnswers.fit,
    calculatedSizes: sizes,
  };
  saveSizeProfile(profile);
  sessionStorage.removeItem(SF_DRAFT_KEY);

  document.getElementById('sf-result-heading').textContent = `You're a size ${sizes.tops}!`;
  showStep(4, 3, 'forward');

  if (sfLive) {
    sfLive.textContent = `Size profile complete. Your recommended size is ${sizes.tops}. All product cards have been updated.`;
  }

  sfApplyBadges();
  sfShowConfirmBar();
});

sfShopBtn.addEventListener('click', () => {
  closeSizeFinder();
  sfApplyBadges();
});

// ── Unit toggles ───────────────────────────────────────────────────────────

sfHeightUnit.addEventListener('click', () => {
  sfHeightInFt = !sfHeightInFt;
  sfHeightUnit.textContent = sfHeightInFt ? 'Switch to cm' : 'Switch to feet';
  document.querySelectorAll('.sf-pill[data-q="height"]').forEach(btn => {
    btn.querySelector('.sf-pill-ft').style.display = sfHeightInFt ? '' : 'none';
    btn.querySelector('.sf-pill-cm').style.display = sfHeightInFt ? 'none' : '';
  });
});

sfWeightUnit.addEventListener('click', () => {
  sfWeightInKg = !sfWeightInKg;
  sfWeightUnit.textContent = sfWeightInKg ? 'Switch to lbs' : 'Switch to kg';
  document.querySelectorAll('.sf-pill[data-q="weight"]').forEach(btn => {
    btn.querySelector('.sf-pill-kg').style.display = sfWeightInKg ? '' : 'none';
    btn.querySelector('.sf-pill-lbs').style.display = sfWeightInKg ? 'none' : '';
  });
});

// ── Entry point listeners ──────────────────────────────────────────────────

sfBarBtn.addEventListener('click', () => openSizeFinder());
sfEditBtn.addEventListener('click', () => openSizeFinder());

sfClose.addEventListener('click', () => {
  saveDraft({ ...sfAnswers, lastStep: sfCurrentStep });
  closeSizeFinder();
});
sfOverlay.addEventListener('click', () => {
  saveDraft({ ...sfAnswers, lastStep: sfCurrentStep });
  closeSizeFinder();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !sfPopup.hidden) {
    saveDraft({ ...sfAnswers, lastStep: sfCurrentStep });
    closeSizeFinder();
  }
});

// ── Confirmation bar ───────────────────────────────────────────────────────

function sfShowConfirmBar() {
  sfBar.hidden = true;
  sfConfirmed.hidden = false;
}

// ── Badge / prompt rendering ───────────────────────────────────────────────

function sfApplyBadges() {
  const profile = loadSizeProfile();
  if (!profile) return;

  document.querySelectorAll('.product-card').forEach((card, i) => {
    const area = card.querySelector('.product-image-area');
    if (!area) return;
    const productId = Number(area.dataset.productId);
    const product = (window.PRODUCT_CATALOG || []).find(p => p.id === productId);
    if (!product) return;

    area.querySelector('.sf-size-badge')?.remove();
    area.querySelector('.sf-size-prompt')?.remove();

    const size = getSizeForProduct(product, profile);
    if (!size) return;

    const badge = document.createElement('span');
    badge.className = 'sf-size-badge';
    badge.setAttribute('aria-label', `Recommended size for you: ${size}`);
    badge.textContent = `Likely your size: ${size}`;
    badge.style.animationDelay = `${i * 50}ms`;
    area.appendChild(badge);
  });
}

function sfAddPrompts() {
  const profile = loadSizeProfile();

  document.querySelectorAll('.product-card').forEach(card => {
    const area = card.querySelector('.product-image-area');
    if (!area) return;
    // Skip if badge/prompt already present
    if (area.querySelector('.sf-size-badge') || area.querySelector('.sf-size-prompt')) return;

    const productId = Number(area.dataset.productId);
    const product = (window.PRODUCT_CATALOG || []).find(p => p.id === productId);
    if (!product) return;

    const cat = sfNormalizeType(product.masterCategory || '');
    if (ACCESSORY_CATS.has(cat)) return;

    if (profile) {
      const size = getSizeForProduct(product, profile);
      if (!size) return;
      const badge = document.createElement('span');
      badge.className = 'sf-size-badge';
      badge.setAttribute('aria-label', `Recommended size for you: ${size}`);
      badge.textContent = `Likely your size: ${size}`;
      area.appendChild(badge);
    } else {
      const prompt = document.createElement('button');
      prompt.className = 'sf-size-prompt';
      prompt.type = 'button';
      prompt.textContent = 'Size?';
      prompt.setAttribute('aria-label', 'Find your size');
      prompt.addEventListener('click', e => { e.stopPropagation(); openSizeFinder(); });
      area.appendChild(prompt);
    }
  });
}

// ── MutationObserver — debounced, guards against self-triggered loops ──────

let sfObserverTimer = null;
let sfObserverPaused = false;

const sfCardObserver = new MutationObserver(mutations => {
  // Ignore mutations caused by our own badge insertions
  if (sfObserverPaused) return;
  const relevant = mutations.some(m =>
    [...m.addedNodes].some(n => n.nodeType === 1 && n.classList && n.classList.contains('product-card'))
  );
  if (!relevant) return;

  clearTimeout(sfObserverTimer);
  sfObserverTimer = setTimeout(() => {
    sfObserverPaused = true;
    sfAddPrompts();
    sfObserverPaused = false;
  }, 80);
});

sfCardObserver.observe(document.body, { childList: true, subtree: true });

// ── Sign-out: clear size profile ───────────────────────────────────────────

document.getElementById('account-signout')?.addEventListener('click', () => {
  clearSizeProfile();
  sfBar.hidden = false;
  sfConfirmed.hidden = true;
  document.querySelectorAll('.sf-size-badge, .sf-size-prompt').forEach(el => el.remove());
});

// ── Init ───────────────────────────────────────────────────────────────────

(function sfInit() {
  // Show feet labels, hide cm by default
  document.querySelectorAll('.sf-pill-cm').forEach(el => { el.style.display = 'none'; });
  document.querySelectorAll('.sf-pill-lbs').forEach(el => { el.style.display = 'none'; });

  const profile = loadSizeProfile();
  if (profile) {
    sfBar.hidden = true;
    sfConfirmed.hidden = false;
    // Apply badges after page renders
    setTimeout(sfApplyBadges, 400);
  }
})();

// ── Public API ─────────────────────────────────────────────────────────────

window.sfGetSizeForProduct = getSizeForProduct;
window.sfLoadSizeProfile   = loadSizeProfile;
window.sfOpenSizeFinder    = openSizeFinder;
