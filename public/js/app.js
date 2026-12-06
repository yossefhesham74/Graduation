const state = {
  route: 'overview',
  health: null,
  runInFlight: false,
};

const routes = {
  overview: {
    title: 'Executive Overview',
    subtitle: 'University performance across every semester, department and course.',
  },
  olap: {
    title: 'OLAP Explorer',
    subtitle: 'Slice, dice, drill down and roll up across the dimensional model.',
  },
  insights: {
    title: 'Insights & Findings',
    subtitle: 'The analytical story the warehouse tells about academic performance.',
  },
  model: {
    title: 'Schema & Bus Matrix',
    subtitle: 'Dimensional model, grain declarations, relationships and ETL lineage.',
  },
  etl: {
    title: 'ETL Pipeline',
    subtitle: 'Staging, cleansing, dimensional loads and aggregate refreshes.',
  },
  quality: {
    title: 'Data Quality',
    subtitle: 'Automated validation rules, rejected records and load scorecards.',
  },
  students: {
    title: 'Student 360',
    subtitle: 'Student level view with slowly changing dimension history.',
  },
  sql: {
    title: 'SQL Workbench',
    subtitle: 'Query the warehouse directly and follow the business questions.',
  },
};

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value !== null && value !== undefined) node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function toast(message) {
  const root = document.getElementById('toast-root');
  root.innerHTML = '';
  const box = el('div', { class: 'toast', text: message });
  root.appendChild(box);
  setTimeout(() => box.remove(), 3600);
}

function closeModal() {
  document.getElementById('modal-root').innerHTML = '';
}

function openModal(content) {
  const root = document.getElementById('modal-root');
  root.innerHTML = '';
  const backdrop = el('div', { class: 'modal-backdrop', onclick: (event) => { if (event.target === backdrop) closeModal(); } });
  const modal = el('div', { class: 'modal' }, content);
  backdrop.appendChild(modal);
  root.appendChild(backdrop);
  return modal;
}

function loading(text = 'Querying warehouse') {
  return el('div', { class: 'loading' }, [el('span', { class: 'spinner' }), el('span', { text: `${text}…` })]);
}

function card(title, subtitle, content, action) {
  const head = el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: title }), subtitle ? el('p', { text: subtitle }) : null]),
    action || null,
  ]);
  return el('div', { class: 'card' }, [head, content]);
}

function kpi(label, value, foot, delta) {
  return el('div', { class: 'kpi' }, [
    el('div', { class: 'kpi-label', text: label }),
    el('div', { class: 'kpi-value', text: value }),
    el('div', { class: 'kpi-foot' }, [
      el('span', { text: foot || '' }),
      delta ? el('span', { class: `delta ${delta.tone || 'flat'}`, text: delta.text }) : null,
    ]),
  ]);
}

function badge(text, tone = 'slate') {
  return el('span', { class: `badge ${tone}`, text });
}

function table(columns, rows, options = {}) {
  const wrap = el('div', { class: 'table-wrap' });
  const t = el('table');
  const thead = el('thead');
  const headRow = el('tr');
  columns.forEach((col) => headRow.appendChild(el('th', { text: col.label, class: col.align === 'right' ? 'num' : '' })));
  thead.appendChild(headRow);
  t.appendChild(thead);
  const tbody = el('tbody');
  rows.forEach((row) => {
    const tr = el('tr');
    columns.forEach((col) => {
      const value = col.render ? col.render(row) : row[col.key];
      const td = el('td', { class: col.align === 'right' ? 'num' : '' });
      if (value instanceof Node) td.appendChild(value);
      else td.textContent = value === null || value === undefined ? '—' : String(value);
      tr.appendChild(td);
    });
    if (options.onRow) {
      tr.style.cursor = 'pointer';
      tr.addEventListener('click', () => options.onRow(row));
    }
    tbody.appendChild(tr);
  });
  t.appendChild(tbody);
  wrap.appendChild(t);
  return wrap;
}

