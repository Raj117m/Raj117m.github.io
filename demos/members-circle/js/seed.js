/* Fictional people only. Phone numbers start with 00000, which no Indian mobile can. */
(function (root) {
  var FIRST = ['Aadhya','Aisha','Ananya','Anika','Bhavna','Charvi','Deepika','Diya','Esha','Farida','Gauri','Harini','Ira','Ishita','Jaya','Kavya','Kiara','Lavanya','Mahi','Mira','Naina','Neha','Pallavi','Pooja','Radhika','Rhea','Saanvi','Sakshi','Shreya','Simran','Sneha','Tanvi','Trisha','Urvi','Vaidehi','Zoya'];
  var LAST = ['Apte','Bhat','Chavan','Deshpande','Fernandes','Gokhale','Iyer','Jadhav','Joshi','Kamat','Kulkarni','Menon','Nair','Naik','Patil','Pillai','Rao','Sawant','Shah','Shetty','Sharma','Sinha','Thakur','Verma'];
  var HOUR = 3600000, DAY = 24 * HOUR;

  function phone(n) { return String(n).padStart(10, '0'); }
  function member(n, name, spendRupees, visits, now) {
    return { id: ulid(now - n * 1000), code: 'MC-' + String(1000 + n), name: name, phone: phone(n),
      openingSpendPaise: spendRupees * 100, openingVisits: visits, joinedAt: new Date(now - (30 + (n % 300)) * DAY).toISOString() };
  }
  function entry(m, kind, coins, at, extra) {
    return Object.assign({ id: ulid(at), memberId: m.id, kind: kind, coins: coins, amountPaise: 0, receiptId: '', note: '', at: new Date(at).toISOString() }, extra);
  }
  function people(from, count, now) {
    var members = [], ledger = [];
    for (var i = 0; i < count; i++) {
      var n = from + i;
      var m = member(n, FIRST[(n * 7) % FIRST.length] + ' ' + LAST[(n * 5 + Math.floor(n / 36)) % LAST.length], ((n * 937) % 61) * 550, (n * 3) % 7, now);
      var bill = (800 + (n * 347) % 6200) * 100;
      members.push(m);
      ledger.push(entry(m, 'purchase', logic.purchasePoints(bill), now - (n % 90) * DAY - HOUR, { amountPaise: bill, receiptId: 'SEED-' + n, note: 'Salon purchase' }));
      if (n % 6 === 0) ledger.push(entry(m, 'redeem', -10 * Math.floor(bill / 20000), now - (n % 20) * HOUR, { receiptId: 'SEED-R' + n, note: 'Redeemed at the salon' }));
    }
    return { members: members, ledger: ledger };
  }

  /* Take-home bottles. Each person has her own rhythm: the same shampoo lasts 28 days for one and 67 for another. */
  function refillHistory(m, n, now) {
    var out = [];
    function run(slug, name, gap, lastAgo, count, bill) {
      for (var k = 0; k < count; k++) {
        out.push(entry(m, 'purchase', logic.purchasePoints(bill), now - (lastAgo + (count - 1 - k) * gap) * DAY - HOUR,
          { amountPaise: bill, product: slug, receiptId: 'SEED-RF-' + slug + '-' + n + '-' + k, note: name }));
      }
    }
    var g = 28 + (n * 7) % 40;
    run('shampoo', 'Argan repair shampoo', g, (n * 5) % (g + 6), 3, 79000);
    if (n % 2 === 0) { var g2 = 24 + (n * 3) % 22; run('mask', 'Hair repair mask', g2, (n * 7) % (g2 + 4), 2, 129000); }
    return out;
  }

  function seedBase() {
    if (storageAdapter.list('settings').length) return;
    var now = Date.now();
    var meera = member(1, 'Meera Kulkarni', 11000, 0, now);
    var black = member(2, 'Lakshmi Venkataraghavan', 92000, 24, now);
    var fresh = member(3, 'Riya Sawant', 0, 0, now);
    var rest = people(4, 45, now);
    [[8, 58000], [21, 64000], [33, 47000]].forEach(function (x) { rest.members[x[0]].openingSpendPaise = x[1] * 100; });
    var ledger = rest.ledger.concat([
      entry(meera, 'purchase', 320, now - 40 * DAY, { amountPaise: 320000, product: 'elixir', receiptId: 'DEMO-1001', note: 'Hair spa and Rosemary scalp elixir' }),
      entry(meera, 'purchase', 450, now - 12 * DAY, { amountPaise: 455000, receiptId: 'DEMO-1002', note: 'Facial ritual' }),
      entry(meera, 'earn', 500, now - 60 * DAY, { act: 'welcome', note: 'Launch welcome' }),
      entry(meera, 'earn', 50, now - 58 * DAY, { act: 'profile', note: 'Beauty profile complete' }),
      entry(meera, 'earn', 50, now - 30 * DAY, { act: 'newsletter', note: 'Joined the newsletter' }),
      entry(meera, 'referral', 50, now - 28 * DAY, { ref: 'reg', of: 'friend-1', note: 'Anjali joined with your link' }),
      entry(meera, 'referral', 400, now - 21 * DAY, { ref: 'buy', of: 'friend-1', note: 'Anjali completed a first purchase' }),
      entry(meera, 'referral', 50, now - 17 * DAY, { ref: 'reg', of: 'friend-2', note: 'Tara joined with your link' }),
      entry(meera, 'referral', 400, now - 9 * DAY, { ref: 'buy', of: 'friend-2', note: 'Tara completed a first purchase' }),
      entry(meera, 'referral', 50, now - 4 * DAY, { ref: 'reg', of: 'friend-3', note: 'Vedika joined with your link' }),
      entry(black, 'purchase', 1200, now - 3 * DAY, { amountPaise: 1200000, receiptId: 'DEMO-2001', note: 'Bridal hair care plan' }),
      entry(black, 'earn', 500, now - 90 * DAY, { act: 'welcome', note: 'Launch welcome' }),
      entry(fresh, 'earn', 500, now - 1 * HOUR, { act: 'welcome', receiptId: 'WELCOME-' + fresh.phone, note: 'Launch welcome' })
    ]);
    [-99, -65, -31].forEach(function (d, k) {
      ledger.push(entry(meera, 'purchase', 80, now + d * DAY, { amountPaise: 85000, product: 'shampoo', receiptId: 'DEMO-1S' + k, note: 'Argan repair shampoo' }));
    });
    rest.members.forEach(function (m, i) { if ((4 + i) % 3 === 0) refillHistory(m, 4 + i, now).forEach(function (e) { ledger.push(e); }); });
    var claims = [[5, 'photo', 'night-ritual.jpg'], [8, 'tag', 'instagram.com/p/DEMO8'], [9, 'google', 'g.page/demo-9'],
      [12, 'reel', 'instagram.com/reel/DEMO12'], [14, 'unboxing', 'youtu.be/DEMO14'], [17, 'feedback', 'The serum calmed my skin in a week.']]
      .map(function (c, i) {
        var m = rest.members[c[0] - 4], at = now - (i + 1) * 5 * HOUR;
        return { id: ulid(at), memberId: m.id, act: c[1], proof: c[2], status: 'pending', at: new Date(at).toISOString() };
      });
    claims.push({ id: ulid(now - 2 * HOUR), memberId: meera.id, act: 'google', proof: 'g.page/demo-meera', status: 'pending', at: new Date(now - 2 * HOUR).toISOString() });
    ledger.sort(function (a, b) { return a.at < b.at ? -1 : 1; });

    storageAdapter.upsert('members', [meera, black, fresh].concat(rest.members));
    storageAdapter.upsert('ledger', ledger);
    storageAdapter.upsert('claims', claims);
    storageAdapter.upsert('offers', [
      { id: ulid(now), title: '₹500 off a hair spa ritual', detail: 'This week only. Show this message at the salon.', audience: 'all', createdAt: new Date(now - 3 * DAY).toISOString(), sentAt: new Date(now - 2 * DAY).toISOString(), reach: 2500 },
      { id: ulid(now + 1), title: 'Free 15-minute hair consultation', detail: 'Book any ritual and add a consultation at no cost.', audience: 'all', createdAt: new Date(now - DAY).toISOString(), sentAt: '', reach: 0 },
      { id: ulid(now + 2), title: 'A full-size scalp serum for Platinum and above', detail: 'Yours with your next visit.', audience: 'Platinum', createdAt: new Date(now - HOUR).toISOString(), sentAt: '', reach: 0 }
    ]);
    function day(n) { return logic.dayKey(new Date(now + n * DAY)); }
    function iso(ago) { return new Date(now - ago * DAY).toISOString(); }
    storageAdapter.upsert('challenges', [
      { id: 'night', title: 'Show us your night ritual', how: 'Post a photo of your evening care.', pts: 200, budget: 10000, each: 1, start: day(-3), end: day(11), proof: 'photo', at: iso(3) },
      { id: 'monsoon', title: 'Your best hair day', how: 'Share the link to your post.', pts: 200, budget: 4000, each: 1, start: day(-40), end: day(-26), proof: 'link', at: iso(40) }
    ]);
    storageAdapter.upsert('orders', [
      { id: 'WEB-1041', memberId: black.id, paise: 340000, used: 0, net: 340000, status: 'pending', at: iso(2) },
      { id: 'WEB-1042', memberId: rest.members[2].id, paise: 150000, used: 0, net: 150000, status: 'pending', at: iso(1) }
    ]);
    storageAdapter.upsert('holds', { memberId: rest.members[4].id, friendId: 'friend-9', friend: 'Nisha', reason: 'Same phone as another new member', status: 'waiting', at: iso(1) });
    storageAdapter.upsert('settings', { id: 'config', version: 1, rules: { launchStart: day(-30), launchEnd: day(60) }, whatsappMembers: 2500, milestones: { redeemed: 10, given: 50000, top: 5, spendRupees: 1500000 } });
  }

  var BULK = 2500, BULK_FROM = 100000;
  function seedBulk() {
    if (storageAdapter.query('members', function (m) { return m.phone === phone(BULK_FROM); }).length) return 0;
    var p = people(BULK_FROM, BULK, Date.now());
    storageAdapter.upsert('members', p.members);
    storageAdapter.upsert('ledger', p.ledger);
    return BULK;
  }
  root.seed = { base: seedBase, bulk: seedBulk, entry: entry, phone: phone };
})(typeof window !== 'undefined' ? window : globalThis);
