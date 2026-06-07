/* ═══════════════════════════════════════════════════════════
   Padel X — payment.js
   Payment & checkout logic with dynamic timer & redirections
   ═══════════════════════════════════════════════════════════ */

let booking = null;
let countdownInterval = null;
let currentMethod = 'qris';

// Virtual Accounts mock generator
const VA_NUMBERS = {
  BCA: '8012 3847 2948 1029',
  Mandiri: '8013 7462 8930 2201',
  BNI: '8014 9283 7462 8192'
};

document.addEventListener('DOMContentLoaded', () => {
  // Load booking from sessionStorage
  const bookingData = sessionStorage.getItem('currentBooking');
  if (!bookingData) {
    alert('Tidak ada booking aktif. Silakan pilih lapangan terlebih dahulu.');
    window.location.href = 'index.html';
    return;
  }

  try {
    booking = JSON.parse(bookingData);
  } catch (e) {
    console.error('Gagal membaca data booking:', e);
    window.location.href = 'index.html';
    return;
  }

  // Populate booking details
  renderBookingSummary();

  // Dynamic countdown calculation:
  // "paling lama 24 jam dan paling cepat mengikuti waktu pemesanan padelnya"
  calculateAndStartCountdown();

  // Set default bank VA & QR tag
  updateVA();

  // Floating Nav mood button
  const moodNav = document.getElementById('moodNavBtn');
  if (moodNav) moodNav.addEventListener('click', e => { e.preventDefault(); openMoodModal(); });
});

// Render booking summary fields
function renderBookingSummary() {
  const d = new Date(booking.date + 'T00:00:00');
  const dateStr = d.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const bundleNames = {
    none: 'No Bundle',
    duo: 'Duo Pack ⚡',
    pro: 'Pro Pack 🏆',
    master: 'Master Pack 👑'
  };

  document.getElementById('summaryName').textContent = booking.name;
  document.getElementById('summaryPhone').textContent = booking.phone;
  document.getElementById('summaryCourt').textContent = booking.court.name;
  document.getElementById('summaryDate').textContent = dateStr;
  document.getElementById('summaryTime').textContent = booking.slots.join(' • ') + ` (${booking.slots.length} jam)`;
  document.getElementById('summaryBundle').textContent = bundleNames[booking.bundle] || 'No Bundle';

  // Format Extras
  if (booking.extras && booking.extras.length > 0) {
    const extrasStr = booking.extras.map(e => `${e.icon} ${e.name} ×${e.qty}`).join(', ');
    document.getElementById('summaryExtras').textContent = extrasStr;
  } else {
    document.getElementById('summaryExtras').textContent = '—';
  }

  // Total Price
  const priceText = `Rp ${booking.total.toLocaleString('id-ID')}`;
  document.getElementById('summaryTotal').textContent = priceText;
  document.getElementById('vaTotal').textContent = priceText;
}

// Calculate countdown timer:
// Max 24 hours (86400s), min/target is booking start time.
function calculateAndStartCountdown() {
  const now = new Date();
  
  // Format booking date/time. booking.date = YYYY-MM-DD, booking.slots[0] = HH:MM
  const bookingStartStr = `${booking.date}T${booking.slots[0]}:00`;
  const bookingStart = new Date(bookingStartStr);
  
  // Difference in seconds
  const diffInSeconds = Math.floor((bookingStart - now) / 1000);
  
  // Cap at 24 hours (86400 seconds)
  let countdownSeconds = Math.min(24 * 60 * 60, diffInSeconds);
  
  // Fallback to 15 minutes if booking slot starts in the past or very soon
  if (countdownSeconds <= 0) {
    countdownSeconds = 15 * 60; 
  }

  startCountdown(countdownSeconds);
}

// Countdown timer runner
function startCountdown(seconds) {
  let timer = seconds;
  const display = document.getElementById('countdown');

  // Cancel any active interval
  if (countdownInterval) clearInterval(countdownInterval);

  countdownInterval = setInterval(() => {
    const hours = Math.floor(timer / 3600);
    const minutes = Math.floor((timer % 3600) / 60);
    const secs = timer % 60;

    const displayHours = String(hours).padStart(2, '0');
    const displayMinutes = String(minutes).padStart(2, '0');
    const displaySeconds = String(secs).padStart(2, '0');

    display.textContent = `${displayHours}:${displayMinutes}:${displaySeconds}`;

    if (--timer < 0) {
      clearInterval(countdownInterval);
      alert('Sesi pembayaran telah berakhir. Silakan ulangi booking Anda.');
      sessionStorage.removeItem('currentBooking');
      window.location.href = 'index.html';
    }
  }, 1000);
}

// Payment method tab selection
function selectMethod(method) {
  currentMethod = method;

  // Update classes
  document.querySelectorAll('.pay-method').forEach(el => el.classList.remove('selected'));
  document.getElementById(`method-${method}`).classList.add('selected');

  // Show corresponding box
  document.querySelectorAll('.pay-detail-box').forEach(el => el.classList.remove('active'));
  document.getElementById(`pay-detail-${method}`).classList.add('active');

  // Hide errors
  document.getElementById('payError').style.display = 'none';
}

