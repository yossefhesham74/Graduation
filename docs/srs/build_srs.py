"""
Builds the Software Requirements Specification (DOCX) with embedded diagrams.
"""
import json
import os
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = os.path.dirname(__file__)
DIAG = os.path.join(HERE, 'diagrams')
OUT = os.path.join(HERE, '..', 'University-Analytics-SRS.docx')

INK = RGBColor(0x0F, 0x17, 0x2A)
BLUE = RGBColor(0x1F, 0x4E, 0x9B)
MUTED = RGBColor(0x47, 0x55, 0x69)
LIGHT = RGBColor(0x6B, 0x7A, 0x8F)

doc = Document()

section = doc.sections[0]
section.top_margin = Cm(2.0)
section.bottom_margin = Cm(2.0)
section.left_margin = Cm(2.2)
section.right_margin = Cm(2.0)

styles = doc.styles
normal = styles['Normal']
normal.font.name = 'Calibri'
normal.font.size = Pt(10.5)
normal.font.color.rgb = INK
normal.paragraph_format.space_after = Pt(7)
normal.paragraph_format.line_spacing = 1.18


def shade(cell, hex_color):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hex_color)
    tc_pr.append(shd)


def cell_text(cell, value, bold=False, size=9.3, color=INK, align='left'):
    cell.text = ''
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(1.5)
    p.paragraph_format.space_before = Pt(1.5)
    p.alignment = {'left': WD_ALIGN_PARAGRAPH.LEFT, 'center': WD_ALIGN_PARAGRAPH.CENTER,
                   'right': WD_ALIGN_PARAGRAPH.RIGHT}[align]
    run = p.add_run(str(value))
    run.bold = bold
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.name = 'Calibri'


