window.Pages = window.Pages || {};

window.Pages.model = async function renderModel(view) {
  const [schema, lineage] = await Promise.all([api.get('/api/schema'), api.get('/api/lineage')]);
  view.innerHTML = '';

  const factsCard = el('div', { class: 'card' });
  factsCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Fact Table Grain Declaration' }), el('p', { text: 'Every fact table declares exactly one grain and a set of numeric measures' })]),
    badge('star schema', 'blue'),
  ]));
  factsCard.appendChild(table([
    { key: 'name', label: 'Fact table' },
    { key: 'type', label: 'Type', render: (r) => badge(r.type, r.type.includes('Accumulating') ? 'violet' : 'blue') },
    { key: 'grain', label: 'Declared grain' },
    { key: 'measures', label: 'Measures' },
    { key: 'dimensions', label: 'Dimensions' },
  ], schema.facts));
  view.appendChild(factsCard);

  const busCard = el('div', { class: 'card', style: 'margin-top:14px' });
  busCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Bus Matrix' }), el('p', { text: 'Conformed dimensions shared across every business process' })]),
    badge('conformed dimensions', 'green'),
  ]));
  busCard.appendChild(table([
    { key: 'department', label: 'Department dimension' },
    { key: 'enrollment', label: 'Enrollment', align: 'right', render: (r) => num(r.enrollment) },
    { key: 'grade', label: 'Grade', align: 'right', render: (r) => num(r.grade) },
    { key: 'attendance', label: 'Attendance', align: 'right', render: (r) => num(r.attendance) },
    { key: 'graduation', label: 'Graduation', align: 'right', render: (r) => num(r.graduation) },
  ], schema.busMatrix));
  view.appendChild(busCard);

  const relCard = el('div', { class: 'card', style: 'margin-top:14px' });
  relCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Foreign Key Relationships' }), el('p', { text: 'Referential paths from facts to dimensions' })]),
    badge(`${schema.relationships.length} relationships`, 'slate'),
  ]));
  relCard.appendChild(el('div', { class: 'table-wrap scroll-y' }, [table([
    { key: 'from', label: 'From', render: (r) => el('span', { class: 'mono', text: r.from }) },
    { key: 'key', label: 'Key', render: (r) => el('span', { class: 'mono', text: r.key }) },
    { key: 'to', label: 'To', render: (r) => el('span', { class: 'mono', text: r.to }) },
    { key: 'kind', label: 'Cardinality', render: (r) => badge(r.kind, 'slate') },
  ], schema.relationships)]));
  view.appendChild(relCard);

  view.appendChild(el('div', { class: 'section-title' }, [
    el('h2', { text: 'Physical Model' }),
    el('span', { text: 'Source, staging, dimension, fact and aggregate layers' }),
  ]));

  const layers = ['Source', 'Staging', 'Dimension', 'Fact', 'Aggregate', 'Control'];
  const colors = {
    Source: 'linear-gradient(140deg,#334155,#1e293b)',
    Staging: 'linear-gradient(140deg,#7c3aed,#4c1d95)',
    Dimension: 'linear-gradient(140deg,#0284c7,#0c4a6e)',
    Fact: 'linear-gradient(140deg,#059669,#065f46)',
    Aggregate: 'linear-gradient(140deg,#b45309,#78350f)',
    Control: 'linear-gradient(140deg,#475569,#1e293b)',
  };
  layers.forEach((layer) => {
    const items = schema.catalog.filter((t) => t.layer === layer);
    if (!items.length) return;
    view.appendChild(el('div', { class: 'layer-title', text: `${layer} layer · ${items.length} tables` }));
    const grid = el('div', { class: 'er-grid' });
    items.forEach((t) => {
      const box = el('div', { class: 'er-table' });
      box.appendChild(el('header', { style: `background:${colors[layer]}` }, [
        el('span', { text: t.name }),
        el('small', { text: `${num(t.rows)} rows` }),
      ]));
      t.columns.forEach((c) => {
        box.appendChild(el('div', { class: 'col' }, [
          el('span', {}, [c.pk ? el('b', { text: 'PK ' }) : null, document.createTextNode(c.name)]),
          el('span', { class: 'type-file', text: c.type || 'text' }),
        ]));
      });
      grid.appendChild(box);
    });
    view.appendChild(grid);
  });

  view.appendChild(el('div', { class: 'section-title' }, [
    el('h2', { text: 'ETL Lineage' }),
    el('span', { text: 'Source table to staging to dimensional target' }),
  ]));

  const tableCard = el('div', { class: 'card' });
  tableCard.appendChild(table([
    { key: 'label', label: 'Source entity' },
    { key: 'table', label: 'Source table', render: (r) => el('span', { class: 'mono', text: r.table }) },
    { key: 'rows', label: 'Rows', align: 'right', render: (r) => num(r.rows) },
    { key: 'staging', label: 'Staging step', render: (r) => el('span', { class: 'mono', text: r.staging }) },
    { key: 'target', label: 'Warehouse target', render: (r) => el('span', { class: 'mono', text: r.target }) },
  ], lineage));
  view.appendChild(tableCard);

  const scdCard = el('div', { class: 'card', style: 'margin-top:14px' });
  scdCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Slowly Changing Dimension Type 2' }), el('p', { text: 'dim_student keeps one row per version with validity windows' })]),
    badge('historised', 'violet'),
  ]));
  const current = schema.catalog.find((t) => t.name === 'dim_student');
  const versions = await api.get('/api/analytics/trend').catch(() => null);
  scdCard.appendChild(el('div', { class: 'mini-note', text: 'Version fields track the level, city and status of each student so historical facts keep joining to the version that was true when the event happened.' }));
  scdCard.appendChild(el('div', { class: 'grid four-col', style: 'margin-top:14px' }, [
    kpi('Dimension rows', num(current ? current.rows : 0), 'includes all versions'),
    kpi('Students historised', num(versions && versions.rows ? versions.rows.length : 0), 'tracked across semesters'),
    kpi('Tracked attributes', '5', 'level, city, status, department, scholarship'),
    kpi('Surrogate key', 'student_key', 'used by every fact table'),
  ]));
  view.appendChild(scdCard);
};
