const db = require('./db');
const { round } = require('./util');

function kpis() {
  const base = db.one(`SELECT
      (SELECT COUNT(*) FROM fact_enrollment) AS enrollments,
      (SELECT COUNT(*) FROM fact_grade) AS exams,
      (SELECT COUNT(*) FROM fact_attendance) AS attendance_rows,
      (SELECT COUNT(DISTINCT s.student_code) FROM fact_enrollment f JOIN dim_student s ON s.student_key = f.student_key) AS students,
      (SELECT ROUND(AVG(score), 2) FROM fact_grade) AS avg_score,
      (SELECT ROUND(AVG(passed) * 100, 2) FROM fact_grade) AS pass_rate,
      (SELECT ROUND(AVG(attendance_rate) * 100, 2) FROM fact_enrollment) AS attendance_rate,
      (SELECT COUNT(*) FROM fact_graduation) AS graduates,
      (SELECT ROUND(AVG(final_gpa), 2) FROM fact_graduation) AS avg_gpa,
      (SELECT ROUND(AVG(years_to_graduate), 2) FROM fact_graduation) AS avg_years,
      (SELECT COUNT(*) FROM dim_student WHERE is_current = 1) AS active_students,
      (SELECT COUNT(*) FROM dim_course) AS courses,
      (SELECT COUNT(*) FROM dim_instructor) AS instructors`) || {};
  const previous = db.one(`SELECT
      (SELECT ROUND(AVG(score), 2) FROM fact_grade g JOIN dim_term t ON t.term_key = g.term_key WHERE t.term_code = '2025-F') AS prev_score,
      (SELECT ROUND(AVG(passed) * 100, 2) FROM fact_grade g JOIN dim_term t ON t.term_key = g.term_key WHERE t.term_code = '2025-F') AS prev_pass,
      (SELECT ROUND(AVG(attendance_rate) * 100, 2) FROM fact_enrollment e JOIN dim_term t ON t.term_key = e.term_key WHERE t.term_code = '2025-F') AS prev_attendance`) || {};
  return { base, previous };
}

function trend() {
  return db.query(`SELECT t.term_name AS term, t.term_code AS code,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate,
      COUNT(*) AS exams
    FROM fact_grade g JOIN dim_term t ON t.term_key = g.term_key
    GROUP BY t.term_key, t.term_name, t.term_code ORDER BY t.start_date`);
}

function attendanceTrend() {
  return db.query(`SELECT t.term_name AS term,
      ROUND(AVG(e.attendance_rate) * 100, 2) AS attendance_rate,
      COUNT(*) AS enrollments
    FROM fact_enrollment e JOIN dim_term t ON t.term_key = e.term_key
    GROUP BY t.term_key, t.term_name ORDER BY t.start_date`);
}

function departmentPerformance() {
  return db.query(`SELECT d.department_name AS department,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate,
      COUNT(*) AS exams,
      COUNT(DISTINCT g.student_key) AS students
    FROM fact_grade g JOIN dim_department d ON d.department_key = g.department_key
    GROUP BY d.department_key, d.department_name ORDER BY avg_score DESC`);
}

function courseHealth() {
  return db.query(`SELECT c.course_name AS course, c.course_code AS code, d.department_name AS department,
      c.credit_hours AS credits,
      COUNT(*) AS exams,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate,
      SUM(CASE WHEN g.passed = 0 THEN 1 ELSE 0 END) AS failures,
      ROUND(AVG(e.attendance_rate) * 100, 2) AS attendance_rate,
      ROUND(MIN(g.score), 2) AS min_score,
      ROUND(MAX(g.score), 2) AS max_score
    FROM fact_grade g
    JOIN dim_course c ON c.course_key = g.course_key
    JOIN dim_department d ON d.department_key = g.department_key
    LEFT JOIN fact_enrollment e ON e.student_key = g.student_key AND e.course_key = g.course_key AND e.term_key = g.term_key
    GROUP BY c.course_key, c.course_name, c.course_code, d.department_name, c.credit_hours
    HAVING COUNT(*) > 20
    ORDER BY pass_rate ASC, avg_score ASC`);
}

