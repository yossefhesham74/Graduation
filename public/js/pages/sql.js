window.Pages = window.Pages || {};

window.Pages.sql = async function renderSql(view) {
  const queries = await api.get('/api/sample-queries');
  view.innerHTML = '';

  const local = { sql: queries[0].sql };

  const layout = el('div', { class: 'grid two-col' });

  const editorCard = el('div', { class: 'card' });
  editorCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Query Editor' }), el('p', { text: 'Read only access to the dimensional model' })]),
    badge('SELECT only', 'green'),
  ]));
  const textarea = el('textarea', { spellcheck: 'false' });
  textarea.value = local.sql;
  editorCard.appendChild(textarea);
  const actions = el('div', { class: 'controls', style: 'margin-top:12px' });
  const runBtn = el('button', { class: 'btn', text: 'Run query' });
  const clearBtn = el('button', { class: 'btn ghost', text: 'Clear' });
  const timer = el('span', { class: 'pill', text: 'ready' });
  actions.appendChild(runBtn);
  actions.appendChild(clearBtn);
  actions.appendChild(timer);
  editorCard.appendChild(actions);

  const libraryCard = el('div', { class: 'card' });
  libraryCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Business Question Library' }), el('p', { text: 'Pick a question and it loads the matching query' })]),
    badge(`${queries.length} queries`, 'violet'),
  ]));
  const list = el('div', { class: 'insight-list scroll-y' });
  queries.forEach((q) => {
    const item = el('div', { class: 'insight neutral', style: 'cursor:pointer' }, [
      el('div', {}, [
        el('h4', { text: q.title }),
        el('p', { text: q.question }),
      ]),
    ]);
    item.addEventListener('click', () => {
      local.sql = q.sql;
      textarea.value = q.sql;
      list.querySelectorAll('.insight').forEach((n) => n.classList.remove('active'));
      item.classList.add('active');
    });
    list.appendChild(item);
  });
  libraryCard.appendChild(list);

  layout.appendChild(editorCard);
  layout.appendChild(libraryCard);
  view.appendChild(layout);

  const resultCard = el('div', { class: 'card', style: 'margin-top:14px' });
  resultCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Result Set' }), el('p', { text: 'Rows are capped at 200 by the workbench guard' })]),
    badge('sql.js engine', 'blue'),
  ]));
  const resultZone = el('div', { class: 'query-result' });
  resultCard.appendChild(resultZone);
  view.appendChild(resultCard);

  async function execute() {
    timer.textContent = 'running…';
    resultZone.innerHTML = '';
    resultZone.appendChild(loading('Executing query'));
    try {
      const result = await api.post('/api/sql', { sql: textarea.value, limit: 200 });
      resultZone.innerHTML = '';
      timer.textContent = `${result.rowCount} rows · ${result.durationMs} ms`;
      if (!result.rows.length) {
        resultZone.appendChild(el('div', { class: 'empty', text: 'Query returned no rows' }));
        return;
      }
      resultZone.appendChild(table(
        result.columns.map((c) => ({ key: c, label: c, align: typeof result.rows[0][c] === 'number' ? 'right' : 'left', render: (r) => (typeof r[c] === 'number' ? num(r[c], Number.isInteger(r[c]) ? 0 : 2) : r[c]) })),
        result.rows,
      ));
    } catch (error) {
      resultZone.innerHTML = '';
      timer.textContent = 'error';
      resultZone.appendChild(el('div', { class: 'empty', text: error.message }));
    }
  }

  runBtn.addEventListener('click', execute);
  clearBtn.addEventListener('click', () => { textarea.value = ''; resultZone.innerHTML = ''; timer.textContent = 'ready'; });
  textarea.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      execute();
    }
  });

  await execute();
};
