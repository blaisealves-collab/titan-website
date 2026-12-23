{
  const S = window.S, esc = S.esc, app = document.getElementById('app'), dlg = document.getElementById('dlg'), toastEl = document.getElementById('toast');
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)], P = window.PREVIEW_API;
  let X, view = 'leads', filt = '', find = '', days = 30, tt;
  const toast = (t, bad) => { clearTimeout(tt); toastEl.textContent = t; toastEl.className = bad ? 'bad' : ''; tt = setTimeout(() => { toastEl.textContent = ''; }, bad ? 7000 : 3000); };
  async function api(method, path, body, raw) {
    if (P) return P(method, path, body);
    const r = await fetch('/api/admin' + path, { method, headers: raw ? {} : { 'content-type': 'application/json' }, body: raw ? body : body && JSON.stringify(body) }), d = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== '/login') { login(); throw new Error('Please sign in again.'); }
    if (!r.ok) throw new Error(d.error || 'Something went wrong'); return d;
  }
  const tryIt = async (f, btn) => { if (btn) btn.disabled = true; try { return await f(); } catch (e) { toast(e.message, true); } finally { if (btn) btn.disabled = false; } };
  const open = html => { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }; dlg.addEventListener('click', e => { if (e.target.closest('.x')) dlg.close(); });
  const logo = '<img src="/img/logo.png" alt="Titan Mixed Martial Arts">';

  function login() {
    if (dlg.open) dlg.close();
    app.innerHTML = `<form class="login">${logo}<h1>Owner sign-in</h1><p></p><div class="f"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required></div><p></p><button class="btn go">Sign in</button></form>`;
    $('form', app).onsubmit = e => { e.preventDefault(); tryIt(async () => { await api('POST', '/login', { password: $('#pw').value }); await start(); }, $('.go', app)); };
  }
  const progName = s => X.content.programs.find(p => p.slug === s)?.name || (s ? s : 'Undecided');
  const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: S.TZ }); };
  const trialText = l => l.trial_date ? S.shortDate(l.trial_date) + ', ' + S.time(l.trial_time) : '';

  const MENU = [['leads', 'Leads'], ['schedule', 'Schedule'], ['photos', 'Photos'], ['website', 'Website'], ['settings', 'Settings']];
  // Everything else opens from these two screens.
  const HUB = { website: [['site', 'Homepage text and contact details', 'Headlines, phone, email, address and social links'], ['programs', 'Programs', 'What each program page says'], ['coaches', 'Coaches', 'Names, photos and stories'], ['reviews', 'Reviews', 'What members say'], ['faqs', 'Questions and answers', 'Shown on the new member page and used by the receptionist'], ['bot', 'Chat assistant', 'Its greeting and extra facts it may use'], ['promo', 'Offer banner', 'A strip across the top of the site for special offers']],
    settings: [['sms', 'Automatic texts', 'What customers receive'], ['stats', 'Results', 'Visits, leads, trials and enrollments'], ['campaigns', 'Postcards and QR codes', 'Trackable codes for mailers'], ['events', 'Events and seminars', 'Shown on the site only when you add one'], ['tracking', 'Google and search', 'Analytics and search listing text']] };
  const parent = () => MENU.some(m => m[0] === view) ? view : Object.keys(HUB).find(k => HUB[k].some(x => x[0] === view));
  const hub = k => `<ul class="items hub">${HUB[k].map(([v, t, d]) => `<li><button data-v="${v}"><b>${t}</b><small>${d}</small></button></li>`).join('')}</ul>`;
  function shell() {
    const n = X.leads.filter(l => l.status === 'New').length, up = parent();
    app.innerHTML = `<div class="shell"><nav class="side" aria-label="Dashboard">${logo}${MENU.map(([k, t]) => `<button data-v="${k}"${k === up ? ' aria-current="page"' : ''}>${t}${k === 'leads' && n ? `<i>${n}</i>` : ''}</button>`).join('')}${P ? '' : '<a href="/" target="_blank">View website</a>'}</nav><main></main></div>`;
    $('.shell').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { view = b.dataset.v; shell(); scrollTo(0, 0); } });
    const m = $('main'); if (view === 'leads') leads(m); else if (view === 'stats') stats(m); else if (view === 'settings') settings(m); else if (view === 'photos') photos(m); else if (view === 'schedule') schedule(m); else if (view === 'website') m.innerHTML = `<div class="hd"><h1>Website</h1></div><p class="help">Choose what to change. Edits go live as soon as you save.</p>${hub('website')}`; else if (X.schema.lists[view]) list(m, view); else single(m, view);
    if (up !== view) m.insertAdjacentHTML('afterbegin', `<button class="back" data-v="${up}">&larr; ${MENU.find(x => x[0] === up)[1]}</button>`);
  }

  /* Leads */
  function leads(m) {
    const todo = [!X.integrations.twilio && 'texts', !X.integrations.email && 'email alerts', !X.integrations.chat && 'the chatbot'].filter(Boolean), c = s => X.leads.filter(l => l.status === s).length;
    m.innerHTML = `<div class="hd"><h1>Leads</h1><button class="btn" id="ref">Refresh</button>${P ? '' : '<a class="btn" href="/api/admin/leads.csv">Export to spreadsheet</a>'}</div>${P ? '<div class="note">Preview with sample leads. These are not real people, and nothing you change here is saved.</div>' : ''}${todo.length && !P ? `<div class="note">Not connected yet: ${todo.join(', ')}. Leads are still saved here. <a href="#" id="fix">See what's needed</a></div>` : ''}
<div class="tools"><button data-s="" aria-pressed="${!filt}">All (${X.leads.length})</button>${S.STATUSES.map(s => `<button data-s="${s}" aria-pressed="${filt === s}">${s} (${c(s)})</button>`).join('')}<input id="find" type="search" placeholder="Search name, phone or email" aria-label="Search leads" value="${esc(find)}"></div><div id="rows"></div>`;
    const rows = () => { const q = find.toLowerCase(), qd = q.replace(/\D/g, ''), l = X.leads.filter(l => (!filt || l.status === filt) && (!q || (l.name + ' ' + l.email + ' ' + progName(l.program)).toLowerCase().includes(q) || qd.length > 2 && l.phone.includes(qd)));
      $('#rows').innerHTML = l.length ? `<div class="leads">${l.map(x => `<div><button data-id="${x.id}"><b>${esc(x.name)}</b><small>${S.prettyPhone(x.phone)}. ${ago(x.created)}</small></button><span><b>${esc(progName(x.program) === 'Undecided' ? 'Not sure yet' : progName(x.program))}</b><small>${x.trial_date ? 'Trial: ' + esc(trialText(x)) : x.who}</small></span><select data-st="${x.id}" class="st ${x.status.split(' ')[0]}" aria-label="Status for ${esc(x.name)}">${S.STATUSES.map(t => `<option${t === x.status ? ' selected' : ''}>${t}</option>`).join('')}</select><a class="btn sm" href="tel:${x.phone}">Call</a></div>`).join('')}</div>` : `<div class="empty"><h2>${X.leads.length ? 'No leads match' : 'No leads yet'}</h2><p>${X.leads.length ? 'Try another status or search.' : 'When someone fills in a form or books a trial, they show up here.'}</p></div>`; };
    rows();
    $('#ref').onclick = e => tryIt(async () => { X.leads = (await api('GET', '/leads')).leads; shell(); toast('Up to date'); }, e.target);
    $('#fix')?.addEventListener('click', e => { e.preventDefault(); view = 'settings'; shell(); });
    $('.tools').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { filt = b.dataset.s; shell(); } };
    $('#find').oninput = e => { find = e.target.value; rows(); };
    $('#rows').onchange = e => { const id = +e.target.dataset.st; if (id) tryIt(async () => { const r = await api('PATCH', '/leads/' + id, { status: e.target.value }); Object.assign(X.leads.find(x => x.id === id), r.lead); shell(); toast('Status saved'); }); };
    $('#rows').onclick = e => { const b = e.target.closest('[data-id]'); if (b) lead(+b.dataset.id); };
  }
  async function lead(id) {
    const l = X.leads.find(x => x.id === id), info = (k, v) => v ? `<tr><th>${k}</th><td>${v}</td></tr>` : '';
    const canText = l.consent && !l.optedOut;
    open(`<div><div class="dh"><div><h1>${esc(l.name)}</h1><p>${ago(l.created)}</p></div><button class="x" aria-label="Close">&times;</button></div>
<div class="tools"><a class="btn go" href="tel:${l.phone}">Call ${S.prettyPhone(l.phone)}</a>${l.email ? `<a class="btn" href="mailto:${esc(l.email)}">Email</a>` : ''}</div>
<table>${info('Email', esc(l.email))}${info('Interested in', esc(progName(l.program)) + ', ' + l.who.toLowerCase())}${info('Came from', esc([l.source, l.campaign].filter(Boolean).join(', ')))}${info('Message', esc(l.message))}${info('Texting', l.optedOut ? 'Opted out' : l.consent ? 'Agreed' : 'Did not agree, call instead')}</table>
<form class="grid" style="margin-top:20px"><div class="f"><label for="l-st">Status</label><select id="l-st">${S.STATUSES.map(s => `<option${s === l.status ? ' selected' : ''}>${s}</option>`).join('')}</select></div><div class="f"><label for="l-cl">Trial class</label><input id="l-cl" value="${esc(l.trial_class)}" maxlength="100"></div><div class="f"><label for="l-d">Trial date</label><input id="l-d" type="date" value="${esc(l.trial_date)}"></div><div class="f"><label for="l-t">Trial time</label><input id="l-t" type="time" value="${esc(l.trial_time)}"></div><div class="f full"><label for="l-n">Notes</label><textarea id="l-n" maxlength="5000">${esc(l.notes)}</textarea></div><div class="full foot"><button class="btn go">Save lead</button><button type="button" class="btn red" id="del">Delete</button></div></form>
<h2 style="margin-top:26px">Texts</h2><div class="msgs"><p>Loading…</p></div>${canText ? '<form id="tx"><div class="f"><label for="tx-b">Send a text</label><textarea id="tx-b" maxlength="1000"></textarea></div><p></p><button class="btn">Send text</button></form>' : ''}</div>`);
    const msgs = async () => { const { messages } = await api('GET', `/leads/${id}/messages`); $('.msgs', dlg).innerHTML = messages.map(x => `<p class="${x.dir}">${esc(x.body)}<small>${ago(x.created)}. ${esc(x.status)}</small></p>`).join('') || '<p>No texts yet</p>'; };
    tryIt(msgs);
    $('.grid', dlg).onsubmit = e => { e.preventDefault(); const status = $('#l-st').value, d = $('#l-d').value; tryIt(async () => { const r = await api('PATCH', '/leads/' + id, { status: d && !l.trial_date && status === l.status && ['New', 'Contacted'].includes(status) ? 'Trial Scheduled' : status, notes: $('#l-n').value, trial_date: d, trial_time: $('#l-t').value, trial_class: $('#l-cl').value }); Object.assign(l, r.lead); dlg.close(); shell(); toast('Lead saved'); }, $('.go', $('.grid', dlg))); };
    let sure; $('#del').onclick = e => { if (!sure) { sure = 1; e.target.textContent = 'Delete for good?'; return; } tryIt(async () => { await api('DELETE', '/leads/' + id); X.leads = X.leads.filter(x => x.id !== id); dlg.close(); shell(); toast('Lead deleted'); }, e.target); };
    if (canText) $('#tx').onsubmit = e => { e.preventDefault(); const b = $('#tx-b').value.trim(); if (b) tryIt(async () => { const r = await api('POST', `/leads/${id}/text`, { body: b }); await msgs(); if (!r.ok) throw new Error(r.error); $('#tx-b').value = ''; toast('Text sent'); }, $('button', e.target)); };
  }

  /* Results */
  async function stats(m) {
    m.innerHTML = '<p>Loading…</p>'; const s = await tryIt(() => api('GET', '/stats?days=' + days)); if (!s || view !== 'stats') return;
    const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '0%', max = Math.max(1, ...s.daily.map(d => d[1])), top = Math.max(1, s.visits);
    const tbl = (l, none) => l.length ? `<div class="scroll"><table><tr><th>Name</th><th>Visits</th><th>Leads</th><th>Trials</th><th>Enrolled</th></tr>${l.map(r => `<tr><td>${esc(r.name)}</td><td>${r.visits}</td><td>${r.leads}</td><td>${r.trials}</td><td>${r.enrolled}</td></tr>`).join('')}</table></div>` : `<p>${none}</p>`;
    m.innerHTML = `<div class="hd"><h1>Results</h1><div class="tools" style="margin:0">${[7, 30, 90, 365].map(d => `<button data-d="${d}" aria-pressed="${d === days}">${d === 365 ? '1 year' : d + ' days'}</button>`).join('')}</div></div>
<div class="kpi"><div><b>${s.leads}</b><span>new leads</span></div><div><b>${pct(s.leads, s.visits)}</b><span>of visits became leads</span></div><div><b>${s.trials}</b><span>trials booked</span></div><div><b>${pct(s.enrolled, s.leads)}</b><span>of leads enrolled</span></div></div>
<div class="cols"><section class="panel fun"><h2>From visit to member</h2>${[['Visits', s.visits], ['Leads', s.leads], ['Trials booked', s.trials], ['Enrolled', s.enrolled]].map(([n, v]) => `<div><span>${n}</span><i style="width:${Math.min(100, v / top * 100)}%"></i><b>${v}</b></div>`).join('')}<p style="margin:16px 0 0">${s.events.phone_click || 0} visits tapped to call and ${s.events.text_click || 0} tapped to text. ${s.events.chat_open || 0} opened the chat.</p></section>
<section class="panel"><h2>Leads per day</h2><div class="bars" role="img" aria-label="Leads per day">${s.daily.map(([d, n]) => `<i style="height:${n / max * 100}%" title="${S.shortDate(d)}: ${n}"></i>`).join('')}</div><div class="ax"><span>${S.shortDate(s.daily[0][0])}</span><span>Busiest day: ${Math.max(...s.daily.map(d => d[1]))}</span><span>Today</span></div></section></div>
<section class="panel"><h2>Campaigns</h2>${tbl(s.campaigns, 'No campaign visits yet. Create a QR code under Settings.')}</section><div class="cols"><section class="panel"><h2>Where visitors come from</h2>${tbl(s.sources, 'No visits yet.')}</section><section class="panel"><h2>Leads by program</h2><div class="scroll"><table>${Object.entries(s.program).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<tr><td>${esc(k)}</td><td>${n}</td></tr>`).join('') || '<tr><td>No leads yet</td></tr>'}</table></div></section></div>`;
    $('.tools', m).onclick = e => { const b = e.target.closest('[data-d]'); if (b) { days = +b.dataset.d; stats(m); } };
  }

  /* Forms built from the schema */
  const fid = k => 'e-' + k;
  function field(f, v) {
    const id = fid(f.key), type = f.type.replace('?', ''), help = f.help ? `<small>${esc(f.help)}</small>` : '', sel = o => `<select id="${id}">${o.map(([a, b]) => `<option value="${esc(a)}"${String(v ?? '') === String(a) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
    if (type === 'bool') return `<div class="f chk full"><input type="checkbox" id="${id}"${v ? ' checked' : ''}><label for="${id}">${esc(f.label)}</label></div>`;
    if (type === 'qa') return `<div class="f full" id="${id}"><span class="l">${esc(f.label)}</span><div>${(v || []).map(qa).join('')}</div><button type="button" class="btn sm" data-addqa>Add a question</button></div>`;
    if (type === 'photo') return `<div class="f full"><label for="${id}-u">${esc(f.label)}</label><div class="ph"><img id="${id}-i" src="${esc(v || '/img/favicon.png')}" alt=""><div><input type="hidden" id="${id}" value="${esc(v || '')}"><input type="file" id="${id}-u" accept="image/*" data-up="${id}">${v ? `<button type="button" class="btn sm" data-clr="${id}">Remove photo</button>` : ''}</div></div>${help}</div>`;
    const long = ['long', 'lines', 'dates'].includes(type), val = Array.isArray(v) ? v.join('\n') : v ?? '';
    const input = type === 'day' ? sel(S.DAYS.map((d, i) => [i, d])) : type === 'select' ? sel(f.options) : type === 'program' ? sel([['', 'None'], ...X.content.programs.map(p => [p.slug, p.name])]) : long ? `<textarea id="${id}" rows="${Math.min(12, Math.max(3, String(val).split('\n').length + 1))}">${esc(val)}</textarea>` : `<input id="${id}" type="${{ time: 'time', date: 'date', url: 'url', email: 'email', phone: 'tel' }[type] || 'text'}" value="${esc(type === 'phone' ? S.prettyPhone(val) : val)}">`;
    return `<div class="f${long ? ' full' : ''}"><label for="${id}">${esc(f.label)}</label>${input}${help}</div>`;
  }
  const qa = x => `<div class="qa"><input aria-label="Question" value="${esc(x?.q)}" placeholder="Question"><textarea aria-label="Answer" placeholder="Answer">${esc(x?.a)}</textarea><button type="button" class="btn sm red" data-rmqa style="justify-self:start">Remove</button></div>`;
  const values = fields => Object.fromEntries(fields.map(f => { const el = document.getElementById(fid(f.key)); return [f.key, f.type === 'bool' ? el.checked : f.type === 'qa' ? $$('.qa', el).map(d => ({ q: $('input', d).value, a: $('textarea', d).value })) : f.type === 'day' ? +el.value : el.value]; }));
  document.addEventListener('click', e => { const t = e.target; if (t.matches('[data-addqa]')) t.previousElementSibling.insertAdjacentHTML('beforeend', qa()); if (t.matches('[data-rmqa]')) t.closest('.qa').remove(); if (t.dataset.clr) { document.getElementById(t.dataset.clr).value = ''; document.getElementById(t.dataset.clr + '-i').src = '/img/favicon.png'; t.remove(); } });
  async function upload(file) {
    const im = await createImageBitmap(file).catch(() => { throw new Error('That photo could not be read. Try a JPG or PNG.'); }), k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); return (await api('POST', '/upload', blob, true)).url;
  }
  document.addEventListener('change', e => { // photos are resized here before upload, which keeps the site fast
    const id = e.target.dataset?.up, file = e.target.files?.[0]; if (!id || !file) return;
    tryIt(async () => {
      toast('Uploading photo…'); const url = await upload(file);
      document.getElementById(id).value = url; document.getElementById(id + '-i').src = url; toast('Photo ready. Save to use it.');
    });
  });
  const put = async (key, value) => { X.content[key] = (await api('PUT', '/content/' + key, { value })).value; };

  function single(m, key) {
    const all = X.schema.singles[key], s = { ...all, fields: all.fields.filter(f => !f.hidden) }, extra = key === 'sms' ? '<section class="panel" id="pv" style="margin-top:20px"><h2>Preview</h2><div class="msgs"></div></section>' : '';
    m.innerHTML = `<div class="hd"><h1>${s.label}</h1></div>${s.help ? `<p class="help">${esc(s.help)}</p>` : ''}<form class="panel"><div class="grid">${s.fields.map(f => field(f, X.content[key][f.key])).join('')}</div><div class="foot"><button class="btn go">Save changes</button></div></form>${extra}`;
    $('form', m).onsubmit = e => { e.preventDefault(); tryIt(async () => { await put(key, { ...X.content[key], ...values(s.fields) }); toast('Saved. It is live now.'); }, $('.go', m)); };
    if (key === 'sms') { const pv = () => { const v = values(s.fields), d = { first: 'Alex', name: 'Alex Rivera', program: 'Kickboxing', class: 'Kickboxing, Mon, Dec 28 at 7:30 PM', phone: X.content.site.phone }; $('#pv .msgs').innerHTML = s.fields.map(f => v[f.key].trim() ? `<p>${esc(S.merge(v[f.key], d))}<small>${esc(f.label)}</small></p>` : '').join(''); }; $('form', m).oninput = pv; pv(); }
  }
  function edit(key, i, preset = {}) {
    const s = X.schema.lists[key], L = X.content[key], save = async (l, msg) => { await put(key, l); shell(); toast(msg); };
      const x = i < 0 ? { visible: true, box: true, on: true, day: 1, level: 'all', who: 'adult', start: key === 'schedule' ? '18:30' : '', end: key === 'schedule' ? '19:30' : '', ...preset } : L[i];
      open(`<form><div class="dh"><h1>${i < 0 ? 'Add ' + s.one : 'Edit ' + s.one}</h1><button type="button" class="x" aria-label="Close">&times;</button></div><div class="grid">${s.fields.map(f => field(f, x[f.key])).join('')}</div><div class="foot"><button class="btn go">Save</button>${i < 0 ? '' : '<button type="button" class="btn red" id="rm">Delete</button>'}</div></form>`);
      if (i < 0) { const sl = $('#e-slug', dlg), nm = $('#e-name', dlg); if (sl && nm) nm.oninput = () => { if (!sl.dataset.t) sl.value = nm.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }; if (sl) sl.oninput = () => { sl.dataset.t = 1; }; }
      $('form', dlg).onsubmit = e => { e.preventDefault(); const v = { ...values(s.fields), id: x.id }, l = i < 0 ? [...L, v] : L.map((o, j) => j === i ? v : o); tryIt(async () => { await save(l, 'Saved. It is live now.'); dlg.close(); }, $('.go', dlg)); };
      let sure; $('#rm', dlg)?.addEventListener('click', e => { if (!sure) { sure = 1; e.target.textContent = 'Delete for good?'; return; } tryIt(async () => { await save(L.filter((_, j) => j !== i), 'Deleted'); dlg.close(); }, e.target); });
    }
  const sub = { schedule: x => `${S.DAYS[x.day]}, ${S.time(x.start)} to ${S.time(x.end)}. ${S.WHO[x.who]}`, programs: x => x.ages + (x.visible ? '' : '. Hidden'), events: x => S.longDate(x.date) + ', ' + x.date.slice(0, 4), coaches: x => x.role, reviews: x => x.text.slice(0, 90), faqs: x => x.a.slice(0, 90), gallery: x => x.video ? 'Video' : 'Photo', campaigns: x => '/go/' + x.slug };
  const HELP = { events: 'Events appear on the website right away and drop off after their date. Use this for seminars, birthday parties or special programs too.', coaches: 'Coach profiles appear on the homepage and About page as soon as you add one.', campaigns: 'Each campaign gets its own page and QR code, so you can see how many leads each postcard brings in.', schedule: 'Changes update the calendar, program pages and chatbot together. ', reviews: 'Paste real reviews word for word. If you connect Google under Google and search, live Google reviews replace these.', programs: 'Each visible program gets its own page. Its class times come from the schedule.' };
  function list(m, key) {
    const s = X.schema.lists[key], L = X.content[key], order = L.map((x, i) => [x, i]); if (key === 'schedule') order.sort(([a], [b]) => (a.day + 6) % 7 - (b.day + 6) % 7 || S.toMin(a.start) - S.toMin(b.start)); const move = !['schedule', 'events'].includes(key);
    m.innerHTML = `<div class="hd"><h1>${s.label}</h1><button class="btn go" id="add">Add ${s.one}</button></div>${HELP[key] ? `<p class="help">${HELP[key]}</p>` : ''}${L.length ? `<ul class="items">${order.map(([x, i]) => `<li>${'photo' in x ? `<img src="${esc(x.photo || '/img/favicon.png')}" alt="">` : ''}<div><b>${esc(x.title || x.name || x.q || x.caption || 'Untitled')}</b><small>${esc(sub[key](x))}</small></div>${move ? `<button class="mv" data-m="${i},-1" aria-label="Move up"${i ? '' : ' disabled'}>&#8593;</button><button class="mv" data-m="${i},1" aria-label="Move down"${i < L.length - 1 ? '' : ' disabled'}>&#8595;</button>` : ''}${key === 'campaigns' ? `<button class="btn sm" data-qr="${i}">QR code</button>` : ''}<button class="btn sm" data-e="${i}">Edit</button></li>`).join('')}</ul>` : `<div class="empty"><h2>Nothing here yet</h2><p>Add your first ${s.one} and it goes live on the website.</p></div>`}`;
    const save = async (l, msg) => { await put(key, l); shell(); toast(msg); };
    $('#add').onclick = () => edit(key, -1);
    m.onclick = e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.e) edit(key, +t.dataset.e); if (t.dataset.qr) qr(L[+t.dataset.qr]); if (t.dataset.m) { const [i, d] = t.dataset.m.split(',').map(Number), l = [...L]; [l[i], l[i + d]] = [l[i + d], l[i]]; tryIt(() => save(l, 'Order saved')); } };
    function qr(c) {
      const link = X.base + '/go/' + c.slug, src = P ? P.qr(c.slug) : '/api/admin/qr?code=' + encodeURIComponent(c.slug);
      open(`<div><div class="dh"><h1>${esc(c.name)}</h1><button class="x" aria-label="Close">&times;</button></div>${X.integrations.publicUrl ? '' : '<div class="note">Set PUBLIC_URL to your real web address before you print this. The code below points to a temporary address.</div>'}<img src="${src}" alt="QR code for ${esc(link)}" style="width:min(300px,100%);display:block;margin:0 auto 16px"><p style="text-align:center;overflow-wrap:anywhere">${esc(link)}</p><p>Print it at least 1 inch wide, with white space around it. Scan it with your own phone before you order postcards.</p><div class="tools">${P ? '' : `<a class="btn go" href="${src}">Download for print (SVG)</a>`}<a class="btn" href="${P ? '#' : '/go/' + c.slug}" target="_blank">Open the page</a></div></div>`);
    }
  }

  /* Schedule: the week as people see it. Click a class to change it. */
  function schedule(m) {
    const L = X.content.schedule, off = X.content.site.closedDates, today = S.now().iso;
    m.innerHTML = `<div class="hd"><h1>Schedule</h1></div><p class="help">Click a class to change it. The website, program pages and chat assistant all update when you save.</p>
<div class="wk">${[1, 2, 3, 4, 5, 6, 0].map(d => `<section><h2>${S.DAYS[d]}</h2>${L.map((c, i) => [c, i]).filter(([c]) => c.day === d).sort(([a], [b]) => S.toMin(a.start) - S.toMin(b.start)).map(([c, i]) => `<button class="${c.who}" data-c="${i}"><small>${S.time(c.start)} to ${S.time(c.end)}</small><b>${esc(c.title)}</b></button>`).join('')}<button class="new" data-add="${d}">+ Add class</button></section>`).join('')}</div>
<section class="panel off-days"><h2>Days off</h2><div class="f chk"><input type="checkbox" id="hol"${X.content.site.holidays !== false ? ' checked' : ''}><label for="hol">Close on major holidays every year</label></div><p>${S.HOLIDAYS}.</p><p>Add any other days off here.</p><div class="tools">${off.filter(x => x >= today).sort().map(x => `<button class="chip" data-rm="${x}" aria-label="Remove ${S.longDate(x)}">${S.shortDate(x)} &times;</button>`).join('') || '<span>No other days off</span>'}</div><form class="tools"><label for="off">Add a date</label><input id="off" type="date" min="${today}" required style="flex:0 1 200px"><button class="btn go">Add day off</button></form></section>`;
    const saveOff = l => tryIt(async () => { await put('site', { ...X.content.site, closedDates: l }); shell(); toast('Days off saved'); });
    $('#hol').onchange = e => tryIt(async () => { await put('site', { ...X.content.site, holidays: e.target.checked }); shell(); toast('Holidays saved'); });
    $('.off-days form', m).onsubmit = e => { e.preventDefault(); const v = $('#off').value; if (v && !off.includes(v)) saveOff([...off, v]); };
    m.onclick = e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.rm) saveOff(off.filter(x => x !== t.dataset.rm)); if (t.dataset.c) edit('schedule', +t.dataset.c); if (t.dataset.add) edit('schedule', -1, { day: +t.dataset.add }); };
  }

  /* Photos: every picture on the site in one place */
  function photos(m) {
    const C = X.content, spots = [...X.schema.spots.map(([k, t]) => ({ t, get: () => C.site[k], key: 'site', make: u => ({ ...C.site, [k]: u }) })), ...C.programs.flatMap((p, i) => [['photo', 'main'], ['photo2', 'second']].map(([k, w]) => ({ t: `${p.name}, ${w}`, get: () => p[k], key: 'programs', make: u => C.programs.map((x, j) => j === i ? { ...x, [k]: u, [k === 'photo' ? 'alt' : 'alt2']: p.name + ' training at Titan' } : x) })))];
    m.innerHTML = `<div class="hd"><h1>Photos</h1></div><p class="help">Pick a new photo to replace one. It is resized for you and goes live right away.</p><h2>Around the website</h2><div class="pics">${spots.map((x, i) => `<div><img src="${esc(x.get() || '/img/favicon.png')}" alt=""><b>${esc(x.t)}</b><label class="btn sm" for="sp${i}">Replace</label><input class="vh" type="file" accept="image/*" id="sp${i}" data-spot="${i}"></div>`).join('')}</div>
<h2>Gallery, on the About page</h2><div class="pics">${C.gallery.map((g, i) => `<div><img src="${esc(g.photo || '/img/favicon.png')}" alt=""><b>${esc(g.caption || 'No description')}</b><button class="btn sm" data-g="${i}">Edit</button></div>`).join('')}<div class="addp"><label class="btn go" for="ga">Add photos</label><input class="vh" type="file" accept="image/*" id="ga" multiple></div></div>`;
    m.onchange = e => {
      const files = [...e.target.files], x = spots[e.target.dataset.spot]; if (!files.length) return;
      tryIt(async () => { toast('Uploading…'); const urls = []; for (const f of files) urls.push(await upload(f)); await (x ? put(x.key, x.make(urls[0])) : put('gallery', [...C.gallery, ...urls.map(photo => ({ photo, caption: 'Training at Titan Mixed Martial Arts', video: '' }))])); shell(); toast('Photo is live'); });
    };
    m.onclick = e => { const b = e.target.closest('[data-g]'); if (b) edit('gallery', +b.dataset.g); };
  }

  /* Setup */
  function settings(m) {
    const I = X.integrations, n = X.schema.singles.notify, r = (on, a, b) => `<tr><td class="${on ? 'on' : 'off'}">${a}</td><td>${on ? 'Connected' : b}</td></tr>`;
    m.innerHTML = `<div class="hd"><h1>Settings</h1><button class="btn" id="out">Sign out</button></div><div class="cols"><section class="panel"><h2>Connections</h2><p>Keys are entered on your web host, never here. The README has the steps.</p><table>${r(I.publicUrl, 'Web address', 'Set PUBLIC_URL')}${r(I.twilio, 'Texts (Twilio)', 'Needs Twilio account')}${r(I.email, 'Email alerts (Resend)', 'Needs Resend key')}${r(I.chat, 'Chat assistant (Anthropic)', 'Needs API key')}${r(I.ga4, 'Google Analytics', 'Add ID under Google and search')}${r(I.google, 'Live Google reviews', 'Optional')}</table></section>
<form class="panel" id="nf"><h2>${n.label}</h2><p>${n.help}</p><div class="grid">${n.fields.map(f => field(f, X.content.notify[f.key])).join('')}</div><div class="foot"><button class="btn go">Save</button><span><button type="button" class="btn sm" data-t="sms">Test text</button> <button type="button" class="btn sm" data-t="email">Test email</button></span></div></form>
<form class="panel" id="pf"><h2>Change password</h2><div class="grid"><div class="f full"><label for="p1">Current password</label><input id="p1" type="password" autocomplete="current-password" required></div><div class="f full"><label for="p2">New password</label><input id="p2" type="password" autocomplete="new-password" minlength="10" required><small>At least 10 characters. This signs out every other device.</small></div></div><div class="foot"><button class="btn go">Change password</button></div></form>
<section class="panel"><h2>Backup</h2><p>Download a copy of every lead, text and setting. It contains personal information, so store it somewhere safe. Uploaded photos are not included.</p>${P ? '' : '<a class="btn" href="/api/admin/backup">Download backup</a>'}</section></div><h2 style="margin:28px 0 14px">More tools</h2>${hub('settings')}`;
    $('#out').onclick = () => tryIt(async () => { await api('POST', '/logout', {}); login(); });
    $('#nf').onsubmit = e => { e.preventDefault(); tryIt(async () => { await put('notify', values(n.fields)); toast('Saved'); }, $('.go', e.target)); };
    $('#nf').onclick = e => { const k = e.target.dataset.t; if (k) tryIt(async () => { const r = await api('POST', '/test', { kind: k }); if (!r.ok) throw new Error(r.error); toast('Test sent'); }, e.target); };
    $('#pf').onsubmit = e => { e.preventDefault(); tryIt(async () => { await api('POST', '/password', { current: $('#p1').value, next: $('#p2').value }); e.target.reset(); toast('Password changed'); }, $('.go', e.target)); };
  }
  async function start() { X = await api('GET', '/state'); shell(); }
  start().catch(() => { if (!$('.login')) login(); });
  // Look for new leads every minute while the list is open and nothing is being edited.
  setInterval(async () => { if (X && !P && view === 'leads' && !dlg.open && !document.hidden && document.activeElement?.id !== 'find' && $('.shell')) try { const { leads: l } = await api('GET', '/leads'); if (JSON.stringify(l) !== JSON.stringify(X.leads)) { X.leads = l; shell(); } } catch { /* next minute */ } }, 60000);
}
