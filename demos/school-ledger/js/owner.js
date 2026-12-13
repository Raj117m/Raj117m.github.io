(function () {
  'use strict';
  var SL = window.SL, db = SL.db, t = SL.t, esc = SL.esc, money = SL.money;

  function overdue(f) {
    var due = new Date(+f.month.slice(0, 4), +f.month.slice(5) - 1, 10, 23, 59);
    return f.status !== 'paid' && Date.now() > due.getTime();
  }
  function reminderText(student, fee) {
    return t('fee.reminder', {
      guardian: student.guardian_name, child: student.display_name, school: t('app.school'),
      amount: money(fee.due_paise - fee.paid_paise), month: SL.month(fee.month)
    });
  }
  function chip(status) {
    return '<span class="chip st-' + status + '">' + (status === 'paid' ? SL.icon('check') : '') + t('status.' + status) + '</span>';
  }
  function statusChips(f, late) {
    if (!late) return chip(f.status);
    return chip('overdue') + (f.status === 'partial' ? ' ' + chip('partial') : '');
  }
  function monthSelect(months, current) {
    return '<label class="monthpick"><span>' + t('fee.month') + '</span><select id="month">' +
      months.slice().reverse().map(function (m) {
        return '<option value="' + m + '"' + (m === current ? ' selected' : '') + '>' + SL.month(m) + '</option>';
      }).join('') + '</select></label>';
  }
  function pickMonth(rows) {
    var months = Array.from(new Set(rows.map(function (r) { return r.month; }))).sort();
    var saved = SL.prefs().month;
    return { months: months, month: months.indexOf(saved) > -1 ? saved : months[months.length - 1] || '' };
  }
  function figure(label, value, cls) {
    return '<div class="figure ' + (cls || '') + '"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  }
  function head(title, months, month) {
    return '<div class="head"><h1>' + title + '</h1>' + (month ? monthSelect(months, month) : '') + '</div>';
  }
  function onMonth(el) {
    var select = el.querySelector('#month');
    if (select) select.addEventListener('change', function () {
      SL.prefs({ month: select.value });
      SL.render().then(function () { SL.focus('#month'); });
    });
  }

  function fees(el) {
    return Promise.all([db.list('students'), db.list('fee_invoices')]).then(function (res) {
      var students = res[0], invoices = res[1], pm = pickMonth(invoices), month = pm.month;
      var byId = {};
      students.forEach(function (s) { byId[s.id] = s; });
      var rows = invoices.filter(function (f) { return f.month === month && byId[f.student_id]; });
      var due = SL.sum(rows, 'due_paise'), paid = SL.sum(rows, 'paid_paise');
      var lateCount = rows.filter(overdue).length;
      var filter = SL.prefs().filter || 'all';
      var order = { pending: 0, partial: 1, paid: 2 };
      rows.sort(function (a, b) {
        return order[a.status] - order[b.status] || byId[a.student_id].display_name.localeCompare(byId[b.student_id].display_name);
      });
      var count = function (k) {
        return k === 'all' ? rows.length : k === 'overdue' ? lateCount : rows.filter(function (f) { return f.status === k; }).length;
      };

      if (!month) {
        el.innerHTML = '<div class="page wide">' + head(t('fee.title'), [], '') + '<p class="empty card">' + t('fee.noData') + '</p></div>';
        return;
      }

      var body = rows.map(function (f) {
        var s = byId[f.student_id], late = overdue(f), open = f.status !== 'paid';
        return '<tr data-id="' + f.id + '" data-status="' + f.status + '" data-late="' + late + '" data-find="' + esc((s.display_name + ' ' + s.guardian_name).toLowerCase()) + '">' +
          '<th scope="row" class="name">' + esc(s.display_name) + '<small>' + esc(s.guardian_name) + '</small>' + (s.consent_status === 'pending' ? '<small>' + t('fee.consent') + '</small>' : '') + '</th>' +
          '<td class="num" data-label="' + t('fee.due') + '">' + money(f.due_paise) + '</td>' +
          '<td class="num" data-label="' + t('fee.paid') + '">' + money(f.paid_paise) + '</td>' +
          '<td data-label="' + t('fee.status') + '"><span>' + statusChips(f, late) + '</span></td>' +
          '<td data-label="' + t('fee.receipt') + '">' + (f.receipt_no ? '<span><span class="nowrap">' + esc(f.receipt_no) + '</span> <small>' + t('mode.' + f.payment_mode) + '</small></span>' : '<small>-</small>') + '</td>' +
          '<td class="actions">' + (open ?
            '<button type="button" class="bx bx-next small" data-record="' + f.id + '"><span>' + t('fee.record') + '</span></button>' +
            '<a class="bx bx-fill small" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(reminderText(s, f)) + '">' + SL.icon('chat') + '<span>' + t('fee.remind') + '</span></a>' : '') + '</td></tr>';
      }).join('');

      var year = pm.months.map(function (m) {
        var mr = invoices.filter(function (f) { return f.month === m && byId[f.student_id]; });
        var d = SL.sum(mr, 'due_paise'), p = SL.sum(mr, 'paid_paise');
        var pct = d ? Math.round(p / d * 100) : 0;
        return '<li><button type="button" data-month="' + m + '"' + (m === month ? ' aria-current="true"' : '') + '>' +
          '<span class="ym">' + SL.month(m, true) + '</span><span class="track" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' +
          '<span class="yv">' + t('fee.yearOf', { paid: money(p), due: money(d) }) + '</span></button></li>';
      }).reverse().join('');

      var sample = rows.find(function (f) { return f.status !== 'paid'; });

      el.innerHTML = '<div class="page wide">' + head(t('fee.title'), pm.months, month) +
        '<dl class="figures card">' + figure(t('fee.expected'), money(due)) + figure(t('fee.collected'), money(paid)) +
        figure(t('fee.outstanding'), money(due - paid)) + figure(t('fee.overdueCount'), lateCount, lateCount ? 'late' : '') + '</dl>' +
        '<div class="ledger"><section class="card tablecard">' +
        '<div class="filters"><div class="chips" role="group" aria-label="' + t('fee.status') + '">' +
        ['all', 'pending', 'partial', 'paid', 'overdue'].map(function (k) {
          return '<button type="button" class="fchip" data-filter="' + k + '" aria-pressed="' + (filter === k) + '">' +
            t(k === 'all' ? 'fee.all' : 'status.' + k) + ' <b>' + count(k) + '</b></button>';
        }).join('') + '</div>' +
        '<input type="search" id="find" placeholder="' + t('fee.search') + '" aria-label="' + t('fee.search') + '"></div>' +
        '<table class="fees"><thead><tr>' + ['student', 'due', 'paid', 'status', 'receipt', 'actions'].map(function (h) {
          return '<th scope="col"' + (h === 'due' || h === 'paid' ? ' class="num"' : '') + '>' + t('fee.' + h) + '</th>';
        }).join('') + '</tr></thead><tbody>' + body + '</tbody></table>' +
        '<p class="empty" id="none" hidden>' + t('fee.none') + '</p>' +
        '<p class="hint">' + t('fee.due10') + '</p></section>' +
        '<aside><section class="card"><h2>' + t('fee.year') + '</h2><ul class="year">' + year + '</ul></section>' +
        (sample ? '<section class="card"><h2>' + t('fee.remindSample') + '</h2><p class="quote">' + esc(reminderText(byId[sample.student_id], sample)) + '</p><p class="hint">' + t('fee.remindNote') + '</p></section>' : '') +
        '</aside></div></div>';

      var apply = function () {
        var f = SL.prefs().filter || 'all', q = el.querySelector('#find').value.trim().toLowerCase(), shown = 0;
        var editorRow = el.querySelector('tr.editor');
        if (editorRow) editorRow.remove();
        el.querySelectorAll('table.fees tbody tr').forEach(function (tr) {
          var ok = (f === 'all' || (f === 'overdue' ? tr.dataset.late === 'true' : tr.dataset.status === f)) && (!q || tr.dataset.find.indexOf(q) > -1);
          tr.hidden = !ok;
          if (ok) shown++;
        });
        el.querySelector('#none').hidden = shown > 0;
      };
      apply();
      el.querySelector('#find').addEventListener('input', apply);
      onMonth(el);
      el.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.filter) {
          SL.prefs({ filter: b.dataset.filter });
          el.querySelectorAll('[data-filter]').forEach(function (c) { c.setAttribute('aria-pressed', c === b); });
          apply();
        } else if (b.dataset.month) {
          SL.prefs({ month: b.dataset.month });
          SL.render().then(function () { SL.focus('[data-month="' + b.dataset.month + '"]'); });
        } else if (b.dataset.record) {
          var row = b.closest('tr'), old = el.querySelector('tr.editor');
          var same = old && old.previousElementSibling === row;
          if (old) old.remove();
          if (same) return;
          editor(row, rows.find(function (f) { return f.id === b.dataset.record; }));
        }
      });
    });
  }

  function editor(row, fee) {
    var balance = fee.due_paise - fee.paid_paise;
    var tr = document.createElement('tr');
    tr.className = 'editor';
    tr.innerHTML = '<td colspan="6"><form novalidate>' +
      '<label>' + t('fee.amount') + '<input name="amount" type="number" inputmode="decimal" min="1" step="0.01" value="' + (balance / 100) + '"></label>' +
      '<label>' + t('fee.mode') + '<select name="mode">' + ['UPI', 'Cash', 'Bank'].map(function (m) { return '<option value="' + m + '">' + t('mode.' + m) + '</option>'; }).join('') + '</select></label>' +
      '<button class="bx bx-next" type="submit"><span>' + t('act.save') + '</span></button>' +
      '<button class="bx bx-back" type="button" data-close><span>' + t('act.cancel') + '</span></button>' +
      '<p class="err" role="alert"></p></form></td>';
    row.after(tr);
    var form = tr.querySelector('form');
    form.amount.focus();
    form.amount.select();
    tr.querySelector('[data-close]').addEventListener('click', function () { tr.remove(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var paise = Math.round(Number(form.amount.value) * 100);
      if (!(paise > 0) || paise > balance) {
        tr.querySelector('.err').textContent = t('fee.amountError', { max: money(balance) });
        form.amount.setAttribute('aria-invalid', 'true');
        return;
      }
      var paid = fee.paid_paise + paise;
      db.upsert('fee_invoices', {
        id: fee.id, paid_paise: paid, status: paid >= fee.due_paise ? 'paid' : 'partial', payment_mode: form.mode.value,
        receipt_no: fee.receipt_no || 'SL-' + fee.month.slice(2).replace('-', '') + '-' + String(Date.now()).slice(-6),
        paid_on: new Date().toISOString()
      }).then(SL.render).then(function () { SL.toast(); });
    });
  }

  function pay(el) {
    return Promise.all([db.list('teachers'), db.list('teacher_payouts')]).then(function (res) {
      var teachers = res[0], payouts = res[1], pm = pickMonth(payouts), month = pm.month;
      var rows = payouts.filter(function (p) { return p.month === month; });
      var due = SL.sum(rows, 'due_paise'), paid = SL.sum(rows, 'paid_paise');
      var body = rows.map(function (p) {
        var who = teachers.find(function (x) { return x.id === p.teacher_id; });
        if (!who) return '';
        var session = who.pay_model === 'per_session';
        var sessions = !session ? '<small>-</small>' : p.status === 'paid' ? p.sessions_count :
          '<input class="sessions" type="number" inputmode="numeric" min="0" max="200" value="' + p.sessions_count + '" data-payout="' + p.id + '" data-rate="' + who.rate_paise + '" aria-label="' + esc(t('pay.sessionsFor', { name: who.display_name })) + '">';
        return '<tr><th scope="row" class="name">' + esc(who.display_name) + '</th>' +
          '<td data-label="' + t('pay.model') + '">' + t(session ? 'pay.session' : 'pay.fixed') + '</td>' +
          '<td class="num" data-label="' + t('pay.rate') + '">' + money(who.rate_paise) + '</td>' +
          '<td class="num" data-label="' + t('pay.sessions') + '">' + sessions + '</td>' +
          '<td class="num" data-label="' + t('pay.due') + '">' + money(p.due_paise) + '</td>' +
          '<td data-label="' + t('pay.status') + '">' + chip(p.status) + '</td>' +
          '<td class="actions">' + (p.status === 'paid' ? '' : '<button type="button" class="bx bx-next small" data-pay="' + p.id + '" aria-label="' + esc(t('pay.mark') + ': ' + who.display_name) + '"><span>' + t('pay.mark') + '</span></button>') + '</td></tr>';
      }).join('');

      var th = function (name, num) { return '<th scope="col"' + (num ? ' class="num"' : '') + '>' + t(name) + '</th>'; };
      el.innerHTML = '<div class="page wide">' + head(t('pay.title'), pm.months, month) +
        (!rows.length ? '<p class="empty card">' + t('pay.none') + '</p>' :
          '<dl class="figures card">' + figure(t('pay.total'), money(due)) + figure(t('pay.paid'), money(paid)) + figure(t('pay.left'), money(due - paid)) + '</dl>' +
          '<section class="card tablecard"><table class="payouts"><thead><tr>' + th('pay.teacher') + th('pay.model') + th('pay.rate', 1) + th('pay.sessions', 1) + th('pay.due', 1) + th('pay.status') + th('fee.actions') +
          '</tr></thead><tbody>' + body + '</tbody></table></section>') + '</div>';

      onMonth(el);
      el.addEventListener('change', function (e) {
        var input = e.target.closest('input.sessions');
        if (!input) return;
        var n = Math.min(200, Math.max(0, Math.round(Number(input.value) || 0)));
        db.upsert('teacher_payouts', { id: input.dataset.payout, sessions_count: n, due_paise: n * Number(input.dataset.rate) })
          .then(SL.render).then(function () { SL.toast(); });
      });
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-pay]');
        if (!b) return;
        /* read the row again: the session count may just have changed */
        db.get('teacher_payouts', b.dataset.pay).then(function (p) {
          return db.upsert('teacher_payouts', { id: p.id, paid_paise: p.due_paise, status: 'paid' });
        }).then(SL.render).then(function () { SL.toast(); });
      });
    });
  }

  SL.views.owner = function (el, sub) { return sub === 'pay' ? pay(el) : fees(el); };
})();
