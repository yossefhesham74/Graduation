const db = require('./db');
const { pad, round, dateKey, toNumber, titleCase } = require('./util');

const STAGE_TABLES = [
  'stg_student_snapshot_raw', 'stg_student_snapshot_clean',
  'stg_enrollment_raw', 'stg_enrollment_clean',
  'stg_grade_raw', 'stg_grade_clean',
  'stg_attendance_raw', 'stg_attendance_clean',
  'stg_graduation_raw', 'stg_graduation_clean',
];

function now() {
  return new Date().toISOString();
}

function elapsed(start) {
  return Number(process.hrtime.bigint() - start) / 1e6;
}

function gradeLetter(score) {
  const row = db.one(
    'SELECT letter, points FROM dim_grade_scale WHERE ? BETWEEN min_score AND max_score ORDER BY min_score DESC LIMIT 1',
    [score],
  );
  return row || { letter: 'F', points: 0 };
}

function buildDimLookups() {
  const departments = new Map(db.query('SELECT department_key, department_code FROM dim_department').map((r) => [r.department_code, r.department_key]));
  const terms = new Map(db.query('SELECT term_key, term_code FROM dim_term').map((r) => [r.term_code, r.term_key]));
  const courses = new Map(db.query('SELECT course_key, course_code FROM dim_course').map((r) => [r.course_code, r.course_key]));
  const instructors = new Map(db.query('SELECT instructor_key, instructor_code FROM dim_instructor').map((r) => [r.instructor_code, r.instructor_key]));
  return { departments, terms, courses, instructors };
}

function studentVersionLookup() {
  const rows = db.query('SELECT student_key, student_code, valid_from, valid_to FROM dim_student ORDER BY student_key');
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.student_code)) map.set(row.student_code, []);
    map.get(row.student_code).push(row);
  }
  return {
    at(studentCode, date) {
      const versions = map.get(studentCode);
      if (!versions) return null;
      const day = date ? String(date).slice(0, 10) : '9999-12-31';
      let chosen = versions[versions.length - 1];
      for (const version of versions) {
        if (version.valid_from <= day) chosen = version;
      }
      return chosen.student_key;
    },
  };
}

function extract() {
  db.run('DELETE FROM stg_student_snapshot_raw');
  db.run('DELETE FROM stg_enrollment_raw');
  db.run('DELETE FROM stg_grade_raw');
  db.run('DELETE FROM stg_attendance_raw');
  db.run('DELETE FROM stg_graduation_raw');
  const batch = `BATCH-${Date.now()}`;

  db.run(`INSERT INTO stg_student_snapshot_raw (student_code, level, status, city, snapshot_date, snapshot_term, batch_id)
    SELECT s.student_code, s.level, s.status, s.city, s.snapshot_date, s.term_code, ? FROM src_student_snapshot s`, [batch]);
  db.run(`INSERT INTO stg_enrollment_raw (enrollment_code, student_code, course_code, instructor_code, term_code, enroll_date, sessions_total, sessions_attended, batch_id)
    SELECT enrollment_code, student_code, course_code, instructor_code, term_code, enroll_date, sessions_total, sessions_attended, ? FROM src_enrollment`, [batch]);
  db.run(`INSERT INTO stg_grade_raw (grade_code, student_code, course_code, instructor_code, term_code, exam_date, score_raw, attempt_no, batch_id)
    SELECT grade_code, student_code, course_code, instructor_code, term_code, exam_date, score, attempt_no, ? FROM src_grade`, [batch]);
  db.run(`INSERT INTO stg_attendance_raw (attendance_code, student_code, course_code, term_code, session_no, session_date, attended_raw, batch_id)
    SELECT attendance_code, student_code, course_code, term_code, session_no, session_date, attended, ? FROM src_attendance`, [batch]);
  db.run(`INSERT INTO stg_graduation_raw (graduation_code, student_code, department_code, term_code, graduation_date, final_gpa, batch_id)
    SELECT graduation_code, student_code, department_code, term_code, graduation_date, final_gpa, ? FROM src_graduation`, [batch]);
  return batch;
}

