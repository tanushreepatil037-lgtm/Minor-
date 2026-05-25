// ── Blyss Sign Up Page Logic ──────────────────────────────────────────────

(function () {
  'use strict';

  // ── DOM refs ──────────────────────────────────────────────────────────────
  const form          = document.getElementById('signup-form');
  const submitBtn     = document.getElementById('signup-submit');
  const submitText    = document.getElementById('submit-text');
  const submitSpinner = document.getElementById('submit-spinner');
  const errorBanner   = document.getElementById('signup-error-banner');
  const flash         = document.getElementById('signup-flash');
  const toastEl       = document.getElementById('signup-toast');

  const inpName     = document.getElementById('inp-name');
  const inpEmail    = document.getElementById('inp-email');
  const inpMobile   = document.getElementById('inp-mobile');
  const inpPassword = document.getElementById('inp-password');
  const inpConfirm  = document.getElementById('inp-confirm');
  const inpTerms    = document.getElementById('inp-terms');

  const errName     = document.getElementById('err-name');
  const errEmail    = document.getElementById('err-email');
  const warnEmail   = document.getElementById('warn-email');
  const errMobile   = document.getElementById('err-mobile');
  const errPassword = document.getElementById('err-password');
  const errConfirm  = document.getElementById('err-confirm');
  const errTerms    = document.getElementById('err-terms');

  const eyePassword = document.getElementById('eye-password');
  const eyeConfirm  = document.getElementById('eye-confirm');

  const pwSegs      = [1,2,3,4].map(i => document.getElementById(`pw-seg-${i}`));
  const pwLabel     = document.getElementById('pw-strength-label');
  const critLen     = document.getElementById('crit-len');
  const critUpper   = document.getElementById('crit-upper');
  const critNum     = document.getElementById('crit-num');
  const critSpecial = document.getElementById('crit-special');

  const dobDay   = document.getElementById('dob-day');
  const dobMonth = document.getElementById('dob-month');
  const dobYear  = document.getElementById('dob-year');
  const errDob   = document.getElementById('err-dob');

  // ── In-page toast ─────────────────────────────────────────────────────────
  let toastTimer = null;
  function showPageToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
  }

  // ── Populate DOB dropdowns ────────────────────────────────────────────────
  for (let d = 1; d <= 31; d++) {
    const opt = document.createElement('option');
    opt.value = d; opt.textContent = d;
    dobDay.appendChild(opt);
  }
  const now = new Date();
  const maxYear = now.getFullYear() - 13;
  const minYear = now.getFullYear() - 100;
  for (let y = maxYear; y >= minYear; y--) {
    const opt = document.createElement('option');
    opt.value = y; opt.textContent = y;
    dobYear.appendChild(opt);
  }

  // ── Stagger field animations ──────────────────────────────────────────────
  document.querySelectorAll('.sf-field').forEach((el, i) => {
    el.style.animationDelay = `${200 + i * 60}ms`;
  });

  // ── Disposable email domains ──────────────────────────────────────────────
  const DISPOSABLE = new Set([
    'mailinator.com','guerrillamail.com','tempmail.com','throwaway.email',
    'yopmail.com','sharklasers.com','guerrillamailblock.com','grr.la',
    'spam4.me','trashmail.com','dispostable.com','fakeinbox.com',
  ]);

  // ── Validation state helpers ──────────────────────────────────────────────
  function setValid(input) {
    input.classList.remove('is-error');
    input.classList.add('is-valid');
    const telWrap = input.closest('.sf-input-tel');
    if (telWrap) { telWrap.classList.remove('is-error'); telWrap.classList.add('is-valid'); }
  }

  function setError(input, errEl) {
    input.classList.remove('is-valid');
    input.classList.add('is-error');
    const telWrap = input.closest('.sf-input-tel');
    if (telWrap) { telWrap.classList.remove('is-valid'); telWrap.classList.add('is-error'); }
    if (errEl) errEl.hidden = false;
  }

  function clearState(input, errEl, warnEl) {
    input.classList.remove('is-valid', 'is-error');
    const telWrap = input.closest('.sf-input-tel');
    if (telWrap) { telWrap.classList.remove('is-valid', 'is-error'); }
    if (errEl) errEl.hidden = true;
    if (warnEl) warnEl.hidden = true;
  }

  // ── Field validators ──────────────────────────────────────────────────────
  function validateName(show) {
    const v = inpName.value.trim();
    if (!v && !show) { clearState(inpName, errName); return false; }
    if (v.length >= 2 && /^[a-zA-Z\s]+$/.test(v)) { setValid(inpName); errName.hidden = true; return true; }
    if (show) setError(inpName, errName);
    return false;
  }

  function validateEmail(show) {
    const v = inpEmail.value.trim();
    warnEmail.hidden = true;
    if (!v && !show) { clearState(inpEmail, errEmail); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { if (show) setError(inpEmail, errEmail); return false; }
    const domain = v.split('@')[1]?.toLowerCase();
    if (DISPOSABLE.has(domain)) warnEmail.hidden = false;
    setValid(inpEmail); errEmail.hidden = true;
    return true;
  }

  function validateMobile(show) {
    const digits = inpMobile.value.replace(/\s/g, '');
    const telWrap = inpMobile.closest('.sf-input-tel');
    if (!digits && !show) {
      inpMobile.classList.remove('is-valid','is-error');
      telWrap.classList.remove('is-valid','is-error');
      errMobile.hidden = true;
      return false;
    }
    if (/^[6-9]\d{9}$/.test(digits)) {
      inpMobile.classList.remove('is-error'); inpMobile.classList.add('is-valid');
      telWrap.classList.remove('is-error'); telWrap.classList.add('is-valid');
      errMobile.hidden = true;
      return true;
    }
    if (show) {
      inpMobile.classList.remove('is-valid'); inpMobile.classList.add('is-error');
      telWrap.classList.remove('is-valid'); telWrap.classList.add('is-error');
      errMobile.hidden = false;
    }
    return false;
  }

  function validatePassword(show) {
    const v = inpPassword.value;
    if (!v && !show) { clearState(inpPassword, errPassword); return false; }
    const c = checkPassword(v);
    if (c.len && c.upper && c.num && c.special) { setValid(inpPassword); errPassword.hidden = true; return true; }
    if (show) setError(inpPassword, errPassword);
    return false;
  }

  function validateConfirm(show) {
    const v = inpConfirm.value;
    if (!v && !show) { clearState(inpConfirm, errConfirm); return false; }
    if (v && v === inpPassword.value) { setValid(inpConfirm); errConfirm.hidden = true; return true; }
    if (show) setError(inpConfirm, errConfirm);
    return false;
  }

  function validateDob() {
    const d = Number(dobDay.value), m = Number(dobMonth.value), y = Number(dobYear.value);
    if (!d && !m && !y) { errDob.hidden = true; return true; }
    if (!d || !m || !y) { errDob.hidden = false; return false; }
    const date = new Date(y, m - 1, d);
    const valid = date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
    errDob.hidden = valid;
    return valid;
  }

  // ── Password strength ─────────────────────────────────────────────────────
  function checkPassword(v) {
    return {
      len:     v.length >= 8,
      upper:   /[A-Z]/.test(v),
      num:     /[0-9]/.test(v),
      special: /[!@#$%^&*()\-_=+\[\]{};':"\\|,.<>/?]/.test(v),
    };
  }

  const LEVELS = [
    { label: '', cls: '' },
    { label: 'Weak',   cls: 'weak' },
    { label: 'Fair',   cls: 'fair' },
    { label: 'Good',   cls: 'good' },
    { label: 'Strong', cls: 'strong' },
  ];

  function updateStrength() {
    const v = inpPassword.value;
    const c = checkPassword(v);
    const score = [c.len, c.upper, c.num, c.special].filter(Boolean).length;

    setCrit(critLen,     c.len);
    setCrit(critUpper,   c.upper);
    setCrit(critNum,     c.num);
    setCrit(critSpecial, c.special);

    pwSegs.forEach((seg, i) => {
      seg.className = 'pw-seg';
      if (i < score && score > 0) seg.classList.add(LEVELS[score].cls);
    });

    const lvl = LEVELS[score];
    pwLabel.textContent = lvl.label;
    pwLabel.className = `pw-strength-label ${lvl.cls}`;
    pwLabel.setAttribute('aria-label', lvl.label ? `Password strength: ${lvl.label}` : '');
  }

  function setCrit(el, met) {
    const icon = el.querySelector('.crit-icon');
    el.classList.toggle('met', met);
    icon.textContent = met ? '✓' : '✗';
  }

  // ── Event listeners ───────────────────────────────────────────────────────
  inpPassword.addEventListener('input', () => {
    updateStrength();
    if (inpConfirm.value) validateConfirm(true);
  });

  inpName.addEventListener('blur',     () => validateName(true));
  inpEmail.addEventListener('blur',    () => validateEmail(true));
  inpMobile.addEventListener('blur',   () => validateMobile(true));
  inpPassword.addEventListener('blur', () => validatePassword(true));
  inpConfirm.addEventListener('blur',  () => validateConfirm(true));
  [dobDay, dobMonth, dobYear].forEach(s => s.addEventListener('change', validateDob));

  // Mobile auto-format: space after 5th digit
  inpMobile.addEventListener('input', () => {
    let digits = inpMobile.value.replace(/\D/g, '').slice(0, 10);
    if (digits.length > 5) digits = digits.slice(0, 5) + ' ' + digits.slice(5);
    inpMobile.value = digits;
  });

  // Show/hide password
  function setupEye(btn, input) {
    btn.addEventListener('click', () => {
      const hiding = input.type === 'password';
      input.type = hiding ? 'text' : 'password';
      btn.querySelector('.eye-show').hidden = hiding;
      btn.querySelector('.eye-hide').hidden = !hiding;
      btn.setAttribute('aria-label', hiding ? 'Hide password' : 'Show password');
    });
  }
  setupEye(eyePassword, inpPassword);
  setupEye(eyeConfirm, inpConfirm);

  // Gender pills
  document.querySelectorAll('.sf-gender-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sf-gender-pill').forEach(b => b.setAttribute('aria-checked', 'false'));
      btn.setAttribute('aria-checked', 'true');
    });
  });

  // Terms → enable submit
  inpTerms.addEventListener('change', () => {
    submitBtn.disabled = !inpTerms.checked;
    submitBtn.setAttribute('aria-disabled', String(!inpTerms.checked));
  });

  // Enter moves focus to next field
  const focusOrder = [inpName, inpEmail, inpMobile, inpPassword, inpConfirm];
  focusOrder.forEach((inp, i) => {
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const next = focusOrder[i + 1];
        if (next) next.focus();
      }
    });
  });

  // ── Shake helper ──────────────────────────────────────────────────────────
  function shakeField(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
  }

  // ── Form submit ───────────────────────────────────────────────────────────
  form.addEventListener('submit', async e => {
    e.preventDefault();
    errorBanner.hidden = true;

    const vName     = validateName(true);
    const vEmail    = validateEmail(true);
    const vMobile   = validateMobile(true);
    const vPassword = validatePassword(true);
    const vConfirm  = validateConfirm(true);
    const vDob      = validateDob();
    const vTerms    = inpTerms.checked;

    if (!vTerms) errTerms.hidden = false;

    if (!vName || !vEmail || !vMobile || !vPassword || !vConfirm || !vDob || !vTerms) {
      const checks = [
        { ok: vName,     id: 'field-name' },
        { ok: vEmail,    id: 'field-email' },
        { ok: vMobile,   id: 'field-mobile' },
        { ok: vPassword, id: 'field-password' },
        { ok: vConfirm,  id: 'field-confirm' },
        { ok: vTerms,    id: 'field-terms' },
      ];
      let first = null;
      checks.forEach(({ ok, id }) => {
        if (!ok) { shakeField(id); if (!first) first = id; }
      });
      if (first) {
        const el = document.getElementById(first);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el?.querySelector('input, select')?.focus();
      }
      return;
    }

    // Loading
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
    submitText.textContent = 'Creating your account...';
    submitSpinner.hidden = false;

    await new Promise(r => setTimeout(r, 1400));

    const firstName = inpName.value.trim().split(' ')[0];

    submitSpinner.hidden = true;
    submitText.textContent = '✓ Account Created!';
    submitBtn.classList.add('success');
    submitBtn.setAttribute('aria-busy', 'false');

    sessionStorage.setItem('blyss_welcome', firstName);

    // Flash transition
    setTimeout(() => {
      flash.classList.add('active');
      setTimeout(() => { window.location.href = 'index.html'; }, 350);
    }, 900);
  });

  // ── Social buttons ────────────────────────────────────────────────────────
  document.getElementById('btn-google')?.addEventListener('click', () => {
    showPageToast('Google sign-up coming soon!');
  });
  document.getElementById('btn-apple')?.addEventListener('click', () => {
    showPageToast('Apple sign-up coming soon!');
  });

})();
