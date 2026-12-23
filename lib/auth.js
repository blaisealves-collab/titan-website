const crypto = require('crypto'), { get, run, meta } = require('./db.js');
const DAY = 864e5, sha = s => crypto.createHash('sha256').update(s).digest('hex');
const hash = pw => { const salt = crypto.randomBytes(16); return salt.toString('hex') + ':' + crypto.scryptSync(pw, salt, 64).toString('hex'); };
const check = (pw, h) => { if (!h) return false; const [s, k] = h.split(':'); return crypto.timingSafeEqual(crypto.scryptSync(String(pw), Buffer.from(s, 'hex'), 64), Buffer.from(k, 'hex')); };
const MIN = 10;
// ADMIN_PASSWORD sets the first password. Changing it on the host later resets the password, which is how you recover access.
const env = process.env.ADMIN_PASSWORD || '';
if (env && env.length < MIN) console.warn('ADMIN_PASSWORD must be at least ' + MIN + ' characters. Dashboard sign-in is off.');
else if (env && !check(env, meta.get('envpw'))) { meta.set('envpw', hash(env)); meta.set('pw', hash(env)); run('DELETE FROM sessions'); }
const cookie = (v, age) => `titan=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}` + (/^https:/.test(process.env.PUBLIC_URL || '') ? '; Secure' : '');
const token = req => /(?:^|;\s*)titan=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
module.exports = {
  ready: () => !!meta.get('pw'),
  verify: pw => check(pw, meta.get('pw')),
  login() { const t = crypto.randomBytes(32).toString('hex'); run('DELETE FROM sessions WHERE expires<?', Date.now()); run('INSERT INTO sessions VALUES(?,?)', sha(t), Date.now() + 14 * DAY); return cookie(t, 14 * 86400); },
  logout(req) { const t = token(req); if (t) run('DELETE FROM sessions WHERE hash=?', sha(t)); return cookie('', 0); },
  user: req => { const t = token(req); return !!t && !!get('SELECT 1 x FROM sessions WHERE hash=? AND expires>?', sha(t), Date.now()); },
  change(pw) { if (String(pw).length < MIN) throw new Error('Use at least ' + MIN + ' characters'); meta.set('pw', hash(String(pw))); run('DELETE FROM sessions'); }
};