function transform() {
  db.run('DELETE FROM stg_student_snapshot_clean');
  db.run('DELETE FROM stg_enrollment_clean');
  db.run('DELETE FROM stg_grade_clean');
  db.run('DELETE FROM stg_attendance_clean');
  db.run('DELETE FROM stg_graduation_clean');

  const knownStudents = new Set(db.query('SELECT student_code FROM src_student').map((r) => r.student_code));
  const knownCourses = new Set(db.query('SELECT course_code FROM src_course').map((r) => r.course_code));
  const knownInstructors = new Set(db.query('SELECT instructor_code FROM src_instructor').map((r) => r.instructor_code));
  const knownTerms = new Set(db.query('SELECT term_code FROM src_term').map((r) => r.term_code));
  const knownDepartments = new Set(db.query('SELECT department_code FROM src_department').map((r) => r.department_code));

  const snapshotRaw = db.query(`SELECT r.*, s.full_name, s.gender, s.birth_date, s.governorate, s.admission_year, s.scholarship, s.department_code
    FROM stg_student_snapshot_raw r LEFT JOIN src_student s ON s.student_code = r.student_code ORDER BY r.raw_id`);
  const snapshotClean = [];
  for (const row of snapshotRaw) {
    let reason = null;
    if (!row.student_code) reason = 'missing student code';
    else if (!knownStudents.has(row.student_code)) reason = 'unknown student';
    else if (!knownTerms.has(row.snapshot_term)) reason = 'unknown term';
    const level = toNumber(row.level);
    if (!reason && (level === null || level < 1 || level > 7)) reason = 'invalid level';
    if (!reason) {
      snapshotClean.push({
        student_code: row.student_code,
        full_name: row.full_name,
        gender: row.gender,
        birth_date: row.birth_date,
        governorate: row.governorate,
        city: row.city ? titleCase(row.city) : null,
        admission_year: toNumber(row.admission_year),
        level,
        status: row.status || 'Active',
        scholarship: row.scholarship || 'No',
        department_code: row.department_code,
        snapshot_date: row.snapshot_date,
        snapshot_term: row.snapshot_term,
        reject_reason: null,
      });
    } else {
      snapshotClean.push({
        student_code: row.student_code, full_name: row.full_name, gender: row.gender, birth_date: row.birth_date,
        governorate: row.governorate, city: row.city, admission_year: toNumber(row.admission_year), level,
        status: row.status, scholarship: row.scholarship, department_code: row.department_code,
        snapshot_date: row.snapshot_date, snapshot_term: row.snapshot_term, reject_reason: reason,
      });
    }
  }
  db.insertRows('stg_student_snapshot_clean', ['student_code', 'full_name', 'gender', 'birth_date', 'governorate', 'city', 'admission_year', 'level', 'status', 'scholarship', 'department_code', 'snapshot_date', 'snapshot_term', 'reject_reason'], snapshotClean);

  const enrollRaw = db.query('SELECT * FROM stg_enrollment_raw ORDER BY raw_id');
  const enrollClean = [];
  for (const row of enrollRaw) {
    let reason = null;
    const total = toNumber(row.sessions_total);
    const attended = toNumber(row.sessions_attended);
    if (!row.enrollment_code) reason = 'missing enrollment code';
    else if (!knownStudents.has(row.student_code)) reason = 'unknown student';
    else if (!knownCourses.has(row.course_code)) reason = 'unknown course';
    else if (!knownInstructors.has(row.instructor_code)) reason = 'unknown instructor';
    else if (!knownTerms.has(row.term_code)) reason = 'unknown term';
    else if (!dateKey(row.enroll_date)) reason = 'invalid enroll date';
    else if (total === null || total <= 0) reason = 'invalid sessions total';
    else if (attended === null) reason = 'non numeric attendance';
    else if (attended > total) reason = 'attendance exceeds total';
    enrollClean.push({
      enrollment_code: row.enrollment_code,
      student_code: row.student_code,
      course_code: row.course_code,
      instructor_code: row.instructor_code,
      term_code: row.term_code,
      enroll_date: row.enroll_date,
      sessions_total: total,
      sessions_attended: attended,
      reject_reason: reason,
    });
  }
  db.insertRows('stg_enrollment_clean', ['enrollment_code', 'student_code', 'course_code', 'instructor_code', 'term_code', 'enroll_date', 'sessions_total', 'sessions_attended', 'reject_reason'], enrollClean);

  const gradeRaw = db.query('SELECT * FROM stg_grade_raw ORDER BY raw_id');
  const gradeClean = [];
  for (const row of gradeRaw) {
    let reason = null;
    const score = toNumber(row.score_raw);
    const attempt = toNumber(row.attempt_no);
    if (!row.grade_code) reason = 'missing grade code';
    else if (!knownStudents.has(row.student_code)) reason = 'unknown student';
    else if (!knownCourses.has(row.course_code)) reason = 'unknown course';
    else if (!knownInstructors.has(row.instructor_code)) reason = 'unknown instructor';
    else if (!knownTerms.has(row.term_code)) reason = 'unknown term';
    else if (score === null) reason = 'non numeric score';
    else if (score < 0 || score > 100) reason = 'score out of range';
    gradeClean.push({
      grade_code: row.grade_code,
      student_code: row.student_code,
      course_code: row.course_code,
      instructor_code: row.instructor_code,
      term_code: row.term_code,
      exam_date: row.exam_date,
      score,
      attempt_no: attempt === null ? 1 : attempt,
      reject_reason: reason,
    });
  }
  db.insertRows('stg_grade_clean', ['grade_code', 'student_code', 'course_code', 'instructor_code', 'term_code', 'exam_date', 'score', 'attempt_no', 'reject_reason'], gradeClean);

  const attRaw = db.query('SELECT * FROM stg_attendance_raw ORDER BY raw_id');
  const attClean = [];
  for (const row of attRaw) {
    let reason = null;
    const attended = toNumber(row.attended_raw);
    const sessionNo = toNumber(row.session_no);
    if (!row.attendance_code) reason = 'missing attendance code';
    else if (!knownStudents.has(row.student_code)) reason = 'unknown student';
    else if (!knownCourses.has(row.course_code)) reason = 'unknown course';
    else if (!knownTerms.has(row.term_code)) reason = 'unknown term';
    else if (!dateKey(row.session_date)) reason = 'invalid session date';
    else if (sessionNo === null || sessionNo < 1) reason = 'invalid session number';
    else if (attended !== 0 && attended !== 1) reason = 'flagged attendance value';
    attClean.push({
      attendance_code: row.attendance_code,
      student_code: row.student_code,
      course_code: row.course_code,
      term_code: row.term_code,
      session_no: sessionNo,
      session_date: row.session_date,
      attended,
      reject_reason: reason,
    });
  }
  db.insertRows('stg_attendance_clean', ['attendance_code', 'student_code', 'course_code', 'term_code', 'session_no', 'session_date', 'attended', 'reject_reason'], attClean);

  const gradRaw = db.query('SELECT * FROM stg_graduation_raw ORDER BY raw_id');
  const gradClean = [];
  for (const row of gradRaw) {
    let reason = null;
    const gpa = toNumber(row.final_gpa);
    if (!row.graduation_code) reason = 'missing graduation code';
    else if (!knownStudents.has(row.student_code)) reason = 'unknown student';
    else if (!knownDepartments.has(row.department_code)) reason = 'unknown department';
    else if (!knownTerms.has(row.term_code)) reason = 'unknown term';
    else if (!dateKey(row.graduation_date)) reason = 'invalid graduation date';
    else if (gpa === null || gpa < 0 || gpa > 4) reason = 'gpa out of range';
    gradClean.push({
      graduation_code: row.graduation_code,
      student_code: row.student_code,
      department_code: row.department_code,
      term_code: row.term_code,
      graduation_date: row.graduation_date,
      final_gpa: gpa,
      reject_reason: reason,
    });
  }
  db.insertRows('stg_graduation_clean', ['graduation_code', 'student_code', 'department_code', 'term_code', 'graduation_date', 'final_gpa', 'reject_reason'], gradClean);

  return {
    cleaned: snapshotClean.length + enrollClean.length + gradeClean.length + attClean.length + gradClean.length,
    rejected: [...snapshotClean, ...enrollClean, ...gradeClean, ...attClean, ...gradClean].filter((r) => r.reject_reason).length,
  };
}

