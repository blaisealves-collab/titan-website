// Texts through Twilio and email alerts through Resend. Every attempt is recorded in the messages table.
const crypto = require('crypto'), { get, run, all, content } = require('./db.js'), S = require('../public/shared.js');
const E = process.env, base = () => (E.PUBLIC_URL || '').replace(/\/$/, '');
const smsReady = () => !!(E.TWILIO_ACCOUNT_SID && E.TWILIO_AUTH_TOKEN && (E.TWILIO_FROM || E.TWILIO_MESSAGING_SERVICE_SID));
const log = (lead, dir, phone, body, status, sid = '') => run('INSERT INTO messages(lead,created,dir,phone,body,status,sid) VALUES(?,?,?,?,?,?,?)', lead, Date.now(), dir, phone, body, status, sid);
const optedOut = phone => !!get('SELECT 1 x FROM optouts WHERE phone=?', phone);

async function sms(to, body, lead = null) {
  if (!to || !body) return { ok: false, error: 'Nothing to send' };
  if (optedOut(to)) { if (lead) log(lead, 'out', to, body, 'Not sent: they opted out'); return { ok: false, error: 'This person opted out of texts' }; }
  if (!smsReady()) { if (lead) log(lead, 'out', to, body, 'Not sent: Twilio is not connected'); return { ok: false, error: 'Twilio is not connected yet' }; }
  const p = new URLSearchParams({ To: to, Body: body, ...(E.TWILIO_MESSAGING_SERVICE_SID ? { MessagingServiceSid: E.TWILIO_MESSAGING_SERVICE_SID } : { From: E.TWILIO_FROM }) });
  if (/^https:/.test(base())) p.set('StatusCallback', base() + '/api/twilio/status');
  try {
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${E.TWILIO_ACCOUNT_SID}/Messages.json`, { method: 'POST', headers: { authorization: 'Basic ' + Buffer.from(E.TWILIO_ACCOUNT_SID + ':' + E.TWILIO_AUTH_TOKEN).toString('base64') }, body: p, signal: AbortSignal.timeout(10000) });
    const d = await r.json();
    if (!r.ok) { if (d.code === 21610) run('INSERT OR IGNORE INTO optouts VALUES(?,?)', to, Date.now()); throw new Error((d.message || 'Twilio error') + (d.code ? ' (' + d.code + ')' : '')); }
    log(lead, 'out', to, body, 'Sent to carrier', d.sid || ''); return { ok: true };
  } catch (e) { console.error('Text failed:', e.message); log(lead, 'out', to, body, 'Failed: ' + e.message); return { ok: false, error: e.message }; }
}
async function email(subject, text, replyTo) {
  const to = content().notify.email;
  if (!E.RESEND_API_KEY || !to) return { ok: false, error: 'Email alerts are not connected yet' };
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + E.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: E.EMAIL_FROM || 'Titan MMA website <onboarding@resend.dev>', to: [to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }), signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error((await r.text()).slice(0, 200));
    return { ok: true };
  } catch (e) { console.error('Email failed:', e.message); return { ok: false, error: e.message }; }
}
async function owner(subject, text, replyTo) {
  const [a, b] = await Promise.all([content().notify.phone ? sms(content().notify.phone, (subject + '. ' + text.replace(/\n+/g, '. ')).slice(0, 600)) : { ok: false }, email(subject, text, replyTo)]);
  return a.ok || b.ok;
}
const vars = (lead, C) => ({ first: lead.name.split(' ')[0], name: lead.name, program: S.program(C, lead.program)?.name || 'training', class: lead.trial_date ? `${lead.trial_class}, ${S.shortDate(lead.trial_date)} at ${S.time(lead.trial_time)}` : '', phone: C.site.phone });
// kind: welcome, trial or reminder. Only goes to people who ticked the consent box.
async function auto(kind, lead) {
  const C = content(), t = C.sms[kind];
  if (!t || !lead.consent) return { ok: false };
  if (kind === 'welcome' && get("SELECT 1 x FROM messages WHERE phone=? AND dir='out' AND created>? AND status NOT LIKE 'Not sent%' AND status NOT LIKE 'Failed%'", lead.phone, Date.now() - 864e5)) return { ok: false };
  return sms(lead.phone, S.merge(t, vars(lead, C)), lead.id);
}
let busy = false;
async function reminders(date) {
  const n = S.now(date); if (busy || n.min < 540 || n.min > 1200) return; busy = true;
  try {
    for (const l of all("SELECT * FROM leads WHERE status='Trial Scheduled' AND reminded=0 AND consent=1 AND trial_date>=? AND trial_date<=?", n.iso, S.addDays(n.iso, 1))) {
      const m = S.minutesUntil(l.trial_date, l.trial_time, n);
      if (m < 120 || m > 1560) continue;
      run('UPDATE leads SET reminded=1 WHERE id=?', l.id); await auto('reminder', l);
    }
  } finally { busy = false; }
}
function signed(req, path, params) { // proves a webhook really came from Twilio
  if (!E.TWILIO_AUTH_TOKEN) return false;
  const want = crypto.createHmac('sha1', E.TWILIO_AUTH_TOKEN).update(base() + path + Object.keys(params).sort().map(k => k + params[k]).join('')).digest('base64');
  const got = String(req.headers['x-twilio-signature'] || '');
  return got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
async function inbound(p) {
  const phone = S.cleanPhone(p.From), body = String(p.Body || '').slice(0, 1000), word = body.trim().toUpperCase();
  if (!phone) return;
  const lead = get('SELECT * FROM leads WHERE phone=? ORDER BY id DESC', phone);
  if (/^(STOP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT|REVOKE|OPTOUT)$/.test(word) || p.OptOutType === 'STOP') run('INSERT OR IGNORE INTO optouts VALUES(?,?)', phone, Date.now());
  else if (/^(START|UNSTOP|YES)$/.test(word) && optedOut(phone) || p.OptOutType === 'START') run('DELETE FROM optouts WHERE phone=?', phone);
  log(lead?.id || null, 'in', phone, body, 'Received');
  if (phone !== content().notify.phone && !/^(STOP|START|HELP)/.test(word)) await owner('Text reply from ' + (lead?.name || S.prettyPhone(phone)), body + '\nReply from the dashboard or call ' + S.prettyPhone(phone));
}
module.exports = { sms, email, owner, auto, reminders, signed, inbound, optedOut, smsReady, emailReady: () => !!E.RESEND_API_KEY };
