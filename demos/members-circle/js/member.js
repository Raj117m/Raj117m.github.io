/* The Member screen does NOT log anyone in. The real product lives inside the salon's
   WhatsApp group, where 2,500 members already are. This screen only SHOWS the owner
   what a member sees there: coins, a balance, and members-only offers. No app, no login. */
(function () {
  var h = ui.h;

  /* One WhatsApp-style message from the salon to a member. */
  function bubble(parts, meta) {
    return h('div', { class: 'wa-row' },
      h('div', { class: 'wa-msg' },
        h('div', { class: 'wa-from' }, 'Monisha Sarage · Members’ Circle'),
        h('div', { class: 'wa-text' }, parts),
        h('div', { class: 'wa-time' }, meta || '', h('span', { class: 'wa-tick', 'aria-hidden': 'true' }, '✓✓'))));
  }

  function phone() {
    return h('div', { class: 'wa' },
      h('div', { class: 'wa-bar' },
        h('span', { class: 'wa-ava', 'aria-hidden': 'true' }, 'M'),
        h('div', {}, h('b', {}, 'Monisha Sarage'), h('span', { class: 'wa-on' }, 'Members’ Circle')),
        h('span', { class: 'wa-ico', 'aria-hidden': 'true' }, '⋮')),
      h('div', { class: 'wa-body' },
        h('div', { class: 'wa-day' }, 'TODAY'),
        bubble([h('b', {}, '🪙 +45 coins'), h('br', {}),
          'Thanks for visiting, Meera! You earned 45 coins on your ₹4,500 hair-spa bill.', h('br', {}),
          h('span', { class: 'wa-mut' }, 'New balance: 320 coins · 1 coin = ₹1')], '10:12'),
        bubble([h('b', {}, '✨ Members-only offer'), h('br', {}),
          '₹500 off a hair-spa ritual this week. Just show this message at the salon.', h('br', {}),
          h('span', { class: 'wa-mut' }, 'For Circle members · Reply STOP to opt out')], '10:12'),
        bubble(['You’re just ', h('b', {}, '2 visits'), ' from ', h('b', {}, 'Gold'),
          ' — a free ritual and first look at new launches, 12 hours early. 💛'], '10:13')),
      h('div', { class: 'wa-foot' }, h('span', {}, 'Type a message'), h('span', { class: 'wa-send', 'aria-hidden': 'true' }, '➤')));
  }

  var STEPS = [
    ['💬', 'It stays in WhatsApp', 'Your 2,500 members already chat with you here. No new app to download, no password to remember — the coins come to them.'],
    ['🪙', 'Coins land on their own', 'When a member pays at the salon, you tap once on the owner dashboard. She instantly gets a WhatsApp with her new coins and balance.'],
    ['✨', 'Offers reach everyone at once', 'Write an offer once on the dashboard and send it to all members, or only Gold and Black. It arrives as a normal WhatsApp message.']
  ];

  ui.views.member = function () {
    return h('div', { class: 'explain' },
      h('header', { class: 'ex-head' },
        h('p', { class: 'eyebrow' }, 'The member side'),
        h('h1', {}, 'What your members see'),
        h('p', { class: 'voice' }, 'No app. No login. It all happens in the WhatsApp group your members already use.')),
      h('div', { class: 'ex-grid' },
        phone(),
        h('div', { class: 'ex-steps' }, STEPS.map(function (s, i) {
          return h('section', { class: 'ex-step', style: '--d:' + (i * 90) + 'ms' },
            h('span', { class: 'ex-ico', 'aria-hidden': 'true' }, s[0]),
            h('div', {}, h('h2', {}, s[1]), h('p', { class: 'muted' }, s[2])));
        }))),
      h('div', { class: 'ex-cta' },
        h('p', {}, 'Everything a member gets is sent from one place — the owner dashboard.'),
        h('a', { class: 'bx bx-slide', href: '#owner' }, 'Open the owner dashboard →')),
      h('p', { class: 'notice' }, 'Demo preview with fictional people and figures. Real coins and messages are sent through the salon’s WhatsApp number.'));
  };
})();
