// ============================================================
//  Key Page Book Shop – Core Application Logic
// ============================================================

// ========== STATE ==========
let products = [];
let cart = [];
let heldOrders = [];
let salesHistory = [];
let selectedPayment = 'cash';
let discountIsPercent = true;
let editingProductId = null;
let currentCategory = 'all';
let orderCounter = 1;
let lastSale = null; 

const DATA_VERSION = 'v3_bookshop';

// ========== DEFAULT PRODUCTS ==========
const defaultProducts = [
  { id: 1, name: 'Grade 10 Science', category: 'school', price: 450, stock: 40, emoji: '📗', barcode: 'B001' },
  { id: 2, name: 'Math Fundamentals', category: 'school', price: 620, stock: 30, emoji: '📘', barcode: 'B002' },
  { id: 3, name: 'English Literature', category: 'school', price: 380, stock: 45, emoji: '📕', barcode: 'B003' },
  { id: 4, name: 'History Workbook', category: 'school', price: 290, stock: 50, emoji: '📙', barcode: 'B004' },
  { id: 5, name: 'Blue Pen (12pk)', category: 'stationary', price: 120, stock: 100, emoji: '✒️', barcode: 'S001' },
  { id: 6, name: 'HB Pencil Set', category: 'stationary', price: 85, stock: 120, emoji: '✏️', barcode: 'S002' },
  { id: 7, name: 'Eraser (3pk)', category: 'stationary', price: 45, stock: 200, emoji: '🧽', barcode: 'S003' },
  { id: 8, name: 'Ruler 30cm', category: 'stationary', price: 30, stock: 150, emoji: '📏', barcode: 'S004' },
  { id: 9, name: 'The Great Gatsby', category: 'novels', price: 850, stock: 15, emoji: '📖', barcode: 'N001' },
  { id: 10, name: 'Sherlock Holmes', category: 'novels', price: 950, stock: 20, emoji: '🔍', barcode: 'N002' },
  { id: 11, name: 'To Kill a Mockingbird', category: 'novels', price: 790, stock: 12, emoji: '🐦', barcode: 'N003' },
  { id: 12, name: 'Animal Tales', category: 'children', price: 550, stock: 25, emoji: '🦁', barcode: 'C001' },
  { id: 13, name: 'Coloring Book XL', category: 'children', price: 320, stock: 60, emoji: '🎨', barcode: 'C002' },
  { id: 14, name: 'Picture Dictionary', category: 'children', price: 480, stock: 30, emoji: '🖼️', barcode: 'C003' },
  { id: 15, name: 'A4 Paper Ream', category: 'office', price: 1150, stock: 40, emoji: '📄', barcode: 'O001' },
  { id: 16, name: 'Stapler Large', category: 'office', price: 240, stock: 25, emoji: '🖇️', barcode: 'O002' },
  { id: 17, name: 'File Folder', category: 'office', price: 75, stock: 500, emoji: '📁', barcode: 'O003' },
  { id: 18, name: 'Calculator Basic', category: 'office', price: 890, stock: 15, emoji: '📟', barcode: 'O004' },
  { id: 19, name: 'Gift Wrapping', category: 'other', price: 150, stock: 100, emoji: '🎁', barcode: 'X001' },
];

// ========== INIT ==========
function init() {
  if (localStorage.getItem('pos_data_version') !== DATA_VERSION) {
    localStorage.removeItem('pos_products');
    localStorage.setItem('pos_data_version', DATA_VERSION);
  }
  const savedProducts = JSON.parse(localStorage.getItem('pos_products') || 'null');
  const isValid = savedProducts && savedProducts.length > 0 &&
    savedProducts.every(p => typeof p.price === 'number' && !isNaN(p.price));

  products = isValid ? savedProducts : defaultProducts;
  cart = JSON.parse(localStorage.getItem('pos_cart') || '[]'); // Load pending cart
  salesHistory = JSON.parse(localStorage.getItem('pos_sales') || '[]');
  orderCounter = parseInt(localStorage.getItem('pos_order_counter') || '1');
  heldOrders = JSON.parse(localStorage.getItem('pos_held') || '[]');

  updateDate();
  renderProducts();
  renderCart();
  recalculate(); // Recalculate totals for restored cart
  setupSearch();
  setupKeyboard();
}