function instructorPerformance() {
  return db.query(`SELECT i.full_name AS instructor, i.title AS title, d.department_name AS department,
      COUNT(*) AS exams,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate,
      COUNT(DISTINCT g.student_key) AS students
    FROM fact_grade g
    JOIN dim_instructor i ON i.instructor_key = g.instructor_key
    JOIN dim_department d ON d.department_key = g.department_key
    GROUP BY i.instructor_key, i.full_name, i.title, d.department_name
    HAVING COUNT(*) > 15
    ORDER BY avg_score DESC`);
}

function gradeDistribution() {
  return db.query(`SELECT s.letter AS letter, s.classification AS classification,
      COUNT(*) AS students, ROUND(AVG(g.score), 2) AS avg_score
    FROM fact_grade g JOIN dim_grade_scale s ON s.grade_key = g.grade_letter_key
    GROUP BY s.letter, s.classification, s.min_score ORDER BY s.min_score DESC`);
}

function levelPerformance() {
  return db.query(`SELECT CAST(s.level AS TEXT) AS level,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate,
      COUNT(*) AS exams
    FROM fact_grade g JOIN dim_student s ON s.student_key = g.student_key
    GROUP BY s.level ORDER BY s.level`);
}

function governorateMix() {
  return db.query(`SELECT s.governorate AS governorate,
      COUNT(DISTINCT s.student_key) AS students,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate
    FROM fact_grade g JOIN dim_student s ON s.student_key = g.student_key
    GROUP BY s.governorate ORDER BY students DESC`);
}

function genderPerformance() {
  return db.query(`SELECT s.gender AS gender,
      COUNT(DISTINCT s.student_key) AS students,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate
    FROM fact_grade g JOIN dim_student s ON s.student_key = g.student_key
    GROUP BY s.gender`);
}

function scholarshipImpact() {
  return db.query(`SELECT CASE s.scholarship WHEN 'Yes' THEN 'Scholarship' ELSE 'Regular' END AS cohort,
      COUNT(DISTINCT s.student_key) AS students,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate,
      ROUND(AVG(e.attendance_rate) * 100, 2) AS attendance_rate
    FROM fact_grade g
    JOIN dim_student s ON s.student_key = g.student_key
    LEFT JOIN fact_enrollment e ON e.student_key = g.student_key AND e.course_key = g.course_key AND e.term_key = g.term_key
    GROUP BY cohort`);
}

function graduationOutcomes() {
  return db.query(`SELECT d.department_name AS department,
      COUNT(*) AS graduates,
      ROUND(AVG(f.final_gpa), 2) AS avg_gpa,
      ROUND(AVG(f.years_to_graduate), 2) AS avg_years,
      SUM(f.honor_flag) AS honors,
      ROUND(AVG(f.honor_flag) * 100, 2) AS honor_rate
    FROM fact_graduation f JOIN dim_department d ON d.department_key = f.department_key
    GROUP BY d.department_key, d.department_name ORDER BY graduates DESC`);
}

function graduationByYear() {
  return db.query(`SELECT CAST(d.year AS TEXT) AS year, COUNT(*) AS graduates, ROUND(AVG(f.final_gpa), 2) AS avg_gpa
    FROM fact_graduation f JOIN dim_date d ON d.date_key = f.date_key
    GROUP BY d.year ORDER BY d.year`);
}

function atRiskStudents(limit = 12) {
  return db.query(`SELECT s.student_code AS code, s.full_name AS name, s.level AS level,
      d.department_name AS department, COUNT(*) AS exams,
      ROUND(AVG(g.score), 2) AS avg_score,
      SUM(CASE WHEN g.passed = 0 THEN 1 ELSE 0 END) AS failures,
      ROUND(AVG(e.attendance_rate) * 100, 2) AS attendance_rate
    FROM fact_grade g
    JOIN dim_student s ON s.student_key = g.student_key
    JOIN dim_department d ON d.department_key = g.department_key
    LEFT JOIN fact_enrollment e ON e.student_key = g.student_key AND e.course_key = g.course_key AND e.term_key = g.term_key
    GROUP BY s.student_key, s.student_code, s.full_name, s.level, d.department_name
    HAVING AVG(g.score) < 62 OR SUM(CASE WHEN g.passed = 0 THEN 1 ELSE 0 END) >= 3
    ORDER BY avg_score ASC LIMIT ?`, [limit]);
}

