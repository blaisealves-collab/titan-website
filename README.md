# Titan MMA website

A complete website with its own database, lead tracking, automatic texts, chat front desk and owner dashboard.
It does not use WordPress and has no packages to install or update. It needs Node 22.13 or newer.

- Website: your address
- Dashboard: your address + `/admin`. Five screens: Leads, Schedule, Photos, Website, Settings.

## What works right away, and what needs an account

| Feature | Needs |
| --- | --- |
| Website, dashboard, saved leads, trial booking, QR codes, results | A host and `ADMIN_PASSWORD` only |
| Email alert for each new lead | Resend account and key |
| Automatic texts, text alerts, replies, reminders | Twilio account, phone number and carrier registration |
| AI chatbot | Anthropic API key |
| Google Analytics | Free GA4 property ID, entered in the dashboard |
| Live Google reviews | Google Cloud key (billing account) and your Place ID |

Until something is connected, the site stays honest: leads are still saved, and the receptionist answers basic questions from your schedule and offers a contact form.

## 1. Put it online

**Render (simplest):** put this folder in a private GitHub repository. At render.com choose New > Blueprint and pick the repository. `render.yaml` sets everything up, including the disk. Fill in `PUBLIC_URL` and `ADMIN_PASSWORD`; leave the rest blank until you have them.
Use a paid plan with the disk. Without a disk, leads would be erased on every restart.

**Any other host** (Railway, Fly.io, a VPS): use the `Dockerfile`, mount a permanent disk at `/data`, and set the same variables. Run one copy of the app only.

**Your domain:** test on the temporary address first. Then add titanmixedmartialarts.com under the host's custom domains, change the DNS records it shows you at your domain company, and set `PUBLIC_URL` to the final address. Keep email (MX) records as they are. Old page addresses such as /about-us/ and /contact-us/ redirect on their own. Cancel WordPress hosting only after the new site has run on your domain for a while.

## 2. Email alerts (do this first, it is quick)

Create a Resend account **with the same email address that should receive the alerts**, make an API key and set `RESEND_API_KEY`. Resend's shared sender only delivers to the account owner's address. To send elsewhere, verify your domain in Resend and set `EMAIL_FROM`.
In the dashboard: Settings > New lead alerts > Test email.

## 3. Automatic texts (start early, approval takes time)

1. Create a Twilio account, upgrade it from trial and buy a local number that can text.
2. Register your business for A2P 10DLC in the Twilio Console. US carriers block unregistered business texts. If you have an EIN, register as a Low-Volume Standard brand.
   For "how do people consent", describe the unticked checkbox on `/free-trial` and link to `/privacy`.
3. Create a Messaging Service, add your number, and set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_MESSAGING_SERVICE_SID`.
4. In the Messaging Service under Integration, send incoming messages to `https://YOUR-SITE/api/twilio/inbound` (HTTP POST). This records STOP requests and forwards replies to you.
5. Under Messaging > Geo permissions, allow only the United States. Set a usage alert.
6. Dashboard: add your mobile number under New lead alerts and press Test text.

Texts go only to people who tick the box. STOP is honored by both Twilio and this site. Reminders go out the day before a trial, between 9 AM and 8 PM.

## 4. AI chatbot

Create a key at console.anthropic.com, set `ANTHROPIC_API_KEY`, and set a monthly spend limit there. The bot reads your live schedule, programs, FAQs, events and coaches. Add anything else under Dashboard > Website > Chat assistant.

## 5. Google

- **Business Profile:** claim it and set its website link to `https://YOUR-SITE/?utm_source=google&utm_medium=profile`. For local search this matters more than anything on the website.
- **Analytics:** create a GA4 property and paste the G- ID under Dashboard > Settings > Google and search. In GA4, mark `generate_lead`, `trial_booked` and `phone_click` as key events.
- **Search Console:** add your site, paste the verification code in the same place, then submit `https://YOUR-SITE/sitemap.xml`.
- **Live reviews:** your Titan listing is already set. In Google Cloud (console.cloud.google.com) create a project, add billing, enable **Places API (New)** and create an API key. Restrict the key to that API and set a daily quota. Then set `GOOGLE_MAPS_API_KEY` on your host. The site shows up to five reviews (Google's limit), your star rating and the total count, and checks for changes about once an hour. Until then it shows the reviews saved in the dashboard.

## 6. Postcards

Dashboard > Settings > Postcards and QR codes > Add campaign, then QR code. Each code opens its own page, and Results shows its visits, leads, trials and enrollments. Set `PUBLIC_URL` to your final domain before printing.
For ads, add `?utm_source=facebook&utm_campaign=january` to any link and it is tracked the same way.

## Looking after it

- **Backup:** Settings > Download backup, about once a month. Also turn on your host's disk snapshots, which cover uploaded photos.
- **Restore:** stop the app, replace `titan.db` in the data folder with the backup, delete `titan.db-wal` and `titan.db-shm`, start it again.
- **Forgot the password:** change `ADMIN_PASSWORD` on the host and restart.
- **Check everything:** `npm test` runs the full test suite with stand-ins for outside services. No real messages are sent.
- **Run it on a computer:** copy `.env.example` to `.env`, set `PUBLIC_URL=http://localhost:3000` and a password, then `npm start`.

## Where things are

`server.js` pages and API. `lib/views.js` page layouts. `lib/schema.js` what the dashboard can edit. `lib/notify.js` texts and email. `lib/defaults.js` starting content, used only on first launch. `public/` styles, scripts, photos.
