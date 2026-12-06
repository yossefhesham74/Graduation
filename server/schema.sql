PRAGMA journal_mode = MEMORY;

CREATE TABLE IF NOT EXISTS dim_date (
  date_key INTEGER PRIMARY KEY,
  full_date TEXT NOT NULL,
  day INTEGER,
  month INTEGER,
  month_name TEXT,
  quarter INTEGER,
  year INTEGER,
  day_of_week INTEGER,
  day_name TEXT,
  is_weekend INTEGER,
  semester TEXT,
  academic_year TEXT,
  term_code TEXT
);

CREATE TABLE IF NOT EXISTS dim_term (
  term_key INTEGER PRIMARY KEY AUTOINCREMENT,
  term_code TEXT UNIQUE NOT NULL,
  term_name TEXT,
  semester TEXT,
  academic_year TEXT,
  start_date TEXT,
  end_date TEXT
);

CREATE TABLE IF NOT EXISTS dim_department (
  department_key INTEGER PRIMARY KEY AUTOINCREMENT,
  department_code TEXT UNIQUE NOT NULL,
  department_name TEXT,
  faculty TEXT
);

CREATE TABLE IF NOT EXISTS dim_course (
  course_key INTEGER PRIMARY KEY AUTOINCREMENT,
  course_code TEXT UNIQUE NOT NULL,
  course_name TEXT,
  department_key INTEGER,
  credit_hours INTEGER,
  course_level INTEGER
);

CREATE TABLE IF NOT EXISTS dim_instructor (
  instructor_key INTEGER PRIMARY KEY AUTOINCREMENT,
  instructor_code TEXT UNIQUE NOT NULL,
  full_name TEXT,
  title TEXT,
  department_key INTEGER,
  hire_date TEXT
);

CREATE TABLE IF NOT EXISTS dim_student (
  student_key INTEGER PRIMARY KEY AUTOINCREMENT,
  student_code TEXT NOT NULL,
  full_name TEXT,
  gender TEXT,
  birth_date TEXT,
  governorate TEXT,
  city TEXT,
  admission_year INTEGER,
  level INTEGER,
  status TEXT,
  scholarship TEXT,
  department_key INTEGER,
  version_no INTEGER,
  valid_from TEXT,
  valid_to TEXT,
  is_current INTEGER
);

CREATE TABLE IF NOT EXISTS dim_grade_scale (
  grade_key INTEGER PRIMARY KEY AUTOINCREMENT,
  letter TEXT UNIQUE,
  min_score REAL,
  max_score REAL,
  points REAL,
  classification TEXT
);

CREATE TABLE IF NOT EXISTS fact_enrollment (
  enrollment_key INTEGER PRIMARY KEY AUTOINCREMENT,
  enrollment_code TEXT UNIQUE NOT NULL,
  date_key INTEGER,
  student_key INTEGER,
  course_key INTEGER,
  instructor_key INTEGER,
  department_key INTEGER,
  term_key INTEGER,
  student_level INTEGER,
  credit_hours INTEGER,
  sessions_total INTEGER,
  sessions_attended INTEGER,
  attendance_rate REAL
);

CREATE TABLE IF NOT EXISTS fact_grade (
  grade_key INTEGER PRIMARY KEY AUTOINCREMENT,
  grade_code TEXT UNIQUE NOT NULL,
  date_key INTEGER,
  student_key INTEGER,
  course_key INTEGER,
  instructor_key INTEGER,
  department_key INTEGER,
  term_key INTEGER,
  attempt_no INTEGER,
  score REAL,
  grade_letter_key INTEGER,
  passed INTEGER,
  on_time INTEGER
);

CREATE TABLE IF NOT EXISTS fact_attendance (
  attendance_key INTEGER PRIMARY KEY AUTOINCREMENT,
  attendance_code TEXT UNIQUE NOT NULL,
  date_key INTEGER,
  student_key INTEGER,
  course_key INTEGER,
  department_key INTEGER,
  term_key INTEGER,
  session_no INTEGER,
  attended INTEGER
);

CREATE TABLE IF NOT EXISTS fact_graduation (
  graduation_key INTEGER PRIMARY KEY AUTOINCREMENT,
  graduation_code TEXT UNIQUE NOT NULL,
  date_key INTEGER,
  student_key INTEGER,
  department_key INTEGER,
  term_key INTEGER,
  years_to_graduate REAL,
  final_gpa REAL,
  honor_flag INTEGER
);

