// Starting content, taken from titanmixedmartialarts.com and the 2026 schedule. After first launch, edit it in the dashboard, not here.
const r = (id, day, start, end, program, title, who, ages, note, level = 'all') => ({ id, day, start, end, program, title, who, ages, level, note });
const K1 = 'Ages 4 to 7', K2 = 'Ages 8 to 12', A = 'Ages 14 and up';
const n = {
  tj: 'Games, drills and real instruction that build balance, coordination and confidence on the mat.', tk: 'Kids learn stance, punches and kicks through active, supervised drills.',
  pj: 'Practical grappling and self-defense, with a steady focus on respect and perseverance.', pk: 'Striking fundamentals and pad work that turn extra energy into focus.',
  gi: 'Jiu jitsu in the traditional uniform. Takedowns, control and submissions, taught step by step.', ng: 'Jiu jitsu without the traditional jacket. A faster pace, with the same attention to technique.',
  ak: 'Punches, kicks, footwork and conditioning, drawing on boxing and Muay Thai.', mm: 'Striking, wrestling and jiu jitsu brought together.', om: 'Open training time to drill and practice. New to the gym? Call or text first and we will point you to the best starting class.'
};
const schedule = [];
[1, 3, 5].forEach(d => schedule.push(r('tj' + d, d, '17:00', '17:45', 'tiny-titans', 'Tiny Titans Jiu Jitsu', 'kids', K1, n.tj), r('pj' + d, d, '17:45', '18:30', 'preteen-titans', 'Preteen Titans Jiu Jitsu', 'kids', K2, n.pj)));
[2, 4].forEach(d => schedule.push(r('tk' + d, d, '17:00', '17:45', 'tiny-titans', 'Tiny Titans Kickboxing', 'kids', K1, n.tk), r('pk' + d, d, '17:45', '18:30', 'preteen-titans', 'Preteen Titans Kickboxing', 'kids', K2, n.pk)));
const J = 'brazilian-jiu-jitsu', KB = 'kickboxing', M = 'mma';
schedule.push(r('gi1', 1, '18:30', '19:30', J, 'Gi Jiu Jitsu', 'adult', A, n.gi), r('ak1', 1, '19:30', '20:30', KB, 'Kickboxing', 'adult', A, n.ak),
  r('mm2', 2, '18:30', '19:30', M, 'MMA', 'adult', A, n.mm), r('ng2', 2, '19:30', '20:30', J, 'No-Gi Jiu Jitsu', 'adult', A, n.ng),
  r('gi3', 3, '18:30', '19:30', J, 'Gi Jiu Jitsu', 'adult', A, n.gi), r('ak3', 3, '19:30', '20:30', KB, 'Kickboxing', 'adult', A, n.ak),
  r('ng4', 4, '18:30', '19:30', J, 'No-Gi Jiu Jitsu', 'adult', A, n.ng), r('ak4', 4, '19:30', '20:30', KB, 'Kickboxing', 'adult', A, n.ak),
  r('mm5', 5, '18:30', '19:30', M, 'MMA', 'adult', A, n.mm), r('om6', 6, '11:00', '12:00', '', 'Open Mat', 'all', '', n.om, 'exp'), r('om0', 0, '12:00', '13:00', '', 'Open Mat', 'all', '', n.om, 'exp'));
const id = l => l.map((x, i) => ({ id: 'd' + (i + 1), ...x }));
const price = { q: 'What does it cost?', a: 'Your first class is free. Memberships are month to month, with no yearly contracts. Call or text 732-707-3325 for current rates.' };

