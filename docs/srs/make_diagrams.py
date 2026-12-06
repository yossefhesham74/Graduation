import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from diagram_kit import (Canvas, title_block, legend, connector, arrow_head, font, INK, MUTED, LIGHT, BORDER,
                         BLUE, BLUE_BG, TEAL, TEAL_BG, VIOLET, VIOLET_BG, AMBER, AMBER_BG, GREEN, GREEN_BG,
                         ROSE, ROSE_BG, SLATE_BG)

OUT = os.path.join(os.path.dirname(__file__), 'diagrams')

ACTORS = [
    ('AC-01', 'Faculty Dean', 'Reviews institutional KPIs and departmental performance each semester', '#E8F1FB', BLUE),
    ('AC-02', 'Department Head', 'Compares departments and courses and follows the advising queue', '#F1EBFB', VIOLET),
    ('AC-03', 'Instructor', 'Reviews course and cohort outcomes for the courses they deliver', '#E6F4F1', TEAL),
    ('AC-04', 'Teaching Assistant', 'Monitors attendance and flags students at risk', '#FEF3E2', AMBER),
    ('AC-05', 'Academic Advisor', 'Investigates individual student history and advises on intervention', '#E8F5EC', GREEN),
    ('AC-06', 'Quality Assurance Officer', 'Audits the data pipeline and validates the quality scorecard', '#FCE8ED', ROSE),
    ('AC-07', 'Data Engineer', 'Operates the pipeline, reloads the warehouse and inspects rejected rows', '#E8F1FB', BLUE),
    ('AC-08', 'Student Records Officer', 'Owns the student master and snapshot feeds', '#F1EBFB', VIOLET),
    ('AC-09', 'Registration System', 'Registration and enrollment records', '#F1F5F9', MUTED),
    ('AC-10', 'Examination System', 'Exam results and attempt records', '#F1F5F9', MUTED),
    ('AC-11', 'Attendance System', 'Session level attendance feeds', '#F1F5F9', MUTED),
    ('AC-12', 'Graduation Registry', 'Graduation, GPA and honors records', '#F1F5F9', MUTED),
]

FUNCTIONAL = [
    ('FR-01', 'Source layer ingestion', 'High', 'The system shall load registrations, examination results, attendance and graduation records into dedicated source tables for every business process.'),
    ('FR-02', 'Staging extraction', 'High', 'The system shall extract every source table into a raw staging table stamped with a batch identifier for each pipeline execution.'),
    ('FR-03', 'Transformation and validation', 'High', 'The system shall cast types, validate business rules and store rejected rows with a reason instead of dropping them.'),
    ('FR-04', 'Conformed dimension load', 'High', 'The system shall load department, term, course, instructor and student dimensions with surrogate keys and idempotent inserts.'),
    ('FR-05', 'Slowly changing dimension type 2', 'High', 'The system shall create a new student version when level, city, status, department or scholarship changes and shall close the previous version.'),
    ('FR-06', 'Point in time fact loading', 'High', 'The system shall resolve fact surrogate keys against the dimension version valid on the event date.'),
    ('FR-07', 'Fact table loading', 'High', 'The system shall load enrollment, grade, attendance and graduation facts with duplicate protection at the declared grain.'),
    ('FR-08', 'Aggregate maintenance', 'Medium', 'The system shall rebuild aggregate tables for term by department, course by level and graduation by year after every load.'),
    ('FR-09', 'Pipeline audit trail', 'High', 'The system shall record start, finish, duration, row counts, status and per step detail for every execution.'),
    ('FR-10', 'Data quality suite', 'High', 'The system shall execute at least eleven validation rules and compute a quality score for every execution.'),
    ('FR-11', 'Rejected row inspection', 'Medium', 'The system shall expose rejected rows by feed with the failing rule for investigation.'),
    ('FR-12', 'Executive dashboard', 'High', 'The system shall present headline KPIs, trends, distributions and cohort comparisons on a single overview screen.'),
    ('FR-13', 'OLAP navigation', 'High', 'The system shall support slice, dice, pivot, roll up and drill down over four analytical cubes.'),
    ('FR-14', 'Student 360 view', 'Medium', 'The system shall present one student with version history, exam results and attendance per semester.'),
    ('FR-15', 'Read only SQL workbench', 'Medium', 'The system shall allow read only SELECT queries and shall reject any other statement.'),
    ('FR-16', 'Business question library', 'Low', 'The system shall provide a curated library of at least fifteen business questions with ready queries.'),
    ('FR-17', 'Schema and lineage view', 'Medium', 'The system shall document grain, relationships, bus matrix and source to target lineage inside the interface.'),
    ('FR-18', 'Manual pipeline execution', 'Medium', 'The system shall allow an authorised operator to trigger a pipeline run from the interface or the command line.'),
]

QUALITY = [
    ('QR-01', 'Performance', 'The overview payload shall be served in under 400 ms with 500 concurrent students and 110000 fact rows.'),
    ('QR-02', 'Performance', 'A cube query for one cube with two axes shall complete in under 600 ms.'),
    ('QR-03', 'Reliability', 'A pipeline run shall be atomic per layer so that a failure never leaves the warehouse partially loaded.'),
    ('QR-04', 'Reliability', 'Repeated runs shall be idempotent and shall not duplicate fact rows.'),
    ('QR-05', 'Correctness', 'Historical facts shall always join the student version valid on the event date.'),
    ('QR-06', 'Data quality', 'The quality score shall equal the share of passed rules and shall reach 100 percent on clean source data.'),
    ('QR-07', 'Security', 'The data access layer shall expose read only access and shall reject any mutating SQL statement.'),
    ('QR-08', 'Usability', 'Every screen shall render without external assets and shall remain usable from 900 px width.'),
    ('QR-09', 'Portability', 'The system shall run on Node 18 or newer with no external database server.'),
    ('QR-10', 'Observability', 'Every pipeline step shall expose row counts and duration through the API.'),
    ('QR-11', 'Maintainability', 'Warehouse logic shall be separated into schema, seed, ETL, OLAP and analytics modules.'),
    ('QR-12', 'Data volume', 'The system shall support at least 500 students, 36 courses and 6 semesters.'),
]

