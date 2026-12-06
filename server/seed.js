const db = require('./db');
const { rng, pad, round, scramble } = require('./util');

const DEPARTMENTS = [
  ['CS', 'Computer Science', 'Faculty of Computers and Information'],
  ['IS', 'Information Systems', 'Faculty of Computers and Information'],
  ['IT', 'Information Technology', 'Faculty of Computers and Information'],
  ['SE', 'Software Engineering', 'Faculty of Computers and Information'],
  ['DS', 'Data Science', 'Faculty of Computers and Information'],
  ['AI', 'Artificial Intelligence', 'Faculty of Computers and Information'],
];

const COURSE_CATALOG = {
  CS: ['Data Structures', 'Algorithms', 'Operating Systems', 'Computer Networks', 'Compilers', 'Distributed Systems'],
  IS: ['Database Systems', 'Enterprise Architecture', 'Business Intelligence', 'Systems Analysis', 'ERP Systems', 'Cloud Platforms'],
  IT: ['Web Technologies', 'Network Security', 'Cloud Infrastructure', 'Mobile Computing', 'DevOps Engineering', 'Virtualization'],
  SE: ['Software Design', 'Software Testing', 'Agile Methods', 'Requirements Engineering', 'Quality Assurance', 'Software Metrics'],
  DS: ['Data Warehousing', 'Statistics for Data', 'Data Mining', 'Machine Learning Basics', 'Data Visualization', 'Big Data Storage'],
  AI: ['Artificial Intelligence', 'Neural Networks', 'Computer Vision', 'Natural Language Processing', 'Reinforcement Learning', 'Knowledge Systems'],
};

const TITLES = ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Teaching Assistant'];

const GOVERNORATES = {
  Gharbia: ['Tanta', 'El Mahalla El Kubra', 'Kafr El Zayat', 'Zefta', 'Basyoun'],
  Cairo: ['Nasr City', 'Helwan', 'Maadi', 'Downtown', 'Shoubra'],
  Alexandria: ['Sidi Gaber', 'Smouha', 'Borg El Arab', 'Miami', 'Agami'],
  Dakahlia: ['Mansoura', 'Talkha', 'Mit Ghamr', 'Belqas', 'Sherbin'],
  Sharqia: ['Zagazig', 'Bilbeis', '10th of Ramadan', 'Abu Hammad', 'Faqous'],
  Menoufia: ['Shebin El Kom', 'Menouf', 'Quesna', 'Ashmoun', 'Tala'],
  Beheira: ['Damanhour', 'Kafr El Dawwar', 'Rashid', 'Itay El Barud', 'Abu El Matamir'],
  Giza: ['Dokki', 'Haram', '6th of October', 'Sheikh Zayed', 'Faisal'],
};

const FIRST_NAMES_M = ['Ahmed', 'Mohamed', 'Mahmoud', 'Youssef', 'Omar', 'Ali', 'Hassan', 'Karim', 'Tarek', 'Sherif', 'Mostafa', 'Amr', 'Khaled', 'Hany', 'Islam', 'Bassem', 'Nader', 'Ziad', 'Fady', 'Ashraf'];
const FIRST_NAMES_F = ['Mariam', 'Nour', 'Salma', 'Yasmin', 'Aya', 'Dina', 'Heba', 'Rana', 'Sara', 'Farida', 'Reem', 'Menna', 'Shaimaa', 'Esraa', 'Hala', 'Doaa', 'Nada', 'Ghada', 'Rania', 'Alaa'];
const FAMILY_NAMES = ['Hassan', 'Ibrahim', 'El-Sayed', 'Abdelaziz', 'Mahgoub', 'Fahmy', 'Elsharkawy', 'Mansour', 'Fouad', 'Rashad', 'Elmasry', 'Gaber', 'Hamdy', 'Kamal', 'Saad', 'Tawfik', 'Nassar', 'Zaki', 'Shaaban', 'Lotfy', 'Barakat', 'Elgendy', 'Abdelrahman', 'Hegazy'];

