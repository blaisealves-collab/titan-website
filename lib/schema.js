// Describes everything the owner can edit. The dashboard builds its forms from this, and the server checks saves against it.
const S = require('../public/shared.js');
const lv = Object.entries(S.LEVELS).filter(([k]) => k !== 'new'), who = Object.entries(S.WHO);
const f = (key, label, type = 'text', help = '', options) => ({ key, label, type, help, options });

exports.lists = {
  schedule: { label: 'Class schedule', one: 'class', fields: [
    f('title', 'Class name'), f('day', 'Day', 'day'), f('start', 'Starts', 'time'), f('end', 'Ends', 'time'),
    f('program', 'Program page', 'program'), f('who', 'For', 'select', '', who), f('ages', 'Ages shown', 'text', 'For example: Ages 8 to 12'),
    f('level', 'Experience', 'select', '', lv), f('note', 'More information', 'long', 'Shown when someone clicks the class.')] },
  programs: { label: 'Programs', one: 'program', fields: [
    f('name', 'Program name'), f('visible', 'Show on website', 'bool'), f('box', 'Show as a photo box on the homepage and Programs page', 'bool'), f('slug', 'Web address', 'slug', 'Lowercase words with dashes. Changing it breaks old links.'), f('who', 'For', 'select', '', who.slice(0, 2)), f('ages', 'Ages'),
    f('headline', 'Headline'), f('summary', 'One or two sentence summary', 'long', 'Also used on cards and by the chatbot.'), f('about', 'Description', 'long', 'Leave a blank line between paragraphs.'),
    f('fit', 'Who it is for (one per line)', 'lines'), f('benefits', 'Benefits (one per line)', 'lines'), f('need', 'Experience needed', 'long'),
    f('photo', 'Main photo', 'photo'), f('photo2', 'Second photo', 'photo'), f('alt', 'Main photo description', 'text', 'For blind visitors and search engines.'), f('alt2', 'Second photo description'),
    f('faqs', 'Questions and answers', 'qa'), f('seoTitle', 'Google title', 'text', 'About 60 characters.'), f('seoDesc', 'Google description', 'long', 'About 155 characters.')] },
  events: { label: 'Events and seminars', one: 'event', fields: [f('title', 'Event name'), f('date', 'Date', 'date'), f('start', 'Starts', 'time?'), f('end', 'Ends', 'time?'), f('details', 'Details', 'long'), f('photo', 'Photo', 'photo'), f('link', 'Sign-up link (optional)', 'url')] },
  coaches: { label: 'Coaches', one: 'coach', fields: [f('name', 'Name'), f('role', 'Role', 'text', 'For example: Head jiu jitsu coach'), f('photo', 'Photo', 'photo'), f('styles', 'Teaches', 'text', 'For example: Gi, No-Gi, Kids'), f('bio', 'Story and credentials', 'long'), f('instagram', 'Instagram link', 'url')] },
  reviews: { label: 'Member reviews', one: 'review', fields: [f('name', 'Name'), f('text', 'Review, word for word', 'long')] },
  faqs: { label: 'New member FAQ', one: 'question', fields: [f('q', 'Question'), f('a', 'Answer', 'long')] },
  gallery: { label: 'Photo and video gallery', one: 'item', fields: [f('photo', 'Photo', 'photo'), f('caption', 'Description'), f('video', 'YouTube link (optional)', 'url', 'Adds a play button that opens the video.')] },
  campaigns: { label: 'Postcards and QR codes', one: 'campaign', fields: [f('name', 'Campaign name', 'text', 'Only you see this.'), f('slug', 'Short code', 'slug', 'The page is yoursite.com/go/this-code'), f('headline', 'Headline on the page'), f('text', 'Offer details', 'long'), f('program', 'Program', 'program'), f('photo', 'Photo', 'photo')] }
};
// Photo spots that are part of the site text section, shown on the Photos screen.
exports.spots = [['heroPhoto', 'Homepage, top'], ['newPhoto', 'Homepage, beginners'], ['formPhoto', 'Homepage, free class form'], ['aboutPhoto', 'About page']];
exports.singles = {
  promo: { label: 'Offer banner', fields: [f('on', 'Show the banner', 'bool'), f('text', 'Banner text'), f('button', 'Button text'), f('link', 'Button goes to', 'path', 'A page on this site, like /free-trial'), f('ends', 'Hide after this date', 'date?')] },
  sms: { label: 'Automatic texts', help: 'Use {first} for their name, {program}, {class} for the class and time, and {phone} for the gym number. Clear a box to stop that text.', fields: [
    f('welcome', 'Welcome text, sent when the form is submitted', 'long', 'Keep "Reply STOP to opt out" in this one.'), f('trial', 'Trial booked text', 'long'), f('reminder', 'Reminder, sent the day before a trial', 'long')] },
  notify: { label: 'New lead alerts', help: 'Where to alert you the moment a lead comes in.', fields: [f('phone', 'Your mobile number', 'phone'), f('email', 'Your email', 'email')] },
  bot: { label: 'Chat assistant', help: 'It already knows your schedule, programs, coaches, events and FAQs.', fields: [f('greeting', 'First message', 'long', 'New Jersey requires chat bots to say they are automated at the start, so keep that part.'), f('knowledge', 'Extra facts it may use', 'long', 'Add anything people ask about: prices, parking, what to bring, family plans. It uses good judgment on general questions, but will not guess prices, times or policies.')] },
  site: { label: 'Website text and contact details', fields: [
    f('name', 'Gym name'), f('heroTitle', 'Homepage headline'), f('heroText', 'Homepage introduction', 'long'), 
    f('newTitle', 'Beginner section headline'), f('newText', 'Beginner section text', 'long'), f('aboutTitle', 'About headline'), f('aboutText', 'About text', 'long'), f('coachTitle', 'Coaching headline'), f('coachText', 'Coaching text', 'long'),
    f('phone', 'Phone'), f('email', 'Email', 'email'), f('address', 'Address'), f('instagram', 'Instagram link', 'url'), f('facebook', 'Facebook link', 'url'), f('youtube', 'YouTube link', 'url'),
    ...exports.spots.map(([k, l]) => ({ ...f(k, l, 'photo'), hidden: true })), { ...f('holidays', 'Close on major holidays', 'bool'), hidden: true }, { ...f('closedDates', 'Days off', 'dates'), hidden: true }] },
  tracking: { label: 'Google and search', fields: [f('ga4', 'Google Analytics ID', 'ga4', 'Starts with G-'), f('placeId', 'Google Place ID', 'text', 'Shows live Google reviews. Also needs the Google key described in the README.'), f('searchConsole', 'Search Console code', 'text', 'The content value of the verification tag.'), f('homeTitle', 'Homepage Google title'), f('homeDesc', 'Homepage Google description', 'long')] }
};

