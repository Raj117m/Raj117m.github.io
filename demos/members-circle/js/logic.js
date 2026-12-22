/* Pure rules. No DOM, no storage. All money is integer paise. All thresholds are demo placeholders. */
(function (root) {
  /* Leagues go by points earned in total, so using points never moves her down. */
  var TIERS = [{ name: 'Silver', at: 0 }, { name: 'Gold', at: 1500 }, { name: 'Platinum', at: 3500 }, { name: 'Diamond', at: 6500 }, { name: 'Legend', at: 10000 }];
  /* MS Rewards numbers, taken from the developer specification v2.0. 1 point = 50 paise of shopping credit. */
  var RULES = { pointsPer100: 10, paisePerPoint: 50, minRedeem: 200, maxRedeemPct: 30, expiryDays: 180, welcome: 500, referralReg: 50, referralBuy: 400, referralMinPaise: 99900, refillLead: 5, refillBonus: 50, refillWindow: [-10, 14],
    welcomeLaunch: 500, welcomeNormal: 100, launchStart: '', launchEnd: '', holdDays: 7, regCap: 10, contentBudget: 20000 };
  var LADDER = [200, 500, 1000, 2000, 5000, 10000];
  var MILESTONES = [[3, 500], [5, 1000], [10, 2000], [25, 5000], [50, 10000]];
  /* Each activity is one editable rule. kind: auto (the system adds it), instant (one tap), review (the team approves it first). */
  var EARN = [
    { slug: 'purchase', group: 'Shop', title: 'Shop with us', pts: '10 per ₹100', kind: 'auto', how: 'At the salon or online. Added when your order is complete.' },
    { slug: 'empties', group: 'Shop', title: 'Bring back 5 empties', pts: 200, kind: 'auto', how: 'Show five empty bottles at the salon counter and the team adds the points.' },
    { slug: 'profile', group: 'You', title: 'Complete your beauty profile', pts: 50, kind: 'instant', form: true, once: true, how: 'Skin type, hair type and one concern. Nothing about health.' },
    { slug: 'newsletter', group: 'You', title: 'Join the newsletter', pts: 50, kind: 'instant', once: true, how: 'One gentle email a month. Leave any time.' },
    { slug: 'birthday', group: 'You', title: 'Birthday gift', pts: 200, kind: 'auto', how: 'Added in your birthday month, once a year.' },
    { slug: 'game', group: 'Play', title: 'Daily scratch card', pts: '5 to 25', kind: 'instant', per: 'day', limit: 1, how: 'One card a day.' },
    { slug: 'whatsapp', group: 'Community', title: 'Join the WhatsApp community', pts: 50, kind: 'review', once: true, proof: 'none', how: 'The team confirms you have joined, then adds the points.' },
    { slug: 'google', group: 'Community', title: 'Review us on Google', pts: 100, kind: 'review', once: true, proof: 'link', how: 'Paste the link to your review. The team checks it, then adds the points.' },
    { slug: 'tag', group: 'Community', title: 'Tag us in your post', pts: 100, kind: 'review', per: 'month', limit: 4, proof: 'link', how: 'Paste the link to your post or story that tags us. Approved posts earn once.' },
    { slug: 'feedback', group: 'Community', title: 'Private product feedback', pts: 100, kind: 'review', per: 'month', limit: 2, proof: 'text', how: 'Tell us honestly how a product worked for you. Only we read it.' },
    { slug: 'photo', group: 'Create', title: 'Creative product photograph', pts: 200, kind: 'review', per: 'month', limit: 2, proof: 'photo', how: 'An original photo with your product in it.' },
    { slug: 'unboxing', group: 'Create', title: 'Unboxing video', pts: 300, kind: 'review', per: 'month', limit: 2, proof: 'link', how: 'Share the link to a short unboxing of your order.' },
    { slug: 'reel', group: 'Create', title: 'Promotional reel', pts: 600, kind: 'review', per: 'month', limit: 1, proof: 'link', how: 'An original reel with the product visible.' }
  ];
  var PRODUCTS = [
    { slug: 'shampoo', name: 'Argan repair shampoo', size: '250 ml', days: 45 },
    { slug: 'elixir', name: 'Rosemary scalp elixir', size: '100 ml', days: 60 },
    { slug: 'serum', name: 'Glow serum', size: '30 ml', days: 40 },
    { slug: 'night', name: 'Saffron night cream', size: '50 g', days: 60 },
    { slug: 'mask', name: 'Hair repair mask', size: '200 g', days: 30 },
    { slug: 'shield', name: 'Day shield SPF 50', size: '50 ml', days: 35 }
  ];

  function tierFor(earned) {
    var i = 0;
    TIERS.forEach(function (t, n) { if (earned >= t.at) i = n; });
    var next = TIERS[i + 1];
    return { index: i, name: TIERS[i].name, next: next ? next.name : null, left: next ? next.at - earned : 0,
      progress: next ? Math.max(0, (earned - TIERS[i].at) / (next.at - TIERS[i].at)) : 1 };
  }
  /* Everyone in order. by: 'coins' is what she holds now, 'earned' is everything she ever earned. */
  function board(members, sums, by) {
    return members.map(function (m) { var t = sums.get(m.id); return { m: m, coins: t.coins, earned: t.earned, tier: tierFor(t.earned) }; })
      .sort(function (a, b) { return b[by] - a[by] || (a.m.name < b.m.name ? -1 : 1); }).map(function (x, i) { x.rank = i + 1; return x; });
  }

  function totals(member, entries) {
    var t = { coins: 0, spendPaise: member.openingSpendPaise || 0, visits: member.openingVisits || 0, given: 0, redeemed: 0, earned: purchasePoints(member.openingSpendPaise || 0) };
    entries.forEach(function (e) { add(t, e); });
    return t;
  }
  function add(t, e) {
    t.coins += e.coins;
    if (e.kind !== 'redeem' && e.kind !== 'restore' && e.kind !== 'expire') t.earned += e.coins;
    if (e.coins > 0) t.given += e.coins; else t.redeemed -= e.coins;
    if (e.kind === 'purchase') { t.spendPaise += e.amountPaise; t.visits += 1; }
    if (e.kind === 'reverse') { t.spendPaise += e.amountPaise; if (e.full) t.visits -= 1; }
  }
  /* One pass over the ledger for every member. */
  function summarise(members, ledger) {
    var map = new Map();
    members.forEach(function (m) { map.set(m.id, totals(m, [])); });
    ledger.forEach(function (e) { var t = map.get(e.memberId); if (t) add(t, e); });
    return map;
  }

  function dayKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function normaliseReceipt(id) { return String(id || '').trim().toUpperCase().replace(/\s+/g, ''); }
  function receiptError(id, ledger) {
    var r = normaliseReceipt(id);
    if (r.length < 3 || r.length > 32) return 'Enter a receipt ID of 3 to 32 characters.';
    var used = ledger.some(function (e) { return e.receiptId === r; });
    return used ? 'Receipt ' + r + ' is already recorded. Each receipt counts once.' : '';
  }
  function parseRupees(text) {
    var s = String(text).replace(/[₹,\s]/g, '');
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
    return Math.round(parseFloat(s) * 100);
  }

  function escapeCell(v) { return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
  function parseCsv(text) {
    var rows = [], row = [], cell = '', quoted = false;
    var s = String(text).replace(/^﻿/, '');
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (quoted) {
        if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"' && cell === '') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ''; }); });
  }
  function phoneDigits(v) {
    var d = String(v || '').replace(/\D/g, '');
    return d.length === 12 && d.indexOf('91') === 0 ? d.slice(2) : d;
  }
  function checkImport(text, existingPhones) {
    var rows = parseCsv(text);
    if (!rows.length) return { error: 'The file is empty.', rows: [] };
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var col = function (n) { return head.indexOf(n); };
    if (col('name') < 0 || col('phone') < 0) return { error: 'The first line needs the columns name and phone.', rows: [] };
    var seen = new Set(existingPhones);
    return {
      error: '',
      rows: rows.slice(1).map(function (r, n) {
        var cell = function (name) { return col(name) < 0 ? '' : (r[col(name)] || '').trim(); };
        var raw = (r[col('name')] || ''), name = escapeCell(raw.trim() ? raw.replace(/^ +| +$/g, '') : '');
        var phone = phoneDigits(cell('phone')), problems = [];
        if (raw.trim().length < 2 || raw.trim().length > 60) problems.push('name must be 2 to 60 characters');
        if (phone.length !== 10) problems.push('phone must be 10 digits');
        else if (seen.has(phone)) problems.push('phone already exists');
        var spend = cell('spend_rupees') === '' ? 0 : parseRupees(cell('spend_rupees'));
        if (spend === null) problems.push('spend_rupees must be a plain amount');
        var visits = cell('visits') === '' ? 0 : (/^\d{1,4}$/.test(cell('visits')) ? Number(cell('visits')) : null);
        if (visits === null) problems.push('visits must be a whole number');
        if (!problems.length) seen.add(phone);
        return { line: n + 2, name: name, escaped: name !== raw.replace(/^ +| +$/g, '') && raw.trim() !== '',
          phone: phone, spendPaise: spend || 0, visits: visits || 0, problems: problems };
      })
    };
  }

  /* The owner's numbers, and who is worth a message today. */
  function circle(members, sums, ledger, now) {
    var time = now.getTime(), DAY = 86400000, last = new Map(), given = 0, redeemed = 0, redemptions = 0, spend = 0, top = 0, lost = 0;
    ledger.forEach(function (e) {
      if (e.kind === 'restore') redeemed -= e.coins;
      else if (e.coins > 0) given += e.coins;
      else if (e.kind === 'redeem') redeemed -= e.coins;
      else lost -= e.coins;
      if (e.kind === 'redeem') redemptions++;
      if (e.kind !== 'purchase') return;
      var at = new Date(e.at).getTime();
      if (!(last.get(e.memberId) > at)) last.set(e.memberId, at);
    });
    var welcome = [], near = [], away = [];
    members.forEach(function (m) {
      var t = sums.get(m.id), tier = tierFor(t.earned), seen = last.get(m.id);
      spend += t.spendPaise;
      if (!tier.next) top++;
      if (!t.visits) welcome.push(m);
      else if (tier.next && tier.left <= 400) near.push(m);
      if (seen !== undefined && time - seen > 45 * DAY) away.push(m);
    });
    return { given: given, redeemed: redeemed, live: given - redeemed - lost, redemptions: redemptions, top: top, spendRupees: Math.floor(spend / 100), welcome: welcome, near: near, away: away };
  }

  /* Points a bill earns: 10 for every full 100 rupees, no fractions. */
  function purchasePoints(paise) { return RULES.pointsPer100 * Math.floor(paise / 10000); }
  function creditPaise(points) { return points * RULES.paisePerPoint; }
  /* Most points one bill can use: the smaller of the balance and 30% of the bill. Under the 200-point minimum it is zero. */
  function maxRedeem(balance, billPaise) {
    var cap = Math.floor(billPaise * RULES.maxRedeemPct / (100 * RULES.paisePerPoint));
    var most = Math.min(balance, cap);
    return most >= RULES.minRedeem ? most : 0;
  }
  function referrals(entries) {
    var reg = 0, buy = 0, bonus = 0;
    entries.forEach(function (e) {
      if (e.kind !== 'referral') return;
      if (e.ref === 'reg') reg++; else if (e.ref === 'buy') buy++; else if (e.ref === 'milestone') bonus++;
      else if (e.ref === 'regback') reg--; else if (e.ref === 'buyback') buy--; else if (e.ref === 'milestoneback') bonus--;
    });
    var next = MILESTONES.filter(function (m) { return buy < m[0]; })[0];
    return { registered: reg, purchased: buy, waiting: Math.max(0, reg - buy), milestones: bonus,
      next: next ? { at: next[0], bonus: next[1], left: next[0] - buy } : null };
  }
  /* Counts one kind of friend reward still standing: given, less taken back. */
  function standing(entries, ref, of) { return entries.reduce(function (n, e) { return n + (e.of !== of ? 0 : e.ref === ref ? 1 : e.ref === ref + 'back' ? -1 : 0); }, 0); }
  function friendState(entries, of) { return standing(entries, 'buy', of) > 0 ? 'shopped' : standing(entries, 'reg', of) > 0 ? 'joined' : 'back'; }
  /* A refund or a false friend: take back what she paid, and any friend bonus that no longer holds. */
  function referralBack(entries, of, joinToo) {
    var out = [], n = referrals(entries).purchased;
    function was(test, usual) { var x = entries.filter(test).pop(); return x ? x.coins : usual; }
    if (standing(entries, 'buy', of) > 0) {
      out.push({ kind: 'referral', ref: 'buyback', of: of, coins: -was(function (e) { return e.ref === 'buy' && e.of === of; }, RULES.referralBuy), note: 'Friend’s purchase taken back' });
      MILESTONES.forEach(function (m) { if (n >= m[0] && n - 1 < m[0]) { var had = was(function (e) { return e.ref === 'milestone' && e.step === m[0]; }, 0); if (had) out.push({ kind: 'referral', ref: 'milestoneback', step: m[0], of: of, coins: -had, note: m[0] + ' friends bonus taken back' }); } });
    }
    if (joinToo && standing(entries, 'reg', of) > 0) out.push({ kind: 'referral', ref: 'regback', of: of, coins: -was(function (e) { return e.ref === 'reg' && e.of === of; }, RULES.referralReg), note: 'Friend’s joining taken back' });
    return out;
  }
  /* What a friend's registration or first purchase pays the referrer, once per friend. */
  function referralEntries(referrerEntries, friendId, event, paise) {
    var out = [];
    if (event === 'reg') {
      if (!referrerEntries.some(function (e) { return e.ref === 'reg' && e.of === friendId; }))
        out.push({ kind: 'referral', ref: 'reg', of: friendId, coins: RULES.referralReg, note: 'A friend joined with your link' });
      return out;
    }
    if (paise <= RULES.referralMinPaise || standing(referrerEntries, 'buy', friendId) > 0) return out;
    var before = referrals(referrerEntries).purchased;
    out.push({ kind: 'referral', ref: 'buy', of: friendId, coins: RULES.referralBuy, note: 'Your friend completed a first purchase' });
    MILESTONES.forEach(function (m) {
      if (before < m[0] && before + 1 >= m[0]) out.push({ kind: 'referral', ref: 'milestone', step: m[0], of: friendId, coins: m[1], note: m[0] + ' friends milestone' });
    });
    return out;
  }

  /* Where one activity stands for one member: open, pending (waiting for the team), or done for now. */
  function earnState(act, entries, claims, now) {
    var today = dayKey(now), month = today.slice(0, 7), used = 0, pending = 0, ask = null;
    entries.forEach(function (e) {
      if (e.kind !== 'earn' || e.act !== act.slug) return;
      var k = dayKey(new Date(e.at));
      if (act.once || act.per === 'ever' || (act.per === 'month' && k.slice(0, 7) === month) || (act.per === 'day' && k === today)) used++;
    });
    claims.forEach(function (c) { if (c.act === act.slug && c.status === 'pending') pending++; if (c.act === act.slug && c.status === 'clarify') ask = c; });
    if (ask) return { state: 'clarify', left: 1, claim: ask };
    var cap = act.once ? 1 : act.limit || 1;
    if (used + pending < cap) return { state: 'open', left: cap - used - pending };
    return { state: pending && used < cap ? 'pending' : (act.once ? 'done' : 'limit'), left: 0 };
  }
  /* Today's scratch card. The same member and day always give the same prize, so a refresh cannot re-roll it. */
  function dailyPrize(memberId, day) {
    var s = memberId + day, x = 0;
    for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0;
    return [5, 10, 10, 15, 15, 25][x % 6];
  }
  /* Every batch of points, what is left of it and when it ends. Oldest is used first. Returned points go back to their old batch. */
  function lots(entries) {
    var lots = [], spend = 0, DAY = 86400000;
    entries.slice().sort(function (a, b) { return a.at < b.at ? -1 : 1; }).forEach(function (e) {
      if (e.kind === 'restore') spend -= e.coins;
      else if (e.coins > 0) lots.push({ left: e.coins, end: new Date(e.at).getTime() + RULES.expiryDays * DAY }); else spend -= e.coins;
    });
    lots.forEach(function (l) { var use = Math.min(l.left, spend); l.left -= use; spend -= use; });
    return lots;
  }
  function nextExpiry(entries, now) {
    var live = lots(entries).filter(function (l) { return l.left > 0 && l.end > now.getTime(); });
    if (!live.length) return null;
    var at = live[0].end;
    return { at: at, points: live.filter(function (l) { return l.end === at; }).reduce(function (n, l) { return n + l.left; }, 0) };
  }

  function median(list) {
    var a = list.slice().sort(function (x, y) { return x - y; }), m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  /* Learn how long a bottle lasts each person. Gaps between her own buys of the same product, newest three, middle value.
     One buy gives only the product's usual length until her next refill teaches us. */
  function refills(purchases, now) {
    var DAY = 86400000, by = new Map(), out = [];
    purchases.forEach(function (p) {
      if (!p.product) return;
      var k = p.memberId + '|' + p.product;
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(new Date(p.at).getTime());
    });
    by.forEach(function (times, k) {
      times.sort(function (a, b) { return a - b; });
      var parts = k.split('|'), product = PRODUCTS.filter(function (x) { return x.slug === parts[1]; })[0];
      if (!product) return;
      var gaps = [];
      for (var i = 1; i < times.length; i++) { var g = Math.round((times[i] - times[i - 1]) / DAY); if (g >= 5) gaps.push(g); }
      var recent = gaps.slice(-3), gap = recent.length ? Math.round(median(recent)) : product.days;
      var last = times[times.length - 1], dueAt = last + gap * DAY, left = Math.round((dueAt - now.getTime()) / DAY);
      out.push({ memberId: parts[0], product: product.slug, buys: times.length, gaps: recent, gapDays: gap,
        basis: recent.length >= 2 ? 'learned' : recent.length === 1 ? 'one' : 'estimate',
        last: last, dueAt: dueAt, daysLeft: left,
        used: Math.max(0, Math.min(1, (now.getTime() - last) / (gap * DAY))),
        state: left < -21 ? 'lapsed' : left < 0 ? 'late' : left <= RULES.refillLead ? 'due' : 'ok' });
    });
    return out;
  }

  var logic = { TIERS: TIERS, EARN: EARN, PRODUCTS: PRODUCTS, LADDER: LADDER, MILESTONES: MILESTONES, purchasePoints: purchasePoints, creditPaise: creditPaise,
    maxRedeem: maxRedeem, lots: lots, friendState: friendState, referralBack: referralBack, referrals: referrals, referralEntries: referralEntries, earnState: earnState, dailyPrize: dailyPrize, nextExpiry: nextExpiry, refills: refills, RULES: RULES, tierFor: tierFor, board: board, totals: totals, summarise: summarise, dayKey: dayKey,
    normaliseReceipt: normaliseReceipt, receiptError: receiptError, parseRupees: parseRupees,
    escapeCell: escapeCell, parseCsv: parseCsv, phoneDigits: phoneDigits, checkImport: checkImport, circle: circle };
  root.logic = logic;
})(typeof window !== 'undefined' ? window : globalThis);