const GRADE_SCALE = [
  ['A+', 95, 100, 4.0, 'Excellent'],
  ['A', 90, 94.99, 3.75, 'Excellent'],
  ['A-', 85, 89.99, 3.5, 'Very Good'],
  ['B+', 80, 84.99, 3.25, 'Very Good'],
  ['B', 75, 79.99, 3.0, 'Good'],
  ['B-', 70, 74.99, 2.75, 'Good'],
  ['C+', 65, 69.99, 2.5, 'Pass'],
  ['C', 60, 64.99, 2.25, 'Pass'],
  ['D', 50, 59.99, 2.0, 'Pass'],
  ['F', 0, 49.99, 0.0, 'Fail'],
];

function buildCalendar() {
  const rows = [];
  const start = new Date('2022-09-01T00:00:00Z');
  const end = new Date('2026-06-30T00:00:00Z');
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const month = d.getUTCMonth() + 1;
    const year = d.getUTCFullYear();
    const semester = month >= 9 ? 'Fall' : month <= 1 ? 'Winter' : month <= 6 ? 'Spring' : 'Summer';
    const academicYear = month >= 9 ? `${year}/${year + 1}` : `${year - 1}/${year}`;
    rows.push({
      date_key: Number(`${year}${pad(month)}${pad(d.getUTCDate())}`),
      full_date: d.toISOString().slice(0, 10),
      day: d.getUTCDate(),
      month,
      month_name: monthNames[month - 1],
      quarter: Math.ceil(month / 3),
      year,
      day_of_week: d.getUTCDay(),
      day_name: dayNames[d.getUTCDay()],
      is_weekend: d.getUTCDay() === 5 || d.getUTCDay() === 6 ? 1 : 0,
      semester,
      academic_year: academicYear,
      term_code: `${year}-${month >= 9 ? 'F' : month <= 1 ? 'W' : month <= 6 ? 'S' : 'U'}`,
    });
  }
  return rows;
}

function termLabel(code) {
  const [year, marker] = code.split('-');
  const name = marker === 'F' ? 'Fall' : marker === 'S' ? 'Spring' : marker === 'W' ? 'Winter' : 'Summer';
  return { name, academicYear: marker === 'F' ? `${year}/${Number(year) + 1}` : `${Number(year) - 1}/${year}` };
}

function scoreToLetter(score) {
  for (const [letter, min, max, points, classification] of GRADE_SCALE) {
    if (score >= min && score <= max) return { letter, points, classification };
  }
  return { letter: 'F', points: 0, classification: 'Fail' };
}