function topStudents(limit = 10) {
  return db.query(`SELECT s.student_code AS code, s.full_name AS name, s.level AS level,
      d.department_name AS department,
      ROUND(AVG(g.score), 2) AS avg_score,
      COUNT(*) AS exams
    FROM fact_grade g
    JOIN dim_student s ON s.student_key = g.student_key
    JOIN dim_department d ON d.department_key = g.department_key
    GROUP BY s.student_key, s.student_code, s.full_name, s.level, d.department_name
    HAVING COUNT(*) >= 10
    ORDER BY avg_score DESC LIMIT ?`, [limit]);
}

function slowStudents(limit = 10) {
  return db.query(`SELECT s.student_code AS code, s.full_name AS name,
      d.department_name AS department,
      ROUND(AVG(g.score), 2) AS avg_score,
      COUNT(*) AS exams,
      SUM(CASE WHEN g.attempt_no > 1 THEN 1 ELSE 0 END) AS repeats,
      ROUND(100.0 * SUM(CASE WHEN g.attempt_no > 1 THEN 1 ELSE 0 END) / COUNT(*), 1) AS repeat_rate
    FROM fact_grade g
    JOIN dim_student s ON s.student_key = g.student_key
    JOIN dim_department d ON d.department_key = g.department_key
    GROUP BY s.student_key, s.student_code, s.full_name, d.department_name
    HAVING COUNT(*) >= 10
    ORDER BY repeat_rate DESC LIMIT ?`, [limit]);
}

function attendanceBuckets() {
  return db.query(`SELECT
      CASE
        WHEN attendance_rate < 0.5 THEN 'Below 50%'
        WHEN attendance_rate < 0.6 THEN '50% to 59%'
        WHEN attendance_rate < 0.75 THEN '60% to 74%'
        WHEN attendance_rate < 0.9 THEN '75% to 89%'
        ELSE '90% and above'
      END AS bucket,
      COUNT(*) AS enrollments,
      ROUND(AVG(attendance_rate) * 100, 2) AS bucket_rate
    FROM fact_enrollment GROUP BY bucket
    ORDER BY MIN(attendance_rate)`);
}

function attendanceVsScore() {
  return db.query(`SELECT
      CASE
        WHEN e.attendance_rate < 0.5 THEN 'Below 50%'
        WHEN e.attendance_rate < 0.6 THEN '50% to 59%'
        WHEN e.attendance_rate < 0.75 THEN '60% to 74%'
        WHEN e.attendance_rate < 0.9 THEN '75% to 89%'
        ELSE '90% and above'
      END AS bucket,
      ROUND(AVG(g.score), 2) AS avg_score,
      ROUND(AVG(g.passed) * 100, 2) AS pass_rate,
      COUNT(*) AS exams
    FROM fact_enrollment e
    JOIN fact_grade g ON g.student_key = e.student_key AND g.course_key = e.course_key AND g.term_key = e.term_key
    GROUP BY bucket ORDER BY MIN(e.attendance_rate)`);
}

