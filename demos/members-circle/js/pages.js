(function () {
  var h = ui.h, R = logic.RULES;
  var FEATURES = [
    ['Runs on WhatsApp', ['No app and no password', 'Points and offers arrive as messages', 'One tap opens her wallet']],
    ['Wallet', ['Points and their rupee value', 'What expires, and when', 'Every change on record']],
    ['Earning', ['Bills, friends, posts, reviews, photos', 'One scratch card a day', 'You approve posts before points land']],
    ['Using points', ['She sees what she will pay', 'A code that works for 30 minutes', 'Never more than 30% of a bill']],
    ['Refill reminders', ['Learns how long her bottle lasts', 'Reminds her on her own day', 'Bonus for refilling on time']],
    ['Your control room', ['Offers to everyone or one tier', 'Counter for bills and walk-ins', 'Milestones you set yourself']]
  ];
  ui.views.inside = function () {
    return h('div', { class: 'page' }, h('h1', {}, 'What’s inside'),
      h('div', { class: 'features' }, FEATURES.map(function (f) { return h('section', {}, h('h2', {}, f[0]), h('ul', {}, f[1].map(function (b) { return h('li', {}, b); }))); })),
      h('div', { class: 'acts' }, h('a', { class: 'btn', href: '#member' }, 'Open her wallet'), h('a', { class: 'btn quiet', href: '#owner' }, 'Open your control room')),
      h('p', { class: 'soft' }, 'Prepared by ATOMZ. Every person and figure is made up. This is not an official Monisha Sarage release.'));
  };

  /* Anyone can read this one: how the points work, before joining. */
  ui.views.rewards = function () {
    var ways = logic.EARN.filter(function (a) { return a.slug !== 'purchase'; }).sort(function (a, b) { return (+b.pts || 0) - (+a.pts || 0); });
    return h('div', { class: 'public' },
      h('section', { class: 'band' }, h('img', { class: 'band-pic', src: 'img/hero-wide.webp', alt: '', width: 1500, height: 760, fetchpriority: 'high' }),
        h('div', { class: 'band-in' }, h('h1', {}, 'Your care gives something back'),
          h('p', {}, 'Join MS Rewards and start with ' + R.welcome + ' points, worth ' + ui.rupees(logic.creditPaise(R.welcome)) + '.'),
          h('a', { class: 'btn gold', href: ui.wa('Hello, I would like to join MS Rewards. (Demo message)'), target: '_blank', rel: 'noopener' }, 'Join on WhatsApp'))),
      h('div', { class: 'page' },
        h('div', { class: 'cols' },
          h('section', {}, h('h2', {}, 'When you shop'), h('p', {}, R.pointsPer100 + ' points for every ₹100, at the salon or online.'),
            h('ul', { class: 'pairs' }, [50000, 100000, 250000, 500000].map(function (b) { return h('li', {}, h('span', {}, 'Spend ' + ui.rupees(b)), h('b', {}, '+' + ui.num(logic.purchasePoints(b)))); })),
            h('h2', {}, 'When you use them'), h('p', {}, 'From ' + R.minRedeem + ' points, for up to ' + R.maxRedeemPct + '% of a bill.'),
            h('ul', { class: 'pairs' }, logic.LADDER.map(function (x) { return h('li', {}, h('span', {}, ui.num(x) + ' points'), h('b', {}, ui.rupees(logic.creditPaise(x)))); }))),
          h('section', {}, h('h2', {}, 'More ways to earn'), h('p', {}, 'A friend who joins and shops brings you ' + (R.referralReg + R.referralBuy) + ' points.'),
            h('ul', { class: 'pairs' }, ways.map(function (a) { return h('li', {}, h('span', {}, a.title), h('b', {}, typeof a.pts === 'number' ? '+' + a.pts : a.pts)); })))),
        h('p', { class: 'soft' }, 'Points last ' + R.expiryDays + ' days and are not paid out as cash. Likes and follows do not earn points. This is a concept demo, not an official programme.')));
  };
})();