function updateDate() {
  const now = new Date();
  document.getElementById('currentDate').textContent =
    now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function saveData() {
  localStorage.setItem('pos_products', JSON.stringify(products));
  localStorage.setItem('pos_cart', JSON.stringify(cart)); // Save pending cart
  localStorage.setItem('pos_sales', JSON.stringify(salesHistory));
  localStorage.setItem('pos_order_counter', orderCounter);
  localStorage.setItem('pos_held', JSON.stringify(heldOrders));
}

// ========== PRODUCTS ==========
function renderProducts(filtered = null) {
  const grid = document.getElementById('productsGrid');
  const list = filtered !== null ? filtered : products.filter(p =>
    currentCategory === 'all' || p.category === currentCategory
  );

  if (list.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:60px;color:var(--text-3)">
      <div style="font-size:3rem;opacity:0.3">🔍</div>
      <p>No products found</p>
    </div>`;
    return;
  }

  grid.innerHTML = list.map(p => {
    const stockClass = p.stock === 0 ? 'out' : p.stock <= 5 ? 'low' : '';
    const stockText = p.stock === 0 ? 'Out of stock' : p.stock <= 5 ? `Only ${p.stock} left!` : `${p.stock} in stock`;
    return `<div class="product-card${p.stock === 0 ? ' out-of-stock' : ''}" 
        id="pc-${p.id}"
        onclick="addToCart(${p.id})"
        title="${p.name} – LKR ${p.price}">
      <div class="pc-emoji">${p.emoji || '🛍'}</div>
      <div class="pc-name">${p.name}</div>
      <div class="pc-price">LKR ${p.price.toFixed(2)}</div>
      <div class="pc-stock ${stockClass}">${stockText}</div>
    </div>`;
  }).join('');
}

function filterCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.cat-btn').forEach(b => {
    const isActive = b.dataset.cat === cat;
    b.classList.toggle('active', isActive);
    if (isActive) b.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  });
  renderProducts();
}

function setupSearch() {
  const input = document.getElementById('searchInput');
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { renderProducts(); return; }
    const filtered = products.filter(p =>
      p.name.toLowerCase().includes(q) || (p.barcode && p.barcode.includes(q)) || p.category.includes(q)
    );
    renderProducts(filtered);
  });
}

// ========== CART ==========
function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  if (product.stock === 0) { showToast('Out of stock!', 'error'); return; }

  const existing = cart.find(i => i.id === id);
  if (existing) {
    if (existing.qty >= product.stock) { showToast('Not enough stock!', 'warning'); return; }
    existing.qty++;
  } else {
    cart.push({ id, name: product.name, price: product.price, originalPrice: product.price, emoji: product.emoji || '🛍', qty: 1 });
  }

  pulseCard(id);
  renderCart();
  recalculate();
  saveData(); // Save cart state on every change
  
  const container = document.getElementById('cartItems');
  if (container) setTimeout(() => { container.scrollTop = container.scrollHeight; }, 50);
}

function pulseCard(id) {
  const card = document.getElementById(`pc-${id}`);
  if (!card) return;
  card.style.transform = 'scale(0.95)';
  card.style.borderColor = 'var(--accent)';
  setTimeout(() => { card.style.transform = ''; card.style.borderColor = ''; }, 180);
}

function updateItemPriceLive(id, newPrice) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.price = parseFloat(newPrice) || 0;
  const row = document.getElementById(`ci-${id}`);
  if (row) {
    const totalEl = row.querySelector('.ci-total');
    if (totalEl) totalEl.textContent = `LKR ${(item.price * item.qty).toFixed(2)}`;
  }
  recalculate();
  saveData(); // Persist live price change
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  const product = products.find(p => p.id === id);
  item.qty += delta;
  if (item.qty > (product ? product.stock : 999)) { item.qty = product.stock; showToast('Max stock reached!', 'warning'); }
  if (item.qty <= 0) removeFromCart(id);
  else { renderCart(); recalculate(); saveData(); }
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  renderCart();
  recalculate();
  saveData(); // Save cart state
}

function clearCart() {
  cart = [];
  document.getElementById('discountInput').value = '';
  document.getElementById('cashTendered').value = '';
  document.getElementById('changeLabel').textContent = '';
  renderCart();
  recalculate();
  saveData(); // Essential: Clear the saved cart as well
}

function renderCart() {
  const container = document.getElementById('cartItems');
  const empty = document.getElementById('cartEmpty');
  if (cart.length === 0) {
    empty.style.display = 'flex';
    container.querySelectorAll('.cart-item').forEach(el => el.remove());
    return;
  }
  empty.style.display = 'none';
  container.querySelectorAll('.cart-item').forEach(el => el.remove());

  cart.forEach(item => {
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.id = `ci-${item.id}`;
    const discPercent = item.price < item.originalPrice ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100) : 0;
    div.innerHTML = `
      <div class="ci-emoji">${item.emoji}</div>
      <div class="ci-info">
        <div class="ci-name">${item.name}</div>
        <div class="ci-price-wrap">
          LKR <input type="number" class="ci-price-edit" value="${item.price}" oninput="updateItemPriceLive(${item.id}, this.value)" onblur="renderCart()"> each
          ${discPercent > 0 ? `<span class="ci-orig-strike">LKR ${item.originalPrice}</span><span class="ci-disc-badge">-${discPercent}%</span>` : ''}
        </div>
      </div>
      <div class="ci-controls">
        <button class="ci-qty-btn" onclick="changeQty(${item.id},-1)">−</button>
        <span class="ci-qty">${item.qty}</span>
        <button class="ci-qty-btn" onclick="changeQty(${item.id},1)">+</button>
      </div>
      <div class="ci-total">LKR ${(item.price * item.qty).toFixed(2)}</div>
      <button class="ci-remove" onclick="removeFromCart(${item.id})">✕</button>
    `;
    container.appendChild(div);
  });
}

function recalculate() {
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discountVal = parseFloat(document.getElementById('discountInput').value) || 0;
  let discountAmount = discountIsPercent ? subtotal * (Math.min(discountVal, 100) / 100) : Math.min(discountVal, subtotal);
  const total = subtotal - discountAmount;

  document.getElementById('subtotal').textContent = `LKR ${subtotal.toFixed(2)}`;
  document.getElementById('grandTotal').textContent = `LKR ${total.toFixed(2)}`;
  document.getElementById('chargeTotalDisplay').textContent = total.toFixed(2);
  const discountLine = document.getElementById('discountLine');
  if (discountAmount > 0) {
    discountLine.style.display = 'flex';
    document.getElementById('discountAmount').textContent = `−LKR ${discountAmount.toFixed(2)}`;
  } else discountLine.style.display = 'none';
  calcChange();
}

function calcChange() {
  const tendered = parseFloat(document.getElementById('cashTendered').value) || 0;
  const changeLabel = document.getElementById('changeLabel');
  const totalText = document.getElementById('grandTotal').textContent;
  const total = parseFloat(totalText.replace(/[^\d.]/g, '')) || 0;

  if (tendered >= total && total > 0) {
    const change = tendered - total;
    changeLabel.innerHTML = `<span>Change to Return:</span> <b>LKR ${change.toFixed(2)}</b>`;
    changeLabel.style.color = '#4ade80';
    changeLabel.style.display = 'flex';
  } else if (tendered > 0 && tendered < total) {
    const due = total - tendered;
    changeLabel.innerHTML = `<span>Short Balance:</span> <b>LKR ${due.toFixed(2)}</b>`;
    changeLabel.style.color = '#f87171';
    changeLabel.style.display = 'flex';
  } else {
    changeLabel.style.display = 'none';
    changeLabel.textContent = '';
  }
}

function toggleDiscountType() {
  discountIsPercent = !discountIsPercent;
  document.getElementById('discountType').textContent = discountIsPercent ? '%' : 'LKR';
  recalculate();
}

function selectPayment(method) {
  selectedPayment = method;
  document.querySelectorAll('.pay-btn').forEach(b => b.classList.toggle('active', b.dataset.method === method));
  document.getElementById('cashInputRow').style.display = method === 'cash' ? 'block' : 'none';
}

function processPayment() {
  if (cart.length === 0) { showToast('Cart is empty!', 'error'); return; }
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discountVal = parseFloat(document.getElementById('discountInput').value) || 0;
  let discountAmount = discountIsPercent ? subtotal * (discountVal / 100) : Math.min(discountVal, subtotal);
  const total = subtotal - discountAmount;

  if (selectedPayment === 'cash') {
    const tendered = parseFloat(document.getElementById('cashTendered').value) || 0;
    if (tendered < total) { showToast('Insufficient cash!', 'error'); return; }
  }

  cart.forEach(item => {
    const p = products.find(p => p.id === item.id);
    if (p) p.stock = Math.max(0, p.stock - item.qty);
  });

  const saleRecord = {
    id: `INV-${String(orderCounter).padStart(5, '0')}`,
    date: new Date().toISOString(),
    items: [...cart],
    subtotal, discountAmount, total,
    payment: selectedPayment,
    customer: document.getElementById('customerSelect').value || 'Walk-in',
    cashTendered: selectedPayment === 'cash' ? parseFloat(document.getElementById('cashTendered').value) : total
  };

  salesHistory.unshift(saleRecord);
  orderCounter++;
  saveData();
  renderProducts();
  openReceipt(saleRecord);
  clearCart();
  showToast('Payment successful! 🎉', 'success');
}

// ========== RECEIPT ==========
function openReceipt(sale) {
  lastSale = sale;
  // Header
  document.getElementById('receiptStoreName').textContent = document.getElementById('storeName').textContent;
  document.getElementById('receiptDate').innerHTML = `<b>Date:</b> ${new Date(sale.date).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}`;
  document.getElementById('receiptNo').innerHTML = `<b>Invoice #:</b> ${sale.id}`;

  // Items
  const tbody = document.getElementById('receiptBody');
  tbody.innerHTML = sale.items.map(item => {
    const itemDiscPercent = item.price < item.originalPrice ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100) : 0;
    return `
      <tr>
        <td class="col-item">
          <span class="rb-item-emoji">${item.emoji}</span>
          <span class="rb-item-name">
            ${item.name}
            ${itemDiscPercent > 0 ? `<span class="rb-item-disc">(${itemDiscPercent}% Off)</span>` : ''}
          </span>
        </td>
        <td class="col-qty">${item.qty}</td>
        <td class="col-rate">
          ${itemDiscPercent > 0 ? `<span class="rb-orig-price">LKR ${item.originalPrice.toFixed(2)}</span>` : ''}
          LKR ${item.price.toFixed(2)}
        </td>
        <td class="col-amt">LKR ${(item.price * item.qty).toFixed(2)}</td>
      </tr>`;
  }).join('');

  // Totals
  const totalsEl = document.getElementById('receiptTotals');
  let totalsHtml = `<div class="rb-row"><span>Subtotal</span><span>LKR ${sale.subtotal.toFixed(2)}</span></div>`;
  if (sale.discountAmount > 0) {
    totalsHtml += `<div class="rb-row discount"><span>Discount</span><span>−LKR ${sale.discountAmount.toFixed(2)}</span></div>`;
  }
  totalsHtml += `
    <div class="rb-grand">
      <span class="rb-grand-label">TOTAL AMOUNT</span>
      <span class="rb-grand-value">LKR ${sale.total.toFixed(2)}</span>
    </div>`;
  totalsEl.innerHTML = totalsHtml;

  // Payment
  const change = sale.cashTendered - sale.total;
  const payEl = document.getElementById('receiptPayment');
  payEl.innerHTML = `
    <div class="rb-pay-row"><span>Method</span><span><span class="rb-pay-method">${sale.payment}</span></span></div>
    <div class="rb-pay-row"><span>Customer</span><span>${sale.customer}</span></div>
    ${sale.payment === 'cash' ? `
      <div class="rb-pay-row"><span>Cash Given</span><span>LKR ${sale.cashTendered.toFixed(2)}</span></div>
      <div class="rb-pay-row"><span>Change</span><span>LKR ${Math.max(0, change).toFixed(2)}</span></div>
    ` : ''}
  `;

  // Decorative barcode
  const barcodeEl = document.getElementById('receiptBarcode');
  const pattern = [3,1,2,1,3,2,1,2,1,3,1,2,3,1,1,2,3,1,2,1,1,3,2,1,2,1,3,1,2,1,3];
  barcodeEl.innerHTML = pattern.map(w => `<span style="width:${w}px"></span>`).join('');

  document.getElementById('receiptModal').style.display = 'flex';
}

function closeReceipt() { document.getElementById('receiptModal').style.display = 'none'; }

async function printReceipt() {
  const el = document.getElementById('receiptContent');
  const actions = document.querySelector('.receipt-actions');
  if (actions) actions.style.display = 'none';
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff' });
  const imgData = canvas.toDataURL('image/png');
  const win = window.open('', '_blank');
  win.document.write(`<html><body style="margin:0;display:flex;justify-content:center"><img src="${imgData}" style="max-width:100%"></body></html>`);
  win.document.close();
  setTimeout(() => { win.print(); if (actions) actions.style.display = 'flex'; }, 500);
}

function sendReceiptToWhatsApp() {
  if (!lastSale) { showToast('No sale data found!', 'error'); return; }
  
  const receiptNo = lastSale.id;
  const total = `LKR ${lastSale.total.toFixed(2)}`;
  const store = document.getElementById('receiptStoreName').textContent;
  
  const phone = prompt("Enter customer's WhatsApp number (e.g. 94771234567):", "");
  if (!phone) return;
  
  const cleanPhone = phone.replace(/\D/g, '');
  const itemsText = lastSale.items.map(i => `*${i.qty} x ${i.name}* (LKR ${i.price.toFixed(2)})`).join('%0A');
  
  const msg = `Hi,%0A%0AHere is your bill from *${store}*%0A%0A*Invoice:* ${receiptNo}%0A%0A*Items:*%0A${itemsText}%0A%0A*TOTAL:* ${total}%0A%0AThank you for shopping! 📚`;
  
  window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
}

async function saveReceiptAsImage() {
  const el = document.getElementById('receiptContent');
  const actions = document.querySelector('.receipt-actions');
  if (actions) actions.style.display = 'none';
  const canvas = await html2canvas(el, { scale: 3, backgroundColor: '#ffffff' });
  const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = 'Invoice.png'; a.click();
  if (actions) actions.style.display = 'flex';
}

async function saveReceiptAsPDF() {
  const el = document.getElementById('receiptContent');
  const actions = document.querySelector('.receipt-actions');
  if (actions) actions.style.display = 'none';
  const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff' });
  const imgData = canvas.toDataURL('image/png');
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF('p', 'mm', 'a4');
  pdf.addImage(imgData, 'PNG', 10, 10, 190, 0);
  pdf.save('Invoice.pdf');
  if (actions) actions.style.display = 'flex';
}

function closeModal(e) {
  if (e.target.classList.contains('modal-overlay')) e.target.style.display = 'none';
}

function openAddProduct() {
  editingProductId = null;
  document.getElementById('addModalTitle').textContent = 'Add New Product';
  document.getElementById('saveProductBtn').textContent = 'Save Product';
  ['pName', 'pPrice', 'pStock', 'pBarcode', 'pEmoji'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('pCategory').value = 'school';
  document.getElementById('addProductModal').style.display = 'flex';
  document.getElementById('inventoryModal').style.display = 'none';
}

function closeAddProduct() {
  document.getElementById('addProductModal').style.display = 'none';
}

function editProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  editingProductId = id;
  document.getElementById('addModalTitle').textContent = 'Edit Product';
  document.getElementById('saveProductBtn').textContent = 'Update Product';
  document.getElementById('pName').value = p.name;
  document.getElementById('pPrice').value = p.price;
  document.getElementById('pStock').value = p.stock;
  document.getElementById('pBarcode').value = p.barcode || '';
  document.getElementById('pEmoji').value = p.emoji || '';
  document.getElementById('pCategory').value = p.category;
  document.getElementById('addProductModal').style.display = 'flex';
  document.getElementById('inventoryModal').style.display = 'none';
}

function saveProduct() {
  const name = document.getElementById('pName').value.trim();
  const price = parseFloat(document.getElementById('pPrice').value);
  const stock = parseInt(document.getElementById('pStock').value) || 0;
  const barcode = document.getElementById('pBarcode').value.trim();
  const emoji = document.getElementById('pEmoji').value.trim();
  const category = document.getElementById('pCategory').value;

  if (!name) { showToast('Name is required!', 'error'); return; }
  if (isNaN(price) || price < 0) { showToast('Valid price required!', 'error'); return; }

  if (editingProductId !== null) {
    const idx = products.findIndex(p => p.id === editingProductId);
    if (idx >= 0) products[idx] = { ...products[idx], name, price, stock, barcode, emoji, category };
    showToast('Updated!', 'success');
  } else {
    products.push({ id: Date.now(), name, price, stock, barcode, emoji: emoji || '📚', category });
    showToast('Added!', 'success');
  }
  saveData(); renderProducts(); closeAddProduct();
  if (document.getElementById('inventoryModal').style.display !== 'none') renderInventory();
}

function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  products = products.filter(p => p.id !== id);
  cart = cart.filter(i => i.id !== id);
  saveData(); renderProducts(); renderCart(); renderInventory();
  showToast('Product deleted', 'warning');
}

