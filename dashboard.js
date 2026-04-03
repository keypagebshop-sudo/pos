// ============================================================
//  Key Page Book Shop – Dashboard Analytics Logic
// ============================================================

let salesHistory = [];
let currentPeriod = 'today';
const CIRCUMFERENCE = 2 * Math.PI * 50; // r=50

// ===== LOAD DATA =====
function loadData() {
  salesHistory = JSON.parse(localStorage.getItem('pos_sales') || '[]');
}

// ===== PERIOD FILTER =====
function setPeriod(period) {
  currentPeriod = period;
  document.querySelectorAll('.period-tab').forEach(b => b.classList.toggle('active', b.dataset.period === period));
  updateDashboard();
}

function filterByPeriod(sales) {
  const now = new Date();
  return sales.filter(s => {
    const d = new Date(s.date);
    if (currentPeriod === 'today') {
      return d.toDateString() === now.toDateString();
    } else if (currentPeriod === 'week') {
      const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7);
      return d >= weekAgo;
    } else if (currentPeriod === 'month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true; // 'all'
  });
}

// ===== UPDATE DASHBOARD =====
function updateDashboard() {
  const filtered = filterByPeriod(salesHistory);

  const revenue = filtered.reduce((s, x) => s + x.total, 0);
  const orders = filtered.length;
  const aov = orders > 0 ? revenue / orders : 0;
  const items = filtered.reduce((s, x) => s + x.items.reduce((a, i) => a + i.qty, 0), 0);
  const tax = filtered.reduce((s, x) => s + x.tax, 0);

  // All-time for comparison
  const allRevenue = salesHistory.reduce((s, x) => s + x.total, 0);

  setKPI('kpiRevenue', `LKR ${formatNum(revenue)}`, 'kpiRevenueSub',
    orders > 0 ? `<span class="up">+${orders} sales</span> in period` : 'No sales yet');
  setKPI('kpiOrders', orders, 'kpiOrdersSub',
    `<span class="${orders > 0 ? 'up' : ''}">All time: ${salesHistory.length}</span>`);
  setKPI('kpiAOV', `LKR ${formatNum(aov)}`, 'kpiAOVSub',
    `Per completed order`);
  setKPI('kpiItems', items, 'kpiItemsSub', `Units sold in period`);
  setKPI('kpiTax', `LKR ${formatNum(tax)}`);

  renderBarChart(filtered);
  renderDonut(filtered);
  renderTopProducts(filtered);
  renderRecentTx(filtered);
}

function setKPI(id, val, subId = null, subHtml = null) {
  document.getElementById(id).textContent = val;
  if (subId && subHtml !== null) document.getElementById(subId).innerHTML = subHtml;
}

function formatNum(n) {
  if (n >= 100000) return (n / 100000).toFixed(1) + 'L';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toFixed(2);
}

// ===== BAR CHART =====
function renderBarChart(filtered) {
  const chart = document.getElementById('barChart');
  const sub = document.getElementById('barChartSub');

  // Build last 7 days buckets
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ label: d.toLocaleDateString('en-IN', { weekday: 'short' }), date: d.toDateString(), revenue: 0 });
  }

  filtered.forEach(s => {
    const ds = new Date(s.date).toDateString();
    const bucket = days.find(d => d.date === ds);
    if (bucket) bucket.revenue += s.total;
  });

  const maxRev = Math.max(...days.map(d => d.revenue), 1);
  sub.textContent = `Last 7 days`;

  chart.innerHTML = days.map(d => {
    const pct = (d.revenue / maxRev) * 100;
    return `
      <div class="bar-group">
        <div class="bar-fill" style="height:${Math.max(pct, 2)}%">
          <div class="bar-tip">LKR ${d.revenue.toFixed(0)}</div>
        </div>
        <div class="bar-label">${d.label}</div>
      </div>
    `;
  }).join('');
}

// ===== DONUT CHART =====
function renderDonut(filtered) {
  const counts = { cash: 0, card: 0, upi: 0 };
  filtered.forEach(s => { if (counts[s.payment] !== undefined) counts[s.payment]++; });
  const total = filtered.length || 1;

  const cashPct = counts.cash / total;
  const cardPct = counts.card / total;
  const upiPct = counts.upi / total;

  // Stroke-dashoffset: circumference * (1 - fraction) but stacked
  let offset = 0;

  setDonutSlice('donutCash', cashPct, offset);
  offset += cashPct;
  setDonutSlice('donutCard', cardPct, offset);
  offset += cardPct;
  setDonutSlice('donutUpi', upiPct, offset);

  document.getElementById('donutTotal').textContent = filtered.length;
  document.getElementById('lgCash').textContent = `${(cashPct * 100).toFixed(0)}%`;
  document.getElementById('lgCard').textContent = `${(cardPct * 100).toFixed(0)}%`;
  document.getElementById('lgUpi').textContent = `${(upiPct * 100).toFixed(0)}%`;
}

