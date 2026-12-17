/* Physio Desk demo. Plain JS, no libraries. Sample data only, kept on this device. */
(function () {
 "use strict";
 var K = "demo_v1_pc_state";
 var D = window.PD;
 var S, view = { pid: null, q: "", form: null, clock: false, sheet: false };

 /* ---------- helpers ---------- */
 var $ = function (s, r) { return (r || document).querySelector(s); };
 var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
 var rs = function (n) { return "₹" + Math.round(n).toLocaleString("en-IN"); };
 var pad = function (n) { return String(n).padStart(2, "0"); };
 var dkey = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
 var pk = function (s) { var p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
 var addD = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
 var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
 var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
 var nice = function (d) { return DOW[d.getDay()] + " " + d.getDate() + " " + MON[d.getMonth()]; };
 var short = function (k) { var d = pk(k); return d.getDate() + " " + MON[d.getMonth()]; };
 var fmtT = function (d) { var h = d.getHours(), a = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + ":" + pad(d.getMinutes()) + " " + a; };
 var day0 = function () { var t = new Date(); t.setHours(0, 0, 0, 0); return t; };
 var nowD = function () { var t = day0(); t.setHours(11, 0, 0, 0); return new Date(t.getTime() + (S.shift || 0) * 60000); };
 var first = function (n) { return String(n).split(" ")[0]; };
 var daysBetween = function (a, b) { return Math.round((pk(dkey(b)) - pk(dkey(a))) / 864e5); };
 function dayLabel(d) { var n = daysBetween(nowD(), d); return n === 0 ? "today" : n === 1 ? "tomorrow" : nice(d); }
 function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

 /* ---------- state ---------- */
 function seed() {
  var b0 = day0(), seq = 1;
  var patients = D.patients.map(function (r, i) {
   return {
    id: i + 1, name: r[0], age: r[1], phone: r[2], complaint: r[3], fee: r[4],
    sessions: r[5].map(function (s) { return { d: dkey(addD(b0, -s[0])), tx: s[1], note: s[2], fee: s[3], paid: s[4] }; })
   };
  });
  var bookings = D.bookings.map(function (r) {
   var at = addD(b0, r[0]); at.setHours(r[1], 0, 0, 0);
   var p = patients[r[2]], came = r[3] === "came";
   return { id: seq++, pid: p.id, name: p.name, phone: p.phone, at: at.toISOString(), status: r[3], via: "seed", cAt: addD(b0, -1).toISOString(), sent: { c: 1, r: came ? 1 : 0, f: 0 } };
  });
  var fb = D.feedback.map(function (r) { return { name: r[0], stars: r[1], text: r[2], d: dkey(addD(b0, r[3])) }; });
  return { v: 1, patients: patients, bookings: bookings, feedback: fb, chat: [], flow: null, seqP: patients.length + 1, seqB: seq, shift: 0, role: "doctor", dt: "today", rt: "book", popups: [] };
 }
 function load() { try { var s = JSON.parse(localStorage.getItem(K)); if (s && s.v === 1 && s.patients) return s; } catch (e) {} return seed(); }
 function save() { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} }
 function pat(id) { return S.patients.filter(function (p) { return p.id === Number(id); })[0]; }
 function bk(id) { return S.bookings.filter(function (b) { return b.id === Number(id); })[0]; }

 /* ---------- patient numbers ---------- */
 function stats(p) {
  var ss = p.sessions.slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; });
  var coll = ss.reduce(function (s, x) { return s + x.paid; }, 0), chg = ss.reduce(function (s, x) { return s + x.fee; }, 0);
  var last = ss[0] || null;
  return { ss: ss, n: ss.length, coll: coll, chg: chg, pend: chg - coll, avg: ss.length ? coll / ss.length : 0, last: last, ago: last ? daysBetween(last.d ? pk(last.d) : nowD(), nowD()) : null };
 }
 function agoTxt(n) { return n === 0 ? "today" : n === 1 ? "yesterday" : n + " days ago"; }
 function nextBooking(p) {
  var t = nowD().getTime();
  return S.bookings.filter(function (b) { return b.pid === p.id && b.status === "booked" && new Date(b.at).getTime() >= t - 3600e3; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); })[0] || null;
 }

 /* ---------- bookings, slots, messages ---------- */
 function live(b) { return b.status === "booked" || b.status === "came"; }
 function onDay(off) { var k = dkey(addD(day0(), off)); return S.bookings.filter(function (b) { return dkey(new Date(b.at)) === k && b.status !== "cancel"; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); }); }
 function freeSlots(off) {
  var d = addD(day0(), off); if (d.getDay() === 0) return [];
  var taken = onDay(off).filter(live).map(function (b) { return new Date(b.at).getHours(); });
  var nm = nowD().getHours() * 60 + nowD().getMinutes();
  return D.hours.filter(function (h) { return taken.indexOf(h) < 0 && (off > 0 || h * 60 > nm + 30); });
 }
 function openDays(n) { var r = []; for (var o = 0; o < 10 && r.length < n; o++) if (freeSlots(o).length) r.push(o); return r; }
 var COMP = [["knee", "Knee pain"], ["back", "Back pain"], ["neck", "Neck pain"], ["shoulder", "Shoulder pain"], ["ankle", "Ankle pain"], ["elbow", "Elbow pain"], ["wrist", "Wrist pain"], ["heel", "Heel pain"], ["hip", "Hip pain"], ["leg", "Leg pain"], ["sciatica", "Sciatica"]];
 function guessComplaint(t) { t = t.toLowerCase(); for (var i = 0; i < COMP.length; i++) if (t.indexOf(COMP[i][0]) > -1) return COMP[i][1]; return "To be checked"; }
 function makeBooking(name, phone, off, hour, via, complaint) {
  var at = addD(day0(), off); at.setHours(hour, 0, 0, 0);
  var p = S.patients.filter(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })[0];
  if (!p) { p = { id: S.seqP++, name: name, age: "", phone: phone, complaint: complaint || "To be checked", fee: 600, sessions: [] }; S.patients.push(p); }
  var b = { id: S.seqB++, pid: p.id, name: p.name, phone: phone || p.phone, at: at.toISOString(), status: "booked", via: via, cAt: nowD().toISOString(), sent: { c: via === "chat" ? 1 : 0, r: 0, f: 0 } };
  S.bookings.push(b); S.popups.push(b.id); save();
  return b;
 }
 function msg(kind, b) {
  var d = new Date(b.at), n = first(b.name), t = fmtT(d);
  if (kind === "c") return "Hello " + n + ", your physiotherapy appointment at " + D.clinic + " is booked for " + dayLabel(d) + " at " + t + ". Reply CANCEL if you cannot come.";
  if (kind === "r") return "Hello " + n + ", a reminder: your appointment at " + D.clinic + " is " + dayLabel(d) + " at " + t + ". Please come 10 minutes early. See you soon.";
  return "Hi " + n + ", thank you for visiting " + D.clinic + " today. Please rate your treatment from 1 to 5 and tell us how it went. Your feedback helps us care for you better.";
 }
 var KIND = { c: "Booking confirmation", r: "Reminder", f: "Feedback request" };
 function queue() {
  var out = [];
  S.bookings.forEach(function (b) {
   var at = new Date(b.at).getTime(), c = new Date(b.cAt).getTime();
   if (b.status === "booked") {
    out.push({ b: b, k: "c", due: new Date(c), sent: !!b.sent.c });
    out.push({ b: b, k: "r", due: new Date(Math.max(at - D.remindMin * 60000, c)), sent: !!b.sent.r });
   }
   if (b.status === "came") out.push({ b: b, k: "f", due: new Date(at + D.feedbackMin * 60000), sent: !!b.sent.f });
  });
  return out;
 }
 function dueNow() { var t = nowD().getTime(); return queue().filter(function (q) { return !q.sent && q.due.getTime() <= t && (q.k !== "r" || new Date(q.b.at).getTime() > t); }).sort(function (a, b) { return a.due - b.due; }); }
 function later() { var t = nowD().getTime(); return queue().filter(function (q) { return !q.sent && q.due.getTime() > t; }).sort(function (a, b) { return a.due - b.due; }); }

 /* ---------- chat bot ---------- */
 function say(text, chips) { S.chat.push({ from: "bot", text: text, chips: chips || null }); }
 function me(text) { S.chat.push({ from: "me", text: text }); }
 function dayChips() { return openDays(3).map(function (o) { return { l: o === 0 ? "Today" : o === 1 ? "Tomorrow" : nice(addD(day0(), o)), v: "day:" + o }; }); }
 function startBooking(complaint) {
  S.flow = { step: "day", complaint: complaint || "To be checked" };
  var ch = dayChips();
  if (!ch.length) { say("Sorry, we are fully booked for the next days. Please call the clinic.", null); S.flow = null; return; }
  say("Hello! This is the " + D.clinic + " assistant. I can book your appointment right now. Which day suits you?", ch);
 }
 function slotChips(off) { return freeSlots(off).map(function (h) { var d = new Date(); d.setHours(h, 0, 0, 0); return { l: fmtT(d), v: "slot:" + off + ":" + h }; }); }
 function menu() { say("Hello! This is the " + D.clinic + " assistant. How can I help?", [{ l: "Book an appointment", v: "start" }, { l: "Session fee", v: "faq:fee" }, { l: "Clinic timings", v: "faq:time" }]); }
 function faq(k) {
  if (k === "fee") say("A physiotherapy session is Rs 600 to Rs 900 depending on the treatment. The doctor tells you the exact fee after the first check.", [{ l: "Book an appointment", v: "start" }]);
  else say("We are open Monday to Saturday, 10 am to 1 pm and 4 pm to 8 pm. Closed on Sunday. Address: " + D.address + ".", [{ l: "Book an appointment", v: "start" }]);
 }
 function botReply(text) {
  var t = text.toLowerCase(), f = S.flow;
  if (f && f.step === "name") {
   var name = text.trim().replace(/\s+/g, " ").slice(0, 40);
   if (name.length < 2) { say("Please type your name so we can write it in the register."); return; }
   var b = makeBooking(name, "9876543210", f.off, f.hour, "chat", f.complaint);
   S.flow = null;
   say("✓ " + msg("c", b).replace("Hello " + first(b.name) + ", your", "Thank you " + first(b.name) + ". Your") + "\n\nI will send you a reminder " + D.remindMin / 60 + " hours before, and ask for your feedback after the session.");
   return;
  }
  if (f && f.step === "comment") {
   var fb = S.feedback[S.feedback.length - 1]; if (fb) fb.text = text.trim().slice(0, 140);
   S.flow = null; say("Thank you. The doctor will read this."); return;
  }
  if (f && (f.step === "day" || f.step === "slot")) { say("Please tap one of the options above.", f.step === "day" ? dayChips() : slotChips(f.off)); return; }
  if (/fee|price|cost|charge|rate|how much/.test(t)) return faq("fee");
  if (/time|timing|open|close|hours|when/.test(t) && !/appointment|book/.test(t)) return faq("time");
  if (/book|appointment|slot|pain|hurt|knee|back|neck|shoulder|ankle|elbow|wrist|heel|hip|sciatica|treatment|physio/.test(t)) return startBooking(guessComplaint(t));
  menu();
 }
 function onChip(v) {
  var p = v.split(":"), k = p[0];
  var label = { start: "Book an appointment" }[v];
  if (k === "start") { me(label); startBooking(); }
  else if (k === "faq") { me(p[1] === "fee" ? "Session fee" : "Clinic timings"); faq(p[1]); }
  else if (k === "day") {
   var off = Number(p[1]); me(off === 0 ? "Today" : off === 1 ? "Tomorrow" : nice(addD(day0(), off)));
   var sc = slotChips(off); S.flow = { step: "slot", off: off, complaint: S.flow ? S.flow.complaint : "To be checked" };
   say("Free times " + (off === 0 ? "today" : off === 1 ? "tomorrow" : "on " + nice(addD(day0(), off))) + ":", sc);
  }
  else if (k === "slot") {
   var o = Number(p[1]), h = Number(p[2]), d = new Date(); d.setHours(h, 0, 0, 0);
   me(fmtT(d)); S.flow = { step: "name", off: o, hour: h, complaint: S.flow ? S.flow.complaint : "To be checked" };
   say("Good. Please type your full name.");
  }
  else if (k === "star") {
   var n = Number(p[1]), bid = Number(p[2]), b = bk(bid);
   me("★".repeat(n) + " (" + n + " of 5)");
   S.feedback.push({ name: b ? b.name : "Patient", stars: n, text: "", d: dkey(nowD()) });
   b.rating = n; S.flow = { step: "comment" };
   say(n >= 4 ? "Thank you! Happy to hear it. Anything you would like to tell us? (You can skip this.)" : "Sorry to hear that. What can we do better? (You can skip this.)");
  }
  save();
 }

 /* ---------- icons ---------- */
 var IC = {
  today: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6"/><path d="M16 4.500a3.500 3.500 0 010 7M18 14c2.500.6 4 2.500 4 6"/></svg>',
  money: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.500"/><path d="M6 9v.01M18 15v.01"/></svg>',
  msg: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>'
 };

 /* ---------- DOCTOR ---------- */
 function lastLine(p) {
  var st = stats(p);
  if (!st.last) return '<span class="newtag">New patient · no earlier visits</span>';
  return '<span class="lastl"><b>Last: ' + short(st.last.d) + '</b> (' + agoTxt(st.ago) + ') · ' + esc(st.last.tx.join(", ")) + (st.last.note ? '<br><i>“' + esc(st.last.note) + '”</i>' : "") + "</span>";
 }
 function dToday() {
  var list = onDay(0).filter(live), t = nowD();
  var h = '<div class="hero"><span class="kick">' + nice(t) + '</span><h2>Good morning, ' + esc(D.doctor) + '</h2><p>' + (list.length ? "<b>" + list.length + " patients</b> today. Their last treatment is shown so you do not have to remember." : "No bookings yet today.") + "</p></div>";
  if (!list.length) h += '<p class="muted">Bookings made by the reception or by the WhatsApp assistant appear here.</p>';
  list.forEach(function (b) {
   var p = pat(b.pid), st = stats(p), logged = st.last && st.last.d === dkey(t);
   h += '<article class="card pc" data-act="open" data-v="' + p.id + '" tabindex="0" role="button"><div class="pt"><b class="tm">' + fmtT(new Date(b.at)) + '</b><div class="pn"><b>' + esc(p.name) + '</b><small>' + esc(p.complaint) + "</small></div>" +
    (logged ? '<span class="pill ok">Session written</span>' : b.status === "came" ? '<span class="pill warn">Waiting for you</span>' : '<span class="pill">Booked</span>') + "</div>" + lastLine(p) +
    (st.pend > 0 ? '<span class="due">Pending ' + rs(st.pend) + "</span>" : "") + "</article>";
  });
  var tom = onDay(1).filter(live);
  if (tom.length) h += '<h3 class="sec">Tomorrow</h3>' + tom.map(function (b) { var p = pat(b.pid); return '<div class="mini" data-act="open" data-v="' + p.id + '"><b>' + fmtT(new Date(b.at)) + "</b> " + esc(p.name) + " <small>" + esc(p.complaint) + "</small></div>"; }).join("");
  return h;
 }
 function dPatients() {
  if (view.pid) return dCard(pat(view.pid));
  var q = view.q.trim().toLowerCase();
  var list = S.patients.filter(function (p) { return !q || (p.name + " " + p.phone).toLowerCase().indexOf(q) > -1; })
   .sort(function (a, b) { var x = stats(a).last, y = stats(b).last; return (y ? y.d : "") < (x ? x.d : "") ? -1 : 1; });
  var h = '<div class="bar"><input class="search" type="search" placeholder="Type a patient name or phone" value="' + esc(view.q) + '" data-live="q" aria-label="Search patients" autocomplete="off"><button class="btn pri" data-act="newp">+ New</button></div>';
  if (q && list.length) {
   h += '<p class="muted">' + list.length + " found. Tap a name to see what was done last.</p>";
  }
  h += '<div class="card tight"><ul class="plist">';
  if (!list.length) h += '<li class="empty">No patient with this name. Tap “+ New” to add.</li>';
  list.forEach(function (p) {
   var st = stats(p), away = st.ago != null && st.ago >= 14;
   h += '<li class="pl" data-act="open" data-v="' + p.id + '" tabindex="0" role="button"><div><b>' + esc(p.name) + "</b><small>" + esc(p.complaint) + '</small></div><div class="pr"><span>' + (st.last ? "Last " + short(st.last.d) : "New") + "</span><small>" + (away ? '<em class="away">' + st.ago + " days away</em>" : st.n + " sessions · " + rs(st.coll)) + "</small></div></li>";
  });
  return h + "</ul></div>";
 }
 function dCard(p) {
  var st = stats(p), nb = nextBooking(p);
  var h = '<button class="back" data-act="back">‹ All patients</button><div class="card ph"><div class="ch"><div><h2>' + esc(p.name) + "</h2><p class='muted'>" + (p.age ? p.age + " yrs · " : "") + esc(p.phone) + "</p></div></div><p class='comp'>" + esc(p.complaint) + "</p></div>";
  if (st.last) h += '<div class="card lastbox"><span class="kick">What was done last time</span><p class="big">' + short(st.last.d) + ' · ' + agoTxt(st.ago) + '</p><div class="tx">' + st.last.tx.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div>" + (st.last.note ? '<p class="lnote">“' + esc(st.last.note) + "”</p>" : "") + "</div>";
  else h += '<div class="card lastbox"><span class="kick">New patient</span><p>No earlier sessions. Add the first one below.</p></div>';
  h += '<div class="stats"><div class="stat"><small>Sessions done</small><b>' + st.n + '</b></div><div class="stat"><small>Collected so far</small><b>' + rs(st.coll) + '</b></div><div class="stat"><small>Per session (average)</small><b>' + rs(st.avg || p.fee) + '</b></div><div class="stat' + (st.pend > 0 ? " warnbox" : "") + '"><small>' + (st.pend > 0 ? "Pending" : "Pending") + "</small><b>" + rs(Math.max(0, st.pend)) + '</b></div></div>';
  h += '<p class="muted next">' + (nb ? "Next appointment: <b>" + cap(dayLabel(new Date(nb.at))) + " " + fmtT(new Date(nb.at)) + "</b>" : "No next appointment booked.") + "</p>";
  h += '<button class="btn pri wide" data-act="addsess" data-v="' + p.id + '">+ Add today’s session</button>';
  h += '<h3 class="sec">All visits</h3><div class="card tight"><ul class="hist">';
  if (!st.ss.length) h += '<li class="empty">Nothing written yet.</li>';
  st.ss.forEach(function (s, i) {
   h += '<li><div class="hd"><b>' + short(s.d) + "</b><span>" + rs(s.paid) + (s.paid < s.fee ? ' <em class="away">of ' + rs(s.fee) + "</em>" : "") + '</span></div><div class="tx">' + s.tx.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div>" + (s.note ? "<p>" + esc(s.note) + "</p>" : "") + "</li>";
  });
  return h + "</ul></div>";
 }
 function dMoney() {
  var t = nowD(), tk = dkey(t), wk = dkey(addD(t, -6)), mk = t.getFullYear() + "-" + pad(t.getMonth() + 1);
  var all = []; S.patients.forEach(function (p) { p.sessions.forEach(function (s) { all.push({ p: p, s: s }); }); });
  var sum = function (f) { return all.filter(f).reduce(function (a, x) { return a + x.s.paid; }, 0); };
  var dues = S.patients.map(function (p) { return { p: p, st: stats(p) }; }).filter(function (x) { return x.st.pend > 0; }).sort(function (a, b) { return b.st.pend - a.st.pend; });
  var avg = S.feedback.length ? S.feedback.reduce(function (a, f) { return a + f.stars; }, 0) / S.feedback.length : 0;
  var h = '<div class="stats three"><div class="stat"><small>Today</small><b>' + rs(sum(function (x) { return x.s.d === tk; })) + '</b></div><div class="stat"><small>Last 7 days</small><b>' + rs(sum(function (x) { return x.s.d >= wk && x.s.d <= tk; })) + '</b></div><div class="stat"><small>This month</small><b>' + rs(sum(function (x) { return x.s.d.indexOf(mk) === 0; })) + "</b></div></div>";
  h += '<div class="card"><div class="ch"><h3>Money still to collect</h3><span class="count">' + dues.length + "</span></div>";
  if (!dues.length) h += '<p class="muted">Everyone has paid in full.</p>';
  else h += '<ul class="rows">' + dues.map(function (x) { return '<li class="row" data-act="open" data-v="' + x.p.id + '"><div><b>' + esc(x.p.name) + "</b><small>" + x.st.n + ' sessions</small></div><div class="rr"><b class="red">' + rs(x.st.pend) + "</b></div></li>"; }).join("") + "</ul>";
  h += "</div>";
  h += '<div class="card"><div class="ch"><h3>What patients say</h3><span class="count">' + (avg ? avg.toFixed(1) + " ★" : "–") + '</span></div><ul class="rows">' + S.feedback.slice().reverse().slice(0, 6).map(function (f) { return '<li class="row"><div><b>' + esc(f.name) + '</b> <span class="stars">' + "★".repeat(f.stars) + "</span><small>" + (f.text ? "“" + esc(f.text) + "”" : "No comment") + "</small></div><small>" + short(f.d) + "</small></li>"; }).join("") + "</ul></div>";
  return h;
 }

 /* ---------- RECEPTION ---------- */
 function bRow(b) {
  var p = pat(b.pid), d = new Date(b.at), st = b.status;
  var pill = st === "came" ? '<span class="pill ok">Came</span>' : st === "noshow" ? '<span class="pill bad">No-show</span>' : '<span class="pill">Booked</span>';
  var act = st === "booked" ? '<button class="sm yes" data-act="came" data-v="' + b.id + '">Came</button><button class="sm" data-act="noshow" data-v="' + b.id + '">No-show</button><button class="sm" data-act="cancel" data-v="' + b.id + '">Cancel</button>' : "";
  return '<li class="br"><b class="tm">' + fmtT(d) + '</b><div class="pn"><b>' + esc(b.name) + '</b><small>' + esc(p ? p.complaint : "") + (b.via === "chat" ? " · via WhatsApp assistant" : "") + "</small></div>" + pill + (act ? '<div class="acts">' + act + "</div>" : "") + "</li>";
 }
 function rBook() {
  var t = nowD(), nowT = t.getTime();
  var nx = S.bookings.filter(function (b) { return b.status === "booked" && new Date(b.at).getTime() >= nowT - 30 * 60000; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); })[0];
  var h = '<div class="hero"><span class="kick">' + nice(t) + " · " + fmtT(t) + '</span><h2>Reception desk</h2>' + (nx ? "<p>Next patient: <b>" + esc(nx.name) + "</b> at <b>" + fmtT(new Date(nx.at)) + "</b> (" + cap(dayLabel(new Date(nx.at))) + ").</p>" : "<p>No more bookings.</p>") + "</div>";
  var dn = dueNow();
  if (dn.length) h += '<div class="note"><span><b>' + dn.length + " message" + (dn.length > 1 ? "s" : "") + "</b> ready to send.</span><button class=\"btn pri\" data-act=\"rtab\" data-v=\"msg\">Open</button></div>";
  h += '<button class="btn wide" data-act="addb">+ Add booking (phone call or walk-in)</button>';
  [0, 1].forEach(function (o) {
   var l = onDay(o);
   h += '<h3 class="sec">' + (o === 0 ? "Today" : "Tomorrow") + " · " + nice(addD(day0(), o)) + '</h3><div class="card tight"><ul class="blist">' + (l.length ? l.map(bRow).join("") : '<li class="empty">No bookings.</li>') + "</ul></div>";
  });
  return h;
 }
 function qCard(q, now) {
  return '<li class="qc"><div class="qh"><span class="tag ' + q.k + '">' + KIND[q.k] + "</span><b>" + esc(q.b.name) + "</b><small>" + (now ? "Due " + fmtT(q.due) : "Goes at " + fmtT(q.due)) + " · " + esc(q.b.phone) + "</small></div><p class=\"qt\">" + esc(msg(q.k, q.b)) + "</p>" + (now ? '<button class="btn pri" data-act="sendq" data-v="' + q.b.id + ":" + q.k + '">Send on WhatsApp</button>' : "") + "</li>";
 }
 function rMsg() {
  var dn = dueNow(), lt = later(), sent = queue().filter(function (q) { return q.sent; });
  var h = '<div class="hero"><span class="kick">Tap to send</span><h2>Messages</h2><p>The system writes every message and says when it is due. You tap once to send it from the clinic WhatsApp.</p></div>';
  h += '<h3 class="sec">Send now <span class="count' + (dn.length ? " warn" : "") + '">' + dn.length + '</span></h3>' + (dn.length ? '<ul class="qlist">' + dn.map(function (q) { return qCard(q, true); }).join("") + "</ul>" : '<p class="muted">Nothing is waiting. Well done.</p>');
  h += '<h3 class="sec">Scheduled <span class="count">' + lt.length + '</span></h3>' + (lt.length ? '<ul class="qlist soft">' + lt.slice(0, 6).map(function (q) { return qCard(q, false); }).join("") + "</ul>" : '<p class="muted">Nothing scheduled.</p>');
  h += '<p class="muted pad">' + sent.length + " messages already sent.</p>";
  return h;
 }

 /* ---------- PATIENT PHONE ---------- */
 function vPhone() {
  var h = '<div class="phone"><div class="pbar"><span class="av">SP</span><div><b>' + esc(D.clinic) + "</b><small>online · replies at once</small></div></div><div class=\"thread\" id=\"thread\">";
  if (!S.chat.length) h += '<p class="hint">Demo: this is what a patient sees on WhatsApp. Tap a line below to send it as the patient.</p>';
  S.chat.forEach(function (m, i) {
   h += '<div class="bub ' + m.from + '">' + esc(m.text).replace(/\n/g, "<br>") + "</div>";
  });
  var lastBot = S.chat.length ? S.chat[S.chat.length - 1] : null;
  var chips = lastBot && lastBot.from === "bot" && lastBot.chips ? lastBot.chips : null;
  if (!S.chat.length) chips = [{ l: "Hi, my knee hurts. Can I get an appointment?", v: "say:knee" }, { l: "Hello, what is the session fee?", v: "say:fee" }, { l: "What are your timings?", v: "say:time" }];
  h += "</div>";
  if (chips) h += '<div class="qchips">' + chips.map(function (c) { return '<button class="qc2" data-act="chip" data-v="' + esc(c.v) + '">' + esc(c.l) + "</button>"; }).join("") + "</div>";
  h += '<form class="inrow" data-act="send"><input id="ci" type="text" placeholder="Type a message" autocomplete="off" maxlength="120" aria-label="Type a message"><button class="send" type="submit" aria-label="Send">➤</button></form></div>';
  h += '<p class="fine">In the real version the clinic’s own WhatsApp number sends these replies, and the booking lands on the reception screen at once.</p><button class="lnk" data-act="chatreset">Start the chat again</button>';
  return h;
 }

 /* ---------- sheets ---------- */
 function sheet(html) {
  var s = $("#sheet"), was = !s.hidden;
  s.innerHTML = '<div class="sh-back" data-act="close"></div><div class="sh-box' + (was ? " still" : "") + '" role="dialog" aria-modal="true"><button class="sh-x" data-act="close" aria-label="Close">×</button>' + html + "</div>";
  s.hidden = false; document.body.classList.add("lock");
  var f = s.querySelector("[autofocus]"); if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
 }
 function closeSheet() { var s = $("#sheet"); s.hidden = true; s.innerHTML = ""; document.body.classList.remove("lock"); view.form = null; }
 function toast(m) { var t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, 2800); }

 function openSession(pid) {
  var p = pat(pid), st = stats(p);
  view.form = { pid: p.id, tx: [], fee: p.fee, paid: p.fee };
  renderSession();
 }
 function renderSession() {
  var F = view.form, p = pat(F.pid), st = stats(p);
  var h = '<h3 class="sh-t">Today’s session</h3><p class="fi"><b>' + esc(p.name) + "</b><small>" + esc(p.complaint) + "</small></p>";
  if (st.last) h += '<button class="btn same" data-act="same">Same as last time</button><small class="muted">' + esc(st.last.tx.join(", ")) + "</small>";
  h += '<label class="fl">Treatment given</label><div class="tx sel">' + D.tx.map(function (t) { return '<button class="fc' + (F.tx.indexOf(t) > -1 ? " cur" : "") + '" data-act="tx" data-v="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") + "</div>";
  h += '<label class="fl">Note for next time (optional)</label><textarea id="sn" class="in" rows="2" maxlength="140" placeholder="e.g. Pain 3/10, bend 120 degrees">' + esc(F.note || "") + "</textarea>";
  h += '<div class="two"><div><label class="fl">Charged (₹)</label><input id="sf" class="in" type="number" inputmode="numeric" min="0" value="' + esc(F.fee) + '"></div><div><label class="fl">Paid now (₹)</label><input id="sp" class="in" type="number" inputmode="numeric" min="0" value="' + esc(F.paid) + '"></div></div>';
  h += '<div class="sh-foot"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="savesess">Save session</button></div>';
  sheet(h);
 }
 function openNew() {
  sheet('<h3 class="sh-t">New patient</h3><label class="fl">Name</label><input id="nn" class="in" type="text" maxlength="40" autofocus><label class="fl">Phone</label><input id="np" class="in" type="tel" inputmode="numeric" maxlength="12" placeholder="10 digits"><div class="two"><div><label class="fl">Age</label><input id="na" class="in" type="number" min="1" max="110"></div><div><label class="fl">Fee per session (₹)</label><input id="nf" class="in" type="number" min="0" value="600"></div></div><label class="fl">Complaint</label><input id="nc" class="in" type="text" maxlength="60" placeholder="e.g. Knee pain"><div class="sh-foot"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="savenew">Save</button></div>');
 }
 function openAdd() {
  var ds = openDays(5).map(function (o) { return [o, o === 0 ? "Today" : o === 1 ? "Tomorrow" : nice(addD(day0(), o))]; });
  view.form = { off: ds.length ? ds[0][0] : 0, hour: null };
  renderAdd(ds);
 }
 function renderAdd(ds) {
  var F = view.form; ds = ds || openDays(5).map(function (o) { return [o, o === 0 ? "Today" : o === 1 ? "Tomorrow" : nice(addD(day0(), o))]; });
  var sl = freeSlots(F.off);
  var h = '<h3 class="sh-t">Add booking</h3><label class="fl">Patient name</label><input id="bn" class="in" type="text" maxlength="40" value="' + esc(F.name || "") + '" list="plist" autocomplete="off" autofocus><datalist id="plist">' + S.patients.map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join("") + '</datalist><label class="fl">Phone</label><input id="bp" class="in" type="tel" inputmode="numeric" maxlength="12" value="' + esc(F.phone || "") + '" placeholder="10 digits">';
  h += '<label class="fl">Day</label><div class="tx sel">' + ds.map(function (d) { return '<button class="fc' + (F.off === d[0] ? " cur" : "") + '" data-act="bday" data-v="' + d[0] + '">' + d[1] + "</button>"; }).join("") + "</div>";
  h += '<label class="fl">Time</label><div class="tx sel">' + (sl.length ? sl.map(function (hh) { var d = new Date(); d.setHours(hh, 0, 0, 0); return '<button class="fc' + (F.hour === hh ? " cur" : "") + '" data-act="bhour" data-v="' + hh + '">' + fmtT(d) + "</button>"; }).join("") : '<span class="muted">No free time this day.</span>') + "</div>";
  h += '<div class="sh-foot"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="saveb">Book</button></div>';
  sheet(h);
 }
 function openSend(bid, k) {
  var b = bk(bid), m = msg(k, b);
  sheet('<h3 class="sh-t">Send on WhatsApp</h3><p class="muted">To <b>' + esc(b.name) + "</b> · " + esc(b.phone) + '</p><div class="wa">' + esc(m) + '</div><p class="fine">Demo: this screen shows what the real button does. In the live version it opens WhatsApp with this text already typed, and you press send. Nothing is sent from this demo.</p><div class="sh-foot"><button class="btn" data-act="close">Cancel</button><button class="btn pri" data-act="marksent" data-v="' + bid + ":" + k + '">Done, I sent it</button></div>');
 }
 function openClock() {
  sheet('<h3 class="sh-t">Demo clock</h3><p class="muted">Time moves only when you tap. Use it to see the reminder and the feedback message appear on time.</p><p class="big">Now: ' + fmtT(nowD()) + '</p><div class="clk"><button class="btn" data-act="adv" data-v="30">+ 30 minutes</button><button class="btn" data-act="adv" data-v="60">+ 1 hour</button><button class="btn pri" data-act="nextmsg">Jump to next message</button><button class="btn" data-act="clkreset">Back to 11:00 am</button></div>');
 }
 function popupSheet() {
  var id = S.popups[0], b = bk(id); if (!b) { S.popups.shift(); return; }
  var p = pat(b.pid), d = new Date(b.at);
  sheet('<div class="pop"><span class="ring">✓</span><h3>New booking</h3><p class="popn">' + esc(b.name) + '</p><p class="popt">' + cap(dayLabel(d)) + " at <b>" + fmtT(d) + "</b></p><p class=\"muted\">" + esc(p ? p.complaint : "") + (b.via === "chat" ? " · booked by the WhatsApp assistant" : "") + '</p><p class="muted">Confirmation sent. Reminder goes at ' + fmtT(new Date(d.getTime() - D.remindMin * 60000)) + ".</p><button class=\"btn pri wide\" data-act=\"gotit\">Got it</button></div>");
 }

 /* ---------- render ---------- */
 function render() {
  var r = S.role;
  document.body.dataset.role = r;
  var due = dueNow().length, pops = S.popups.length;
  $("#roles").innerHTML = [["doctor", "Doctor"], ["recep", "Reception"], ["phone", "Patient phone"]].map(function (x) {
   var b = x[0] === "recep" ? (pops + due) : 0;
   return '<button class="' + (r === x[0] ? "cur" : "") + '" data-act="role" data-v="' + x[0] + '">' + x[1] + (b ? '<i class="dot">' + b + "</i>" : "") + "</button>";
  }).join("");
  $("#clock").textContent = "Demo time " + fmtT(nowD());
  var tabs = [];
  if (r === "doctor") tabs = [["today", "Today", IC.today], ["patients", "Patients", IC.people], ["money", "Money", IC.money]];
  if (r === "recep") tabs = [["book", "Bookings", IC.today], ["msg", "Messages", IC.msg]];
  var cur = r === "doctor" ? S.dt : S.rt;
  $("#tabs").hidden = !tabs.length;
  $("#tabs").innerHTML = tabs.map(function (t) { var c = t[0] === "msg" && due ? '<i class="dot">' + due + "</i>" : ""; return '<button class="' + (cur === t[0] ? "cur" : "") + '" data-act="' + (r === "doctor" ? "dtab" : "rtab") + '" data-v="' + t[0] + '">' + t[2] + "<span>" + t[1] + "</span>" + c + "</button>"; }).join("");
  var body = r === "doctor" ? (S.dt === "patients" ? dPatients() : S.dt === "money" ? dMoney() : dToday()) : r === "recep" ? (S.rt === "msg" ? rMsg() : rBook()) : vPhone();
  var keep = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("search");
  var pos = keep ? document.activeElement.selectionStart : 0;
  $("#app").innerHTML = body;
  if (keep) { var s = $("#app .search"); if (s) { s.focus(); s.setSelectionRange(pos, pos); } }
  var th = $("#thread"); if (th) th.scrollTop = th.scrollHeight;
  if (r === "recep" && S.popups.length && $("#sheet").hidden) popupSheet();
 }

 /* ---------- events ---------- */
 function nextDue() { var t = nowD().getTime(); var l = queue().filter(function (q) { return !q.sent && q.due.getTime() > t; }).sort(function (a, b) { return a.due - b.due; }); return l[0] || null; }
 document.addEventListener("click", function (ev) {
  var el = ev.target.closest("[data-act]"); if (!el || el.tagName === "FORM") return;
  var a = el.dataset.act, v = el.dataset.v;
  if (a === "role") { S.role = v; view.pid = null; save(); closeSheet(); render(); window.scrollTo(0, 0); }
  else if (a === "dtab") { S.dt = v; view.pid = null; save(); render(); window.scrollTo(0, 0); }
  else if (a === "rtab") { S.rt = v; save(); render(); window.scrollTo(0, 0); }
  else if (a === "open") { S.dt = "patients"; view.pid = Number(v); save(); render(); window.scrollTo(0, 0); }
  else if (a === "back") { view.pid = null; render(); }
  else if (a === "newp") openNew();
  else if (a === "savenew") {
   var nm = $("#nn").value.trim(); if (nm.length < 2) { toast("Type the name"); return; }
   var p = { id: S.seqP++, name: nm, age: $("#na").value, phone: $("#np").value.trim(), complaint: $("#nc").value.trim() || "To be checked", fee: Number($("#nf").value) || 600, sessions: [] };
   S.patients.push(p); save(); closeSheet(); S.dt = "patients"; view.pid = p.id; render(); toast("Patient added");
  }
  else if (a === "addsess") openSession(v);
  else if (a === "same") { var st = stats(pat(view.form.pid)); view.form.note = $("#sn").value; view.form.fee = $("#sf").value; view.form.paid = $("#sp").value; view.form.tx = st.last ? st.last.tx.slice() : []; renderSession(); }
  else if (a === "tx") { view.form.note = $("#sn").value; view.form.fee = $("#sf").value; view.form.paid = $("#sp").value; var i = view.form.tx.indexOf(v); if (i > -1) view.form.tx.splice(i, 1); else view.form.tx.push(v); renderSession(); }
  else if (a === "savesess") {
   var F = view.form, p2 = pat(F.pid), fee = Number($("#sf").value), paid = Number($("#sp").value);
   if (!F.tx.length) { toast("Tap the treatment given"); return; }
   if (!(fee >= 0) || !(paid >= 0)) { toast("Check the amounts"); return; }
   p2.sessions.push({ d: dkey(nowD()), tx: F.tx.slice(), note: $("#sn").value.trim(), fee: fee, paid: paid });
   S.bookings.forEach(function (b) { if (b.pid === p2.id && b.status === "booked" && dkey(new Date(b.at)) === dkey(nowD())) b.status = "came"; });
   save(); closeSheet(); render(); toast("Saved. " + rs(paid) + " collected");
  }
  else if (a === "close") closeSheet();
  else if (a === "gotit") { S.popups.shift(); save(); closeSheet(); render(); }
  else if (a === "came") { bk(v).status = "came"; save(); render(); toast("Marked as came. Feedback message will be due after the session"); }
  else if (a === "noshow") { bk(v).status = "noshow"; save(); render(); toast("Marked as no-show"); }
  else if (a === "cancel") { bk(v).status = "cancel"; save(); render(); toast("Booking cancelled"); }
  else if (a === "addb") openAdd();
  else if (a === "bday") { view.form.name = $("#bn").value; view.form.phone = $("#bp").value; view.form.off = Number(v); view.form.hour = null; renderAdd(); }
  else if (a === "bhour") { view.form.name = $("#bn").value; view.form.phone = $("#bp").value; view.form.hour = Number(v); renderAdd(); }
  else if (a === "saveb") {
   var n = $("#bn").value.trim(), ph = $("#bp").value.trim();
   if (n.length < 2) { toast("Type the patient name"); return; }
   if (view.form.hour == null) { toast("Pick a time"); return; }
   var ex = S.patients.filter(function (x) { return x.name.toLowerCase() === n.toLowerCase(); })[0];
   makeBooking(n, ph || (ex ? ex.phone : ""), view.form.off, view.form.hour, "desk");
   closeSheet(); render();
  }
  else if (a === "sendq") { var pq = v.split(":"); openSend(pq[0], pq[1]); }
  else if (a === "marksent") {
   var pm = v.split(":"), b = bk(pm[0]), k = pm[1]; b.sent[k] = 1;
   if (b.via === "chat") {
    S.chat.push({ from: "bot", text: msg(k, b), chips: k === "f" ? [1, 2, 3, 4, 5].map(function (n) { return { l: "★".repeat(n), v: "star:" + n + ":" + b.id }; }) : null });
   }
   save(); closeSheet(); render(); toast(KIND[k] + " marked as sent");
  }
  else if (a === "chip") {
   if (v.indexOf("say:") === 0) { var w = { knee: "Hi, my knee hurts. Can I get an appointment?", fee: "Hello, what is the session fee?", time: "What are your timings?" }[v.slice(4)]; me(w); botReply(w); save(); render(); }
   else { onChip(v); render(); }
  }
  else if (a === "chatreset") { S.chat = []; S.flow = null; save(); render(); }
  else if (a === "clockopen") openClock();
  else if (a === "adv") { S.shift += Number(v); save(); openClock(); render(); }
  else if (a === "nextmsg") { var nd = nextDue(); if (!nd) { toast("No more messages are scheduled"); return; } S.shift += Math.ceil((nd.due.getTime() - nowD().getTime()) / 60000); save(); closeSheet(); S.role = "recep"; S.rt = "msg"; render(); toast("Time is now " + fmtT(nowD())); }
  else if (a === "clkreset") { S.shift = 0; save(); closeSheet(); render(); }
  else if (a === "reset") { if (el.dataset.arm) { S = seed(); save(); view.pid = null; closeSheet(); render(); toast("Sample data restored"); } else { el.dataset.arm = "1"; el.textContent = "Tap again to reset"; setTimeout(function () { el.dataset.arm = ""; el.textContent = "Reset sample data"; }, 3000); } }
 });
 document.addEventListener("submit", function (ev) {
  var f = ev.target; if (!f.dataset || f.dataset.act !== "send") return;
  ev.preventDefault(); var i = $("#ci"), t = i.value.trim(); if (!t) return;
  me(t); botReply(t); save(); render();
  var n = $("#ci"); if (n) n.focus();
 });
 document.addEventListener("input", function (ev) { var el = ev.target; if (el.dataset && el.dataset.live === "q") { view.q = el.value; render(); } });
 document.addEventListener("keydown", function (ev) {
  if (ev.key === "Escape" && !$("#sheet").hidden) closeSheet();
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.dataset && ev.target.dataset.act === "open" && ev.target.getAttribute("role") === "button") { ev.preventDefault(); ev.target.click(); }
 });
 $("#clock").addEventListener("click", openClock);

 S = load();
 render();
 window.PDDEBUG = { S: function () { return S; }, queue: queue, dueNow: dueNow, stats: stats };
})();