USECASES = [
    ('UC-01', 'View executive overview', 'AC-01, AC-02', 'FR-12', 'Dean opens the overview and reads KPIs, trend and department league.'),
    ('UC-02', 'Explore a cube', 'AC-02, AC-03', 'FR-13', 'Analyst slices by semester and pivots department against course.'),
    ('UC-03', 'Drill into a department', 'AC-02', 'FR-13', 'Analyst drills from department to course to instructor.'),
    ('UC-04', 'Review course health', 'AC-02, AC-03', 'FR-12', 'Head reviews pass rate, failures and attendance per course.'),
    ('UC-05', 'Follow the advising queue', 'AC-05, AC-04', 'FR-14', 'Advisor opens flagged students and inspects one student history.'),
    ('UC-06', 'Audit student history', 'AC-05, AC-08', 'FR-05, FR-14', 'Advisor verifies level, city and status changes across versions.'),
    ('UC-07', 'Run the pipeline', 'AC-07', 'FR-18, FR-09', 'Engineer triggers a load and follows the step log.'),
    ('UC-08', 'Inspect rejected rows', 'AC-07, AC-06', 'FR-11', 'Engineer filters rejected rows by feed and reads the failing rule.'),
    ('UC-09', 'Validate quality scorecard', 'AC-06', 'FR-10', 'Officer confirms all rules pass and signs off the load.'),
    ('UC-10', 'Query the warehouse', 'AC-02, AC-07', 'FR-15', 'Analyst runs a read only query and exports the result.'),
    ('UC-11', 'Answer a business question', 'AC-01, AC-02', 'FR-16', 'Analyst loads a curated question and executes the stored query.'),
    ('UC-12', 'Review model documentation', 'AC-06, AC-07', 'FR-17', 'Officer checks grain declarations, bus matrix and lineage.'),
    ('UC-13', 'Monitor data feeds', 'AC-08, AC-07', 'FR-01, FR-02', 'Records officer confirms every feed was extracted in the batch.'),
]

NONFUNCTIONAL_TABLES = [
    ('NFR-01', 'Performance', 'Overview API under 400 ms, cube query under 600 ms', 'Measured response time', 'QL-01'),
    ('NFR-02', 'Scalability', '500 students, 36 courses, 6 semesters, 110000 fact rows', 'Row and entity counts', 'QL-02'),
    ('NFR-03', 'Reliability', 'Atomic loads, idempotent reruns, no duplicate facts', 'Repeated run diff equals zero', 'QL-03'),
    ('NFR-04', 'Data integrity', 'Zero referential orphans and zero out of range measures', 'Quality suite result', 'QL-04'),
    ('NFR-05', 'Security', 'Read only SQL, no mutating statements', 'Forbidden keyword rejection', 'QL-05'),
    ('NFR-06', 'Portability', 'Node 18 or newer, embedded database, no server install', 'Clean machine bootstrap', 'QL-06'),
    ('NFR-07', 'Usability', 'Responsive from 900 px, no external assets', 'Manual review', 'QL-07'),
    ('NFR-08', 'Observability', 'Every step logs rows and duration', 'Step API payload', 'QL-08'),
    ('NFR-09', 'Maintainability', 'Layered modules with single responsibility', 'Module review', 'QL-09'),
    ('NFR-10', 'Auditability', 'Every load traceable to a run and a batch', 'Run and step records', 'QL-10'),
]

ARCH = [
    ('Presentation', 'Eight browser screens', 'Dashboard, OLAP explorer, quality console, SQL workbench', BLUE_BG, BLUE),
    ('Application', 'Express REST API', '23 endpoints for analytics, OLAP, ETL control and data access', VIOLET_BG, VIOLET),
    ('Domain services', 'Analytics and OLAP engine', 'Cube metadata, measures, axes and aggregation planning', TEAL_BG, TEAL),
    ('Data management', 'ETL pipeline and quality gates', 'Extract, transform, dimension load, fact load, aggregates, checks', AMBER_BG, AMBER),
    ('Storage', 'Dimensional warehouse', '10 source, 10 staging, 7 dimensions, 4 facts, 3 aggregates, 3 control', GREEN_BG, GREEN),
]

RISKS = [
    ('R-01', 'Source feeds arrive with inconsistent keys between systems', 'High', 'High', 'Referential validation rejects unknown keys and reports the reason for every rejection'),
    ('R-02', 'Late arriving dimension changes rewrite history', 'High', 'Medium', 'Type 2 versions with validity windows and point in time fact lookups'),
    ('R-03', 'Pipeline failure leaves a half loaded warehouse', 'High', 'Low', 'Each layer loads inside a transaction and the run is marked failed on error'),
    ('R-04', 'Duplicate batches inflate fact measures', 'Medium', 'High', 'Natural fact keys with uniqueness checks and idempotent loads'),
    ('R-05', 'Large fact scans slow down analytical screens', 'Medium', 'Medium', 'Aggregate tables plus a row cap on interactive queries'),
    ('R-06', 'Stakeholders disagree on KPI definitions', 'Medium', 'Medium', 'Measures are declared once in cube metadata and reused everywhere'),
    ('R-07', 'Read only workbench is abused to mutate data', 'Low', 'High', 'Statement whitelist and forbidden keyword rejection'),
    ('R-08', 'Dataset becomes stale during the defence', 'Medium', 'Low', 'Manual rebuild and pipeline control from the interface'),
]

TRACE = [
    ('FR-01', 'Source layer ingestion', 'UC-13', 'ETL extract step', 'TC-01'),
    ('FR-02', 'Staging extraction', 'UC-13', 'Raw staging tables', 'TC-01'),
    ('FR-03', 'Transformation and validation', 'UC-08', 'Transform and reject capture', 'TC-02'),
    ('FR-04', 'Conformed dimension load', 'UC-12', 'Dimension loader', 'TC-03'),
    ('FR-05', 'SCD type 2', 'UC-06', 'Versioning logic', 'TC-04'),
    ('FR-06', 'Point in time fact loading', 'UC-06', 'Fact loader key resolution', 'TC-05'),
    ('FR-07', 'Fact table loading', 'UC-07', 'Fact loader', 'TC-05'),
    ('FR-08', 'Aggregate maintenance', 'UC-02', 'Aggregate refresh', 'TC-06'),
    ('FR-09', 'Pipeline audit trail', 'UC-07', 'Run and step tables', 'TC-07'),
    ('FR-10', 'Data quality suite', 'UC-09', 'Check engine', 'TC-08'),
    ('FR-11', 'Rejected row inspection', 'UC-08', 'Reject endpoints', 'TC-02'),
    ('FR-12', 'Executive dashboard', 'UC-01', 'Overview API and screen', 'TC-09'),
    ('FR-13', 'OLAP navigation', 'UC-02, UC-03', 'Cube query engine', 'TC-10'),
    ('FR-14', 'Student 360 view', 'UC-05, UC-06', 'Student endpoints and modal', 'TC-11'),
    ('FR-15', 'Read only SQL workbench', 'UC-10', 'SQL guard and executor', 'TC-12'),
    ('FR-16', 'Business question library', 'UC-11', 'Stored query catalogue', 'TC-13'),
    ('FR-17', 'Schema and lineage view', 'UC-12', 'Schema API', 'TC-14'),
    ('FR-18', 'Manual pipeline execution', 'UC-07', 'Run endpoints', 'TC-07'),
]

