(function () {
  var h = ui.h, R = logic.RULES;
  var FEATURES = [
    ['Runs on WhatsApp', ['No app and no password', 'Points and offers arrive as messages', 'Open your wallet with one tap']],
    ['Wallet', ['Points and their rupee value', 'What expires, and when', 'Every change on record']],
    ['Earning', ['Bills, friends, posts, reviews, photos', 'One scratch card a day', 'You approve posts before points land']],
    ['Using points', ['See the final bill before redeeming', 'A code that works for 30 minutes', 'Up to ' + R.maxRedeemPct + '% of a bill']],
    ['Leagues and leaderboard', ['Five leagues, Silver to Legend', 'Spending points keeps your league intact', 'Hide your name on the leaderboard']],
    ['Refill reminders', ['Track how long each bottle lasts', 'Get a reminder before you run out', 'Bonus for refilling on time']],
    ['Your control room', ['Offers to everyone or one league', 'Counter for bills and walk-ins', 'Milestones you set yourself']],
    ['Your own rules', ['Change any point value', 'Start and stop challenges', 'Every old version is kept']],
    ['Safe and fair', ['Refunds take points back', 'Odd friend sign-ups wait for you', 'Every correction needs a reason']],
    ['Team and reports', ['Each person sees their own work', 'Points given, used and expired', 'Downloads for Excel']]
  ];
  ui.views.inside = function () {
    return h('div', { class: 'page' }, h('h1', {}, 'What’s inside'),
      h('div', { class: 'features' }, FEATURES.map(function (f,i) { return h('section', {}, ui.insignia(['whatsapp','wallet','bag','ticket','crown','lotus','star','bloom','gift','waves'][i]),h('h2', {}, f[0]), h('ul', {}, f[1].map(function (b) { return h('li', {}, b); }))); })),
      h('div', { class: 'acts' }, h('a', { class: 'btn', href: '#member' }, 'Member wallet'), h('a', { class: 'btn quiet', href: '#owner' }, 'Owner dashboard')),
      h('p', { class: 'soft' }, 'Prepared by ATOMZ. Every person and figure is made up. This is not an official Monisha Sarage release.'));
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
    return h('div', { class: 'page help' }, h('a', { class: 'back', href: document.body.dataset.app === 'owner' ? '#owner' : ui.lastPage || '#rewards' }, ui.icon('back'), 'Back'), h('h1', {}, 'Help and terms'),
      h('div', { class: 'cols' }, h('section', {}, h('h2', {}, 'Questions'), h('ul', { class: 'ways' }, QA.map(function (q) { return h('li', {}, h('details', {}, h('summary', {}, h('span', {}, q[0])), h('div', { class: 'way-in' }, h('p', {}, q[1])))); }))),
        h('section', {}, h('h2', {}, 'Terms and privacy'), h('ul', { class: 'pairs' }, TERMS.map(function (t) { return h('li', {}, t); })), h('p', { class: 'soft' }, 'Version 1. Draft wording for the owner to approve.'),
          h('a', { class: 'btn', href: ui.wa('Hello, I need help with my MS Rewards points. (Demo message)'), target: '_blank', rel: 'noopener' }, 'Ask on WhatsApp'))));
  };
})();
