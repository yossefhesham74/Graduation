const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const seed = require('./seed');
const etl = require('./etl');
const olap = require('./olap');
const analytics = require('./analytics');

const app = express();
const PORT = Number(process.env.PORT) || 4321;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

function wrap(handler) {
  return (req, res) => {
    try {
      const data = handler(req, res);
      if (data !== undefined) res.json(data);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  };
}

app.get('/api/health', wrap(() => {
  const lastRun = db.one('SELECT * FROM etl_run ORDER BY run_id DESC LIMIT 1');
  return {
    status: 'ok',
    warehouse: 'University Analytics Data Warehouse',
    engine: 'Star schema',
    seeded: db.getMeta('seeded') === '1',
    lastEtlAt: db.getMeta('last_etl_at'),
    lastRun,
    uptimeSeconds: Math.round(process.uptime()),
  };
}));

app.get('/api/overview', wrap(() => analytics.overview()));
app.get('/api/insights', wrap(() => analytics.insights()));
app.get('/api/schema', wrap(() => analytics.schema()));
app.get('/api/lineage', wrap(() => analytics.lineage()));
app.get('/api/quality', wrap(() => analytics.dataQuality()));
app.get('/api/quality/rejects/:table', wrap((req) => analytics.rejectedSamples(req.params.table)));
app.get('/api/etl/runs', wrap(() => analytics.etlRuns()));
app.get('/api/etl/runs/:id', wrap((req) => analytics.etlRunDetail(Number(req.params.id))));

app.post('/api/etl/run', wrap((req) => {
  const result = etl.run(req.body && req.body.source ? req.body.source : 'Control Panel');
  return { ...result, message: 'pipeline completed' };
}));

app.post('/api/warehouse/rebuild', wrap(() => {
  seed.generate(true);
  const result = etl.run('Rebuild');
  return { ...result, message: 'warehouse rebuilt from source' };
}));

app.get('/api/cubes', wrap(() => olap.cubeInfo()));
app.get('/api/cubes/filters', wrap(() => olap.filterMembers()));
app.get('/api/cubes/:key/members/:dimension', wrap((req) => olap.members(req.params.key, req.params.dimension, req.query.search || '')));
app.get('/api/cubes/:key/drill', wrap((req) => olap.drill(req.params.key, req.query.from, req.query.dimension, req.query.level)));
app.post('/api/cubes/query', wrap((req) => olap.query(req.body || {})));

app.get('/api/analytics/:section', wrap((req) => {
  const section = req.params.section;
  const map = {
    courses: () => analytics.courseHealth(),
    instructors: () => analytics.instructorPerformance(),
    atRisk: () => analytics.atRiskStudents(25),
    trend: () => analytics.trend(),
    departments: () => analytics.departmentPerformance(),
    graduation: () => analytics.graduationOutcomes(),
    attendance: () => analytics.attendanceVsScore(),
    grades: () => analytics.gradeDistribution(),
  };
  if (!map[section]) throw new Error('unknown analytics section');
  return { section, rows: map[section]() };
}));

app.get('/api/students', wrap((req) => analytics.students({
  search: req.query.search || '',
  department: req.query.department || 'ALL',
  level: req.query.level || 'ALL',
  page: Number(req.query.page) || 1,
  size: Number(req.query.size) || 20,
})));

app.get('/api/students/:code', wrap((req) => {
  const history = analytics.studentHistory(req.params.code);
  if (!history) throw new Error('student not found');
  return history;
}));

app.get('/api/reference', wrap(() => ({ departments: analytics.departments(), terms: analytics.terms() })));

app.post('/api/sql', wrap((req) => analytics.readOnlyQuery(req.body && req.body.sql, Number(req.body && req.body.limit) || 200)));

app.get('/api/sample-queries', wrap(() => {
  const file = path.join(__dirname, 'queries.json');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}));

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'endpoint not found' });
  return res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.use((error, req, res, next) => {
  res.status(500).json({ error: error.message });
});

async function bootstrap() {
  await db.open();
  const result = await seed.generate(false);
  const lastRun = db.one('SELECT * FROM etl_run ORDER BY run_id DESC LIMIT 1');
  if (!lastRun) {
    etl.run('Bootstrap');
  }
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`University Analytics DW running on http://localhost:${PORT}`);
    if (result.seeded) console.log(`source layer generated: ${result.sourceRows} rows`);
  });
}

bootstrap().catch((error) => {
  console.error('startup failed', error);
  process.exit(1);
});