TESTS = [
    ('TC-01', 'Extract copies every source row into raw staging', 'Source counts equal staging counts per feed'),
    ('TC-02', 'Invalid rows are rejected with a reason', 'Rejected count greater than zero and every row carries a reason'),
    ('TC-03', 'Dimensions are idempotent', 'Second run creates no new dimension rows'),
    ('TC-04', 'SCD2 opens and closes versions', 'Changed student has one current row and no overlapping windows'),
    ('TC-05', 'Facts never duplicate', 'Fact count stable across two consecutive runs'),
    ('TC-06', 'Aggregates match their base facts', 'Aggregate totals equal fact totals per term and department'),
    ('TC-07', 'Pipeline is auditable', 'Run and step records exist with counts and durations'),
    ('TC-08', 'Quality suite is deterministic', 'Eleven rules execute and score equals passed over total'),
    ('TC-09', 'Overview renders', 'All KPI, chart and table sections present'),
    ('TC-10', 'Cube operations behave', 'Slice, dice, pivot and drill return consistent totals'),
    ('TC-11', 'Student 360 shows history', 'Versions, grades and attendance present for a historised student'),
    ('TC-12', 'SQL guard blocks mutation', 'DELETE, UPDATE, DROP and multi statement inputs rejected'),
    ('TC-13', 'Question library executes', 'All curated queries return rows without error'),
    ('TC-14', 'Schema view is complete', 'Every table and relationship is listed with rows and columns'),
]


def save(c, name, scale=2):
    c.save(os.path.join(OUT, f'{name}.svg'), os.path.join(OUT, f'{name}.png'), scale)


# ---------------------------------------------------------------- context diagram
def context():
    c = Canvas(1700, 1000)
    title_block(c, 'Context Diagram', 'System boundary, external entities and information flows')
    cx, cy, cw, ch = 520, 250, 660, 470
    c.rect(cx, cy, cw, ch, fill='#FFFFFF', stroke=BLUE, width=2.5, radius=16, dash='8,5')
    c.rect(cx, cy, cw, 52, fill=BLUE_BG, stroke='none', radius=16)
    c.text(cx + cw / 2, cy + 15, 'University Analytics Data Warehouse', 19, INK, True, 'middle')
    c.text(cx + cw / 2, cy + 78, 'A0 · Software System', 12, MUTED, False, 'middle')
    boxes = [
        ('P1  Source ingestion', '10 operational tables', cx + 26, cy + 105, 292, 84),
        ('P2  Staging and validation', 'raw and clean layers', cx + 342, cy + 105, 292, 84),
        ('P3  Dimensional load', 'SCD2 · surrogate keys', cx + 26, cy + 205, 292, 84),
        ('P4  Analytical services', '4 cubes · 21 measures', cx + 342, cy + 205, 292, 84),
        ('P5  Presentation layer', '8 screens · 23 endpoints', cx + 26, cy + 305, 608, 84),
    ]
    for label, sub, x, y, w, h in boxes:
        c.rect(x, y, w, h, fill=BLUE_BG, stroke=BLUE, width=1.4, radius=10)
        c.text(x + 16, y + 16, label, 14.5, INK, True)
        c.text(x + 16, y + 42, sub, 11.5, MUTED)

    left = [
        ('AC-09 Registration System', 'Enrollment records', 'FE-1', 150, 190),
        ('AC-10 Examination System', 'Grades and attempts', 'FE-2', 150, 330),
        ('AC-11 Attendance System', 'Session attendance', 'FE-3', 150, 470),
        ('AC-12 Graduation Registry', 'Graduation and GPA', 'FE-4', 150, 610),
    ]
    for label, sub, tag, x, y in left:
        c.rect(x, y, 300, 88, fill=SLATE_BG, stroke=MUTED, width=1.4, radius=10)
        size = 12.6
        while c.draw.textlength(label, font=font(size, True)) > 206 and size > 9:
            size -= 0.3
        c.text(x + 16, y + 20, label, size, INK, True)
        c.text(x + 16, y + 46, sub, 11.2, MUTED)
        c.chip(x + 226, y + 12, 62, 21, 'external', '#FFFFFF', MUTED, MUTED, 9.5)
        connector(c, x + 300, y + 44, cx - 2, y + 44, tag, MUTED, size=10.5, label_offset=(0, -16))

    right = [
        ('AC-01 Faculty Dean', 'Institutional KPIs', 'FE-5', 1300, 165),
        ('AC-02 Department Head', 'Course and cohort analysis', 'FE-6', 1300, 285),
        ('AC-03 Instructor', 'Course outcomes', 'FE-7', 1300, 405),
        ('AC-05 Academic Advisor', 'Student history', 'FE-8', 1300, 525),
        ('AC-06 QA Officer', 'Quality scorecard', 'FE-9', 1300, 645),
    ]
    for label, sub, tag, x, y in right:
        c.rect(x, y, 300, 88, fill=SLATE_BG, stroke=MUTED, width=1.4, radius=10)
        size = 12.6
        while c.draw.textlength(label, font=font(size, True)) > 206 and size > 9:
            size -= 0.3
        c.text(x + 16, y + 20, label, size, INK, True)
        c.text(x + 16, y + 46, sub, 11.2, MUTED)
        c.chip(x + 226, y + 12, 62, 21, 'actor', '#FFFFFF', MUTED, MUTED, 9.5)
        connector(c, cx + cw + 2, y + 44, x - 2, y + 44, tag, MUTED, size=10.5, label_offset=(0, -16))

    c.rect(200, 800, 1300, 118, fill='#FFFFFF', stroke=BORDER, width=1.3, radius=10)
    flows = [
        ('FE-1 / FE-5', 'batch enrollment and registration records in, KPI summaries out'),
        ('FE-2 / FE-6', 'exam results and attempts in, department and course comparisons out'),
        ('FE-3 / FE-7', 'session attendance records in, course outcome and engagement metrics out'),
        ('FE-4 / FE-9', 'graduation registry in, quality scorecard and lineage documentation out'),
    ]
    c.text(222, 812, 'External interface catalogue', 12.5, INK, True)
    x = 222
    for i, (tag, text) in enumerate(flows):
        col = i % 2
        row = i // 2
        c.text(x + col * 650, 840 + row * 32, tag, 11, BLUE, True)
        c.text(x + col * 650 + 118, 840 + row * 32, text, 10.8, MUTED)
    save(c, 'context-diagram')


