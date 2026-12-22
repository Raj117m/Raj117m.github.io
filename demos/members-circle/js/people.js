/* Joining and codes, shared by the member screen and the owner counter. Touches storage only through storageAdapter. */
(function (root) {
  var db = root.storageAdapter, logic = root.logic;
  function first(name) { return name.split(' ')[0]; }

  /* Her invite code. It ends in random letters, so nobody can guess another member's. */
  function inviteCode(m) { return first(m.name).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) + '-' + m.id.slice(-5); }
  /* One member, one welcome. A friend's code pays the friend 50 points. */
  function register(name, phoneText, friendCode, consent) {
    var clean = String(name || '').trim(), phone = logic.phoneDigits(phoneText), friend = String(friendCode || '').trim().toUpperCase();
    if (clean.length < 2 || clean.length > 60) return { error: 'Enter a name of 2 to 60 characters.' };
    if (phone.length !== 10) return { error: 'Enter a 10 digit mobile number.' };
    if (db.query('members', function (m) { return m.phone === phone; }).length) return { error: 'This number is already a member.' };
    var referrer = friend && db.query('members', function (m) { return m.code === friend || inviteCode(m) === friend; })[0];
    if (friend && !referrer) return { error: 'We could not find that friend’s code. Leave it empty or check it.' };
    var last = db.list('members').reduce(function (max, x) { return Math.max(max, +x.code.slice(3) || 0); }, 0);
    var member = { code: 'MC-' + (last + 1), name: clean, phone: phone, openingSpendPaise: 0, openingVisits: 0, joinedAt: new Date().toISOString() };
    if (consent) member.consent = Object.assign({ v: 1, at: new Date().toISOString() }, consent);
    if (referrer) member.referredBy = referrer.id;
    db.upsert('members', member);
    db.upsert('ledger', { memberId: member.id, kind: 'earn', act: 'welcome', coins: logic.RULES.welcome, amountPaise: 0, receiptId: 'WELCOME-' + phone, note: 'Launch welcome', at: new Date().toISOString() });
    var month = new Date().toISOString().slice(0, 7), many = referrer && db.query('ledger', function (e) { return e.memberId === referrer.id && e.ref === 'reg' && e.at.slice(0, 7) === month; }).length >= logic.RULES.regCap;
    if (many) db.upsert('holds', { memberId: referrer.id, friendId: member.id, friend: first(clean), reason: 'More than ' + logic.RULES.regCap + ' friends this month', status: 'waiting', at: new Date().toISOString() });
    else if (referrer) {
      logic.referralEntries(db.query('ledger', function (e) { return e.memberId === referrer.id; }), member.id, 'reg').forEach(function (r) {
        db.upsert('ledger', Object.assign({ memberId: referrer.id, amountPaise: 0, receiptId: '', at: new Date().toISOString() }, r, { note: first(clean) + ' joined with your link' }));
      });
    }
    return { member: member, referrer: referrer || null };
  }

  /* A code nobody used hands its points back once its 30 minutes are over. */
  function releaseCodes(memberId) {
    db.query('vouchers', function (v) { return (!memberId || v.memberId === memberId) && v.status === 'reserved' && new Date(v.expiresAt).getTime() < Date.now(); }).forEach(function (v) {
      db.upsert('vouchers', Object.assign({}, v, { status: 'released' }));
      db.upsert('ledger', { memberId: v.memberId, kind: 'restore', coins: v.points, amountPaise: 0, receiptId: '', note: 'Unused code ' + v.id + ' returned', at: new Date().toISOString() });
    });
  }

  /* First purchase above 999 pays the friend who brought her, once, plus any milestone it completes. */
  function referralPurchase(member, paise, order) {
    if (!member.referredBy) return [];
    var entries = db.query('ledger', function (e) { return e.memberId === member.referredBy; });
    return logic.referralEntries(entries, member.id, 'buy', paise).map(function (r) {
      var row = Object.assign({ memberId: member.referredBy, amountPaise: 0, receiptId: '', order: order, at: new Date().toISOString() }, r);
      if (r.ref === 'buy') row.note = first(member.name) + ' completed a first purchase';
      db.upsert('ledger', row);
      return row;
    });
  }
  root.people = { inviteCode: inviteCode, register: register, releaseCodes: releaseCodes, referralPurchase: referralPurchase };
})(typeof window !== 'undefined' ? window : globalThis);