function pct(value) {
  return value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`;
}

function num(value, digits = 0) {
  return value === null || value === undefined ? '—' : Number(value).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function deltaTone(current, previous, higherIsBetter = true) {
  if (current === null || previous === null || current === undefined || previous === undefined) return null;
  const diff = Number(current) - Number(previous);
  if (Math.abs(diff) < 0.05) return { tone: 'flat', text: 'no change' };
  const up = diff > 0;
  return {
    tone: (up && higherIsBetter) || (!up && !higherIsBetter) ? 'up' : 'down',
    text: `${up ? '▲' : '▼'} ${Math.abs(diff).toFixed(1)} vs prior term`,
  };
}

async function refreshHealth() {
  const health = await api.get('/api/health');
  state.health = health;
  document.getElementById('health-text').textContent = health.seeded ? 'Warehouse ready' : 'Warehouse loading';
  document.getElementById('footer-status').textContent = health.lastRun ? `Run #${health.lastRun.run_id} · ${health.lastRun.status}` : 'Warehouse online';
  document.getElementById('footer-meta').textContent = health.lastEtlAt
    ? `Last pipeline run ${new Date(health.lastEtlAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`
    : 'Awaiting first pipeline run';
  document.getElementById('last-load-pill').textContent = health.lastEtlAt
    ? `Last load ${new Date(health.lastEtlAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
    : 'Last load —';
  document.getElementById('health-dot').className = `dot ${health.lastRun && health.lastRun.status === 'Succeeded' ? '' : 'amber'}`;
}

function setActiveNav() {
  document.querySelectorAll('.nav-item').forEach((item) => {
    item.classList.toggle('active', item.dataset.route === state.route);
  });
  const meta = routes[state.route];
  document.getElementById('page-heading').textContent = meta.title;
  document.getElementById('page-subtitle').textContent = meta.subtitle;
}

async function navigate(route) {
  if (!routes[route]) return;
  state.route = route;
  setActiveNav();
  window.location.hash = `#/${route}`;
  const view = document.getElementById('view');
  view.innerHTML = '';
  view.appendChild(loading('Loading view'));
  try {
    await window.Pages[route](view);
  } catch (error) {
    view.innerHTML = '';
    view.appendChild(card('Unable to render view', error.message, el('div', { class: 'empty', text: error.message })));
  }
}

async function runEtl() {
  if (state.runInFlight) return;
  state.runInFlight = true;
  const button = document.getElementById('run-etl-btn');
  button.disabled = true;
  button.textContent = 'Running pipeline…';
  try {
    const result = await api.post('/api/etl/run', { source: 'Control Panel' });
    toast(`Pipeline finished: ${num(result.rowsLoaded)} warehouse rows, quality ${result.qualityScore}%`);
    await refreshHealth();
    await navigate(state.route);
  } catch (error) {
    toast(`Pipeline failed: ${error.message}`);
  } finally {
    state.runInFlight = false;
    button.disabled = false;
    button.textContent = 'Run ETL Now';
  }
}

function startClock() {
  const node = document.getElementById('footer-clock');
  const tick = () => {
    node.textContent = new Date().toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  tick();
  setInterval(tick, 30000);
}

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('main-nav').addEventListener('click', (event) => {
    const item = event.target.closest('.nav-item');
    if (item) navigate(item.dataset.route);
  });
  document.getElementById('run-etl-btn').addEventListener('click', runEtl);
  const initial = (window.location.hash || '').replace('#/', '') || 'overview';
  await refreshHealth().catch(() => toast('Warehouse metadata unavailable'));
  startClock();
  navigate(routes[initial] ? initial : 'overview');
});

Object.assign(window, { el, toast, openModal, closeModal, card, kpi, badge, table, pct, num, loading, state, deltaTone, refreshHealth, navigate, Pages: window.Pages || {} });