async function generate(force = false) {
  if (!force && db.getMeta('seeded') === '1') return { seeded: false };
  const random = rng(20260114);
  const tables = [
    'agg_term_department', 'agg_course_level', 'agg_graduation_year', 'dq_check', 'etl_step', 'etl_run',
    'fact_graduation', 'fact_attendance', 'fact_grade', 'fact_enrollment',
    'stg_graduation_clean', 'stg_graduation_raw', 'stg_attendance_clean', 'stg_attendance_raw',
    'stg_grade_clean', 'stg_grade_raw', 'stg_enrollment_clean', 'stg_enrollment_raw',
    'stg_student_snapshot_clean', 'stg_student_snapshot_raw',
    'dim_student', 'dim_course', 'dim_instructor', 'dim_department', 'dim_term', 'dim_date', 'dim_grade_scale',
    'src_graduation', 'src_attendance', 'src_grade', 'src_enrollment', 'src_student_snapshot',
    'src_student', 'src_term', 'src_instructor', 'src_course', 'src_department',
  ];
  for (const table of tables) db.run(`DELETE FROM ${table}`);
  db.run("DELETE FROM sqlite_sequence");

  db.insertRows('src_department', ['department_id', 'department_code', 'department_name', 'faculty'],
    DEPARTMENTS.map((d, i) => ({ department_id: i + 1, department_code: d[0], department_name: d[1], faculty: d[2] })));

  const courses = [];
  let courseId = 1;
  DEPARTMENTS.forEach(([code]) => {
    COURSE_CATALOG[code].forEach((name, idx) => {
      const level = Math.min(4, Math.floor(idx / 2) + 1);
      courses.push({
        course_id: courseId,
        course_code: `${code}${300 + idx * 7 + courseId}`,
        course_name: name,
        department_code: code,
        credit_hours: idx % 3 === 0 ? '3' : idx % 3 === 1 ? '3' : '2',
        course_level: String(level),
      });
      courseId += 1;
    });
  });
  db.insertRows('src_course', ['course_id', 'course_code', 'course_name', 'department_code', 'credit_hours', 'course_level'], courses);

  const instructors = [];
  let instructorId = 1;
  DEPARTMENTS.forEach(([code], dIdx) => {
    for (let i = 0; i < 6; i += 1) {
      const gender = i % 3 === 0 ? FIRST_NAMES_F : FIRST_NAMES_M;
      const name = `${i % 2 === 0 ? 'Dr. ' : 'Eng. '}${gender[Math.floor(random() * gender.length)]} ${FAMILY_NAMES[Math.floor(random() * FAMILY_NAMES.length)]}`;
      instructors.push({
        instructor_id: instructorId,
        instructor_code: `INS-${pad(instructorId, 4)}`,
        full_name: name,
        title: TITLES[i % TITLES.length],
        department_code: code,
        hire_date: `${2008 + ((dIdx + i) % 15)}-09-01`,
      });
      instructorId += 1;
    }
  });
  db.insertRows('src_instructor', ['instructor_id', 'instructor_code', 'full_name', 'title', 'department_code', 'hire_date'], instructors);

  const termCodes = ['2023-F', '2024-S', '2024-F', '2025-S', '2025-F', '2026-S'];
  const terms = termCodes.map((code, i) => {
    const info = termLabel(code);
    const [year, marker] = code.split('-');
    const startMonth = marker === 'F' ? '09' : marker === 'S' ? '02' : '07';
    return {
      term_id: i + 1,
      term_code: code,
      term_name: `${info.name} ${info.academicYear}`,
      semester: info.name,
      academic_year: info.academicYear,
      start_date: `${year}-${startMonth}-01`,
      end_date: `${year}-${marker === 'F' ? '12' : '06'}-28`,
    };
  });
  db.insertRows('src_term', ['term_id', 'term_code', 'term_name', 'semester', 'academic_year', 'start_date', 'end_date'], terms);

  const students = [];
  const snapshots = [];
  const studentCount = 520;
  for (let i = 1; i <= studentCount; i += 1) {
    const isFemale = random() < 0.48;
    const first = isFemale ? FIRST_NAMES_F[Math.floor(random() * FIRST_NAMES_F.length)] : FIRST_NAMES_M[Math.floor(random() * FIRST_NAMES_M.length)];
    const family = FAMILY_NAMES[Math.floor(random() * FAMILY_NAMES.length)];
    const governorate = Object.keys(GOVERNORATES)[Math.floor(random() * 8)];
    const city = GOVERNORATES[governorate][Math.floor(random() * 5)];
    const admissionYear = 2020 + Math.floor(random() * 5);
    const dept = DEPARTMENTS[Math.floor(random() * DEPARTMENTS.length)][0];
    students.push({
      student_id: i,
      student_code: `STD-${pad(20000 + i, 5)}`,
      full_name: `${first} ${family}`,
      gender: isFemale ? 'Female' : 'Male',
      birth_date: `${2001 + Math.floor(random() * 4)}-${pad(1 + Math.floor(random() * 12))}-${pad(1 + Math.floor(random() * 27))}`,
      governorate,
      city,
      admission_year: String(admissionYear),
      department_code: dept,
      scholarship: random() < 0.14 ? 'Yes' : 'No',
    });
  }
  db.insertRows('src_student', ['student_id', 'student_code', 'full_name', 'gender', 'birth_date', 'governorate', 'city', 'admission_year', 'department_code', 'scholarship'], students);

  const snapshotsPerStudent = 5;
  let snapshotId = 1;
  for (const s of students) {
    let level = 2 + Math.floor(random() * 2);
    let status = 'Active';
    let city = s.city;
    for (let k = 0; k < snapshotsPerStudent; k += 1) {
      const term = terms[Math.min(terms.length - 1, 1 + k)];
      if (k === 2 && random() < 0.22) city = GOVERNORATES[Object.keys(GOVERNORATES)[Math.floor(random() * 8)]][0];
      if (k === 3 && random() < 0.1) status = 'Graduated';
      if (k === 4 && status === 'Active' && level > 4) level = 4;
      snapshots.push({
        snapshot_id: snapshotId,
        student_code: s.student_code,
        level: String(level),
        status,
        city,
        term_code: term.term_code,
        snapshot_date: term.start_date,
      });
      snapshotId += 1;
      if (level < 4) level += 1;
    }
  }
  db.insertRows('src_student_snapshot', ['snapshot_id', 'student_code', 'level', 'status', 'city', 'term_code', 'snapshot_date'], snapshots);

  const enrollments = [];
  const grades = [];
  const attendance = [];
  let enrollmentId = 1;
  let gradeId = 1;
  let attendanceId = 1;
  const studentByCode = new Map(students.map((s) => [s.student_code, s]));
  const courseByDept = new Map();
  for (const c of courses) {
    if (!courseByDept.has(c.department_code)) courseByDept.set(c.department_code, []);
    courseByDept.get(c.department_code).push(c);
  }
  const instructorByDept = new Map();
  for (const i of instructors) {
    if (!instructorByDept.has(i.department_code)) instructorByDept.set(i.department_code, []);
    instructorByDept.get(i.department_code).push(i);
  }

  for (const term of terms) {
    for (const s of students) {
      const deptCourses = courseByDept.get(s.department_code);
      const count = 4 + Math.floor(random() * 2);
      const chosen = scramble(deptCourses, random).slice(0, count);
      const deptInstructors = instructorByDept.get(s.department_code);
      for (const c of chosen) {
        const instructor = deptInstructors[Math.floor(random() * deptInstructors.length)];
        const totalSessions = 12;
        const attended = Math.min(totalSessions, Math.round(totalSessions * (0.55 + random() * 0.45)));
        const courseCode = c.course_code;
        enrollments.push({
          enrollment_id: enrollmentId,
          enrollment_code: `ENR-${pad(enrollmentId, 6)}`,
          student_code: s.student_code,
          course_code: courseCode,
          instructor_code: instructor.instructor_code,
          term_code: term.term_code,
          enroll_date: term.start_date,
          sessions_total: String(totalSessions),
          sessions_attended: String(attended),
        });
        enrollmentId += 1;
        const attendanceRatio = Number(attended) / totalSessions;
        const base = 24 + random() * 56 + attendanceRatio * 18;
        const score = round(Math.max(0, Math.min(100, base)), 2);
        grades.push({
          grade_id: gradeId,
          grade_code: `GRD-${pad(gradeId, 6)}`,
          student_code: s.student_code,
          course_code: courseCode,
          instructor_code: instructor.instructor_code,
          term_code: term.term_code,
          exam_date: term.end_date,
          score: String(score),
          attempt_no: score < 50 && random() < 0.4 ? '2' : '1',
        });
        gradeId += 1;
        for (let session = 1; session <= 6; session += 1) {
          const day = new Date(`${term.start_date}T00:00:00Z`);
          day.setUTCDate(day.getUTCDate() + (session - 1) * 14);
          attendance.push({
            attendance_id: attendanceId,
            attendance_code: `ATT-${pad(attendanceId, 7)}`,
            student_code: s.student_code,
            course_code: courseCode,
            term_code: term.term_code,
            session_no: String(session),
            session_date: day.toISOString().slice(0, 10),
            attended: random() < attended / totalSessions ? '1' : '0',
          });
          attendanceId += 1;
        }
      }
    }
  }

  const corruptions = Math.round(enrollments.length * 0.012);
  for (let k = 0; k < corruptions; k += 1) {
    const idx = Math.floor(random() * enrollments.length);
    const choice = Math.floor(random() * 4);
    if (choice === 0) enrollments[idx].student_code = 'STD-99999';
    if (choice === 1) enrollments[idx].sessions_attended = 'N/A';
    if (choice === 2) enrollments[idx].course_code = '';
    if (choice === 3) enrollments[idx].enroll_date = null;
  }
  const gradeCorruptions = Math.round(grades.length * 0.01);
  for (let k = 0; k < gradeCorruptions; k += 1) {
    const idx = Math.floor(random() * grades.length);
    const choice = Math.floor(random() * 3);
    if (choice === 0) grades[idx].score = String(round(100 + random() * 20, 2));
    if (choice === 1) grades[idx].score = 'absent';
    if (choice === 2) grades[idx].term_code = '2022-F';
  }
  const attCorruptions = Math.round(attendance.length * 0.004);
  for (let k = 0; k < attCorruptions; k += 1) {
    const idx = Math.floor(random() * attendance.length);
    attendance[idx].attended = 'maybe';
  }

  db.insertRows('src_enrollment', ['enrollment_id', 'enrollment_code', 'student_code', 'course_code', 'instructor_code', 'term_code', 'enroll_date', 'sessions_total', 'sessions_attended'], enrollments);
  db.insertRows('src_grade', ['grade_id', 'grade_code', 'student_code', 'course_code', 'instructor_code', 'term_code', 'exam_date', 'score', 'attempt_no'], grades);
  db.insertRows('src_attendance', ['attendance_id', 'attendance_code', 'student_code', 'course_code', 'term_code', 'session_no', 'session_date', 'attended'], attendance);

  const graduates = [];
  let graduationId = 1;
  for (const s of students) {
    const finalSnapshot = snapshots.filter((x) => x.student_code === s.student_code).slice(-1)[0];
    const shouldGraduate = finalSnapshot && finalSnapshot.status === 'Graduated' ? true : random() < 0.18;
    if (!shouldGraduate) continue;
    const term = terms[terms.length - 1];
    graduates.push({
      graduation_id: graduationId,
      graduation_code: `GRD-G-${pad(graduationId, 4)}`,
      student_code: s.student_code,
      department_code: s.department_code,
      term_code: term.term_code,
      graduation_date: term.end_date,
      final_gpa: String(round(2.1 + random() * 1.85, 2)),
    });
    graduationId += 1;
  }
  db.insertRows('src_graduation', ['graduation_id', 'graduation_code', 'student_code', 'department_code', 'term_code', 'graduation_date', 'final_gpa'], graduates);

  db.insertRows('dim_grade_scale', ['letter', 'min_score', 'max_score', 'points', 'classification'],
    GRADE_SCALE.map((g) => ({ letter: g[0], min_score: g[1], max_score: g[2], points: g[3], classification: g[4] })));
  db.insertRows('dim_date', ['date_key', 'full_date', 'day', 'month', 'month_name', 'quarter', 'year', 'day_of_week', 'day_name', 'is_weekend', 'semester', 'academic_year', 'term_code'], buildCalendar());

  db.setMeta('seeded', '1');
  db.setMeta('seeded_at', new Date().toISOString());
  db.save();
  return {
    seeded: true,
    sourceRows: enrollments.length + grades.length + attendance.length + graduates.length + snapshots.length,
    students: students.length,
    enrollments: enrollments.length,
    grades: grades.length,
    attendance: attendance.length,
  };
}

module.exports = { generate, scoreToLetter, GRADE_SCALE, DEPARTMENTS };
