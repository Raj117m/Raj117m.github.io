(function () {
  var h = ui.h;
  var FEATURES = [
    ['Earn points', ['Every activity gives points', 'Posts and reviews checked first', 'Daily petal game, small prizes', 'Friends earn you bonus points']],
    ['Redeem', ['Pick points, see rupees off', 'One-use code, held 30 minutes', 'Never more than 30% off']],
    ['Refill reminders', ['Learns each woman’s own pace', 'Same bottle, different days', 'Warm note on her day']],
    ['Weekly bloom', ['One petal opens each day', 'Rest days never punish you']],
    ['Public rewards page', ['Anyone can see how it works', 'Join with a mobile number']],
    ['Guests and walk-ins', ['Owner registers guests in seconds', 'One-time buyers earn points too']],
    ['Owner: today', ['Three warm things to do', 'Waiting posts and refills at glance', 'Top three guests on podium']],
    ['Owner: counter and review', ['Add points, redeem, apply codes', 'Approve posts once, never twice']]
  ];
  ui.views.inside = function () {
    return h('div', { class: 'inside' },
      h('h1', {}, 'What’s inside'),
      h('div', { class: 'features' }, FEATURES.map(function (f) {
        return h('section', {}, h('h2', {}, f[0]), h('ul', {}, f[1].map(function (b) { return h('li', {}, b); })));
      })),
      h('a', { class: 'bx bx-slide', href: '#member' }, 'Open the Member View'));
  };

  /* The page anyone can open, signed in or not. */
  ui.views.rewards = function () {
    var groups = [['Shop', 'Shop'], ['You', 'About you'], ['Play', 'Play'], ['Community', 'Community'], ['Create', 'Create']];
    return h('div', { class: 'inside rewards' },
      h('div', { class: 'head' }, h('div', {}, h('h1', {}, 'MS Rewards'), h('p', { class: 'voice' }, 'Shop. Share. Influence. Earn.')),
        h('a', { class: 'bx bx-slide', href: '#member' }, 'Join and get 500 points')),
      h('p', { class: 'lead' }, 'Everything you do with us is a little reward. 1 point is worth ₹0.50 of shopping credit. First-time buyers, walk-ins and regulars all earn the same way.'),
      h('div', { class: 'two' },
        h('section', { class: 'panel' }, h('h2', {}, 'Welcome'),
          h('ul', { class: 'rates' },
            h('li', {}, h('span', {}, 'Join with your mobile number'), h('strong', {}, '+500')),
            h('li', {}, h('span', {}, 'A friend joins with your code'), h('strong', {}, '+50')),
            h('li', {}, h('span', {}, 'That friend’s first purchase above ₹999'), h('strong', {}, '+400')),
            h('li', {}, h('span', {}, 'Three friends have shopped'), h('strong', {}, '+500 bonus')))),
        h('section', { class: 'panel' }, h('h2', {}, 'Spend'),
          h('ul', { class: 'rates' }, logic.LADDER.map(function (x) { return h('li', {}, h('span', {}, ui.num(x) + ' points'), h('strong', {}, ui.rupees(logic.creditPaise(x)))); })),
          h('p', { class: 'muted' }, 'Use at least 200 points, up to 30% of a bill. Points last 180 days. No cash out.'))),
      h('div', { class: 'two' }, groups.map(function (g) {
        return h('section', { class: 'panel' }, h('h2', {}, g[1]),
          logic.EARN.filter(function (a) { return a.group === g[0]; }).map(function (a) {
            return h('article', { class: 'act' }, h('div', {}, h('h3', {}, a.title), h('p', { class: 'muted' }, a.how)), h('span', { class: 'pts' }, typeof a.pts === 'number' ? '+' + a.pts : a.pts));
          }));
      })),
      h('p', { class: 'muted' }, 'Likes and follows alone do not earn points, because a tap is not proof. Posts, reviews and photos that our team checks do.'));
  };
})();