function loadDimensions() {
  db.run(`INSERT OR IGNORE INTO dim_department (department_code, department_name, faculty)
    SELECT department_code, department_name, faculty FROM src_department`);

  const termRows = db.query('SELECT * FROM src_term ORDER BY term_id');
  for (const t of termRows) {
    db.run(`INSERT OR IGNORE INTO dim_term (term_code, term_name, semester, academic_year, start_date, end_date)
      VALUES (?, ?, ?, ?, ?, ?)`, [t.term_code, t.term_name, t.semester, t.academic_year, t.start_date, t.end_date]);
  }

  const departments = new Map(db.query('SELECT department_key, department_code FROM dim_department').map((r) => [r.department_code, r.department_key]));

  for (const c of db.query('SELECT * FROM src_course ORDER BY course_id')) {
    db.run(`INSERT OR IGNORE INTO dim_course (course_code, course_name, department_key, credit_hours, course_level)
      VALUES (?, ?, ?, ?, ?)`, [c.course_code, c.course_name, departments.get(c.department_code), toNumber(c.credit_hours), toNumber(c.course_level)]);
  }

  for (const i of db.query('SELECT * FROM src_instructor ORDER BY instructor_id')) {
    db.run(`INSERT OR IGNORE INTO dim_instructor (instructor_code, full_name, title, department_key, hire_date)
      VALUES (?, ?, ?, ?, ?)`, [i.instructor_code, i.full_name, i.title, departments.get(i.department_code), i.hire_date]);
  }

  const current = new Map();
  for (const row of db.query('SELECT * FROM dim_student WHERE is_current = 1')) current.set(row.student_code, row);
  let inserted = 0;
  let versioned = 0;
  const snapshots = db.query(`SELECT c.* FROM stg_student_snapshot_clean c WHERE c.reject_reason IS NULL
    ORDER BY c.student_code, c.snapshot_date, c.clean_id`);
  for (const snap of snapshots) {
    const deptKey = departments.get(snap.department_code) || null;
    const existing = current.get(snap.student_code);
    const day = String(snap.snapshot_date).slice(0, 10);
    const validTo = new Date(`${day}T00:00:00Z`);
    validTo.setUTCDate(validTo.getUTCDate() - 1);
    if (!existing) {
      db.run(`INSERT INTO dim_student (student_code, full_name, gender, birth_date, governorate, city, admission_year, level, status, scholarship, department_key, version_no, valid_from, valid_to, is_current)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, '9999-12-31', 1)`,
        [snap.student_code, snap.full_name, snap.gender, snap.birth_date, snap.governorate, snap.city, snap.admission_year, snap.level, snap.status, snap.scholarship, deptKey, day]);
      const fresh = db.one('SELECT * FROM dim_student WHERE student_code = ? AND is_current = 1', [snap.student_code]);
      current.set(snap.student_code, fresh);
      inserted += 1;
      continue;
    }
    if (day <= String(existing.valid_from).slice(0, 10)) continue;
    const changed = existing.city !== snap.city || existing.level !== snap.level || existing.status !== snap.status || existing.department_key !== deptKey;
    if (!changed) continue;
    db.run('UPDATE dim_student SET valid_to = ?, is_current = 0 WHERE student_key = ? AND is_current = 1',
      [validTo.toISOString().slice(0, 10), existing.student_key]);
    db.run(`INSERT INTO dim_student (student_code, full_name, gender, birth_date, governorate, city, admission_year, level, status, scholarship, department_key, version_no, valid_from, valid_to, is_current)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '9999-12-31', 1)`,
      [snap.student_code, snap.full_name, snap.gender, snap.birth_date, snap.governorate, snap.city, snap.admission_year, snap.level, snap.status, snap.scholarship, deptKey, (existing.version_no || 1) + 1, day]);
    const fresh = db.one('SELECT * FROM dim_student WHERE student_code = ? AND is_current = 1', [snap.student_code]);
    current.set(snap.student_code, fresh);
    inserted += 1;
    versioned += 1;
  }

  return { inserted, versioned, total: db.scalar('SELECT COUNT(*) FROM dim_student') };
}

