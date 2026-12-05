const defaultProducts = [
  { id: 1, name: "Organic Farm Tomatoes (1 kg)", vendor: "Sharma Fresh Mart", category: "Groceries", price: 45, stock: 25, emoji: "🍅", reviews: [{ name: "Rahul", rating: 5, comment: "Very fresh and delivered quickly!" }] },
  { id: 2, name: "Cotton Handloom Bedsheet", vendor: "Punjab Looms & Co.", category: "Handloom", price: 650, stock: 12, emoji: "🛏️", reviews: [] },
  { id: 3, name: "Fresh Whole Wheat Bread", vendor: "Bhatia Local Bakery", category: "Bakery", price: 55, stock: 18, emoji: "🍞", reviews: [] },
  { id: 4, name: "Desi Cow Ghee (500 ml)", vendor: "Verma Dairy Farm", category: "Dairy", price: 420, stock: 8, emoji: "🧈", reviews: [] },
  { id: 5, name: "Farm Fresh Tomatoes (1 kg)", vendor: "Kisan Sabzi Bhandar", category: "Groceries", price: 40, stock: 30, emoji: "🍅", reviews: [] },
  { id: 6, name: "Handmade Woolen Shawl", vendor: "Punjab Looms & Co.", category: "Handloom", price: 890, stock: 5, emoji: "🧣", reviews: [] }
];

let products = JSON.parse(localStorage.getItem('lb_products')) || defaultProducts;
let cart = JSON.parse(localStorage.getItem('lb_cart')) || [];
let orders = JSON.parse(localStorage.getItem('lb_orders')) || [];

function saveData() {
  localStorage.setItem('lb_products', JSON.stringify(products));
  localStorage.setItem('lb_cart', JSON.stringify(cart));
  localStorage.setItem('lb_orders', JSON.stringify(orders));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function switchView(viewName, btn) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('view-' + viewName).classList.add('active');
  btn.classList.add('active');
  renderAll();
}

function renderProducts() {
  const search = document.getElementById('search-input').value.toLowerCase();
  const cat = document.getElementById('category-filter').value;
  const sort = document.getElementById('sort-filter').value;

  let filtered = products.filter(p =>
    (cat === 'All' || p.category === cat) &&
    (p.name.toLowerCase().includes(search) || p.vendor.toLowerCase().includes(search))
  );

  if (sort === 'low-high') filtered.sort((a, b) => a.price - b.price);
  if (sort === 'high-low') filtered.sort((a, b) => b.price - a.price);

  const grid = document.getElementById('product-grid');
  grid.innerHTML = filtered.map(p => `
    <div class="card">
      <div>
        <span class="badge">${p.category}</span>
        <div class="product-emoji">${p.emoji || '🛍️'}</div>
        <h3>${p.name}</h3>
        <p class="vendor-name">Sold by: <strong>${p.vendor}</strong></p>
        <div class="price-row">
          <span class="price">₹${p.price}</span>
          <span class="stock ${p.stock < 5 ? 'low' : ''}">${p.stock > 0 ? p.stock + ' in stock' : 'Out of stock'}</span>
        </div>
      </div>
      <div class="card-actions">
        <button class="btn btn-primary" ${p.stock === 0 ? 'disabled' : ''} onclick="addToCart(${p.id})">Add to Cart</button>
        <button class="btn btn-outline" onclick="openReviews(${p.id})">Reviews (${p.reviews.length})</button>
      </div>
    </div>
  `).join('') || '<p>No products found.</p>';
}

function addToCart(id) {
  const prod = products.find(p => p.id === id);
  if (!prod || prod.stock <= 0) return;
  const existing = cart.find(c => c.id === id);
  if (existing) {
    if (existing.qty < prod.stock) existing.qty++;
    else return showToast('Max available stock reached!');
  } else {
    cart.push({ id: prod.id, name: prod.name, price: prod.price, qty: 1 });
  }
  saveData();
  updateCartBadge();
  showToast(`Added "${prod.name}" to cart`);
}

function updateCartBadge() {
  document.getElementById('cart-count').textContent = cart.reduce((s, i) => s + i.qty, 0);
}

function openCart() {
  const wrap = document.getElementById('cart-items');
  wrap.innerHTML = cart.length === 0
    ? '<p style="color:var(--muted);">Your cart is empty.</p>'
    : cart.map((item, idx) => `
      <div class="cart-item">
        <div><strong>${item.name}</strong><br/><small>₹${item.price} × ${item.qty}</small></div>
        <div>
          <button class="btn btn-outline" onclick="changeQty(${idx}, -1)">-</button>
          <button class="btn btn-outline" onclick="changeQty(${idx}, 1)">+</button>
        </div>
      </div>
    `).join('');

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById('cart-total').textContent = '₹' + total;
  document.getElementById('cart-modal').classList.add('open');
}

function changeQty(idx, delta) {
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveData();
  updateCartBadge();
  openCart();
}

function placeOrder() {
  if (cart.length === 0) return showToast('Cart is empty!');
  const custName = document.getElementById('cust-name').value.trim() || 'Guest Customer';
  const payMethod = document.getElementById('pay-method').value;
  const promo = document.getElementById('promo-code').value.trim().toUpperCase();

  let total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  if (promo === 'LOCAL10') total = Math.round(total * 0.9);

  cart.forEach(item => {
    const p = products.find(prod => prod.id === item.id);
    if (p) p.stock = Math.max(0, p.stock - item.qty);
  });

  orders.unshift({
    id: 'ORD-' + Math.floor(1000 + Math.random() * 9000),
    customer: custName,
    items: cart.map(i => `${i.name} (x${i.qty})`).join(', '),
    payment: payMethod,
    total,
    status: 'Placed'
  });

  cart = [];
  saveData();
  closeModal('cart-modal');
  renderAll();
  showToast('Order placed successfully!');
}

