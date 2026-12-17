(function () {
  var h = ui.h;
  var FEATURES = [
    ['Your weekly bloom', ['One petal opens each day', 'Five days fills the flower', 'Rest days never punish you']],
    ['Membership card', ['Tap card to see perks', 'Shows exact amount to upgrade']],
    ['Coins', ['Every coin change stays recorded', 'One receipt ID counts once']],
    ['Little gifts', ['Milestones unlock samples and rituals']],
    ['Before anyone else', ['Black members first, then Gold', 'Real opening dates, no countdowns']],
    ['Bring a friend', ['Reward only after friend really visits']],
    ['Owner: today', ['Three warm things to do', 'Monthly visit goal at glance', 'Top three guests on podium', 'Milestones your salon can earn']],
    ['Owner: counter', ['Find any guest within seconds', 'Award and redeem coins quickly', 'Check member lists before importing']]
  ];
  ui.views.inside = function () {
    return h('div', { class: 'inside' },
      h('h1', {}, 'What’s inside'),
      h('div', { class: 'features' }, FEATURES.map(function (f) {
        return h('section', {}, h('h2', {}, f[0]), h('ul', {}, f[1].map(function (b) { return h('li', {}, b); })));
      })),
      h('a', { class: 'bx bx-slide', href: '#member' }, 'Open the Member View'));
  };
})();
