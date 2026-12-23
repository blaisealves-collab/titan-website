// End-to-end check of the server with stand-ins for Twilio, Resend and Anthropic. Run: npm test
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), assert = require('assert');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'titan-')), PW = 'correct horse battery';
Object.assign(process.env, { DATA_DIR: dir, PUBLIC_URL: 'https://titan.test', ADMIN_PASSWORD: PW, TWILIO_ACCOUNT_SID: 'AC1', TWILIO_AUTH_TOKEN: 'tok', TWILIO_FROM: '+17325550111', RESEND_API_KEY: 'r', ANTHROPIC_API_KEY: 'a', GOOGLE_MAPS_API_KEY: 'g' });
const real = fetch, sent = []; let fail = false;
global.fetch = async (u, o) => { u = String(u); if (u.startsWith('http://127')) return real(u, o); if (fail) throw new Error('service down'); sent.push({ u, body: String(o?.body) }); const d = u.includes('places.googleapis') ? { rating: 5, userRatingCount: 43, googleMapsUri: 'https://maps.google.com/?cid=1', reviews: [1, 2, 3, 4, 5].map(i => ({ rating: 5, text: { text: 'Test review <b>' + i }, relativePublishTimeDescription: 'a week ago', authorAttribution: { displayName: 'Tester ' + i, uri: 'https://www.google.com/maps/contrib/' + i, photoUri: 'https://lh3.googleusercontent.com/a/' + i } })) } : u.includes('anthropic') ? { content: [{ type: 'text', text: 'Yes.\n[[page:/schedule]]\n[[contact]]' }] } : { sid: 'SM' + sent.length }; return new Response(JSON.stringify(d), { status: 200 }); };
const { server } = require('../server.js'), DB = require('../lib/db.js'), N = require('../lib/notify.js'), S = require('../public/shared.js');
let base, cookie = '', n = 0; const ok = (c, m) => { assert(c, m); n++; }, wait = () => new Promise(r => setTimeout(r, 60));
const call = async (m, p, b, h = {}) => { const r = await fetch(base + p, { method: m, redirect: 'manual', headers: { origin: base, 'content-type': 'application/json', cookie, ...h }, body: b === undefined ? undefined : Buffer.isBuffer(b) ? b : typeof b === 'string' ? b : JSON.stringify(b) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { /* page */ } return { s: r.status, t, j, h: r.headers }; };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port;
  // Every page and every internal link and image
  const seen = new Set(), todo = ['/', '/go/kids', '/thank-you', '/events', '/privacy', '/admin'];
  while (todo.length) { const p = todo.pop().split(/[?#]/)[0]; if (!p || seen.has(p)) continue; seen.add(p); const r = await call('GET', p); ok(r.s === 200, p + ' gave ' + r.s); if (/html/.test(r.h.get('content-type'))) { for (const m of r.t.matchAll(/(?:href|src)="(\/[^"/][^"]*|\/)"/g)) todo.push(m[1]); for (const m of r.t.matchAll(/(\/img\/[\w-]+\.webp) \d+w/g)) todo.push(m[1]); if (p !== '/admin') { ok((r.t.match(/<h1/g) || []).length === 1, p + ' needs one h1'); ok(/<title>[^<]{10,}/.test(r.t), p + ' title'); for (const m of r.t.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]); ok(!r.t.includes('njtitanmma@gmail.com","phone"') && !r.t.includes('"notify"'), 'no private data in ' + p); } } }
  console.log('pages and assets:', seen.size);
  ok((await call('GET', '/nope')).s === 404, '404'); ok((await call('GET', '/about-us/')).h.get('location') === '/about', 'old links redirect'); ok((await call('GET', '/sitemap.xml')).t.includes('https://titan.test/programs/mma'), 'sitemap');
  for (const p of ['/../server.js', '/%2e%2e/server.js', '/uploads/..%2ftitan.db', '/data/titan.db', '/.env']) ok((await call('GET', p)).s === 404, 'blocked ' + p);
  // Live Google reviews
  const rv = (await call('GET', '/')).t; ok(rv.includes('5.0 on Google') && rv.includes('Read all 43 reviews') && (rv.match(/Tester \d/g) || []).length === 5 && !rv.includes('Test review <b>'), 'live Google reviews shown'); ok(sent.some(x => x.u.includes('ChIJc_VCMIrLw4kR46NguwSbkYM')), 'uses the Titan listing');
  // Lead form
  const L = { name: 'Sam Lee', phone: '(732) 555-0100', email: 'sam@example.com', who: 'child', program: 'tiny-titans', time: 'Evening', consent: true, source: 'qr code', campaign: 'kids', page: '/go/kids' };
  for (const [k, v] of [['name', ''], ['phone', '12'], ['email', 'x']]) ok((await call('POST', '/api/lead', { ...L, [k]: v })).s === 400, 'rejects bad ' + k);
  ok((await call('POST', '/api/lead', L, { origin: 'https://evil.test' })).s === 403, 'other sites blocked');
  const a = await call('POST', '/api/lead', L); ok(a.s === 200 && a.j.token, 'lead saved'); await wait();
  ok(sent.some(x => x.body.includes('To=%2B17325550100') && x.body.includes('Hi+Sam')), 'welcome text'); ok(sent.some(x => x.u.includes('resend') && x.body.includes('New lead: Sam Lee')), 'owner alert'); ok(sent.some(x => x.body.includes('To=%2B17327073325') && x.body.includes('New+lead')), 'owner text goes to the gym number'); ok(sent.some(x => x.u.includes('resend') && x.body.includes('njtitanmma@gmail.com')), 'owner email goes to the gym inbox');
  let c = sent.length; await call('POST', '/api/lead', { ...L, phone: '7325550101', consent: false }); await wait(); ok(!sent.slice(c).some(x => x.body.includes('17325550101') && x.u.includes('twilio')), 'no consent, no text');
  await call('POST', '/api/lead', { ...L, website: 'spam', phone: '7325550109' }); ok(!DB.get("SELECT 1 x FROM leads WHERE phone='+17325550109'"), 'bots ignored');
  fail = true; ok((await call('POST', '/api/lead', { ...L, phone: '7325550102' })).s === 200, 'lead kept when services are down'); await wait(); fail = false; ok(DB.get("SELECT status FROM messages WHERE phone='+17325550102'").status.startsWith('Failed'), 'failure recorded');
  // Trial booking and reminder
  const cls = S.upcoming(DB.content(), 14, x => x.program === 'tiny-titans')[2]; c = sent.length;
  ok((await call('POST', '/api/trial', { token: 'bad', key: cls.key })).s === 404, 'bad token'); ok((await call('POST', '/api/trial', { token: a.j.token, key: '2026-01-01_x' })).s === 400, 'bad class');
  ok((await call('POST', '/api/trial', { token: a.j.token, key: cls.key })).s === 200, 'trial booked'); await wait();
  const row = DB.get("SELECT * FROM leads WHERE phone='+17325550100'"); ok(row.status === 'Trial Scheduled' && row.trial_date === cls.iso, 'status moved'); ok(sent.slice(c).length === 3, 'confirmation, owner text and owner email');
  const before = new Date(cls.iso + 'T21:00:00Z').getTime() - 864e5; c = sent.length; await N.reminders(new Date(before)); await N.reminders(new Date(before)); ok(sent.length === c + 1 && sent.at(-1).body.includes('reminder'), 'one reminder only');
  // Opt-out through Twilio
  const hook = (b, good = true) => { const u = '/api/twilio/inbound', sig = crypto.createHmac('sha1', 'tok').update('https://titan.test' + u + Object.keys(b).sort().map(k => k + b[k]).join('')).digest('base64'); return call('POST', u, new URLSearchParams(b).toString(), { 'content-type': 'application/x-www-form-urlencoded', 'x-twilio-signature': good ? sig : 'no' }); };
  ok((await hook({ From: '+17325550100', Body: 'STOP' }, false)).s === 403, 'forged webhook blocked'); ok((await hook({ From: '+17325550100', Body: 'Stop' })).s === 200 && N.optedOut('+17325550100'), 'STOP honored');
  ok(!(await N.sms('+17325550100', 'x', row.id)).ok, 'no texts after STOP'); await hook({ From: '+17325550100', Body: 'START' }); ok(!N.optedOut('+17325550100'), 'START honored');
  // Chat and tracking
  const ch = await call('POST', '/api/chat', { messages: [{ role: 'user', content: 'hi' }] }); ok(ch.j.text === 'Yes.' && ch.j.contact && ch.j.links[0][0] === '/schedule', 'chat actions');
  fail = true; ok((await call('POST', '/api/chat', { messages: [{ role: 'user', content: 'How much is it?' }] })).j.text.includes('first class is free'), 'receptionist still answers when the AI is down'); fail = false;
  ok((await call('POST', '/api/lead', { ...L, phone: '7325550103', email: '', program: 'child' })).s === 200 && DB.get("SELECT who FROM leads WHERE phone='+17325550103'").who === 'Child', 'email is optional, child recorded');
  await call('POST', '/api/track', { type: 'view', visit: 'abcdefgh1', campaign: 'kids', source: 'qr code', page: '/go/kids' });
  ok(S.brief(DB.content()).includes('call or text 732-707-3325'), 'chat offers texting'); ok((await call('GET', '/contact')).t.includes('sms:+17327073325'), 'text link on the site');
  const HC = DB.content(); ok(['2026-12-25', '2027-01-01', '2027-05-31', '2027-07-04', '2027-09-06', '2027-11-25'].every(d => S.closed(HC, d) && !S.classesOn(HC, d).length) && !['2026-12-24', '2027-05-24', '2027-09-13', '2027-11-18'].some(d => S.closed(HC, d)), 'major holidays closed every year');
  // Dashboard security and editing
  for (const [m, p] of [['GET', '/state'], ['GET', '/leads.csv'], ['GET', '/backup'], ['PUT', '/content/site'], ['DELETE', '/leads/1'], ['POST', '/upload']]) ok((await call(m, '/api/admin' + p, m === 'GET' ? undefined : {})).s === 401, 'locked ' + p);
  ok((await call('POST', '/api/admin/login', { password: 'wrong' })).s === 401, 'wrong password'); const li = await call('POST', '/api/admin/login', { password: PW }); ok(li.s === 200 && /HttpOnly.*Secure/.test(li.h.get('set-cookie')), 'signed in'); cookie = li.h.get('set-cookie').split(';')[0];
  const st = (await call('GET', '/api/admin/state')).j; ok(st.leads.length === 4 && !st.leads[0].token, 'state'); ok((await call('PUT', '/api/admin/content/promo', { value: {} }, { origin: 'https://evil.test' })).s === 403, 'cross-site edit blocked');
  for (const k of [...Object.keys(st.schema.lists), ...Object.keys(st.schema.singles)]) { const r = await call('PUT', '/api/admin/content/' + k, { value: st.content[k] }); ok(r.s === 200, k + ': ' + r.t.slice(0, 100)); assert.deepStrictEqual(r.j.value, st.content[k], k + ' survives a save'); }
  const sch = st.content.schedule.concat({ title: 'Test <b>Class</b>', day: 1, start: '09:00', end: '10:00', program: 'mma', who: 'adult', ages: '', level: 'all', note: '' }); ok((await call('PUT', '/api/admin/content/schedule', { value: sch })).s === 200, 'class added');
  const pg = (await call('GET', '/programs/mma')).t; ok(pg.includes('9:00 AM to 10:00 AM') && !pg.includes('<b>Class'), 'class live and escaped');
  ok((await call('PUT', '/api/admin/content/schedule', { value: [{ ...sch[0], end: '01:00' }] })).s === 400, 'bad times refused'); ok((await call('PUT', '/api/admin/content/site', { value: { ...st.content.site, instagram: 'javascript:alert(1)' } })).s === 400, 'bad link refused');
  await call('PUT', '/api/admin/content/events', { value: [{ title: 'Seminar', date: S.addDays(S.now().iso, 5), start: '', end: '', details: 'x', photo: '', link: '' }] }); ok((await call('GET', '/')).t.includes('Seminar'), 'event live');
  ok((await call('PATCH', '/api/admin/leads/' + row.id, { status: 'Enrolled', notes: 'joined' })).j.lead.status === 'Enrolled', 'lead updated'); ok((await call('PATCH', '/api/admin/leads/' + row.id, { status: 'x' })).s === 400, 'bad status');
  DB.run("UPDATE leads SET notes='=cmd()' WHERE id=?", row.id); ok((await call('GET', '/api/admin/leads.csv')).t.includes(`"'=cmd()"`), 'export is formula safe');
  const s = (await call('GET', '/api/admin/stats?days=30')).j; ok(s.leads === 4 && s.campaigns[0].name === 'kids' && s.campaigns[0].visits === 1 && s.enrolled === 1, 'stats');
  const up = await call('POST', '/api/admin/upload', fs.readFileSync(path.join(__dirname, '../public/img/pads.jpg'))); ok(up.s === 200 && (await call('GET', up.j.url)).s === 200, 'photo upload'); ok((await call('POST', '/api/admin/upload', Buffer.from('<script>'))).s === 400, 'non-photos refused');
  const q = await call('GET', '/api/admin/qr?code=kids'); ok(q.t.startsWith('<svg'), 'qr'); if (process.argv[2]) fs.writeFileSync(process.argv[2], q.t); ok((await call('GET', '/api/admin/backup')).t.startsWith('SQLite'), 'backup');
  const nc = st.leads.find(l => !l.consent); ok((await call('POST', `/api/admin/leads/${nc.id}/text`, { body: 'x' })).s === 400, 'cannot text without consent');
  ok((await call('POST', '/api/admin/password', { current: PW, next: 'short' })).s === 400, 'weak password refused'); const np = await call('POST', '/api/admin/password', { current: PW, next: 'a new long password' }); ok(np.s === 200, 'password changed'); ok((await call('GET', '/api/admin/state')).s === 401, 'old session ended'); cookie = np.h.get('set-cookie').split(';')[0];
  await call('POST', '/api/admin/logout', {}); ok((await call('GET', '/api/admin/state')).s === 401, 'signed out');
  let last; for (let i = 0; i < 9; i++) last = await call('POST', '/api/admin/login', { password: 'bad' + i }); ok(last.s === 429, 'guessing is limited');
  console.log(n + ' checks passed'); server.close(); server.closeAllConnections(); fs.rmSync(dir, { recursive: true });
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
