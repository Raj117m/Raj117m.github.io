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
      var m = member(n, FIRST[(n * 7) % FIRST.length] + ' ' + LAST[(n * 5 + Math.floor(n / 36)) % LAST.length], ((n * 937) % 61) * 1000, (n * 3) % 7, now);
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
    if (storageAdapter.list('members').length) return;
    var now = Date.now();
    var meera = member(1, 'Meera Kulkarni', 11000, 0, now);
    var black = member(2, 'Lakshmi Priyadarshini Venkataraghavan-Iyer', 92000, 24, now);
    var fresh = member(3, 'Riya Sawant', 0, 0, now);
    var rest = people(4, 45, now);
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
    var claims = [[5, 'photo', 'night-ritual.jpg'], [8, 'tag', 'Post link: instagram.com/p/DEMO8'], [9, 'google', 'Review link: g.page/demo-9'],
      [12, 'reel', 'Reel link: instagram.com/reel/DEMO12'], [14, 'unboxing', 'Video link: youtu.be/DEMO14'], [17, 'feedback', 'The serum calmed my skin in a week.']]
      .map(function (c, i) {
        var m = rest.members[c[0] - 4], at = now - (i + 1) * 5 * HOUR;
        return { id: ulid(at), memberId: m.id, act: c[1], proof: c[2], status: 'pending', at: new Date(at).toISOString() };
      });
    claims.push({ id: ulid(now - 2 * HOUR), memberId: meera.id, act: 'google', proof: 'Review link: g.page/demo-meera', status: 'pending', at: new Date(now - 2 * HOUR).toISOString() });
    var checkins = [], monday = logic.monday(new Date(now)).getTime();
    var today = logic.dayKey(new Date(now));
    function check(m, at) {
      var day = logic.dayKey(new Date(at));
      if (at > now || day === today) return;
      checkins.push({ id: ulid(at), memberId: m.id, day: day, slot: 'am', at: new Date(at).toISOString() });
      ledger.push(entry(m, 'checkin', 5, at, { note: 'Morning routine' }));
    }
    for (var w = 1; w <= 2; w++) [0, 1, 2, 4, 5].forEach(function (d) { check(meera, monday - w * 7 * DAY + d * DAY); });
    [0, 1, 2].forEach(function (d) { check(meera, monday + d * DAY); });
    ledger.sort(function (a, b) { return a.at < b.at ? -1 : 1; });

    function tenAm(days) { var d = new Date(now + days * DAY); d.setHours(10, 0, 0, 0); return d.toISOString(); }
    storageAdapter.upsert('members', [meera, black, fresh].concat(rest.members));
    storageAdapter.upsert('ledger', ledger);
    storageAdapter.upsert('checkins', checkins);
    storageAdapter.upsert('claims', claims);
    storageAdapter.upsert('drops', [
      { id: ulid(now), title: 'Rosemary Scalp Elixir', detail: 'A small first batch of the winter scalp oil.', communityAt: tenAm(1) },
      { id: ulid(now + 1), title: 'Saffron Night Balm', detail: 'Overnight balm for dry, cool weather.', communityAt: tenAm(6) }
    ]);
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
