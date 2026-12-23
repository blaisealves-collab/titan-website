const { DatabaseSync } = require('node:sqlite');
const fs = require('fs'), path = require('path');
const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(path.join(DIR, 'uploads'), { recursive: true });
const db = new DatabaseSync(path.join(DIR, 'titan.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS content(key TEXT PRIMARY KEY, value TEXT NOT NULL, updated INTEGER);
CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY, token TEXT UNIQUE, created INTEGER, name TEXT, phone TEXT, email TEXT, program TEXT, who TEXT, contact_time TEXT, message TEXT,
  consent INTEGER, consent_text TEXT, status TEXT DEFAULT 'New', trial_date TEXT DEFAULT '', trial_time TEXT DEFAULT '', trial_class TEXT DEFAULT '', reminded INTEGER DEFAULT 0, notes TEXT DEFAULT '', source TEXT DEFAULT '', campaign TEXT DEFAULT '', page TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, lead INTEGER, created INTEGER, dir TEXT, phone TEXT, body TEXT, status TEXT, sid TEXT);
CREATE TABLE IF NOT EXISTS optouts(phone TEXT PRIMARY KEY, created INTEGER);
CREATE TABLE IF NOT EXISTS hits(created INTEGER, type TEXT, path TEXT, source TEXT, campaign TEXT, visit TEXT);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, expires INTEGER);
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT);
CREATE INDEX IF NOT EXISTS hits_c ON hits(created); CREATE INDEX IF NOT EXISTS leads_p ON leads(phone); CREATE INDEX IF NOT EXISTS msg_l ON messages(lead);`);
const cache = new Map();
const q = sql => { if (!cache.has(sql)) cache.set(sql, db.prepare(sql)); return cache.get(sql); };
const defaults = require('./defaults.js');
for (const [k, v] of Object.entries(defaults)) q('INSERT OR IGNORE INTO content VALUES(?,?,?)').run(k, JSON.stringify(v), Date.now());
let C;
const load = () => { C = Object.fromEntries(q('SELECT key,value FROM content').all().map(r => [r.key, JSON.parse(r.value)])); for (const k in defaults) if (!Array.isArray(defaults[k])) C[k] = { ...defaults[k], ...C[k] }; };
load();
module.exports = {
  DIR, db, all: (s, ...a) => q(s).all(...a), get: (s, ...a) => q(s).get(...a), run: (s, ...a) => q(s).run(...a),
  content: () => C,
  save(key, value) { q('INSERT INTO content VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated=excluded.updated').run(key, JSON.stringify(value), Date.now()); load(); },
  meta: { get: k => q('SELECT value FROM meta WHERE key=?').get(k)?.value, set: (k, v) => q('INSERT OR REPLACE INTO meta VALUES(?,?)').run(k, v) }
};
