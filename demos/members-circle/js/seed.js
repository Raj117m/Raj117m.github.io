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
      ledger.push(entry(m, 'purchase', Math.floor(bill / 10000), now - (n % 90) * DAY - HOUR, { amountPaise: bill, receiptId: 'SEED-' + n, note: 'Salon purchase' }));
      if (n % 6 === 0) ledger.push(entry(m, 'redeem', -Math.floor(bill / 20000), now - (n % 20) * HOUR, { receiptId: 'SEED-R' + n, note: 'Redeemed at the salon' }));
    }
    return { members: members, ledger: ledger };
  }

  function seedBase() {
    if (storageAdapter.list('members').length) return;
    var now = Date.now();
    var meera = member(1, 'Meera Kulkarni', 13000, 3, now);
    var black = member(2, 'Lakshmi Priyadarshini Venkataraghavan-Iyer', 92000, 24, now);
    var fresh = member(3, 'Riya Sawant', 0, 0, now);
    var rest = people(4, 45, now);
    var ledger = rest.ledger.concat([
      entry(meera, 'purchase', 32, now - 40 * DAY, { amountPaise: 320000, receiptId: 'DEMO-1001', note: 'Hair spa and serum' }),
      entry(meera, 'purchase', 45, now - 12 * DAY, { amountPaise: 455000, receiptId: 'DEMO-1002', note: 'Facial ritual' }),
      entry(meera, 'referral', 100, now - 9 * DAY, { note: 'Friend completed a first visit' }),
      entry(black, 'purchase', 120, now - 3 * DAY, { amountPaise: 1200000, receiptId: 'DEMO-2001', note: 'Bridal hair care plan' })
    ]);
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