module.exports = {
  schedule,
  programs: id([
    { slug: 'tiny-titans', name: 'Tiny Titans', visible: true, box: true, who: 'kids', ages: K1, headline: 'Big confidence starts small',
      summary: 'Game-based jiu jitsu and kickboxing for ages 4 to 7. Kids have fun while they build coordination, confidence and real skills.',
      about: 'At this age, the best training feels like play. Tiny Titans learn through games, drills and real instruction, so they leave class smiling and come back a little stronger each time.\n\nThe class alternates jiu jitsu and kickboxing through the week. Kids learn how to move, how to listen and how to keep trying when something is hard. That foundation carries into every sport and every classroom.',
      fit: ['Kids ages 4 to 7, including complete beginners', 'Shy kids who could use a win', 'High-energy kids who need somewhere to put it', 'Parents who want activity with structure and purpose'],
      benefits: ['Coordination and balance', 'Confidence in front of others', 'Listening and following direction', 'A real base in jiu jitsu and kickboxing'],
      need: 'None. Most of what we teach here starts from the very beginning.', photo: '/img/tiny-titans.jpg', alt: 'Six young Titan students in boxing gloves lined up in fighting stance', photo2: '/img/tiny-drills.jpg', alt2: 'A coach leads kids through a cone drill on the red mats',
      faqs: [{ q: 'My child has never done a sport. Is that a problem?', a: 'Not at all. Classes are beginner friendly and built around games and simple drills, so new kids can join in from day one.' }, { q: 'Should my child choose jiu jitsu or kickboxing?', a: 'They can experience both. Tiny Titans has jiu jitsu on Monday, Wednesday and Friday, and kickboxing on Tuesday and Thursday.' }, price],
      seoTitle: 'Kids Martial Arts Ages 4 to 7 in South Amboy, NJ | Titan MMA', seoDesc: 'Fun, game-based kids martial arts in South Amboy, NJ. Jiu jitsu and kickboxing for ages 4 to 7 that build confidence and coordination. First class free.' },
    { slug: 'preteen-titans', name: 'Preteen Titans', visible: true, box: true, who: 'kids', ages: K2, headline: 'Stronger on the mat. Steadier everywhere else.',
      summary: 'Jiu jitsu and kickboxing for ages 8 to 12, with practical self-defense and lessons in discipline, respect and perseverance.',
      about: 'These are the years when confidence gets tested. Preteen Titans gives kids a place to channel their energy, work hard at something real and see themselves improve.\n\nTraining draws on Brazilian Jiu-Jitsu, wrestling, boxing and Muay Thai. Students learn practical self-defense along with the habits behind it: discipline, respect and perseverance.',
      fit: ['Kids ages 8 to 12, new or experienced', 'Kids who want real self-defense skills', 'Kids who have not found their sport yet', 'Families looking for good habits and good company'],
      benefits: ['Practical self-defense', 'Discipline and focus', 'Respect for coaches and partners', 'Fitness that does not feel like a chore'],
      need: 'None. Beginners and experienced kids are both welcome.', photo: '/img/preteen-kickboxing.jpg', alt: 'Two Titan students practice kicks in gloves and shin guards', photo2: '/img/handshake.jpg', alt2: 'A coach shakes a student’s hand at a belt promotion',
      faqs: [{ q: 'Will training make my child aggressive?', a: 'Our program is built around discipline and respect. Kids learn control, how to work with a partner and when self-defense is appropriate.' }, { q: 'My child is 13. Which class is right?', a: 'Thirteen falls between our preteen and adult groups. Call or text 732-707-3325 and a coach will help you choose.' }, price],
      seoTitle: 'Kids Jiu Jitsu & Kickboxing Ages 8 to 12, South Amboy NJ | Titan', seoDesc: 'Preteen martial arts in South Amboy, NJ. Jiu jitsu, kickboxing and self-defense for ages 8 to 12, with discipline and respect. Try a class free.' },
    { slug: J, name: 'Brazilian Jiu-Jitsu', visible: true, box: true, who: 'adult', ages: A, headline: 'Technique beats strength',
      summary: 'Gi and No-Gi jiu jitsu for ages 14 and up. Learn to control, escape and submit with leverage, from your first day to advanced.',
      about: 'Brazilian Jiu-Jitsu is the art of controlling a fight on the ground. You learn to use leverage, position and timing, so a smaller person can defend against a bigger one.\n\nTitan runs both styles. Gi classes use the traditional jacket and belt. No-Gi moves faster and builds wrestling-style control. Train one or both.',
      fit: ['Adults and teens 14 and up', 'Complete beginners who want a clear starting point', 'Experienced grapplers looking for good rounds', 'Anyone who wants self-defense that does not rely on size'],
      benefits: ['Self-defense that works at close range', 'Full-body strength and conditioning', 'Calm under pressure', 'A skill you can keep improving for years'],
      need: 'None. Classes welcome everyone from first-day beginners to advanced students.', photo: '/img/grappling.jpg', alt: 'Members grapple in pairs under the Titan Mixed Martial Arts sign', photo2: '/img/jiu-jitsu-gi.jpg', alt2: 'Two people training jiu jitsu in the gi',
      faqs: [{ q: 'What is the difference between Gi and No-Gi?', a: 'In Gi classes you wear the traditional jacket and belt, and grips on the uniform are part of the game. No-Gi is trained in athletic wear and tends to move faster.' }, { q: 'Do I need my own gi for a free class?', a: 'Call or text 732-707-3325 before your visit and we will tell you what to wear for the class you picked.' }, price],
      seoTitle: 'Brazilian Jiu-Jitsu in South Amboy, NJ | Gi & No-Gi | Titan MMA', seoDesc: 'Gi and No-Gi Brazilian Jiu-Jitsu in South Amboy, NJ for beginners to advanced, ages 14 and up. Self-defense, fitness and technique. First class free.' },
    { slug: KB, name: 'Kickboxing', visible: true, box: true, who: 'adult', ages: A, headline: 'Hit something. Feel better.',
      summary: 'Punches, kicks, footwork and conditioning for ages 14 and up, drawing on boxing and Muay Thai.',
      about: 'Kickboxing is one of the most satisfying ways to get in shape. You learn real technique, work the pads with a partner and leave class knowing you did something.\n\nOur kickboxing draws on boxing and Muay Thai. Coaches build your stance, defense and combinations step by step, so you improve whether your goal is fitness, self-defense or competition.',
      fit: ['Adults and teens 14 and up', 'People bored with the regular gym', 'Beginners who want proper technique', 'Strikers who want to sharpen their skills'],
      benefits: ['Conditioning that keeps your mind busy', 'Real punching and kicking technique', 'Stress relief', 'Confidence and self-defense'],
      need: 'None. You do not need to be in shape first. Training is how you get there.', photo: '/img/corner.jpg', alt: 'A fighter in headgear sits in the ring corner while a Titan coach works with him between rounds', photo2: '/img/pads.jpg', alt2: 'A Titan member in red gloves punches a pad held by a partner',
      faqs: [{ q: 'Do I have to spar?', a: 'Tell your coach what you are comfortable with. You can ask about sparring before your first class by calling or texting 732-707-3325.' }, { q: 'I am out of shape. Can I still come?', a: 'Yes. Classes are beginner friendly. Go at your pace, take breaks when you need them and build from there.' }, price],
      seoTitle: 'Kickboxing Classes in South Amboy, NJ | Titan MMA', seoDesc: 'Beginner-friendly kickboxing in South Amboy, NJ. Learn boxing and Muay Thai technique while you get fit. Ages 14 and up. Try your first class free.' },
    { slug: M, name: 'Mixed Martial Arts', visible: true, box: false, who: 'adult', ages: A, headline: 'Put it all together',
      summary: 'Striking, wrestling and jiu jitsu in one class for ages 14 and up. Learn how every range of a fight connects.',
      about: 'MMA is where everything meets. You learn to strike, to close the distance, to take a fight down and to control what happens next.\n\nYou do not need to want a fight to train like this. Many of the same skills serve fitness, self-defense and competition, and our coaches help you work toward the goal you choose.',
      fit: ['Adults and teens 14 and up', 'People who want a complete skill set', 'Strikers who need grappling, and grapplers who need striking', 'Anyone curious about how the sport works'],
      benefits: ['Skills at every range', 'Serious conditioning', 'Well-rounded self-defense', 'Training partners who push you'],
      need: 'None to try a class. Brand new to martial arts? Ask a coach whether to pair it with jiu jitsu or kickboxing.', photo: '/img/coach.jpg', alt: 'Members spar on the red mats while a Titan coach watches', photo2: '/img/grappling.jpg', alt2: 'Members grapple in pairs during class',
      faqs: [{ q: 'Do I need to compete?', a: 'No. Train for fitness, self-defense or simply because you enjoy it. If you do want to compete, talk to a coach about it.' }, { q: 'Should I start with MMA or a single style?', a: 'Either can work. Many of the skills come from jiu jitsu and kickboxing, so a coach can suggest a mix that suits you.' }, price],
      seoTitle: 'MMA Gym in South Amboy, NJ | MMA Classes | Titan MMA', seoDesc: 'MMA classes in South Amboy, NJ combining striking, wrestling and jiu jitsu for ages 14 and up. Beginners welcome. Book your free trial class.' }
  ]),
  events: [], coaches: [],
  reviews: id([
    { name: 'Angela S.', text: "Titan MMA is a great place for kids to gain knowledge, confidence and self discipline, all while having fun. The coaches are beyond amazing, equally patient and driven to instill foundational instruction and the proper skills for students to excel. I can't imagine sending my child anywhere else!" },
    { name: 'William A.', text: "My son enjoys going to Titan MMA. The staff there is very friendly and helpful. I'd recommend this business." },
    { name: 'Joe B.', text: 'Great atmosphere! Everybody is very welcoming and great energy! Excellent for all skill levels.' }]),
  faqs: id([
    { q: 'Do I need experience?', a: 'No. Our classes are beginner friendly and designed to help newcomers feel at home.' },
    { q: 'Do I need to get in shape first?', a: 'No. Come as you are and go at your own pace. Fitness comes from training.' },
    { q: 'Is the first class really free?', a: 'Yes. New students can try a class free. Request it online, call or text us, or stop in.' },
    { q: 'What should I wear?', a: 'Comfortable athletic clothes you can move in are a safe choice. If you picked a Gi class, or you are not sure, call or text 732-707-3325 and we will tell you what to bring.' },
    { q: 'How young can kids start?', a: 'Tiny Titans starts at age 4. Preteen Titans is for ages 8 to 12, and adult classes are for ages 14 and up.' },
    { q: 'What does membership cost?', a: 'Memberships are month to month. Call or text 732-707-3325 for current rates, or ask at your free class.' },
    { q: 'Do I have to sign a contract?', a: 'No yearly contracts. Memberships are month to month.' },
    { q: 'Are you open on holidays?', a: 'We close on major holidays: New Year’s Day, Memorial Day, Independence Day, Labor Day, Thanksgiving and Christmas Day. Our schedule shows any other days off.' },
    { q: 'I have an old injury. Can I train?', a: 'Check with your doctor first, then tell your coach before class so they know what to look out for.' },
    { q: 'Where are you?', a: '1866 Route 35 N in South Amboy, New Jersey.' }]),
  gallery: id([
    { photo: '/img/shadowboxing.jpg', caption: 'Members shadowbox during adult class', video: '' }, { photo: '/img/handshake.jpg', caption: 'A handshake at a belt promotion', video: '' }, { photo: '/img/tiny-titans.jpg', caption: 'Young Titans in fighting stance', video: '' },
    { photo: '/img/corner.jpg', caption: 'A Titan coach in the corner between rounds', video: '' }, { photo: '/img/kids-jiujitsu.jpg', caption: 'Kids jiu jitsu warm-up', video: '' }, { photo: '/img/pads.jpg', caption: 'Pad work', video: '' },
    { photo: '/img/partners.jpg', caption: 'Partner drills in kids kickboxing', video: '' }, { photo: '/img/grappling.jpg', caption: 'Live rounds on the mat', video: '' }, { photo: '/img/preteen-kickboxing.jpg', caption: 'Preteen kickboxing', video: '' }, { photo: '/img/tiny-drills.jpg', caption: 'Coach-led drills', video: '' }]),
  campaigns: id([{ name: 'Example postcard: kids', slug: 'kids', headline: 'Give them a win this week', text: 'Bring your child to a free class. They will move, laugh and leave a little taller.', program: 'tiny-titans', photo: '/img/tiny-titans.jpg' }]),
  promo: { on: false, text: 'New to Titan? Your first class is free.', button: 'Claim it', link: '/free-trial', ends: '' },
  sms: {
    welcome: "Titan MMA: Hi {first}, thanks for your interest in {program}! Your first class is free. We'll reach out soon to set it up. Questions? Call or text {phone}. Reply STOP to opt out.",
    trial: "Titan MMA: You're set, {first}! {class}. 1866 Route 35 N, South Amboy. Need to change it? Call or text {phone}. Reply STOP to opt out.",
    reminder: 'Titan MMA: Hi {first}, a reminder about your free class: {class}. 1866 Route 35 N, South Amboy. Need to change it? Call or text {phone}.'
  },
  notify: { phone: '+17327073325', email: 'njtitanmma@gmail.com' },
  bot: { greeting: "Welcome to Titan. I'm the gym's automated assistant. I can check class times, help you pick a program or set up your free class. Who's training, you or your child?", knowledge: 'Parking is free on site.' },
  site: {
    name: 'Titan Mixed Martial Arts', heroTitle: 'Learn to fight. Change your life.', heroText: 'Jiu jitsu, kickboxing and MMA for kids, teens and adults in South Amboy, New Jersey. Month to month, no yearly contracts.', heroPhoto: '/img/hero-sparring.jpg', newPhoto: '/img/handshake.jpg', formPhoto: '/img/band-shadowboxing.jpg', aboutPhoto: '/img/shadowboxing.jpg',
    newTitle: 'Nervous? Walk in anyway.', newText: "You don't have to be tough, fit or fearless to start here. Our classes are built for beginners, and a coach will walk you through your first one.",
    aboutTitle: 'Modern training. Traditional values.', aboutText: "Titan Mixed Martial Arts teaches martial arts that work and keeps the values that made them worth learning.\n\nOur programs build self-confidence, discipline and fitness in a supportive environment. Whether your child is starting out, your teen needs direction or you want real skills of your own, you're welcome here.",
    coachTitle: 'Coaches in your corner', coachText: "Our coaches teach every age and level, and they pay attention. They'll learn your goals, break skills into steps you can use and push you when you're ready for more.",
    phone: '732-707-3325', email: 'njtitanmma@gmail.com', address: '1866 Route 35 N, South Amboy, NJ 08879', instagram: 'https://www.instagram.com/titanmixedmartialarts', facebook: 'https://www.facebook.com/profile.php?id=61556638245996', youtube: '', closedDates: [], holidays: true
  },
  tracking: { ga4: '', placeId: 'ChIJc_VCMIrLw4kR46NguwSbkYM', searchConsole: '', homeTitle: 'Titan Mixed Martial Arts | MMA, Jiu Jitsu & Kids Classes, South Amboy NJ', homeDesc: 'Martial arts gym in South Amboy, NJ near Sayreville, Old Bridge and Perth Amboy. Jiu jitsu, kickboxing, MMA and kids classes. First class free.' }
};
