/* Pure rules. No DOM, no storage. All money is integer paise. All thresholds are demo placeholders. */
(function (root) {
  var TIERS = [
    { name: 'Silver', spendPaise: 0, visits: 0 },
    { name: 'Gold', spendPaise: 2500000, visits: 8 },
    { name: 'Black', spendPaise: 7500000, visits: 20 }
  ];
  var RULES = { paisePerCoin: 10000, checkinCoins: 5, monthlyCap: 150, weekGoal: 5, monthlyVisitGoal: 40 };

  function tierFor(spendPaise, visits) {
    var i = 0;
    TIERS.forEach(function (t, n) { if (spendPaise >= t.spendPaise || visits >= t.visits) i = n; });
    var next = TIERS[i + 1];
    if (!next) return { index: i, name: TIERS[i].name, next: null, progress: 1, paiseLeft: 0, visitsLeft: 0 };
    return {
      index: i, name: TIERS[i].name, next: next.name,
      progress: Math.min(1, Math.max(spendPaise / next.spendPaise, visits / next.visits)),
      paiseLeft: next.spendPaise - spendPaise, visitsLeft: next.visits - visits
    };
  }

  function totals(member, entries) {
    var t = { coins: 0, spendPaise: member.openingSpendPaise || 0, visits: member.openingVisits || 0, given: 0, redeemed: 0 };
    entries.forEach(function (e) { add(t, e); });
    return t;
  }
  function add(t, e) {
    t.coins += e.coins;
    if (e.coins > 0) t.given += e.coins; else t.redeemed -= e.coins;
    if (e.kind === 'purchase') { t.spendPaise += e.amountPaise; t.visits += 1; }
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
  function monday(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }
  function week(days, start) {
    var out = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(start); d.setDate(d.getDate() + i);
      out.push({ day: dayKey(d), date: d, done: days.has(dayKey(d)) });
    }
    return out;
  }
  /* Weeks in a row with 5 of 7 days. The running week never breaks the streak. */
  function streak(dayKeys, now) {
    var days = new Set(dayKeys), start = monday(now);
    var current = week(days, start), count = current.filter(function (d) { return d.done; }).length;
    var weeks = count >= RULES.weekGoal ? 1 : 0;
    for (var i = 1; i < 520; i++) {
      var s = new Date(start); s.setDate(s.getDate() - 7 * i);
      if (week(days, s).filter(function (d) { return d.done; }).length < RULES.weekGoal) break;
      weeks++;
    }
    return { weeks: weeks, thisWeek: count, days: current };
  }
  function monthCheckinCoins(entries, now) {
    var month = dayKey(now).slice(0, 7);
    return entries.reduce(function (sum, e) {
      return sum + (e.kind === 'checkin' && dayKey(new Date(e.at)).slice(0, 7) === month ? e.coins : 0);
    }, 0);
  }
  function checkinAward(entries, now) {
    return Math.max(0, Math.min(RULES.checkinCoins, RULES.monthlyCap - monthCheckinCoins(entries, now)));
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

  /* What the owner's day looks like: who to reach out to, and how far the salon has come. */
  function circle(members, sums, ledger, checkins, now) {
    var time = now.getTime(), DAY = 86400000, last = new Map(), given = 0, redeemed = 0, redemptions = 0, visits30 = 0, spend = 0, black = 0;
    ledger.forEach(function (e) {
      if (e.coins > 0) given += e.coins; else redeemed -= e.coins;
      if (e.kind === 'redeem') redemptions++;
      if (e.kind !== 'purchase') return;
      var at = new Date(e.at).getTime();
      if (time - at <= 30 * DAY) visits30++;
      if (!(last.get(e.memberId) > at)) last.set(e.memberId, at);
    });
    var welcome = [], near = [], away = [];
    members.forEach(function (m) {
      var t = sums.get(m.id), tier = tierFor(t.spendPaise, t.visits), seen = last.get(m.id);
      spend += t.spendPaise;
      if (tier.name === 'Black') black++;
      if (!t.visits) welcome.push(m);
      else if (tier.next && (tier.visitsLeft <= 1 || tier.paiseLeft <= 500000)) near.push(m);
      if (seen !== undefined && time - seen > 45 * DAY) away.push(m);
    });
    var from = monday(now).getTime();
    var weekRituals = checkins.filter(function (c) { return new Date(c.at).getTime() >= from - DAY / 2; }).length;
    return { given: given, redeemed: redeemed, visits30: visits30, welcome: welcome, near: near, away: away, weekRituals: weekRituals,
      milestones: [
        { title: 'First coins redeemed', have: redemptions, need: 1 },
        { title: '50 women in the Circle', have: members.length, need: 50 },
        { title: '25 home rituals in a week', have: weekRituals, need: 25 },
        { title: '5 Black members', have: black, need: 5 },
        { title: '10 lakh rupees of loyalty', have: Math.floor(spend / 100), need: 1000000 }
      ] };
  }

  var logic = { TIERS: TIERS, RULES: RULES, tierFor: tierFor, totals: totals, summarise: summarise, dayKey: dayKey,
    monday: monday, streak: streak, monthCheckinCoins: monthCheckinCoins, checkinAward: checkinAward,
    normaliseReceipt: normaliseReceipt, receiptError: receiptError, parseRupees: parseRupees,
    escapeCell: escapeCell, parseCsv: parseCsv, phoneDigits: phoneDigits, checkImport: checkImport, circle: circle };
  root.logic = logic;
})(typeof window !== 'undefined' ? window : globalThis);