function setDonutSlice(id, fraction, startOffset) {
  const el = document.getElementById(id);
  if (fraction === 0) { el.style.strokeDasharray = '0 314'; return; }
  const dash = CIRCUMFERENCE * fraction;
  const offset = CIRCUMFERENCE * (1 - fraction) + CIRCUMFERENCE * startOffset;
  el.style.strokeDasharray = `${dash} ${CIRCUMFERENCE - dash}`;
  el.style.strokeDashoffset = `${CIRCUMFERENCE - CIRCUMFERENCE * fraction - CIRCUMFERENCE * startOffset}`;

  // Simpler approach - just set dasharray and dashoffset
  el.style.strokeDasharray = `${dash} ${CIRCUMFERENCE}`;
  el.style.strokeDashoffset = `${CIRCUMFERENCE * startOffset}`;
  el.style.transition = 'stroke-dasharray 0.8s ease, stroke-dashoffset 0.8s ease';
}

// ===== TOP PRODUCTS =====
function renderTopProducts(filtered) {
  const map = {};
  filtered.forEach(s => {
    s.items.forEach(item => {
      if (!map[item.name]) map[item.name] = { name: item.name, emoji: item.emoji, qty: 0, revenue: 0 };
      map[item.name].qty += item.qty;
      map[item.name].revenue += item.price * item.qty;
    });
  });

  const sorted = Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
  const tbody = document.getElementById('topProductsBody');

  if (sorted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:30px;color:var(--text-3)">No data for this period</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted.map((p, i) => {
    const rankClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
    return `<tr>
      <td><span class="rank-badge ${rankClass}">${i + 1}</span></td>
      <td>${p.emoji} <strong style="color:var(--text)">${p.name}</strong></td>
      <td style="color:var(--text)">${p.qty}</td>
      <td style="color:var(--accent);font-weight:700">LKR ${p.revenue.toFixed(2)}</td>
    </tr>`;
  }).join('');
}

// ===== RECENT TRANSACTIONS =====
function renderRecentTx(filtered) {
  const sorted = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
  const tbody = document.getElementById('recentTxBody');

  if (sorted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:30px;color:var(--text-3)">No transactions yet</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted.map(s => {
    const time = new Date(s.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const date = new Date(s.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    return `<tr>
      <td><strong style="color:var(--text)">${s.id}</strong></td>
      <td style="color:var(--text-3);white-space:nowrap">${date}, ${time}</td>
      <td style="color:var(--accent);font-weight:700">LKR ${s.total.toFixed(2)}</td>
      <td><span class="tx-status ${s.payment}">${s.payment.toUpperCase()}</span></td>
    </tr>`;
  }).join('');
}

// ===== DEMO DATA (if no sales yet) =====
function maybeInjectDemo() {
  if (salesHistory.length > 0) return;

  // Inject sample sales for the last 7 days so dashboard looks populated
  const sampleProducts = [
    { id: 1, name: 'Butter Chicken', emoji: '🍛', price: 280 },
    { id: 6, name: 'Coca Cola 500ml', emoji: '🥤', price: 40 },
    { id: 11, name: 'Wireless Earbuds', emoji: '🎧', price: 1299 },
    { id: 15, name: 'Cotton T-Shirt', emoji: '👕', price: 399 },
    { id: 7, name: 'Masala Chai', emoji: '☕', price: 30 },
    { id: 19, name: 'Dish Soap', emoji: '🧴', price: 85 },
  ];
  const methods = ['cash', 'card', 'upi'];
  let counter = 1;

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const salesCount = Math.floor(Math.random() * 8) + 3;
    for (let j = 0; j < salesCount; j++) {
      const itemCount = Math.floor(Math.random() * 3) + 1;
      const items = [];
      let subtotal = 0;
      for (let k = 0; k < itemCount; k++) {
        const p = sampleProducts[Math.floor(Math.random() * sampleProducts.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        items.push({ ...p, qty });
        subtotal += p.price * qty;
      }
      const tax = subtotal * 0.18;
      const total = subtotal + tax;
      const d = new Date();
      d.setDate(d.getDate() - dayOffset);
      d.setHours(Math.floor(Math.random() * 10) + 9);
      d.setMinutes(Math.floor(Math.random() * 60));

      salesHistory.push({
        id: `INV-${String(counter++).padStart(5, '0')}`,
        date: d.toISOString(),
        items,
        subtotal,
        discountAmount: 0,
        tax,
        total,
        payment: methods[Math.floor(Math.random() * methods.length)],
        customer: 'Walk-in',
        cashTendered: total,
      });
    }
  }

  localStorage.setItem('pos_sales', JSON.stringify(salesHistory));
}

// ===== INIT =====
loadData();
maybeInjectDemo();
updateDashboard();
