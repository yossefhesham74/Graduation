window.Pages = window.Pages || {};

window.Pages.olap = async function renderOlap(view) {
  const [cubes, filters] = await Promise.all([api.get('/api/cubes'), api.get('/api/cubes/filters')]);
  view.innerHTML = '';

  const local = {
    cubeKey: cubes[0].key,
    rows: [cubes[0].dimensions[0].key],
    columns: [],
    slice: cubes[0].slices[0].key,
    sliceValue: 'ALL',
    result: null,
    level: null,
  };

  const cubeCard = el('div', { class: 'card' });
  const controls = el('div', { class: 'controls' });
  const cubeSelect = el('select', {});
  cubes.forEach((cube) => cubeSelect.appendChild(el('option', { value: cube.key, text: `${cube.label} — ${cube.measure.label}` })));
  const rowSelect = el('select', {});
  const colSelect = el('select', {});
  const sliceSelect = el('select', {});
  const sliceValueSelect = el('select', {});

  const field = (label, input) => el('div', { class: 'field' }, [el('label', { text: label }), input]);

  controls.appendChild(field('Cube', cubeSelect));
  controls.appendChild(field('Rows (drill axis)', rowSelect));
  controls.appendChild(field('Columns (cross axis)', colSelect));
  controls.appendChild(field('Slice on', sliceSelect));
  controls.appendChild(field('Slice value', sliceValueSelect));
  const drillBtn = el('button', { class: 'btn ghost small', text: 'Drill throughout' });
  const resetBtn = el('button', { class: 'btn ghost small', text: 'Reset axes' });
  const pivotBtn = el('button', { class: 'btn small', text: 'Pivot' });
  controls.appendChild(el('div', { class: 'field' }, [el('label', { text: 'Actions' }), el('div', { class: 'chips' }, [drillBtn, pivotBtn, resetBtn])]));

  cubeCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Cube Navigation' }), el('p', { text: 'Choose axes for drill down, roll up and slice operations' })]),
    badge('live query', 'blue'),
  ]));
  cubeCard.appendChild(controls);
  const measureHint = el('div', { class: 'mini-note', style: 'margin-top:12px' });
  cubeCard.appendChild(measureHint);

  const summaryGrid = el('div', { class: 'grid kpi-grid', style: 'margin-top:14px' });
  const resultZone = el('div', { style: 'margin-top:14px' });
  const metaBar = el('div', { class: 'pill', style: 'margin-top:14px' });

  view.appendChild(cubeCard);
  view.appendChild(summaryGrid);
  view.appendChild(el('div', { class: 'pill', style: 'margin:14px 0', id: 'olap-slice-badge' }, [badge('slice: all data', 'violet')]));
  view.appendChild(resultZone);

  function currentCube() {
    return cubes.find((c) => c.key === local.cubeKey);
  }

  function syncOptions() {
    const cube = currentCube();
    rowSelect.innerHTML = '';
    colSelect.innerHTML = '';
    sliceSelect.innerHTML = '';
    cube.dimensions.forEach((dim) => {
      rowSelect.appendChild(el('option', { value: dim.key, text: dim.label }));
      colSelect.appendChild(el('option', { value: dim.key, text: dim.label }));
    });
    colSelect.appendChild(el('option', { value: '', text: 'none (single axis)' }));
    cube.slices.forEach((s) => sliceSelect.appendChild(el('option', { value: s.key, text: s.label })));
    if (!cube.dimensions.some((d) => d.key === local.rows[0])) local.rows = [cube.dimensions[0].key];
    if (local.columns.length && !cube.dimensions.some((d) => d.key === local.columns[0])) local.columns = [];
    if (!cube.slices.some((s) => s.key === local.slice)) local.slice = cube.slices[0].key;
    rowSelect.value = local.rows[0] || '';
    colSelect.value = local.columns[0] || '';
    sliceSelect.value = local.slice;
    measureHint.innerHTML = `<b style="color:#cbd5e1">Measure:</b> ${cube.measure.label} &nbsp;·&nbsp; <b style="color:#cbd5e1">Extra measures:</b> ${cube.extraMeasures.map((m) => m.label).join(', ')} &nbsp;·&nbsp; <b style="color:#cbd5e1">Count:</b> ${cube.countLabel}`;
    syncSliceValues();
  }

  function syncSliceValues() {
    const cube = currentCube();
    const slice = cube.slices.find((s) => s.key === local.slice);
    sliceValueSelect.innerHTML = '';
    sliceValueSelect.appendChild(el('option', { value: 'ALL', text: slice.allLabel }));
    const values = (filters[cube.key] && filters[cube.key][slice.key]) || [];
    values.forEach((v) => sliceValueSelect.appendChild(el('option', { value: String(v), text: String(v) })));
    if (!values.map(String).includes(String(local.sliceValue))) local.sliceValue = 'ALL';
    sliceValueSelect.value = local.sliceValue;
  }

  async function run() {
    resultZone.innerHTML = '';
    resultZone.appendChild(loading('Aggregating cube'));
    try {
      const result = await api.post('/api/cubes/query', {
        cubeKey: local.cubeKey,
        rows: local.rows,
        columns: local.columns,
        slice: local.slice,
        sliceValue: local.sliceValue,
      });
      local.result = result;
      render(result);
    } catch (error) {
      resultZone.innerHTML = '';
      resultZone.appendChild(el('div', { class: 'empty', text: error.message }));
    }
  }

  function renderSummary(result) {
    summaryGrid.innerHTML = '';
    const cube = currentCube();
    const measures = result.totals ? result.totals.measures : [];
    measures.slice(0, 5).forEach((m) => {
      const display = m.format === 'percent' ? pct(m.value) : m.format === 'count' ? num(m.value) : m.value === null ? '—' : Number(m.value).toFixed(2);
      summaryGrid.appendChild(kpi(m.label, display, `${num(result.totals.factRows)} fact rows in scope`));
    });
    const sliceBadge = document.getElementById('olap-slice-badge');
    if (sliceBadge) sliceBadge.innerHTML = `<span class="badge violet">slice</span><span style="margin-left:8px;font-size:12px">${result.slice}</span><span class="badge slate" style="margin-left:8px">${cube.label}</span>`;
  }

  function renderBars(result) {
    const wrap = el('div', { class: 'card' });
    const measure = result.measure;
    const formatValue = (v) => (measure.format === 'percent' ? pct(v) : measure.format === 'count' ? num(v) : Number(v).toFixed(2));
    wrap.appendChild(el('div', { class: 'card-head' }, [
      el('div', {}, [el('h3', { text: `${measure.label} by ${result.rowDims[0].label}` }), el('p', { text: 'Roll up and drill down by selecting another row dimension' })]),
      badge(measure.label, 'blue'),
    ]));
    const chart = el('div');
    wrap.appendChild(chart);
    Charts.barChart(chart, result.data.map((d) => d.label), result.data.map((d) => d.value), {
      max: measure.format === 'percent' ? 100 : undefined,
      valueFormat: (v) => (measure.format === 'percent' ? `${Number(v).toFixed(0)}%` : Number(v).toFixed(measure.format === 'count' ? 0 : 1)),
      colorFor: (value) => (measure.good === 'up' ? (value > 70 ? '#22c55e' : value > 50 ? '#38bdf8' : '#f59e0b') : '#38bdf8'),
      height: 260,
    });

    const cols = [
      { key: 'label', label: result.rowDims[0].label },
      { key: 'value', label: measure.label, align: 'right' },
      { key: 'fact_rows', label: 'Fact rows', align: 'right', render: (r) => num(r.fact_rows) },
    ];
    wrap.appendChild(el('div', { style: 'margin-top:16px' }, [table(cols, result.data)]));
    return wrap;
  }

  function renderMatrix(result) {
    const wrap = el('div', { class: 'card' });
    const measure = result.measure;
    const formatValue = (v) => (v === null ? '—' : measure.format === 'percent' ? pct(v) : measure.format === 'count' ? num(v) : Number(v).toFixed(2));
    wrap.appendChild(el('div', { class: 'card-head' }, [
      el('div', {}, [el('h3', { text: `${result.rowDims[0].label} × ${result.colDims[0].label}` }), el('p', { text: `${measure.label} cross tabulation with slice ${result.slice}` })]),
      badge('pivot table', 'violet'),
    ]));
    if (result.mode === 'empty') {
      wrap.appendChild(el('div', { class: 'empty', text: 'No rows returned for this combination' }));
      return wrap;
    }
    const values = result.matrix.flatMap((row) => row.values).filter((v) => v !== null && v !== undefined);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const inverse = measure.good === 'down';
    const t = el('table', { class: 'matrix' });
    const thead = el('thead');
    const headRow = el('tr');
    headRow.appendChild(el('th', { text: `${result.rowDims[0].label} \\ ${result.colDims[0].label}`, class: 'dim-head' }));
    result.columnLabels.forEach((label) => headRow.appendChild(el('th', { text: label, class: 'num' })));
    headRow.appendChild(el('th', { text: 'Total', class: 'num' }));
    thead.appendChild(headRow);
    t.appendChild(thead);
    const tbody = el('tbody');
    result.matrix.forEach((row, idx) => {
      const tr = el('tr');
      tr.appendChild(el('td', { text: row.label }));
      row.values.forEach((value) => {
        const td = el('td', { class: 'cell' });
        td.textContent = formatValue(value);
        td.style.background = Charts.heatColor(value, min, max, inverse);
        tr.appendChild(td);
      });
      const totalCell = el('td', { class: 'cell', text: formatValue(result.rowTotals[idx] ? result.rowTotals[idx].value : null) });
      totalCell.style.fontWeight = '650';
      tr.appendChild(totalCell);
      tbody.appendChild(tr);
    });
    t.appendChild(tbody);
    const tfoot = el('tfoot');
    const footRow = el('tr');
    footRow.appendChild(el('td', { text: 'Total' }));
    result.columnTotals.forEach((col) => footRow.appendChild(el('td', { class: 'cell', text: formatValue(col.value) })));
    footRow.appendChild(el('td', { class: 'cell', text: formatValue(result.totals.measures[0].value) }));
    tfoot.appendChild(footRow);
    t.appendChild(tfoot);
    wrap.appendChild(el('div', { class: 'table-wrap' }, [t]));
    wrap.appendChild(el('p', { class: 'mini-note', style: 'margin-top:10px', text: 'Cells are shaded by the selected measure. Drill down by adding another row dimension or swapping the column axis.' }));
    return wrap;
  }

  function renderTotal(result) {
    const wrap = el('div', { class: 'card' });
    wrap.appendChild(el('div', { class: 'card-head' }, [
      el('div', {}, [el('h3', { text: 'Cube Totals' }), el('p', { text: 'All dimensions rolled up to the grand total' })]),
      badge('rolled up', 'green'),
    ]));
    const grid = el('div', { class: 'grid four-col' });
    result.totals.measures.forEach((m) => {
      grid.appendChild(kpi(m.label, m.format === 'percent' ? pct(m.value) : m.format === 'count' ? num(m.value) : Number(m.value).toFixed(2), `${num(result.totals.factRows)} fact rows`));
    });
    wrap.appendChild(grid);
    return wrap;
  }

  function render(result) {
    renderSummary(result);
    resultZone.innerHTML = '';
    if (result.mode === 'total') resultZone.appendChild(renderTotal(result));
    else if (result.mode === 'matrix') resultZone.appendChild(renderMatrix(result));
    else if (result.mode === 'bars') resultZone.appendChild(renderBars(result));
    else resultZone.appendChild(el('div', { class: 'empty', text: 'No data for the current selection' }));
  }

  cubeSelect.addEventListener('change', () => {
    local.cubeKey = cubeSelect.value;
    local.rows = [currentCube().dimensions[0].key];
    local.columns = [];
    local.sliceValue = 'ALL';
    syncOptions();
    run();
  });

  rowSelect.addEventListener('change', () => { local.rows = [rowSelect.value]; run(); });
  colSelect.addEventListener('change', () => { local.columns = colSelect.value ? [colSelect.value] : []; run(); });
  sliceSelect.addEventListener('change', () => { local.slice = sliceSelect.value; syncSliceValues(); run(); });
  sliceValueSelect.addEventListener('change', () => { local.sliceValue = sliceValueSelect.value; run(); });

  pivotBtn.addEventListener('click', () => {
    const tmp = local.rows;
    local.rows = local.columns.length ? local.columns : local.rows;
    local.columns = tmp;
    rowSelect.value = local.rows[0];
    colSelect.value = local.columns[0] || '';
    run();
  });

  resetBtn.addEventListener('click', () => {
    local.rows = [currentCube().dimensions[0].key];
    local.columns = [];
    local.sliceValue = 'ALL';
    syncOptions();
    run();
  });

  drillBtn.addEventListener('click', async () => {
    const trigger = resultZone.querySelector('.card h3');
    if (trigger) trigger.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const cube = currentCube();
    const levels = ['department', 'course', 'instructor'].filter((l) => l !== local.rows[0]);
    const next = levels.find((l) => !local.level || l !== local.level) || 'course';
    local.level = next;
    try {
      const drill = await api.get(`/api/cubes/${local.cubeKey}/drill?dimension=${encodeURIComponent(next)}&level=${encodeURIComponent(next)}`);
      const wrap = el('div', { class: 'card', style: 'margin-top:14px' });
      wrap.appendChild(el('div', { class: 'card-head' }, [
        el('div', {}, [el('h3', { text: `Drill down · ${drill.label}` }), el('p', { text: 'Next level of detail beneath the current selection' })]),
        badge('drill down', 'violet'),
      ]));
      Charts.horizontalBars(wrap, drill.data.slice(0, 12).map((d) => ({ label: d.label, value: d.value })), {
        format: (v) => Number(v).toFixed(1),
      });
      wrap.appendChild(el('div', { style: 'margin-top:12px' }, [table([
        { key: 'label', label: drill.label },
        { key: 'value', label: currentCube().measure.label, align: 'right', render: (r) => Number(r.value).toFixed(2) },
        { key: 'fact_rows', label: 'Fact rows', align: 'right', render: (r) => num(r.fact_rows) },
      ], drill.data)]));
      resultZone.appendChild(wrap);
    } catch (error) {
      toast(error.message);
    }
  });

  syncOptions();
  await run();
};
