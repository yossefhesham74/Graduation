const db = require('../server/db');
const seed = require('../server/seed');
const etl = require('../server/etl');

(async () => {
  await db.open();
  const source = await seed.generate(true);
  console.log(`source layer generated: ${source.sourceRows} rows including ${source.students} students`);
  const result = etl.run('Rebuild');
  console.log(`warehouse rebuilt: ${result.rowsLoaded} fact rows, quality ${result.qualityScore}%`);
})();
