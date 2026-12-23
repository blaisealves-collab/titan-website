const S = require('../public/shared.js'), { esc, time } = S;
const BASE = () => (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const V = process.env.PREVIEW ? '' : '?v=' + Date.now().toString(36);
const paras = t => String(t || '').split(/\n{2,}/).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const fs = require('fs'), IMG = require('path').join(__dirname, '../public/img/'), size = {};
// Built-in photos have small and full WebP versions, so phones download far less.
const set = src => { const n = /^\/img\/([\w-]+)\.jpg$/.exec(src)?.[1]; if (!n) return ''; size[n] ??= fs.existsSync(IMG + n + '-800.webp') ? jpegWidth(IMG + n + '.jpg') : 0; return size[n] ? ` srcset="/img/${n}-800.webp ${Math.min(799, size[n] - 1)}w, /img/${n}.webp ${size[n]}w"` : ''; };
function jpegWidth(f) { const d = fs.readFileSync(f); for (let i = 2; i < d.length;) { const m = d[i + 1]; if (m >= 0xc0 && m <= 0xc3) return d.readUInt16BE(i + 7); i += 2 + d.readUInt16BE(i + 2); } return 0; }
const img = (src, alt, x = '', sizes = '100vw') => src ? `<img src="${esc(src)}"${set(src) && set(src) + ` sizes="${sizes}"`} alt="${esc(alt || '')}" ${x.includes('eager') ? 'fetchpriority="high"' : x.includes('now') ? '' : 'loading="lazy"'} decoding="async" ${x.replace(/eager|now/, '')}>` : '';
// Built-in photos have a written description. A replaced photo gets a neutral one.
const ALT = { '/img/hero-sparring.jpg': 'A Titan coach watches members spar on the red mats', '/img/shadowboxing.jpg': 'Members shadowbox and practice kicks during class', '/img/handshake.jpg': 'A Titan coach shakes a young student’s hand at a belt promotion', '/img/band-shadowboxing.jpg': 'Members shadowbox together during class', '/img/coach.jpg': 'A Titan coach watches members spar on the red mats' };
const slot = (C, k, x, sizes) => img(C.site[k], ALT[C.site[k]] || 'Training at Titan Mixed Martial Arts', x, sizes);
const progs = C => C.programs.filter(p => p.visible), boxes = C => progs(C).filter(p => p.box);
const futureEvents = C => C.events.filter(e => e.date >= S.now().iso).sort((a, b) => a.date.localeCompare(b.date));
const maps = C => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent('Titan Mixed Martial Arts, ' + C.site.address);
// One wording for reaching the gym, everywhere on the site.
const reach = (C, a = 'Call or text') => `${a} <a href="tel:${S.cleanPhone(C.site.phone)}">${esc(C.site.phone)}</a>`, smsTo = C => 'sms:' + S.cleanPhone(C.site.phone);
const gReviews = C => 'https://www.google.com/maps/search/?api=1&query=Titan+Mixed+Martial+Arts+South+Amboy+NJ' + (C.tracking.placeId ? '&query_place_id=' + encodeURIComponent(C.tracking.placeId) : '');
const promoOn = C => C.promo.on && C.promo.text && (!C.promo.ends || C.promo.ends >= S.now().iso);
const CONSENT = 'I agree to receive automated texts from Titan Mixed Martial Arts at this number about my request and trial class. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. Agreeing is not required to train.';
exports.CONSENT = CONSENT;

function business(C) {
  const m = /^(.*), ([^,]+), ([A-Z]{2}) (\d{5})$/.exec(C.site.address) || [];
  return { '@context': 'https://schema.org', '@type': 'SportsActivityLocation', '@id': BASE() + '/#gym', name: C.site.name, url: BASE() + '/', telephone: S.cleanPhone(C.site.phone), email: C.site.email, image: BASE() + '/img/share.jpg', logo: BASE() + '/img/favicon.png',
    address: { '@type': 'PostalAddress', streetAddress: m[1] || C.site.address, addressLocality: m[2], addressRegion: m[3], postalCode: m[4], addressCountry: 'US' }, areaServed: ['South Amboy', 'Sayreville', 'Old Bridge', 'Perth Amboy'].map(n => ({ '@type': 'City', name: n + ', NJ' })),
    sameAs: [C.site.instagram, C.site.facebook, C.site.youtube].filter(Boolean), hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Classes', itemListElement: progs(C).map(p => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: p.name, description: p.summary, url: BASE() + '/programs/' + p.slug } })) } };
}
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const faqLd = l => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: l.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
const crumbs = l => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: l.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: BASE() + p })) });