# ---------------------------------------------------------------- use case diagram
def usecase():
    W, H = 1800, 1180
    c = Canvas(W, H)
    title_block(c, 'Use Case Diagram', 'Twelve actors, thirteen system use cases grouped by analytical concern')
    c.rect(430, 110, 940, 980, fill='#FBFCFE', stroke=BLUE, width=2, radius=14)
    c.rect(431, 111, 938, 46, fill=BLUE_BG, stroke=BLUE, width=2, radius=14)
    c.rect(431, 140, 938, 17, fill=BLUE_BG, stroke='none')
    c.text(900, 124, 'University Analytics Data Warehouse', 15.5, INK, True, 'middle')

    groups = {
        'Analytics': ('#E8F1FB', BLUE, ['UC-01 View executive overview', 'UC-02 Explore a cube', 'UC-03 Drill into a department',
                                        'UC-04 Review course health', 'UC-11 Answer a business question']),
        'Advising': ('#E6F4F1', TEAL, ['UC-05 Follow the advising queue', 'UC-06 Audit student history']),
        'Data operations': ('#FEF3E2', AMBER, ['UC-07 Run the pipeline', 'UC-08 Inspect rejected rows', 'UC-13 Monitor data feeds']),
        'Assurance': ('#F1EBFB', VIOLET, ['UC-09 Validate quality scorecard', 'UC-12 Review model documentation']),
        'Data access': ('#E8F5EC', GREEN, ['UC-10 Query the warehouse']),
    }
    positions = {}
    group_of = {}
    y_map = {'Analytics': 200, 'Advising': 500, 'Data operations': 645, 'Assurance': 843, 'Data access': 1012}
    for name, (bg, accent, items) in groups.items():
        y = y_map[name]
        c.rect(455, y - 40, 890, 62 + 46 * len(items), fill='#FFFFFF', stroke=accent, width=1.1, radius=8, dash='5,4')
        c.text(468, y - 32, name.upper(), 10.5, accent, True)
        for i, item in enumerate(items):
            cy = y + 16 + i * 46
            code, label = item.split(' ', 1)
            c.rect(660, cy - 16, 470, 32, fill=bg, stroke=accent, width=1.2, radius=16)
            c.text(672, cy - 11, code, 10.5, accent, True)
            c.text(742, cy - 11, label, 11.5, INK)
            positions[code] = (660, cy)
            group_of[code] = name

    actors_left = [('AC-01', 'Faculty Dean'), ('AC-02', 'Department Head'), ('AC-03', 'Instructor'),
                   ('AC-04', 'Teaching Assistant'), ('AC-05', 'Academic Advisor'), ('AC-06', 'QA Officer')]
    actors_right = [('AC-07', 'Data Engineer'), ('AC-08', 'Records Officer'), ('AC-09', 'Registration System'),
                    ('AC-10', 'Examination System'), ('AC-11', 'Attendance System'), ('AC-12', 'Graduation Registry')]
    links = {
        'AC-01': ['UC-01', 'UC-11'], 'AC-02': ['UC-01', 'UC-02', 'UC-03', 'UC-04', 'UC-10', 'UC-11'],
        'AC-03': ['UC-02', 'UC-04'], 'AC-04': ['UC-05'], 'AC-05': ['UC-05', 'UC-06'], 'AC-06': ['UC-09', 'UC-12'],
        'AC-07': ['UC-07', 'UC-08', 'UC-10', 'UC-12'], 'AC-08': ['UC-06', 'UC-13'],
        'AC-09': ['UC-13'], 'AC-10': ['UC-13'], 'AC-11': ['UC-13'], 'AC-12': ['UC-13'],
    }

    def draw_actor(ax, ay, code, label):
        c.circle(ax, ay, 15, fill='#FFFFFF', stroke=INK, width=1.6)
        c.line(ax, ay + 15, ax, ay + 48, stroke=INK, width=1.6)
        c.line(ax - 18, ay + 26, ax + 18, ay + 26, stroke=INK, width=1.6)
        c.line(ax, ay + 48, ax - 15, ay + 76, stroke=INK, width=1.6)
        c.line(ax, ay + 48, ax + 15, ay + 76, stroke=INK, width=1.6)
        c.text(ax, ay + 84, label, 11, INK, True, 'middle')
        c.text(ax, ay + 100, code, 9.5, LIGHT, False, 'middle')
        return (ax, ay + 20)

    left_pos = {}
    ly = 200
    for code, label in actors_left:
        left_pos[code] = draw_actor(215, ly, code, label)
        ly += 148
    right_pos = {}
    ry = 220
    for code, label in actors_right:
        right_pos[code] = draw_actor(1580, ry, code, label)
        ry += 148

    target_ys = {}
    for code in positions:
        target_ys.setdefault(group_of[code], []).append(positions[code][1])

    for code, targets in links.items():
        start = left_pos.get(code) or right_pos.get(code)
        for t in targets:
            tx, ty = positions[t]
            if code in left_pos:
                c.polyline([(start[0] + 12, start[1]), (300, start[1]), (300, ty), (tx - 4, ty)],
                           stroke='#B6C4D6', width=1.05)
            else:
                c.polyline([(start[0] - 12, start[1]), (1500, start[1]), (1500, ty), (tx + 474, ty)],
                           stroke='#B6C4D6', width=1.05)
    save(c, 'usecase-diagram', 1)


