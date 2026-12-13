/* Made-up data only. No diagnoses, photos, ID numbers, phone numbers or clinical labels.
   storageAdapter is the one place to swap for a real backend. Money is integer paise. */
(function () {
  'use strict';
  var PREFIX = 'demo_v1_ledger_';
  var TEACHERS = [
    { id: 't1', name: 'Meera Nair' }, { id: 't2', name: 'Sanjay Kulkarni' },
    { id: 't3', name: 'Farida Sheikh' }, { id: 't4', name: 'Harpreet Gill' }
  ];
  var NAMES = [
    ['Aarav Sharma', 'Neha Sharma'], ['Diya Patel', 'Kiran Patel'], ['Kabir Khan', 'Sana Khan'], ['Ananya Iyer', 'Ramesh Iyer'],
    ['Vihaan Reddy', 'Lata Reddy'], ['Ishita Banerjee', 'Mitali Banerjee'], ['Arjun Singh', 'Manpreet Singh'], ['Saanvi Joshi', 'Deepak Joshi'],
    ['Reyansh Das', 'Ruma Das'], ['Myra Fernandes', 'Joel Fernandes'], ['Advik Menon', 'Asha Menon'], ['Zoya Ansari', 'Imran Ansari'],
    ['Atharv Patil', 'Sunita Patil'], ['Kiara Kapoor', 'Rohit Kapoor'], ['Ayaan Mirza', 'Nazia Mirza'], ['Navya Rao', 'Suresh Rao'],
    ['Chandrashekharan Venkataraghavan Subramanian', 'Lakshmi Venkataraghavan Subramanian'],
    ['Rudra Chauhan', 'Pooja Chauhan'], ['Tara Bose', 'Anirban Bose'], ['Gurleen Kaur', 'Amarjit Kaur']
  ];
  var POINTS = [
    'Greets the teacher', 'Says or signs "help"', 'Asks for water or a break', 'Waits for their turn',
    'Joins a group activity', 'Shares a toy or material', 'Washes hands', 'Eats snack on their own',
    'Packs own bag', 'Buttons or zips clothing', 'Holds a crayon and colours', 'Catches or rolls a ball',
    'Follows a two-step instruction', 'Matches colours and shapes', 'Recognises own name', 'Counts up to five objects'
  ];

  function seed() {
    var n = 7;
    function r() { n = (n * 16807) % 2147483647; return n / 2147483647; }
    var now = new Date();
    function daysAgo(d) { var x = new Date(now); x.setDate(x.getDate() - d); return x.toISOString(); }
    var students = NAMES.map(function (pair, i) {
      var start = Math.floor(r() * POINTS.length), share = 0.2 + r() * 0.65;
      var checklist = [];
      for (var k = 0; k < 8; k++) {
        var done = r() < share;
        checklist.push({ id: 'p' + k, text: POINTS[(start + k * 3) % POINTS.length], done_at: done ? daysAgo(1 + Math.floor(r() * 25)) : null });
      }
      var paid = [2, 5, 6, 9, 13, 16, 18].indexOf(i) === -1;
      return {
        id: 's' + (i + 1), name: pair[0], parent: pair[1], teacher_id: TEACHERS[i % 4].id,
        fee_paise: (3500 + 500 * Math.floor(r() * 6)) * 100,
        paid_at: paid ? daysAgo(1 + Math.floor(r() * 9)) : null,
        contacted_at: !paid && [5, 13, 18].indexOf(i) !== -1 ? daysAgo(2) : null,
        checklist: checklist
      };
    });
    return { month: now.getFullYear() + '-' + (now.getMonth() + 1), students: students };
  }

  var memory = null;
  function read() {
    if (memory) return memory;
    try { memory = JSON.parse(localStorage.getItem(PREFIX + 'data')); } catch (e) { memory = null; }
    if (!memory || !memory.students) { memory = seed(); write(); }
    return memory;
  }
  function write() {
    try { localStorage.setItem(PREFIX + 'data', JSON.stringify(memory)); } catch (e) { /* private mode: keep in memory */ }
  }

  window.storageAdapter = {
    teachers: function () { return TEACHERS; },
    students: function () { return read().students; },
    get: function (id) { return read().students.filter(function (s) { return s.id === id; })[0]; },
    save: write,
    reset: function () { memory = seed(); write(); }
  };
})();