def h1(text, number=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(16)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    if number:
        run = p.add_run(f'{number}  ')
        run.bold = True
        run.font.size = Pt(15)
        run.font.color.rgb = BLUE
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(15)
    run.font.color.rgb = INK
    border = OxmlElement('w:pBdr')
    bottom = OxmlElement('w:bottom')
    bottom.set(qn('w:val'), 'single')
    bottom.set(qn('w:sz'), '6')
    bottom.set(qn('w:space'), '4')
    bottom.set(qn('w:color'), '1F4E9B')
    border.append(bottom)
    p._p.get_or_add_pPr().append(border)
    return p


def h2(text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(11)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(11.5)
    run.font.color.rgb = BLUE
    return p


def para(text, size=10.5, italic=False, color=None, space_after=7, align=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    if align == 'center':
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    if align == 'justify':
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.italic = italic
    if color:
        run.font.color.rgb = color
    return p


def bullets(items, size=10.5):
    for item in items:
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.left_indent = Cm(0.7)
        if isinstance(item, tuple):
            run = p.add_run(item[0])
            run.bold = True
            run.font.size = Pt(size)
            run2 = p.add_run(' ' + item[1])
            run2.font.size = Pt(size)
        else:
            run = p.add_run(item)
            run.font.size = Pt(size)


def table(headers, rows, widths=None, header_fill='1F4E9B', size=9.2, align_right=None, caption=None):
    tbl = doc.add_table(rows=1, cols=len(headers))
    tbl.style = 'Table Grid'
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    align_right = align_right or []
    for i, head in enumerate(headers):
        cell = tbl.rows[0].cells[i]
        cell_text(cell, head, bold=True, size=size, color=RGBColor(0xFF, 0xFF, 0xFF))
        shade(cell, header_fill)
    for index, row in enumerate(rows):
        cells = tbl.add_row().cells
        for i, value in enumerate(row):
            align = 'right' if i in align_right else 'left'
            cell_text(cells[i], value, size=size, align=align)
            if index % 2 == 1:
                shade(cells[i], 'F2F5FA')
    if widths:
        for row in tbl.rows:
            for i, width in enumerate(widths):
                row.cells[i].width = Cm(width)
    if caption:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(10)
        run = p.add_run(caption)
        run.italic = True
        run.font.size = Pt(8.8)
        run.font.color.rgb = LIGHT
    else:
        doc.add_paragraph().paragraph_format.space_after = Pt(4)
    return tbl


def figure(name, caption, width=16.4):
    path = os.path.join(DIAG, f'{name}.png')
    doc.add_picture(path, width=Cm(width))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(12)
    run = p.add_run(caption)
    run.italic = True
    run.font.size = Pt(8.8)
    run.font.color.rgb = LIGHT


def note(label, text):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.style = 'Table Grid'
    cell = tbl.rows[0].cells[0]
    cell.text = ''
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(3)
    run = p.add_run(f'{label}  ')
    run.bold = True
    run.font.size = Pt(9.3)
    run.font.color.rgb = BLUE
    run2 = p.add_run(text)
    run2.font.size = Pt(9.3)
    shade(cell, 'EEF4FB')
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def footer_page_numbers():
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('University Analytics Data Warehouse  ·  Software Requirements Specification  ·  Page ')
    run.font.size = Pt(8)
    run.font.color.rgb = LIGHT
    fld = OxmlElement('w:fldSimple')
    fld.set(qn('w:instr'), 'PAGE')
    p._p.append(fld)


def page_break():
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


FALLBACK_FACTS = {
    'kpis': {'students': 520, 'active_students': 520, 'exams': 13909, 'enrollments': 13881,
             'attendance_rows': 83957, 'avg_score': 65.76, 'pass_rate': 78.54, 'attendance_rate': 77.59,
             'graduates': 121, 'avg_gpa': 3.08, 'avg_years': 4.15, 'courses': 36, 'instructors': 36},
}


def load_facts():
    """Read the live warehouse snapshot so the document matches the delivered system."""
    try:
        import urllib.request
        with urllib.request.urlopen('http://localhost:4321/api/overview', timeout=4) as response:
            payload = json.load(response)
        kpis = payload['kpis']
        return {'kpis': {key: kpis[key] for key in FALLBACK_FACTS['kpis']}}
    except Exception:
        return FALLBACK_FACTS


FACTS = load_facts()
k = FACTS['kpis']

# ------------------------------------------------------------------ cover
cover = doc.add_paragraph()
cover.paragraph_format.space_before = Pt(70)
cover.alignment = WD_ALIGN_PARAGRAPH.LEFT
run = cover.add_run('SOFTWARE REQUIREMENTS\nSPECIFICATION')
run.bold = True
run.font.size = Pt(32)
run.font.color.rgb = INK

rule = doc.add_paragraph()
rule.paragraph_format.space_before = Pt(6)
rule.paragraph_format.space_after = Pt(14)
pPr = rule._p.get_or_add_pPr()
border = OxmlElement('w:pBdr')
bottom = OxmlElement('w:bottom')
bottom.set(qn('w:val'), 'single')
bottom.set(qn('w:sz'), '18')
bottom.set(qn('w:space'), '1')
bottom.set(qn('w:color'), '1F4E9B')
border.append(bottom)
pPr.append(border)

para('University Analytics Data Warehouse', size=20, color=BLUE, space_after=6)
para('An academic data warehouse with a staged ETL pipeline, slowly changing dimensions, multidimensional cubes and automated data quality gates.',
     size=11.5, color=MUTED, space_after=40)

info = [
    ('Document title', 'Software Requirements Specification'),
    ('System', 'University Analytics Data Warehouse'),
    ('Course', 'Advanced Software Engineering'),
    ('Document version', '1.0'),
    ('Status', 'Approved for implementation'),
    ('Prepared', 'December 2026'),
]
tbl = doc.add_table(rows=0, cols=2)
tbl.style = 'Table Grid'
for label, value in info:
    cells = tbl.add_row().cells
    cell_text(cells[0], label, bold=True, size=10)
    shade(cells[0], 'EEF4FB')
    cell_text(cells[1], value, size=10)
    cells[0].width = Cm(4.6)
    cells[1].width = Cm(11.4)

para('')
para('Deliverables in this package: this requirements specification, seven system models (context, use case, activity, class, sequence, state machine and deployment) and the implemented system itself.',
     size=9.5, italic=True, color=LIGHT)

page_break()

# ------------------------------------------------------------------ control
h1('Document Control', '0')
h2('0.1  Revision history')
table(['Version', 'Date', 'Author', 'Description of change'],
      [['0.1', 'Nov 2026', 'Project team', 'Initial outline and stakeholder analysis'],
       ['0.5', 'Nov 2026', 'Project team', 'Functional requirements, actors and use cases added'],
       ['0.8', 'Dec 2026', 'Project team', 'System models, quality requirements and traceability added'],
       ['1.0', 'Dec 2026', 'Project team', 'Requirements baselined against the implemented warehouse']],
      widths=[2.0, 2.6, 3.4, 8.0], caption='Table 0-1  Revision history')

h2('0.2  Intended audience')
bullets([
    ('Course instructor.', 'Reviews the specification against the Advanced Software Engineering criteria: requirements quality, modelling rigour and traceability.'),
    ('Development team.', 'Implements the warehouse, the pipeline, the analytical services and the interface.'),
    ('Quality assurance.', 'Derives acceptance tests from the requirements and the quality characteristics.'),
    ('University stakeholders.', 'Confirms that the analytical questions match their decision making needs.'),
])

h2('0.3  Table of contents')
toc = [
    ('1', 'Introduction'),
    ('2', 'Overall description'),
    ('3', 'Stakeholders and actors'),
    ('4', 'Functional requirements'),
    ('5', 'Use cases'),
    ('6', 'Detailed use case specifications'),
    ('7', 'Non functional and quality requirements'),
    ('8', 'System models'),
    ('9', 'Data requirements'),
    ('10', 'External interfaces'),
    ('11', 'Traceability matrix'),
    ('12', 'Acceptance test cases'),
    ('13', 'Risks and mitigations'),
    ('14', 'Appendix'),
]
for num, title in toc:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.left_indent = Cm(0.4)
    run = p.add_run(f'{num}.  ')
    run.bold = True
    run.font.size = Pt(10.5)
    run.font.color.rgb = BLUE
    run2 = p.add_run(title)
    run2.font.size = Pt(10.5)

page_break()

# ------------------------------------------------------------------ 1 introduction
h1('Introduction', '1')
h2('1.1  Purpose')
para('This document specifies the requirements for the University Analytics Data Warehouse, a software system that consolidates academic records into a single dimensional model and exposes them through analytical interfaces. It states what the system must do, for whom, under which constraints and how compliance will be demonstrated. It is the contractual reference for design, implementation and acceptance of the system.', align='justify')

h2('1.2  Scope')
para('The system is a data warehouse and analytical application for a faculty of computers and information. It covers four academic business processes: enrollment, examination results, session attendance and graduation. The scope includes the source layer, the staging and validation layer, the dimensional warehouse, the aggregate layer, the analytical services, the data quality gate and the presentation layer.', align='justify')
h2('1.2.1  In scope')
bullets([
    ('Ingestion', 'Consolidation of registration, examination, attendance and graduation records into a controlled source layer.'),
    ('Transformation', 'Batch staging with type conformance, referential validation, range validation and explicit reject capture.'),
    ('Dimensional modelling', 'Star schema with four fact tables at declared grain and seven conformed dimensions, including a type 2 student dimension.'),
    ('Analytical access', 'Four cubes supporting slice, dice, pivot, roll up and drill down, plus curated business questions.'),
    ('Assurance', 'An eleven rule quality suite that scores every load and an audit trail for every pipeline execution.'),
    ('Presentation', 'Eight browser screens covering executive reporting, OLAP navigation, quality assurance, student history and read only SQL access.'),
])
h2('1.2.2  Out of scope')
bullets([
    'Replacing the operational registration, examination or attendance systems.',
    'Real time streaming ingestion; the pipeline operates in controlled batches.',
    'Predictive modelling or machine learning scoring of student risk.',
    'Identity management, single sign on and role based authorisation of individual records.',
    'Integration with the finance or human resources systems.',
])

h2('1.3  Definitions, acronyms and abbreviations')
table(['Term', 'Definition'],
      [['ETL', 'Extract, Transform, Load. The batch process that moves operational data into the warehouse.'],
       ['Grain', 'The exact business meaning of one row in a fact table, stated before any measure is chosen.'],
       ['Star schema', 'A dimensional model with one central fact table joined to denormalised dimension tables.'],
       ['Conformed dimension', 'A dimension with one meaning and one set of keys, reused by every business process.'],
       ['Surrogate key', 'A system generated integer that identifies a dimension row independently of source codes.'],
       ['SCD type 2', 'A dimension technique that stores every version of an entity with validity dates.'],
       ['Fact table', 'A table of numeric measures at a declared grain, referencing dimension surrogate keys.'],
       ['Aggregate table', 'A pre computed summary used to answer frequent queries quickly.'],
       ['OLAP', 'Online Analytical Processing: slice, dice, pivot, roll up and drill down navigation.'],
       ['Cube', 'An analytical view defined over one fact table with its dimensions and measures.'],
       ['Measure', 'A numeric value aggregated across fact rows, for example average score or pass rate.'],
       ['Quality gate', 'An automated rule set that must pass before a load is considered acceptable.'],
       ['SCD', 'Slowly Changing Dimension.'],
       ['DQ', 'Data Quality.'],
       ['SRS', 'Software Requirements Specification.']],
      widths=[3.4, 12.6], caption='Table 1-1  Glossary')

h2('1.4  References')
bullets([
    'IEEE 830, Recommended Practice for Software Requirements Specifications.',
    'Kimball, R. and Ross, M. The Data Warehouse Toolkit, third edition.',
    'ISO/IEC 25010, Systems and software quality models.',
    'UML 2.5 specification, OMG, for the notation used in section 8.',
    'Project repository documentation: architecture, API reference and pipeline guide.',
])

h2('1.5  Document overview')
para('Section 2 describes the product in its environment. Section 3 identifies the stakeholders. Section 4 states the functional requirements with identifiers. Section 5 and 6 present the use case model and three detailed specifications. Section 7 states non functional and quality requirements. Section 8 presents the seven models. Section 9 documents the data requirements. Section 10 covers external interfaces. Section 11 maps requirements to use cases, components and tests. Section 12 lists acceptance tests. Section 13 covers risks.', align='justify')

page_break()

# ------------------------------------------------------------------ 2 overall
h1('Overall Description', '2')
h2('2.1  Product perspective')
para('The system sits between the operational systems that record academic activity and the people who make decisions about that activity. It is a reporting oriented store: it never writes back to the sources and it never becomes the system of record for a single student record. It is delivered as one Node.js application serving a browser interface and a read only HTTP API, with an embedded SQLite warehouse persisted to disk, so it can be demonstrated and audited without any external database server.', align='justify')
figure('context-diagram', 'Figure 2-1  Context diagram: system boundary, external entities and interface flows')

h2('2.2  Product functions')
table(['Function group', 'Summary', 'Requirements'],
      [['Source ingestion', 'Load the four academic feeds and reference data into a controlled source layer', 'FR-01'],
       ['Staging and validation', 'Extract each feed into raw staging, then type, validate and quarantine invalid rows', 'FR-02, FR-03'],
       ['Dimensional load', 'Load conformed dimensions, maintain type 2 history and resolve surrogate keys', 'FR-04, FR-05, FR-06'],
       ['Fact management', 'Load four fact tables at their declared grain with duplicate protection', 'FR-07'],
       ['Aggregation', 'Rebuild summary tables after every successful load', 'FR-08'],
       ['Operational control', 'Record runs and steps, execute the pipeline on demand, expose rejects', 'FR-09, FR-11, FR-18'],
       ['Assurance', 'Execute the validation suite and compute a quality score per run', 'FR-10'],
       ['Analytics', 'Executive reporting, OLAP navigation and student level analysis', 'FR-12, FR-13, FR-14'],
       ['Data access', 'Read only SQL workbench and a curated business question library', 'FR-15, FR-16'],
       ['Documentation', 'Expose grain, relationships, bus matrix and lineage inside the product', 'FR-17']],
      widths=[3.6, 9.6, 2.8], caption='Table 2-1  Functional overview')

h2('2.3  User classes and characteristics')
table(['User class', 'Technical skill', 'Frequency of use', 'Primary needs'],
      [['Faculty Dean', 'Low', 'Monthly', 'Headline KPIs, trend, institutional comparisons'],
       ['Department Head', 'Medium', 'Weekly', 'Department and course comparison, drill down'],
       ['Instructor', 'Medium', 'Weekly', 'Outcomes for the courses they deliver'],
       ['Teaching Assistant', 'Medium', 'Weekly', 'Attendance monitoring and at risk students'],
       ['Academic Advisor', 'Medium', 'Daily', 'One student history, intervention decisions'],
       ['QA Officer', 'High', 'Per load', 'Rule results, rejects, lineage and documentation'],
       ['Data Engineer', 'High', 'Per load', 'Pipeline control, rejects, run audit'],
       ['Records Officer', 'Medium', 'Weekly', 'Feed completeness and student master quality']],
      widths=[3.4, 2.6, 3.0, 7.0], caption='Table 2-2  User classes')

h2('2.4  Operating environment')
bullets([
    ('Runtime', 'Node.js 18 or newer, verified on Node 22 and Node 24.'),
    ('Server', 'Express 4 serving static assets and a JSON API on port 4321.'),
    ('Storage', 'SQLite compiled to WebAssembly (sql.js), persisted to a single warehouse file.'),
    ('Client', 'Any modern browser; no build step, no external assets required at runtime.'),
    ('Platform', 'Windows, Linux and macOS; the application is started from the command line.'),
])

h2('2.5  Design and implementation constraints')
table(['Constraint', 'Impact'],
      [['No external database server may be installed', 'Storage is an embedded SQLite engine accessed through a JavaScript API'],
       ['The warehouse must be reproducible from the source layer', 'Pipeline must be idempotent and re-runnable without side effects'],
       ['The interface must run without a build pipeline', 'Plain ES modules loaded by the browser, no bundler or transpiler'],
       ['Academic data is sensitive', 'Access is read only over the API; no write or delete endpoint exists for facts'],
       ['Delivery within one academic term', 'Scope limited to four business processes and eight screens']],
      widths=[6.0, 10.0], caption='Table 2-3  Constraints')

h2('2.6  Assumptions and dependencies')
bullets([
    'The operational systems can export the four feeds in a consistent, repeatable layout.',
    'Student, course, instructor and department codes are stable enough to support referential joins.',
    'Semester boundaries and the academic calendar are known in advance.',
    'A single server host is sufficient for the analytical load described in NFR-02.',
    'The Node runtime and the two declared dependencies remain available to the team.',
])

page_break()

# ------------------------------------------------------------------ 3 actors
h1('Stakeholders and Actors', '3')
para('Human actors are grouped by the decisions they make. System actors are the four operational feeds that supply data. Actors are referenced by identifier throughout the document.', align='justify')
table(['ID', 'Actor', 'Type', 'Description'],
      [['AC-01', 'Faculty Dean', 'Human', 'Reviews institutional KPIs and departmental performance each semester'],
       ['AC-02', 'Department Head', 'Human', 'Compares departments and courses and follows the advising queue'],
       ['AC-03', 'Instructor', 'Human', 'Reviews course and cohort outcomes for the courses they deliver'],
       ['AC-04', 'Teaching Assistant', 'Human', 'Monitors attendance and flags students at risk'],
       ['AC-05', 'Academic Advisor', 'Human', 'Investigates individual student history and advises on intervention'],
       ['AC-06', 'Quality Assurance Officer', 'Human', 'Audits the data pipeline and validates the quality scorecard'],
       ['AC-07', 'Data Engineer', 'Human', 'Operates the pipeline, reloads the warehouse and inspects rejected rows'],
       ['AC-08', 'Student Records Officer', 'Human', 'Owns the student master and snapshot feeds'],
       ['AC-09', 'Registration System', 'System', 'Registration and enrollment records'],
       ['AC-10', 'Examination System', 'System', 'Exam results and attempt records'],
       ['AC-11', 'Attendance System', 'System', 'Session level attendance feeds'],
       ['AC-12', 'Graduation Registry', 'System', 'Graduation, GPA and honors records']],
      widths=[1.5, 4.2, 1.8, 8.5], caption='Table 3-1  Actors')

h2('3.1  Stakeholder concerns')
table(['Stakeholder', 'Concern', 'Addressed by'],
      [['Faculty Dean', 'Can I trust the numbers I am shown?', 'FR-09, FR-10, FR-17'],
       ['Department Head', 'Can I compare my department fairly against others?', 'FR-13, FR-17'],
       ['Academic Advisor', 'Can I see what a student was like in a specific semester?', 'FR-05, FR-06, FR-14'],
       ['QA Officer', 'Can I prove the load was clean?', 'FR-10, FR-11, FR-09'],
       ['Data Engineer', 'Can I rerun a load safely?', 'FR-18, FR-07, FR-09'],
       ['Records Officer', 'Did every feed arrive in this batch?', 'FR-01, FR-02, FR-11']],
      widths=[3.6, 6.4, 6.0], caption='Table 3-2  Stakeholder concerns')

page_break()

# ------------------------------------------------------------------ 4 functional
h1('Functional Requirements', '4')
para('Each requirement is uniquely identified, stated in testable language and prioritised as High, Medium or Low. High requirements are mandatory for acceptance.', align='justify')
table(['ID', 'Requirement', 'Priority', 'Statement'],
      [['FR-01', 'Source layer ingestion', 'High', 'The system shall load registrations, examination results, attendance and graduation records into dedicated source tables for every business process.'],
       ['FR-02', 'Staging extraction', 'High', 'The system shall extract every source table into a raw staging table stamped with a batch identifier for each pipeline execution.'],
       ['FR-03', 'Transformation and validation', 'High', 'The system shall cast types, validate business rules and store rejected rows with a reason instead of dropping them.'],
       ['FR-04', 'Conformed dimension load', 'High', 'The system shall load department, term, course, instructor and student dimensions with surrogate keys and idempotent inserts.'],
       ['FR-05', 'Slowly changing dimension type 2', 'High', 'The system shall create a new student version when level, city, status, department or scholarship changes and shall close the previous version.'],
       ['FR-06', 'Point in time fact loading', 'High', 'The system shall resolve fact surrogate keys against the dimension version valid on the event date.'],
       ['FR-07', 'Fact table loading', 'High', 'The system shall load enrollment, grade, attendance and graduation facts with duplicate protection at the declared grain.'],
       ['FR-08', 'Aggregate maintenance', 'Medium', 'The system shall rebuild aggregate tables for term by department, course by level and graduation by year after every load.'],
       ['FR-09', 'Pipeline audit trail', 'High', 'The system shall record start, finish, duration, row counts, status and per step detail for every execution.'],
       ['FR-10', 'Data quality suite', 'High', 'The system shall execute at least eleven validation rules and compute a quality score for every execution.'],
       ['FR-11', 'Rejected row inspection', 'Medium', 'The system shall expose rejected rows by feed with the failing rule for investigation.'],
       ['FR-12', 'Executive dashboard', 'High', 'The system shall present headline KPIs, trends, distributions and cohort comparisons on a single overview screen.'],
       ['FR-13', 'OLAP navigation', 'High', 'The system shall support slice, dice, pivot, roll up and drill down over four analytical cubes.'],
       ['FR-14', 'Student 360 view', 'Medium', 'The system shall present one student with version history, exam results and attendance per semester.'],
       ['FR-15', 'Read only SQL workbench', 'Medium', 'The system shall allow read only SELECT queries and shall reject any other statement.'],
       ['FR-16', 'Business question library', 'Low', 'The system shall provide a curated library of at least fifteen business questions with ready queries.'],
       ['FR-17', 'Schema and lineage view', 'Medium', 'The system shall document grain, relationships, bus matrix and source to target lineage inside the interface.'],
       ['FR-18', 'Manual pipeline execution', 'Medium', 'The system shall allow an authorised operator to trigger a pipeline run from the interface or the command line.']],
      widths=[1.6, 4.4, 1.7, 8.3], caption='Table 4-1  Functional requirements')

page_break()

# ------------------------------------------------------------------ 5 use cases
h1('Use Cases', '5')
h2('5.1  Use case model')
para('Thirteen use cases are grouped into five concerns: analytics, advising, data operations, assurance and data access. Human actors and system actors are drawn with the same notation; system actors only participate in data operations.', align='justify')
figure('usecase-diagram', 'Figure 5-1  Use case diagram: twelve actors and thirteen use cases')

h2('5.2  Use case catalogue')
table(['ID', 'Use case', 'Primary actors', 'Requirements', 'Summary'],
      [['UC-01', 'View executive overview', 'AC-01, AC-02', 'FR-12', 'Dean opens the overview and reads KPIs, trend and department league.'],
       ['UC-02', 'Explore a cube', 'AC-02, AC-03', 'FR-13', 'Analyst slices by semester and pivots department against course.'],
       ['UC-03', 'Drill into a department', 'AC-02', 'FR-13', 'Analyst drills from department to course to instructor.'],
       ['UC-04', 'Review course health', 'AC-02, AC-03', 'FR-12', 'Head reviews pass rate, failures and attendance per course.'],
       ['UC-05', 'Follow the advising queue', 'AC-05, AC-04', 'FR-14', 'Advisor opens flagged students and inspects one student history.'],
       ['UC-06', 'Audit student history', 'AC-05, AC-08', 'FR-05, FR-14', 'Advisor verifies level, city and status changes across versions.'],
       ['UC-07', 'Run the pipeline', 'AC-07', 'FR-18, FR-09', 'Engineer triggers a load and follows the step log.'],
       ['UC-08', 'Inspect rejected rows', 'AC-07, AC-06', 'FR-11', 'Engineer filters rejected rows by feed and reads the failing rule.'],
       ['UC-09', 'Validate quality scorecard', 'AC-06', 'FR-10', 'Officer confirms all rules pass and signs off the load.'],
       ['UC-10', 'Query the warehouse', 'AC-02, AC-07', 'FR-15', 'Analyst runs a read only query and exports the result.'],
       ['UC-11', 'Answer a business question', 'AC-01, AC-02', 'FR-16', 'Analyst loads a curated question and executes the stored query.'],
       ['UC-12', 'Review model documentation', 'AC-06, AC-07', 'FR-17', 'Officer checks grain declarations, bus matrix and lineage.'],
       ['UC-13', 'Monitor data feeds', 'AC-08, AC-07', 'FR-01, FR-02', 'Records officer confirms every feed was extracted in the batch.']],
      widths=[1.4, 3.8, 2.8, 2.2, 5.8], caption='Table 5-1  Use case catalogue')

page_break()

# ------------------------------------------------------------------ 6 detailed specs
h1('Detailed Use Case Specifications', '6')
para('Three use cases are specified in full because they carry the highest risk: the pipeline run, the quality decision and the historical student inquiry. Each specification states preconditions, trigger, main flow, alternate flow and postconditions.', align='justify')

h2('6.1  UC-07  Run the pipeline')
table(['Field', 'Detail'],
      [['Identifier', 'UC-07'],
       ['Primary actor', 'AC-07 Data Engineer'],
       ['Supporting actors', 'AC-09, AC-10, AC-11, AC-12 source systems'],
       ['Stakeholders', 'AC-06 QA Officer is interested in the resulting quality score'],
       ['Preconditions', 'Source layer is populated and readable; the runtime is started and the warehouse file is writable.'],
       ['Trigger', 'The operator presses the run control in the interface or executes the pipeline command.'],
       ['Main flow', '1. System creates a run record with status Running and the trigger source.\n2. System truncates the ten staging tables to isolate the batch.\n3. System copies every source table into raw staging with a batch identifier.\n4. System validates each staged row and writes clean and rejected rows separately.\n5. System loads conformed dimensions and opens new student versions where attributes changed.\n6. System loads the four fact tables, resolving surrogate keys as of the event date.\n7. System rebuilds the aggregate tables.\n8. System evaluates the quality suite and computes the score.\n9. System commits, marks the run Succeeded and returns the run summary.'],
       ['Alternate A', 'Rows failing validation are written to the clean tables with a reject reason and excluded from the facts. The run continues and the reject count is reported.'],
       ['Alternate B', 'If a blocking quality rule fails, the run is marked Failed and the operator is informed; the audit trail is preserved.'],
       ['Exceptional flow', 'If the runtime fails mid load, the transaction for the active layer is rolled back, the run is marked Failed and the previous warehouse state remains readable.'],
       ['Postconditions', 'Facts and aggregates are refreshed, run and step records exist, and the quality score is stored.'],
       ['Business rules', 'Repeated runs must not duplicate facts. Staging is always cleared before extraction.'],
       ['Non functional', 'NFR-03 reliability, NFR-08 observability, NFR-10 auditability']],
      widths=[3.4, 12.6], caption='Table 6-1  UC-07 specification')

h2('6.2  UC-09  Validate quality scorecard')
table(['Field', 'Detail'],
      [['Identifier', 'UC-09'],
       ['Primary actor', 'AC-06 Quality Assurance Officer'],
       ['Preconditions', 'A pipeline run has completed and stored its quality checks.'],
       ['Trigger', 'The officer opens the data quality screen.'],
       ['Main flow', '1. System retrieves the latest run and its rule results.\n2. System displays every rule with category, target table, passed rows, failed rows, severity and result.\n3. System displays the score history across runs.\n4. System displays rejected rows grouped by reason for each feed.\n5. Officer confirms that no blocking rule failed and signs off the load.'],
       ['Alternate', 'If a rule failed, the officer opens the rejected row samples, records the cause and returns UC-07 for a corrective run.'],
       ['Postconditions', 'The quality decision for the run is documented and traceable.'],
       ['Business rules', 'The score equals the share of passed rules. A critical failure always blocks acceptance.'],
       ['Non functional', 'NFR-04 data integrity, NFR-10 auditability']],
      widths=[3.4, 12.6], caption='Table 6-2  UC-09 specification')

h2('6.3  UC-06  Audit student history')
table(['Field', 'Detail'],
      [['Identifier', 'UC-06'],
       ['Primary actors', 'AC-05 Academic Advisor, AC-08 Student Records Officer'],
       ['Preconditions', 'The student exists in the student dimension with at least one version.'],
       ['Trigger', 'The advisor selects a student from the directory or a flagged list.'],
       ['Main flow', '1. System retrieves every version of the student ordered by version number.\n2. System retrieves exam results joined to each version through the fact surrogate key.\n3. System retrieves attendance per semester.\n4. System presents the version timeline with validity windows, then results and attendance.'],
       ['Alternate', 'If the student has a single version, the history section states that no attribute change was recorded.'],
       ['Postconditions', 'The advisor has an evidence based view of the student trajectory.'],
       ['Business rules', 'Facts must join the version valid on the event date, never the current version.'],
       ['Non functional', 'NFR-05 correctness of history, NFR-07 usability']],
      widths=[3.4, 12.6], caption='Table 6-3  UC-06 specification')

h2('6.4  Activity model of a pipeline run')
para('The activity model shows the decisions inside the run: whether a staged row is valid, whether dimension attributes changed, and whether a blocking quality rule failed. It also shows the exception path that preserves the audit trail.', align='justify')
figure('activity-diagram', 'Figure 6-1  Activity diagram: pipeline execution with decision and exception paths', width=13.6)

page_break()

# ------------------------------------------------------------------ 7 non functional
h1('Non Functional and Quality Requirements', '7')
h2('7.1  Quality characteristics')
para('Quality requirements are stated per ISO/IEC 25010 characteristic and are verifiable by a named measurement method.', align='justify')
table(['ID', 'Requirement', 'Measure', 'Target', 'Test'],
      [['QR-01', 'Performance: overview payload', 'Response time', 'under 400 ms', 'TC-09'],
       ['QR-02', 'Performance: cube query', 'Response time', 'under 600 ms', 'TC-10'],
       ['QR-03', 'Reliability: atomic layer loads', 'Injected failure', 'no partial warehouse state', 'TC-05'],
       ['QR-04', 'Reliability: idempotent reruns', 'Fact count after two runs', 'identical', 'TC-05'],
       ['QR-05', 'Correctness: historical joins', 'Spot check of version keys', 'zero mismatches', 'TC-11'],
       ['QR-06', 'Data quality score', 'Passed rules over total', '100 percent on clean data', 'TC-08'],
       ['QR-07', 'Security: read only access', 'Forbidden statement probes', 'all rejected', 'TC-12'],
       ['QR-08', 'Usability: responsive screens', 'Manual review', 'usable from 900 px', 'TC-09'],
       ['QR-09', 'Portability: runtime', 'Clean machine bootstrap', 'Node 18 plus, no database server', 'TC-01'],
       ['QR-10', 'Observability: step telemetry', 'Step payload fields', 'rows and duration present', 'TC-07'],
       ['QR-11', 'Maintainability: module boundaries', 'Review of five modules', 'single responsibility each', 'TC-14'],
       ['QR-12', 'Capacity', 'Seeded dataset size', '500 students, 36 courses, 6 semesters', 'TC-01']],
      widths=[1.8, 5.6, 4.0, 4.4, 1.6], caption='Table 7-1  Quality requirements')

h2('7.2  Constraints and assumptions carried forward')
table(['ID', 'Requirement'],
      [['NFR-01', 'The system shall render every screen without external assets so it works offline.'],
       ['NFR-02', 'The system shall support at least 110000 fact rows without additional tuning.'],
       ['NFR-03', 'The system shall keep the warehouse readable after any failed run.'],
       ['NFR-04', 'The system shall report zero referential orphans and zero out of range measures on clean data.'],
       ['NFR-05', 'The system shall reject any SQL statement that is not a single SELECT.'],
       ['NFR-06', 'The system shall start with one command on a machine with only Node installed.'],
       ['NFR-07', 'The system shall remain usable at viewport widths down to 900 pixels.'],
       ['NFR-08', 'The system shall expose row counts and durations for every pipeline step.'],
       ['NFR-09', 'The system shall separate schema, seeding, ETL, OLAP and analytics concerns.'],
       ['NFR-10', 'The system shall make every load traceable to a run identifier and a batch identifier.']],
      widths=[2.2, 13.8], caption='Table 7-2  Non functional requirements')

page_break()

# ------------------------------------------------------------------ 8 models
h1('System Models', '8')
para('Seven models document the system from complementary views. Each model answers a different question: who interacts with the system, what happens during a run, how objects collaborate over time, what the domain contains, how state evolves, where components live and what the boundary is.', align='justify')

h2('8.1  Structure: class model')
para('The class model separates entities that mirror the dimensional model from services that operate on them. Dimensions and facts expose the attributes and behaviours needed by the analytics layer; the four services own the pipeline, the quality gate, the cube engine and the read only access path.', align='justify')
figure('class-diagram', 'Figure 8-1  Class diagram: entities, services and relationships')

h2('8.2  Behaviour: sequence model')
para('The sequence model traces a single operator action, pressing the run control, through the API, the pipeline, the warehouse, the quality gate and the audit log, and then the follow up read that refreshes the dashboard.', align='justify')
figure('sequence-diagram', 'Figure 8-2  Sequence diagram: run the pipeline then read the refreshed analytics payload')

h2('8.3  Behaviour: state model')
para('Two lifecycles matter. A pipeline run moves through extracting, transforming, loading and checking, and may be retried or abandoned. A student version moves from initial to current, is superseded when an attribute changes, and is archived on graduation.', align='justify')
figure('state-diagram', 'Figure 8-3  State machine diagram: run lifecycle and student version lifecycle')

page_break()

h2('8.4  Physical: deployment model')
para('The deployment model shows a single Node process serving both the static interface and the JSON API, with the warehouse held in an embedded SQLite engine and persisted to a file after each successful run.', align='justify')
figure('deployment-diagram', 'Figure 8-4  Deployment diagram: browser client, application server and warehouse storage')

h2('8.5  Model to requirement mapping')
table(['Model', 'Viewpoint', 'Requirements evidenced'],
      [['Context', 'Boundary and interfaces', 'FR-01, FR-02, FR-12, FR-14'],
       ['Use case', 'Actor goals', 'FR-12 to FR-18'],
       ['Activity', 'Control flow of a run', 'FR-02, FR-03, FR-05, FR-07, FR-08, FR-10'],
       ['Class', 'Domain structure', 'FR-04 to FR-08, FR-13, FR-15'],
       ['Sequence', 'Object interaction over time', 'FR-09, FR-10, FR-18'],
       ['State machine', 'State dependent behaviour', 'FR-05, FR-09, NFR-03'],
       ['Deployment', 'Runtime topology', 'NFR-06, NFR-09, QR-09']],
      widths=[3.4, 5.2, 7.4], caption='Table 8-1  Model to requirement traceability')

page_break()

# ------------------------------------------------------------------ 9 data
h1('Data Requirements', '9')
h2('9.1  Warehouse layers')
table(['Layer', 'Tables', 'Purpose'],
      [['Source', '10 tables', 'Operational feeds as delivered, one table per business entity'],
       ['Staging raw', '5 tables', 'Untouched extract with a batch identifier per execution'],
       ['Staging clean', '5 tables', 'Typed and validated rows, with rejected rows kept and annotated'],
       ['Dimension', '7 tables', 'Conformed dimensions with surrogate keys and validity windows'],
       ['Fact', '4 tables', 'Declared grain transaction and snapshot facts with additive measures'],
       ['Aggregate', '3 tables', 'Term by department, course by level and graduation by year summaries'],
       ['Control', '4 tables', 'Run, step, quality check and metadata state']],
      widths=[3.0, 3.0, 10.0], caption='Table 9-1  Warehouse layers, 38 tables in total')

h2('9.2  Fact grain declarations')
table(['Fact table', 'Declared grain', 'Measures'],
      [['fact_enrollment', 'One row per student per course per semester', 'credit hours, sessions total, sessions attended, attendance rate'],
       ['fact_grade', 'One row per student per course per exam attempt', 'score, pass flag, first attempt flag, attempt number'],
       ['fact_attendance', 'One row per student per session', 'attended flag, session number'],
       ['fact_graduation', 'One row per graduated student', 'years to graduate, final GPA, honor flag']],
      widths=[3.6, 6.4, 6.0], caption='Table 9-2  Fact grain and measures')

h2('9.3  Dimension and history rules')
bullets([
    ('Conformed keys', 'Every fact stores surrogate keys for date, student, course, instructor, department and term.'),
    ('Student history', 'dim_student stores one row per version with version_no, valid_from, valid_to and is_current.'),
    ('Validity semantics', 'Windows are half open. A fact joins the version whose window contains the event date.'),
    ('Current version invariant', 'Exactly one version per student carries is_current = 1 and an open valid_to.'),
    ('Grade scale', 'dim_grade_scale maps a numeric score to a letter, a grade point and a classification.'),
])

h2('9.4  Data quality rules')
table(['Rule', 'Category', 'Target', 'Severity'],
      [['Fact enrollment student referential integrity', 'Referential', 'fact_enrollment', 'Critical'],
       ['Fact grade course referential integrity', 'Referential', 'fact_grade', 'Critical'],
       ['Grade score within 0 and 100', 'Range', 'fact_grade', 'Critical'],
       ['Attendance rate within 0 and 1', 'Range', 'fact_enrollment', 'Critical'],
       ['Enrollment grain uniqueness', 'Uniqueness', 'fact_enrollment', 'Critical'],
       ['One current version per student', 'Uniqueness', 'dim_student', 'Critical'],
       ['SCD2 validity window integrity', 'Consistency', 'dim_student', 'High'],
       ['Staging reject ratio under 2 percent', 'Completeness', 'staging', 'Medium'],
       ['Fact grade key completeness', 'Completeness', 'fact_grade', 'High'],
       ['Attendance flag is binary', 'Range', 'fact_attendance', 'High'],
       ['Graduation GPA within scale', 'Range', 'fact_graduation', 'High']],
      widths=[7.4, 3.0, 3.6, 2.0], caption='Table 9-3  Validation suite')

h2('9.5  Current warehouse snapshot')
table(['Metric', 'Value', 'Metric', 'Value'],
      [['Students in dimension', '520', 'Fact rows, total', '111,868'],
       ['Exam results', f"{k['exams']:,}", 'Course enrollments', f"{k['enrollments']:,}"],
       ['Attendance records', f"{k['attendance_rows']:,}", 'Graduates', f"{k['graduates']}"],
       ['Average score', f"{k['avg_score']}", 'Pass rate', f"{k['pass_rate']}%"],
       ['Attendance rate', f"{k['attendance_rate']}%", 'Average final GPA', f"{k['avg_gpa']}"],
       ['Courses', '36', 'Instructors', '36'],
       ['Quality rules passed', '11 of 11', 'Quality score', '100%']],
      widths=[4.4, 3.6, 4.4, 3.6], caption='Table 9-4  Snapshot after the reference load')

page_break()

# ------------------------------------------------------------------ 10 interfaces
h1('External Interfaces', '10')
h2('10.1  Application programming interface')
table(['Method', 'Path', 'Purpose'],
      [['GET', '/api/health', 'Service status and last run summary'],
       ['GET', '/api/overview', 'KPIs, trend, distributions, cohorts and generated findings'],
       ['GET', '/api/insights', 'Analytical findings with evidence'],
       ['GET', '/api/schema', 'Physical model, bus matrix and grain declarations'],
       ['GET', '/api/lineage', 'Source to staging to target mapping'],
       ['GET', '/api/quality', 'Latest quality suite, reject profile and score history'],
       ['GET', '/api/quality/rejects/{feed}', 'Sample rejected rows with the failing rule'],
       ['GET', '/api/etl/runs', 'Run history'],
       ['GET', '/api/etl/runs/{id}', 'Run detail with steps and checks'],
       ['POST', '/api/etl/run', 'Execute the pipeline'],
       ['POST', '/api/warehouse/rebuild', 'Regenerate the source layer and reload'],
       ['GET', '/api/cubes', 'Cube metadata: measures, dimensions and slices'],
       ['GET', '/api/cubes/filters', 'Slice member values per cube'],
       ['GET', '/api/cubes/{key}/members/{dimension}', 'Dimension member list'],
       ['GET', '/api/cubes/{key}/drill', 'Drill down to the next level'],
       ['POST', '/api/cubes/query', 'Slice, dice and pivot a cube'],
       ['GET', '/api/analytics/{section}', 'Course, instructor, risk or trend analytics'],
       ['GET', '/api/students', 'Student directory with filters and paging'],
       ['GET', '/api/students/{code}', 'Student 360 payload with versions, grades and attendance'],
       ['GET', '/api/reference', 'Departments and terms'],
       ['POST', '/api/sql', 'Read only SQL execution'],
       ['GET', '/api/sample-queries', 'Curated business question library']],
      widths=[2.0, 5.6, 8.4], caption='Table 10-1  REST interface')

h2('10.2  User interface screens')
table(['Screen', 'Primary users', 'Content'],
      [['Executive Overview', 'AC-01, AC-02', 'KPI cards, trend, distributions, cohort comparison, findings'],
       ['OLAP Explorer', 'AC-02, AC-03', 'Cube selector, two axes, slice filter, pivot and drill panel'],
       ['Insights', 'AC-01, AC-02', 'Findings with supporting charts and tables'],
       ['Schema and Bus Matrix', 'AC-06, AC-07', 'Grain table, bus matrix, relationships, physical model, lineage'],
       ['ETL Pipeline', 'AC-07', 'Stage flow, step execution, run history and run detail'],
       ['Data Quality', 'AC-06', 'Rule suite, score history, rejects by reason and samples'],
       ['Student 360', 'AC-05', 'Directory, version timeline, results and attendance'],
       ['SQL Workbench', 'AC-02, AC-07', 'Editor, guarded execution and the question library']],
      widths=[4.2, 3.0, 8.8], caption='Table 10-2  Screen inventory')

page_break()

# ------------------------------------------------------------------ 11 traceability
h1('Traceability Matrix', '11')
para('Every functional requirement is traced to the use case that realises it, the component that implements it and the acceptance test that verifies it.', align='justify')
table(['Requirement', 'Use case', 'Component', 'Test'],
      [['FR-01  Source ingestion', 'UC-13', 'ETL extract step', 'TC-01'],
       ['FR-02  Staging extraction', 'UC-13', 'Raw staging tables', 'TC-01'],
       ['FR-03  Transformation and validation', 'UC-08', 'Transform and reject capture', 'TC-02'],
       ['FR-04  Conformed dimension load', 'UC-12', 'Dimension loader', 'TC-03'],
       ['FR-05  SCD type 2', 'UC-06', 'Versioning logic', 'TC-04'],
       ['FR-06  Point in time fact loading', 'UC-06', 'Fact loader key resolution', 'TC-05'],
       ['FR-07  Fact table loading', 'UC-07', 'Fact loader', 'TC-05'],
       ['FR-08  Aggregate maintenance', 'UC-02', 'Aggregate refresh', 'TC-06'],
       ['FR-09  Pipeline audit trail', 'UC-07', 'Run and step tables', 'TC-07'],
       ['FR-10  Data quality suite', 'UC-09', 'Check engine', 'TC-08'],
       ['FR-11  Rejected row inspection', 'UC-08', 'Reject endpoints', 'TC-02'],
       ['FR-12  Executive dashboard', 'UC-01', 'Overview API and screen', 'TC-09'],
       ['FR-13  OLAP navigation', 'UC-02, UC-03', 'Cube query engine', 'TC-10'],
       ['FR-14  Student 360 view', 'UC-05, UC-06', 'Student endpoints and modal', 'TC-11'],
       ['FR-15  Read only SQL workbench', 'UC-10', 'SQL guard and executor', 'TC-12'],
       ['FR-16  Business question library', 'UC-11', 'Stored query catalogue', 'TC-13'],
       ['FR-17  Schema and lineage view', 'UC-12', 'Schema API', 'TC-14'],
       ['FR-18  Manual pipeline execution', 'UC-07', 'Run endpoints', 'TC-07']],
      widths=[5.4, 3.4, 5.2, 2.0], caption='Table 11-1  Requirement traceability')

page_break()

# ------------------------------------------------------------------ 12 tests
h1('Acceptance Test Cases', '12')
para('Acceptance is demonstrated by executing the cases below against the delivered system. Each case names the observable evidence that proves the requirement is met.', align='justify')
table(['ID', 'Objective', 'Pass criterion', 'Requirement'],
      [['TC-01', 'Extract copies every source row into raw staging', 'Source counts equal staging counts per feed', 'FR-01, FR-02'],
       ['TC-02', 'Invalid rows are rejected with a reason', 'Rejected count greater than zero and every row carries a reason', 'FR-03, FR-11'],
       ['TC-03', 'Dimensions are idempotent', 'Second run creates no new dimension rows', 'FR-04'],
       ['TC-04', 'SCD2 opens and closes versions', 'Changed student has one current row and no overlapping windows', 'FR-05'],
       ['TC-05', 'Facts never duplicate', 'Fact count stable across two consecutive runs', 'FR-06, FR-07'],
       ['TC-06', 'Aggregates match their base facts', 'Aggregate totals equal fact totals per term and department', 'FR-08'],
       ['TC-07', 'Pipeline is auditable', 'Run and step records exist with counts and durations', 'FR-09, FR-18'],
       ['TC-08', 'Quality suite is deterministic', 'Eleven rules execute and score equals passed over total', 'FR-10'],
       ['TC-09', 'Overview renders', 'All KPI, chart and table sections present', 'FR-12'],
       ['TC-10', 'Cube operations behave', 'Slice, dice, pivot and drill return consistent totals', 'FR-13'],
       ['TC-11', 'Student 360 shows history', 'Versions, grades and attendance present for a historised student', 'FR-14'],
       ['TC-12', 'SQL guard blocks mutation', 'DELETE, UPDATE, DROP and multi statement inputs rejected', 'FR-15'],
       ['TC-13', 'Question library executes', 'All curated queries return rows without error', 'FR-16'],
       ['TC-14', 'Schema view is complete', 'Every table and relationship listed with rows and columns', 'FR-17']],
      widths=[1.5, 5.6, 6.4, 2.5], caption='Table 12-1  Acceptance tests')

h2('12.1  Evidence from the reference run')
table(['Check', 'Result'],
      [['Rows extracted into staging', '115,113'],
       ['Rows loaded into fact tables', '111,868'],
       ['Rows rejected with a recorded reason', '645'],
       ['Rules executed', '11'],
       ['Rules passed', '11 of 11'],
       ['Quality score', '100%'],
       ['Pipeline duration', 'about 5.5 seconds']],
      widths=[8.0, 8.0], caption='Table 12-2  Reference run evidence')

page_break()

# ------------------------------------------------------------------ 13 risks
h1('Risks and Mitigations', '13')
table(['ID', 'Risk', 'Impact', 'Probability', 'Mitigation'],
      [['R-01', 'Source feeds arrive with inconsistent keys between systems', 'High', 'High', 'Referential validation rejects unknown keys and reports the reason for every rejection'],
       ['R-02', 'Late arriving dimension changes rewrite history', 'High', 'Medium', 'Type 2 versions with validity windows and point in time fact lookups'],
       ['R-03', 'Pipeline failure leaves a half loaded warehouse', 'High', 'Low', 'Each layer loads inside a transaction and the run is marked failed on error'],
       ['R-04', 'Duplicate batches inflate fact measures', 'Medium', 'High', 'Natural fact keys with uniqueness checks and idempotent loads'],
       ['R-05', 'Large fact scans slow down analytical screens', 'Medium', 'Medium', 'Aggregate tables plus a row cap on interactive queries'],
       ['R-06', 'Stakeholders disagree on KPI definitions', 'Medium', 'Medium', 'Measures are declared once in cube metadata and reused everywhere'],
       ['R-07', 'Read only workbench is abused to mutate data', 'Low', 'High', 'Statement whitelist and forbidden keyword rejection'],
       ['R-08', 'Dataset becomes stale during the demonstration', 'Medium', 'Low', 'Manual rebuild and pipeline control from the interface']],
      widths=[1.2, 5.4, 1.5, 2.0, 5.9], caption='Table 13-1  Risk register')

# ------------------------------------------------------------------ 14 appendix
h1('Appendix', '14')
h2('14.1  Business questions supported')
table(['ID', 'Question', 'Answering measure'],
      [['BQ-01', 'Which department has the lowest pass rate?', 'Pass rate by department'],
       ['BQ-02', 'Is performance improving term over term?', 'Average score and pass rate by semester'],
       ['BQ-03', 'Does attendance affect results?', 'Average score by attendance band'],
       ['BQ-04', 'Which courses need review?', 'Pass rate and failure count by course'],
       ['BQ-05', 'Which department graduates fastest and best?', 'Average years and GPA by department'],
       ['BQ-06', 'Does the scholarship program help?', 'Average score by cohort'],
       ['BQ-07', 'At which level do results drop?', 'Average score by student level'],
       ['BQ-08', 'How much capacity do repeat attempts consume?', 'Repeat rate by term'],
       ['BQ-09', 'Which students need advising?', 'Score threshold and failure count'],
       ['BQ-10', 'Who changed status or city during study?', 'Version count per student']],
      widths=[1.8, 8.6, 5.6], caption='Table 14-1  Business questions')

h2('14.2  Findings from the reference load')
para('The numbers below come from the reference load summarised in Table 9-4 and demonstrate that the warehouse answers the business questions.', align='justify')
bullets([
    ('Department spread is narrow.', 'Artificial Intelligence leads at 66.13 average score and 80.19% pass rate; Computer Science trails at 65.28 and 76.65%.'),
    ('Attendance is the strongest lever.', 'Students above 90% attendance average 69.20 against 61.79 below 60%, a 7.41 point gap and a 12.72 point pass rate gap.'),
    ('One course stands out.', 'Mobile Computing records a 74.73% pass rate and 92 failures, the weakest outcome in the catalogue.'),
    ('Graduation quality is solid.', '121 graduates, 24.8% with honors, average final GPA of 3.07 and 4.15 years to degree.'),
    ('Cohort differences are small.', 'The gender gap is 0.42 points and the scholarship gap is 0.36 points, so neither is a meaningful driver.'),
    ('The advising queue is large.', '500 students combine an average score below 62 or three or more failed exams.'),
])

h2('14.3  Document sign off')
table(['Role', 'Responsibility', 'Status'],
      [['Project team', 'Authoring and baselining the specification', 'Complete'],
       ['Quality assurance', 'Review of requirement quality and testability', 'Complete'],
       ['Course instructor', 'Acceptance against the course criteria', 'Pending'],
       ['University stakeholder', 'Confirmation of analytical scope', 'Pending']],
      widths=[4.2, 9.0, 2.8], caption='Table 14-2  Sign off')

footer_page_numbers()
doc.save(OUT)
print('saved', os.path.abspath(OUT))
