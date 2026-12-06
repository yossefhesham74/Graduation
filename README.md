# University Analytics Data Warehouse

A full academic data warehouse for a university: Kimball star schema, staged ETL pipeline with slowly changing dimensions, a multidimensional OLAP engine, automated data quality gates, and a browser based analytics presentation layer.

## Run

```bash
npm install
npm start
```

Open http://localhost:4321

The first start generates the university source layer, runs the full ETL pipeline and persists the warehouse to `data/warehouse.sqlite`.

```bash
npm run etl       # run the pipeline once from the terminal
npm run rebuild   # regenerate the source layer and reload the warehouse
```

## Presentation

`docs/University-Analytics-Data-Warehouse.pptx` is a 15 slide deck covering context, architecture, the dimensional model, the ETL pipeline, SCD type 2, the OLAP engine, data quality, findings and the demo. Every figure is read from the running warehouse and each slide carries speaker notes. Regenerate it with:

```bash
python3 scripts/build_deck.py
```

## Advanced Software Engineering deliverables

`docs/University-Analytics-SRS.docx` is a complete Software Requirements Specification: purpose and scope, stakeholders and actors, 18 functional requirements, 13 use cases with three fully specified, 12 quality requirements, the seven system models, data requirements, external interfaces, a traceability matrix, acceptance tests and a risk register.

`docs/srs/diagrams/` holds the seven models as both PNG and SVG:

| Model | File |
| --- | --- |
| Context diagram | `context-diagram.png` / `.svg` |
| Use case diagram | `usecase-diagram.png` / `.svg` |
| Activity diagram | `activity-diagram.png` / `.svg` |
| Class diagram | `class-diagram.png` / `.svg` |
| Sequence diagram | `sequence-diagram.png` / `.svg` |
| State machine diagram | `state-diagram.png` / `.svg` |
| Deployment diagram | `deployment-diagram.png` / `.svg` |

Regenerate the diagrams and the document:

```bash
pip install python-docx
python3 docs/srs/make_diagrams.py
python3 docs/srs/build_srs.py
```

## Architecture

| Layer | Tables | Purpose |
| --- | --- | --- |
| Source | `src_student`, `src_student_snapshot`, `src_enrollment`, `src_grade`, `src_attendance`, `src_graduation`, `src_course`, `src_department`, `src_instructor`, `src_term` | Operational feeds as delivered by the university systems |
| Staging | `stg_*_raw`, `stg_*_clean` | Batch extract, type conformance, validation and reject capture |
| Dimension | `dim_student` (SCD2), `dim_course`, `dim_instructor`, `dim_department`, `dim_term`, `dim_date`, `dim_grade_scale` | Conformed dimensions with surrogate keys |
| Fact | `fact_enrollment`, `fact_grade`, `fact_attendance`, `fact_graduation` | Declared grain per business process with additive measures |
| Aggregate | `agg_term_department`, `agg_course_level`, `agg_graduation_year` | Pre-computed roll ups for fast navigation |
| Control | `etl_run`, `etl_step`, `dq_check` | Pipeline audit trail and quality scorecards |

### Fact grain

- `fact_enrollment`: one row per student per course per semester.
- `fact_grade`: one row per student per course per exam attempt.
- `fact_attendance`: one row per student per session.
- `fact_graduation`: one row per graduated student (accumulating snapshot measures).

### Slowly changing dimensions

`dim_student` is historised as type 2. Every change in level, city, status, department or scholarship closes the current version (`valid_to`, `is_current = 0`) and opens a new one with an incremented `version_no`. Fact loads resolve the surrogate key that was valid at the event date, so historical reporting stays accurate.

### ETL pipeline

1. Extract operational tables into raw staging with a batch identifier.
2. Transform and validate: referential checks, type casting, range checks, business rule coherence, grain uniqueness. Rejected rows stay in staging with a reason.
3. Load conformed dimensions and create new SCD2 versions where attributes changed.
4. Load facts with point in time surrogate key lookups and duplicate protection.
5. Refresh aggregate tables.
6. Execute the data quality suite and log every step, row count and score.

## Presentation layer

- Executive Overview: KPI cards, trends, distributions and cohort breakdowns.
- OLAP Explorer: four cubes, slice and dice filters, row and column axes, drill down panels.
- Insights: generated findings backed by aggregation evidence.
- Schema and Bus Matrix: grain declarations, relationships, physical model, lineage and SCD2 detail.
- ETL Pipeline: architecture flow, step execution, run history and run detail.
- Data Quality: validation suite, score history, rejected record analysis.
- Student 360: directory with SCD2 history, exam results and attendance per semester.
- SQL Workbench: read only query editor with a library of business questions.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | service and last run status |
| GET | `/api/overview` | KPI, trend and breakdown payload |
| GET | `/api/schema` | physical model, bus matrix, grain declarations |
| GET | `/api/lineage` | source to staging to target mapping |
| GET | `/api/quality` | validation suite, rejects and run history |
| GET | `/api/etl/runs` | pipeline run history |
| GET | `/api/etl/runs/:id` | run detail with steps and checks |
| POST | `/api/etl/run` | execute the pipeline |
| POST | `/api/warehouse/rebuild` | regenerate source and reload warehouse |
| GET | `/api/cubes` | cube metadata |
| POST | `/api/cubes/query` | slice, dice and pivot a cube |
| GET | `/api/cubes/:key/drill` | drill down to the next level |
| GET | `/api/students` | student directory with filters |
| GET | `/api/students/:code` | student 360 payload |
| POST | `/api/sql` | read only SQL execution |
| GET | `/api/sample-queries` | business question library |