function loadFacts() {
  const lookups = buildDimLookups();

  const students = new Map();
  for (const row of db.query('SELECT student_key, student_code, level, valid_from FROM dim_student ORDER BY student_key')) {
    if (!students.has(row.student_code)) students.set(row.student_code, []);
    students.get(row.student_code).push(row);
  }
  const keyAt = (studentCode, date) => {
    const versions = students.get(studentCode);
    if (!versions) return null;
    const day = date ? String(date).slice(0, 10) : '9999-12-31';
    let chosen = versions[versions.length - 1];
    for (const version of versions) if (version.valid_from <= day) chosen = version;
    return chosen.student_key;
  };
  const levelByStudent = new Map(db.query('SELECT student_key, level FROM dim_student').map((r) => [r.student_key, r.level]));
  const courseDept = new Map(db.query('SELECT course_key, department_key, credit_hours FROM dim_course').map((r) => [r.course_code ? r.course_key : r.course_key, r.department_key]));
  const courseDeptByKey = new Map(db.query('SELECT course_key, department_key FROM dim_course').map((r) => [r.course_key, r.department_key]));
  const courseCredit = new Map(db.query('SELECT course_key, credit_hours FROM dim_course').map((r) => [r.course_key, r.credit_hours]));
  const admissionYear = new Map();
  for (const row of db.query('SELECT student_code, admission_year FROM dim_student ORDER BY version_no')) admissionYear.set(row.student_code, row.admission_year);

  const existingEnrollment = new Set(db.query('SELECT enrollment_code FROM fact_enrollment').map((r) => r.enrollment_code));
  const existingGrade = new Set(db.query('SELECT grade_code FROM fact_grade').map((r) => r.grade_code));
  const existingAttendance = new Set(db.query('SELECT attendance_code FROM fact_attendance').map((r) => r.attendance_code));
  const existingGraduation = new Set(db.query('SELECT graduation_code FROM fact_graduation').map((r) => r.graduation_code));

  const letterKeys = new Map(db.query('SELECT letter, grade_key FROM dim_grade_scale').map((r) => [r.letter, r.grade_key]));
  const letterRows = db.query('SELECT letter, min_score FROM dim_grade_scale ORDER BY min_score DESC');
  const letterFor = (score) => letterRows.find((l) => score >= l.min_score) || letterRows[letterRows.length - 1];

  const enrollmentRows = [];
  for (const row of db.query('SELECT * FROM stg_enrollment_clean WHERE reject_reason IS NULL ORDER BY clean_id')) {
    if (existingEnrollment.has(row.enrollment_code)) continue;
    const studentKey = keyAt(row.student_code, row.enroll_date);
    const courseKey = lookups.courses.get(row.course_code);
    enrollmentRows.push({
      enrollment_code: row.enrollment_code,
      date_key: dateKey(row.enroll_date),
      student_key: studentKey,
      course_key: courseKey,
      instructor_key: lookups.instructors.get(row.instructor_code),
      department_key: courseDeptByKey.get(courseKey),
      term_key: lookups.terms.get(row.term_code),
      student_level: levelByStudent.get(studentKey),
      credit_hours: courseCredit.get(courseKey),
      sessions_total: row.sessions_total,
      sessions_attended: row.sessions_attended,
      attendance_rate: round(row.sessions_attended / row.sessions_total, 4),
    });
  }
  db.insertRows('fact_enrollment', ['enrollment_code', 'date_key', 'student_key', 'course_key', 'instructor_key', 'department_key', 'term_key', 'student_level', 'credit_hours', 'sessions_total', 'sessions_attended', 'attendance_rate'], enrollmentRows);

  const gradeRows = [];
  for (const row of db.query('SELECT * FROM stg_grade_clean WHERE reject_reason IS NULL ORDER BY clean_id')) {
    if (existingGrade.has(row.grade_code)) continue;
    const studentKey = keyAt(row.student_code, row.exam_date);
    const courseKey = lookups.courses.get(row.course_code);
    const letter = letterFor(row.score);
    gradeRows.push({
      grade_code: row.grade_code,
      date_key: dateKey(row.exam_date),
      student_key: studentKey,
      course_key: courseKey,
      instructor_key: lookups.instructors.get(row.instructor_code),
      department_key: courseDeptByKey.get(courseKey),
      term_key: lookups.terms.get(row.term_code),
      attempt_no: row.attempt_no,
      score: row.score,
      grade_letter_key: letterKeys.get(letter.letter),
      passed: row.score >= 50 ? 1 : 0,
      on_time: row.attempt_no === 1 ? 1 : 0,
    });
  }
  db.insertRows('fact_grade', ['grade_code', 'date_key', 'student_key', 'course_key', 'instructor_key', 'department_key', 'term_key', 'attempt_no', 'score', 'grade_letter_key', 'passed', 'on_time'], gradeRows);

  const attendanceRows = [];
  for (const row of db.query('SELECT * FROM stg_attendance_clean WHERE reject_reason IS NULL ORDER BY clean_id')) {
    if (existingAttendance.has(row.attendance_code)) continue;
    const courseKey = lookups.courses.get(row.course_code);
    attendanceRows.push({
      attendance_code: row.attendance_code,
      date_key: dateKey(row.session_date),
      student_key: keyAt(row.student_code, row.session_date),
      course_key: courseKey,
      department_key: courseDeptByKey.get(courseKey),
      term_key: lookups.terms.get(row.term_code),
      session_no: row.session_no,
      attended: row.attended,
    });
  }
  db.insertRows('fact_attendance', ['attendance_code', 'date_key', 'student_key', 'course_key', 'department_key', 'term_key', 'session_no', 'attended'], attendanceRows);

  const graduationRows = [];
  for (const row of db.query('SELECT * FROM stg_graduation_clean WHERE reject_reason IS NULL ORDER BY clean_id')) {
    if (existingGraduation.has(row.graduation_code)) continue;
    const studentKey = keyAt(row.student_code, row.graduation_date);
    const gradYear = Number(String(row.graduation_date).slice(0, 4));
    const admitted = admissionYear.get(row.student_code);
    graduationRows.push({
      graduation_code: row.graduation_code,
      date_key: dateKey(row.graduation_date),
      student_key: studentKey,
      department_key: lookups.departments.get(row.department_code),
      term_key: lookups.terms.get(row.term_code),
      years_to_graduate: admitted ? round(gradYear - admitted, 2) : null,
      final_gpa: row.final_gpa,
      honor_flag: row.final_gpa >= 3.5 ? 1 : 0,
    });
  }
  db.insertRows('fact_graduation', ['graduation_code', 'date_key', 'student_key', 'department_key', 'term_key', 'years_to_graduate', 'final_gpa', 'honor_flag'], graduationRows);

  return {
    enrollLoaded: enrollmentRows.length,
    gradeLoaded: gradeRows.length,
    attendanceLoaded: attendanceRows.length,
    graduationLoaded: graduationRows.length,
  };
}