function insights() {
  const out = [];
  const deps = departmentPerformance();
  if (deps.length) {
    const best = deps[0];
    const worst = deps[deps.length - 1];
    out.push({
      tone: 'positive',
      title: 'Highest performing department',
      body: `${best.department} leads with an average score of ${best.avg_score} and a ${best.pass_rate}% pass rate across ${best.exams} graded exams.`,
    });
    out.push({
      tone: 'negative',
      title: 'Department needing academic support',
      body: `${worst.department} records the lowest pass rate at ${worst.pass_rate}% with an average score of ${worst.avg_score}. A support plan for the first two courses is recommended.`,
    });
  }
  const courses = courseHealth();
  if (courses.length) {
    const risk = courses[0];
    out.push({
      tone: 'negative',
      title: 'Highest risk course',
      body: `${risk.course} (${risk.department}) has a ${risk.pass_rate}% pass rate and ${risk.failures} recorded failures, the weakest outcome in the catalogue.`,
    });
  }
  const link = attendanceVsScore();
  if (link.length >= 2) {
    const first = link[0];
    const last = link[link.length - 1];
    const delta = round(last.avg_score - first.avg_score, 2);
    out.push({
      tone: 'neutral',
      title: 'Attendance has a measurable impact',
      body: `Students in the ${last.bucket} attendance band average ${last.avg_score} versus ${first.avg_score} in the ${first.bucket} band, a ${delta} point gap with ${last.pass_rate}% versus ${first.pass_rate}% pass rates.`,
    });
  }
  const grad = graduationOutcomes();
  if (grad.length) {
    const honors = grad.reduce((sum, g) => sum + g.honors, 0);
    const graduates = grad.reduce((sum, g) => sum + g.graduates, 0);
    out.push({
      tone: 'positive',
      title: 'Graduation quality',
      body: `${graduates} graduates are recorded with ${honors} honors awards (${round((honors / graduates) * 100, 1)}% of the cohort) and an average final GPA of ${round(grad.reduce((s, g) => s + g.avg_gpa, 0) / grad.length, 2)}.`,
    });
  }
  const mix = genderPerformance();
  if (mix.length === 2) {
    const diff = round(Math.abs(mix[0].avg_score - mix[1].avg_score), 2);
    out.push({
      tone: 'neutral',
      title: 'Gender performance gap',
      body: `The gap between ${mix[0].gender} and ${mix[1].gender} students is ${diff} points in average score, with pass rates of ${mix[0].pass_rate}% and ${mix[1].pass_rate}%.`,
    });
  }
  const scholar = scholarshipImpact();
  if (scholar.length === 2) {
    const s = scholar[0];
    const r = scholar[1];
    out.push({
      tone: 'neutral',
      title: 'Scholarship cohort comparison',
      body: `Scholarship holders average ${s.avg_score} with ${s.attendance_rate}% attendance, compared to ${r.avg_score} and ${r.attendance_rate}% for regular students.`,
    });
  }
  const trendData = trend();
  if (trendData.length >= 2) {
    const prev = trendData[trendData.length - 2];
    const curr = trendData[trendData.length - 1];
    out.push({
      tone: curr.avg_score >= prev.avg_score ? 'positive' : 'negative',
      title: 'Term over term movement',
      body: `${curr.term} closes at ${curr.avg_score} average score against ${prev.avg_score} in ${prev.term}, a change of ${round(curr.avg_score - prev.avg_score, 2)} points.`,
    });
  }
  const risk = atRiskStudents(500);
  if (risk.length) {
    out.push({
      tone: 'negative',
      title: 'Students flagged for intervention',
      body: `${risk.length} students combine an average score below 62 or three or more failed exams, and are recommended for the academic advising queue.`,
    });
  }
  return out;
}

