(function () {
  var h = ui.h, R = logic.RULES;
  var FEATURES = [
    ['Runs on WhatsApp', ['No app and no password', 'Points and offers arrive as messages', 'One tap opens her wallet']],
    ['Wallet', ['Points and their rupee value', 'What expires, and when', 'Every change on record']],
    ['Earning', ['Bills, friends, posts, reviews, photos', 'One scratch card a day', 'You approve posts before points land']],
    ['Using points', ['She sees what she will pay', 'A code that works for 30 minutes', 'Never more than 30% of a bill']],
    ['Leagues and leaderboard', ['Five leagues, Silver to Legend', 'Using points never moves her down', 'She can hide her name']],
    ['Refill reminders', ['Learns how long her bottle lasts', 'Reminds her on her own day', 'Bonus for refilling on time']],
    ['Your control room', ['Offers to everyone or one league', 'Counter for bills and walk-ins', 'Milestones you set yourself']],
    ['Your own rules', ['Change any point value', 'Start and stop challenges', 'Every old version is kept']],
    ['Safe and fair', ['Refunds take points back', 'Odd friend sign-ups wait for you', 'Every correction needs a reason']],
    ['Team and reports', ['Each person sees their own work', 'Points given, used and expired', 'Downloads for Excel']]
  ];
  ui.views.inside = function () {
    return h('div', { class: 'page' }, h('h1', {}, 'What’s inside'),
      h('div', { class: 'features' }, FEATURES.map(function (f) { return h('section', {}, h('h2', {}, f[0]), h('ul', {}, f[1].map(function (b) { return h('li', {}, b); }))); })),
      h('div', { class: 'acts' }, h('a', { class: 'btn', href: '#member' }, 'See what she sees'), h('a', { class: 'btn quiet', href: '#owner' }, 'See your side')),
      h('p', { class: 'soft' }, 'Prepared by ATOMZ. Every person and figure is made up. This is not an official Monisha Sarage release.'));
  };

  /* Anyone can read this one: how the points work, before joining. */
  ui.views.rewards = function (invite) {
    var by = invite && storageAdapter.query('members', function (m) { return people.inviteCode(m) === invite; })[0];
    var ways = programme.acts().filter(function (a) { return a.slug !== 'purchase'; }).sort(function (a, b) { return (+b.pts || 0) - (+a.pts || 0); });
    return h('div', { class: 'public' },
      h('section', { class: 'band' }, h('img', { class: 'band-pic', src: 'img/hero-wide.webp', alt: '', width: 1500, height: 760, fetchpriority: 'high' }),
        h('div', { class: 'band-in' }, h('h1', {}, 'Your care gives something back'),
          h('p', {}, 'Join MS Rewards and start with ' + R.welcome + ' points, worth ' + ui.rupees(logic.creditPaise(R.welcome)) + '.'),
          by && h('p', {}, h('b', {}, by.name.split(' ')[0] + ' invited you.')),
          h('a', { class: 'btn gold', href: ui.wa('Hello, I would like to join MS Rewards.' + (by ? ' My friend’s code is ' + invite + '.' : '') + ' (Demo message)'), target: '_blank', rel: 'noopener' }, 'Join on WhatsApp'))),
      h('div', { class: 'page' },
        h('div', { class: 'cols' },
          h('section', {}, h('h2', {}, 'When you shop'), h('p', {}, R.pointsPer100 + ' points for every ₹100, at the salon or online.'),
            h('ul', { class: 'pairs' }, [50000, 100000, 250000, 500000].map(function (b) { return h('li', {}, h('span', {}, 'Spend ' + ui.rupees(b)), h('b', {}, '+' + ui.num(logic.purchasePoints(b)))); })),
            h('h2', {}, 'When you use them'), h('p', {}, 'From ' + R.minRedeem + ' points, for up to ' + R.maxRedeemPct + '% of a bill.'),
            h('ul', { class: 'pairs' }, logic.LADDER.map(function (x) { return h('li', {}, h('span', {}, ui.num(x) + ' points'), h('b', {}, ui.rupees(logic.creditPaise(x)))); }))),
          h('section', {}, h('h2', {}, 'More ways to earn'), h('p', {}, 'A friend who joins and shops brings you ' + (R.referralReg + R.referralBuy) + ' points.'),
            h('ul', { class: 'pairs' }, ways.map(function (a) { return h('li', {}, h('span', {}, a.title), h('b', {}, typeof a.pts === 'number' ? '+' + a.pts : a.pts)); })))),
        h('p', {}, h('a', { class: 'link', href: '#help' }, 'Help and terms')),
        h('p', { class: 'soft' }, 'Points last ' + R.expiryDays + ' days and are not paid out as cash. Likes and follows do not earn points. This is a concept demo, not an official programme.')));
  };

  /* Questions and terms, written from the live rules so they never disagree with them. */
  ui.views.help = function () {
    var hold = R.holdDays, QA = [
      ['Who can join?', 'Anyone with a mobile number. One account for each person.'],
      ['When do my points arrive?', 'At the salon, at once. For online orders, after the ' + hold + ' return days are over.'],
      ['What earns points?', R.pointsPer100 + ' points for every full ₹100 you pay, after discounts and points. Tax, delivery and gift cards do not count.'],
      ['How do I use them?', 'From ' + R.minRedeem + ' points, for up to ' + R.maxRedeemPct + '% of a bill. Make a code on your page, or ask at the counter.'],
      ['What if I do not use my code?', 'It ends after 30 minutes and your points come back.'],
      ['Do points expire?', 'Yes, ' + R.expiryDays + ' days after you get them. The oldest are used first, and we remind you before.'],
      ['What if I return something?', 'The points from that purchase are taken back. Points you spent on a cancelled order are returned.'],
      ['How do leagues work?', 'Every point you earn counts, even after you use it. ' + logic.TIERS.slice(1).map(function (t) { return t.name + ' starts at ' + ui.num(t.at); }).join(', ') + '.'],
      ['How do friends count?', 'You get ' + R.referralReg + ' points when a new friend joins and ' + R.referralBuy + ' after a first purchase above ' + ui.rupees(R.referralMinPaise) + '. You cannot invite yourself.'],
      ['Why was my post declined?', 'The reason is shown under that activity. Posts must be your own, and each one counts once. We thank honest posts, not only kind ones.'],
      ['Can I get cash?', 'No. Points cannot be paid out, given to someone else or turned into a gift card.'],
      ['Do likes and follows count?', 'No. There is no fair way to check them.']];
    var TERMS = ['We keep your name, mobile number, purchases and points. Nothing about your health.', 'Offers on WhatsApp and the newsletter are your choice. You can stop them any time.', 'We share your photo or video only if you ticked the box.', 'Friends you invite never see your purchases, and you never see theirs.', 'An account can be paused while we check something unusual. We always tell you why.'];
    return h('div', { class: 'page help' }, h('a', { class: 'back', href: document.body.dataset.app === 'owner' ? '#owner' : '#member' }, ui.icon('back'), 'Back'), h('h1', {}, 'Help and terms'),
      h('div', { class: 'cols' }, h('section', {}, h('h2', {}, 'Questions'), h('ul', { class: 'ways' }, QA.map(function (q) { return h('li', {}, h('details', {}, h('summary', {}, h('span', {}, q[0])), h('div', { class: 'way-in' }, h('p', {}, q[1])))); }))),
        h('section', {}, h('h2', {}, 'Terms and privacy'), h('ul', { class: 'pairs' }, TERMS.map(function (t) { return h('li', {}, t); })), h('p', { class: 'soft' }, 'Version 1. Draft wording for the owner to approve.'),
          h('a', { class: 'btn', href: ui.wa('Hello, I need help with my MS Rewards points. (Demo message)'), target: '_blank', rel: 'noopener' }, 'Ask on WhatsApp'))));
  };
})();