function runQualityChecks(runId) {
  const checks = [];
  const add = (name, category, table, passed, failed, severity) => checks.push({
    run_id: runId, check_name: name, category, table_name: table,
    passed_rows: passed, failed_rows: failed, severity,
    status: failed === 0 ? 'Passed' : severity === 'Critical' ? 'Failed' : 'Warning',
  });

  const orphans = db.scalar(`SELECT COUNT(*) FROM fact_enrollment f LEFT JOIN dim_student s ON s.student_key = f.student_key WHERE s.student_key IS NULL`);
  add('Fact enrollment student referential integrity', 'Referential', 'fact_enrollment', db.scalar('SELECT COUNT(*) FROM fact_enrollment') - orphans, orphans, 'Critical');

  const orphanCourse = db.scalar(`SELECT COUNT(*) FROM fact_grade f LEFT JOIN dim_course c ON c.course_key = f.course_key WHERE c.course_key IS NULL`);
  add('Fact grade course referential integrity', 'Referential', 'fact_grade', db.scalar('SELECT COUNT(*) FROM fact_grade') - orphanCourse, orphanCourse, 'Critical');

  const badScore = db.scalar('SELECT COUNT(*) FROM fact_grade WHERE score < 0 OR score > 100');
  add('Grade score within 0 and 100', 'Range', 'fact_grade', db.scalar('SELECT COUNT(*) FROM fact_grade') - badScore, badScore, 'Critical');

  const badRate = db.scalar('SELECT COUNT(*) FROM fact_enrollment WHERE attendance_rate < 0 OR attendance_rate > 1');
  add('Attendance rate within 0 and 1', 'Range', 'fact_enrollment', db.scalar('SELECT COUNT(*) FROM fact_enrollment') - badRate, badRate, 'Critical');

  const dupEnroll = db.scalar('SELECT COUNT(*) FROM (SELECT enrollment_code FROM fact_enrollment GROUP BY enrollment_code HAVING COUNT(*) > 1)');
  add('Enrollment grain uniqueness', 'Uniqueness', 'fact_enrollment', db.scalar('SELECT COUNT(*) FROM fact_enrollment') - dupEnroll, dupEnroll, 'Critical');

  const dupCurrent = db.scalar(`SELECT COUNT(*) FROM (SELECT student_code FROM dim_student WHERE is_current = 1 GROUP BY student_code HAVING COUNT(*) > 1)`);
  add('One current version per student', 'Uniqueness', 'dim_student', db.scalar('SELECT COUNT(*) FROM dim_student WHERE is_current = 1') - dupCurrent, dupCurrent, 'Critical');

  const brokenVersion = db.scalar('SELECT COUNT(*) FROM dim_student WHERE valid_from >= valid_to AND is_current = 0');
  add('SCD2 validity window integrity', 'Consistency', 'dim_student', db.scalar('SELECT COUNT(*) FROM dim_student') - brokenVersion, brokenVersion, 'High');

  const rejectedStage = db.scalar(`SELECT
      (SELECT COUNT(*) FROM stg_enrollment_clean WHERE reject_reason IS NOT NULL) +
      (SELECT COUNT(*) FROM stg_grade_clean WHERE reject_reason IS NOT NULL) +
      (SELECT COUNT(*) FROM stg_attendance_clean WHERE reject_reason IS NOT NULL) +
      (SELECT COUNT(*) FROM stg_graduation_clean WHERE reject_reason IS NOT NULL) +
      (SELECT COUNT(*) FROM stg_student_snapshot_clean WHERE reject_reason IS NOT NULL)`);
  const stagedTotal = db.scalar(`SELECT
      (SELECT COUNT(*) FROM stg_enrollment_clean) + (SELECT COUNT(*) FROM stg_grade_clean) +
      (SELECT COUNT(*) FROM stg_attendance_clean) + (SELECT COUNT(*) FROM stg_graduation_clean) +
      (SELECT COUNT(*) FROM stg_student_snapshot_clean)`);
  const rejectRatio = stagedTotal ? (rejectedStage / stagedTotal) * 100 : 0;
  add('Staging reject ratio under 2 percent', 'Completeness', 'staging', stagedTotal - rejectedStage, rejectRatio > 2 ? rejectedStage : 0, 'Medium');

  const nulls = db.scalar('SELECT COUNT(*) FROM fact_grade WHERE student_key IS NULL OR course_key IS NULL OR term_key IS NULL OR date_key IS NULL');
  add('Fact grade key completeness', 'Completeness', 'fact_grade', db.scalar('SELECT COUNT(*) FROM fact_grade') - nulls, nulls, 'High');

  const unattended = db.scalar('SELECT COUNT(*) FROM fact_attendance WHERE attended NOT IN (0, 1)');
  add('Attendance flag is binary', 'Range', 'fact_attendance', db.scalar('SELECT COUNT(*) FROM fact_attendance') - unattended, unattended, 'High');

  const graduated = db.scalar('SELECT COUNT(*) FROM fact_graduation WHERE final_gpa < 0 OR final_gpa > 4');
  add('Graduation GPA within scale', 'Range', 'fact_graduation', db.scalar('SELECT COUNT(*) FROM fact_graduation') - graduated, graduated, 'High');

  for (const check of checks) {
    db.run(`INSERT INTO dq_check (run_id, check_name, category, table_name, passed_rows, failed_rows, severity, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [check.run_id, check.check_name, check.category, check.table_name, check.passed_rows, check.failed_rows, check.severity, check.status]);
  }
  const criticalFailures = checks.filter((c) => c.status === 'Failed').length;
  const score = round((checks.filter((c) => c.status === 'Passed').length / checks.length) * 100, 1);
  return { checks, criticalFailures, qualityScore: score };
}

function refreshAggregates() {
  db.run('DELETE FROM agg_term_department');
  db.run('DELETE FROM agg_course_level');
  db.run('DELETE FROM agg_graduation_year');

  db.run(`INSERT INTO agg_term_department (term_key, department_key, enrollments, students, credits, exams, avg_score, pass_rate, attendance_rate)
    SELECT t.term_key, d.department_key,
      (SELECT COUNT(*) FROM fact_enrollment e WHERE e.term_key = t.term_key AND e.department_key = d.department_key),
      (SELECT COUNT(DISTINCT e.student_key) FROM fact_enrollment e WHERE e.term_key = t.term_key AND e.department_key = d.department_key),
      (SELECT COALESCE(SUM(e.credit_hours), 0) FROM fact_enrollment e WHERE e.term_key = t.term_key AND e.department_key = d.department_key),
      (SELECT COUNT(*) FROM fact_grade g WHERE g.term_key = t.term_key AND g.department_key = d.department_key),
      (SELECT ROUND(AVG(g.score), 2) FROM fact_grade g WHERE g.term_key = t.term_key AND g.department_key = d.department_key),
      (SELECT ROUND(AVG(g.passed) * 100, 2) FROM fact_grade g WHERE g.term_key = t.term_key AND g.department_key = d.department_key),
      (SELECT ROUND(AVG(e.attendance_rate) * 100, 2) FROM fact_enrollment e WHERE e.term_key = t.term_key AND e.department_key = d.department_key)
    FROM dim_term t CROSS JOIN dim_department d`);

  db.run(`INSERT INTO agg_course_level (course_key, student_level, department_key, exams, avg_score, pass_rate, fail_rate, avg_attendance)
    SELECT e.course_key, e.student_level, e.department_key,
      COUNT(*), ROUND(AVG(g.score), 2), ROUND(AVG(g.passed) * 100, 2), ROUND((1 - AVG(g.passed)) * 100, 2), ROUND(AVG(e.attendance_rate) * 100, 2)
    FROM fact_enrollment e JOIN fact_grade g ON g.student_key = e.student_key AND g.course_key = e.course_key AND g.term_key = e.term_key
    GROUP BY e.course_key, e.student_level, e.department_key`);

  db.run(`INSERT INTO agg_graduation_year (year, department_key, graduates, avg_years, avg_gpa, honors)
    SELECT d.year, f.department_key, COUNT(*), ROUND(AVG(f.years_to_graduate), 2), ROUND(AVG(f.final_gpa), 2), SUM(f.honor_flag)
    FROM fact_graduation f JOIN dim_date d ON d.date_key = f.date_key
    GROUP BY d.year, f.department_key`);

  return {
    termDepartment: db.scalar('SELECT COUNT(*) FROM agg_term_department'),
    courseLevel: db.scalar('SELECT COUNT(*) FROM agg_course_level'),
    graduationYear: db.scalar('SELECT COUNT(*) FROM agg_graduation_year'),
  };
}

function run(trigger = 'Manual') {
  const startedAt = now();
  const runStart = process.hrtime.bigint();
  const runId = db.transaction(() => {
    db.run('INSERT INTO etl_run (started_at, status, trigger_source) VALUES (?, ?, ?)', [startedAt, 'Running', trigger]);
    return db.scalar('SELECT MAX(run_id) FROM etl_run');
  });

  const steps = [];
  const step = (name, layer, work) => {
    const stepStart = process.hrtime.bigint();
    const result = work();
    steps.push({
      run_id: runId,
      step_no: steps.length + 1,
      step_name: name,
      layer,
      rows_in: result.rowsIn || 0,
      rows_out: result.rowsOut || 0,
      rows_rejected: result.rowsRejected || 0,
      duration_ms: Math.round(elapsed(stepStart)),
      status: 'Succeeded',
      message: result.message || null,
    });
    return result;
  };

  try {
    let rowsIn = 0;
    db.transaction(() => {
      step('Reset staging area', 'Staging', () => {
        for (const table of STAGE_TABLES) db.run(`DELETE FROM ${table}`);
        return { message: 'staging tables truncated for this batch' };
      });

      step('Extract source tables into raw staging', 'Staging', () => {
        const batch = extract();
        const rows = db.scalar(`SELECT
          (SELECT COUNT(*) FROM stg_student_snapshot_raw) + (SELECT COUNT(*) FROM stg_enrollment_raw) +
          (SELECT COUNT(*) FROM stg_grade_raw) + (SELECT COUNT(*) FROM stg_attendance_raw) +
          (SELECT COUNT(*) FROM stg_graduation_raw)`);
        rowsIn = rows;
        return { rowsIn: rows, rowsOut: rows, message: `batch ${batch}` };
      });

      step('Profile and cleanse staged rows', 'Transform', () => {
        const result = transform();
        return { rowsIn, rowsOut: result.cleaned - result.rejected, rowsRejected: result.rejected, message: 'validation rules applied' };
      });

      step('Load conformed dimensions', 'Dimension Load', () => {
        const result = loadDimensions();
        const dimensionRows = db.scalar('SELECT COUNT(*) FROM dim_department') + db.scalar('SELECT COUNT(*) FROM dim_term')
          + db.scalar('SELECT COUNT(*) FROM dim_course') + db.scalar('SELECT COUNT(*) FROM dim_instructor') + result.total;
        return { rowsIn: dimensionRows, rowsOut: dimensionRows, message: `${result.versioned} SCD2 versions created` };
      });

      step('Load fact tables with point in time lookups', 'Fact Load', () => {
        const result = loadFacts();
        const out = result.enrollLoaded + result.gradeLoaded + result.attendanceLoaded + result.graduationLoaded;
        return { rowsIn: rowsIn, rowsOut: out, message: `${result.enrollLoaded} enrollments, ${result.gradeLoaded} grades, ${result.attendanceLoaded} attendance rows, ${result.graduationLoaded} graduations` };
      });

      step('Refresh aggregate tables', 'Aggregate', () => {
        const result = refreshAggregates();
        const out = result.termDepartment + result.courseLevel + result.graduationYear;
        return { rowsOut: out, message: 'incremental summaries rebuilt' };
      });
    });

    const quality = db.transaction(() => runQualityChecks(runId));
    const finishedAt = now();
    const duration = Math.round(elapsed(runStart));
    const rowsLoaded = db.scalar('SELECT COUNT(*) FROM fact_enrollment') + db.scalar('SELECT COUNT(*) FROM fact_grade')
      + db.scalar('SELECT COUNT(*) FROM fact_attendance') + db.scalar('SELECT COUNT(*) FROM fact_graduation');
    const rejected = steps.reduce((sum, s) => sum + s.rows_rejected, 0);

    db.transaction(() => {
      for (const s of steps) {
        db.run(`INSERT INTO etl_step (run_id, step_no, step_name, layer, rows_in, rows_out, rows_rejected, duration_ms, status, message)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [s.run_id, s.step_no, s.step_name, s.layer, s.rows_in, s.rows_out, s.rows_rejected, s.duration_ms, s.status, s.message]);
      }
      db.run(`UPDATE etl_run SET finished_at = ?, duration_ms = ?, status = ?, rows_in = ?, rows_loaded = ?, rows_rejected = ?, quality_score = ? WHERE run_id = ?`,
        [finishedAt, duration, 'Succeeded', rowsIn, rowsLoaded, rejected, quality.qualityScore, runId]);
      db.setMeta('last_etl_run', String(runId));
      db.setMeta('last_etl_at', finishedAt);
      db.setMeta('last_quality_score', String(quality.qualityScore));
    });
    db.save();

    return { runId, status: 'Succeeded', rowsIn, rowsLoaded, rowsRejected: rejected, duration, qualityScore: quality.qualityScore, steps };
  } catch (error) {
    const finishedAt = now();
    db.run(`UPDATE etl_run SET finished_at = ?, status = ?, duration_ms = ? WHERE run_id = ?`,
      [finishedAt, 'Failed', Math.round(elapsed(runStart)), runId]);
    db.save();
    throw error;
  }
}

function totalRows() {
  return {
    source: db.scalar(`SELECT (SELECT COUNT(*) FROM src_student) + (SELECT COUNT(*) FROM src_enrollment) + (SELECT COUNT(*) FROM src_grade)
      + (SELECT COUNT(*) FROM src_attendance) + (SELECT COUNT(*) FROM src_graduation) + (SELECT COUNT(*) FROM src_student_snapshot)`),
    warehouse: db.scalar(`SELECT (SELECT COUNT(*) FROM fact_enrollment) + (SELECT COUNT(*) FROM fact_grade)
      + (SELECT COUNT(*) FROM fact_attendance) + (SELECT COUNT(*) FROM fact_graduation)`),
  };
}

module.exports = { run, totalRows };
