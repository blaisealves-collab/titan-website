const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
if (fs.existsSync(path.join(__dirname, '.env'))) process.loadEnvFile(path.join(__dirname, '.env'));
const { DIR, db, all, get, run, content, save } = require('./lib/db.js');
const auth = require('./lib/auth.js'), N = require('./lib/notify.js'), V = require('./lib/views.js'), schema = require('./lib/schema.js'), S = require('./public/shared.js'), QR = require('./lib/qr/index.js');
const E = process.env, BASE = (E.PUBLIC_URL || '').replace(/\/$/, ''), PUB = path.join(__dirname, 'public'), UP = path.join(DIR, 'uploads');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
class Fail extends Error { constructor(code, msg) { super(msg); this.code = code; } }

/* Rate limits, kept in memory */
const hits = new Map();
function limit(key, max, ms, msg = 'Too many tries. Please wait a while.') {
  const t = Date.now(), l = (hits.get(key) || []).filter(x => t - x < ms);
  if (l.length >= max) throw new Fail(429, msg);
  l.push(t); hits.set(key, l);
  if (hits.size > 20000) hits.clear();
}
const ip = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim();
const read = (req, max) => new Promise((ok, no) => { const b = []; let n = 0; req.on('data', d => { n += d.length; if (n > max) { no(new Fail(413, 'That is too large')); req.destroy(); } else b.push(d); }); req.on('end', () => ok(Buffer.concat(b))); req.on('error', no); });
const json = async req => { try { const v = JSON.parse((await read(req, 5e5)).toString() || '{}'); if (v && typeof v === 'object') return v; } catch (e) { if (e.code) throw e; } throw new Fail(400, 'Bad request'); };
const same = req => { try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; } };