const faqList = l => `<div class="faq">${l.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a).replace(/\n/g, '<br>')}</p></details>`).join('')}</div>`;
const cta = (label = 'Book a free trial', cls = '', href = '/free-trial') => `<a class="btn ${cls}" href="${href}">${label}</a>`;

function form(C, uid, o = {}) {
  const F = (k, label, input) => `<div class="fld"><label for="${uid}-${k}">${label}</label>${input}</div>`;
  const opt = (v, t, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(t)}</option>`;
  const p = progs(C).find(x => x.slug === o.program);
  return `<form class="lead" data-lead novalidate>
<p class="picked" hidden><span></span><button type="button">Change</button></p>
${F('name', 'Full name', `<input id="${uid}-name" name="name" autocomplete="name" maxlength="60" required>`)}
${F('phone', 'Mobile number', `<input id="${uid}-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required>`)}
${F('email', 'Email <small>(optional)</small>', `<input id="${uid}-email" name="email" type="email" autocomplete="email" maxlength="120">`)}
${F('program', 'Who’s training, and in what?', `<select id="${uid}-program" name="program"><optgroup label="Teens and adults">${progs(C).filter(x => x.who !== 'kids').map(x => opt(x.slug, x.name, x.slug === o.program)).join('')}${opt('', 'Not sure yet', !p)}</optgroup><optgroup label="Kids">${progs(C).filter(x => x.who === 'kids').map(x => opt(x.slug, x.name + ', ' + x.ages.toLowerCase(), x.slug === o.program)).join('')}${opt('child', 'Not sure yet, for my child')}</optgroup></select>`)}
<label class="consent"><input type="checkbox" id="${uid}-consent" name="consent"><span>Text me my class details. ${CONSENT} <a href="/privacy">Privacy and terms</a></span></label>
<div class="hp" aria-hidden="true"><label>Website<input name="website" id="${uid}-website" tabindex="-1" autocomplete="off"></label></div>
<button class="btn gold">${esc(o.button || 'Book my free trial')}</button><p class="msg" role="status"></p></form>`;
}
const classList = l => `<ul class="times">${l.map(([d, t, n]) => `<li><b>${d}</b><span>${t}</span><span>${n}</span></li>`).join('')}</ul>`;
function programTimes(C, slug) {
  return classList([1, 2, 3, 4, 5, 6, 0].flatMap(d => C.schedule.filter(c => c.day === d && c.program === slug).sort((a, b) => S.toMin(a.start) - S.toMin(b.start)).map(c => [S.DAYS[d], time(c.start) + ' to ' + time(c.end), esc(c.title)])));
}
const reviews = (C, g) => {
  const live = g?.reviews?.length, list = live ? g.reviews : C.reviews; if (!list.length) return '';
  const stars = n => `<span class="stars" role="img" aria-label="${n} out of 5 stars">${'★'.repeat(Math.round(n))}</span>`;
  const one = r => `<blockquote>${r.rating ? stars(r.rating) : ''}<p>“${esc(r.text)}”</p><cite>${r.photo ? `<img src="${esc(r.photo)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer">` : ''}<span>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)}</a>` : esc(r.name)}${r.when ? `<small>${esc(r.when)}</small>` : ''}</span></cite></blockquote>`;
  const more = `<a class="btn dark" href="${esc(g?.url || gReviews(C))}" target="_blank" rel="noopener">${live && g.count ? `Read all ${g.count} reviews on Google` : 'Read our Google reviews'}</a>`;
  if (live) return `<section class="band bone said"><div class="in"><div class="sh"><div><h2>${Number(g.rating).toFixed(1)} on Google</h2><p class="score">${stars(g.rating)} from ${g.count} reviews</p></div>${more}</div><div class="greviews" tabindex="0" role="region" aria-label="Google reviews">${list.map(one).join('')}</div><p class="src">Reviews from Google Maps, most relevant first</p></div></section>`;
  const [a, ...b] = list;
  return `<section class="band bone said"><div class="in"><div class="sh"><h2>What members say</h2>${more}</div><div class="quotes">${one(a)}<div>${b.slice(0, 2).map(one).join('')}</div></div></div></section>`;
};
const closing = (C, title = 'Your first class is free', text = "Tell us who's training. We'll help you pick a class and answer any questions before you come in.", o = {}) =>
  `<section class="band close" id="book"><div class="in two"><div><h2>${esc(title)}</h2><p class="lead-p">${esc(text)}</p><p class="or">Rather talk? ${reach(C)}</p></div>${form(C, o.uid || 'f', o)}</div></section>`;
