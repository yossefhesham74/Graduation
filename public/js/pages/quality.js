window.Pages = window.Pages || {};

window.Pages.quality = async function renderQuality(view) {
  const data = await api.get('/api/quality');
  view.innerHTML = '';

  const checks = data.checks;
  const passed = checks.filter((c) => c.status === 'Passed').length;
  const warnings = checks.filter((c) => c.status === 'Warning').length;
  const failed = checks.filter((c) => c.status === 'Failed').length;
  const totalRejected = Object.values(data.rejected).reduce((sum, rows) => sum + rows.reduce((s, r) => s + Number(r.rows), 0), 0);

  view.appendChild(el('div', { class: 'grid kpi-grid' }, [
    kpi('Validation Rules', num(checks.length), 'executed after every load'),
    kpi('Rules Passed', num(passed), `${pct(checks.length ? (passed / checks.length) * 100 : 0)} of the suite`, { tone: 'up', text: 'stable' }),
    kpi('Warnings', num(warnings), 'non blocking observations'),
    kpi('Blocking Failures', num(failed), 'referential or range violations'),
    kpi('Rejected Rows', num(totalRejected), 'quarantined in staging'),
    kpi('Quality Score', data.lastRun ? pct(data.lastRun.quality_score) : '—', data.lastRun ? `run #${data.lastRun.run_id}` : 'no run'),
  ]));

  const scoreCard = el('div', { class: 'card', style: 'margin-top:14px' });
  scoreCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Quality Score History' }), el('p', { text: 'Score per pipeline run, derived from the validation suite' })]),
    badge('automated', 'green'),
  ]));
  const scoreBody = el('div');
  scoreCard.appendChild(scoreBody);
  const history = data.history.slice().reverse();
  Charts.lineChart(scoreBody, history.map((h) => `#${h.run_id}`), [
    { name: 'Quality score', values: history.map((h) => h.quality_score), color: '#22c55e' },
  ], { min: 0, max: 100, yFormat: (v) => `${Math.round(v)}%`, height: 200 });
  view.appendChild(scoreCard);

  const checksCard = el('div', { class: 'card', style: 'margin-top:14px' });
  checksCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Validation Suite' }), el('p', { text: 'Referential integrity, range, uniqueness, consistency and completeness rules' })]),
    badge(data.lastRun ? `run #${data.lastRun.run_id}` : 'no run', 'blue'),
  ]));
  checksCard.appendChild(table([
    { key: 'check_name', label: 'Rule' },
    { key: 'category', label: 'Category', render: (r) => badge(r.category, 'slate') },
    { key: 'table_name', label: 'Target', render: (r) => el('span', { class: 'mono', text: r.table_name }) },
    { key: 'passed_rows', label: 'Passed rows', align: 'right', render: (r) => num(r.passed_rows) },
    { key: 'failed_rows', label: 'Failed rows', align: 'right', render: (r) => num(r.failed_rows) },
    { key: 'severity', label: 'Severity', render: (r) => badge(r.severity, r.severity === 'Critical' ? 'red' : r.severity === 'High' ? 'amber' : 'slate') },
    { key: 'status', label: 'Result', render: (r) => badge(r.status, r.status === 'Passed' ? 'green' : r.status === 'Failed' ? 'red' : 'amber') },
  ], checks));
  view.appendChild(checksCard);

  view.appendChild(el('div', { class: 'section-title' }, [
    el('h2', { text: 'Rejected Record Analysis' }),
    el('span', { text: 'Rows quarantined during transformation with the failing rule' }),
  ]));

  const rejectGrid = el('div', { class: 'grid two-col' });
  const labels = { enrollment: 'Enrollment feed', grade: 'Examination results', attendance: 'Attendance feed', graduation: 'Graduation registry' };
  Object.entries(data.rejected).forEach(([key, rows]) => {
    const cardEl = el('div', { class: 'card' });
    cardEl.appendChild(el('div', { class: 'card-head' }, [
      el('div', {}, [el('h3', { text: labels[key] }), el('p', { text: `${rows.reduce((s, r) => s + Number(r.rows), 0)} rows rejected` })]),
      el('button', {
        class: 'btn ghost small',
        text: 'View samples',
        onclick: async () => {
          const samples = await api.get(`/api/quality/rejects/${key}`);
          if (!samples.length) return toast('No rejected rows in this feed');
          const cols = Object.keys(samples[0]).filter((c) => c !== 'clean_id').slice(0, 7).map((c) => ({ key: c, label: c, render: (r) => (r[c] === null ? '—' : String(r[c])) }));
          openModal([
            el('div', { class: 'modal-head' }, [
              el('div', {}, [el('h3', { text: `${labels[key]} · rejected rows` }), el('p', { text: 'Each row carries the rule that rejected it' })]),
              el('button', { class: 'close-x', text: '×', onclick: closeModal }),
            ]),
            el('div', { class: 'table-wrap' }, [table(cols, samples)]),
          ]);
        },
      }),
    ]));
    if (!rows.length) {
      cardEl.appendChild(el('div', { class: 'empty', text: 'No rejections recorded in the latest batch' }));
    } else {
      Charts.horizontalBars(cardEl, rows.map((r) => ({ label: r.reason, value: Number(r.rows), color: 'linear-gradient(90deg,#f43f5e,#f59e0b)' })), { format: (v) => num(v) });
    }
    rejectGrid.appendChild(cardEl);
  });
  view.appendChild(rejectGrid);

  const ruleCard = el('div', { class: 'card', style: 'margin-top:14px' });
  ruleCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Transformation Rules' }), el('p', { text: 'Rules applied to every staged row before it reaches the warehouse' })]),
    badge('data quality gate', 'violet'),
  ]));
  const rules = [
    ['Referential integrity', 'Student, course, instructor, department and term codes must exist in the source registry'],
    ['Type conformance', 'Numeric measures are cast; unparsable values are rejected rather than defaulted'],
    ['Range validation', 'Scores must sit between 0 and 100, GPA between 0 and 4, attendance flags binary'],
    ['Business rule coherence', 'Sessions attended cannot exceed sessions held, level must be between 1 and 7'],
    ['Grain uniqueness', 'Fact keys are unique and every row is loaded once, protecting against duplicate batches'],
    ['SCD2 integrity', 'Each student has exactly one current version and validity windows never overlap'],
    ['Null key protection', 'Facts with unresolved surrogate keys are rejected and reported'],
  ];
  rules.forEach(([name, text]) => {
    ruleCard.appendChild(el('div', { class: 'step-row' }, [
      el('div', { class: 'step-index', text: '✓' }),
      el('div', {}, [el('div', { class: 'step-name', text: name }), el('div', { class: 'step-meta', text })]),
      badge('enforced', 'green'),
    ]));
  });
  view.appendChild(ruleCard);
};