# ---------------------------------------------------------------- activity diagram
def activity():
    c = Canvas(1500, 1560)
    title_block(c, 'Activity Diagram', 'Pipeline execution: from operator trigger to a signed off warehouse')
    cx = 750
    top = 120

    def node(y, label, sub=None, h=62, w=380, fill=BLUE_BG, stroke=BLUE, dashed=False):
        c.rect(cx - w / 2, y, w, h, fill=fill, stroke=stroke, width=1.6, radius=12, dash='6,4' if dashed else None)
        c.text(cx, y + 12 if sub else y + h / 2 - 10, label, 13, INK, True, 'middle')
        if sub:
            c.text(cx, y + 34, sub, 10.8, MUTED, False, 'middle')
        return y + h

    def decision(y, label, h=84):
        w = 240
        c.polygon([(cx, y), (cx + w / 2, y + h / 2), (cx, y + h), (cx - w / 2, y + h / 2)], fill=AMBER_BG, stroke=AMBER, width=1.5)
        c.text(cx, y + h / 2 - 16, label[0], 11.5, INK, True, 'middle')
        c.text(cx, y + h / 2 + 2, label[1], 11.5, INK, True, 'middle')
        return y + h

    c.circle(cx, top - 22, 14, fill=INK, stroke=INK)
    c.line(cx, top - 8, cx, top, stroke=INK, width=1.6)

    y = node(top, 'Trigger execution', 'operator action or scheduled command')
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    y = node(y + 26, 'Create run record', 'status Running, trigger source captured', 62, 380, VIOLET_BG, VIOLET)
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    y = node(y + 26, 'Truncate staging tables', 'isolate the new batch', 62, 380, AMBER_BG, AMBER)
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    y = node(y + 26, 'Extract every source feed', 'raw staging stamped with batch id', 62, 400, TEAL_BG, TEAL)
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    y = node(y + 26, 'Transform and validate', 'cast, check references, check ranges', 62, 410, TEAL_BG, TEAL)
    c.line(cx, y, cx, y + 24, stroke=MUTED, width=1.6)
    y = decision(y + 24, ('Row valid?', 'per staged row'))
    c.line(cx + 120, y - 42, cx + 300, y - 42, stroke=ROSE, width=1.6)
    c.text(cx + 150, y - 58, 'reject', 11, ROSE, True)
    c.rect(cx + 300, y - 72, 340, 62, fill=ROSE_BG, stroke=ROSE, width=1.5, radius=12)
    c.text(cx + 470, y - 56, 'Store row with reason', 12.5, INK, True, 'middle')
    c.text(cx + 470, y - 36, 'quarantine, never drop', 10.5, MUTED, False, 'middle')
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    c.text(cx + 12, y + 4, 'valid', 11, GREEN, True)
    y = node(y + 26, 'Load conformed dimensions', 'idempotent inserts, department, term, course, faculty', 62, 440, BLUE_BG, BLUE)
    c.line(cx, y, cx, y + 24, stroke=MUTED, width=1.6)
    y = decision(y + 24, ('Attributes', 'changed?'), h=96)
    c.line(cx + 120, y - 42, cx + 300, y - 42, stroke=VIOLET, width=1.6)
    c.text(cx + 150, y - 58, 'yes', 11, VIOLET, True)
    c.rect(cx + 300, y - 72, 340, 62, fill=VIOLET_BG, stroke=VIOLET, width=1.5, radius=12)
    c.text(cx + 470, y - 56, 'Close version, open new one', 12.5, INK, True, 'middle')
    c.text(cx + 470, y - 36, 'valid_to, is_current, version_no', 10.5, MUTED, False, 'middle')
    c.polyline([(cx + 300, y - 41), (cx + 62, y - 41), (cx + 62, y)], stroke=VIOLET, width=1.5, dash='5,4')
    arrow_head(c, cx + 62, y - 30, cx + 62, y, VIOLET)
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    c.text(cx + 12, y + 4, 'no change', 11, GREEN, True)
    y = node(y + 26, 'Load fact tables', 'resolve key valid on event date, skip duplicates', 62, 440, GREEN_BG, GREEN)
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    y = node(y + 26, 'Rebuild aggregate tables', 'term by department, course by level, graduation by year', 62, 460, GREEN_BG, GREEN)
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    y = node(y + 26, 'Execute quality suite', 'eleven rules, compute quality score', 62, 400, AMBER_BG, AMBER)
    c.line(cx, y, cx, y + 24, stroke=MUTED, width=1.6)
    y = decision(y + 24, ('Blocking', 'failure?'))
    c.line(cx + 120, y - 42, cx + 300, y - 42, stroke=ROSE, width=1.6)
    c.text(cx + 150, y - 58, 'yes', 11, ROSE, True)
    c.rect(cx + 300, y - 72, 340, 62, fill=ROSE_BG, stroke=ROSE, width=1.5, radius=12)
    c.text(cx + 470, y - 56, 'Mark run failed', 12.5, INK, True, 'middle')
    c.text(cx + 470, y - 36, 'keep audit trail, alert operator', 10.5, MUTED, False, 'middle')
    c.line(cx, y, cx, y + 26, stroke=MUTED, width=1.6)
    c.text(cx + 12, y + 4, 'no', 11, GREEN, True)
    y = node(y + 26, 'Persist warehouse and log', 'run succeeded, steps, checks, score', 62, 420, BLUE_BG, BLUE)
    c.line(cx, y, cx, y + 30, stroke=INK, width=1.8)
    c.circle(cx, y + 44, 15, fill='#FFFFFF', stroke=INK, width=1.8)
    c.circle(cx, y + 44, 9, fill=INK, stroke=INK)
    c.rect(40, 1646, 620, 52, fill=SLATE_BG, stroke=BORDER, width=1, radius=8)
    legend(c, 60, 1656, [('process', BLUE_BG, 'box'), ('decision', AMBER_BG, 'box'), ('exception path', ROSE_BG, 'box')])
    save(c, 'activity-diagram', 1)


