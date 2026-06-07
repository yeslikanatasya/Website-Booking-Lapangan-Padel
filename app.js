/* ═══════════════════════════════════════════════════════════
   Padel X — app.js
   Main booking page logic
═══════════════════════════════════════════════════════════ */

// ── State ────────────────────────────────────────────────
const state = {
  selectedCourt: null,   // { id, name }
  selectedBundle: 'none', // 'none' | 'duo' | 'pro' | 'master'
  bundleHours: 0,
  selectedDate: '',
  selectedSlots: [],     // ['08:00', '09:00', ...]
  extras: {},            // { racket: 1, balls: 0, coach: 0, mineral: 0, isotonic: 0, vitamin: 0, p3k: 0 }
  specialReq: '',
};

// ── Extras definition ─────────────────────────────────────
const EXTRAS = [
  { key: 'coach',    icon: '👤', name: 'Private Coach',       price: 150000, unit: '/sesi' },
  { key: 'racket',   icon: '🏓', name: 'Padel Racket',        price: 50000,  unit: '/pasang' },
  { key: 'balls',    icon: '🎾', name: 'Tube of Balls (3)',    price: 30000,  unit: '/tube' },
  { key: 'mineral',  icon: '💧', name: 'Mineral Water',        price: 15000,  unit: '/botol' },
  { key: 'isotonic', icon: '🥤', name: 'Isotonic Water',       price: 20000,  unit: '/botol' },
  { key: 'vitamin',  icon: '💊', name: 'Vitamin / Suplemen',   price: 25000,  unit: '/sachet' },
  { key: 'p3k',      icon: '🩹', name: 'Sport Kit (P3K)',      price: 20000,  unit: '/kit' },
];

// ── Bundle minimums for extras ────────────────────────────
const BUNDLE_MIN = {
  none:   { coach: 0, racket: 0, balls: 0, mineral: 0, isotonic: 0, vitamin: 0, p3k: 0 },
  duo:    { coach: 0, racket: 1, balls: 0, mineral: 1, isotonic: 0, vitamin: 0, p3k: 0 },
  pro:    { coach: 0, racket: 1, balls: 1, mineral: 1, isotonic: 0, vitamin: 0, p3k: 0 },
  master: { coach: 2, racket: 2, balls: 1, mineral: 0, isotonic: 0, vitamin: 0, p3k: 0 },
};

// ── Bundle prices ─────────────────────────────────────────
const BUNDLE_PRICE = { none: 0, duo: 380000, pro: 720000, master: 1150000 };

// ── Court price per slot ──────────────────────────────────
const COURT_PRICE = 300000;

// ── Time slots ────────────────────────────────────────────
const ALL_SLOTS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00',
                   '15:00','16:00','17:00','18:00','19:00','20:00','21:00'];

// ── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Init extras state to bundle minimums
  resetExtras();

  // Set default date to today
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth()+1).padStart(2,'0');
  const dd = String(today.getDate()).padStart(2,'0');
  const todayStr = `${yyyy}-${mm}-${dd}`;
  const dateInput = document.getElementById('bookDate');
  dateInput.value = todayStr;
  dateInput.min = todayStr;
  state.selectedDate = todayStr;

  renderTimeGrid();
  renderExtras();
  updateSummary();

  dateInput.addEventListener('change', e => {
    state.selectedDate = e.target.value;
    state.selectedSlots = [];
    renderTimeGrid();
    updateSummary();
  });

  // Nav mood button
  const moodNav = document.getElementById('moodNavBtn');
  if (moodNav) moodNav.addEventListener('click', e => { e.preventDefault(); openMoodModal(); });
});

// ══ Court selection ═══════════════════════════════════════
function selectCourt(el) {
  document.querySelectorAll('.court-option').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  state.selectedCourt = { id: el.dataset.court, name: el.dataset.name };
  document.getElementById('courtError').style.display = 'none';
  updateSummary();
}