// Change virtual account bank and sync custom SVG labels
function updateVA() {
  const bank = document.getElementById('bankSelect').value;
  const vaNum = VA_NUMBERS[bank] || VA_NUMBERS.BCA;
  document.getElementById('vaNumber').textContent = vaNum;

  // Update custom SVG label in bank QR code
  const labelEl = document.getElementById('bankQrLabel');
  if (labelEl) {
    labelEl.textContent = `${bank} VA`;
  }
}

// Copy Text Command
function copyText(elementId) {
  const text = document.getElementById(elementId).textContent.replace(/\s+/g, '');
  navigator.clipboard.writeText(text).then(() => {
    // Alert feedback
    const originalBtn = document.querySelector(`button[onclick="copyText('${elementId}')"]`);
    if (originalBtn) {
      const originalText = originalBtn.textContent;
      originalBtn.textContent = 'Tersalin!';
      originalBtn.style.background = 'var(--neon-green)';
      originalBtn.style.color = '#000';
      setTimeout(() => {
        originalBtn.textContent = originalText;
        originalBtn.style.background = '';
        originalBtn.style.color = '';
      }, 1500);
    }
  }).catch(err => {
    alert('Gagal menyalin: ' + err);
  });
}

// Payment processing simulation
function processPayment() {
  const btn = document.getElementById('confirmPayBtn');
  const errEl = document.getElementById('payError');
  errEl.style.display = 'none';

  // Simulate loading state
  btn.disabled = true;
  btn.textContent = 'Memverifikasi Pembayaran...';

  setTimeout(async () => {
    try {
      // 1. Mark booking slots as booked locally so they block on index.html
      const bookedKey = `booked_${booking.date}_${booking.court.id}`;
      const currentBookings = JSON.parse(localStorage.getItem(bookedKey) || '[]');
      const updatedBookings = [...currentBookings, ...booking.slots];
      localStorage.setItem(bookedKey, JSON.stringify(updatedBookings));

      // 2. Save completed booking in localStorage history
      const historyKey = 'booking_history';
      const history = JSON.parse(localStorage.getItem(historyKey) || '[]');
      booking.paymentStatus = 'Paid';
      booking.paymentMethod = currentMethod.toUpperCase();
      booking.paidAt = new Date().toISOString();
      history.push(booking);
      localStorage.setItem(historyKey, JSON.stringify(history));

      // 3. Save booking to PHP MySQL Database using fetch API
      try {
        const payload = {
          userName: booking.name,
          courtId: parseInt(booking.court.id),
          timeSlot: booking.slots.join(', '),
          addons: booking.extras.map(e => `${e.icon} ${e.name} x${e.qty}`).join(', '),
          paymentStatus: 'Paid',
          totalPrice: parseFloat(booking.total)
        };

        const response = await fetch('api.php?action=save_booking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        const resData = await response.json();
        if (resData && resData.success) {
          booking.dbId = resData.id;
        }
      } catch (dbError) {
        console.warn('Gagal menyimpan ke database server, menyimpan secara lokal:', dbError);
      }

      // Clear countdown timer
      clearInterval(countdownInterval);

      // 4. Save booking as checkout billing for invoice page
      sessionStorage.setItem('lastInvoice', JSON.stringify(booking));

      // Clean active session
      sessionStorage.removeItem('currentBooking');

      // Redirect to standalone invoice page
      window.location.href = 'invoice.html';

    } catch (err) {
      console.error(err);
      btn.disabled = false;
      btn.textContent = 'Konfirmasi & Bayar Sekarang';
      showError('Gagal memproses pembayaran. Silakan coba lagi.');
    }
  }, 2000); // 2 seconds delay simulation
}

// Helpers
function showError(msg) {
  const el = document.getElementById('payError');
  el.textContent = '⚠️ ' + msg;
  el.style.display = 'block';
}

// ══ Mood Modal ════════════════════════════════════════════
const moodRecs = {
  senang: { drink: '🥥 Tropical Coconut Hydra-Blast', desc: 'Air kelapa murni + elektrolit tropis untuk stamina maksimal!' },
  lemas:  { drink: '☕ Espresso Power Shot',          desc: 'Kafein tinggi + Taurin untuk mengembalikan energi 100% instan!' },
  sedih:  { drink: '🍵 Electro-Matcha Power',         desc: 'Antioksidan + L-theanine untuk fokus & semangat di lapangan!' },
  sakit:  { drink: '🍋 Citrus Vitamin C Infusion',    desc: 'Vitamin C tinggi + madu untuk memulihkan stamina!' },
};

function openMoodModal() {
  const ov = document.getElementById('moodOverlay');
  if (ov) ov.style.display = 'flex';
}
function closeMoodModal() {
  const ov = document.getElementById('moodOverlay');
  if (ov) ov.style.display = 'none';
}
function selectMood(el) {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  const rec = moodRecs[el.dataset.mood];
  document.getElementById('moodDrinkName').textContent = rec.drink;
  document.getElementById('moodDrinkDesc').textContent = rec.desc;
  document.getElementById('moodRec').style.display = 'block';
}
