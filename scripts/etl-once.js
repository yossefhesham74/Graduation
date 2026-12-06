const db = require('../server/db');
const etl = require('../server/etl');

(async () => {
  await db.open();
  const result = etl.run('CLI');
  console.log(`run ${result.runId} succeeded in ${result.duration}ms`);
  console.log(`source rows: ${result.rowsIn} | warehouse rows: ${result.rowsLoaded} | rejected: ${result.rowsRejected} | quality: ${result.qualityScore}%`);
  result.steps.forEach((step) => {
    console.log(`  ${step.step_no}. ${step.step_name.padEnd(46)} in ${String(step.rows_in).padStart(7)} out ${String(step.rows_out).padStart(7)} rejected ${String(step.rows_rejected).padStart(4)} ${step.duration_ms}ms`);
  });
})();