// ══ Bundle selection ══════════════════════════════════════
function selectBundle(el) {
  document.querySelectorAll('.bundle-card').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  state.selectedBundle = el.dataset.bundle;
  state.bundleHours = parseInt(el.dataset.hours || 0);
  state.selectedSlots = []; // reset slots on bundle change

  // Show info message
  const info = document.getElementById('bundleInfo');
  if (state.selectedBundle === 'duo') {
    info.textContent = 'ℹ️ Duo Pack: pilih tepat 1 slot waktu.';
    info.style.display = 'block';
  } else if (state.selectedBundle === 'pro' || state.selectedBundle === 'master') {
    info.textContent = 'ℹ️ ' + (state.selectedBundle==='pro'?'Pro':'Master') + ' Pack: pilih tepat 2 slot waktu yang berurutan.';
    info.style.display = 'block';
  } else {
    info.style.display = 'none';
  }

  resetExtras();
  renderExtras();
  renderTimeGrid();
  updateSummary();
}

// ══ Time grid ═════════════════════════════════════════════
function renderTimeGrid() {
  const grid = document.getElementById('timeGrid');
  const now = new Date();
  const isToday = state.selectedDate === formatDate(now);
  const bookedSlots = getBookedSlots(state.selectedDate, state.selectedCourt?.id || '1');

  grid.innerHTML = ALL_SLOTS.map(slot => {
    const [h] = slot.split(':').map(Number);
    const isPast = isToday && h <= now.getHours();
    const isBooked = bookedSlots.includes(slot);
    const isSelected = state.selectedSlots.includes(slot);

    let cls = 'time-slot ';
    let label = '';
    let priceHtml = '';

    if (isPast) {
      cls += 'past'; label = 'PAST';
    } else if (isBooked) {
      cls += 'booked'; label = 'BOOKED';
    } else if (isSelected) {
      cls += 'selected';
      if (state.selectedBundle === 'none') {
        priceHtml = `<div class="slot-price">Rp300k</div>`;
      }
    } else {
      cls += 'available';
      if (state.selectedBundle === 'none') {
        priceHtml = `<div class="slot-price">Rp300k</div>`;
      }
    }

    const onclick = (isPast || isBooked) ? '' : `onclick="toggleSlot('${slot}')"`;

    return `<div class="${cls}" ${onclick}>
      <div class="slot-hour">${slot}</div>
      ${label ? `<div class="slot-label">${label}</div>` : priceHtml}
    </div>`;
  }).join('');

  updateTimeSummary();
}

function toggleSlot(slot) {
  const bundle = state.selectedBundle;
  const maxSlots = bundle === 'none' ? 99 : (state.bundleHours || 1);

  if (state.selectedSlots.includes(slot)) {
    // Deselect
    state.selectedSlots = state.selectedSlots.filter(s => s !== slot);
  } else {
    if (bundle === 'none') {
      state.selectedSlots.push(slot);
    } else if (maxSlots === 1) {
      // Only 1 slot allowed
      state.selectedSlots = [slot];
    } else {
      // 2 consecutive slots
      if (state.selectedSlots.length === 0) {
        state.selectedSlots = [slot];
      } else if (state.selectedSlots.length === 1) {
        const existing = state.selectedSlots[0];
        const eIdx = ALL_SLOTS.indexOf(existing);
        const nIdx = ALL_SLOTS.indexOf(slot);
        if (Math.abs(eIdx - nIdx) === 1) {
          state.selectedSlots = [existing, slot].sort((a,b) => ALL_SLOTS.indexOf(a)-ALL_SLOTS.indexOf(b));
        } else {
          showAlert('timeError', '⚠️ Untuk bundle ini, pilih 2 slot yang berurutan saja.');
          state.selectedSlots = [slot];
        }
      } else {
        // Already have 2, reset
        state.selectedSlots = [slot];
      }
    }
  }

  document.getElementById('timeError').style.display = 'none';
  renderTimeGrid();
  updateSummary();
}

function updateTimeSummary() {
  const el = document.getElementById('timeSummary');
  if (state.selectedSlots.length === 0) { el.style.display = 'none'; return; }
  const sorted = [...state.selectedSlots].sort((a,b)=>ALL_SLOTS.indexOf(a)-ALL_SLOTS.indexOf(b));
  const n = sorted.length;
  const discount = (state.selectedBundle === 'none' && n >= 2) ? ' (diskon 10%)' : '';
  el.textContent = `✓ Terpilih: ${sorted.join(', ')} — ${n} jam${discount}`;
  el.style.display = 'block';
}