# ---------------------------------------------------------------- class diagram
def classdiagram():
    c = Canvas(1840, 1330)
    title_block(c, 'Class Diagram', 'Domain model of the warehouse: entities, services and their relationships')

    def cls(x, y, name, stereotype, fields, methods, w=310, accent=BLUE, bg=BLUE_BG):
        header_h = 46
        line_h = 19
        h = header_h + 8 + line_h * (len(fields) + len(methods)) + 22
        c.rect(x, y, w, h, fill='#FFFFFF', stroke=accent, width=1.6, radius=8)
        c.rect(x, y, w, header_h, fill=bg, stroke=accent, width=1.6, radius=8)
        c.rect(x, y + header_h - 10, w, 10, fill=bg, stroke='none')
        c.text(x + 12, y + 8, stereotype, 9, accent, True)
        c.text(x + 12, y + 22, name, 14, INK, True)
        cy = y + header_h + 8
        for f in fields:
            c.text(x + 12, cy, f, 10.4, MUTED, mono=True)
            cy += line_h
        c.line(x + 8, cy + 4, x + w - 8, cy + 4, stroke=BORDER, width=1)
        cy += 12
        for m in methods:
            c.text(x + 12, cy, m, 10.4, '#334155', mono=True)
            cy += line_h
        return (x, y, w, h)

    c1 = cls(60, 118, 'Student', 'entity · dim_student',
             ['student_key : int', 'student_code : string', 'level : int', 'city : string',
              'status : string', 'department_key : int', 'version_no : int',
              'valid_from : date', 'valid_to : date', 'is_current : bool'],
             ['currentVersion() : Student', 'versionAt(date) : Student'])
    c2 = cls(60, 600, 'Course', 'entity · dim_course',
             ['course_key : int', 'course_code : string', 'course_name : string',
              'credit_hours : int', 'course_level : int', 'department_key : int'],
             ['health() : CourseHealth'])
    c3 = cls(60, 890, 'Department', 'entity · dim_department',
             ['department_key : int', 'department_code : string',
              'department_name : string', 'faculty : string'],
             ['busRow() : BusMatrixRow'])
    c4 = cls(470, 118, 'Term', 'entity · dim_term',
             ['term_key : int', 'term_code : string', 'semester : string',
              'academic_year : string', 'start_date : date', 'end_date : date'],
             ['order() : int'])
    c5 = cls(470, 400, 'CalendarDate', 'entity · dim_date',
             ['date_key : int', 'full_date : date', 'year : int', 'quarter : int',
              'month_name : string', 'semester : string', 'is_weekend : bool'],
             ['academicYear() : string'])
    c6 = cls(470, 690, 'Instructor', 'entity · dim_instructor',
             ['instructor_key : int', 'instructor_code : string', 'full_name : string',
              'title : string', 'department_key : int'],
             ['performance() : InstructorMetric'])
    c7 = cls(470, 950, 'GradeScale', 'entity · dim_grade_scale',
             ['grade_key : int', 'letter : string', 'min_score : float',
              'max_score : float', 'points : float', 'classification : string'],
             ['resolve(score) : string'])
    c8 = cls(920, 118, 'FactTable', 'abstract',
             ['name : string', 'grain : string', 'measures : list', 'keys : list'],
             ['aggregate(axis, slice) : ResultSet', 'validate() : CheckResult'])
    c9 = cls(920, 330, 'EnrollmentFact', 'entity · fact_enrollment',
             ['credit_hours : int', 'sessions_total : int',
              'sessions_attended : int', 'attendance_rate : float'],
             ['attendanceBand() : string'])
    c10 = cls(920, 520, 'GradeFact', 'entity · fact_grade',
             ['score : float', 'attempt_no : int', 'passed : bool',
              'on_time : bool', 'grade_letter_key : int'],
             ['isPass() : bool'])
    c11 = cls(920, 700, 'AttendanceFact', 'entity · fact_attendance',
             ['session_no : int', 'attended : bool'],
             ['binarise() : bool'])
    c12 = cls(920, 850, 'GraduationFact', 'entity · fact_graduation',
             ['years_to_graduate : float', 'final_gpa : float', 'honor_flag : bool'],
             ['isHonors() : bool'])
    c13 = cls(920, 1000, 'AggregateTable', 'entity · agg_*',
             ['term_key : int', 'department_key : int', 'students : int',
              'exams : int', 'avg_score : float', 'pass_rate : float'],
             ['refresh() : void'])
    c14 = cls(1370, 118, 'EtlPipeline', 'service · etl',
             ['runId : int', 'batchId : string', 'status : RunStatus', 'steps : list'],
             ['run(trigger) : RunResult', 'extract() : Batch', 'transform() : CleanBatch',
              'loadDimensions() : int', 'loadFacts() : int', 'refreshAggregates() : int'])
    c15 = cls(1370, 430, 'QualityGate', 'service · dq_check',
             ['rules : list', 'score : float', 'criticalFailures : int'],
             ['evaluate(runId) : QualityReport', 'record(check) : void'])
    c16 = cls(1370, 630, 'CubeEngine', 'service · olap',
             ['cubes : map', 'measure : Measure', 'axes : list', 'slices : list'],
             ['query(cubeKey, axes, slice) : ResultSet', 'drill(level) : ResultSet',
              'members(dim) : list'])
    c17 = cls(1370, 880, 'AnalyticsService', 'service · analytics',
             ['kpis : KpiSet', 'trend : list', 'findings : list'],
             ['overview() : Payload', 'students(filter) : Page', 'insights() : Finding[]',
              'readOnlyQuery(sql) : ResultSet'])
    c18 = cls(1370, 1130, 'RunAudit', 'entity · etl_run',
             ['run_id : int', 'started_at : datetime', 'duration_ms : int',
              'rows_in : int', 'rows_loaded : int', 'rows_rejected : int', 'quality_score : float'],
             ['succeeded() : bool'])

    def edge(a, b, label, kind='assoc', route='mid'):
        ax, ay, aw, ah = a
        bx, by, bw, bh = b
        if ax + aw <= bx:
            x1, y1 = ax + aw, ay + ah / 2
            x2, y2 = bx, by + bh / 2
        elif bx + bw <= ax:
            x1, y1 = ax, ay + ah / 2
            x2, y2 = bx + bw, by + bh / 2
        else:
            x1, y1 = ax + aw / 2, ay + ah
            x2, y2 = bx + bw / 2, by
        if kind == 'inherit':
            c.line(x1, y1, x2, y2, stroke='#64748B', width=1.4)
            c.polygon([(x2, y2), (x2 - 10, y2 - 6), (x2 + 10, y2 - 6)], fill='#FFFFFF', stroke='#64748B', width=1.3)
        else:
            c.line(x1, y1, x2, y2, stroke='#A9B8CB', width=1.2)
        if label:
            fnt = font(10)
            tw = c.draw.textlength(label, font=fnt)
            mx, my = (x1 + x2) / 2, (y1 + y2) / 2
            c.rect(mx - tw / 2 - 4, my - 9, tw + 8, 17, fill='#FFFFFF', stroke='none')
            c.text(mx, my - 6, label, 10, MUTED, False, 'middle')

    edge(c1, c9, '1 : *')
    edge(c2, c9, '1 : *')
    edge(c5, c9, '1 : *')
    edge(c4, c9, '1 : *')
    edge(c1, c10, '1 : *')
    edge(c2, c10, '1 : *')
    edge(c7, c10, '1 : *')
    edge(c1, c11, '1 : *')
    edge(c1, c12, '1 : *')
    edge(c2, c4, 'catalogue')
    edge(c3, c2, '1 : *')
    edge(c3, c6, '1 : *')
    edge(c6, c10, '1 : *')
    edge(c14, c9, 'loads')
    edge(c14, c15, 'invokes')
    edge(c15, c18, 'updates')
    edge(c16, c8, 'queries')
    edge(c17, c16, 'delegates')
    edge(c17, c18, 'reports')
    edge(c13, c8, 'accelerates')
    c.rect(40, 1250, 700, 54, fill=SLATE_BG, stroke=BORDER, width=1, radius=8)
    legend(c, 60, 1268, [('entity', BLUE_BG, 'box'), ('service', VIOLET_BG, 'box'), ('association', '#A9B8CB', 'line')])
    save(c, 'class-diagram', 1)