CREATE TABLE IF NOT EXISTS stg_student_snapshot_raw (
  raw_id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_code TEXT,
  full_name TEXT,
  gender TEXT,
  birth_date TEXT,
  governorate TEXT,
  city TEXT,
  admission_year TEXT,
  level TEXT,
  status TEXT,
  scholarship TEXT,
  department_code TEXT,
  snapshot_date TEXT,
  snapshot_term TEXT,
  batch_id TEXT
);

CREATE TABLE IF NOT EXISTS stg_student_snapshot_clean (
  clean_id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_code TEXT,
  full_name TEXT,
  gender TEXT,
  birth_date TEXT,
  governorate TEXT,
  city TEXT,
  admission_year INTEGER,
  level INTEGER,
  status TEXT,
  scholarship TEXT,
  department_code TEXT,
  snapshot_date TEXT,
  snapshot_term TEXT,
  reject_reason TEXT
);

CREATE TABLE IF NOT EXISTS stg_enrollment_raw (
  raw_id INTEGER PRIMARY KEY AUTOINCREMENT,
  enrollment_code TEXT,
  student_code TEXT,
  course_code TEXT,
  instructor_code TEXT,
  term_code TEXT,
  enroll_date TEXT,
  sessions_total TEXT,
  sessions_attended TEXT,
  batch_id TEXT
);

CREATE TABLE IF NOT EXISTS stg_enrollment_clean (
  clean_id INTEGER PRIMARY KEY AUTOINCREMENT,
  enrollment_code TEXT,
  student_code TEXT,
  course_code TEXT,
  instructor_code TEXT,
  term_code TEXT,
  enroll_date TEXT,
  sessions_total INTEGER,
  sessions_attended INTEGER,
  reject_reason TEXT
);

CREATE TABLE IF NOT EXISTS stg_grade_raw (
  raw_id INTEGER PRIMARY KEY AUTOINCREMENT,
  grade_code TEXT,
  student_code TEXT,
  course_code TEXT,
  instructor_code TEXT,
  term_code TEXT,
  exam_date TEXT,
  score_raw TEXT,
  attempt_no TEXT,
  batch_id TEXT
);

CREATE TABLE IF NOT EXISTS stg_grade_clean (
  clean_id INTEGER PRIMARY KEY AUTOINCREMENT,
  grade_code TEXT,
  student_code TEXT,
  course_code TEXT,
  instructor_code TEXT,
  term_code TEXT,
  exam_date TEXT,
  score REAL,
  attempt_no INTEGER,
  reject_reason TEXT
);

CREATE TABLE IF NOT EXISTS stg_attendance_raw (
  raw_id INTEGER PRIMARY KEY AUTOINCREMENT,
  attendance_code TEXT,
  student_code TEXT,
  course_code TEXT,
  term_code TEXT,
  session_no TEXT,
  session_date TEXT,
  attended_raw TEXT,
  batch_id TEXT
);

CREATE TABLE IF NOT EXISTS stg_attendance_clean (
  clean_id INTEGER PRIMARY KEY AUTOINCREMENT,
  attendance_code TEXT,
  student_code TEXT,
  course_code TEXT,
  term_code TEXT,
  session_no INTEGER,
  session_date TEXT,
  attended INTEGER,
  reject_reason TEXT
);

CREATE TABLE IF NOT EXISTS stg_graduation_raw (
  raw_id INTEGER PRIMARY KEY AUTOINCREMENT,
  graduation_code TEXT,
  student_code TEXT,
  department_code TEXT,
  term_code TEXT,
  graduation_date TEXT,
  final_gpa TEXT,
  batch_id TEXT
);

CREATE TABLE IF NOT EXISTS stg_graduation_clean (
  clean_id INTEGER PRIMARY KEY AUTOINCREMENT,
  graduation_code TEXT,
  student_code TEXT,
  department_code TEXT,
  term_code TEXT,
  graduation_date TEXT,
  final_gpa REAL,
  reject_reason TEXT
);

CREATE TABLE IF NOT EXISTS etl_run (
  run_id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT,
  finished_at TEXT,
  duration_ms INTEGER,
  status TEXT,
  trigger_source TEXT,
  rows_in INTEGER,
  rows_loaded INTEGER,
  rows_rejected INTEGER,
  quality_score REAL
);

CREATE TABLE IF NOT EXISTS etl_step (
  step_id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER,
  step_no INTEGER,
  step_name TEXT,
  layer TEXT,
  rows_in INTEGER,
  rows_out INTEGER,
  rows_rejected INTEGER,
  duration_ms INTEGER,
  status TEXT,
  message TEXT
);

CREATE TABLE IF NOT EXISTS dq_check (
  check_id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER,
  check_name TEXT,
  category TEXT,
  table_name TEXT,
  passed_rows INTEGER,
  failed_rows INTEGER,
  severity TEXT,
  status TEXT
);