const head = (title, text, photo, alt, extra = '') => `<section class="phead${photo ? '' : ' plain'}">${photo ? img(photo, alt, 'eager') : ''}<div class="in"><h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ''}${extra}</div></section>`;
const coachCards = C => C.coaches.length ? `<div class="coaches">${C.coaches.map(c => `<details class="coach"><summary>${img(c.photo || '/img/favicon.png', c.name)}<span><b>${esc(c.name)}</b>${esc(c.role)}</span></summary><div>${c.styles ? `<p><b>Teaches:</b> ${esc(c.styles)}</p>` : ''}${paras(c.bio)}${c.instagram ? `<a href="${esc(c.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}</div></details>`).join('')}</div>` : '';

const pages = {
  home(C, x) {
    const kids = boxes(C).filter(p => p.who === 'kids'), ad = boxes(C).filter(p => p.who !== 'kids');
    const tile = (p, w) => `<a class="tile ${p.who}" href="/programs/${p.slug}">${img(p.photo, p.alt, 'now', `(max-width:720px) 100vw, ${w}vw`)}<span><b>${esc(p.name)}</b><i>${esc(p.ages)}</i></span></a>`;
    const ev = futureEvents(C).slice(0, 2);
    return { path: '/', title: C.tracking.homeTitle, desc: C.tracking.homeDesc, ld: [business(C)], body: `