const text = (v, n) => String(v ?? '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n);
function clean(field, v, C) {
  const bad = m => { throw new Error(field.label + ': ' + m); };
  const opt = field.type.endsWith('?'), type = field.type.replace('?', '');
  if (type === 'bool') return !!v;
  if (type === 'day') return Number.isInteger(+v) && +v >= 0 && +v < 7 ? +v : bad('choose a day');
  if (type === 'select') return field.options.some(o => o[0] === v) ? v : bad('choose an option');
  if (type === 'lines') return (Array.isArray(v) ? v : String(v || '').split('\n')).map(x => text(x, 300)).filter(Boolean).slice(0, 30);
  if (type === 'dates') return (Array.isArray(v) ? v : String(v || '').split('\n')).map(x => text(x, 20)).filter(Boolean).map(x => S.isDate(x) ? x : bad('"' + x + '" should look like 2026-12-25'));
  if (type === 'qa') return (Array.isArray(v) ? v : []).map(x => ({ q: text(x?.q, 300), a: text(x?.a, 3000) })).filter(x => x.q && x.a).slice(0, 30);
  const s = text(v, type === 'long' ? 8000 : 300);
  if (type === 'time') return /^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : opt && !s ? '' : bad('enter a time');
  if (type === 'date') return S.isDate(s) ? s : opt && !s ? '' : bad('enter a date');
  if (type === 'slug') return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) ? s : bad('use lowercase letters, numbers and dashes');
  if (type === 'program') return !s || C.programs.some(p => p.slug === s) ? s : bad('that program no longer exists');
  if (type === 'photo') return !s || /^\/(img|uploads)\/[\w.-]+$/.test(s) ? s : bad('upload the photo again');
  if (type === 'path') return !s || /^\/[\w/-]*$/.test(s) ? s : bad('start with a slash, like /free-trial');
  if (type === 'url') return !s || /^https:\/\/[^\s"<>]+$/.test(s) ? s : bad('paste a full link starting with https://');
  if (type === 'email') return !s || S.isEmail(s) ? s : bad('check the address');
  if (type === 'phone') return !s ? '' : S.cleanPhone(s) || bad('enter a 10-digit US number');
  if (type === 'ga4') return !s || /^G-[A-Z0-9]{4,20}$/.test(s) ? s : bad('it should look like G-ABC123XYZ');
  return s;
}
const row = (fields, v, C) => Object.fromEntries(fields.map(x => [x.key, clean(x, v?.[x.key], C)]));
exports.check = (key, value, C) => {
  if (exports.singles[key]) return row(exports.singles[key].fields, value, C);
  const L = exports.lists[key];
  if (!L || !Array.isArray(value) || value.length > 300) throw new Error('Unknown section');
  const seen = new Set();
  return value.map((v, i) => {
    const id = /^[\w-]{1,40}$/.test(v?.id || '') ? v.id : Math.random().toString(36).slice(2, 10);
    const out = { id, ...row(L.fields, v, C) }, head = L.fields.find(x => ['title', 'name', 'q'].includes(x.key));
    if (head && !out[head.key]) throw new Error(head.label + ' is missing on item ' + (i + 1));
    if (key === 'schedule' && S.toMin(out.end) <= S.toMin(out.start)) throw new Error(out.title + ' ends before it starts');
    for (const u of [id, out.slug && 'slug:' + out.slug]) if (u) { if (seen.has(u)) throw new Error('Two items share the web address "' + (out.slug || id) + '"'); seen.add(u); }
    return out;
  });
};