function openInventory() { renderInventory(); document.getElementById('inventoryModal').style.display = 'flex'; }
function closeInventory() { document.getElementById('inventoryModal').style.display = 'none'; }

function renderInventory() {
  const q = (document.getElementById('invSearch')?.value || '').toLowerCase().trim();
  const list = q ? products.filter(p => p.name.toLowerCase().includes(q) || p.category.includes(q)) : products;
  const tbody = document.getElementById('inventoryBody');
  tbody.innerHTML = list.map(p => {
    const stockClass = p.stock === 0 ? 'stock-out' : p.stock <= 5 ? 'stock-low' : 'stock-ok';
    const tagClass = p.stock === 0 ? 'out' : p.stock <= 5 ? 'low' : '';
    return `<tr>
      <td><span style="font-size:1.4rem">${p.emoji || '📚'}</span></td>
      <td><strong>${p.name}</strong>${p.barcode ? `<br><small style="opacity:0.6">SKU: ${p.barcode}</small>` : ''}</td>
      <td><span class="badge ${p.category}">${p.category}</span></td>
      <td style="color:var(--accent);font-weight:700">LKR ${p.price.toFixed(2)}</td>
      <td><span class="stock-badge ${stockClass}">${p.stock}</span></td>
      <td>
        <button class="inv-action-btn" onclick="editProduct(${p.id})">✏ Edit</button>
        <button class="inv-action-btn del" onclick="deleteProduct(${p.id})">🗑 Delete</button>
      </td>
    </tr>`;
  }).join('');
}

function downloadDataBackup() {
  const data = { products, salesHistory, orderCounter, version: DATA_VERSION };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Backup.json'; a.click();
}

function setupKeyboard() {
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) processPayment();
  });
}

function showToast(msg, type) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  setTimeout(() => toast.className = 'toast', 2500);
}

init();