function addProduct(e) {
  e.preventDefault();
  products.unshift({
    id: Date.now(),
    name: document.getElementById('p-name').value.trim(),
    vendor: document.getElementById('p-vendor').value.trim(),
    category: document.getElementById('p-category').value,
    price: Number(document.getElementById('p-price').value),
    stock: Number(document.getElementById('p-stock').value),
    emoji: document.getElementById('p-emoji').value.trim() || '🛍️',
    reviews: []
  });
  e.target.reset();
  saveData();
  renderAll();
  showToast('New product added to store!');
}

function restockProduct(id) {
  const p = products.find(x => x.id === id);
  if (p) { p.stock += 10; saveData(); renderAll(); showToast('Added +10 stock'); }
}

function deleteProduct(id) {
  products = products.filter(x => x.id !== id);
  saveData();
  renderAll();
  showToast('Product removed');
}

function updateOrderStatus(orderId, newStatus) {
  const o = orders.find(x => x.id === orderId);
  if (o) { o.status = newStatus; saveData(); renderAll(); showToast(`Order ${orderId} marked as ${newStatus}`); }
}

function openReviews(id) {
  const p = products.find(x => x.id === id);
  document.getElementById('review-title').textContent = `Reviews — ${p.name}`;
  document.getElementById('review-product-id').value = id;
  document.getElementById('review-list').innerHTML = p.reviews.length
    ? p.reviews.map(r => `<div style="padding:0.5rem 0; border-bottom:1px solid var(--border);"><strong>${r.name}</strong> (${'⭐'.repeat(r.rating)})<p style="font-size:0.9rem; color:var(--muted);">${r.comment}</p></div>`).join('')
    : '<p style="color:var(--muted);">No reviews yet. Be the first!</p>';
  document.getElementById('review-modal').classList.add('open');
}

function submitReview(e) {
  e.preventDefault();
  const id = Number(document.getElementById('review-product-id').value);
  const p = products.find(x => x.id === id);
  p.reviews.push({
    name: document.getElementById('reviewer-name').value.trim(),
    rating: Number(document.getElementById('review-rating').value),
    comment: document.getElementById('review-comment').value.trim()
  });
  e.target.reset();
  saveData();
  openReviews(id);
  renderProducts();
  showToast('Review submitted!');
}

function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function renderDashboards() {
  document.getElementById('customer-orders-body').innerHTML = orders.length
    ? orders.map(o => `<tr><td><strong>${o.id}</strong></td><td>${o.items}</td><td>${o.payment}</td><td>₹${o.total}</td><td><span class="status-pill ${o.status}">${o.status}</span></td></tr>`).join('')
    : '<tr><td colspan="5">No orders placed yet.</td></tr>';

  document.getElementById('vendor-inventory-body').innerHTML = products.map(p => `
    <tr>
      <td>${p.emoji} ${p.name}</td>
      <td>${p.vendor}</td>
      <td>₹${p.price}</td>
      <td>${p.stock}</td>
      <td>
        <button class="btn btn-outline" onclick="restockProduct(${p.id})">+10 Stock</button>
        <button class="btn btn-danger" onclick="deleteProduct(${p.id})">Delete</button>
      </td>
    </tr>
  `).join('');

  document.getElementById('vendor-orders-body').innerHTML = orders.length
    ? orders.map(o => `
      <tr>
        <td><strong>${o.id}</strong></td>
        <td>${o.customer}</td>
        <td>₹${o.total}</td>
        <td><span class="status-pill ${o.status}">${o.status}</span></td>
        <td>
          <select onchange="updateOrderStatus('${o.id}', this.value)" style="padding:0.35rem; border-radius:6px;">
            <option ${o.status==='Placed'?'selected':''}>Placed</option>
            <option ${o.status==='Packed'?'selected':''}>Packed</option>
            <option ${o.status==='Out for Delivery'?'selected':''}>Out for Delivery</option>
            <option ${o.status==='Delivered'?'selected':''}>Delivered</option>
          </select>
        </td>
      </tr>
    `).join('')
    : '<tr><td colspan="5">No incoming orders yet.</td></tr>';

  const vendorMap = {};
  products.forEach(p => vendorMap[p.vendor] = (vendorMap[p.vendor] || 0) + 1);
  const totalRev = orders.reduce((s, o) => s + o.total, 0);

  document.getElementById('stat-products').textContent = products.length;
  document.getElementById('stat-vendors').textContent = Object.keys(vendorMap).length;
  document.getElementById('stat-orders').textContent = orders.length;
  document.getElementById('stat-revenue').textContent = '₹' + totalRev;

  document.getElementById('admin-vendors-body').innerHTML = Object.entries(vendorMap).map(([v, count]) => `
    <tr><td><strong>${v}</strong></td><td>${count}</td><td><span class="status-pill Delivered">Verified</span></td></tr>
  `).join('');
}

function renderAll() {
  renderProducts();
  updateCartBadge();
  renderDashboards();
}

renderAll();