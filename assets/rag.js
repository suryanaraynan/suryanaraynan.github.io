/* A small retrieval demo for the RAG project page. Real keyword ranking (BM25) over ten made-up comments.
   There is no language model here: it retrieves, quotes and refuses when the evidence is thin. Nothing is sent anywhere. */
(function () {
  'use strict';
  var box = document.querySelector('[data-rag]'); if (!box) return;
  var DOCS = ['My workload doubled when two people left and nobody was replaced.', 'There is no break between meetings, so the real work happens in the evening.', "The restructure was announced by email, and we still don't know whose jobs are safe.", 'My manager checks in every week and it makes a real difference.', 'Change after change, and nobody explains why any of it is needed.', 'I would like more say in how I plan my own day.', 'Flexible hours have helped me balance work and caring without falling behind.', 'The new system is slow, and we had one hour of training on it.', 'Our team looks out for each other, and that is why I stay.', 'I worry that my skills will be out of date in two years.'];
  var ASK = ['Why are people working late?', 'What worries staff about change?', 'What is helping people stay?', 'Which person wrote about caring?', 'What is the capital of France?'];
  var STOP = ' a an the is are was were be been and or of to in on at it its this that for from with by as i my we our you your they their do does did what why how who which when where about so any have has had me us not no if than then there will would can could people staff person someone '.split(' ');
  var SAME = { late: 'evening workload meetings', hours: 'evening', overtime: 'evening workload', busy: 'workload meetings', stress: 'workload worry', stressed: 'workload worry', pressure: 'workload meetings', tired: 'workload evening', worries: 'worry safe skills', worried: 'worry safe skills', concerns: 'worry safe skills', concerned: 'worry safe', afraid: 'worry safe', change: 'restructure explains new', changes: 'change restructure explains', restructure: 'change jobs', jobs: 'safe restructure', job: 'jobs safe', security: 'safe jobs', leaving: 'left stay', leave: 'left stay', helping: 'helped difference stay', help: 'helped difference', helps: 'helped difference', good: 'helped difference stay', well: 'helped difference stay', positive: 'helped difference stay', support: 'manager checks team helped', supported: 'manager checks team helped', managers: 'manager', control: 'say plan', autonomy: 'say plan', training: 'skills system', learning: 'training skills', technology: 'system', it: 'system', software: 'system', communication: 'explains email announced', flexible: 'hours balance', balance: 'flexible caring evening', future: 'skills safe', teams: 'team', colleagues: 'team' };
  var stem = function (w) { return w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w; };
  var words = function (t) { return (t.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g) || []); };
  var keep = function (w) { return STOP.indexOf(w) < 0; };
  var D = DOCS.map(function (t) { return words(t).filter(keep).map(stem); }), avg = D.reduce(function (a, d) { return a + d.length; }, 0) / D.length, df = {};
  D.forEach(function (d) { d.filter(function (w, i) { return d.indexOf(w) === i; }).forEach(function (w) { df[w] = (df[w] || 0) + 1; }); });

  function rank(q) {
    var raw = words(q), terms = {}; raw.filter(keep).forEach(function (w) { terms[stem(w)] = 1; });
    raw.forEach(function (w) { if (SAME[w]) SAME[w].split(' ').forEach(function (s) { s = stem(s); terms[s] = Math.max(terms[s] || 0, 0.75); }); });
    return D.map(function (d, i) { var s = 0; Object.keys(terms).forEach(function (w) { var f = d.filter(function (v) { return v === w; }).length; if (f) s += terms[w] * Math.log(1 + (D.length - df[w] + 0.5) / (df[w] + 0.5)) * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * d.length / avg)); }); return { i: i, s: s }; }).sort(function (a, b) { return b.s - a.s; });
  }

  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var form = el('form', 'rag-ask'), lab = el('label', null, 'Ask the comments a question'), inp = el('input'), btn = el('button', 'rag-go', 'Ask'), chips = el('div', 'rag-chips');
  inp.type = 'text'; inp.id = 'rag-q'; inp.maxLength = 120; inp.autocomplete = 'off'; lab.htmlFor = 'rag-q'; btn.type = 'submit'; var line = el('div', 'rag-line'); line.appendChild(inp); line.appendChild(btn); form.appendChild(lab); form.appendChild(line); form.appendChild(chips);
  ASK.forEach(function (q) { var b = el('button', null, q); b.type = 'button'; b.addEventListener('click', function () { inp.value = q; run(); }); chips.appendChild(b); });
  var cols = el('div', 'rag-cols'), left = el('div', 'rag-left'), out = el('div', 'rag-out'), right = el('ol', 'rag-docs'), kwrap = el('div', 'rag-k'), kl = el('label'), k = el('input'); out.setAttribute('aria-live', 'polite');
  k.type = 'range'; k.min = 1; k.max = 5; k.value = 3; k.id = 'rag-k'; kl.htmlFor = 'rag-k'; kwrap.appendChild(kl); kwrap.appendChild(k); k.addEventListener('input', run); left.appendChild(out); left.appendChild(kwrap);
  var items = DOCS.map(function (t, i) { var li = el('li'), n = el('b', null, String(i + 1)), p = el('span', null, t), bar = el('i'); li.appendChild(n); li.appendChild(p); li.appendChild(bar); li.addEventListener('pointerenter', function () { hot(i); }); li.addEventListener('pointerleave', function () { hot(-1); }); right.appendChild(li); return { li: li, bar: bar }; });
  cols.appendChild(left); cols.appendChild(right); var cap = box.querySelector('figcaption'); box.insertBefore(form, cap); box.insertBefore(cols, cap);
  function hot(i) { items.forEach(function (o, j) { o.li.classList.toggle('hot', j === i); }); [].forEach.call(out.querySelectorAll('[data-i]'), function (q) { q.classList.toggle('hot', +q.getAttribute('data-i') === i); }); }

  function run() {
    var q = inp.value.trim(), n = +k.value; kl.textContent = 'Retrieve up to ' + n + (n === 1 ? ' comment' : ' comments'); if (!q) return;
    var r = rank(q), max = r[0].s, who = /\b(who|whose|whom|name|names|identify)\b|\b(which|what) (person|employee|colleague|staff member)\b/i.test(q) && !/whose jobs/i.test(q), ok = max > 1.1 && !who, top = ok ? r.filter(function (d) { return d.s > max * 0.3; }).slice(0, n) : [];
    out.textContent = ''; var tag = el('p', 'rag-tag' + (ok ? '' : ' no'), ok ? 'Found in ' + top.length + (top.length === 1 ? ' comment' : ' comments') : who ? 'Refused: this could identify someone' : 'Not enough evidence');
    out.appendChild(tag);
    if (ok) { out.appendChild(el('p', 'rag-h', 'What the comments say')); var ul = el('ul'); top.forEach(function (d) { var li = el('li', null, DOCS[d.i] + ' '); li.setAttribute('data-i', d.i); li.appendChild(el('sup', null, '[' + (d.i + 1) + ']')); li.addEventListener('pointerenter', function () { hot(d.i); }); li.addEventListener('pointerleave', function () { hot(-1); }); ul.appendChild(li); }); out.appendChild(ul); }
    else out.appendChild(el('p', 'rag-h', who ? 'Comments are anonymous, so this demo will not say who wrote one.' : 'Nothing in the comments answers that, so this demo will not guess.'));
    items.forEach(function (o, i) { var d = r.filter(function (v) { return v.i === i; })[0], on = top.indexOf(d) >= 0; o.li.classList.toggle('on', on); o.bar.style.transform = 'scaleX(' + (max > 0 && !who ? Math.min(1, d.s / Math.max(max, 1.1)).toFixed(3) : 0) + ')'; });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); run(); }); inp.value = ASK[0]; run();
})();
