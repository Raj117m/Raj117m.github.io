/* Fictional people only. Phone numbers start with 00000, which no Indian mobile can.
   Tables: members, ledger (coins), offers (WhatsApp broadcasts), settings (owner-editable). */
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
    if (storageAdapter.list('settings').length) return;
    var now = Date.now();
    var meera = member(1, 'Meera Kulkarni', 13000, 3, now);
    var black = member(2, 'Lakshmi Venkataraghavan', 92000, 24, now);
    var fresh = member(3, 'Riya Sawant', 0, 0, now);
    var rest = people(4, 45, now);
    var ledger = rest.ledger.concat([
      entry(meera, 'purchase', 32, now - 40 * DAY, { amountPaise: 320000, receiptId: 'DEMO-1001', note: 'Hair spa and serum' }),
      entry(meera, 'purchase', 45, now - 12 * DAY, { amountPaise: 455000, receiptId: 'DEMO-1002', note: 'Facial ritual' }),
      entry(meera, 'referral', 100, now - 9 * DAY, { note: 'Friend completed a first visit' }),
      entry(black, 'purchase', 120, now - 3 * DAY, { amountPaise: 1200000, receiptId: 'DEMO-2001', note: 'Bridal hair care plan' })
    ]);
    ledger.sort(function (a, b) { return a.at < b.at ? -1 : 1; });

    storageAdapter.upsert('members', [meera, black, fresh].concat(rest.members));
    storageAdapter.upsert('ledger', ledger);
    storageAdapter.upsert('offers', [
      { id: ulid(now), title: '₹500 off a hair-spa ritual', detail: 'This week only. Show this message at the salon.', audience: 'all', createdAt: new Date(now - 3 * DAY).toISOString(), sentAt: new Date(now - 2 * DAY).toISOString(), reach: 2500 },
      { id: ulid(now + 1), title: 'Free 15-min hair consultation', detail: 'Book any ritual and add a consultation at no cost.', audience: 'all', createdAt: new Date(now - DAY).toISOString(), sentAt: '', reach: 0 },
      { id: ulid(now + 2), title: 'Gold & Black: complimentary serum', detail: 'A full-size scalp serum with your next visit.', audience: 'Gold', createdAt: new Date(now - HOUR).toISOString(), sentAt: '', reach: 0 }
    ]);
    storageAdapter.upsert('settings', {
      id: 'config', whatsappMembers: 2500,
      milestones: { redeemed: 1, coinsGiven: 5000, black: 5, spendRupees: 1000000 }
    });
  }

  root.seed = { base: seedBase, entry: entry, phone: phone };
})(typeof window !== 'undefined' ? window : globalThis);
