/* ═══════════════════════════════════════════════════════════
   Padel X — invoice.js
   Standalone invoice page logic
   ═══════════════════════════════════════════════════════════ */

let booking = null;

document.addEventListener('DOMContentLoaded', () => {
  // Load invoice booking from sessionStorage
  let bookingData = sessionStorage.getItem('lastInvoice');
  
  if (!bookingData) {
    // Fallback: load the latest booking from local history
    try {
      const history = JSON.parse(localStorage.getItem('booking_history') || '[]');
      if (history.length > 0) {
        booking = history[history.length - 1];
      }
    } catch (e) {
      console.error('Gagal membaca history:', e);
    }
  } else {
    try {
      booking = JSON.parse(bookingData);
    } catch (e) {
      console.error('Gagal membaca lastInvoice:', e);
    }
  }

  if (!booking) {
    alert('Invoice tidak ditemukan.');
    window.location.href = 'index.html';
    return;
  }

  renderInvoice();

  // Floating Nav mood button
  const moodNav = document.getElementById('moodNavBtn');
  if (moodNav) moodNav.addEventListener('click', e => { e.preventDefault(); openMoodModal(); });
});

// Render dynamic fields of Invoice
function renderInvoice() {
  // Generate/Fetch Invoice ID
  const invId = booking.dbId ? `PX-DB${booking.dbId}` : `PX-${Date.now().toString().slice(-8)}`;
  document.getElementById('invoiceId').textContent = `INVOICE: ${invId}`;
  
  // Set Customer Info
  document.getElementById('invName').textContent = booking.name;
  document.getElementById('invPhone').textContent = booking.phone || '—';

  // Format paid timestamp
  let dateText = '';
  if (booking.paidAt) {
    const d = new Date(booking.paidAt);
    dateText = d.toLocaleString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }) + ' WIB';
  } else {
    dateText = new Date().toLocaleString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }) + ' WIB';
  }
  document.getElementById('invDate').textContent = dateText;

  // Construct items rows
  const tbody = document.getElementById('invoiceItems');
  tbody.innerHTML = '';

  // 1. Court / Bundle Item
  const bundleNames = { none: 'Booking Lapangan Padel', duo: 'Duo Pack Bundle ⚡', pro: 'Pro Pack Bundle 🏆', master: 'Master Pack Bundle 👑' };
  const courtItemName = `${bundleNames[booking.bundle] || 'Booking Lapangan Padel'} (${booking.court.name})`;
  const courtDuration = `${booking.slots.length} jam (${booking.slots.join(', ')})`;
  
  // Base court total
  let courtPrice = 0;
  if (booking.bundle === 'none') {
    const n = booking.slots.length;
    courtPrice = n === 1 ? 300000 : 300000 * n * 0.9;
  } else {
    const bundlePrices = { duo: 380000, pro: 720000, master: 1150000 };
    courtPrice = bundlePrices[booking.bundle] || 0;
  }

  tbody.innerHTML += `
    <tr>
      <td>
        <div style="font-weight: 700;">${courtItemName}</div>
        <div style="font-size:0.75rem; color:var(--text-secondary); margin-top: 0.15rem;">${courtDuration}</div>
      </td>
      <td style="text-align: right; font-weight: 600;">Rp ${courtPrice.toLocaleString('id-ID')}</td>
    </tr>
  `;

  // 2. Extras Items
  if (booking.extras && booking.extras.length > 0) {
    booking.extras.forEach(extra => {
      const itemTotal = extra.qty * extra.price;
      tbody.innerHTML += `
        <tr>
          <td>
            <div style="font-weight: 700;">${extra.icon} ${extra.name}</div>
            <div style="font-size:0.75rem; color:var(--text-secondary); margin-top: 0.15rem;">Jumlah: ${extra.qty}</div>
          </td>
          <td style="text-align: right; font-weight: 600;">${itemTotal > 0 ? `Rp ${itemTotal.toLocaleString('id-ID')}` : 'Termasuk Bundle'}</td>
        </tr>
      `;
    });
  }

  // Set total on invoice
  document.getElementById('invTotal').textContent = `Rp ${booking.total.toLocaleString('id-ID')}`;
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
