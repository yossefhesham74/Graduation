window.Pages = window.Pages || {};

window.Pages.students = async function renderStudents(view) {
  const reference = await api.get('/api/reference');
  view.innerHTML = '';

  const local = { search: '', department: 'ALL', level: 'ALL', page: 1, size: 20 };

  const filterCard = el('div', { class: 'card' });
  filterCard.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Student Directory' }), el('p', { text: 'Current slowly changing dimension version with performance summary' })]),
    badge('dim_student', 'blue'),
  ]));
  const controls = el('div', { class: 'controls' });
  const search = el('input', { type: 'search', placeholder: 'Name or student code' });
  const dept = el('select', {});
  dept.appendChild(el('option', { value: 'ALL', text: 'All departments' }));
  reference.departments.forEach((d) => dept.appendChild(el('option', { value: d.name, text: d.name })));
  const level = el('select', {});
  level.appendChild(el('option', { value: 'ALL', text: 'All levels' }));
  [1, 2, 3, 4].forEach((l) => level.appendChild(el('option', { value: String(l), text: `Level ${l}` })));
  const field = (label, input) => el('div', { class: 'field' }, [el('label', { text: label }), input]);
  controls.appendChild(field('Search', search));
  controls.appendChild(field('Department', dept));
  controls.appendChild(field('Level', level));
  filterCard.appendChild(controls);
  const grid = el('div', { style: 'margin-top:14px' });
  const pager = el('div', { class: 'controls', style: 'margin-top:12px;justify-content:flex-end' });
  filterCard.appendChild(grid);
  filterCard.appendChild(pager);
  view.appendChild(filterCard);

  async function load() {
    grid.innerHTML = '';
    grid.appendChild(loading('Loading students'));
    const data = await api.get(`/api/students?search=${encodeURIComponent(local.search)}&department=${encodeURIComponent(local.department)}&level=${local.level}&page=${local.page}&size=${local.size}`);
    grid.innerHTML = '';
    if (!data.rows.length) {
      grid.appendChild(el('div', { class: 'empty', text: 'No students match the current filters' }));
      pager.innerHTML = '';
      return;
    }
    grid.appendChild(table([
      { key: 'code', label: 'Student code', render: (r) => el('span', { class: 'mono', text: r.code }) },
      { key: 'name', label: 'Name' },
      { key: 'department', label: 'Department' },
      { key: 'level', label: 'Level', align: 'right' },
      { key: 'governorate', label: 'Governorate' },
      { key: 'scholarship', label: 'Scholarship', render: (r) => (r.scholarship === 'Yes' ? badge('Scholarship', 'violet') : badge('Regular', 'slate')) },
      { key: 'versions', label: 'SCD versions', align: 'right', render: (r) => (Number(r.versions) > 1 ? badge(`${r.versions} versions`, 'amber') : badge('1', 'slate')) },
      { key: 'exams', label: 'Exams', align: 'right' },
      { key: 'avg_score', label: 'Avg score', align: 'right', render: (r) => (r.avg_score === null ? '—' : badge(Number(r.avg_score).toFixed(1), r.avg_score >= 75 ? 'green' : r.avg_score >= 60 ? 'blue' : 'red')) },
    ], data.rows, {
      onRow: async (row) => {
        const history = await api.get(`/api/students/${encodeURIComponent(row.code)}`);
        openModal([
          el('div', { class: 'modal-head' }, [
            el('div', {}, [
              el('h3', { text: row.name }),
              el('p', { text: `${row.code} · ${row.department} · Level ${row.level} · ${row.governorate}` }),
            ]),
            el('button', { class: 'close-x', text: '×', onclick: closeModal }),
          ]),
          el('div', { class: 'section-title', style: 'margin-top:0' }, [el('h2', { text: 'Dimension history' })]),
          table([
            { key: 'version_no', label: 'Version', align: 'right' },
            { key: 'level', label: 'Level', align: 'right' },
            { key: 'city', label: 'City' },
            { key: 'status', label: 'Status', render: (r) => badge(r.status, r.status === 'Active' ? 'green' : 'violet') },
            { key: 'department', label: 'Department' },
            { key: 'valid_from', label: 'Valid from' },
            { key: 'valid_to', label: 'Valid to', render: (r) => (r.valid_to === '9999-12-31' ? badge('current', 'green') : r.valid_to) },
          ], history.versions),
          el('div', { class: 'section-title' }, [el('h2', { text: 'Exam results' })]),
          el('div', { class: 'table-wrap scroll-y' }, [table([
            { key: 'course', label: 'Course' },
            { key: 'term', label: 'Term' },
            { key: 'score', label: 'Score', align: 'right', render: (r) => Number(r.score).toFixed(1) },
            { key: 'letter', label: 'Grade', render: (r) => badge(r.letter, r.letter.startsWith('A') ? 'green' : r.letter.startsWith('B') ? 'blue' : r.letter === 'F' ? 'red' : 'slate') },
            { key: 'attempt', label: 'Attempt', align: 'right' },
          ], history.grades)]),
          el('div', { class: 'section-title' }, [el('h2', { text: 'Attendance per semester' })]),
          table([
            { key: 'term', label: 'Term' },
            { key: 'enrollments', label: 'Courses', align: 'right' },
            { key: 'attendance_rate', label: 'Attendance', align: 'right', render: (r) => pct(r.attendance_rate) },
          ], history.attendance),
        ]);
      },
    }));

    pager.innerHTML = '';
    const pages = Math.max(1, Math.ceil(data.total / data.size));
    pager.appendChild(el('span', { class: 'pill', text: `Page ${data.page} of ${pages} · ${num(data.total)} students` }));
    const prev = el('button', { class: 'btn ghost small', text: 'Previous' });
    const next = el('button', { class: 'btn ghost small', text: 'Next' });
    prev.disabled = data.page <= 1;
    next.disabled = data.page >= pages;
    prev.addEventListener('click', () => { local.page -= 1; load(); });
    next.addEventListener('click', () => { local.page += 1; load(); });
    pager.appendChild(prev);
    pager.appendChild(next);
  }

  let timer = null;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { local.search = search.value.trim(); local.page = 1; load(); }, 260);
  });
  dept.addEventListener('change', () => { local.department = dept.value; local.page = 1; load(); });
  level.addEventListener('change', () => { local.level = level.value; local.page = 1; load(); });

  await load();
};