/* Live Google reviews (optional). Held in memory for an hour at most. */
let g = { t: 0, v: null };
function google() {
  const id = content().tracking.placeId;
  if (!id || !E.GOOGLE_MAPS_API_KEY) return null;
  if (Date.now() - g.t > 36e5) {
    g = { t: Date.now(), v: g.t && Date.now() - g.t < 72e5 ? g.v : null };
    fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(id), { headers: { 'X-Goog-Api-Key': E.GOOGLE_MAPS_API_KEY, 'X-Goog-FieldMask': 'rating,userRatingCount,reviews,googleMapsUri' }, signal: AbortSignal.timeout(8000) })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error?.message || r.status); g.v = { rating: d.rating, count: d.userRatingCount, url: d.googleMapsUri, reviews: (d.reviews || []).map(x => ({ name: x.authorAttribution?.displayName || 'Google user', url: /^https:/.test(x.authorAttribution?.uri || '') ? x.authorAttribution.uri : '', text: x.text?.text || '', rating: x.rating, when: x.relativePublishTimeDescription || '', photo: /^https:\/\/lh\d\.googleusercontent\.com\//.test(x.authorAttribution?.photoUri || '') ? x.authorAttribution.photoUri : '' })).filter(x => x.text) }; })
      .catch(e => console.error('Google reviews:', e.message));
  }
  return g.v;
}

/* Public API */
const attrib = b => ['source', 'campaign', 'page'].map(k => String(b[k] || '').replace(/[^\w ./&=?+-]/g, '').slice(0, 80));
async function lead(req) {
  const b = await json(req), C = content();
  if (b.website) return { token: 'x' };
  const name = S.cleanName(b.name), phone = S.cleanPhone(b.phone), email = String(b.email || '').trim();
  if (name.length < 2) throw new Fail(400, 'Please enter your name.');
  if (!phone) throw new Fail(400, 'Please enter a 10-digit US mobile number.');
  if (email && !S.isEmail(email)) throw new Fail(400, 'Please check your email address.');
  const again = `We already have your request. Call or text ${C.site.phone} if anything changed.`;
  limit('lead' + ip(req), 8, 36e5, again); limit('ph' + phone, 3, 864e5, again); limit('leads', 300, 864e5, 'Please call or text ' + C.site.phone);
  const [source, campaign, page] = attrib(b), token = crypto.randomBytes(18).toString('base64url'), consent = b.consent === true;
  const id = run('INSERT INTO leads(token,created,name,phone,email,program,who,contact_time,message,consent,consent_text,source,campaign,page) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    token, Date.now(), name, phone, email, S.program(C, b.program) ? b.program : '', b.program === 'child' || S.program(C, b.program)?.who === 'kids' ? 'Child' : 'Adult', S.TIMES.includes(b.time) ? b.time : 'Any time', String(b.message || '').slice(0, 1000), consent ? 1 : 0, consent ? V.CONSENT : '', source, campaign, page).lastInsertRowid;
  const l = get('SELECT * FROM leads WHERE id=?', id);
  // The lead is already saved, so texts and alerts happen in the background and can never lose it.
  N.auto('welcome', l).then(() => N.owner('New lead: ' + name, `${S.prettyPhone(phone)}\n${email ? email + '\n' : ''}${l.who}, ${S.program(C, l.program)?.name || 'needs help choosing'}\n${consent ? 'OK to text' : 'Did not agree to texts, please call'}${campaign ? '\nCampaign: ' + campaign : ''}${l.message ? '\n' + l.message : ''}\n${BASE}/admin`, email)).catch(e => console.error(e));
  return { token };
}
async function trial(req) {
  const b = await json(req), C = content(); limit('trial' + ip(req), 20, 36e5);
  const l = get('SELECT * FROM leads WHERE token=? AND created>?', String(b.token || ''), Date.now() - 30 * 864e5), c = S.findClass(C, b.key), n = S.now();
  if (!l) throw new Fail(404, 'Please fill in the free trial form first.');
  if (!c || S.minutesUntil(c.iso, c.start, n) < 0 || c.iso > S.addDays(n.iso, 60)) throw new Fail(400, 'That class is no longer available. Please pick another.');
  if (l.trial_date === c.iso && l.trial_time === c.start) return { ok: true };
  run("UPDATE leads SET trial_date=?,trial_time=?,trial_class=?,reminded=0,status=CASE WHEN status IN ('New','Contacted','Lost') THEN 'Trial Scheduled' ELSE status END WHERE id=?", c.iso, c.start, c.title, l.id);
  const f = get('SELECT * FROM leads WHERE id=?', l.id);
  N.auto('trial', f).then(() => N.owner('Trial booked: ' + l.name, `${c.title}, ${S.when(c)}\n${S.prettyPhone(l.phone)}\n${BASE}/admin`, l.email)).catch(e => console.error(e));
  return { ok: true };
}
async function chat(req) {
  const b = await json(req);
  limit('chat' + ip(req), 40, 36e5);
  const m = (Array.isArray(b.messages) ? b.messages : []).slice(-15).map(x => ({ role: x?.role === 'assistant' ? 'assistant' : 'user', content: String(x?.content || '').slice(0, 1500) }));
  while (m.length && m[0].role !== 'user') m.shift();
  if (!m.length || m.at(-1).role !== 'user' || m.some(x => !x.content.trim())) throw new Fail(400, 'No question received');
  const basic = () => S.basicAnswer(content(), m.at(-1).content);
  if (!E.ANTHROPIC_API_KEY) return basic();
  try { limit('chats', +E.CHAT_DAILY_LIMIT || 1000, 864e5); } catch { return basic(); }
  try {
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': E.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: E.CHAT_MODEL || 'claude-haiku-5-5', max_tokens: 1200, system: S.brief(content()), messages: m }), signal: AbortSignal.timeout(30000) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || r.status);
  const a = S.parseReply(content(), d.content.filter(x => x.type === 'text').map(x => x.text).join(''));
  return a.text || a.links.length || a.contact ? a : basic();
  } catch (e) { console.error('Chat:', e.message); return basic(); }
}
const TRACK = ['view', 'phone_click', 'text_click', 'directions', 'chat_open', 'form_start', 'lead', 'trial_booked'];
async function track(req) {
  const b = await json(req);
  if (!TRACK.includes(b.type) || !/^[\w-]{8,40}$/.test(b.visit || '') || /bot|crawl|spider|preview/i.test(req.headers['user-agent'] || '')) return {};
  limit('hit' + ip(req), 300, 36e5);
  const [source, campaign, page] = attrib(b);
  run('INSERT INTO hits VALUES(?,?,?,?,?,?)', Date.now(), b.type, page, source, campaign, b.visit); return {};
}

/* Dashboard API */
const pub = l => { const { token, ...x } = l; return { ...x, optedOut: N.optedOut(l.phone) }; };
function stats(days) {
  const from = Date.now() - days * 864e5, n1 = (s, ...a) => get(s, ...a).n;
  const visits = n1("SELECT COUNT(DISTINCT visit) n FROM hits WHERE type='view' AND created>?", from), L = all('SELECT * FROM leads WHERE created>?', from);
  const count = f => L.reduce((m, l) => { const k = f(l); m[k] = (m[k] || 0) + 1; return m; }, {});
  const ev = Object.fromEntries(all('SELECT type,COUNT(DISTINCT visit) n FROM hits WHERE created>? GROUP BY type', from).map(r => [r.type, r.n]));
  const cv = Object.fromEntries(all("SELECT campaign k,COUNT(DISTINCT visit) n FROM hits WHERE type='view' AND campaign<>'' AND created>? GROUP BY campaign", from).map(r => [r.k, r.n]));
  const sv = Object.fromEntries(all("SELECT source k,COUNT(DISTINCT visit) n FROM hits WHERE type='view' AND created>? GROUP BY source ORDER BY n DESC LIMIT 12", from).map(r => [r.k || 'direct', r.n]));
  const group = (seen, f) => [...new Set([...Object.keys(seen), ...L.map(f)])].filter(Boolean).map(k => { const x = L.filter(l => f(l) === k); return { name: k, visits: seen[k] || 0, leads: x.length, trials: x.filter(l => l.trial_date).length, enrolled: x.filter(l => l.status === 'Enrolled').length }; }).sort((a, b) => b.leads - a.leads || b.visits - a.visits);
  const today = S.now().iso, span = Math.min(days, 30), by = count(l => S.now(new Date(l.created)).iso);
  return { days, visits, leads: L.length, trials: L.filter(l => l.trial_date).length, enrolled: L.filter(l => l.status === 'Enrolled').length, events: ev, status: count(l => l.status), program: count(l => S.program(content(), l.program)?.name || 'Undecided'), campaigns: group(cv, l => l.campaign), sources: group(sv, l => l.source || 'direct'), daily: Array.from({ length: span }, (_, i) => { const d = S.addDays(today, i - span + 1); return [d, by[d] || 0]; }) };
}
const integrations = () => ({ twilio: N.smsReady(), email: N.emailReady(), chat: !!E.ANTHROPIC_API_KEY, google: !!(E.GOOGLE_MAPS_API_KEY && content().tracking.placeId), ga4: !!content().tracking.ga4, publicUrl: /^https:/.test(BASE) });
const csv = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
async function admin(req, res, p, url) {
  if (p === '/login' && req.method === 'POST') {
    const b = await json(req); if (!auth.ready()) throw new Fail(503, 'Set ADMIN_PASSWORD on your host first (10 or more characters).');
    limit('login' + ip(req), 8, 9e5); limit('logins', 60, 36e5);
    if (!auth.verify(b.password || '')) throw new Fail(401, 'That password is not right.');
    res.setHeader('set-cookie', auth.login()); return { ok: true };
  }
  if (!auth.user(req)) throw new Fail(401, 'Please sign in.');
  const m = req.method, id = +(/^\/leads\/(\d+)/.exec(p)?.[1] || 0);
  if (m === 'GET') {
    if (p === '/state') return { content: content(), schema: { lists: schema.lists, singles: schema.singles, spots: schema.spots }, leads: all('SELECT * FROM leads ORDER BY id DESC LIMIT 5000').map(pub), stats: stats(30), integrations: integrations(), base: BASE || 'http://' + req.headers.host };
    if (p === '/leads') return { leads: all('SELECT * FROM leads ORDER BY id DESC LIMIT 5000').map(pub) };
    if (p === '/stats') return stats(Math.min(365, Math.max(1, +url.searchParams.get('days') || 30)));
    if (id && p.endsWith('/messages')) { const l = get('SELECT phone FROM leads WHERE id=?', id); return { messages: l ? all('SELECT created,dir,body,status FROM messages WHERE phone=? ORDER BY id', l.phone) : [] }; }
    if (p === '/leads.csv') {
      const cols = ['id', 'created', 'name', 'phone', 'email', 'who', 'program', 'contact_time', 'status', 'trial_date', 'trial_time', 'trial_class', 'consent', 'source', 'campaign', 'page', 'message', 'notes'];
      const rows = all('SELECT * FROM leads ORDER BY id DESC').map(l => cols.map(c => csv(c === 'created' ? new Date(l.created).toLocaleString('en-US', { timeZone: S.TZ }) : c === 'consent' ? (l.consent ? 'yes' : 'no') : c === 'phone' ? S.prettyPhone(l.phone) : l[c])).join(','));
      res.setHeader('content-type', 'text/csv; charset=utf-8'); res.setHeader('content-disposition', `attachment; filename="titan-leads-${S.now().iso}.csv"`); res.end('\ufeff' + [cols.join(','), ...rows].join('\r\n')); return;
    }
    if (p === '/backup') {
      const f = path.join(DIR, 'backup-' + crypto.randomBytes(6).toString('hex') + '.db'); db.prepare('VACUUM INTO ?').run(f);
      const d = fs.readFileSync(f); fs.unlinkSync(f); res.setHeader('content-type', 'application/octet-stream'); res.setHeader('content-disposition', `attachment; filename="titan-backup-${S.now().iso}.db"`); res.end(d); return;
    }
    if (p === '/qr') {
      const c = content().campaigns.find(x => x.slug === url.searchParams.get('code')); if (!c) throw new Fail(404, 'Save the campaign first.');
      res.setHeader('content-type', 'image/svg+xml'); res.setHeader('content-disposition', `attachment; filename="titan-qr-${c.slug}.svg"`); res.end(qr((BASE || 'http://' + req.headers.host) + '/go/' + c.slug)); return;
    }
  }
  if (m === 'POST') {
    if (p === '/logout') { res.setHeader('set-cookie', auth.logout(req)); return { ok: true }; }
    if (p === '/upload') {
      const d = await read(req, 12e6), h = d.subarray(0, 12), ext = h[0] === 0xff && h[1] === 0xd8 ? '.jpg' : h.subarray(1, 4).toString() === 'PNG' ? '.png' : h.subarray(0, 4).toString() === 'RIFF' && h.subarray(8, 12).toString() === 'WEBP' ? '.webp' : '';
      if (!ext) throw new Fail(400, 'Please upload a JPG, PNG or WebP photo.');
      const f = crypto.randomBytes(9).toString('hex') + ext; fs.writeFileSync(path.join(UP, f), d); return { url: '/uploads/' + f };
    }
    const b = await json(req);
    if (p === '/password') { if (!auth.verify(b.current || '')) throw new Fail(400, 'Your current password is not right.'); try { auth.change(b.next); } catch (e) { throw new Fail(400, e.message); } res.setHeader('set-cookie', auth.login()); return { ok: true }; }
    if (p === '/test') { const a = content().notify, t = 'This is a test from your Titan website. Alerts are working.'; return b.kind === 'email' ? N.email('Titan website test', t) : a.phone ? N.sms(a.phone, 'Titan MMA: ' + t) : { ok: false, error: 'Add your mobile number and save first' }; }
    if (id && p.endsWith('/text')) { const l = get('SELECT * FROM leads WHERE id=?', id); if (!l) throw new Fail(404, 'Lead not found'); if (!l.consent) throw new Fail(400, 'This person did not agree to texts. Please call instead.'); return N.sms(l.phone, String(b.body || '').trim().slice(0, 1000), id); }
  }
  if (m === 'PUT' && p.startsWith('/content/')) { const k = p.slice(9); let v; try { v = schema.check(k, (await json(req)).value, content()); } catch (e) { throw e instanceof Fail ? e : new Fail(400, e.message); } save(k, v); return { value: v }; }
  if (id && m === 'PATCH') {
    const b = await json(req), l = get('SELECT * FROM leads WHERE id=?', id); if (!l) throw new Fail(404, 'Lead not found');
    if (b.status && !S.STATUSES.includes(b.status)) throw new Fail(400, 'Unknown status');
    if (b.trial_date && (!S.isDate(b.trial_date) || !/^\d\d:\d\d$/.test(b.trial_time || ''))) throw new Fail(400, 'Enter both a date and a time');
    const moved = 'trial_date' in b && (b.trial_date !== l.trial_date || b.trial_time !== l.trial_time);
    run('UPDATE leads SET status=?,notes=?,trial_date=?,trial_time=?,trial_class=?,reminded=? WHERE id=?', b.status || l.status, 'notes' in b ? String(b.notes).slice(0, 5000) : l.notes, 'trial_date' in b ? b.trial_date : l.trial_date, 'trial_date' in b ? (b.trial_date ? b.trial_time : '') : l.trial_time, 'trial_class' in b ? String(b.trial_class).slice(0, 100) : l.trial_class, moved ? 0 : l.reminded, id);
    return { lead: pub(get('SELECT * FROM leads WHERE id=?', id)) };
  }
  if (id && m === 'DELETE') { const l = get('SELECT phone FROM leads WHERE id=?', id); run('DELETE FROM leads WHERE id=?', id); if (l && !get('SELECT 1 x FROM leads WHERE phone=?', l.phone)) run('DELETE FROM messages WHERE phone=?', l.phone); return { ok: true }; }
  throw new Fail(404, 'Not found');
}
function qr(text) {
  const q = new QR(-1, 0); q.addData(text); q.make(); const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 8} ${n + 8}" width="1200" height="1200" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path d="${d}"/></svg>`;
}

/* Pages */
const MOVED = { '/gallery': '/about', '/about-us': '/about', '/contact-us': '/contact', '/home': '/', '/index.html': '/', '/program': '/programs', '/programs/adults': '/programs' };
function route(p) {
  const C = content(), x = { google: google() }, P = V.pages, one = { '/': 'home', '/programs': 'programs', '/schedule': 'schedule', '/about': 'about', '/events': 'events', '/new-members': 'newMembers', '/contact': 'contact', '/free-trial': 'freeTrial', '/thank-you': 'thanks', '/privacy': 'privacy' }[p];
  if (one) return P[one](C, x);
  const [, dir, slug] = /^\/(programs|go)\/([a-z0-9-]+)$/.exec(p) || [];
  if (dir === 'programs') { const v = S.program(C, slug); if (v) return P.program(C, x, v); }
  if (dir === 'go') { const c = C.campaigns.find(c => c.slug === slug); if (c) return P.campaign(C, x, c); }
}
function send(req, res, code, type, body, cache = 'no-cache') {
  body = Buffer.from(body); res.statusCode = code; res.setHeader('content-type', type); res.setHeader('cache-control', cache); res.setHeader('vary', 'Accept-Encoding');
  const tag = '"' + crypto.createHash('sha1').update(body).digest('base64url').slice(0, 16) + '"'; res.setHeader('etag', tag);
  if (code === 200 && req.headers['if-none-match'] === tag) { res.statusCode = 304; return res.end(); }
  if (/text|javascript|json|xml|svg/.test(type) && body.length > 900) { const a = req.headers['accept-encoding'] || ''; if (/\bbr\b/.test(a)) { body = zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }); res.setHeader('content-encoding', 'br'); } else if (/gzip/.test(a)) { body = zlib.gzipSync(body); res.setHeader('content-encoding', 'gzip'); } }
  res.end(req.method === 'HEAD' ? undefined : body);
}
const CSP = "default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.googleusercontent.com https://*.google-analytics.com https://*.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; frame-src https://www.google.com https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'";
const api = { '/api/lead': lead, '/api/trial': trial, '/api/chat': chat, '/api/track': track };

