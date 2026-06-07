/* ═══════════════════════════════════════════════════════════
   Padel X — history.js
   Booking history page logic
   ═══════════════════════════════════════════════════════════ */

let bookings = [];
let activeFilter = 'all';

document.addEventListener('DOMContentLoaded', () => {
  loadHistory();

  // Floating Nav mood button
  const moodNav = document.getElementById('moodNavBtn');
  if (moodNav) moodNav.addEventListener('click', e => { e.preventDefault(); openMoodModal(); });
});

// Load booking history from API and LocalStorage fallback
async function loadHistory() {
  const listEl = document.getElementById('historyList');

  // 1. Get from LocalStorage
  let localBookings = [];
  try {
    localBookings = JSON.parse(localStorage.getItem('booking_history') || '[]');
  } catch (e) {
    console.error('Gagal memuat local booking history:', e);
  }

  // 2. Get from API
  let apiBookings = [];
  try {
    const res = await fetch('api.php?action=get_bookings');
    const data = await res.json();
    if (Array.isArray(data)) {
      // Map API database structure to local booking structure
      apiBookings = data.map(b => {
        // Parse database addons/extras
        // Example format in DB: "🎾 Tube of Balls (3) x1, 👤 Private Coach x1"
        const extrasArr = [];
        if (b.addons) {
          b.addons.split(', ').forEach(str => {
            const parts = str.split(' x');
            if (parts.length === 2) {
              const iconAndName = parts[0];
              const qty = parseInt(parts[1]);
              const match = iconAndName.match(/^([^\w\s]+)\s*(.*)$/); // Match icon
              if (match) {
                extrasArr.push({ icon: match[1], name: match[2], qty: qty });
              } else {
                extrasArr.push({ icon: '➕', name: iconAndName, qty: qty });
              }
            }
          });
        }

        // Map timeSlots string back to slots array
        const slots = b.time_slot ? b.time_slot.split(', ') : [];

        return {
          id: `PX-DB${b.id}`,
          name: b.user_name,
          phone: '', // API doesn't save phone in DB (see schema)
          court: { id: b.court_id, name: b.court_name },
          date: b.created_at.split(' ')[0], // Base date approx
          slots: slots,
          bundle: 'none', // API doesn't explicitly save bundle type in schema
          extras: extrasArr,
          total: parseFloat(b.total_price),
          paymentStatus: b.payment_status === 'Paid' ? 'Paid' : 'Unpaid',
          createdAt: b.created_at
        };
      });
    }
  } catch (e) {
    console.warn('Gagal memuat booking history dari server:', e);
  }

  // Merge and deduplicate bookings (by id, date & slots)
  const merged = [...localBookings];
  
  apiBookings.forEach(apiB => {
    // Check if we already have a local booking matching the court, date and time slots
    const isDuplicate = localBookings.some(locB => 
      locB.court.id == apiB.court.id && 
      locB.date === apiB.date && 
      JSON.stringify(locB.slots.sort()) === JSON.stringify(apiB.slots.sort())
    );
    if (!isDuplicate) {
      merged.push(apiB);
    }
  });

  // Sort by created time (descending)
  bookings = merged.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  renderHistory();
}

// Render the historical lists on screen
function renderHistory() {
  const listEl = document.getElementById('historyList');
  listEl.innerHTML = '';

  const filtered = bookings.filter(b => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'paid') return b.paymentStatus === 'Paid';
    if (activeFilter === 'pending') return b.paymentStatus === 'pending' || b.paymentStatus === 'Unpaid';
    return true;
  });

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="text-center text-muted" style="padding: 3rem 0;">
        Tidak ada riwayat booking untuk filter ini.
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered.map(b => {
    const statusClass = b.paymentStatus === 'Paid' ? 'badge-paid' : (b.paymentStatus === 'pending' ? 'badge-pending' : 'badge-unpaid');
    const statusText = b.paymentStatus === 'Paid' ? 'PAID' : (b.paymentStatus === 'pending' ? 'PENDING' : 'UNPAID');
    
    // Format date beautifully
    let dateStr = b.date;
    try {
      const d = new Date(b.date + 'T00:00:00');
      if (!isNaN(d)) {
        dateStr = d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      }
    } catch(err) {}

    // Details text
    const slotsText = b.slots.join(', ');
    const addonsText = b.extras && b.extras.length > 0 
      ? ` • Addons: ${b.extras.map(e => `${e.icon} ${e.name} x${e.qty}`).join(', ')}`
      : '';
    const details = `Tanggal: ${dateStr} • Slot: ${slotsText} • Pemesan: ${b.name}${addonsText}`;

    return `
      <div class="history-card" id="history-card-${b.id}">
        <div class="hc-main">
          <div class="hc-id">${b.id}</div>
          <div class="hc-name">${b.court.name}</div>
          <div class="hc-detail">${details}</div>
        </div>
        <div class="hc-right">
          <div class="hc-price">Rp ${b.total.toLocaleString('id-ID')}</div>
          <span class="badge ${statusClass}">${statusText}</span>
        </div>
      </div>
    `;
  }).join('');
}

// Filter lists handler
function filterHistory(filter) {
  activeFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById(`filter-${filter}`).classList.add('active');
  renderHistory();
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
