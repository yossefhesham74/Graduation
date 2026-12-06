const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'warehouse.sqlite');
const SCHEMA_FILE = path.join(__dirname, 'schema.sql');

let database = null;

async function open() {
  if (database) return database;
  const SQL = await initSqlJs();
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  database = fs.existsSync(DB_FILE)
    ? new SQL.Database(new Uint8Array(fs.readFileSync(DB_FILE)))
    : new SQL.Database();
  database.run(fs.readFileSync(SCHEMA_FILE, 'utf8'));
  return database;
}

function db() {
  if (!database) throw new Error('database not opened');
  return database;
}

function query(sql, params = []) {
  const stmt = db().prepare(sql);
  if (params && params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function one(sql, params = []) {
  const rows = query(sql, params);
  return rows.length ? rows[0] : null;
}

function run(sql, params = []) {
  db().run(sql, params);
}

function scalar(sql, params = []) {
  const row = one(sql, params);
  if (!row) return null;
  return Object.values(row)[0];
}

function transaction(fn) {
  db().run('BEGIN');
  try {
    const result = fn();
    db().run('COMMIT');
    return result;
  } catch (err) {
    db().run('ROLLBACK');
    throw err;
  }
}

function save() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, Buffer.from(db().export()));
}

function insertRows(table, columns, rows, chunkSize = 250) {
  if (!rows.length) return;
  const placeholders = `(${columns.map(() => '?').join(',')})`;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const sql = `INSERT INTO ${table} (${columns.join(',')}) VALUES ${chunk
      .map(() => placeholders)
      .join(',')}`;
    const values = [];
    for (const row of chunk) {
      for (const column of columns) values.push(row[column] === undefined ? null : row[column]);
    }
    db().run(sql, values);
  }
}

function setMeta(key, value) {
  db().run('INSERT OR REPLACE INTO meta_state (key, value) VALUES (?, ?)', [key, String(value)]);
}

function getMeta(key) {
  const row = one('SELECT value FROM meta_state WHERE key = ?', [key]);
  return row ? row.value : null;
}

module.exports = { open, db, query, one, run, scalar, transaction, save, insertRows, setMeta, getMeta, DB_FILE };