const server = http.createServer(async (req, res) => {
  res.setHeader('content-security-policy', CSP); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
  if (BASE.startsWith('https:')) res.setHeader('strict-transport-security', 'max-age=31536000');
  const out = (code, o) => { if (res.headersSent) return; res.statusCode = code; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(o)); };
  try {
    const url = new URL(req.url, 'http://x'); let p = url.pathname;
    if (p === '/healthz') return out(200, { ok: !!get('SELECT 1 x') });
    if (p.startsWith('/api/twilio/')) {
      if (req.method !== 'POST') throw new Fail(405, 'POST only');
      const b = Object.fromEntries(new URLSearchParams((await read(req, 1e5)).toString())); if (!N.signed(req, p, b)) throw new Fail(403, 'Bad signature');
      if (p.endsWith('/inbound')) await N.inbound(b); else if (b.MessageSid) run('UPDATE messages SET status=? WHERE sid=?', b.MessageStatus + (b.ErrorCode ? ' (error ' + b.ErrorCode + ')' : ''), b.MessageSid);
      res.setHeader('content-type', 'text/xml'); return res.end('<Response/>');
    }
    if (p.startsWith('/api/')) {
      if (req.method !== 'GET' && !same(req)) throw new Fail(403, 'Requests must come from this website');
      if (p.startsWith('/api/admin/')) { res.setHeader('cache-control', 'no-store'); const r = await admin(req, res, p.slice(10), url); return r && out(200, r); }
      if (!api[p] || req.method !== 'POST') throw new Fail(404, 'Not found');
      return out(200, await api[p](req));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw new Fail(405, 'Not allowed');
    if (p === '/admin') { res.setHeader('x-robots-tag', 'noindex'); return send(req, res, 200, TYPES['.html'], fs.readFileSync(path.join(PUB, 'admin.html'))); }
    if (p === '/robots.txt') return send(req, res, 200, 'text/plain', `User-agent: *\nDisallow: /admin\nDisallow: /api/\n${BASE ? `Sitemap: ${BASE}/sitemap.xml\n` : ''}`);
    if (p === '/sitemap.xml') return send(req, res, 200, 'application/xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/programs', ...content().programs.filter(x => x.visible).map(x => '/programs/' + x.slug), '/schedule', '/free-trial', '/new-members', '/about', ...(content().events.some(e => e.date >= S.now().iso) ? ['/events'] : []), '/contact', '/privacy'].map(u => `<url><loc>${S.esc(BASE + u)}</loc></url>`).join('')}</urlset>`);
    const file = /^\/(?:(?:img|fonts)\/)?[\w-]+\.(?:css|js|jpg|png|webp|woff)$/.test(p) ? path.join(PUB, p) : /^\/uploads\/[\w-]+\.(?:jpg|png|webp)$/.test(p) ? path.join(UP, path.basename(p)) : '';
    if (file) { if (!fs.existsSync(file)) throw new Fail(404, 'Not found'); return send(req, res, 200, TYPES[path.extname(file)], fs.readFileSync(file), url.search || /fonts|uploads/.test(p) ? 'public, max-age=31536000, immutable' : 'public, max-age=86400'); }
    if (p.length > 1 && p.endsWith('/')) p = p.replace(/\/+$/, '') || '/';
    if (MOVED[p] || p !== url.pathname) { res.statusCode = 301; res.setHeader('location', (MOVED[p] || p) + url.search); return res.end(); }
    const page = route(p);
    send(req, res, page ? 200 : 404, TYPES['.html'], V.page(content(), page || V.pages.missing(content())));
  } catch (e) {
    if (!(e instanceof Fail)) console.error(e);
    out(e instanceof Fail ? e.code : 500, { error: e instanceof Fail ? e.message : 'Something went wrong. Please try again.' });
  }
});
if (require.main === module) {
  server.listen(E.PORT || 3000, () => console.log(`Titan MMA is running at ${BASE || 'http://localhost:' + (E.PORT || 3000)}`));
  google(); // so the first visitor already sees live reviews
  setInterval(() => N.reminders().catch(e => console.error(e)), 3e5);
  setInterval(() => run('DELETE FROM hits WHERE created<?', Date.now() - 400 * 864e5), 864e5);
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => { db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); });
}
module.exports = { server, qr, google };
