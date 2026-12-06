window.Pages = window.Pages || {};

window.Pages.insights = async function renderInsights(view) {
  const data = await api.get('/api/overview');
  view.innerHTML = '';

  const summary = el('div', { class: 'card' });
  summary.appendChild(el('div', { class: 'card-head' }, [
    el('div', {}, [el('h3', { text: 'Analytical Findings' }), el('p', { text: 'Findings derived from the dimensional model, ordered by business impact' })]),
    badge(`${data.insights.length} findings`, 'violet'),
  ]));
  const list = el('div', { class: 'insight-list' });
  data.insights.forEach((item) => {
    list.appendChild(el('div', { class: `insight ${item.tone}` }, [
      el('div', {}, [el('h4', { text: item.title }), el('p', { text: item.body })]),
    ]));
  });
  summary.appendChild(list);
  view.appendChild(summary);

  view.appendChild(el('div', { class: 'section-title' }, [
    el('h2', { text: 'Evidence' }),
    el('span', { text: 'Supporting aggregations behind each finding' }),
  ]));

  const attendanceCard = card('Attendance versus Outcome', 'Students grouped by enrollment attendance rate', el('div', { id: 'ins-att' }));
  const riskCard = card('Academic Risk Concentration', 'Courses ordered by pass rate ascending', el('div', { id: 'ins-risk' }));
  view.appendChild(el('div', { class: 'grid two-col' }, [attendanceCard, riskCard]));

  Charts.barChart(document.getElementById('ins-att'), data.attendanceVsScore.map((a) => a.bucket), data.attendanceVsScore.map((a) => a.avg_score), {
    max: 100,
    colors: ['#f43f5e', '#f59e0b', '#eab308', '#38bdf8', '#22c55e'],
    valueFormat: (v) => Number(v).toFixed(1),
    height: 230,
  });
  const riskBody = document.getElementById('ins-risk');
  Charts.horizontalBars(riskBody, data.courseHealth.slice(0, 8).map((c) => ({ label: c.course, value: c.pass_rate, color: 'linear-gradient(90deg,#f43f5e,#f59e0b)' })), { format: (v) => pct(v) });

  const genderCard = card('Cohort Performance', 'Average score by gender and scholarship status', el('div', { id: 'ins-cohort' }));
  const goveCard = card('Regional Performance', 'Students and average score per governorate', el('div', { id: 'ins-gove' }));
  view.appendChild(el('div', { class: 'grid two-col', style: 'margin-top:14px' }, [genderCard, goveCard]));

  const cohortBody = document.getElementById('ins-cohort');
  Charts.horizontalBars(cohortBody, [
    ...data.gender.map((g) => ({ label: g.gender, value: g.avg_score, color: 'linear-gradient(90deg,#38bdf8,#6366f1)' })),
    ...data.scholarship.map((s) => ({ label: s.cohort, value: s.avg_score, color: 'linear-gradient(90deg,#a855f7,#6366f1)' })),
    ...data.levelPerformance.map((l) => ({ label: `Level ${l.level}`, value: l.avg_score, color: 'linear-gradient(90deg,#22c55e,#14b8a6)' })),
  ], { format: (v) => Number(v).toFixed(1) });

  const goveBody = document.getElementById('ins-gove');
  Charts.barChart(goveBody, data.governorates.map((g) => g.governorate), data.governorates.map((g) => g.avg_score), {
    max: 100,
    valueFormat: (v) => Number(v).toFixed(1),
    height: 230,
  });

  const slowCard = card('Repeat Attempt Load', 'Students with the highest share of repeated exams', table([
    { key: 'name', label: 'Student' },
    { key: 'department', label: 'Department' },
    { key: 'exams', label: 'Exams', align: 'right' },
    { key: 'repeats', label: 'Repeats', align: 'right' },
    { key: 'repeat_rate', label: 'Repeat rate', align: 'right', render: (r) => badge(pct(r.repeat_rate), r.repeat_rate > 25 ? 'red' : r.repeat_rate > 12 ? 'amber' : 'green') },
    { key: 'avg_score', label: 'Avg score', align: 'right', render: (r) => Number(r.avg_score).toFixed(1) },
  ], data.slowStudents));

  const topCard = card('Top Performers', 'Highest average score with sufficient graded volume', table([
    { key: 'name', label: 'Student' },
    { key: 'department', label: 'Department' },
    { key: 'level', label: 'Level', align: 'right' },
    { key: 'exams', label: 'Exams', align: 'right' },
    { key: 'avg_score', label: 'Avg score', align: 'right', render: (r) => badge(Number(r.avg_score).toFixed(1), 'green') },
  ], data.topStudents));

  view.appendChild(el('div', { class: 'grid two-col', style: 'margin-top:14px' }, [slowCard, topCard]));

  const trendCard = card('Attendance Trend', 'Average attendance rate by semester', el('div', { id: 'ins-trend' }));
  const gradCard = card('Graduation Quality', 'Honors rate and final GPA by department', el('div', { id: 'ins-grad' }));
  view.appendChild(el('div', { class: 'grid two-col', style: 'margin-top:14px' }, [trendCard, gradCard]));

  Charts.lineChart(document.getElementById('ins-trend'), data.attendanceTrend.map((t) => t.term.replace(/ \d{4}\/\d{4}$/, '')), [
    { name: 'Attendance rate', values: data.attendanceTrend.map((t) => t.attendance_rate), color: '#14b8a6' },
  ], { min: 50, max: 100, yFormat: (v) => `${Math.round(v)}%`, height: 220 });

  const gradBody = document.getElementById('ins-grad');
  Charts.horizontalBars(gradBody, data.graduation.map((g) => ({ label: g.department, value: g.avg_gpa, color: 'linear-gradient(90deg,#22c55e,#38bdf8)' })), { format: (v) => Number(v).toFixed(2) });
  gradBody.appendChild(el('div', { style: 'margin-top:14px' }, [table([
    { key: 'department', label: 'Department' },
    { key: 'graduates', label: 'Graduates', align: 'right' },
    { key: 'honor_rate', label: 'Honors', align: 'right', render: (r) => pct(r.honor_rate) },
  ], data.graduation)]));
};