<section class="hero">${slot(C, 'heroPhoto', 'eager')}<div class="in"><h1>${esc(C.site.heroTitle).replace(/([.!?]) /, '$1<br>')}</h1><div class="under"><p>${esc(C.site.heroText)}</p><div class="go">${cta('Book a free trial', 'gold')}${cta('Class schedule', 'line', '/schedule')}</div></div></div></section>
<section class="tiles" aria-label="Programs"><div class="kidrow">${kids.map(p => tile(p, 50)).join('')}</div><div class="adrow">${ad.map(p => tile(p, 50)).join('')}</div></section>
<section class="band fight"><div class="in"><div class="sh"><h2>Next on the mat</h2>${cta('Full schedule', 'line', '/schedule')}</div><div data-next>${S.rows(C)}</div></div></section>
<section class="first">${slot(C, 'newPhoto', '', '(max-width:900px) 100vw, 55vw')}<div><h2>${esc(C.site.newTitle)}</h2><p>${esc(C.site.newText)}</p>${cta('Try a class free', 'dark')}<a class="link" href="/new-members">What to expect</a></div></section>
${ev.length ? `<section class="band"><div class="in"><h2>Coming up</h2>${eventList(ev)}</div></section>` : ''}
${reviews(C, x.google)}
<section class="trial last" id="book">${slot(C, 'formPhoto')}<div class="in two"><div><h2>Your first class is free</h2><p class="lead-p">Leave your number, or text us. We’ll help you pick a class and answer any questions before you come in.</p><p><b>Month to month. No yearly contracts.</b></p><p>${esc(C.site.address)}<br>${reach(C)}</p></div>${form(C, 'home')}</div></section>` };
  },
  programs(C) {
    return { path: '/programs', title: 'Martial Arts Programs for Kids & Adults | Titan MMA, South Amboy', desc: 'Kids martial arts, Brazilian Jiu-Jitsu, kickboxing and MMA in South Amboy, NJ. Find the right program by age and goal, then try a class free.', ld: [crumbs([['Home', '/'], ['Programs', '/programs']])], body:
      head('Find your place on the mat', 'Every program welcomes beginners. Pick by age, pick by interest, or ask and we’ll help.', '/img/band-grappling.jpg', 'Members grapple in pairs during class') +
      `<div class="plist">${boxes(C).map(p => `<section class="split ${p.who}">${img(p.photo, p.alt)}<div><p class="tag ${p.who}">${esc(p.ages)}</p><h2>${esc(p.name)}</h2><p>${esc(p.summary)}</p><div class="go">${cta('See the program', 'gold', '/programs/' + p.slug)}${cta('Try it free', 'text', '/free-trial?program=' + p.slug)}</div></div></section>`).join('')}</div>` + closing(C, 'Not sure which one?', 'Leave your details and we’ll help you choose. No pressure, just a conversation.', { uid: 'progs', button: 'Help me get started' }) };
  },
  program(C, x, p) {
    return { path: '/programs/' + p.slug, title: p.seoTitle || p.name + ' in South Amboy, NJ | Titan MMA', desc: p.seoDesc || p.summary, image: p.photo, ld: [crumbs([['Home', '/'], ['Programs', '/programs'], [p.name, '/programs/' + p.slug]]), { '@context': 'https://schema.org', '@type': 'Service', serviceType: p.name, name: p.name, description: p.summary, provider: { '@id': BASE() + '/#gym' }, areaServed: 'South Amboy, NJ', audience: { '@type': 'PeopleAudience', audienceType: p.ages } }, ...(p.faqs.length ? [faqLd(p.faqs)] : [])], body: `
