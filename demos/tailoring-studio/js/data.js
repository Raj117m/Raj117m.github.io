/* Tailoring Studio demo data. Everything here is FAKE. Names, phones and prices are invented. */
(function () {
  var TS = (window.TS = window.TS || {});
  TS.PREFIX = 'tailorstudio-';
  TS.DATA_VERSION = 3;

  /* Stages are numbered 1..11. Only the names are editable (Settings). */
  TS.FLOW = {
    1: { next: 2 }, 2: { next: 3 }, 3: { next: 4 }, 4: { next: 5 }, 5: { next: 6 }, 6: { next: 7 },
    7: { next: 8 }, 8: { next: 10, alt: [9] }, 9: { next: 8, alt: [5] }, 10: { next: 11 }, 11: { next: null }
  };
  TS.TAILOR_STAGES = [4, 5, 6];
  TS.JUMP_REASONS = ['Customer asked', 'Fixed a mistake', 'Rework needed', 'Step skipped', 'Rush order', 'Other'];

  TS.GARMENTS = {
    'Two-piece suit': ['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Jacket length', 'Trouser length', 'Thigh'],
    'Blazer': ['Chest', 'Waist', 'Shoulder', 'Sleeve', 'Length'],
    'Bandhgala jacket': ['Chest', 'Waist', 'Shoulder', 'Sleeve', 'Length', 'Neck'],
    'Sherwani': ['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length', 'Neck'],
    'Shirt': ['Neck', 'Chest', 'Waist', 'Shoulder', 'Sleeve', 'Length'],
    'Trousers': ['Waist', 'Hip', 'Thigh', 'Inseam', 'Length', 'Bottom'],
    'Kurta set': ['Chest', 'Waist', 'Shoulder', 'Sleeve', 'Kurta length', 'Pant length'],
    'Waistcoat': ['Chest', 'Waist', 'Shoulder', 'Length']
  };

  TS.defaultConfig = function () {
    return {
      brand: 'Tailoring Studio',
      capacity: 10,
      lockMinutes: 5,
      studioPhone: '919999900000',
      stages: ['Sent for washing', 'Fabric at store', 'Cutting done', 'Cutting at workshop', 'Stitching', 'QC',
        'Ready at workshop', 'Ready at studio', 'Alterations', 'Delivered', 'Closed'],
      friendly: [
        'Your fabric is being washed',
        'Your fabric is with us at the studio',
        'Your fabric has been cut',
        'Your garment is at our workshop',
        'Stitching is under way',
        'We are checking every seam',
        'Finished and waiting at the workshop',
        'Ready to try at the studio',
        'Small adjustments in progress',
        'Handed over to you',
        'All done. Thank you'
      ]
    };
  };

  TS.defaultStaff = function () {
    return [
      { id: 'u1', name: 'Meera Shah', role: 'owner', pin: '1111' },
      { id: 'u2', name: 'Kabir Vora', role: 'manager', pin: '2222' },
      { id: 'u3', name: 'Hari Prajapati', role: 'tailor', pin: '3333' },
      { id: 'u4', name: 'Salim Qureshi', role: 'tailor', pin: '4444' }
    ];
  };

  var MEAS = {
    'Two-piece suit': [40, 34, 40, 18, 25, 30, 41, 24],
    'Blazer': [40, 34, 18, 25, 29],
    'Bandhgala jacket': [40, 35, 18, 25, 32, 16],
    'Sherwani': [42, 36, 42, 18, 26, 42, 16],
    'Shirt': [16, 40, 36, 18, 25, 29],
    'Trousers': [34, 40, 24, 32, 41, 17],
    'Kurta set': [40, 36, 18, 25, 38, 41],
    'Waistcoat': [40, 34, 18, 26]
  };
  function measFor(g, seed) {
    var f = TS.GARMENTS[g], base = MEAS[g], o = {};
    for (var i = 0; i < f.length; i++) o[f[i]] = String(base[i] + ((seed + i) % 3) - 1);
    return o;
  }

  /* [first, last, phone, garment, fabric, source, metres, price, advance, paid, stage, cut, dueDays, tailor, start, hoursAgo, flag] */
  var ROWS = [
    ['Aarav', 'Mehta', '90000 11201', 'Two-piece suit', 'Pure wool, charcoal', 'store', 3.4, 48500, 20000, 0, 1, false, 12, null, 1, 5],
    ['Zoya', 'Khan', '90000 11202', 'Blazer', 'Linen, white', 'store', 2.2, 22000, 10000, 0, 2, false, -2, null, 2, 30],
    ['Rohan', 'Desai', '90000 11203', 'Bandhgala jacket', 'Velvet, black', 'store', 2.6, 36500, 15000, 0, 2, false, 3, null, 1, 52],
    ['Ishita', 'Patel', '90000 11204', 'Kurta set', 'Cotton-silk, ivory', 'own', 3.0, 9800, 4000, 0, 2, false, 6, null, 2, 22],
    ['Vikram', 'Joshi', '90000 11205', 'Shirt', 'Poplin, white', 'store', 2.5, 7200, 3000, 0, 2, false, -1, null, 2, 76],
    ['Naina', 'Shah', '90000 11206', 'Two-piece suit', 'Wool-mohair, black', 'store', 3.4, 62000, 30000, 0, 2, false, 9, null, 1, 44],
    ['Kabir', 'Malhotra', '90000 11207', 'Sherwani', 'Brocade, black', 'store', 4.2, 68000, 35000, 0, 2, false, 15, null, 2, 18],
    ['Tanvi', 'Parekh', '90000 11208', 'Trousers', 'Gabardine, grey', 'store', 1.6, 6400, 2000, 0, 2, false, 4, null, 2, 8],
    ['Dev', 'Trivedi', '90000 11209', 'Waistcoat', 'Tweed, grey', 'own', 1.2, 8800, 4000, 0, 2, false, 11, null, 2, 100],
    ['Anaya', 'Bhatt', '90000 11210', 'Blazer', 'Crepe, black', 'store', 2.2, 24500, 10000, 0, 2, false, 7, null, 1, 27],
    ['Samir', 'Vyas', '90000 11211', 'Shirt', 'Linen, white', 'store', 2.5, 8200, 3000, 0, 2, false, -3, null, 2, 120],
    ['Riya', 'Solanki', '90000 11212', 'Kurta set', 'Cotton, white', 'own', 3.0, 7600, 3000, 0, 2, false, 5, null, 2, 3],
    ['Karan', 'Thakkar', '90000 11213', 'Two-piece suit', 'Pure wool, black', 'store', 3.4, 54000, 25000, 0, 2, false, 18, null, 2, 14],
    ['Mira', 'Dave', '90000 11214', 'Blazer', 'Wool, charcoal', 'store', 2.2, 26500, 12000, 0, 3, true, 6, null, 1, 10],
    ['Yash', 'Pandya', '90000 11215', 'Bandhgala jacket', 'Silk-wool, black', 'store', 2.6, 41000, 20000, 0, 4, true, 8, 'u3', 1, 20],
    ['Sana', 'Sheikh', '90000 11216', 'Trousers', 'Wool, grey', 'store', 1.6, 7800, 3500, 0, 4, true, 2, 'u4', 2, 34],
    ['Neel', 'Kothari', '90000 11217', 'Shirt', 'Cotton, white', 'own', 2.5, 5400, 2000, 0, 5, true, -1, 'u3', 2, 50],
    ['Pooja', 'Rawal', '90000 11218', 'Kurta set', 'Linen, black', 'store', 3.0, 11800, 5000, 0, 5, true, 4, 'u4', 1, 16, 'undo'],
    ['Arjun', 'Nair', '90000 11219', 'Two-piece suit', 'Wool, black', 'store', 3.4, 58500, 25000, 0, 6, true, 3, 'u3', 1, 26, 'jump'],
    ['Hetal', 'Gandhi', '90000 11220', 'Sherwani', 'Jacquard, ivory', 'store', 4.2, 64000, 30000, 0, 7, true, 5, 'u4', 1, 9],
    ['Om', 'Chauhan', '90000 11221', 'Waistcoat', 'Velvet, black', 'store', 1.2, 12500, 6000, 0, 8, true, 1, 'u3', 2, 6],
    ['Farah', 'Ansari', '90000 11222', 'Blazer', 'Linen, white', 'store', 2.2, 19800, 8000, 0, 9, true, 0, 'u4', 1, 22],
    ['Jay', 'Modi', '90000 11223', 'Two-piece suit', 'Wool, charcoal', 'store', 3.4, 51000, 20000, 0, 10, true, -4, 'u3', 1, 40],
    ['Kiran', 'Rao', '90000 11224', 'Bandhgala jacket', 'Cotton-silk, white', 'store', 2.6, 29800, 15000, 14800, 10, true, -6, 'u4', 1, 70, 'alt'],
    ['Leela', 'Menon', '90000 11225', 'Kurta set', 'Cotton, white', 'own', 3.0, 8600, 4000, 4600, 11, true, -12, 'u3', 2, 200]
  ];

  function path(start, stage, alt) {
    var p = [], s = start, top = Math.min(stage, 8);
    for (; s <= top; s++) p.push(s);
    if (stage === 9) p.push(9);
    if (stage >= 10) { if (alt) { p.push(9); p.push(8); } p.push(10); }
    if (stage === 11) p.push(11);
    return p;
  }

  TS.seedOrders = function (nowMs) {
    var H = 3600e3, D = 24 * H, out = [];
    var year = new Date(nowMs).getFullYear();
    ROWS.forEach(function (r, i) {
      var stage = r[10], p = path(r[14], stage, r[16] === 'alt'), ago = r[15], step = 26 * H;
      var hist = [], n = p.length;
      for (var k = 0; k < n; k++) {
        var at = nowMs - ago * H - (n - 1 - k) * step;
        var to = p[k], from = k ? p[k - 1] : null;
        var by = k === 0 ? 'u2' : (to >= 4 && to <= 6 && r[13] ? r[13] : (k % 2 ? 'u2' : 'u1'));
        hist.push({ id: 'h' + i + '-' + k, at: new Date(at).toISOString(), by: by, from: from, to: to,
          kind: k === 0 ? 'created' : 'move', note: '', prevCut: to <= 2 ? false : true });
      }
      if (r[16] === 'jump') {
        /* Arjun: stitched fast, QC jumped to by the manager */
        hist = hist.filter(function (h) { return h.to <= 4; });
        var last = hist[hist.length - 1];
        hist.push({ id: 'h' + i + '-j', at: new Date(nowMs - ago * H).toISOString(), by: 'u2', from: last.to, to: 6,
          kind: 'jump', note: 'Rush order: skipped to QC, stitching was done in the other workshop', prevCut: true });
      }
      if (r[16] === 'undo') {
        var l5 = hist[hist.length - 1];
        var wrong = { id: 'h' + i + '-w', at: new Date(nowMs - (ago + 3) * H).toISOString(), by: r[13], from: l5.to, to: 6,
          kind: 'move', note: '', prevCut: true, undone: true };
        var back = { id: 'h' + i + '-u', at: new Date(nowMs - (ago + 2) * H).toISOString(), by: r[13], from: 6, to: 5,
          kind: 'undo', note: '', ref: wrong.id };
        hist.push(wrong, back);
      }
      var due = new Date(nowMs + r[12] * D);
      due.setHours(0, 0, 0, 0);
      out.push({
        id: 'o' + (i + 1), code: 'TS-' + (1001 + i),
        customer: { name: r[0] + ' ' + r[1], phone: '+91 ' + r[2] },
        garment: r[3], fabric: { name: r[4], source: r[5], metres: r[6] },
        measurements: measFor(r[3], i),
        price: r[7], advance: r[8], paid: r[9],
        tailorId: r[13], due: due.toISOString().slice(0, 10),
        stage: stage, cut: stage >= 3, history: hist,
        notes: i === 2 ? [{ at: new Date(nowMs - 20 * H).toISOString(), by: 'u2', text: 'Customer wants a Mandarin collar, no buttons showing.' }] :
          i === 18 ? [{ at: new Date(nowMs - 30 * H).toISOString(), by: 'u3', text: 'Left shoulder pad needs a small trim. Checked with Kabir.' }] : [],
        created: hist[0].at, year: year
      });
    });
    return out;
  };
})();
