(function () {
  var h = ui.h;
  var FEATURES = [
    ['Runs on WhatsApp', ['No app and no login for members', 'Uses the group they already have', 'Coins and offers arrive as messages']],
    ['Coins', ['Awarded on every salon visit', 'Members see their balance in chat', 'Every change is recorded, never edited']],
    ['Offers', ['Write once, send to all or a tier', 'Arrives as a normal WhatsApp message', 'See how many members it reached']],
    ['Owner dashboard', ['Coins given, redeemed and live', 'Top members at a glance', 'Who to reach out to today']],
    ['Counter desk', ['Award or redeem coins in seconds', 'Each entry pings the member', 'One entry per receipt']],
    ['Milestones', ['Goals for your salon', 'Set your own targets and edit any time']]
  ];
  ui.views.inside = function () {
    return h('div', { class: 'inside' },
      h('h1', {}, 'What’s inside'),
      h('p', { class: 'lead' }, 'A coins-and-offers loyalty system that lives in your members’ WhatsApp. This site is the owner’s control room; the members never log in anywhere.'),
      h('div', { class: 'features' }, FEATURES.map(function (f) {
        return h('section', {}, h('h2', {}, f[0]), h('ul', {}, f[1].map(function (b) { return h('li', {}, b); })));
      })),
      h('div', { class: 'row' },
        h('a', { class: 'bx bx-slide', href: '#member' }, 'See what members get'),
        h('a', { class: 'bx bx-fill', href: '#owner' }, h('span', {}, 'Open the owner dashboard'))));
  };
})();
