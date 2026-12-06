const Palette = ['#38bdf8', '#6366f1', '#a855f7', '#22c55e', '#f59e0b', '#f43f5e', '#14b8a6', '#eab308', '#ec4899', '#8b5cf6'];

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function niceMax(value) {
  if (value <= 0) return 10;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  const scaled = value / base;
  const step = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
  return step * base;
}

function formatNumber(value, digits = 0) {
  if (value === null || value === undefined) return '—';
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function lineChart(container, labels, series, options = {}) {
  const width = options.width || 620;
  const height = options.height || 230;
  const pad = { top: 18, right: 16, bottom: 30, left: 40 };
  const values = series.flatMap((s) => s.values.filter((v) => v !== null && v !== undefined));
  const max = options.max || niceMax(Math.max(...values, 0) * 1.12);
  const min = options.min !== undefined ? options.min : 0;
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const x = (i) => pad.left + (labels.length <= 1 ? plotW / 2 : (i / (labels.length - 1)) * plotW);
  const y = (v) => pad.top + plotH - ((v - min) / (max - min || 1)) * plotH;
  const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, class: 'chart-svg' });

  for (let i = 0; i <= 4; i += 1) {
    const value = min + ((max - min) / 4) * i;
    const yy = y(value);
    svg.appendChild(svgEl('line', { x1: pad.left, x2: width - pad.right, y1: yy, y2: yy, stroke: 'rgba(148,163,184,0.13)', 'stroke-width': 1 }));
    const text = svgEl('text', { x: pad.left - 8, y: yy + 3.5, 'text-anchor': 'end', fill: '#64748b', 'font-size': 9.5 });
    text.textContent = options.yFormat ? options.yFormat(value) : Math.round(value);
    svg.appendChild(text);
  }

  labels.forEach((label, i) => {
    if (labels.length > 8 && i % Math.ceil(labels.length / 7) !== 0 && i !== labels.length - 1) return;
    const text = svgEl('text', { x: x(i), y: height - 8, 'text-anchor': 'middle', fill: '#64748b', 'font-size': 9.5 });
    text.textContent = label;
    svg.appendChild(text);
  });

  series.forEach((s, idx) => {
    const color = s.color || Palette[idx % Palette.length];
    const points = s.values.map((v, i) => (v === null || v === undefined ? null : `${x(i)},${y(v)}`)).filter(Boolean);
    if (options.area !== false && series.length === 1) {
      const area = svgEl('path', {
        d: `M ${x(0)},${pad.top + plotH} L ${points.join(' L ')} L ${x(labels.length - 1)},${pad.top + plotH} Z`,
        fill: color,
        opacity: 0.12,
      });
      svg.appendChild(area);
    }
    svg.appendChild(svgEl('polyline', { points: points.join(' '), fill: 'none', stroke: color, 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    s.values.forEach((v, i) => {
      if (v === null || v === undefined) return;
      svg.appendChild(svgEl('circle', { cx: x(i), cy: y(v), r: 3.4, fill: '#0b1120', stroke: color, 'stroke-width': 2 }));
    });
  });

  container.appendChild(svg);
  const legend = document.createElement('div');
  legend.className = 'chart-legend';
  series.forEach((s, idx) => {
    const item = document.createElement('span');
    item.className = 'legend-item';
    item.innerHTML = `<span class="legend-swatch" style="background:${s.color || Palette[idx % Palette.length]}"></span>${s.name}`;
    legend.appendChild(item);
  });
  if (series.length > 1) container.appendChild(legend);
  return svg;
}

function barChart(container, labels, values, options = {}) {
  const width = options.width || 620;
  const height = options.height || 230;
  const pad = { top: 18, right: 12, bottom: 42, left: 40 };
  const max = options.max || niceMax(Math.max(...values, 1) * 1.1);
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const slot = plotW / Math.max(values.length, 1);
  const barW = Math.min(options.barWidth || 34, slot * 0.62);
  const svg = svgEl('svg', { viewBox: `0 0 ${width} ${height}`, class: 'chart-svg' });

  for (let i = 0; i <= 4; i += 1) {
    const value = (max / 4) * i;
    const yy = pad.top + plotH - (value / max) * plotH;
    svg.appendChild(svgEl('line', { x1: pad.left, x2: width - pad.right, y1: yy, y2: yy, stroke: 'rgba(148,163,184,0.13)', 'stroke-width': 1 }));
    const text = svgEl('text', { x: pad.left - 8, y: yy + 3.5, 'text-anchor': 'end', fill: '#64748b', 'font-size': 9.5 });
    text.textContent = options.yFormat ? options.yFormat(value) : Math.round(value);
    svg.appendChild(text);
  }

  values.forEach((value, i) => {
    const cx = pad.left + slot * i + slot / 2;
    const barH = Math.max(2, (value / max) * plotH);
    const color = options.colorFor ? options.colorFor(value, i) : (options.colors && options.colors[i]) || Palette[i % Palette.length];
    svg.appendChild(svgEl('rect', {
      x: cx - barW / 2,
      y: pad.top + plotH - barH,
      width: barW,
      height: barH,
      rx: 5,
      fill: color,
      opacity: 0.88,
    }));
    const label = svgEl('text', {
      x: cx,
      y: height - 24,
      'text-anchor': 'middle',
      fill: '#7c8ba1',
      'font-size': 9.2,
      transform: labels[i] && labels[i].length > 11 ? `rotate(-18 ${cx} ${height - 24})` : '',
    });
    label.textContent = labels[i] && labels[i].length > 14 ? `${labels[i].slice(0, 13)}…` : labels[i];
    svg.appendChild(label);
    if (options.showValues !== false) {
      const valueText = svgEl('text', { x: cx, y: pad.top + plotH - barH - 6, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 9.4, 'font-weight': 600 });
      valueText.textContent = options.valueFormat ? options.valueFormat(value) : Math.round(value);
      svg.appendChild(valueText);
    }
  });

  container.appendChild(svg);
  return svg;
}

function donutChart(container, items, options = {}) {
  const size = options.size || 190;
  const stroke = options.stroke || 24;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = items.reduce((sum, item) => sum + Number(item.value || 0), 0) || 1;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, class: 'chart-svg' });
  const group = svgEl('g', { transform: `rotate(-90 ${size / 2} ${size / 2})` });
  let offset = 0;
  items.forEach((item, idx) => {
    const portion = Number(item.value || 0) / total;
    const length = portion * circumference;
    group.appendChild(svgEl('circle', {
      cx: size / 2,
      cy: size / 2,
      r: radius,
      fill: 'none',
      stroke: item.color || Palette[idx % Palette.length],
      'stroke-width': stroke,
      'stroke-dasharray': `${Math.max(length - 2, 0)} ${circumference}`,
      'stroke-dashoffset': -offset,
      'stroke-linecap': 'round',
      opacity: 0.92,
    }));
    offset += length;
  });
  svg.appendChild(group);
  const label = svgEl('text', { x: size / 2, y: size / 2 - 2, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 21, 'font-weight': 700 });
  label.textContent = options.centerLabel || formatNumber(total);
  svg.appendChild(label);
  const sub = svgEl('text', { x: size / 2, y: size / 2 + 16, 'text-anchor': 'middle', fill: '#7c8ba1', 'font-size': 9.5, 'letter-spacing': '0.8' });
  sub.textContent = options.centerSub || 'TOTAL';
  svg.appendChild(sub);
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.alignItems = 'center';
  wrap.style.gap = '18px';
  wrap.style.flexWrap = 'wrap';
  wrap.appendChild(svg);
  const legend = document.createElement('div');
  legend.style.display = 'grid';
  legend.style.gap = '7px';
  legend.style.flex = '1';
  legend.style.minWidth = '120px';
  items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'legend-item';
    row.style.fontSize = '11.5px';
    row.style.justifyContent = 'space-between';
    row.innerHTML = `<span style="display:flex;align-items:center;gap:7px"><span class="legend-swatch" style="background:${item.color || Palette[idx % Palette.length]}"></span>${item.label}</span><b style="color:#cbd5e1">${options.valueFormat ? options.valueFormat(item.value) : formatNumber(item.value)}</b>`;
    legend.appendChild(row);
  });
  wrap.appendChild(legend);
  container.appendChild(wrap);
  return wrap;
}

function horizontalBars(container, rows, options = {}) {
  const max = Math.max(...rows.map((r) => Number(r.value) || 0), 1);
  rows.forEach((row) => {
    const el = document.createElement('div');
    el.className = 'bar-row';
    const pct = ((Number(row.value) || 0) / max) * 100;
    el.innerHTML = `<span class="bar-label" title="${row.label}">${row.label}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${pct}%;background:${row.color || 'linear-gradient(90deg,#38bdf8,#6366f1)'}"></span></span>
      <span class="bar-value">${options.format ? options.format(row.value) : formatNumber(row.value)}</span>`;
    container.appendChild(el);
  });
}

function heatColor(value, min, max, inverse = false) {
  if (value === null || value === undefined) return 'rgba(148,163,184,0.08)';
  const ratio = max === min ? 0.5 : (value - min) / (max - min);
  const t = inverse ? 1 - ratio : ratio;
  const r = Math.round(56 + (1 - t) * 190);
  const g = Math.round(189 - t * 90);
  const b = Math.round(248 - t * 120);
  return `rgba(${r},${g},${b},${0.16 + t * 0.66})`;
}

window.Charts = { lineChart, barChart, donutChart, horizontalBars, heatColor, formatNumber, Palette };
