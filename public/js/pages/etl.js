window.Pages = window.Pages || {};

window.Pages.etl = async function renderEtl(view) {
  const runs = await api.get('/api/etl/runs');
  const latest = runs.length ? await api.get(`/api/etl/runs/${runs[0].run_id}`) : null;
  const quality = await api.get('/api/quality');
  view.innerHTML = '';

  const totalRows = latest ? latest.run.rows_loaded : 0;
  const flowCard = el('div', { class: 'card' });
  flowCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Pipeline Architecture' }), el('p', { text: 'Source extract, staging, transform, dimensional load, aggregate refresh' })]),
    badge(latest ? `run #${latest.run.run_id} · ${latest.run.status}` : 'no runs', latest && latest.run.status === 'Succeeded' ? 'green' : 'amber'),
  ]));
  const flow = el('div', { class: 'flow' });
  const nodes = [
    { title: '1 · Extract', text: 'Source tables copied into raw staging with a batch identifier', count: null },
    { title: '2 · Transform', text: 'Type casting, referential validation, range checks and rejects capture', count: latest ? latest.steps.find((s) => s.layer === 'Transform') : null },
    { title: '3 · Dimension Load', text: 'Conformed dimensions plus SCD2 versioning with validity windows', count: null },
    { title: '4 · Fact Load', text: 'Surrogate key resolution using the version valid at event time', count: null },
    { title: '5 · Aggregates', text: 'Summary tables rebuilt for fast analytical access', count: null },
  ];
  nodes.forEach((node) => {
    const box = el('div', { class: 'flow-node' }, [el('h5', { text: node.title }), el('p', { text: node.text })]);
    if (node.count) box.appendChild(el('div', { class: 'count', text: num(node.count.rows_out) }));
    flow.appendChild(box);
  });
  flowCard.appendChild(flow);
  view.appendChild(flowCard);

  const kpiGrid = el('div', { class: 'grid kpi-grid', style: 'margin-top:14px' }, [
    kpi('Rows Extracted', num(latest ? latest.run.rows_in : 0), 'current staging batch'),
    kpi('Warehouse Rows', num(totalRows), 'across four fact tables'),
    kpi('Rejected Rows', num(latest ? latest.run.rows_rejected : 0), 'captured with reasons'),
    kpi('Pipeline Duration', latest ? `${(latest.run.duration_ms / 1000).toFixed(2)}s` : '—', 'end to end'),
    kpi('Quality Score', latest ? pct(latest.run.quality_score) : '—', `${latest ? latest.checks.filter((c) => c.status === 'Failed').length : 0} blocking checks`),
  ]);
  view.appendChild(kpiGrid);

  const stepsCard = el('div', { class: 'card', style: 'margin-top:14px' });
  stepsCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Step Level Execution' }), el('p', { text: 'Sequence, layer, row counts and timing of the latest run' })]),
    el('button', {
      class: 'btn small',
      text: 'Re-run now',
      onclick: async (event) => {
        const btn = event.currentTarget;
        btn.disabled = true;
        btn.textContent = 'Running…';
        try {
          const result = await api.post('/api/etl/run', { source: 'ETL Page' });
          toast(`Run #${result.runId} completed in ${(result.duration / 1000).toFixed(2)}s`);
          await refreshHealth();
          await window.Pages.etl(view);
        } catch (error) {
          toast(error.message);
          btn.disabled = false;
          btn.textContent = 'Re-run now';
        }
      },
    }),
  ]));
  if (latest) {
    const body = el('div');
    latest.steps.forEach((step) => {
      body.appendChild(el('div', { class: 'step-row' }, [
        el('div', { class: 'step-index', text: step.step_no }),
        el('div', {}, [
          el('div', { class: 'step-name', text: step.step_name }),
          el('div', { class: 'step-meta', text: `${step.layer} · in ${num(step.rows_in)} · out ${num(step.rows_out)} · rejected ${num(step.rows_rejected)} · ${step.message || ''}` }),
        ]),
        el('div', {}, [badge(step.status, 'green'), el('div', { class: 'step-meta', style: 'text-align:right', text: `${step.duration_ms} ms` })]),
      ]));
    });
    stepsCard.appendChild(body);
  } else {
    stepsCard.appendChild(el('div', { class: 'empty', text: 'No pipeline runs recorded yet' }));
  }
  view.appendChild(stepsCard);

  const historyCard = el('div', { class: 'card', style: 'margin-top:14px' });
  historyCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Run History' }), el('p', { text: 'Every execution is logged with row counts, rejects and quality score' })]),
    badge(`${runs.length} runs`, 'slate'),
  ]));
  historyCard.appendChild(table([
    { key: 'run_id', label: 'Run', align: 'right', render: (r) => `#${r.run_id}` },
    { key: 'started_at', label: 'Started', render: (r) => new Date(r.started_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) },
    { key: 'trigger_source', label: 'Trigger' },
    { key: 'status', label: 'Status', render: (r) => badge(r.status, r.status === 'Succeeded' ? 'green' : 'red') },
    { key: 'rows_in', label: 'Extracted', align: 'right', render: (r) => num(r.rows_in) },
    { key: 'rows_loaded', label: 'Loaded', align: 'right', render: (r) => num(r.rows_loaded) },
    { key: 'rows_rejected', label: 'Rejected', align: 'right', render: (r) => num(r.rows_rejected) },
    { key: 'quality_score', label: 'Quality', align: 'right', render: (r) => pct(r.quality_score) },
    { key: 'duration_ms', label: 'Duration', align: 'right', render: (r) => `${(r.duration_ms / 1000).toFixed(2)}s` },
  ], runs, {
    onRow: async (row) => {
      const detail = await api.get(`/api/etl/runs/${row.run_id}`);
      const modal = openModal([
        el('div', { class: 'modal-head' }, [
          el('div', {}, [
            el('h3', { text: `Pipeline run #${detail.run.run_id}` }),
            el('p', { text: `${detail.run.trigger_source} · ${new Date(detail.run.started_at).toLocaleString('en-GB')} · ${detail.run.status}` }),
          ]),
          el('button', { class: 'close-x', text: '×', onclick: closeModal }),
        ]),
        table([
          { key: 'step_no', label: '#', align: 'right' },
          { key: 'step_name', label: 'Step' },
          { key: 'layer', label: 'Layer' },
          { key: 'rows_in', label: 'In', align: 'right', render: (r) => num(r.rows_in) },
          { key: 'rows_out', label: 'Out', align: 'right', render: (r) => num(r.rows_out) },
          { key: 'rows_rejected', label: 'Rejected', align: 'right', render: (r) => num(r.rows_rejected) },
          { key: 'duration_ms', label: 'ms', align: 'right' },
        ], detail.steps),
        el('div', { class: 'section-title' }, [el('h2', { text: 'Quality checks' })]),
        table([
          { key: 'check_name', label: 'Check' },
          { key: 'category', label: 'Category' },
          { key: 'failed_rows', label: 'Failed rows', align: 'right', render: (r) => num(r.failed_rows) },
          { key: 'status', label: 'Status', render: (r) => badge(r.status, r.status === 'Passed' ? 'green' : r.status === 'Failed' ? 'red' : 'amber') },
        ], detail.checks),
      ]);
      return modal;
    },
  }));
  view.appendChild(historyCard);
};