// ══ Extras ════════════════════════════════════════════════
function resetExtras() {
  const mins = BUNDLE_MIN[state.selectedBundle] || BUNDLE_MIN.none;
  state.extras = { ...mins };
}

function renderExtras() {
  const mins = BUNDLE_MIN[state.selectedBundle] || BUNDLE_MIN.none;
  const list = document.getElementById('extrasList');
  list.innerHTML = EXTRAS.map(ex => {
    const qty = state.extras[ex.key] || 0;
    const min = mins[ex.key] || 0;
    const includedNote = min > 0 ? ` <span style="font-size:0.68rem;color:var(--accent);">(termasuk bundle: ${min})</span>` : '';
    return `<div class="extra-row" id="extra-row-${ex.key}">
      <div class="extra-info">
        <div class="extra-icon">${ex.icon}</div>
        <div>
          <div class="extra-text-name">${ex.name}${includedNote}</div>
          <div class="extra-text-price">+Rp ${ex.price.toLocaleString('id')}${ex.unit}</div>
        </div>
      </div>
      <div class="qty-wrap">
        <button class="qty-btn" onclick="changeQty('${ex.key}',-1)" id="btn-minus-${ex.key}" ${qty<=min?'disabled':''}>−</button>
        <span class="qty-num" id="qty-${ex.key}">${qty}</span>
        <button class="qty-btn" onclick="changeQty('${ex.key}',1)" id="btn-plus-${ex.key}">+</button>
      </div>
    </div>`;
  }).join('');
}

function changeQty(key, delta) {
  const mins = BUNDLE_MIN[state.selectedBundle] || BUNDLE_MIN.none;
  const min = mins[key] || 0;
  const current = state.extras[key] || 0;
  const newVal = Math.max(min, current + delta);
  state.extras[key] = newVal;

  // Update DOM without full re-render
  document.getElementById(`qty-${key}`).textContent = newVal;
  document.getElementById(`btn-minus-${key}`).disabled = newVal <= min;

  updateSummary();
}

// ══ Summary & pricing ═════════════════════════════════════
function calcTotal() {
  let courtTotal = 0;
  const n = state.selectedSlots.length;

  if (state.selectedBundle === 'none') {
    if (n === 1) courtTotal = COURT_PRICE;
    else if (n >= 2) courtTotal = COURT_PRICE * n * 0.9;
  } else {
    courtTotal = BUNDLE_PRICE[state.selectedBundle];
  }

  // Extras — only charge ABOVE bundle minimums
  const mins = BUNDLE_MIN[state.selectedBundle] || BUNDLE_MIN.none;
  let extrasTotal = 0;
  EXTRAS.forEach(ex => {
    const qty = (state.extras[ex.key] || 0);
    const bundledQty = mins[ex.key] || 0;
    const chargedQty = Math.max(0, qty - bundledQty);
    extrasTotal += chargedQty * ex.price;
  });

  return { courtTotal, extrasTotal, total: courtTotal + extrasTotal, n };
}

function updateSummary() {
  const { courtTotal, extrasTotal, total, n } = calcTotal();

  // Court
  document.getElementById('sumCourt').textContent = state.selectedCourt?.name || '—';

  // Date
  if (state.selectedDate) {
    const d = new Date(state.selectedDate + 'T00:00:00');
    document.getElementById('sumDate').textContent = d.toLocaleDateString('id-ID', {weekday:'long',year:'numeric',month:'long',day:'numeric'});
  } else {
    document.getElementById('sumDate').textContent = '—';
  }

  // Time
  const sorted = [...state.selectedSlots].sort((a,b)=>ALL_SLOTS.indexOf(a)-ALL_SLOTS.indexOf(b));
  document.getElementById('sumTime').textContent = sorted.length ? sorted.join(' • ') + ` (${n} jam)` : '—';

  // Bundle
  const bundleNames = { none: 'No Bundle', duo: 'Duo Pack', pro: 'Pro Pack', master: 'Master Pack' };
  document.getElementById('sumBundle').textContent = bundleNames[state.selectedBundle] || 'No Bundle';

  // Extras
  const extraParts = EXTRAS
    .filter(ex => (state.extras[ex.key]||0) > 0)
    .map(ex => `${ex.icon} ${ex.name} ×${state.extras[ex.key]}`);
  document.getElementById('sumExtras').textContent = extraParts.length ? extraParts.join(', ') : '—';

  // Total
  const discountBadge = (state.selectedBundle === 'none' && n >= 2)
    ? `<span class="discount-badge">−10%</span>` : '';
  document.getElementById('sumTotal').innerHTML = `Rp ${total.toLocaleString('id')}${discountBadge}`;
}