function schema() {
  const tables = db.query(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`);
  const catalog = tables.map((t) => {
    const columns = db.query(`PRAGMA table_info(${t.name})`).map((c) => ({ name: c.name, type: c.type, pk: c.pk === 1 }));
    let rows = 0;
    try { rows = db.scalar(`SELECT COUNT(*) FROM ${t.name}`); } catch (e) { rows = 0; }
    const layer = t.name.startsWith('src_') ? 'Source' : t.name.startsWith('stg_') ? 'Staging' : t.name.startsWith('dim_') ? 'Dimension' : t.name.startsWith('fact_') ? 'Fact' : t.name.startsWith('agg_') ? 'Aggregate' : 'Control';
    return { name: t.name, layer, rows, columns };
  });
  const relationships = [
    { from: 'fact_enrollment', to: 'dim_student', key: 'student_key', kind: 'many to one' },
    { from: 'fact_enrollment', to: 'dim_course', key: 'course_key', kind: 'many to one' },
    { from: 'fact_enrollment', to: 'dim_instructor', key: 'instructor_key', kind: 'many to one' },
    { from: 'fact_enrollment', to: 'dim_department', key: 'department_key', kind: 'many to one' },
    { from: 'fact_enrollment', to: 'dim_term', key: 'term_key', kind: 'many to one' },
    { from: 'fact_enrollment', to: 'dim_date', key: 'date_key', kind: 'many to one' },
    { from: 'fact_grade', to: 'dim_student', key: 'student_key', kind: 'many to one' },
    { from: 'fact_grade', to: 'dim_course', key: 'course_key', kind: 'many to one' },
    { from: 'fact_grade', to: 'dim_instructor', key: 'instructor_key', kind: 'many to one' },
    { from: 'fact_grade', to: 'dim_department', key: 'department_key', kind: 'many to one' },
    { from: 'fact_grade', to: 'dim_term', key: 'term_key', kind: 'many to one' },
    { from: 'fact_grade', to: 'dim_grade_scale', key: 'grade_letter_key', kind: 'many to one' },
    { from: 'fact_grade', to: 'dim_date', key: 'date_key', kind: 'many to one' },
    { from: 'fact_attendance', to: 'dim_student', key: 'student_key', kind: 'many to one' },
    { from: 'fact_attendance', to: 'dim_course', key: 'course_key', kind: 'many to one' },
    { from: 'fact_attendance', to: 'dim_department', key: 'department_key', kind: 'many to one' },
    { from: 'fact_attendance', to: 'dim_term', key: 'term_key', kind: 'many to one' },
    { from: 'fact_attendance', to: 'dim_date', key: 'date_key', kind: 'many to one' },
    { from: 'fact_graduation', to: 'dim_student', key: 'student_key', kind: 'many to one' },
    { from: 'fact_graduation', to: 'dim_department', key: 'department_key', kind: 'many to one' },
    { from: 'fact_graduation', to: 'dim_term', key: 'term_key', kind: 'many to one' },
    { from: 'fact_graduation', to: 'dim_date', key: 'date_key', kind: 'many to one' },
    { from: 'dim_course', to: 'dim_department', key: 'department_key', kind: 'many to one' },
    { from: 'dim_instructor', to: 'dim_department', key: 'department_key', kind: 'many to one' },
    { from: 'dim_student', to: 'dim_department', key: 'department_key', kind: 'many to one' },
  ];
  const busMatrix = db.query('SELECT * FROM dim_department ORDER BY department_key').map((d) => ({
    department: d.department_name,
    enrollment: db.scalar('SELECT COUNT(*) FROM fact_enrollment WHERE department_key = ?', [d.department_key]),
    grade: db.scalar('SELECT COUNT(*) FROM fact_grade WHERE department_key = ?', [d.department_key]),
    attendance: db.scalar('SELECT COUNT(*) FROM fact_attendance WHERE department_key = ?', [d.department_key]),
    graduation: db.scalar('SELECT COUNT(*) FROM fact_graduation WHERE department_key = ?', [d.department_key]),
  }));
  const facts = [
    { name: 'fact_enrollment', grain: 'One row per student per course per semester', type: 'Transaction fact', measures: 'credit hours, sessions total, sessions attended, attendance rate', dimensions: 'Date, Student, Course, Instructor, Department, Term' },
    { name: 'fact_grade', grain: 'One row per student per course per exam attempt', type: 'Transaction fact', measures: 'score, pass flag, first attempt flag, attempt number', dimensions: 'Date, Student, Course, Instructor, Department, Term, Grade Scale' },
    { name: 'fact_attendance', grain: 'One row per student per session', type: 'Transaction fact', measures: 'attended flag, session number', dimensions: 'Date, Student, Course, Department, Term' },
    { name: 'fact_graduation', grain: 'One row per graduated student', type: 'Accumulating snapshot', measures: 'years to graduate, final GPA, honor flag', dimensions: 'Date, Student, Department, Term' },
  ];
  return { catalog, relationships, busMatrix, facts };
}

function lineage() {
  const sources = [
    { table: 'src_student', label: 'Student master', rows: db.scalar('SELECT COUNT(*) FROM src_student'), staging: 'stg_student_snapshot_raw', target: 'dim_student' },
    { table: 'src_student_snapshot', label: 'Student status history', rows: db.scalar('SELECT COUNT(*) FROM src_student_snapshot'), staging: 'stg_student_snapshot_raw', target: 'dim_student (SCD2)' },
    { table: 'src_enrollment', label: 'Registration feed', rows: db.scalar('SELECT COUNT(*) FROM src_enrollment'), staging: 'stg_enrollment_raw', target: 'fact_enrollment' },
    { table: 'src_grade', label: 'Examination results', rows: db.scalar('SELECT COUNT(*) FROM src_grade'), staging: 'stg_grade_raw', target: 'fact_grade' },
    { table: 'src_attendance', label: 'Session attendance', rows: db.scalar('SELECT COUNT(*) FROM src_attendance'), staging: 'stg_attendance_raw', target: 'fact_attendance' },
    { table: 'src_graduation', label: 'Graduation registry', rows: db.scalar('SELECT COUNT(*) FROM src_graduation'), staging: 'stg_graduation_raw', target: 'fact_graduation' },
    { table: 'src_course', label: 'Course catalogue', rows: db.scalar('SELECT COUNT(*) FROM src_course'), staging: 'conformed load', target: 'dim_course' },
    { table: 'src_department', label: 'Department registry', rows: db.scalar('SELECT COUNT(*) FROM src_department'), staging: 'conformed load', target: 'dim_department' },
    { table: 'src_instructor', label: 'Faculty roster', rows: db.scalar('SELECT COUNT(*) FROM src_instructor'), staging: 'conformed load', target: 'dim_instructor' },
    { table: 'src_term', label: 'Academic calendar', rows: db.scalar('SELECT COUNT(*) FROM src_term'), staging: 'conformed load', target: 'dim_term' },
  ];
  return sources;
}

function dataQuality() {
  const lastRun = db.one('SELECT * FROM etl_run ORDER BY run_id DESC LIMIT 1');
  const checks = lastRun ? db.query('SELECT * FROM dq_check WHERE run_id = ? ORDER BY check_id', [lastRun.run_id]) : [];
  const history = db.query(`SELECT run_id, started_at, status, quality_score, rows_loaded, rows_rejected, duration_ms
    FROM etl_run ORDER BY run_id DESC LIMIT 12`);
  const rejected = {
    enrollment: db.query('SELECT reject_reason AS reason, COUNT(*) AS rows FROM stg_enrollment_clean WHERE reject_reason IS NOT NULL GROUP BY reject_reason ORDER BY rows DESC'),
    grade: db.query('SELECT reject_reason AS reason, COUNT(*) AS rows FROM stg_grade_clean WHERE reject_reason IS NOT NULL GROUP BY reject_reason ORDER BY rows DESC'),
    attendance: db.query('SELECT reject_reason AS reason, COUNT(*) AS rows FROM stg_attendance_clean WHERE reject_reason IS NOT NULL GROUP BY reject_reason ORDER BY rows DESC'),
    graduation: db.query('SELECT reject_reason AS reason, COUNT(*) AS rows FROM stg_graduation_clean WHERE reject_reason IS NOT NULL GROUP BY reject_reason ORDER BY rows DESC'),
  };
  return { lastRun, checks, history, rejected };
}

function rejectedSamples(table, limit = 25) {
  const allowed = {
    enrollment: 'stg_enrollment_clean',
    grade: 'stg_grade_clean',
    attendance: 'stg_attendance_clean',
    graduation: 'stg_graduation_clean',
    student: 'stg_student_snapshot_clean',
  };
  const name = allowed[table];
  if (!name) throw new Error('unknown staging table');
  return db.query(`SELECT * FROM ${name} WHERE reject_reason IS NOT NULL LIMIT ?`, [limit]);
}

function etlRuns() {
  return db.query(`SELECT r.*, (SELECT COUNT(*) FROM etl_step s WHERE s.run_id = r.run_id) AS steps
    FROM etl_run r ORDER BY r.run_id DESC LIMIT 25`);
}

function etlRunDetail(runId) {
  const run = db.one('SELECT * FROM etl_run WHERE run_id = ?', [runId]);
  if (!run) return null;
  return {
    run,
    steps: db.query('SELECT * FROM etl_step WHERE run_id = ? ORDER BY step_no', [runId]),
    checks: db.query('SELECT * FROM dq_check WHERE run_id = ? ORDER BY check_id', [runId]),
  };
}

function students({ search = '', department = 'ALL', level = 'ALL', page = 1, size = 20 }) {
  const clauses = ['s.is_current = 1'];
  const params = [];
  if (search) {
    clauses.push('(s.full_name LIKE ? OR s.student_code LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (department !== 'ALL') {
    clauses.push('d.department_name = ?');
    params.push(department);
  }
  if (level !== 'ALL') {
    clauses.push('s.level = ?');
    params.push(Number(level));
  }
  const where = `WHERE ${clauses.join(' AND ')}`;
  const total = db.scalar(`SELECT COUNT(*) FROM dim_student s LEFT JOIN dim_department d ON d.department_key = s.department_key ${where}`, params);
  const rows = db.query(`SELECT s.student_code AS code, s.full_name AS name, s.gender AS gender,
      s.governorate AS governorate, s.city AS city, s.level AS level, s.status AS status,
      s.scholarship AS scholarship, d.department_name AS department,
      s.version_no AS versions, s.valid_from AS since,
      (SELECT COUNT(*) FROM fact_grade g WHERE g.student_key = s.student_key) AS exams,
      (SELECT ROUND(AVG(g.score), 2) FROM fact_grade g WHERE g.student_key = s.student_key) AS avg_score
    FROM dim_student s LEFT JOIN dim_department d ON d.department_key = s.department_key
    ${where} ORDER BY s.full_name LIMIT ? OFFSET ?`, [...params, size, (page - 1) * size]);
  return { rows, total, page, size };
}

function studentHistory(code) {
  const versions = db.query(`SELECT s.*, d.department_name AS department FROM dim_student s
    LEFT JOIN dim_department d ON d.department_key = s.department_key
    WHERE s.student_code = ? ORDER BY s.version_no`, [code]);
  if (!versions.length) return null;
  const current = versions.find((v) => v.is_current === 1) || versions[versions.length - 1];
  const grades = db.query(`SELECT c.course_name AS course, t.term_name AS term, g.score AS score,
      g.passed AS passed, s.letter AS letter, g.attempt_no AS attempt
    FROM fact_grade g
    JOIN dim_course c ON c.course_key = g.course_key
    JOIN dim_term t ON t.term_key = g.term_key
    JOIN dim_grade_scale s ON s.grade_key = g.grade_letter_key
    WHERE g.student_key = ? ORDER BY t.start_date DESC, c.course_name`, [current.student_key]);
  const attendance = db.query(`SELECT t.term_name AS term,
      ROUND(AVG(e.attendance_rate) * 100, 2) AS attendance_rate, COUNT(*) AS enrollments
    FROM fact_enrollment e JOIN dim_term t ON t.term_key = e.term_key
    WHERE e.student_key = ? GROUP BY t.term_key, t.term_name ORDER BY t.start_date`, [current.student_key]);
  return { versions, grades, attendance };
}

function departments() {
  return db.query('SELECT department_key AS key, department_code AS code, department_name AS name FROM dim_department ORDER BY department_name');
}

function terms() {
  return db.query('SELECT term_code AS code, term_name AS name FROM dim_term ORDER BY start_date');
}

function overview() {
  const k = kpis();
  return {
    kpis: k.base,
    previous: k.previous,
    trend: trend(),
    attendanceTrend: attendanceTrend(),
    departments: departmentPerformance(),
    gradeDistribution: gradeDistribution(),
    levelPerformance: levelPerformance(),
    attendanceBuckets: attendanceBuckets(),
    attendanceVsScore: attendanceVsScore(),
    graduationByYear: graduationByYear(),
    scholarship: scholarshipImpact(),
    gender: genderPerformance(),
    governorates: governorateMix(),
    atRisk: atRiskStudents(8),
    topStudents: topStudents(8),
    courseHealth: courseHealth().slice(0, 8),
    instructors: instructorPerformance().slice(0, 8),
    insights: insights(),
    graduation: graduationOutcomes(),
    slowStudents: slowStudents(8),
  };
}

function readOnlyQuery(sql, limit = 200) {
  const trimmed = String(sql || '').trim();
  if (!trimmed) throw new Error('query is empty');
  if (!/^select\b/i.test(trimmed)) throw new Error('only SELECT statements are allowed');
  if (/;\s*\S/.test(trimmed)) throw new Error('multiple statements are not allowed');
  const forbidden = /\b(insert|update|delete|drop|alter|create|attach|pragma|replace|vacuum)\b/i;
  if (forbidden.test(trimmed)) throw new Error('statement contains a forbidden keyword');
  const limited = /limit\s+\d+/i.test(trimmed) ? trimmed : `${trimmed} LIMIT ${limit}`;
  const started = process.hrtime.bigint();
  const rows = db.query(limited);
  const duration = Number(process.hrtime.bigint() - started) / 1e6;
  return { rows, rowCount: rows.length, columns: rows.length ? Object.keys(rows[0]) : [], durationMs: round(duration, 2) };
}

module.exports = {
  kpis, overview, insights, schema, lineage, dataQuality, rejectedSamples, etlRuns, etlRunDetail,
  students, studentHistory, departments, terms, readOnlyQuery, courseHealth, instructorPerformance,
  atRiskStudents, trend, departmentPerformance, graduationOutcomes, attendanceVsScore, gradeDistribution,
};