# ---------------------------------------------------------------- sequence diagram
def sequence():
    c = Canvas(1780, 1560)
    title_block(c, 'Sequence Diagram', 'Triggering a pipeline run from the interface and reading the fresh analytics payload')
    lanes = [
        ('Operator', 'AC-07', 120),
        ('Dashboard UI', 'Presentation', 350),
        ('REST API', 'Express', 620),
        ('ETL Pipeline', 'Domain', 910),
        ('Warehouse', 'sql.js', 1190),
        ('Quality Gate', 'Rules', 1450),
        ('Audit Log', 'Control', 1670),
    ]
    c.rect(40, 96, 1700, 40, fill=SLATE_BG, stroke=BORDER, width=1.2, radius=8)
    for name, sub, x in lanes:
        c.rect(x - 80, 98, 160, 40, fill='#FFFFFF', stroke=BLUE, width=1.2, radius=8)
        c.text(x, 105, name, 11.5, INK, True, 'middle')
        c.text(x, 121, sub, 9, LIGHT, False, 'middle')
        c.line(x, 146, x, 1500, stroke='#CBD5E1', width=1.1, dash='5,5')

    def msg(y, x1, x2, label, dashed=False, color='#334155'):
        c.line(x1, y, x2, y, stroke=color, width=1.5, dash='6,4' if dashed else None)
        arrow_head(c, x1, y, x2, y, color)
        fnt = font(10.5)
        tw = c.draw.textlength(label, font=fnt)
        mx = (x1 + x2) / 2 - tw / 2
        c.rect(mx - 5, y - 18, tw + 10, 16, fill='#FFFFFF', stroke='none')
        c.text(mx, y - 15, label, 10.5, '#1E293B')

    def bar(x, y1, y2):
        c.rect(x - 9, y1, 18, y2 - y1, fill='#E8F1FB', stroke='#93C5FD', width=1.1, radius=3)

    y = 190
    bar(120, y - 8, 1400)
    msg(y, 120, 350, 'click Run ETL Now')
    y += 58
    bar(350, y - 8, y + 30)
    msg(y, 350, 620, 'POST /api/etl/run')
    y += 58
    bar(620, y - 8, 700)
    msg(y, 620, 910, 'run(trigger)')
    y += 58
    msg(y, 910, 1670, 'insert run record · status Running', dashed=True)
    y += 50
    bar(910, y - 8, 1010)
    msg(y, 910, 1190, 'truncate staging tables')
    y += 48
    msg(y, 910, 1190, 'extract sources into raw staging · 115113 rows')
    y += 48
    msg(y, 910, 1190, 'transform and validate staged rows')
    y += 50
    c.rect(1000, y - 10, 320, 32, fill='#FCE8ED', stroke='#BE123C', width=1.2, radius=8)
    c.text(1160, y - 4, '645 rows quarantined with reason', 10.4, '#BE123C', True, 'middle')
    y += 54
    msg(y, 910, 1190, 'load conformed dimensions and SCD2 versions')
    y += 48
    msg(y, 910, 1190, 'load facts with point in time key resolution')
    y += 48
    msg(y, 910, 1190, 'rebuild aggregate tables')
    y += 54
    msg(y, 910, 1450, 'evaluate(runId)')
    y += 52
    bar(1450, y - 8, y + 200)
    msg(y, 1450, 1190, 'run 11 validation rules')
    y += 48
    msg(y, 1450, 1190, 'count passed and failed rows per rule')
    y += 50
    c.rect(1250, y - 12, 340, 34, fill='#E8F5EC', stroke='#15803D', width=1.2, radius=8)
    c.text(1420, y - 5, 'all rules passed · score 100%', 10.4, '#15803D', True, 'middle')
    y += 58
    msg(y, 1450, 1670, 'insert dq_check rows', dashed=True)
    y += 48
    msg(y, 1450, 910, 'QualityReport', dashed=True, color='#1F6FEB')
    y += 58
    msg(y, 910, 1190, 'COMMIT · persist warehouse.sqlite')
    y += 50
    msg(y, 910, 1670, 'log steps, row counts and duration')
    y += 56
    msg(y, 910, 620, 'RunResult', dashed=True, color='#1F6FEB')
    y += 58
    msg(y, 620, 350, '200 OK · runId, rowsLoaded, score', dashed=True, color='#1F6FEB')
    y += 58
    bar(350, y - 8, y + 120)
    msg(y, 350, 620, 'GET /api/overview')
    y += 52
    msg(y, 620, 1190, 'aggregate KPIs, trend, findings')
    y += 48
    msg(y, 620, 350, 'payload', dashed=True, color='#1F6FEB')
    y += 52
    msg(y, 350, 120, 'render refreshed dashboard', dashed=True, color='#1F6FEB')
    save(c, 'sequence-diagram', 1)


# ---------------------------------------------------------------- state diagram
def state():
    c = Canvas(1720, 1120)
    title_block(c, 'State Machine Diagram', 'Lifecycle of a pipeline run and of an SCD type 2 student version')
    c.text(880, 100, 'Pipeline run lifecycle', 13, INK, True, 'middle')

    def box(x, y, w, h, label, sub, fill, stroke):
        c.rect(x, y, w, h, fill=fill, stroke=stroke, width=1.6, radius=12)
        c.text(x + w / 2, y + 13, label, 12.5, INK, True, 'middle')
        c.text(x + w / 2, y + 34, sub, 9.6, MUTED, False, 'middle')

    def arr(x1, y1, x2, y2, color='#334155', label=None, lx=None, ly=None):
        c.line(x1, y1, x2, y2, stroke=color, width=1.6)
        arrow_head(c, x1, y1, x2, y2, color)
        if label:
            c.text(lx if lx is not None else (x1 + x2) / 2, ly if ly is not None else y1 - 20,
                   label, 10.5, color, True, 'middle')

    def path(points, color, dash=None, label=None, lx=None, ly=None):
        c.polyline(points, stroke=color, width=1.6, dash=dash)
        arrow_head(c, points[-2][0], points[-2][1], points[-1][0], points[-1][1], color)
        if label:
            c.text(lx, ly, label, 10.5, color, True, 'middle')

    c.circle(95, 232, 12, fill=INK, stroke=INK)
    box(180, 205, 200, 58, 'Idle', 'no active run', SLATE_BG, MUTED)
    box(470, 205, 200, 58, 'Extracting', 'staging truncated', BLUE_BG, BLUE)
    box(760, 205, 200, 58, 'Transforming', 'validate and reject', TEAL_BG, TEAL)
    box(1050, 205, 200, 58, 'Loading', 'dimensions then facts', VIOLET_BG, VIOLET)
    box(1340, 205, 220, 58, 'Checking', 'quality suite running', AMBER_BG, AMBER)
    box(1050, 400, 200, 58, 'Succeeded', 'committed and audited', GREEN_BG, GREEN)
    box(760, 400, 200, 58, 'Failed', 'run marked failed', ROSE_BG, ROSE)
    box(470, 400, 200, 58, 'Quarantined', 'rows held in staging', AMBER_BG, AMBER)

    arr(107, 232, 180, 232, MUTED)
    arr(380, 234, 470, 234, '#334155', 'trigger', ly=214)
    arr(670, 234, 760, 234, '#334155', 'rows cast', ly=214)
    arr(960, 234, 1050, 234, '#334155', 'keys resolved', ly=214)
    arr(1250, 234, 1340, 234, '#334155', 'facts loaded', ly=214)

    path([(1450, 263), (1450, 452), (1252, 452)], GREEN, label='no blocking failure', lx=1450, ly=372)
    path([(1390, 263), (1390, 380), (942, 380), (942, 400)], ROSE, dash='7,5',
         label='blocking check', lx=1390, ly=322)
    arr(1150, 263, 1150, 400, ROSE, 'rule failure', lx=1150, ly=340)
    path([(800, 263), (800, 376), (570, 376), (570, 400)], AMBER,
         label='rejected rows', lx=690, ly=358)

    path([(860, 458), (860, 522), (300, 522), (300, 263)], MUTED, dash='7,5',
         label='operator retry', lx=580, ly=542)

    c.line(1150, 458, 1150, 500, stroke=INK, width=1.6)
    c.circle(1150, 516, 15, fill='#FFFFFF', stroke=INK, width=1.8)
    c.circle(1150, 516, 9, fill=INK, stroke=INK)

    c.line(60, 590, 1660, 590, stroke=BORDER, width=1.2, dash='6,5')
    c.text(860, 606, 'Student version lifecycle (dim_student, SCD type 2)', 13, INK, True, 'middle')

    c.circle(95, 740, 12, fill=INK, stroke=INK)
    box(180, 713, 240, 58, 'Initial version', 'valid_from = first snapshot', BLUE_BG, BLUE)
    box(560, 713, 250, 58, 'Current version', 'is_current = 1, valid_to open', GREEN_BG, GREEN)
    box(980, 713, 250, 58, 'Closed version', 'is_current = 0, valid_to set', SLATE_BG, MUTED)
    box(560, 870, 250, 58, 'Archived student', 'status Graduated', VIOLET_BG, VIOLET)

    arr(107, 740, 180, 740, MUTED)
    arr(420, 742, 560, 742, '#334155', 'enrol and snapshot', ly=722)
    path([(930, 713), (930, 684), (1080, 684), (1080, 713)], MUTED, label='superseded', lx=1005, ly=668)

    path([(685, 771), (685, 870)], VIOLET, label='graduates', lx=685, ly=830)

    path([(810, 771), (810, 960), (1210, 960), (1210, 771)], ROSE, dash='7,5',
         label='attribute change opens a new current version', lx=1010, ly=826)

    c.line(1105, 771, 1105, 1010, stroke=INK, width=1.5)
    c.circle(1105, 1026, 15, fill='#FFFFFF', stroke=INK, width=1.8)
    c.circle(1105, 1026, 9, fill=INK, stroke=INK)

    c.rect(40, 1046, 1240, 54, fill=SLATE_BG, stroke=BORDER, width=1, radius=8)
    c.text(62, 1058, 'Transition notes', 11, INK, True)
    c.text(62, 1076, 'Retry and rerun restart Extracting after staging is truncated.   SCD2 windows are half open so every fact date maps to exactly one version.', 9.8, MUTED)
    save(c, 'state-diagram', 1)


