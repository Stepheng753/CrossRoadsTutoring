/* Math Hero Training — 3-part math game (multiplication, fractions, limits).
   Vanilla JS, no build step. State is saved to localStorage. */
(function () {
  'use strict';

  var LIVES_MAX = 10;
  var ROUND = 20;
  var KEY = 'crt_math_hero_v1';

  /* ---------- answer parsing / checking ---------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }

  function parse(raw) {
    var s = String(raw == null ? '' : raw).toUpperCase().replace(/\s+/g, '').replace(/−/g, '-').replace(/∞/g, 'INF');
    if (s === 'DNE') return { t: 'dne' };
    if (s === 'INF' || s === '+INF') return { t: 'inf', s: 1 };
    if (s === '-INF') return { t: 'inf', s: -1 };
    var m = /^([+-]?\d+)(?:\/([+-]?\d+))?$/.exec(s);
    if (!m) return null;
    var n = parseInt(m[1], 10), d = m[2] === undefined ? 1 : parseInt(m[2], 10);
    if (d === 0) return null;
    if (d < 0) { n = -n; d = -d; }
    return { t: 'frac', n: n, d: d };
  }

  // returns {ok, hint}
  function check(input, answer) {
    var p = parse(input), a = parse(answer);
    if (!p) return { ok: false, hint: 'Use a number, a fraction like 3/4, INF, -INF or DNE.' };
    if (p.t !== a.t) return { ok: false };
    if (p.t === 'dne') return { ok: true };
    if (p.t === 'inf') return { ok: p.s === a.s };
    if (p.n * a.d !== a.n * p.d) return { ok: false };
    if (gcd(p.n, p.d) !== 1 && !(p.n === 0 && p.d === 1)) return { ok: false, hint: 'Right value, but reduce your fraction all the way!' };
    return { ok: true };
  }

  /* ---------- generators ---------- */
  function rnd(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function frac(n, d) { var g = gcd(n, d) || 1; if (d < 0) { n = -n; d = -d; } return { n: n / g, d: d / g }; }
  function F(n, d) { return '<span class="frac"><span>' + n + '</span><span>' + d + '</span></span>'; }
  function S(x) { return '<span class="rad">√<span class="rt">' + x + '</span></span>'; }
  function fmt(f) { return f.d === 1 ? String(f.n) : f.n + '/' + f.d; }

  function genMult() {
    var a = rnd(1, 12), b = rnd(1, 12);
    return { kind: 'mult', html: '<div class="big">' + a + ' × ' + b + ' = ?</div>',
      text: a + ' × ' + b, labels: ['Answer'], answers: [String(a * b)] };
  }

  function genFrac() {
    var ops = ['+', '−', '×', '÷'];
    for (var tries = 0; tries < 1000; tries++) {
      var d1 = rnd(1, 12), d2 = rnd(1, 12);
      var n1 = rnd(1, 2 * d1), n2 = rnd(1, 2 * d2), op = ops[rnd(0, 3)];
      var res;
      if (op === '+') res = frac(n1 * d2 + n2 * d1, d1 * d2);
      else if (op === '−') res = frac(n1 * d2 - n2 * d1, d1 * d2);
      else if (op === '×') res = frac(n1 * n2, d1 * d2);
      else res = frac(n1 * d2, d1 * n2);
      if (res.n === 0 || res.n / res.d < -3 || res.n / res.d > 3) continue;
      return { kind: 'frac',
        html: '<div class="big">' + F(n1, d1) + '<span class="op">' + op + '</span>' + F(n2, d2) + '<span class="op">=</span>?</div>',
        text: n1 + '/' + d1 + ' ' + op + ' ' + n2 + '/' + d2, labels: ['Answer'], answers: [fmt(res)] };
    }
    return genMult();
  }

  /* ---------- radicals: simplify sqrt(n), incl. negatives (i) ---------- */
  var SQFREE = [2, 3, 5, 6, 7, 10, 11];
  var MAX_RAD = 144;   // radicand never exceeds 12^2
  function fmtRad(a, im, b) { return (a > 1 || (b === 1 && !im) ? String(a) : '') + (im ? 'i' : '') + (b > 1 ? '\u221A' + b : ''); }
  function genRad() {
    var neg = Math.random() < 0.4, a, b;
    if (Math.random() < 0.2) { b = 1; a = neg ? rnd(1, 12) : rnd(2, 12); }   // perfect squares: 4, 5i, i ...
    else { b = SQFREE[rnd(0, SQFREE.length - 1)]; a = rnd(2, Math.floor(Math.sqrt(MAX_RAD / b))); }   // 2\u221A2, 3i\u221A5 ... (radicand <= 144)
    var n = a * a * b;
    return { kind: 'rad', html: '<div class="big">' + S((neg ? '\u2212' : '') + n) + '<span class="op">=</span>?</div>',
      text: '\u221A(' + (neg ? '-' : '') + n + ')', labels: ['Answer'], answers: [fmtRad(a, neg, b)] };
  }
  // accepts 2sqrt2, 2\u221A2, 2sqrt(2), 3i, i\u221A5, 2i\u221A5, 2\u221A5i ...
  function parseRad(raw) {
    var s = String(raw == null ? '' : raw).toLowerCase().replace(/[\s*()\u00B7]/g, '').replace(/\u221A/g, 'sqrt');
    var m = /^(\d+)?(i)?(?:sqrt(\d+))?(i)?$/.exec(s);
    if (!s || !m || (m[2] && m[4])) return null;
    return { a: m[1] ? parseInt(m[1], 10) : 1, im: !!(m[2] || m[4]), b: m[3] ? parseInt(m[3], 10) : 1 };
  }
  function checkRad(input, answer) {
    var p = parseRad(input), a = parseRad(answer);
    if (!p) return { ok: false, hint: 'Type like 2sqrt2, 3i or 2i\u221A5 (the \u221A and i buttons help).' };
    if (p.im !== a.im || p.a * p.a * p.b !== a.a * a.a * a.b) return { ok: false };
    if (p.a === a.a && p.b === a.b) return { ok: true };
    return { ok: false, hint: 'Right value, but simplify all the way!' };
  }

  var GEN = { mult: genMult, frac: genFrac, rad: genRad };
  function batch(gen, n) {   // n questions, no repeats
    var out = [];
    for (var i = 0; i < n; i++) {
      var it;
      for (var t = 0; t < 40; t++) { it = gen(); if (!out.some(function (x) { return x.text === it.text; })) break; }
      out.push(it);
    }
    return out;
  }

  /* ---------- limits bank (5 sets of 20, see limits.js) ---------- */
  var SETS = window.LIMIT_SETS;
  function limItem(set, i) {
    var q = SETS[set][i];
    return { kind: 'lim', id: i + 1, type: q.type, html: q.html, text: q.text, labels: q.labels, answers: q.answers };
  }

  /* ---------- state ---------- */
  var SECTIONS = { mult: 'Multiplication', frac: 'Fractions', rad: 'Radicals', lim: 'Limits' };
  var state;

  function pickSet(avoid) {
    var n; do { n = Math.floor(Math.random() * SETS.length); } while (SETS.length > 1 && n === avoid);
    return n;
  }
  function fresh(avoidSet) {
    var s = { name: '', elapsed: 0, lives: LIVES_MAX, over: false, lset: pickSet(avoidSet), streak: 0, best: 0, tab: 'mult',
      sec: { mult: { items: batch(genMult, ROUND), cur: 0, start: 0 }, frac: { items: batch(genFrac, ROUND), cur: 0, start: 0 }, rad: { items: batch(genRad, ROUND), cur: 0, start: 0 }, lim: { items: [], cur: 0, start: 0 } } };
    for (var i = 0; i < ROUND; i++) s.sec.lim.items.push(limItem(s.lset, i));
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var s = JSON.parse(raw); if (s && s.sec && s.sec.lim && s.sec.lim.items.length === ROUND) { if (!s.sec.rad) s.sec.rad = { items: batch(genRad, ROUND), cur: 0, start: 0 }; return s; } } } catch (e) { /* ignore */ }
    return fresh();
  }

  function points(it) { return it.done && !it.skipped && it.attempts && it.attempts.length ? 1 / it.attempts.length : 0; }
  function secScore(k) { return state.sec[k].items.reduce(function (a, it) { return a + points(it); }, 0); }
  function totalScore() { return secScore('mult') + secScore('frac') + secScore('rad') + secScore('lim'); }
  function fmtTime(s) { var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function stamp(ms, withDate) {
    var o = { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true, timeZoneName: 'short' };
    if (withDate) { o.year = 'numeric'; o.month = 'short'; o.day = 'numeric'; }
    return new Date(ms).toLocaleString('en-US', o);
  }
  function fmtDur(s) { var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60; return (h ? h + 'h ' : '') + m + 'm ' + r + 's'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- pixel art ---------- */
  function pixels(map, pal, px) {
    var rects = '';
    map.forEach(function (row, y) { for (var x = 0; x < row.length; x++) { var c = pal[row[x]]; if (c) rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"/>'; } });
    return '<svg class="px" viewBox="0 0 ' + map[0].length + ' ' + map.length + '" width="' + map[0].length * px + '" height="' + map.length * px + '" shape-rendering="crispEdges" aria-hidden="true">' + rects + '</svg>';
  }
  var HERO = ['...BBB...', '..BBBBB..', '..BKSKB..', '..SSSSS..', 'R.BBYBB.R', 'RBBBYBBBR', 'RRBBBBBRR', '.R.BBB.R.', '...B.B...', '...B.B...', '..KK.KK..'];
  var ENEMIES = [
    { name: 'ROBO-BOT', px: { G: '#adb5bd', R: '#ff6b6b', K: '#343a40' }, map: ['..GGGGG..', '.GRGGGRG.', '.GGGGGGG.', '..GKKKG..', 'GGGGGGGGG', 'G.GGGGG.G', '..GGGGG..', '..GG.GG..', '..KK.KK..'] },
    { name: 'GHOULIE', px: { P: '#9775fa', W: '#fff', K: '#000' }, map: ['..PPPPP..', '.PPPPPPP.', 'PPWKPWKPP', 'PPPPPPPPP', 'PPPKKKPPP', 'PPPPPPPPP', 'PPPPPPPPP', 'PP.PPP.PP', 'P...P...P'] },
    { name: 'ALIEN-X', px: { G: '#51cf66', K: '#000' }, map: ['G.......G', '.G.GGG.G.', '..GGGGG..', '.GKGGGKG.', 'GGGGGGGGG', '..GKKKG..', '...GGG...', '.G.G.G.G.', 'G.......G'] },
    { name: 'SKULLY', px: { W: '#f1f3f5', K: '#212529' }, map: ['..WWWWW..', '.WWWWWWW.', 'WWKKWKKWW', 'WWKKWKKWW', 'WWWWKWWWW', '.WWWWWWW.', '..WKWKW..', '..WKWKW..', '.........'] }
  ];
  var HERO_PAL = { B: '#3b5bdb', K: '#222', S: '#ffcf9f', R: '#e03131', Y: '#ffd43b' };

  /* ---------- battle arena ---------- */
  var arenaItem = null, pendingItem = null, enemyCount = 0;
  function playAnim(id, cls, ms) {
    var el = $(id); if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms);
  }
  function updateArena(it) {
    if (arenaItem === it) return;
    arenaItem = it;
    var e = ENEMIES[(it.kind === 'lim' ? it.id : state.sec[state.tab].cur) % ENEMIES.length];
    var en = $('aEnemy');
    en.innerHTML = pixels(e.map, e.px, 7);
    en.classList.remove('ko', 'enter');
    void en.offsetWidth;
    en.classList.add(it.done && !it.skipped ? 'ko' : 'enter');
    $('eName').textContent = e.name; $('eName2').textContent = e.name;
    $('eHp').style.width = it.done && !it.skipped ? '0%' : '100%';
  }

  /* ---------- DOM ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), fx = $('fx');

  function renderHud() {
    var pct = state.lives / LIVES_MAX * 100;
    ['hHp'].forEach(function (id) {
      var f = $(id); f.style.width = pct + '%';
      f.style.background = pct <= 30 ? '#e03131' : pct <= 60 ? '#fab005' : '#51cf66';
    });
    $('hpText').textContent = state.lives + '/' + LIVES_MAX;
    $('streak').textContent = state.streak;
    $('best').textContent = state.best;
    $('score').textContent = totalScore().toFixed(2);
    $('timer').textContent = fmtTime(state.elapsed);
    document.querySelectorAll('.tab').forEach(function (b) {
      var k = b.getAttribute('data-tab');
      b.classList.toggle('active', k === state.tab);
      b.setAttribute('aria-selected', k === state.tab ? 'true' : 'false');
      b.querySelector('.tab-score').textContent = secScore(k).toFixed(2);
    });
  }

  function roundItems(sec) { return sec.items.slice(sec.start, sec.start + ROUND); }
  function roundDone(sec) { return roundItems(sec).every(function (it) { return it.done; }); }

  function render() {
    renderHud();
    var sec = state.sec[state.tab], it = sec.items[sec.cur];
    updateArena(it);
    var html = '<div class="stage-top"><h2>' + SECTIONS[state.tab] + '</h2><div class="stage-meta">';

    if (state.tab === 'lim') {
      html += '<div class="qgrid">' + sec.items.map(function (x, i) {
        return '<button class="qbtn' + (x.done ? (x.skipped ? ' skip' : ' ok') : '') + (i === sec.cur ? ' cur' : '') + '" data-goto="' + i + '" aria-label="Question ' + (i + 1) + '">' + (i + 1) + '</button>';
      }).join('') + '</div>';
    } else {
      var n = roundItems(sec).filter(function (x) { return x.done; }).length;
      html += '<span class="chip">Mission ' + Math.min(sec.cur - sec.start + 1, ROUND) + ' / ' + ROUND + '</span><span class="chip">' + n + ' cleared</span>';
    }
    html += '</div></div>';

    if (state.tab !== 'lim' && roundDone(sec)) {
      html += '<div class="summary"><h3>Round complete!</h3><p>Score this round: <b>' +
        roundItems(sec).reduce(function (a, x) { return a + points(x); }, 0).toFixed(2) + ' / ' + ROUND + '</b></p>' +
        '<button class="btn" id="again">Play another round</button></div>';
      stage.innerHTML = html; $('again').onclick = newRound; return;
    }

    html += '<div class="qtype">' + (it.type ? it.type + ' • ' : '') + 'Q' + (state.tab === 'lim' ? it.id : sec.cur - sec.start + 1) + '</div>';
    html += '<div class="qbox" id="qbox">' + it.html + '</div>';
    if (state.tab === 'lim') html += '<p class="help">Type a number, a fraction like <code>3/4</code>, <code>INF</code>, <code>-INF</code>, or <code>DNE</code>. Reduce fractions.</p>';
    else if (state.tab === 'rad') html += '<p class="help">Simplify all the way, like <code>√8 = 2√2</code>. A negative under the root gives <code>i</code>: <code>√(−9) = 3i</code>. Type <code>sqrt</code> or use the buttons.</p>' +
      (it.done ? '' : '<div class="keys"><button type="button" class="key" data-ins="√">√</button><button type="button" class="key" data-ins="i">i</button></div>');
    else if (state.tab === 'frac') html += '<p class="help">Answer as a <b>reduced improper fraction</b> like <code>7/4</code> or <code>-5/3</code> (whole numbers are just <code>2</code>).</p>';

    var prev = (it.attempts || []);
    html += '<form id="form" autocomplete="off">' + it.labels.map(function (l, i) {
      return '<label class="field"><span>' + esc(l) + '</span><input type="text" inputmode="text" name="p' + i + '" ' + (it.done ? 'disabled value="' + esc(it.answers[i]) + '"' : '') + ' autocapitalize="off" spellcheck="false"></label>';
    }).join('');
    if (!it.done) html += '<div class="row"><button class="btn" type="submit">Attack!</button><button class="btn ghost" type="button" id="skip">Give up (0 pts)</button></div>';
    html += '</form><div class="msg" id="msg" role="status" aria-live="polite"></div>';

    if (prev.length) html += '<div class="hist">Attempts: ' + prev.map(function (a) { return '<span class="' + (a.ok ? 'good' : 'bad') + '">' + esc(a.val.join(' | ')) + '</span>'; }).join(' ') + '</div>';

    if (it.done) {
      html += '<div class="row"><b class="pts">+' + points(it).toFixed(2) + ' pts</b>' +
        (pendingItem !== it ? '<button class="btn" id="next">Next \u25B6</button>' : '') + '</div>';
    }
    stage.innerHTML = html;

    var form = $('form');
    form.onsubmit = function (e) { e.preventDefault(); submit(); };
    if (!it.done) { form.querySelector('input').focus(); $('skip').onclick = giveUp; }
    stage.querySelectorAll('[data-ins]').forEach(function (b) {
      b.onclick = function () { var inp = form.querySelector('input'); if (!inp || inp.disabled) return; inp.setRangeText(b.getAttribute('data-ins'), inp.selectionStart, inp.selectionEnd, 'end'); inp.focus(); };
    });
    var nx = $('next'); if (nx) nx.onclick = function () { advance(); };
    stage.querySelectorAll('[data-goto]').forEach(function (b) { b.onclick = function () { sec.cur = +b.getAttribute('data-goto'); save(); render(); }; });
  }

  function advance(k) {
    k = k || state.tab;
    var sec = state.sec[k];
    if (k === 'lim') {
      for (var i = 1; i <= sec.items.length; i++) { var j = (sec.cur + i) % sec.items.length; if (!sec.items[j].done) { sec.cur = j; break; } }
    } else if (sec.cur < sec.start + ROUND - 1) sec.cur++;
    else arenaItem = null;
    save(); if (state.tab === k) render();
  }

  function newRound() {
    var sec = state.sec[state.tab];
    sec.start = sec.items.length;
    batch(GEN[state.tab], ROUND).forEach(function (q) { sec.items.push(q); });
    sec.cur = sec.start; save(); render();
  }

  /* ---------- play ---------- */
  function burst(text, cls) {
    var el = document.createElement('div');
    el.className = 'burst ' + cls; el.textContent = text;
    fx.appendChild(el); setTimeout(function () { el.remove(); }, 1100);
    var box = $('qbox'); if (box) { box.classList.remove('shake', 'pow'); void box.offsetWidth; box.classList.add(cls === 'bad' ? 'shake' : 'pow'); }
  }

  function say(t) { var m = $('msg'); if (m) m.textContent = t; }

  function submit() {
    var sec = state.sec[state.tab], it = sec.items[sec.cur];
    if (it.done) return;
    var inputs = Array.prototype.slice.call($('form').querySelectorAll('input'));
    var vals = inputs.map(function (i) { return i.value.trim(); });
    if (vals.some(function (v) { return v === ''; })) { say('Fill in every box first.'); return; }
    var hints = [], allOk = true;
    it.labels.forEach(function (_, i) { var r = (it.kind === 'rad' ? checkRad : check)(vals[i], it.answers[i]); if (!r.ok) { allOk = false; if (r.hint) hints.push(r.hint); } });
    it.attempts = it.attempts || [];
    it.attempts.push({ val: vals, ok: allOk, sec: it.time || 0, at: Date.now() });
    if (allOk) {
      it.done = true; state.streak++; state.best = Math.max(state.best, state.streak);
      var k = state.tab;
      pendingItem = it;
      setTimeout(function () { if (pendingItem === it) pendingItem = null; advance(k); }, 2000);
      save(); render(); burst('POW!', 'good');
      playAnim('aHero', 'atk', 900);
      setTimeout(function () { playAnim('slash', 'go', 350); $('aEnemy').classList.add('ko'); $('eHp').style.width = '0%'; }, 430);
      var n = it.attempts.length;
      say(n === 1 ? 'First try! Full point.' : 'Got it on try ' + n + ' — worth 1/' + n + ' point.');
    } else {
      state.streak = 0; state.lives--;
      var lost = state.lives <= 0;
      if (lost) { state.lives = 0; state.over = true; }
      save(); render(); burst('OOF!', 'bad');
      playAnim('aEnemy', 'atk', 900);
      setTimeout(function () { playAnim('slash', 'go', 350); playAnim('aHero', 'hit', 600); }, 430);
      say(hints.length ? hints.join(' ') : 'Not quite — try again!');
      if (lost) setTimeout(gameOver, 1000);
    }
  }

  function giveUp() {
    var sec = state.sec[state.tab], it = sec.items[sec.cur];
    it.done = true; it.skipped = true; state.streak = 0;
    save(); render();
    say('Answer: ' + it.answers.join(' | ') + '. No points — shake it off, hero!');
  }

  function gameOver() {
    if ($('gameover')) return;
    $('aHero').classList.add('down');
    var el = document.createElement('div');
    el.id = 'gameover'; el.className = 'gameover';
    el.innerHTML = '<div class="go-box"><h2>GAME OVER</h2><p>Your hero ran out of HP.</p>' +
      '<p>Final score: <b>' + totalScore().toFixed(2) + '</b> &nbsp; Time: <b>' + fmtTime(state.elapsed) + '</b></p>' +
      '<div class="row"><button class="btn" id="goPrint" type="button">Print report</button>' +
      '<button class="btn ghost" id="goNew" type="button">Start new game</button></div></div>';
    document.body.appendChild(el);
    $('goPrint').onclick = function () { buildReport(); window.print(); };
    $('goNew').onclick = newGame;
    $('goPrint').focus();
  }

  function newGame() {
    var nm = state.name, old = state.lset;
    state = fresh(old); state.name = nm; save();
    var go = $('gameover'); if (go) go.remove();
    $('aHero').classList.remove('down');
    arenaItem = null; pendingItem = null;
    $('name').value = nm;
    render();
  }

  /* ---------- report ---------- */
  function buildReport() {
    var h = '<h1>Math Hero Training — Report</h1>' +
      '<p><b>Student:</b> ' + esc(state.name || '________________') + ' &nbsp; <b>Report generated:</b> ' + stamp(Date.now(), true) + '</p>' +
      '<p><b>Total play time (duration):</b> ' + fmtDur(state.elapsed) + ' (' + fmtTime(state.elapsed) + ')</p>' +
      '<p><b>Total score:</b> ' + totalScore().toFixed(2) + ' &nbsp; <b>Best streak:</b> ' + state.best + ' &nbsp; <b>Limits set:</b> ' + (state.lset + 1) + ' of ' + SETS.length + ' &nbsp; <b>Result:</b> ' + (state.over ? 'GAME OVER (HP reached 0)' : 'In progress') + '</p>' +
      '<p class="note">Scoring: solved on attempt n = 1/n point. Unsolved or given-up = 0.</p>';
    Object.keys(SECTIONS).forEach(function (k) {
      var items = state.sec[k].items.filter(function (it) { return it.attempts && it.attempts.length || it.done; });
      h += '<h2>' + SECTIONS[k] + ' — ' + secScore(k).toFixed(2) + ' pts (' + items.filter(function (x) { return x.done && !x.skipped; }).length + ' solved, ' + items.length + ' attempted)</h2>';
      if (!items.length) { h += '<p>No questions attempted.</p>'; return; }
      h += '<table><thead><tr><th>#</th><th>Question</th><th>Correct answer</th><th>Attempts (entered, time)</th><th>Result</th><th>Pts</th></tr></thead><tbody>';
      items.forEach(function (it, i) {
        var at = (it.attempts || []).map(function (a) { return (a.ok ? '✓ ' : '✗ ') + esc(a.val.join(' | ')) + ' (' + a.sec + 's into question' + (a.at ? ', ' + stamp(a.at, false) : '') + ')'; }).join('<br>');
        h += '<tr><td>' + (k === 'lim' ? it.id : i + 1) + '</td><td>' + esc(it.text) + (it.labels.length > 1 ? '<br><small>' + it.labels.map(esc).join(' | ') + '</small>' : '') + '</td><td>' + esc(it.answers.join(' | ')) +
          '</td><td>' + (at || '—') + '</td><td>' + (it.skipped ? 'Gave up' : it.done ? 'Solved (' + it.attempts.length + ')' : 'Incomplete') + '</td><td>' + points(it).toFixed(2) + '</td></tr>';
      });
      h += '</tbody></table>';
    });
    $('report').innerHTML = h;
  }

  /* ---------- init ---------- */
  state = load();
  var nameEl = $('name'); nameEl.value = state.name || '';
  function showName() { $('heroName').textContent = (state.name || '').trim() || 'HERO'; }
  showName();
  nameEl.oninput = function () { state.name = nameEl.value; showName(); save(); };
  document.querySelectorAll('.tab').forEach(function (b) { b.onclick = function () { state.tab = b.getAttribute('data-tab'); save(); render(); }; });
  $('export').onclick = function () { buildReport(); window.print(); };
  $('reset').onclick = function () { if (confirm('Start a brand new game? This erases the current report.')) newGame(); };
  window.addEventListener('beforeprint', buildReport);
  $('aHero').innerHTML = pixels(HERO, HERO_PAL, 7);

  setInterval(function () {
    if (document.hidden || state.over) return;
    state.elapsed++;
    var it = state.sec[state.tab].items[state.sec[state.tab].cur];
    if (it && !it.done) it.time = (it.time || 0) + 1;
    $('timer').textContent = fmtTime(state.elapsed);
    if (state.elapsed % 5 === 0) save();
  }, 1000);

  /* background music: starts on first click/key (browsers block autoplay) */
  var bgm = $('bgm'), musicOn = true;
  try { musicOn = localStorage.getItem(KEY + '_music') !== 'off'; } catch (e) { /* ignore */ }
  bgm.volume = 0.35;
  function syncMusic() {
    $('music').textContent = 'Music: ' + (musicOn ? 'ON' : 'OFF');
    $('music').setAttribute('aria-pressed', musicOn ? 'true' : 'false');
    if (musicOn) { var p = bgm.play(); if (p && p.catch) p.catch(function () { /* waits for a gesture */ }); } else bgm.pause();
  }
  $('music').onclick = function () { musicOn = !musicOn; try { localStorage.setItem(KEY + '_music', musicOn ? 'on' : 'off'); } catch (e) { /* ignore */ } syncMusic(); };
  function firstGesture() { document.removeEventListener('pointerdown', firstGesture); document.removeEventListener('keydown', firstGesture); if (musicOn) syncMusic(); }
  document.addEventListener('pointerdown', firstGesture); document.addEventListener('keydown', firstGesture);
  $('music').textContent = 'Music: ' + (musicOn ? 'ON' : 'OFF');

  render();
  if (state.over) gameOver();

  // expose for dev testing in the console / node
  window.MathHero = { check: check, parse: parse, genFrac: genFrac, genMult: genMult, genRad: genRad, checkRad: checkRad, parseRad: parseRad, LIMIT_SETS: SETS, gcd: gcd };
})();