<section class="phead prog">${img(p.photo, p.alt, 'eager')}<div class="in"><p class="tag ${p.who}">${esc(p.name)}, ${esc(p.ages.toLowerCase())}</p><h1>${esc(p.headline || p.name)}</h1><p>${esc(p.summary)}</p><div class="go">${cta('Try a class free', 'gold', '#book')}${cta('See class times', 'line', '#times')}</div></div></section>
<section class="band"><div class="in two"><div><h2>What it’s like</h2><div class="copy">${paras(p.about)}</div></div>${img(p.photo2, p.alt2, 'class="tall"')}</div></section>
<section class="band bone"><div class="in two"><div><h2>Who it’s for</h2><ul class="big">${p.fit.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div><div><h2>What you’ll build</h2><ul class="big">${p.benefits.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div></div><div class="in need"><h3>Experience needed</h3><p>${esc(p.need)}</p></div></section>
<section class="band" id="times"><div class="in two"><div><h2>Class times</h2><p class="lead-p">Any of these can be your free trial.</p>${cta('Full schedule', 'line', '/schedule')}</div>${programTimes(C, p.slug)}</div></section>
${p.faqs.length ? `<section class="band coal"><div class="in two"><h2>Good questions</h2>${faqList(p.faqs)}</div></section>` : ''}
${closing(C, 'Try ' + p.name + ' free', p.who === 'kids' ? 'Bring your child in for a class and see how they do. We’ll be in touch to set it up.' : 'Come in for one class and see how it feels. We’ll be in touch to set it up.', { uid: p.slug, program: p.slug })}` };
  },
  schedule(C) {
    return { path: '/schedule', title: 'Class Schedule | Titan MMA, South Amboy NJ', desc: 'Weekly schedule for kids martial arts, Brazilian Jiu-Jitsu, kickboxing, MMA and open mat at Titan in South Amboy, NJ. Pick a class and try it free.', ld: [crumbs([['Home', '/'], ['Schedule', '/schedule']])], body: `
${head('Class schedule', 'Tap a class to see details, then try it free.')}
<section class="band sched" data-sched><div class="in"><div class="filters"><div class="seg" role="group" aria-label="Age group"><button data-w="" aria-pressed="true">Everyone</button><button data-w="kids" aria-pressed="false">Kids</button><button data-w="adult" aria-pressed="false">Teens and adults</button></div></div>
<div class="wnav"><button data-wk="-1" aria-label="Previous week">&#8592;</button><b aria-live="polite">This week</b><button data-wk="1" aria-label="Next week">&#8594;</button><span class="key"><i class="kids">Kids</i><i class="adult">Teens and adults</i><i class="all">Open mat</i></span></div>
<div class="days" role="group" aria-label="Day"></div><div class="week">${S.week(C, S.monday(S.now().iso))}</div><p class="fine">${C.site.holidays !== false ? 'We’re closed on major holidays. ' : ''}Not sure about a date? ${reach(C)} to confirm.</p></div></section>${closing(C, 'Can’t decide?', 'Tell us who’s training and when you’re free. We’ll suggest a class.', { uid: 'sched' })}` };
  },
  about(C, x) {
    return { path: '/about', title: 'About Titan Mixed Martial Arts | South Amboy, NJ Gym', desc: 'Meet Titan Mixed Martial Arts in South Amboy, NJ: modern training, traditional values and a welcoming community for kids and adults.', ld: [business(C), crumbs([['Home', '/'], ['About', '/about']])], body:
      head(C.site.aboutTitle, '', '/img/band-shadowboxing.jpg', 'Members shadowbox during class') +
      `<section class="band"><div class="in two"><div class="copy big-copy">${paras(C.site.aboutText)}</div>${slot(C, 'aboutPhoto', 'class="tall"', '(max-width:900px) 100vw, 50vw')}</div></section>
<section class="band bone"><div class="in two"><h2>${esc(C.site.coachTitle)}</h2><div class="copy big-copy">${paras(C.site.coachText)}${coachCards(C)}</div></div></section>
<section class="gal" id="photos" aria-label="Photos">${C.gallery.map(g => `<button data-photo="${esc(g.photo)}" data-video="${esc(g.video)}" data-cap="${esc(g.caption)}">${img(g.photo, g.caption, '', '(max-width:720px) 100vw, 34vw')}${g.video ? '<span class="play">Play video</span>' : ''}</button>`).join('')}</section>${closing(C, undefined, undefined, { uid: 'about' })}` };
  },
  events(C) {
    const l = futureEvents(C);
    return { path: '/events', title: 'Events & Seminars | Titan MMA, South Amboy NJ', desc: 'Upcoming seminars, special classes and events at Titan Mixed Martial Arts in South Amboy, NJ.', noindex: !l.length, ld: l.map(e => ({ '@context': 'https://schema.org', '@type': 'SportsEvent', name: e.title, startDate: e.date + (e.start ? 'T' + e.start : ''), description: e.details, location: { '@type': 'Place', name: C.site.name, address: C.site.address } })), body: head('Events and seminars', l.length ? 'Special training, guest coaches and gym events.' : '') +
      `<section class="band"><div class="in">${l.length ? eventList(l) : `<h2>Nothing scheduled right now</h2><p class="lead-p">New events are posted here first. In the meantime, there’s class every day this week.</p><div class="go">${cta('See the schedule', 'gold', '/schedule')}${C.site.instagram ? `<a class="btn line" href="${esc(C.site.instagram)}" target="_blank" rel="noopener">Follow on Instagram</a>` : ''}</div>`}</div></section>` };
  },
  newMembers(C) {
    return { path: '/new-members', title: 'New to Martial Arts? Start Here | Titan MMA, South Amboy NJ', desc: 'Never trained before? What to expect at your first martial arts class in South Amboy, NJ, what to wear and how to start free.', ld: [faqLd(C.faqs), crumbs([['Home', '/'], ['New members', '/new-members']])], body: head(C.site.newTitle, C.site.newText, '/img/partners.jpg', 'Two students practice a partner drill', `<div class="go">${cta('Book a free trial', 'gold')}</div>`) +
      `<section class="band"><div class="in"><h2>How your first class works</h2><ol class="steps"><li><b>Request your free trial</b><span>Tell us who’s training and what interests you. It takes about a minute.</span></li><li><b>Pick a class</b><span>Choose a time that suits you, or let us suggest one.</span></li><li><b>Come in and try it</b><span>Introduce yourself to the coach and say it’s your first time. They’ll take it from there.</span></li></ol></div></section>
<section class="band bone"><div class="in two"><h2>Questions people ask before day one</h2>${faqList(C.faqs)}</div></section>${closing(C, undefined, undefined, { uid: 'new' })}` };
  },
  contact(C) {
    const s = C.site;
    return { path: '/contact', title: 'Contact & Directions | Titan MMA, 1866 Route 35 N, South Amboy', desc: `Visit Titan Mixed Martial Arts at ${s.address}. Call or text ${s.phone}, get directions or request a free class.`, ld: [business(C)], body: head('Come see the gym', '') +
      `<section class="band where"><div class="in two"><div><address>${esc(s.address).replace(', ', '<br>')}</address><div class="go"><a class="btn gold" href="${maps(C)}" target="_blank" rel="noopener" data-track="directions">Get directions</a><a class="btn line" href="tel:${S.cleanPhone(s.phone)}">Call ${esc(s.phone)}</a><a class="btn line" href="${smsTo(C)}">Text us</a></div><p>Email <a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p><p>On Route 35 in South Amboy, close to Sayreville, Old Bridge and Perth Amboy.</p></div><div class="map" data-map="https://www.google.com/maps?q=${encodeURIComponent(s.address)}&amp;output=embed"><a href="${maps(C)}" target="_blank" rel="noopener">Open in Google Maps</a></div></div></section>${closing(C, 'Send us a note', 'Ask a question or request your free class. We’ll get back to you.', { uid: 'contact', button: 'Get in touch' })}` };
  },
  freeTrial(C) {
    return { path: '/free-trial', title: 'Book a Free Martial Arts Class in South Amboy, NJ | Titan MMA', desc: 'Try jiu jitsu, kickboxing, MMA or kids martial arts free at Titan in South Amboy, NJ. No experience needed.', ld: [crumbs([['Home', '/'], ['Free trial', '/free-trial']])], bare: true, body: `<section class="trial">${img(C.site.heroPhoto, '', 'eager')}<div class="in two"><div><h1>One free class. See how it feels.</h1><ul class="big"><li>No experience needed</li><li>Month to month, no yearly contracts</li><li>Kids from age 4, teens and adults</li><li>Jiu jitsu, kickboxing and MMA</li></ul>${C.reviews[2] || C.reviews[0] ? `<blockquote><p>“${esc((C.reviews[2] || C.reviews[0]).text)}”</p><cite>${esc((C.reviews[2] || C.reviews[0]).name)}</cite></blockquote>` : ''}</div>${form(C, 'trial')}</div></section>` };
  },
  campaign(C, x, c) {
    const p = progs(C).find(y => y.slug === c.program);
    return { path: '/go/' + c.slug, campaign: c.slug, title: c.headline + ' | Titan MMA', desc: c.text, noindex: true, bare: true, body: `<section class="trial">${img(c.photo || p?.photo || C.site.heroPhoto, '', 'eager')}<div class="in two"><div><h1>${esc(c.headline)}</h1><div class="lead-p">${paras(c.text)}</div>${p ? programTimes(C, p.slug) : ''}<p>${esc(C.site.address)}</p></div>${form(C, 'go', { program: c.program })}</div></section>${reviews(C, x.google)}` };
  },
  thanks(C) {
    return { path: '/thank-you', title: 'Thank you | Titan MMA', desc: 'Pick a time for your free class.', noindex: true, bare: true, body: `<section class="band thanks" data-thanks><div class="in"><h1>You’re in. Now pick your class.</h1><p class="lead-p">We have your request and we’ll be in touch. Save a step and choose the class you’d like to try.</p><div class="slots"></div><p class="msg" role="status"></p><p class="or">None of these work? ${reach(C)} and we’ll find a time.</p></div></section><section class="band bone"><div class="in two"><h2>Before you come in</h2>${faqList(C.faqs.filter(f => /wear|experience|shape/i.test(f.q)))}</div></section>` };
  },
  privacy(C) {
    const s = C.site;
    return { path: '/privacy', title: 'Privacy and Texting Terms | Titan MMA', desc: 'How Titan Mixed Martial Arts handles your information and text messages.', ld: [], body: head('Privacy and texting terms', '') + `<section class="band"><div class="in copy legal"><h2>What we collect</h2><p>When you contact us or request a class, we collect what you enter: name, phone, email, program, who is enrolling, preferred contact time and any message. We also record which pages are visited, and which ad or postcard brought a visitor, using a random visit number that does not identify you.</p><h2>How we use it</h2><p>We use your details to respond, arrange your trial and run the gym. We do not sell them. Services that send our texts and emails, host this site, measure traffic and answer chat questions process information for us.</p><h2>Text messages</h2><p>If you tick the consent box, you will receive automated texts from ${esc(s.name)} about your request and trial class. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help, or contact us at ${esc(s.phone)}. Consent is not a condition of training. Mobile numbers and texting consent are never shared with third parties or affiliates for their marketing.</p><h2>Chat</h2><p>The chat is an automated assistant. Questions typed there are sent to an outside service provider to produce an answer. Please do not enter medical or other private information.</p><h2>Children</h2><p>Forms on this site are for adults. A parent or guardian should enroll a child.</p><h2>Your choices</h2><p>To see, correct or delete your information, email ${esc(s.email)}.</p></div></section>` };
  },
  missing: C => ({ path: '/404', title: 'Page not found | Titan MMA', desc: '', noindex: true, body: head('That page tapped out', 'The page you’re after isn’t here. Try one of these.', '', '', `<div class="go">${cta('Home', 'gold', '/')}${cta('Schedule', 'line', '/schedule')}${cta('Programs', 'line', '/programs')}</div>`) })
};
function eventList(l) { return `<div class="events">${l.map(e => `<article>${img(e.photo, e.title)}<div><time datetime="${e.date}">${S.longDate(e.date)}${e.start ? ', ' + time(e.start) + (e.end ? ' to ' + time(e.end) : '') : ''}</time><h3>${esc(e.title)}</h3>${paras(e.details)}${e.link ? `<a class="btn line" href="${esc(e.link)}" target="_blank" rel="noopener">Sign up</a>` : ''}</div></article>`).join('')}</div>`; }

// Only what a visitor's browser needs. Never include notify, sms, bot knowledge or campaigns here.
exports.publicData = C => ({ site: { phone: C.site.phone, address: C.site.address, closedDates: C.site.closedDates, holidays: C.site.holidays }, schedule: C.schedule, programs: progs(C).map(p => ({ slug: p.slug, name: p.name, visible: true, who: p.who, ages: p.ages, summary: p.summary })), greeting: C.bot.greeting, ga4: C.tracking.ga4, consent: CONSENT });
exports.pages = pages;
exports.shell = (C) => {
  const nav = [['/programs', 'Programs'], ['/schedule', 'Schedule'], ['/about', 'About'], ...(futureEvents(C).length ? [['/events', 'Events']] : []), ['/contact', 'Contact']];
  const s = C.site, tel = S.cleanPhone(s.phone);
  return {
    top: `${promoOn(C) ? `<div class="promo">${esc(C.promo.text)}${C.promo.link ? ` <a href="${esc(C.promo.link)}">${esc(C.promo.button || 'Learn more')}</a>` : ''}</div>` : ''}<header class="top"><div class="in"><a class="logo" href="/"><img src="/img/logo.png" alt="${esc(s.name)}, home" width="780" height="210"></a><button class="menu" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav" aria-label="Main">${nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</nav><a class="btn gold sm" href="/free-trial">Free trial</a></div></header>`,
    foot: `<footer><div class="in"><div><img src="/img/logo.png" alt="" width="780" height="210" loading="lazy"><p>${esc(s.address)}</p><p>Call or text <a href="tel:${tel}">${esc(s.phone)}</a><br><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p></div><nav aria-label="Programs"><b>Programs</b>${progs(C).map(p => `<a href="/programs/${p.slug}">${esc(p.name)}</a>`).join('')}</nav><nav aria-label="Gym"><b>Gym</b>${nav.concat([['/new-members', 'New here?']]).filter(([h], i, a) => h !== '/programs' && a.findIndex(y => y[0] === h) === i).map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</nav><nav aria-label="Follow"><b>Follow</b>${[['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube']].filter(([k]) => s[k]).map(([k, t]) => `<a href="${esc(s[k])}" target="_blank" rel="noopener">${t}</a>`).join('')}<a href="${maps(C)}" target="_blank" rel="noopener">Directions</a></nav></div><div class="in small"><span>© ${S.now().iso.slice(0, 4)} ${esc(s.name)}</span><a href="/privacy">Privacy and texting terms</a></div></footer>
<div class="bar"><a href="tel:${tel}">Call</a><a href="sms:${tel}">Text</a><a class="gold" href="/free-trial">Free trial</a><button data-chat>Ask</button></div>
<button class="fab" data-chat aria-label="Ask the front desk"><img src="/img/favicon.png" alt=""><span>Ask the front desk</span></button>
<section class="chat" role="dialog" aria-label="Titan front desk, automated assistant" hidden><header><img src="/img/favicon.png" alt=""><div><b>Titan front desk</b><small>Automated assistant</small></div><button aria-label="Close chat">&times;</button></header><div class="log" role="log" aria-live="polite"></div><div class="sug"><button>Which class fits me?</button><button>What's on tomorrow?</button><button>What does it cost?</button><button data-form>Book a free trial</button></div><form class="ask"><label class="sr" for="chat-q">Your question</label><input id="chat-q" maxlength="500" placeholder="Ask a question" autocomplete="off"><button class="btn gold sm">Send</button></form></section>
<dialog class="dlg"><button class="shut" aria-label="Close">&times;</button><div></div></dialog>`
  };
};
exports.page = (C, p) => {
  const sh = exports.shell(C), url = BASE() + p.path, image = BASE() + (p.image || '/img/share.jpg');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(p.title)}</title><meta name="description" content="${esc(p.desc)}">${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(C.site.name)}"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0a0a0a">${C.tracking.searchConsole ? `<meta name="google-site-verification" content="${esc(C.tracking.searchConsole)}">` : ''}
<link rel="icon" href="/img/favicon.png"><link rel="preload" href="/fonts/archivo-black.woff" as="font" type="font/woff" crossorigin><link rel="stylesheet" href="/site.css${V}">${(p.ld || []).map(ld).join('')}</head>
<body class="${p.bare ? 'bare' : ''}"${p.campaign ? ` data-campaign="${esc(p.campaign)}"` : ''}><a class="skip" href="#main">Skip to content</a>${sh.top}<main id="main">${p.body}</main>${sh.foot}
<script type="application/json" id="data">${JSON.stringify(exports.publicData(C)).replace(/</g, '\\u003c')}</script><script src="/shared.js${V}" defer></script><script src="/site.js${V}" defer></script></body></html>`;
};