# ---------------------------------------------------------------- deployment diagram
def deployment():
    c = Canvas(1780, 1120)
    title_block(c, 'Deployment Diagram', 'Single host Node runtime: browser client, Express API and embedded SQLite warehouse')
    c.rect(40, 100, 1700, 700, fill='#FBFCFE', stroke=MUTED, width=1.6, radius=14, dash='7,5')
    c.text(62, 114, '«device» Operator workstation', 12, INK, True)
    c.rect(90, 160, 520, 420, fill='#FFFFFF', stroke=MUTED, width=1.5, radius=12)
    c.text(112, 174, '«execution environment» Web browser', 11.5, MUTED, True)
    c.rect(120, 210, 460, 330, fill=BLUE_BG, stroke=BLUE, width=1.5, radius=10)
    c.text(142, 224, '«component» Presentation bundle', 11.5, INK, True)
    art = ['index.html · shell and navigation', 'charts.js · SVG chart renderer', 'api.js · fetch wrapper',
           'app.js · router, layout, toast, modal', 'pages/*.js · eight screen modules', 'styles.css · design system']
    y = 258
    for a in art:
        c.rect(142, y, 416, 30, fill='#FFFFFF', stroke='#93C5FD', width=1, radius=6)
        c.text(154, y + 8, a, 10.4, '#334155', mono=True)
        y += 38
    c.text(120, 556, 'Served as static assets, no build step', 10.4, MUTED, False, 'start')

    connector(c, 610, 370, 760, 370, 'HTTPS / JSON', BLUE, size=11, label_offset=(0, -16))
    c.text(612, 386, 'localhost:4321', 10, LIGHT)

    c.rect(760, 130, 940, 640, fill='#FFFFFF', stroke=INK, width=1.8, radius=12)
    c.text(782, 144, '«device» Application server · Node.js 18 or newer', 12, INK, True)
    c.rect(790, 185, 880, 250, fill=VIOLET_BG, stroke=VIOLET, width=1.5, radius=10)
    c.text(812, 199, '«component» Express REST API', 11.8, INK, True)
    routes = ['GET  /api/health · /api/overview · /api/insights', 'GET  /api/schema · /api/lineage · /api/quality',
              'POST /api/etl/run · /api/warehouse/rebuild', 'POST /api/cubes/query · GET /api/cubes/:key/drill',
              'GET  /api/students · /api/students/:code', 'POST /api/sql · GET /api/sample-queries']
    y = 230
    for r in routes:
        c.rect(812, y, 836, 28, fill='#FFFFFF', stroke='#C4B5FD', width=1, radius=6)
        c.text(824, y + 7, r, 10.3, '#334155', mono=True)
        y += 34

    c.rect(790, 455, 430, 290, fill=TEAL_BG, stroke=TEAL, width=1.5, radius=10)
    c.text(812, 469, '«component» Domain services', 11.8, INK, True)
    for i, s in enumerate(['analytics.js · KPI and findings', 'olap.js · cubes, measures, axes',
                           'etl.js · 6 stage pipeline', 'seed.js · source layer generator',
                           'util.js · casting and rounding']):
        c.rect(812, 500 + i * 46, 386, 34, fill='#FFFFFF', stroke='#5EEAD4', width=1, radius=6)
        c.text(824, 509 + i * 46, s, 10.3, '#334155', mono=True)

    c.rect(1240, 455, 430, 290, fill=AMBER_BG, stroke=AMBER, width=1.5, radius=10)
    c.text(1262, 469, '«component» Warehouse storage', 11.8, INK, True)
    for i, s in enumerate(['schema.sql · 33 tables', 'warehouse.sqlite · persisted file',
                           'source layer · 10 tables', 'staging layer · 10 tables',
                           'dimensions 7 · facts 4 · aggs 3']):
        c.rect(1262, 500 + i * 46, 386, 34, fill='#FFFFFF', stroke='#FCD34D', width=1, radius=6)
        c.text(1274, 509 + i * 46, s, 10.3, '#334155', mono=True)

    connector(c, 1222, 600, 1240, 600, '', AMBER, size=10, label_bg=None)
    connector(c, 785, 560, 790, 500, '', AMBER, size=10, label_bg=None)

    c.rect(90, 850, 1610, 130, fill='#FFFFFF', stroke=BORDER, width=1.3, radius=10)
    c.text(112, 864, '«artifacts» Runtime contracts', 12, INK, True)
    items = [
        ('Port 4321 bound to 0.0.0.0', 'reachable from the workstation and preview proxies'),
        ('No external database', 'sql.js compiles SQLite to WebAssembly inside the Node process'),
        ('State persisted to disk', 'warehouse.sqlite written after every successful run'),
        ('Deterministic bootstrap', 'first start seeds sources, runs the pipeline and signs off quality'),
    ]
    for i, (t, s) in enumerate(items):
        col = i % 2
        row = i // 2
        c.text(132 + col * 800, 896 + row * 40, '•  ' + t, 11, INK, True)
        c.text(152 + col * 800, 914 + row * 40, s, 10, MUTED)
    save(c, 'deployment-diagram', 1)


def all_diagrams():
    context()
    usecase()
    activity()
    classdiagram()
    sequence()
    state()
    deployment()
    print('diagrams written to', OUT)


if __name__ == '__main__':
    all_diagrams()
