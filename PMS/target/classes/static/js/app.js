/* PMS - Product Management System | Vanilla JS front end for /api/v1/products */
(() => {
  'use strict';

  const API = '/api/v1/products';

  /* ---------- Small helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const inr0 = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat('en-IN');
  const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

  class ApiError extends Error {
    constructor(status, body) {
      super((body && body.message) || 'Request failed (' + status + ')');
      this.status = status;
      this.body = body;
    }
  }

  /** fetch wrapper: JSON in/out, 204 handled safely, errors become ApiError */
  async function api(path, options = {}) {
    let res;
    try {
      res = await fetch(API + path, { headers: { 'Content-Type': 'application/json' }, ...options });
    } catch (e) {
      throw new Error('Cannot reach the server. Check your connection and try again.');
    }
    if (res.status === 204) return null;
    let body = null;
    try { body = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) throw new ApiError(res.status, body);
    return body;
  }

  function toast(message, type = 'success') {
    const icon = type === 'success' ? 'check-circle-fill' : 'exclamation-triangle-fill';
    const el = document.createElement('div');
    el.className = 'toast align-items-center text-bg-' + (type === 'success' ? 'success' : 'danger');
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="d-flex"><div class="toast-body"><i class="bi bi-' + icon + '"></i><span>' + esc(message) +
      '</span></div><button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>';
    $('#toasts').appendChild(el);
    const t = new bootstrap.Toast(el, { delay: type === 'success' ? 2800 : 5000 });
    el.addEventListener('hidden.bs.toast', () => el.remove());
    t.show();
  }

  /* ---------- State ---------- */
  const state = {
    products: [],
    summary: null,
    topStock: [],
    view: 'dashboard',
    report: null,          // { type, value } while a report filter is active
    reportList: null,      // result of the active report
    query: '',
    sort: { key: null, dir: 'asc' },
    page: 1,
    pageSize: 10,
    updateId: null,        // product chosen on the Update page
    deleteId: null,        // product chosen on the Delete page
    metric: 'units'
  };
  const VIEWS = ['dashboard', 'products', 'add', 'update', 'delete', 'reports'];

  /* ---------- Category look & feel ---------- */
  const GRADIENTS = [
    'linear-gradient(135deg,#7b5cf2,#3d20bf)', 'linear-gradient(135deg,#a78bfa,#6d4be0)',
    'linear-gradient(135deg,#6a7bf2,#3a3fc9)', 'linear-gradient(135deg,#c084fc,#7c3aed)',
    'linear-gradient(135deg,#f59ec2,#a855d8)', 'linear-gradient(135deg,#60a5fa,#4a2bd8)'
  ];
  const hash = (s) => [...String(s).toLowerCase()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const gradientFor = (cat) => GRADIENTS[hash(cat) % GRADIENTS.length];
  function iconFor(cat) {
    const c = String(cat).toLowerCase();
    const map = [
      [/phone|mobile/, 'phone'], [/audio|head|music|speaker/, 'headphones'], [/laptop|computer|pc/, 'laptop'],
      [/electr|gadget/, 'cpu'], [/access/, 'plug'], [/furnit|chair|desk/, 'lamp'], [/home|kitchen|house/, 'house-heart'],
      [/stationer|book|office/, 'journal-text'], [/cloth|fashion|wear|apparel/, 'bag'], [/food|grocer|snack|drink/, 'basket'],
      [/sport|fitness|gym/, 'trophy'], [/toy|game|kid/, 'controller'], [/beauty|care|health/, 'heart-pulse']
    ];
    const hit = map.find(([re]) => re.test(c));
    return 'bi-' + (hit ? hit[1] : 'box-seam');
  }

  const STATUS = {
    IN_STOCK: { label: 'In stock', cls: 'pill-ok' },
    LOW_STOCK: { label: 'Low stock', cls: 'pill-warn' },
    OUT_OF_STOCK: { label: 'Out of stock', cls: 'pill-off' }
  };
  const statusPill = (p) => {
    const s = STATUS[p.stockStatus] || STATUS.IN_STOCK;
    return '<span class="pill ' + s.cls + '">' + s.label + '</span>';
  };

  /* ---------- Data loading ---------- */
  async function loadAll() {
    try {
      const [products, summary, top] = await Promise.all([
        api(''), api('/reports/summary'), api('/reports/top-stock?' + new URLSearchParams({ limit: 4 }))
      ]);
      state.products = products;
      state.summary = summary;
      state.topStock = top;
      if (state.report) await runReport(state.report.type, state.report.value, true);
      renderAll();
    } catch (e) {
      toast(e.message, 'error');
      renderAll();
    }
  }

  /* ---------- Reports (filters) ---------- */
  async function runReport(type, value, silent = false) {
    let params;
    if (type === 'price') params = new URLSearchParams({ minPrice: value });
    else if (type === 'category') params = new URLSearchParams({ category: value });
    else if (type === 'top-stock') params = new URLSearchParams({ limit: value });
    else return;
    try {
      state.reportList = await api('/reports/' + type + '?' + params);
      state.report = { type, value };
      state.sort = { key: null, dir: 'asc' };
      state.page = 1;
      if (!silent) renderProducts();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function clearReport() {
    state.report = null;
    state.reportList = null;
    state.page = 1;
    $('#rbPrice').value = '';
    $('#rbCategory').value = '';
    renderProducts();
  }

  /* ---------- Navigation ---------- */
  function navigate(view, push = true) {
    if (!VIEWS.includes(view)) view = 'dashboard';
    state.view = view;
    $$('.view').forEach((v) => { v.hidden = v.id !== 'view-' + view; });
    $$('.nav-x').forEach((a) => a.classList.toggle('active', a.dataset.view === view));
    if (push && !(history.state && history.state.view === view)) history.pushState({ view }, '', location.pathname);
    closeMenu();
    renderAll();
    window.scrollTo({ top: 0 });
  }
  const openMenu = () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('show'); };
  const closeMenu = () => { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show'); };

  /* ---------- Rendering ---------- */
  function renderAll() {
    renderShell();
    if (state.view === 'dashboard') renderDashboard();
    if (state.view === 'products') renderProducts();
    if (state.view === 'update') renderUpdate();
    if (state.view === 'delete') renderDelete();
    if (state.view === 'reports') renderReports();
  }

  function optionsHtml(items, placeholder, selected) {
    return '<option value="">' + esc(placeholder) + '</option>' + items.map((it) =>
      '<option value="' + esc(it.value) + '"' + (String(it.value) === String(selected) ? ' selected' : '') + '>' + esc(it.label) + '</option>').join('');
  }

  function renderShell() {
    const s = state.summary;
    // category lists for the report dropdowns and the forms' datalist
    const cats = s ? s.categories.map((c) => c.category) : [];
    const catItems = cats.map((c) => ({ value: c, label: c }));
    const sel = $('#rbCategory');
    const keep = sel.value;
    sel.innerHTML = '<option value="">Choose...</option>' + cats.map((c) => '<option>' + esc(c) + '</option>').join('');
    if (cats.includes(keep)) sel.value = keep;
    $('#categoryList').innerHTML = cats.map((c) => '<option value="' + esc(c) + '"></option>').join('');
    const rc = $('#repCategory');
    const keepRc = rc.value;
    rc.innerHTML = optionsHtml(catItems, 'Select a category', cats.includes(keepRc) ? keepRc : '');
  }

  function statCard(icon, value, label, note, noteCls) {
    return '<div class="card-x stat"><div class="stat-icon"><i class="bi bi-' + icon + '"></i></div><div>' +
      '<div class="stat-value">' + value + '</div><div class="stat-label">' + label + '</div>' +
      '<span class="stat-note ' + (noteCls || '') + '">' + note + '</span></div></div>';
  }

  function statsHtml() {
    const s = state.summary;
    if (!s) return '';
    return statCard('box-seam', num.format(s.totalProducts), 'Total Products', s.categories.length + ' categories', 'neutral') +
      statCard('stack', num.format(s.totalUnits), 'Units in Stock', s.inStockCount + ' products in stock') +
      statCard('currency-rupee', inr0.format(s.inventoryValue), 'Inventory Value', 'Price x quantity', 'neutral') +
      statCard('exclamation-triangle-fill', num.format(s.lowStockCount + s.outOfStockCount), 'Need Restocking',
        s.outOfStockCount + ' out of stock', (s.lowStockCount + s.outOfStockCount) ? 'warn' : '');
  }

  /* ----- Dashboard ----- */
  function renderDashboard() {
    $('#stats').innerHTML = statsHtml();
    renderAreaChart();
    renderDonut();
    renderRecent();
    renderTopStock();
  }

  function niceMax(v) {
    if (v <= 0) return 10;
    const pow = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / pow;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
  }

  function renderAreaChart() {
    const box = $('#areaChart');
    const s = state.summary;
    if (!s || !s.categories.length) {
      box.innerHTML = '<p class="muted py-5 text-center">Add products to see stock by category.</p>';
      return;
    }
    const metric = state.metric;
    const cats = s.categories
      .map((c) => ({ name: c.category, v: metric === 'units' ? c.units : Number(c.value) }))
      .sort((a, b) => b.v - a.v).slice(0, 8);

    const W = 640, H = 270, L = 52, R = 22, T = 26, B = 40;
    const max = niceMax(Math.max(...cats.map((c) => c.v)));
    const x = (i) => cats.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (cats.length - 1);
    const y = (v) => T + (1 - v / max) * (H - T - B);
    const fmt = (v) => metric === 'units' ? compact.format(v) : '\u20B9' + compact.format(v);
    const pts = cats.map((c, i) => ({ x: x(i), y: y(c.v), ...c }));

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const gv = (max / 4) * i, gy = y(gv);
      grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '" stroke="rgba(74,43,216,.12)"/>' +
        '<text class="axis" x="' + (L - 10) + '" y="' + (gy + 4) + '" text-anchor="end">' + fmt(gv) + '</text>';
    }
    let line = 'M' + pts[0].x + ',' + pts[0].y;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], cx = (a.x + b.x) / 2;
      line += ' C' + cx + ',' + a.y + ' ' + cx + ',' + b.y + ' ' + b.x + ',' + b.y;
    }
    const base = y(0);
    const area = pts.length > 1 ? line + ' L' + pts[pts.length - 1].x + ',' + base + ' L' + pts[0].x + ',' + base + ' Z' : '';
    const labels = pts.map((p) => '<text class="axis" x="' + p.x + '" y="' + (H - 14) + '" text-anchor="middle">' +
      esc(p.name.length > 11 ? p.name.slice(0, 10) + '\u2026' : p.name) + '</text>').join('');
    const dots = pts.map((p) => '<circle cx="' + p.x + '" cy="' + p.y + '" r="5" fill="#4a2bd8" stroke="#fff" stroke-width="2"><title>' +
      esc(p.name) + ': ' + (metric === 'units' ? num.format(p.v) + ' units' : inr0.format(p.v)) + '</title></circle>').join('');

    const top = pts.reduce((m, p) => (p.v > m.v ? p : m), pts[0]);
    const tag = fmt(top.v);
    const tw = tag.length * 8 + 22;
    const tx = Math.min(Math.max(top.x, L + tw / 2), W - R - tw / 2);
    const bubble = '<g><rect x="' + (tx - tw / 2) + '" y="' + (top.y - 40) + '" width="' + tw + '" height="26" rx="13" fill="#4a2bd8"/>' +
      '<text x="' + tx + '" y="' + (top.y - 23) + '" text-anchor="middle" style="fill:#fff;font-weight:700">' + tag + '</text></g>';

    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Stock by category chart">' +
      '<defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6c4df0" stop-opacity=".38"/>' +
      '<stop offset="1" stop-color="#6c4df0" stop-opacity=".03"/></linearGradient></defs>' + grid +
      (area ? '<path d="' + area + '" fill="url(#areaFill)"/>' : '') +
      (pts.length > 1 ? '<path d="' + line + '" fill="none" stroke="#4a2bd8" stroke-width="2.5"/>' : '') +
      dots + bubble + labels + '</svg>';
  }

  function renderDonut() {
    const wrap = $('#donut');
    const s = state.summary;
    if (!s) { wrap.innerHTML = ''; return; }
    const total = s.totalProducts;
    const parts = [
      { label: 'In stock', n: s.inStockCount, color: '#4a2bd8' },
      { label: 'Low stock', n: s.lowStockCount, color: '#f08c1a' },
      { label: 'Out of stock', n: s.outOfStockCount, color: '#a39bb8' }
    ];
    const r = 62, C = 2 * Math.PI * r;
    let offset = 0, rings = '';
    if (total > 0) {
      parts.forEach((p) => {
        const len = (p.n / total) * C;
        if (len > 0) rings += '<circle cx="84" cy="84" r="' + r + '" fill="none" stroke="' + p.color + '" stroke-width="20" ' +
          'stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 84 84)"/>';
        offset += len;
      });
    }
    const pct = total ? Math.round((s.inStockCount / total) * 100) : 0;
    const legend = parts.map((p) => '<li><span class="dot" style="background:' + p.color + '"></span>' + p.label +
      '<b>' + (total ? Math.round((p.n / total) * 100) : 0) + '%</b></li>').join('');
    wrap.innerHTML = '<svg viewBox="0 0 168 168" role="img" aria-label="Stock status chart"><circle cx="84" cy="84" r="' + r +
      '" fill="none" stroke="#ece6ff" stroke-width="20"/>' + rings +
      '<text class="donut-center" x="84" y="88">' + pct + '%</text><text class="donut-sub" x="84" y="106">In stock</text></svg>' +
      '<ul class="legend">' + legend + '</ul>';
  }

  function renderRecent() {
    const items = state.products.slice(0, 4);
    $('#recent').innerHTML = items.length ? items.map((p) =>
      '<div class="p-card"><div class="p-tile" style="background:' + gradientFor(p.category) + '"><i class="bi ' + iconFor(p.category) + '"></i></div>' +
      '<div class="p-name" title="' + esc(p.productName) + '">' + esc(p.productName) + '</div>' +
      '<div class="p-meta">' + esc(p.category) + ' &middot; ' + inr0.format(p.price) + '</div>' +
      '<div class="p-foot">' + statusPill(p) +
      '<div class="dropdown"><button class="kebab" data-bs-toggle="dropdown" aria-label="Actions for ' + esc(p.productName) + '"><i class="bi bi-three-dots-vertical"></i></button>' +
      '<ul class="dropdown-menu dropdown-menu-end"><li><button class="dropdown-item" data-action="edit" data-id="' + p.productId + '"><i class="bi bi-pencil me-2"></i>Edit</button></li>' +
      '<li><button class="dropdown-item text-danger" data-action="delete" data-id="' + p.productId + '"><i class="bi bi-trash3 me-2"></i>Delete</button></li></ul></div></div></div>'
    ).join('') : '<p class="muted">No products yet. Use "Add Product" to create your first one.</p>';
  }

  function renderTopStock() {
    const items = state.topStock;
    const max = Math.max(1, ...items.map((p) => p.quantity));
    $('#topStock').innerHTML = items.length ? items.map((p) =>
      '<li class="top-item"><div class="row-top"><span>' + esc(p.productName) + '</span><span>' + num.format(p.quantity) + '</span></div>' +
      '<div class="bar"><i style="width:' + Math.max(3, (p.quantity / max) * 100) + '%"></i></div></li>'
    ).join('') : '<li class="muted">Nothing to show yet.</li>';
  }

  /* ----- Products table ----- */
  function currentRows() {
    let rows = (state.reportList ?? state.products).slice();
    const q = state.query.trim().toLowerCase();
    if (q) rows = rows.filter((p) => p.productName.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || String(p.productId) === q);
    const { key, dir } = state.sort;
    if (key) {
      rows.sort((a, b) => {
        const A = a[key], B = b[key];
        const cmp = typeof A === 'number' ? A - B : String(A).localeCompare(String(B), undefined, { sensitivity: 'base' });
        return dir === 'asc' ? cmp : -cmp;
      });
    }
    return rows;
  }

  function filterLabel() {
    const r = state.report;
    if (!r) return '';
    if (r.type === 'price') return 'Showing products priced at ' + inr.format(Number(r.value)) + ' or more';
    if (r.type === 'category') return 'Showing category: ' + r.value;
    if (r.type === 'top-stock') return 'Showing the top ' + r.value + ' products by stock';
    return '';
  }

  function rowHtml(p) {
    return '<tr><td class="muted">' + p.productId + '</td>' +
      '<td><div class="cell-product"><span class="mini-tile" style="background:' + gradientFor(p.category) + '"><i class="bi ' + iconFor(p.category) + '"></i></span>' + esc(p.productName) + '</div></td>' +
      '<td><span class="pill pill-cat">' + esc(p.category) + '</span></td>' +
      '<td class="text-end fw-semibold">' + inr.format(p.price) + '</td>' +
      '<td class="text-end fw-semibold">' + num.format(p.quantity) + '</td>' +
      '<td>' + statusPill(p) + '</td>' +
      '<td><div class="row-actions">' +
      '<button class="act edit" data-action="edit" data-id="' + p.productId + '" aria-label="Update ' + esc(p.productName) + '"><i class="bi bi-pencil-fill"></i></button>' +
      '<button class="act del" data-action="delete" data-id="' + p.productId + '" aria-label="Delete ' + esc(p.productName) + '"><i class="bi bi-trash3-fill"></i></button>' +
      '</div></td></tr>';
  }

  function renderProducts() {
    const rows = currentRows();
    const pages = Math.max(1, Math.ceil(rows.length / state.pageSize));
    state.page = Math.min(state.page, pages);
    const slice = rows.slice((state.page - 1) * state.pageSize, state.page * state.pageSize);

    const note = $('#filterNote');
    note.hidden = !state.report;
    note.innerHTML = state.report ? '<i class="bi bi-funnel-fill me-2"></i>' + esc(filterLabel()) : '';

    $$('#productTable th.sortable').forEach((th) => {
      const on = state.sort.key === th.dataset.sort;
      th.classList.toggle('sorted', on);
      th.dataset.arrow = on ? (state.sort.dir === 'asc' ? ' \u2191' : ' \u2193') : '';
      th.textContent = th.textContent.replace(/ [\u2191\u2193]$/, '') + th.dataset.arrow;
    });

    $('#productRows').innerHTML = slice.length ? slice.map(rowHtml).join('') : '<tr><td colspan="7" class="empty"><i class="bi bi-inboxes"></i>' +
      (state.products.length ? 'No products match your search or filter.' : 'No products yet. Use "Add Product" to create one.') + '</td></tr>';

    $('#tableCount').textContent = rows.length ? 'Showing ' + ((state.page - 1) * state.pageSize + 1) + '-' +
      Math.min(state.page * state.pageSize, rows.length) + ' of ' + rows.length + ' products' : '0 products';

    let pager = '';
    if (pages > 1) {
      pager += '<button data-action="page" data-page="' + (state.page - 1) + '"' + (state.page === 1 ? ' disabled' : '') + ' aria-label="Previous page"><i class="bi bi-chevron-left"></i></button>';
      for (let i = 1; i <= pages; i++) pager += '<button data-action="page" data-page="' + i + '" class="' + (i === state.page ? 'on' : '') + '">' + i + '</button>';
      pager += '<button data-action="page" data-page="' + (state.page + 1) + '"' + (state.page === pages ? ' disabled' : '') + ' aria-label="Next page"><i class="bi bi-chevron-right"></i></button>';
    }
    $('#pager').innerHTML = pager;
  }

  /* ----- Reports page ----- */
  function renderReports() {
    $('#reportStats').innerHTML = statsHtml();
    const s = state.summary;
    if (!s || !s.categories.length) {
      $('#categoryRows').innerHTML = '<tr><td colspan="5" class="empty"><i class="bi bi-inboxes"></i>No data yet.</td></tr>';
      return;
    }
    const total = s.categories.reduce((a, c) => a + Number(c.value), 0) || 1;
    $('#categoryRows').innerHTML = s.categories.slice().sort((a, b) => Number(b.value) - Number(a.value)).map((c) => {
      const share = (Number(c.value) / total) * 100;
      return '<tr><td><span class="pill pill-cat">' + esc(c.category) + '</span></td><td class="text-end">' + num.format(c.products) +
        '</td><td class="text-end">' + num.format(c.units) + '</td><td class="text-end fw-semibold">' + inr.format(c.value) +
        '</td><td><div class="d-flex align-items-center gap-2"><div class="bar flex-grow-1 mt-0"><i style="width:' + share.toFixed(1) + '%"></i></div><span class="muted small">' +
        share.toFixed(0) + '%</span></div></td></tr>';
    }).join('');
  }

  async function showRepResult(title, path) {
    try {
      const list = await api(path);
      $('#repTitle').textContent = title + ' (' + list.length + ')';
      $('#repRows').innerHTML = list.length ? list.map(rowHtml).join('') :
        '<tr><td colspan="7" class="empty"><i class="bi bi-inboxes"></i>No products found for this report.</td></tr>';
      $('#repResult').hidden = false;
      $('#repResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  /* ---------- Forms: shared helpers ---------- */
  function clearServerErrors(form) {
    $$('.form-control', form).forEach((i) => {
      i.setCustomValidity('');
      const fb = i.parentElement.querySelector('.invalid-feedback');
      if (fb) fb.textContent = fb.dataset.default;
    });
  }

  function showServerErrors(form, err) {
    const fields = err.body && err.body.fieldErrors;
    if (!fields) { toast(err.message, 'error'); return; }
    Object.entries(fields).forEach(([name, msg]) => {
      const input = form.elements[name];
      if (!input) return;
      input.setCustomValidity(msg);
      const fb = input.parentElement.querySelector('.invalid-feedback');
      if (fb) fb.textContent = msg;
    });
    form.classList.add('was-validated');
  }

  const readForm = (form) => ({
    productName: form.elements.productName.value.trim(),
    category: form.elements.category.value.trim(),
    price: Number(form.elements.price.value),
    quantity: parseInt(form.elements.quantity.value, 10)
  });

  $$('.pms-form').forEach((f) => f.addEventListener('input', (e) => {
    if (e.target.setCustomValidity) {
      e.target.setCustomValidity('');
      const fb = e.target.parentElement.querySelector('.invalid-feedback');
      if (fb) fb.textContent = fb.dataset.default;
    }
  }));

  /* ---------- Add ---------- */
  const addForm = $('#addForm');

  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearServerErrors(addForm);
    addForm.classList.add('was-validated');
    if (!addForm.checkValidity()) return;
    const btn = $('#addBtn');
    btn.disabled = true;
    try {
      await api('', { method: 'POST', body: JSON.stringify(readForm(addForm)) });
      toast('Product added');
      addForm.reset();
      addForm.classList.remove('was-validated');
      await loadAll();
    } catch (err) {
      showServerErrors(addForm, err);
    } finally {
      btn.disabled = false;
    }
  });
  addForm.addEventListener('reset', () => { addForm.classList.remove('was-validated'); clearServerErrors(addForm); });

  /* ---------- Update ---------- */
  const updateForm = $('#updateForm');
  const productOptions = () => state.products.map((p) => ({ value: p.productId, label: p.productId + ' - ' + p.productName + ' (' + p.category + ')' }));

  function fillUpdateForm() {
    const p = state.products.find((x) => x.productId === state.updateId);
    updateForm.hidden = !p;
    updateForm.classList.remove('was-validated');
    clearServerErrors(updateForm);
    if (!p) return;
    updateForm.elements.productName.value = p.productName;
    updateForm.elements.category.value = p.category;
    updateForm.elements.price.value = p.price;
    updateForm.elements.quantity.value = p.quantity;
  }

  function renderUpdate() {
    if (!state.products.some((x) => x.productId === state.updateId)) state.updateId = null;
    $('#updSelect').innerHTML = optionsHtml(productOptions(), state.products.length ? 'Select a product' : 'No products available', state.updateId);
    fillUpdateForm();
  }

  $('#updSelect').addEventListener('change', (e) => {
    state.updateId = e.target.value ? Number(e.target.value) : null;
    fillUpdateForm();
  });
  $('#updateReset').addEventListener('click', fillUpdateForm);

  updateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearServerErrors(updateForm);
    updateForm.classList.add('was-validated');
    if (!updateForm.checkValidity() || !state.updateId) return;
    const btn = $('#updateBtn');
    btn.disabled = true;
    try {
      await api('/' + state.updateId, { method: 'PUT', body: JSON.stringify(readForm(updateForm)) });
      toast('Product updated');
      await loadAll();
    } catch (err) {
      showServerErrors(updateForm, err);
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- Delete ---------- */
  const deleteModal = new bootstrap.Modal('#deleteModal');

  function renderDelete() {
    if (!state.products.some((x) => x.productId === state.deleteId)) state.deleteId = null;
    $('#delSelect').innerHTML = optionsHtml(productOptions(), state.products.length ? 'Select a product' : 'No products available', state.deleteId);
    const p = state.products.find((x) => x.productId === state.deleteId);
    $('#delDetails').hidden = !p;
    if (!p) return;
    const row = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>';
    $('#delDetailGrid').innerHTML = row('Product ID', p.productId) + row('Product name', esc(p.productName)) +
      row('Category', esc(p.category)) + row('Price', inr.format(p.price)) +
      row('Quantity', num.format(p.quantity)) + row('Status', statusPill(p));
  }

  $('#delSelect').addEventListener('change', (e) => {
    state.deleteId = e.target.value ? Number(e.target.value) : null;
    renderDelete();
  });

  $('#delBtn').addEventListener('click', () => {
    const p = state.products.find((x) => x.productId === state.deleteId);
    if (!p) return;
    $('#deleteText').textContent = '"' + p.productName + '" will be removed permanently.';
    deleteModal.show();
  });

  $('#confirmDelete').addEventListener('click', async () => {
    const id = state.deleteId;
    if (!id) return;
    const btn = $('#confirmDelete');
    btn.disabled = true;
    try {
      await api('/' + id, { method: 'DELETE' });
      state.deleteId = null;
      deleteModal.hide();
      toast('Product deleted');
      await loadAll();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- Events ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const id = Number(el.dataset.id);
    switch (el.dataset.action) {
      case 'add': e.preventDefault(); navigate('add'); break;
      case 'edit': e.preventDefault(); state.updateId = id; navigate('update'); break;
      case 'delete': e.preventDefault(); state.deleteId = id; navigate('delete'); break;
      case 'page': state.page = Number(el.dataset.page); renderProducts(); break;
      default: break;
    }
  });

  $$('#productTable th.sortable').forEach((th) => th.addEventListener('click', () => {
    const key = th.dataset.sort;
    state.sort = state.sort.key === key && state.sort.dir === 'asc' ? { key, dir: 'desc' } : { key, dir: 'asc' };
    renderProducts();
  }));

  $$('[data-report]').forEach((btn) => btn.addEventListener('click', async () => {
    const type = btn.dataset.report;
    const input = { price: '#rbPrice', category: '#rbCategory', 'top-stock': '#rbLimit' }[type];
    const el = $(input);
    const value = el.value.trim();
    if (!value) { toast('Enter a value for this report first.', 'error'); el.focus(); return; }
    if (type === 'top-stock' && (Number(value) < 1 || Number(value) > 100)) { toast('Top stock limit must be between 1 and 100.', 'error'); return; }
    if (type === 'price' && Number(value) < 0) { toast('Minimum price cannot be negative.', 'error'); return; }
    await runReport(type, value);
  }));
  $('#rbClear').addEventListener('click', clearReport);
  $('#reportBar').addEventListener('submit', (e) => e.preventDefault());

  $('#globalSearch').addEventListener('input', (e) => {
    state.query = e.target.value;
    state.page = 1;
    if (state.query && state.view !== 'products') navigate('products');
    else if (state.view === 'products') renderProducts();
  });

  $('#chartMetric').addEventListener('change', (e) => { state.metric = e.target.value; renderAreaChart(); });
  $('#menuBtn').addEventListener('click', openMenu);
  $('#scrim').addEventListener('click', closeMenu);
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-view]');
    if (!link) return;
    e.preventDefault();
    navigate(link.dataset.view);
  });
  window.addEventListener('popstate', (e) => navigate((e.state && e.state.view) || 'dashboard', false));

  /* Reports page cards */
  $('#repPriceForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#repPrice').value.trim();
    if (v === '' || Number(v) < 0) { toast('Enter a minimum price of 0 or more.', 'error'); $('#repPrice').focus(); return; }
    showRepResult('Products priced at ' + inr.format(Number(v)) + ' or more', '/reports/price?' + new URLSearchParams({ minPrice: v }));
  });
  $('#repCatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#repCategory').value;
    if (!v) { toast('Choose a category first.', 'error'); $('#repCategory').focus(); return; }
    showRepResult('Category: ' + v, '/reports/category?' + new URLSearchParams({ category: v }));
  });
  $('#repTopForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Number($('#repLimit').value);
    if (!Number.isInteger(v) || v < 1 || v > 100) { toast('Number of products must be between 1 and 100.', 'error'); $('#repLimit').focus(); return; }
    showRepResult('Top ' + v + ' products by stock', '/reports/top-stock?' + new URLSearchParams({ limit: v }));
  });

  $('#exportCsv').addEventListener('click', () => {
    if (!state.products.length) { toast('There are no products to export.', 'error'); return; }
    const cell = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const lines = [['ProductID', 'ProductName', 'Category', 'Price', 'Quantity', 'Status'].join(',')]
      .concat(state.products.map((p) => [p.productId, cell(p.productName), cell(p.category), p.price, p.quantity, STATUS[p.stockStatus].label].join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'products.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  /* ---------- Boot ---------- */
  // keep the current page on reload (history.state); also accept an old bookmark like /#update, then clean the URL
  const startView = (history.state && history.state.view) || location.hash.slice(1);
  state.view = VIEWS.includes(startView) ? startView : 'dashboard';
  history.replaceState({ view: state.view }, '', location.pathname);
  navigate(state.view, false);
  loadAll();
})();