CREATE TABLE IF NOT EXISTS agg_term_department (
  term_key INTEGER,
  department_key INTEGER,
  enrollments INTEGER,
  students INTEGER,
  credits INTEGER,
  exams INTEGER,
  avg_score REAL,
  pass_rate REAL,
  attendance_rate REAL,
  PRIMARY KEY (term_key, department_key)
);

CREATE TABLE IF NOT EXISTS agg_course_level (
  course_key INTEGER,
  student_level INTEGER,
  department_key INTEGER,
  exams INTEGER,
  avg_score REAL,
  pass_rate REAL,
  fail_rate REAL,
  avg_attendance REAL
);

CREATE TABLE IF NOT EXISTS agg_graduation_year (
  year INTEGER,
  department_key INTEGER,
  graduates INTEGER,
  avg_years REAL,
  avg_gpa REAL,
  honors INTEGER
);

CREATE TABLE IF NOT EXISTS meta_state (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE INDEX IF NOT EXISTS idx_dim_student_code ON dim_student(student_code, is_current);
CREATE INDEX IF NOT EXISTS idx_fact_enr_student ON fact_enrollment(student_key);
CREATE INDEX IF NOT EXISTS idx_fact_enr_term ON fact_enrollment(term_key);
CREATE INDEX IF NOT EXISTS idx_fact_grade_student ON fact_grade(student_key);
CREATE INDEX IF NOT EXISTS idx_fact_grade_term ON fact_grade(term_key);
CREATE INDEX IF NOT EXISTS idx_fact_grade_course ON fact_grade(course_key);
CREATE INDEX IF NOT EXISTS idx_fact_att_term ON fact_attendance(term_key);
CREATE INDEX IF NOT EXISTS idx_fact_grad_student ON fact_graduation(student_key);

CREATE TABLE IF NOT EXISTS src_department (
  department_id INTEGER PRIMARY KEY,
  department_code TEXT,
  department_name TEXT,
  faculty TEXT
);

CREATE TABLE IF NOT EXISTS src_course (
  course_id INTEGER PRIMARY KEY,
  course_code TEXT,
  course_name TEXT,
  department_code TEXT,
  credit_hours TEXT,
  course_level TEXT
);

CREATE TABLE IF NOT EXISTS src_instructor (
  instructor_id INTEGER PRIMARY KEY,
  instructor_code TEXT,
  full_name TEXT,
  title TEXT,
  department_code TEXT,
  hire_date TEXT
);

CREATE TABLE IF NOT EXISTS src_term (
  term_id INTEGER PRIMARY KEY,
  term_code TEXT,
  term_name TEXT,
  semester TEXT,
  academic_year TEXT,
  start_date TEXT,
  end_date TEXT
);

CREATE TABLE IF NOT EXISTS src_student (
  student_id INTEGER PRIMARY KEY,
  student_code TEXT,
  full_name TEXT,
  gender TEXT,
  birth_date TEXT,
  governorate TEXT,
  city TEXT,
  admission_year TEXT,
  department_code TEXT,
  scholarship TEXT
);

CREATE TABLE IF NOT EXISTS src_student_snapshot (
  snapshot_id INTEGER PRIMARY KEY,
  student_code TEXT,
  level TEXT,
  status TEXT,
  city TEXT,
  term_code TEXT,
  snapshot_date TEXT
);

CREATE TABLE IF NOT EXISTS src_enrollment (
  enrollment_id INTEGER PRIMARY KEY,
  enrollment_code TEXT,
  student_code TEXT,
  course_code TEXT,
  instructor_code TEXT,
  term_code TEXT,
  enroll_date TEXT,
  sessions_total TEXT,
  sessions_attended TEXT
);

CREATE TABLE IF NOT EXISTS src_grade (
  grade_id INTEGER PRIMARY KEY,
  grade_code TEXT,
  student_code TEXT,
  course_code TEXT,
  instructor_code TEXT,
  term_code TEXT,
  exam_date TEXT,
  score TEXT,
  attempt_no TEXT
);

CREATE TABLE IF NOT EXISTS src_attendance (
  attendance_id INTEGER PRIMARY KEY,
  attendance_code TEXT,
  student_code TEXT,
  course_code TEXT,
  term_code TEXT,
  session_no TEXT,
  session_date TEXT,
  attended TEXT
);

CREATE TABLE IF NOT EXISTS src_graduation (
  graduation_id INTEGER PRIMARY KEY,
  graduation_code TEXT,
  student_code TEXT,
  department_code TEXT,
  term_code TEXT,
  graduation_date TEXT,
  final_gpa TEXT
);
