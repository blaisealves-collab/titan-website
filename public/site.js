{
  const S = window.S, D = JSON.parse(document.getElementById('data').textContent), P = window.PREVIEW; // PREVIEW exists only in the Claude preview
  const C = { site: D.site, schedule: D.schedule, programs: D.programs }, esc = S.esc;
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const mem = { get: k => { try { return JSON.parse(sessionStorage.getItem('titan-' + k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('titan-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
  const post = async (url, body) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || ''); return d; };
  const path = () => P ? P.path() : location.pathname, go = u => P ? P.go(u) : location.assign(u), param = k => new URLSearchParams(P ? P.query() : location.search).get(k);
  const callUs = `We couldn't send that. Please call or text ${C.site.phone} and we'll set it up.`;

  /* Which ad, postcard or site brought this visitor */
  let from = mem.get('from');
  const camp = document.body.dataset.campaign, utm = param('utm_campaign'), src = param('utm_source');
  if (!from || camp || utm || src) {
    let ref = ''; try { ref = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch { /* none */ }
    from = { campaign: camp || utm || '', source: src || (camp ? 'qr code' : ref && ref !== location.hostname ? ref : 'direct'), visit: from?.visit || Math.random().toString(36).slice(2, 12) + Date.now().toString(36) }; mem.set('from', from);
  }
  if (D.ga4 && !P) { const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + D.ga4; document.head.append(s); window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', D.ga4); }
  const GA = { lead: 'generate_lead', trial_booked: 'trial_booked', phone_click: 'phone_click', text_click: 'text_click', directions: 'directions_click', chat_open: 'chat_open', form_start: 'form_start' };
  const track = type => {
    if (P) return;
    if (GA[type]) window.gtag?.('event', GA[type], { campaign: from.campaign, page_path: path() });
    fetch('/api/track', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, ...from, page: path() }) }).catch(() => {});
  };
  track('view');

  /* Navigation */
  const menu = $('.menu'), nav = $('#nav'), openNav = on => { nav.classList.toggle('on', on); menu.setAttribute('aria-expanded', on); };
  menu.onclick = () => openNav(!nav.classList.contains('on'));
  const mark = () => $$('#nav a').forEach(a => { const h = a.getAttribute('href'); if (path() === h || path().startsWith(h + '/')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  mark(); addEventListener('titan:page', () => { mark(); openNav(false); });

  /* Next class */
  const nx = $('[data-next]');
  if (nx) { const tick = () => { if (!nx.contains(document.activeElement)) nx.innerHTML = S.rows(C); }; tick(); setInterval(tick, 60000); }

  /* Dialog: class details, photos, videos */
  const dlg = $('.dlg'), show = (html, cls = '') => { dlg.className = 'dlg ' + cls; dlg.lastElementChild.innerHTML = html; dlg.showModal(); };
  $('.shut').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); }; dlg.onclose = () => { dlg.lastElementChild.innerHTML = ''; };
  function details(key) {
    const c = S.findClass(C, key); if (!c) return; const p = C.programs.find(x => x.slug === c.program), gone = S.minutesUntil(c.iso, c.start, S.now()) <= 0;
    show(`<p class="tag ${c.who}">${esc(c.ages || S.WHO[c.who])}</p><h2>${esc(c.title)}</h2><p><b>${S.longDate(c.iso)}, ${S.time(c.start)} to ${S.time(c.end)}</b></p><p>${esc(c.note)}</p><p>Experience: ${S.LEVELS[c.level].toLowerCase()}</p>${gone ? '<p>This class has already started. Pick a later date to try it.</p>' : ''}<div class="go">${gone ? '' : `<button class="btn gold" data-try="${esc(key)}">Try this class</button>`}${p ? `<a class="btn line" href="/programs/${p.slug}">About ${esc(p.name)}</a>` : ''}</div>`);
  }

  /* Schedule page */
  const sc = $('[data-sched]');
  if (sc) {
    let wk = 0, who = ''; const mon = S.monday(S.now().iso), week = $('.week', sc), [prev, nextB] = $$('[data-wk]', sc);
    const filter = () => $$('.dcol', sc).forEach(d => { const l = $$('.cls', d); l.forEach(c => { c.hidden = !!who && c.dataset.who !== who && !(who === 'adult' && c.dataset.who === 'all'); }); $('.none', d).hidden = !l.length || l.some(c => !c.hidden); });
    let day = (S.dow(S.now().iso) + 6) % 7; const days = $('.days', sc); // phones show one day at a time
    const pickDay = () => { $$('.dcol', sc).forEach((d, i) => d.classList.toggle('sel', i === day)); $$('button', days).forEach((b, i) => b.setAttribute('aria-pressed', i === day)); };
    const draw = () => { const s = S.addDays(mon, wk * 7); week.innerHTML = S.week(C, s); days.innerHTML = Array.from({ length: 7 }, (_, i) => { const d = S.addDays(s, i); return `<button aria-label="${S.longDate(d)}">${S.DAYS[S.dow(d)].slice(0, 3)}<b>${+d.slice(8)}</b></button>`; }).join(''); $('.wnav b', sc).textContent = wk === 0 ? 'This week' : wk === 1 ? 'Next week' : 'Week of ' + S.shortDate(s).slice(5); prev.disabled = wk <= 0; nextB.disabled = wk >= 7; filter(); pickDay(); };
    days.onclick = e => { const b = e.target.closest('button'); if (b) { day = $$('button', days).indexOf(b); pickDay(); } };
    $$('[data-wk]', sc).forEach(b => { b.onclick = () => { wk += +b.dataset.wk; draw(); }; });
    $('.seg', sc).onclick = e => { const b = e.target.closest('button'); if (!b) return; who = b.dataset.w; $$('.seg button', sc).forEach(x => x.setAttribute('aria-pressed', x === b)); filter(); };
    draw();
  }

  /* Map loads only when it is close to the screen */
  const map = $('[data-map]');
  if (map && !P) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); map.innerHTML = `<iframe title="Map to Titan MMA" src="${esc(map.dataset.map)}" referrerpolicy="no-referrer-when-downgrade"></iframe>`; } }, { rootMargin: '300px' }).observe(map);

  /* Lead forms, on pages and in the chat */
  const lead = () => mem.get('lead'); let local = null; // local covers browsers that block storage
  const picked = f => { const c = S.findClass(C, mem.get('pick')), b = $('.picked', f); if (!b) return; b.hidden = !c; if (c) { $('span', b).textContent = `${c.title}, ${S.when(c)}`; if (c.program) f.elements.program.value = c.program; } };
  function setup(f, inChat) {
    let begun; const m = $('.msg', f), btn = $('.btn', f), bad = (n, t) => { m.className = 'msg bad'; m.textContent = t; if (n) { f.elements[n].setAttribute('aria-invalid', true); f.elements[n].focus(); } };
    f.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); if (!begun) { begun = 1; track('form_start'); } });
    const want = () => { const pr = param('program'); if (pr && C.programs.some(p => p.slug === pr) && f.elements.program) { f.elements.program.value = pr; } };
    want(); if (P) addEventListener('titan:page', want);
    if (!inChat) { picked(f); $('.picked button', f).onclick = () => { mem.set('pick', null); go('/schedule'); }; }
    f.onsubmit = async e => {
      e.preventDefault(); const v = k => f.elements[k]?.value.trim() || '';
      if (S.cleanName(v('name')).length < 2) return bad('name', 'Please enter your name.');
      if (!S.cleanPhone(v('phone'))) return bad('phone', 'Please enter a 10-digit US mobile number.');
      if (v('email') && !S.isEmail(v('email'))) return bad('email', 'Please check your email address.');
      btn.disabled = true; m.className = 'msg'; m.textContent = 'Sending…';
      const body = { name: v('name'), phone: v('phone'), email: v('email'), program: v('program'), message: inChat ? 'Sent from the chat. Asked: ' + (talk.filter(x => x.role === 'user').at(-1)?.content || '') : '', consent: f.elements.consent.checked, website: v('website'), ...from, page: path() };
      try {
        const { token } = P ? { token: 'preview' } : await post('/api/lead', body);
        local = { token, program: body.program === 'child' ? '' : body.program, who: body.program === 'child' || C.programs.find(p => p.slug === body.program)?.who === 'kids' ? 'child' : 'adult', first: S.cleanName(body.name).split(' ')[0] }; mem.set('lead', local); track('lead'); f.reset(); m.textContent = '';
        if (inChat) { f.replaceWith(Object.assign(document.createElement('p'), { className: 'ai', textContent: P ? 'Preview: nothing was sent. On the live site this lead is now saved and the gym is alerted.' : `Thanks, ${local.first}. The gym has your details and will be in touch.` })); links([['/thank-you', 'Pick your free class']]); }
        else go('/thank-you');
      } catch (x) { bad('', x.message || callUs); } finally { btn.disabled = false; }
    };
  }
  $$('form[data-lead]').forEach(f => setup(f));

  /* Thank-you page: pick the trial class */
  const th = $('[data-thanks]');
  const thanks = async () => {
    const l = lead() || local, box = $('.slots', th), m = $('.msg', th); m.textContent = '';
    if (!l) { $('h1', th).textContent = 'Let’s get you on the mat'; $('.lead-p', th).textContent = 'Fill in the short form first and then pick your class.'; box.innerHTML = '<a class="btn gold" href="/free-trial">Book a free trial</a>'; return; }
    $('h1', th).textContent = `You’re in, ${l.first}. Now pick your class.`;
    const book = async (key, b) => {
      const c = S.findClass(C, key); $$('button', box).forEach(x => { x.disabled = true; }); m.className = 'msg'; m.textContent = 'Saving…';
      try { if (!P) await post('/api/trial', { token: l.token, key }); mem.set('pick', null); track('trial_booked'); $$('button', box).forEach(x => x.classList.toggle('on', x === b)); $('h1', th).textContent = 'See you on the mat'; $('.lead-p', th).textContent = `${c.title}, ${S.longDate(c.iso)} at ${S.time(c.start)}. Arrive a few minutes early and tell the coach it’s your first time.`; m.textContent = P ? 'Preview: nothing was sent. On the live site this trial is saved, the gym is alerted and a confirmation text goes out if they agreed to texts.' : 'Your class is saved. Need to change it? Pick another time.'; }
      catch (x) { m.className = 'msg bad'; m.textContent = x.message || callUs; } finally { $$('button', box).forEach(x => { x.disabled = false; }); }
    };
    const want = l.who === 'child' ? 'kids' : 'adult', list = S.upcoming(C, 14, c => l.program ? c.program === l.program : c.who === want).slice(0, 9), p = S.findClass(C, mem.get('pick'));
    if (p && S.minutesUntil(p.iso, p.start, S.now()) > 0 && !list.some(c => c.key === p.key)) list.unshift(p);
    box.innerHTML = list.map(c => `<button data-k="${esc(c.key)}"><b>${esc(c.title)}</b>${S.longDate(c.iso)}, ${S.time(c.start)}</button>`).join('');
    box.onclick = e => { const b = e.target.closest('button'); if (b) book(b.dataset.k, b); };
    if (p) { const b = $(`[data-k="${CSS.escape(p.key)}"]`, box); if (b) book(p.key, b); }
  };
  if (th) { if (P) addEventListener('titan:page', () => { if (path() === '/thank-you') thanks(); }); if (path() === '/thank-you') thanks(); }

  /* Chat */
  const chat = $('.chat'), log = $('.log'), ask = $('.ask'), q = $('#chat-q'), talk = mem.get('talk') || []; let back, busy, started;
  const down = () => { log.scrollTop = 1e7; }, say = (cls, t) => { const p = document.createElement('p'); p.className = cls; p.textContent = t; log.append(p); down(); return p; };
  const links = l => { if (!l.length) return; const d = document.createElement('div'); d.className = 'acts'; l.forEach(([h, t]) => { const a = document.createElement('a'); a.href = h; a.textContent = t; d.append(a); }); log.append(d); down(); };
  const contact = () => {
    if ($('form', log)) return down(); const f = document.createElement('form'); f.className = 'lead'; f.noValidate = true;
    const fld = (k, l, x) => `<div class="fld"><label for="chat-${k}">${l}</label><input id="chat-${k}" name="${k}" ${x}></div>`;
    f.innerHTML = fld('name', 'Full name', 'autocomplete="name" maxlength="60"') + fld('phone', 'Mobile number', 'type="tel" autocomplete="tel" maxlength="20"') + fld('email', 'Email (optional)', 'type="email" autocomplete="email" maxlength="120"') +
      `<div class="fld"><label for="chat-program">Who’s training, and in what?</label><select id="chat-program" name="program"><option value="">Teen or adult, not sure yet</option><option value="child">My child, not sure yet</option>${C.programs.map(p => `<option value="${p.slug}">${esc(p.name)}</option>`).join('')}</select></div><label class="consent"><input type="checkbox" id="chat-consent" name="consent"><span>Text me my class details. ${esc(D.consent)} <a href="/privacy">Privacy and terms</a></span></label><div class="hp" aria-hidden="true"><input name="website" aria-label="Website" tabindex="-1" autocomplete="off"></div><button class="btn gold">Send to the gym</button><p class="msg" role="status"></p>`;
    log.append(f); setup(f, true); down();
  };
  const reply = r => { links(r.links); if (r.contact) contact(); };
  const openChat = () => { back = document.activeElement; chat.hidden = false; $('.fab').hidden = true; if (!started) { started = 1; track('chat_open'); { const h = S.now().min / 60; say('ai', (h < 12 ? 'Good morning. ' : h < 17 ? 'Good afternoon. ' : 'Good evening. ') + D.greeting); } talk.forEach(x => say(x.role === 'user' ? 'me' : 'ai', x.content)); if (talk.length) $('.sug').hidden = true; } q.focus(); };
  const shut = () => { chat.hidden = true; $('.fab').hidden = false; (back?.isConnected && back.offsetParent ? back : $('.fab')).focus(); };
  async function send(t) {
    t = t.trim(); if (!t || busy) return; busy = true; $('button', ask).disabled = true; q.value = ''; $('.sug').hidden = true; say('me', t); talk.push({ role: 'user', content: t }); const p = say('ai', 'One moment…');
    try { const r = P ? await P.ask(talk.slice(-15), x => { p.textContent = x || 'One moment…'; down(); }) : await post('/api/chat', { messages: talk.slice(-15) }); const text = r.text || 'Here you go.'; p.textContent = text; talk.push({ role: 'assistant', content: text }); mem.set('talk', talk.slice(-20)); reply(r); }
    catch { const r = S.basicAnswer(C, t); p.textContent = r.text; talk.push({ role: 'assistant', content: r.text }); reply(r); }
    busy = false; $('button', ask).disabled = false; down();
  }
  // On the homepage the floating button waits until the hero has scrolled by, so it never covers the main buttons.
  const hero = $('.hero'), float = () => $('.fab').classList.toggle('wait', !!hero?.offsetParent && scrollY < innerHeight * .5);
  addEventListener('scroll', float, { passive: true }); addEventListener('titan:page', float); float();
  ask.onsubmit = e => { e.preventDefault(); send(q.value); };
  $('.sug').onclick = e => { if ('form' in e.target.dataset) { $('.sug').hidden = true; say('ai', 'Happy to. Leave your details here and the gym will set it up with you.'); contact(); } else if (e.target.tagName === 'BUTTON') send(e.target.textContent); };
  $('header button', chat).onclick = shut; chat.onkeydown = e => { if (e.key === 'Escape') shut(); };

  addEventListener('click', e => {
    const t = e.target.closest('[data-class],[data-try],[data-chat],[data-photo],[data-track],a[href^="tel:"],a[href^="sms:"]'); if (!t) return;
    if (t.dataset.class) details(t.dataset.class);
    else if (t.dataset.try) { mem.set('pick', t.dataset.try); dlg.close(); if (path() === '/free-trial') $$('form[data-lead]').forEach(picked); go('/free-trial'); if (P) $$('form[data-lead]').forEach(picked); }
    else if ('chat' in t.dataset) openChat();
    else if (t.dataset.photo) { const yt = /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/.exec(t.dataset.video || ''); show(yt && !P ? `<iframe title="${esc(t.dataset.cap)}" src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1" allow="autoplay; fullscreen" allowfullscreen></iframe><p>${esc(t.dataset.cap)}</p>` : `<img src="${esc($('img', t).getAttribute('src'))}" alt=""><p>${esc(t.dataset.cap)}</p>`, 'photo'); }
    else track(t.dataset.track || (t.getAttribute('href').startsWith('sms:') ? 'text_click' : 'phone_click'));
  });
}
