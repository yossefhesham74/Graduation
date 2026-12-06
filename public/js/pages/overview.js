window.Pages = window.Pages || {};

window.Pages.overview = async function renderOverview(view) {
  const data = await api.get('/api/overview');
  const k = data.kpis;
  view.innerHTML = '';

  const scoreDelta = deltaTone(k.avg_score, data.previous.prev_score);
  const passDelta = deltaTone(k.pass_rate, data.previous.prev_pass);
  const attendanceDelta = deltaTone(k.attendance_rate, data.previous.prev_attendance);

  const kpiGrid = el('div', { class: 'grid kpi-grid' }, [
    kpi('Students Tracked', num(k.students), `${num(k.active_students)} current records`),
    kpi('Graded Exams', num(k.exams), `${num(k.enrollments)} course enrollments`),
    kpi('Average Score', Number(k.avg_score).toFixed(2), 'out of 100', scoreDelta),
    kpi('Pass Rate', pct(k.pass_rate), 'score of 50 and above', passDelta),
    kpi('Attendance Rate', pct(k.attendance_rate), `${num(k.attendance_rows)} session records`, attendanceDelta),
    kpi('Graduates', num(k.graduates), `average GPA ${Number(k.avg_gpa).toFixed(2)}`),
  ]);
  view.appendChild(kpiGrid);

  const trendCard = card('Performance Trend', 'Average score and pass rate across semesters', el('div', { id: 'trend-chart' }));
  const deptCard = card('Department League', 'Average score by department', el('div', { id: 'dept-chart' }), badge(`${data.departments.length} departments`, 'blue'));
  view.appendChild(el('div', { class: 'grid two-col', style: 'margin-top:14px' }, [trendCard, deptCard]));

  Charts.lineChart(document.getElementById('trend-chart'), data.trend.map((t) => t.term.replace(/ \d{4}\/\d{4}$/, '')), [
    { name: 'Average score', values: data.trend.map((t) => t.avg_score), color: '#38bdf8' },
    { name: 'Pass rate', values: data.trend.map((t) => t.pass_rate), color: '#22c55e' },
  ], { min: 40, max: 100, yFormat: (v) => Math.round(v), height: 240 });

  Charts.horizontalBars(document.getElementById('dept-chart'), data.departments
    .map((d) => ({ label: d.department, value: d.avg_score }))
    .sort((a, b) => b.value - a.value), { format: (v) => Number(v).toFixed(1) });

  const distCard = card('Grade Distribution', 'Letter grade mix across all exams', el('div', { id: 'dist-chart' }));
  const attendanceCard = card('Attendance Impact', 'Average score by attendance band', el('div', { id: 'attendance-chart' }), badge('correlation view', 'violet'));
  view.appendChild(el('div', { class: 'grid two-col', style: 'margin-top:14px' }, [distCard, attendanceCard]));

  Charts.donutChart(document.getElementById('dist-chart'), data.gradeDistribution.map((g) => ({
    label: `${g.letter} · ${g.students} exams`,
    value: g.students,
    color: g.letter === 'F' ? '#f43f5e' : g.letter.startsWith('A') ? '#22c55e' : g.letter.startsWith('B') ? '#38bdf8' : g.letter.startsWith('C') ? '#6366f1' : '#f59e0b',
  })), { centerSub: 'EXAMS', valueFormat: (v) => num(v) });

  Charts.barChart(document.getElementById('attendance-chart'), data.attendanceVsScore.map((a) => a.bucket), data.attendanceVsScore.map((a) => a.avg_score), {
    max: 100,
    colors: ['#f43f5e', '#f59e0b', '#eab308', '#38bdf8', '#22c55e'],
    valueFormat: (v) => Number(v).toFixed(1),
    height: 220,
  });

  const sectionTitle = el('div', { class: 'section-title' }, [
    el('h2', { text: 'Operational Detail' }),
    el('span', { text: 'Course, instructor and cohort breakdowns refreshed by the last pipeline run' }),
  ]);
  view.appendChild(sectionTitle);

  const courseCard = card('Courses Requiring Attention', 'Lowest pass rates with graded volume above threshold', table([
    { key: 'course', label: 'Course' },
    { key: 'department', label: 'Department' },
    { key: 'exams', label: 'Exams', align: 'right' },
    { key: 'avg_score', label: 'Avg score', align: 'right', render: (r) => Number(r.avg_score).toFixed(1) },
    { key: 'pass_rate', label: 'Pass rate', align: 'right', render: (r) => badge(pct(r.pass_rate), r.pass_rate < 60 ? 'red' : r.pass_rate < 75 ? 'amber' : 'green') },
  ], data.courseHealth, { onRow: (row) => toast(`${row.course}: ${row.failures} failures recorded`) }));

  const atRiskCard = card('Students Flagged for Advising', 'Average score below 62 or three or more failed exams', table([
    { key: 'name', label: 'Student' },
    { key: 'department', label: 'Department' },
    { key: 'avg_score', label: 'Avg score', align: 'right', render: (r) => Number(r.avg_score).toFixed(1) },
    { key: 'failures', label: 'Failures', align: 'right' },
  ], data.atRisk), badge('advising queue', 'red'));

  view.appendChild(el('div', { class: 'grid two-col', style: 'margin-top:14px' }, [courseCard, atRiskCard]));

  const gradCard = card('Graduation Outcomes', 'Graduates, GPA and time to degree by department', table([
    { key: 'department', label: 'Department' },
    { key: 'graduates', label: 'Graduates', align: 'right' },
    { key: 'avg_gpa', label: 'Avg GPA', align: 'right', render: (r) => Number(r.avg_gpa).toFixed(2) },
    { key: 'avg_years', label: 'Avg years', align: 'right', render: (r) => Number(r.avg_years).toFixed(2) },
    { key: 'honors', label: 'Honors', align: 'right' },
  ], data.graduation));

  const cohortCard = card('Cohort Comparison', 'Scholarship, gender and level profiles', el('div', { id: 'cohort-body' }));
  view.appendChild(el('div', { class: 'grid two-col', style: 'margin-top:14px' }, [gradCard, cohortCard]));

  const cohortBody = document.getElementById('cohort-body');
  const scholarshipRows = data.scholarship.map((s) => ({ label: s.cohort, value: s.avg_score }));
  const genderRows = data.gender.map((g) => ({ label: g.gender, value: g.avg_score }));
  const levelRows = data.levelPerformance.map((l) => ({ label: `Level ${l.level}`, value: l.avg_score }));
  cohortBody.appendChild(el('div', { class: 'mini-note', text: 'Average score by cohort' }));
  Charts.horizontalBars(cohortBody, [...scholarshipRows, ...genderRows], { format: (v) => Number(v).toFixed(1) });
  cohortBody.appendChild(el('div', { class: 'mini-note', text: 'Average score by student level', style: 'margin-top:14px' }));
  Charts.horizontalBars(cohortBody, levelRows, { format: (v) => Number(v).toFixed(1) });

  const insightCard = card('Key Findings', 'Generated from the current warehouse snapshot', el('div', { class: 'insight-list' },
    data.insights.slice(0, 4).map((i) => el('div', { class: `insight ${i.tone}` }, [
      el('div', {}, [el('h4', { text: i.title }), el('p', { text: i.body })]),
    ]))));
  view.appendChild(el('div', { style: 'margin-top:14px' }, [insightCard]));
};