// ══ Validation & proceed ══════════════════════════════════
function proceedToPayment() {
  const name = document.getElementById('fullName').value.trim();
  const phone = document.getElementById('phoneNumber').value.trim();
  const errEl = document.getElementById('formError');

  if (!name || !phone) {
    showAlert('formError', '⚠️ Nama dan nomor telepon wajib diisi.');
    return;
  }
  if (!state.selectedCourt) {
    showAlert('courtError', '⚠️ Pilih lapangan terlebih dahulu.');
    scrollToCard('card-court');
    return;
  }
  if (state.selectedSlots.length === 0) {
    showAlert('timeError', '⚠️ Pilih minimal 1 slot waktu.');
    scrollToCard('card-datetime');
    return;
  }

  // Bundle slot count check
  if (state.selectedBundle === 'duo' && state.selectedSlots.length !== 1) {
    showAlert('timeError', '⚠️ Duo Pack hanya boleh memilih 1 slot waktu.');
    scrollToCard('card-datetime');
    return;
  }
  if ((state.selectedBundle === 'pro' || state.selectedBundle === 'master') && state.selectedSlots.length !== 2) {
    showAlert('timeError', '⚠️ Pack ini membutuhkan tepat 2 slot waktu berurutan.');
    scrollToCard('card-datetime');
    return;
  }

  errEl.style.display = 'none';

  const { total } = calcTotal();
  const sorted = [...state.selectedSlots].sort((a,b)=>ALL_SLOTS.indexOf(a)-ALL_SLOTS.indexOf(b));
  const extrasArr = EXTRAS
    .filter(ex => (state.extras[ex.key]||0) > 0)
    .map(ex => ({ name: ex.name, icon: ex.icon, qty: state.extras[ex.key], price: ex.price }));

  const booking = {
    id: 'PX-' + Date.now(),
    name, phone,
    court: state.selectedCourt,
    date: state.selectedDate,
    slots: sorted,
    bundle: state.selectedBundle,
    extras: extrasArr,
    specialReq: document.getElementById('specialReq').value.trim(),
    total,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  sessionStorage.setItem('currentBooking', JSON.stringify(booking));
  window.location.href = 'payment.html';
}

// ══ Helpers ═══════════════════════════════════════════════
function formatDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function getBookedSlots(date, courtId) {
  try {
    const key = `booked_${date}_${courtId}`;
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch { return []; }
}

function showAlert(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
}

function scrollToCard(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ══ Mood modal ════════════════════════════════════════════
const moodRecs = {
  senang: { drink: '🥥 Tropical Coconut Hydra-Blast', desc: 'Air kelapa murni + elektrolit tropis untuk stamina maksimal!' },
  lemas:  { drink: '☕ Espresso Power Shot',          desc: 'Kafein tinggi + Taurin untuk mengembalikan energi 100% instan!' },
  sedih:  { drink: '🍵 Electro-Matcha Power',         desc: 'Antioksidan + L-theanine untuk fokus & semangat di lapangan!' },
  sakit:  { drink: '🍋 Citrus Vitamin C Infusion',    desc: 'Vitamin C tinggi + madu untuk memulihkan stamina!' },
};

function openMoodModal() {
  const ov = document.getElementById('moodOverlay');
  ov.style.display = 'flex';
}
function closeMoodModal() {
  document.getElementById('moodOverlay').style.display = 'none';
}
function selectMood(el) {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  const rec = moodRecs[el.dataset.mood];
  document.getElementById('moodDrinkName').textContent = rec.drink;
  document.getElementById('moodDrinkDesc').textContent = rec.desc;
  document.getElementById('moodRec').style.display = 'block';
}
