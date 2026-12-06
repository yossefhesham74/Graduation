const db = require('./db');
const { round } = require('./util');

const CUBES = {
  academic: {
    label: 'Academic Performance',
    fact: 'fact_grade f',
    factName: 'fact_grade',
    countLabel: 'Exams',
    measure: {
      key: 'avg_score',
      label: 'Average Score',
      expression: 'ROUND(AVG(f.score), 2)',
      format: 'score',
      good: 'up',
    },
    extraMeasures: [
      { key: 'pass_rate', label: 'Pass Rate', expression: 'ROUND(AVG(f.passed) * 100, 2)', format: 'percent', good: 'up' },
      { key: 'fail_rate', label: 'Fail Rate', expression: 'ROUND((1 - AVG(f.passed)) * 100, 2)', format: 'percent', good: 'down' },
      { key: 'exams', label: 'Exams', expression: 'COUNT(*)', format: 'count', good: 'none' },
      { key: 'high_achievers', label: 'Scores Above 85', expression: 'SUM(CASE WHEN f.score >= 85 THEN 1 ELSE 0 END)', format: 'count', good: 'up' },
      { key: 'first_attempt_rate', label: 'First Attempt Rate', expression: 'ROUND(AVG(f.on_time) * 100, 2)', format: 'percent', good: 'up' },
    ],
    count: 'COUNT(*)',
    joins: [],
    dimensions: [
      { key: 'term', label: 'Semester', table: 'dim_term d', join: 'd.term_key = f.term_key', column: 'd.term_name', code: 'd.term_code', order: 'd.start_date' },
      { key: 'department', label: 'Department', table: 'dim_department d', join: 'd.department_key = f.department_key', column: 'd.department_name', order: 'd.department_name' },
      { key: 'course', label: 'Course', table: 'dim_course d', join: 'd.course_key = f.course_key', column: 'd.course_name', order: 'd.course_name' },
      { key: 'instructor', label: 'Instructor', table: 'dim_instructor d', join: 'd.instructor_key = f.instructor_key', column: 'd.full_name', order: 'd.full_name' },
      { key: 'level', label: 'Student Level', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.level', order: 'd.level' },
      { key: 'governorate', label: 'Governorate', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.governorate', order: 'd.governorate' },
      { key: 'gender', label: 'Gender', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.gender', order: 'd.gender' },
      { key: 'scholarship', label: 'Scholarship', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.scholarship', expr: "CASE {a}.scholarship WHEN 'Yes' THEN 'Scholarship' ELSE 'Regular' END", order: '2' },
      { key: 'grade_letter', label: 'Grade Letter', table: 'dim_grade_scale d', join: 'd.grade_key = f.grade_letter_key', column: 'd.letter', order: 'd.min_score DESC' },
      { key: 'semester', label: 'Season', table: 'dim_term d', join: 'd.term_key = f.term_key', column: 'd.semester', order: 'd.semester' },
      { key: 'academic_year', label: 'Academic Year', table: 'dim_term d', join: 'd.term_key = f.term_key', column: 'd.academic_year', order: 'd.academic_year' },
      { key: 'year', label: 'Exam Year', table: 'dim_date d', join: 'd.date_key = f.date_key', column: 'd.year', order: 'd.year' },
      { key: 'month', label: 'Exam Month', table: 'dim_date d', join: 'd.date_key = f.date_key', column: 'd.month_name', order: 'd.month' },
    ],
    slices: [
      { key: 'term', label: 'Semester', dimension: 'term', allLabel: 'All semesters' },
      { key: 'department', label: 'Department', dimension: 'department', allLabel: 'All departments' },
      { key: 'level', label: 'Student Level', dimension: 'level', allLabel: 'All levels' },
      { key: 'gender', label: 'Gender', dimension: 'gender', allLabel: 'All genders' },
      { key: 'scholarship', label: 'Scholarship', dimension: 'scholarship', allLabel: 'All students' },
      { key: 'governorate', label: 'Governorate', dimension: 'governorate', allLabel: 'All governorates' },
    ],
  },
  attendance: {
    label: 'Attendance & Engagement',
    fact: 'fact_enrollment f',
    factName: 'fact_enrollment',
    countLabel: 'Enrollments',
    measure: {
      key: 'attendance_rate',
      label: 'Attendance Rate',
      expression: 'ROUND(AVG(f.attendance_rate) * 100, 2)',
      format: 'percent',
      good: 'up',
    },
    extraMeasures: [
      { key: 'credits', label: 'Credit Hours', expression: 'SUM(f.credit_hours)', format: 'count', good: 'none' },
      { key: 'students', label: 'Distinct Students', expression: 'COUNT(DISTINCT f.student_key)', format: 'count', good: 'none' },
      { key: 'low_attendance', label: 'Below 60% Rate', expression: 'ROUND(AVG(CASE WHEN f.attendance_rate < 0.6 THEN 1 ELSE 0 END) * 100, 2)', format: 'percent', good: 'down' },
      { key: 'sessions', label: 'Sessions Held', expression: 'SUM(f.sessions_total)', format: 'count', good: 'none' },
    ],
    count: 'COUNT(*)',
    joins: [],
    dimensions: [
      { key: 'term', label: 'Semester', table: 'dim_term d', join: 'd.term_key = f.term_key', column: 'd.term_name', code: 'd.term_code', order: 'd.start_date' },
      { key: 'department', label: 'Department', table: 'dim_department d', join: 'd.department_key = f.department_key', column: 'd.department_name', order: 'd.department_name' },
      { key: 'course', label: 'Course', table: 'dim_course d', join: 'd.course_key = f.course_key', column: 'd.course_name', order: 'd.course_name' },
      { key: 'instructor', label: 'Instructor', table: 'dim_instructor d', join: 'd.instructor_key = f.instructor_key', column: 'd.full_name', order: 'd.full_name' },
      { key: 'level', label: 'Student Level', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.level', order: 'd.level' },
      { key: 'governorate', label: 'Governorate', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.governorate', order: 'd.governorate' },
      { key: 'gender', label: 'Gender', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.gender', order: 'd.gender' },
      { key: 'scholarship', label: 'Scholarship', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.scholarship', expr: "CASE {a}.scholarship WHEN 'Yes' THEN 'Scholarship' ELSE 'Regular' END", order: '2' },
      { key: 'course_level', label: 'Course Level', table: 'dim_course d', join: 'd.course_key = f.course_key', column: 'd.course_level', order: 'd.course_level' },
      { key: 'year', label: 'Year', table: 'dim_date d', join: 'd.date_key = f.date_key', column: 'd.year', order: 'd.year' },
    ],
    slices: [
      { key: 'term', label: 'Semester', dimension: 'term', allLabel: 'All semesters' },
      { key: 'department', label: 'Department', dimension: 'department', allLabel: 'All departments' },
      { key: 'level', label: 'Student Level', dimension: 'level', allLabel: 'All levels' },
      { key: 'gender', label: 'Gender', dimension: 'gender', allLabel: 'All genders' },
      { key: 'scholarship', label: 'Scholarship', dimension: 'scholarship', allLabel: 'All students' },
      { key: 'course', label: 'Course', dimension: 'course', allLabel: 'All courses' },
    ],
  },
  graduation: {
    label: 'Graduation Outcomes',
    fact: 'fact_graduation f',
    factName: 'fact_graduation',
    countLabel: 'Graduates',
    measure: {
      key: 'avg_gpa',
      label: 'Average Final GPA',
      expression: 'ROUND(AVG(f.final_gpa), 2)',
      format: 'gpa',
      good: 'up',
    },
    extraMeasures: [
      { key: 'graduates', label: 'Graduates', expression: 'COUNT(*)', format: 'count', good: 'none' },
      { key: 'avg_years', label: 'Average Years To Graduate', expression: 'ROUND(AVG(f.years_to_graduate), 2)', format: 'number', good: 'down' },
      { key: 'honor_rate', label: 'Honors Rate', expression: 'ROUND(AVG(f.honor_flag) * 100, 2)', format: 'percent', good: 'up' },
      { key: 'gpa_above_3', label: 'GPA Above 3.0', expression: 'ROUND(AVG(CASE WHEN f.final_gpa >= 3 THEN 1 ELSE 0 END) * 100, 2)', format: 'percent', good: 'up' },
    ],
    count: 'COUNT(*)',
    joins: [],
    dimensions: [
      { key: 'department', label: 'Department', table: 'dim_department d', join: 'd.department_key = f.department_key', column: 'd.department_name', order: 'd.department_name' },
      { key: 'term', label: 'Graduation Term', table: 'dim_term d', join: 'd.term_key = f.term_key', column: 'd.term_name', order: 'd.start_date' },
      { key: 'year', label: 'Graduation Year', table: 'dim_date d', join: 'd.date_key = f.date_key', column: 'd.year', order: 'd.year' },
      { key: 'semester', label: 'Season', table: 'dim_term d', join: 'd.term_key = f.term_key', column: 'd.semester', order: 'd.semester' },
      { key: 'gender', label: 'Gender', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.gender', order: 'd.gender' },
      { key: 'governorate', label: 'Governorate', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.governorate', order: 'd.governorate' },
      { key: 'scholarship', label: 'Scholarship', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.scholarship', expr: "CASE {a}.scholarship WHEN 'Yes' THEN 'Scholarship' ELSE 'Regular' END", order: '2' },
      { key: 'level', label: 'Final Level', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.level', order: 'd.level' },
    ],
    slices: [
      { key: 'department', label: 'Department', dimension: 'department', allLabel: 'All departments' },
      { key: 'year', label: 'Graduation Year', dimension: 'year', allLabel: 'All years' },
      { key: 'gender', label: 'Gender', dimension: 'gender', allLabel: 'All genders' },
      { key: 'governorate', label: 'Governorate', dimension: 'governorate', allLabel: 'All governorates' },
      { key: 'scholarship', label: 'Scholarship', dimension: 'scholarship', allLabel: 'All students' },
    ],
  },
  enrollment: {
    label: 'Enrollment Demand',
    fact: 'fact_enrollment f',
    factName: 'fact_enrollment',
    countLabel: 'Enrollments',
    measure: {
      key: 'enrollments',
      label: 'Enrollments',
      expression: 'COUNT(*)',
      format: 'count',
      good: 'none',
    },
    extraMeasures: [
      { key: 'students', label: 'Distinct Students', expression: 'COUNT(DISTINCT f.student_key)', format: 'count', good: 'none' },
      { key: 'credits', label: 'Credit Hours', expression: 'SUM(f.credit_hours)', format: 'count', good: 'none' },
      { key: 'load', label: 'Avg Courses Per Student', expression: 'ROUND(COUNT(*) * 1.0 / COUNT(DISTINCT f.student_key), 2)', format: 'number', good: 'none' },
      { key: 'attendance_rate', label: 'Attendance Rate', expression: 'ROUND(AVG(f.attendance_rate) * 100, 2)', format: 'percent', good: 'up' },
    ],
    count: 'COUNT(*)',
    joins: [],
    dimensions: [
      { key: 'term', label: 'Semester', table: 'dim_term d', join: 'd.term_key = f.term_key', column: 'd.term_name', code: 'd.term_code', order: 'd.start_date' },
      { key: 'department', label: 'Department', table: 'dim_department d', join: 'd.department_key = f.department_key', column: 'd.department_name', order: 'd.department_name' },
      { key: 'course', label: 'Course', table: 'dim_course d', join: 'd.course_key = f.course_key', column: 'd.course_name', order: 'd.course_name' },
      { key: 'instructor', label: 'Instructor', table: 'dim_instructor d', join: 'd.instructor_key = f.instructor_key', column: 'd.full_name', order: 'd.full_name' },
      { key: 'level', label: 'Student Level', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.level', order: 'd.level' },
      { key: 'gender', label: 'Gender', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.gender', order: 'd.gender' },
      { key: 'governorate', label: 'Governorate', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.governorate', order: 'd.governorate' },
      { key: 'scholarship', label: 'Scholarship', table: 'dim_student d', join: 'd.student_key = f.student_key', column: 'd.scholarship', expr: "CASE {a}.scholarship WHEN 'Yes' THEN 'Scholarship' ELSE 'Regular' END", order: '2' },
      { key: 'course_level', label: 'Course Level', table: 'dim_course d', join: 'd.course_key = f.course_key', column: 'd.course_level', order: 'd.course_level' },
      { key: 'year', label: 'Year', table: 'dim_date d', join: 'd.date_key = f.date_key', column: 'd.year', order: 'd.year' },
    ],
    slices: [
      { key: 'term', label: 'Semester', dimension: 'term', allLabel: 'All semesters' },
      { key: 'department', label: 'Department', dimension: 'department', allLabel: 'All departments' },
      { key: 'level', label: 'Student Level', dimension: 'level', allLabel: 'All levels' },
      { key: 'gender', label: 'Gender', dimension: 'gender', allLabel: 'All genders' },
      { key: 'scholarship', label: 'Scholarship', dimension: 'scholarship', allLabel: 'All students' },
      { key: 'course', label: 'Course', dimension: 'course', allLabel: 'All courses' },
    ],
  },
};

function cubeInfo() {
  return Object.entries(CUBES).map(([key, cube]) => ({
    key,
    label: cube.label,
    measure: cube.measure,
    countLabel: cube.countLabel,
    dimensions: cube.dimensions.map((d) => ({ key: d.key, label: d.label })),
    slices: cube.slices.map((s) => ({ key: s.key, label: s.label, allLabel: s.allLabel })),
    extraMeasures: cube.extraMeasures,
  }));
}

function getCube(key) {
  const cube = CUBES[key];
  if (!cube) throw new Error(`unknown cube ${key}`);
  return cube;
}

function dimByKey(cube, key) {
  return cube.dimensions.find((d) => d.key === key) || null;
}

function aliasOf(dim) {
  return `d_${dim.key.replace(/[^a-z0-9]/gi, '')}`;
}

function columnOf(dim) {
  return dim.column.split('.').pop();
}

function refOf(dim) {
  const alias = aliasOf(dim);
  return dim.expr ? dim.expr.split('{a}').join(alias) : `${alias}.${columnOf(dim)}`;
}

function scope(cube, dims, slice, sliceValue, filters) {
  const needed = new Map();
  dims.filter(Boolean).forEach((dim) => needed.set(dim.key, dim));
  const sliceMeta = cube.slices.find((s) => s.key === slice);
  const activeFilters = Object.entries(filters || {}).filter(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === 'ALL') return false;
    return Boolean(dimByKey(cube, key));
  });
  if (sliceMeta && sliceValue && sliceValue !== 'ALL') {
    const dim = dimByKey(cube, sliceMeta.dimension);
    if (dim) needed.set(dim.key, dim);
  }
  for (const [key] of activeFilters) needed.set(key, dimByKey(cube, key));

  const joins = [];
  for (const dim of needed.values()) {
    joins.push(`JOIN ${dim.table.replace(/(\S+)\s+d$/, (m, t) => `${t} ${aliasOf(dim)}`)} ON ${dim.join.split('d.').join(`${aliasOf(dim)}.`)}`);
  }

  const clauses = [];
  const params = [];
  if (sliceMeta && sliceValue && sliceValue !== 'ALL') {
    const dim = dimByKey(cube, sliceMeta.dimension);
    if (dim) {
      clauses.push(`${refOf(dim)} = ?`);
      params.push(dim.key === 'level' || dim.key === 'course_level' || dim.key === 'year' || dim.key === 'month' ? Number(sliceValue) : String(sliceValue));
    }
  }
  for (const [key, value] of activeFilters) {
    const dim = dimByKey(cube, key);
    clauses.push(`${refOf(dim)} = ?`);
    params.push(dim.key === 'level' || dim.key === 'course_level' || dim.key === 'year' || dim.key === 'month' ? Number(value) : String(value));
  }

  return {
    from: `${cube.fact} ${joins.join(' ')}`.trim(),
    where: clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '',
    params,
    ref: (dim) => refOf(dim),
  };
}

function describe(format, value) {
  if (value === null || value === undefined) return null;
  if (format === 'percent' || format === 'number' || format === 'gpa') return round(Number(value), 2);
  return value;
}

function totals(cube, sc) {
  const expressions = measureList(cube);
  const select = expressions.map((m) => `${m.expression} AS ${m.key}`).join(', ');
  const row = db.one(`SELECT ${select}, COUNT(*) AS fact_rows FROM ${sc.from}${sc.where}`, sc.params);
  return {
    factRows: row ? row.fact_rows : 0,
    measures: expressions.map((m) => ({
      key: m.key, label: m.label, format: m.format, good: m.good,
      value: row ? describe(m.format, row[m.key]) : null,
    })),
  };
}

function measureList(cube) {
  return [cube.measure, ...cube.extraMeasures];
}

function sliceLabel(cube, slice, value, filters) {
  const parts = [];
  const sliceMeta = cube.slices.find((s) => s.key === slice);
  if (sliceMeta && value && value !== 'ALL') parts.push(`${sliceMeta.label}: ${value}`);
  for (const [key, dimValue] of Object.entries(filters || {})) {
    if (!dimValue || dimValue === 'ALL') continue;
    const dim = dimByKey(cube, key);
    if (dim) parts.push(`${dim.label}: ${dimValue}`);
  }
  return parts.join(' · ') || 'All data';
}

function query({ cubeKey, rows = [], columns = [], slice = 'ALL', sliceValue = 'ALL', filters = {}, topN = 15 }) {
  const cube = getCube(cubeKey);
  const rowDims = rows.map((k) => dimByKey(cube, k)).filter(Boolean);
  const colDims = columns.map((k) => dimByKey(cube, k)).filter(Boolean);
  const measure = cube.measure;
  const text = sliceLabel(cube, slice, sliceValue, filters);

  if (!rowDims.length && !colDims.length) {
    const sc = scope(cube, [], slice, sliceValue, filters);
    return { mode: 'total', cube: cubeKey, measures: measureList(cube), totals: totals(cube, sc), rowDims: [], colDims: [], slice: text };
  }

  if (!rowDims.length) rowDims.push(colDims.shift());

  if (!colDims.length) {
    const dim = rowDims[0];
    const sc = scope(cube, [dim], slice, sliceValue, filters);
    const data = db.query(`SELECT ${sc.ref(dim)} AS label, ${measure.expression} AS value, COUNT(*) AS fact_rows
      FROM ${sc.from}${sc.where}
      GROUP BY ${sc.ref(dim)} ORDER BY value DESC, label LIMIT ?`, [...sc.params, topN]);
    return {
      mode: 'bars',
      cube: cubeKey,
      rowDims: rowDims.map((d) => ({ key: d.key, label: d.label })),
      colDims: [],
      measure: { ...measure },
      data,
      totals: totals(cube, sc),
      slice: text,
    };
  }

  const rowDim = rowDims[0];
  const colDim = colDims[0];
  const sc = scope(cube, [rowDim, colDim], slice, sliceValue, filters);
  const rowRef = sc.ref(rowDim);
  const colRef = sc.ref(colDim);

  const rowLabels = db.query(`SELECT ${rowRef} AS label, COUNT(*) AS n FROM ${sc.from}${sc.where} GROUP BY ${rowRef} ORDER BY n DESC`, sc.params).slice(0, 12).map((r) => r.label);
  const columnLabels = db.query(`SELECT ${colRef} AS label, COUNT(*) AS n FROM ${sc.from}${sc.where} GROUP BY ${colRef} ORDER BY n DESC`, sc.params).slice(0, 10).map((r) => r.label);

  if (!rowLabels.length || !columnLabels.length) {
    return {
      mode: 'empty', cube: cubeKey,
      rowDims: rowDims.map((d) => ({ key: d.key, label: d.label })),
      colDims: colDims.map((d) => ({ key: d.key, label: d.label })),
      measure: { ...measure }, totals: totals(cube, sc), slice: text,
    };
  }

  const cells = db.query(`SELECT ${rowRef} AS rlabel, ${colRef} AS clabel, ${measure.expression} AS value
    FROM ${sc.from}${sc.where} GROUP BY ${rowRef}, ${colRef}`, sc.params);
  const cellMap = new Map();
  for (const cell of cells) cellMap.set(`${cell.rlabel}||${cell.clabel}`, cell.value);

  const rowTotals = db.query(`SELECT ${rowRef} AS label, ${measure.expression} AS value FROM ${sc.from}${sc.where} GROUP BY ${rowRef}`, sc.params);
  const columnTotals = db.query(`SELECT ${colRef} AS label, ${measure.expression} AS value FROM ${sc.from}${sc.where} GROUP BY ${colRef}`, sc.params);
  const rowTotalMap = new Map(rowTotals.map((r) => [r.label, describe(measure.format, r.value)]));
  const colTotalMap = new Map(columnTotals.map((r) => [r.label, describe(measure.format, r.value)]));

  return {
    mode: 'matrix',
    cube: cubeKey,
    rowDims: rowDims.map((d) => ({ key: d.key, label: d.label })),
    colDims: colDims.map((d) => ({ key: d.key, label: d.label })),
    measure: { ...measure },
    rowLabels,
    columnLabels,
    matrix: rowLabels.map((row) => ({
      label: row,
      values: columnLabels.map((col) => {
        const raw = cellMap.get(`${row}||${col}`);
        return raw === undefined ? null : describe(measure.format, raw);
      }),
    })),
    rowTotals: rowLabels.map((label) => ({ label, value: rowTotalMap.has(label) ? rowTotalMap.get(label) : null })),
    columnTotals: columnLabels.map((label) => ({ label, value: colTotalMap.has(label) ? colTotalMap.get(label) : null })),
    totals: totals(cube, sc),
    slice: text,
  };
}

function members(cubeKey, dimensionKey, search = '') {
  const cube = getCube(cubeKey);
  const dim = dimByKey(cube, dimensionKey);
  if (!dim) return [];
  const cacheKey = `members:${cubeKey}:${dimensionKey}`;
  let values = null;
  const cached = db.getMeta(cacheKey);
  if (cached) {
    try { values = JSON.parse(cached); } catch (error) { values = null; }
  }
  if (!values) {
    const alias = 'x';
    const table = dim.table.replace(/(\S+)\s+d$/, (m, t) => `${t} ${alias}`);
    const join = dim.join.split('d.').join(`${alias}.`);
    const ref = dim.expr ? dim.expr.split('{a}').join(alias) : `${alias}.${columnOf(dim)}`;
    const rows = db.query(`SELECT DISTINCT ${ref} AS value FROM ${cube.fact} JOIN ${table} ON ${join} WHERE ${ref} IS NOT NULL ORDER BY 1`);
    values = rows.map((r) => r.value).filter((v) => v !== null);
    db.setMeta(cacheKey, JSON.stringify(values));
  }
  const text = values.map((v) => String(v));
  if (!search) return text;
  return text.filter((v) => v.toLowerCase().includes(String(search).toLowerCase())).slice(0, 50);
}

function filterMembers() {
  const result = {};
  for (const [cubeKey, cube] of Object.entries(CUBES)) {
    result[cubeKey] = {};
    for (const slice of cube.slices) {
      result[cubeKey][slice.key] = members(cubeKey, slice.dimension);
    }
  }
  return result;
}

function drill(cubeKey, fromValue, dimensionKey, level) {
  const cube = getCube(cubeKey);
  const measure = cube.measure;
  const dim = dimByKey(cube, level || dimensionKey);
  if (!dim) throw new Error('unknown dimension');
  const parent = dimByKey(cube, dimensionKey);
  const scoped = parent && parent.key !== dim.key && fromValue && fromValue !== 'ALL'
    ? scope(cube, [parent, dim], 'ALL', 'ALL', { [parent.key]: fromValue })
    : scope(cube, [dim], 'ALL', 'ALL', {});
  const data = db.query(`SELECT ${scoped.ref(dim)} AS label, ${measure.expression} AS value, COUNT(*) AS fact_rows
    FROM ${scoped.from}${scoped.where}
    GROUP BY ${scoped.ref(dim)} ORDER BY value DESC LIMIT 20`, scoped.params);
  return { level: dim.key, label: dim.label, data };
}

module.exports = { cubeInfo, query, members, filterMembers, drill, CUBES };
