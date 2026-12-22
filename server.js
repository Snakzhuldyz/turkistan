/* ===== ОРТАҚ ЛОГИКА: Google кестесінде де, құрылғының өзінде де осы жұмыс істейді ===== */
var TABLES = {
  'Мұғалімдер': ['key', 'name', 'cls'],
  'Оқушылар': ['code', 'name', 'cls', 'created', 'last'],
  'Оқу': ['id', 'code', 'book', 'pages', 'total', 'min', 'g1', 'g2', 'g3', 'g4', 'note', 'updated'],
  'Тест': ['id', 'code', 'pct', 'at'],
  'Сауалнама': ['id', 'code', 'stage', 'a1', 'a2', 'a3', 'at'],
  'Күндер': ['id', 'code', 'day', 'min'],
  'Мәтіндер': ['title', 'text'],
  'Сыныптар': ['code', 'cls'],
  'Ұпай': ['id', 'code', 'game', 'stars', 'at'],
  'Жұмыстар': ['id', 'code', 'title', 'type', 'text', 'link', 'ok', 'at']
};
function core(T, q) {
  function s(v, n) { return String(v == null ? '' : v).trim().slice(0, n || 200); }
  function num(v, max) { v = Math.round(Number(v)); return v > 0 ? Math.min(v, max) : 0; }
  function err(m) { return { ok: false, error: m }; }
  function where(t, f, v) { return T.all(t).filter(function (r) { return String(r[f]) === String(v); }); }
  function level(p) { return ['g1', 'g2', 'g3', 'g4'].filter(function (g) { return p[g]; }).length; }
  function id(n) { var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', o = ''; for (var i = 0; i < n; i++) o += A[Math.floor(Math.random() * A.length)]; return o; }
  var now = T.now(), a = q.a;

  /* ---------- ОҚУ ЗАЛЫНЫҢ МӘТІНДЕРІ: бәріне ашық ---------- */
  if (q.texts) return { ok: true, texts: T.all('Мәтіндер').map(function (r) { return { title: r.title, text: r.text }; }) };

  /* ---------- АЛҒАШҚЫ КАБИНЕТ: мұғалім бірде-бір рет тіркелмеген кезде ғана ашылады ---------- */
  if (q.first) {
    if (T.all('Мұғалімдер').length) return err('Кабинет ашылған. Өз кілтіңізбен кіріңіз.');
    if (s(q.name).length < 2 || s(q.first, 60).length < 6) return err('Атыңызды және кемінде 6 таңбалы кілт жазыңыз.');
    T.put('Мұғалімдер', 'key', { key: s(q.first, 60), name: s(q.name, 60), cls: '*' });
    q = { key: s(q.first, 60), a: 'me' }; a = 'me';
  }

  /* ---------- СЫНЫП КОДЫМЕН ӨЗІ ТІРКЕЛУ ---------- */
  if (q.join) {
    if (T.blocked()) return err('Қате код тым көп енгізілді. 10 минуттан кейін қайталаңыз.');
    var jc = where('Сыныптар', 'code', s(q.join, 20).toUpperCase())[0], jn = s(q.name, 40);
    if (!jc) { T.fail(); return err('Мұндай сынып коды жоқ. Мұғалімнен сұра.'); }
    if (jn.length < 2) return err('Атыңды жаз, мысалы: Аружан О.');
    var same = where('Оқушылар', 'cls', jc.cls);
    if (same.some(function (r) { return r.name.toLowerCase() === jn.toLowerCase(); })) return err('Бұл ат сыныпта бар. Бұрын тіркелсең, өз кодыңмен кір. Тіркелмесең, тегіңнің бірінші әрпін қос.');
    if (same.length >= 45) return err('Сынып тізімі толды. Мұғаліміңе айт.');
    q = { code: id(3) + '-' + id(4), a: 'me' }; a = 'me';
    T.put('Оқушылар', 'code', { code: q.code, name: jn, cls: jc.cls, created: now, last: now });
  }

  /* ---------- ОҚУШЫ ---------- */
  if (q.code) {
    if (T.blocked()) return err('Қате код тым көп енгізілді. 10 минуттан кейін қайталаңыз.');
    var st = where('Оқушылар', 'code', s(q.code, 20).toUpperCase())[0];
    if (!st) { T.fail(); return err('Мұндай код табылмады. Кодты мұғалімнен тексеріңіз.'); }
    var c = st.code;
    if (a === 'save') {
      var book = s(q.book, 120); if (!book) return err('Кітап атауы керек.');
      var bid = c + '|' + book, old = where('Оқу', 'id', bid)[0] || { id: bid, code: c, book: book, min: 0 }, p = q.patch || {};
      if ('pages' in p) old.pages = num(p.pages, 5000);
      if ('total' in p) old.total = num(p.total, 5000);
      if (p.addMin) {
        var day = now.slice(0, 10), did = c + '|' + day, dd = where('Күндер', 'id', did)[0];
        T.put('Күндер', 'id', { id: did, code: c, day: day, min: num(Number(dd ? dd.min : 0) + num(p.addMin, 120), 1000) });
      }
      if (p.addMin) old.min = num(Number(old.min || 0) + num(p.addMin, 120), 100000);
      ['g1', 'g2', 'g3', 'g4'].forEach(function (g) { if (g in p) old[g] = s(p[g], 1500); });
      old.updated = now; T.put('Оқу', 'id', old);
    } else if (a === 'test') T.put('Тест', 'id', { id: c + '|' + now, code: c, pct: num(q.pct, 100), at: now });
    else if (a === 'survey') {
      var sg = q.stage === 'after' ? 'after' : 'before';
      T.put('Сауалнама', 'id', { id: c + '|' + sg, code: c, stage: sg, a1: q.a1 ? 1 : 0, a2: q.a2 ? 1 : 0, a3: q.a3 ? 1 : 0, at: now });
    } else if (a === 'work') {
      var link = s(q.link, 500); if (link && !/^https:\/\//.test(link)) return err('Сілтеме https:// деп басталуы керек.');
      if (!s(q.title)) return err('Жұмыстың атауын жазыңыз.');
      T.put('Жұмыстар', 'id', { id: id(8), code: c, title: s(q.title, 120), type: s(q.type, 40), text: s(q.text, 3000), link: link, ok: '', at: now });
    }
    else if (a === 'stars') {
      var gm = s(q.game, 30), gid = c + '|' + gm, had = where('Ұпай', 'id', gid)[0], sn = num(q.n, 3);
      if (gm && (!had || Number(had.stars) < sn)) T.put('Ұпай', 'id', { id: gid, code: c, game: gm, stars: sn, at: now });
    }
    T.put('Оқушылар', 'code', { code: c, last: now });
    var mates = where('Оқушылар', 'cls', st.cls), nm = {}; mates.forEach(function (m) { nm[m.code] = m.name; });
    var mine = function (t) { return where(t, 'code', c); };
    var sum = {}; T.all('Ұпай').forEach(function (r) { if (nm[r.code]) sum[r.code] = (sum[r.code] || 0) + Number(r.stars); });
    var rank = Object.keys(sum).sort(function (x, y) { return sum[y] - sum[x]; });
    return {
      ok: true, role: 'student', stars: mine('Ұпай'), days: mine('Күндер'), place: rank.indexOf(c) + 1,
      top: rank.slice(0, 5).map(function (k) { return { name: nm[k], stars: sum[k], me: k === c }; }), me: { code: c, name: st.name, cls: st.cls },
      books: mine('Оқу'), tests: mine('Тест'), survey: mine('Сауалнама'), works: mine('Жұмыстар'),
      /* сыныптастарға тек аты, кітабы, деңгейі және кеңесі көрінеді */
      shelf: T.all('Оқу').filter(function (r) { return nm[r.code]; }).map(function (r) { return { name: nm[r.code], book: r.book, level: level(r), tip: r.g4 || '' }; }),
      gallery: T.all('Жұмыстар').filter(function (r) { return r.ok && nm[r.code]; }).map(function (r) { return { name: nm[r.code], title: r.title, type: r.type, text: r.text, link: r.link }; })
    };
  }

  /* ---------- МҰҒАЛІМ ---------- */
  if (q.key) {
    if (T.blocked()) return err('Қате кілт тым көп енгізілді. 10 минуттан кейін қайталаңыз.');
    var t = where('Мұғалімдер', 'key', s(q.key, 60))[0];
    if (!t) { T.fail(); return err('Мұғалім кілті дұрыс емес.'); }
    var boss = t.cls === '*';
    var mySt = function () { return T.all('Оқушылар').filter(function (r) { return boss || r.cls === t.cls; }); };
    var owns = function (code) { return mySt().some(function (r) { return r.code === code; }); };
    if (a === 'addStudents') {
      var cls = boss ? s(q.cls, 10) : t.cls; if (!cls) return err('Сыныпты жазыңыз.');
      (q.names || []).slice(0, 60).forEach(function (n) {
        n = s(n, 60); if (n) T.put('Оқушылар', 'code', { code: id(3) + '-' + id(4), name: n, cls: cls, created: now, last: '' });
      });
    } else if (a === 'addClass') {
      var nc = boss ? s(q.cls, 10) : t.cls; if (!nc) return err('Сыныпты жазыңыз.');
      if (!where('Сыныптар', 'cls', nc)[0]) T.put('Сыныптар', 'code', { code: 'S' + id(4), cls: nc });
    } else if (a === 'delStudent') {
      if (!owns(q.student)) return err('Бұл оқушы сіздің сыныбыңызда емес.');
      ['Оқу', 'Тест', 'Сауалнама', 'Жұмыстар', 'Ұпай', 'Күндер', 'Оқушылар'].forEach(function (n) { T.del(n, 'code', q.student); });
    } else if (a === 'note') {
      var r = where('Оқу', 'id', q.id)[0]; if (!r || !owns(r.code)) return err('Жазба табылмады.');
      T.put('Оқу', 'id', { id: r.id, note: s(q.note, 500) });
    } else if (a === 'approve') {
      var w = where('Жұмыстар', 'id', q.id)[0]; if (!w || !owns(w.code)) return err('Жұмыс табылмады.');
      T.put('Жұмыстар', 'id', { id: w.id, ok: q.on ? 1 : '' });
    } else if (a === 'saveText' || a === 'delText') {
      if (!boss) return err('Мәтінді тек кітапханашы өзгертеді.');
      var tt = s(q.title, 120); if (!tt) return err('Өлеңнің атын жазыңыз.');
      if (a === 'delText') T.del('Мәтіндер', 'title', tt);
      else { if (s(q.text, 30000).length < 10) return err('Мәтінін қойыңыз.'); T.put('Мәтіндер', 'title', { title: tt, text: s(q.text, 30000) }); }
    } else if (a === 'addTeacher') {
      if (!boss) return err('Мұғалімді тек кітапханашы қосады.');
      if (!s(q.name) || !s(q.cls)) return err('Аты мен сыныбын жазыңыз.');
      T.put('Мұғалімдер', 'key', { key: 'M-' + id(8), name: s(q.name, 60), cls: s(q.cls, 10) });
    }
    var list = mySt(), has = {}; list.forEach(function (x) { has[x.code] = 1; });
    var of = function (n) { return T.all(n).filter(function (r) { return has[r.code]; }); };
    return { ok: true, role: 'teacher', me: { name: t.name, cls: t.cls, boss: boss }, students: list, books: of('Оқу'), tests: of('Тест'), survey: of('Сауалнама'), works: of('Жұмыстар'), stars: of('Ұпай'), days: of('Күндер'), classes: T.all('Сыныптар').filter(function (x) { return boss || x.cls === t.cls; }), teachers: boss ? T.all('Мұғалімдер').filter(function (x) { return x.cls !== '*'; }) : [] };
  }
  return err('Код не кілт керек.');
}

window.GS_CODE="/* ===== TURKISTAN BOOK LAB: Google кестесімен байланыс =====\n   1) Кестеде: Кеңейтімдер → Apps Script. Осы кодты түгел қойып, сақтаңыз.\n   2) Жоғарыдан «setup» функциясын таңдап, «Іске қосу» басыңыз, рұқсат беріңіз.\n      «Мұғалімдер» бетінде сіздің кілтіңіз пайда болады.\n   3) Жариялау → Жаңа жариялау → Веб-қолданба.\n      Execute as: Me (Мен).  Who has access: Anyone (Кез келген адам).\n   4) Шыққан .../exec сілтемесін сайттың config.js файлына қойыңыз.            */\nfunction setup() {\n  var ss = SpreadsheetApp.getActiveSpreadsheet();\n  Object.keys(TABLES).forEach(function (n) {\n    var sh = ss.getSheetByName(n) || ss.insertSheet(n);\n    sh.getRange(1, 1, sh.getMaxRows(), TABLES[n].length).setNumberFormat('@');\n    sh.getRange(1, 1, 1, TABLES[n].length).setValues([TABLES[n]]).setFontWeight('bold');\n    sh.setFrozenRows(1);\n  });\n  var T = sheetStore();\n  if (!T.all('Мұғалімдер').length) T.put('Мұғалімдер', 'key', { key: 'K-' + Utilities.getUuid().slice(0, 13), name: 'Кітапханашы', cls: '*' });\n}\nfunction sheetStore() {\n  var ss = SpreadsheetApp.getActiveSpreadsheet(), cache = CacheService.getScriptCache(), mem = {};\n  function sh(n) { return ss.getSheetByName(n); }\n  function safe(v) { v = String(v == null ? '' : v); return /^[=+\\-@']/.test(v) ? \"'\" + v : v; }\n  function all(n) {\n    if (mem[n]) return mem[n];\n    var v = sh(n).getDataRange().getDisplayValues(), h = TABLES[n];\n    return mem[n] = v.slice(1).map(function (r, i) { var o = { _row: i + 2 }; h.forEach(function (k, j) { o[k] = r[j]; }); return o; }).filter(function (o) { return o[h[0]]; });\n  }\n  return {\n    now: function () { return Utilities.formatDate(new Date(), 'Asia/Qyzylorda', 'yyyy-MM-dd HH:mm:ss'); },\n    all: all,\n    put: function (n, k, o) {\n      var h = TABLES[n], old = all(n).filter(function (r) { return r[k] === String(o[k]); })[0], m = {};\n      h.forEach(function (c) { m[c] = c in o ? o[c] : old ? old[c] : ''; });\n      var row = [h.map(function (c) { return safe(m[c]); })];\n      var at = old ? old._row : sh(n).getLastRow() + 1;\n      if (at > sh(n).getMaxRows()) sh(n).insertRowsAfter(sh(n).getMaxRows(), 200);\n      sh(n).getRange(at, 1, 1, h.length).setNumberFormat('@').setValues(row);\n      SpreadsheetApp.flush(); delete mem[n];\n    },\n    del: function (n, k, v) { all(n).filter(function (r) { return r[k] === String(v); }).reverse().forEach(function (r) { sh(n).deleteRow(r._row); }); delete mem[n]; },\n    blocked: function () { return Number(cache.get('fail') || 0) > 60; },\n    fail: function () { cache.put('fail', String(Number(cache.get('fail') || 0) + 1), 600); }\n  };\n}\nfunction doPost(e) {\n  var out, lock = LockService.getScriptLock();\n  try { lock.waitLock(20000); out = core(sheetStore(), JSON.parse(e.postData.contents)); }\n  catch (x) { out = { ok: false, error: 'Сервер қатесі: ' + x.message }; }\n  finally { lock.releaseLock(); }\n  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);\n}\nfunction doGet() { return ContentService.createTextOutput('TURKISTAN BOOK LAB сервері жұмыс істеп тұр.'); }\n\n/* ===== ОРТАҚ ЛОГИКА: Google кестесінде де, құрылғының өзінде де осы жұмыс істейді ===== */\nvar TABLES = {\n  'Мұғалімдер': ['key', 'name', 'cls'],\n  'Оқушылар': ['code', 'name', 'cls', 'created', 'last'],\n  'Оқу': ['id', 'code', 'book', 'pages', 'total', 'min', 'g1', 'g2', 'g3', 'g4', 'note', 'updated'],\n  'Тест': ['id', 'code', 'pct', 'at'],\n  'Сауалнама': ['id', 'code', 'stage', 'a1', 'a2', 'a3', 'at'],\n  'Күндер': ['id', 'code', 'day', 'min'],\n  'Мәтіндер': ['title', 'text'],\n  'Сыныптар': ['code', 'cls'],\n  'Ұпай': ['id', 'code', 'game', 'stars', 'at'],\n  'Жұмыстар': ['id', 'code', 'title', 'type', 'text', 'link', 'ok', 'at']\n};\nfunction core(T, q) {\n  function s(v, n) { return String(v == null ? '' : v).trim().slice(0, n || 200); }\n  function num(v, max) { v = Math.round(Number(v)); return v > 0 ? Math.min(v, max) : 0; }\n  function err(m) { return { ok: false, error: m }; }\n  function where(t, f, v) { return T.all(t).filter(function (r) { return String(r[f]) === String(v); }); }\n  function level(p) { return ['g1', 'g2', 'g3', 'g4'].filter(function (g) { return p[g]; }).length; }\n  function id(n) { var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', o = ''; for (var i = 0; i < n; i++) o += A[Math.floor(Math.random() * A.length)]; return o; }\n  var now = T.now(), a = q.a;\n\n  /* ---------- ОҚУ ЗАЛЫНЫҢ МӘТІНДЕРІ: бәріне ашық ---------- */\n  if (q.texts) return { ok: true, texts: T.all('Мәтіндер').map(function (r) { return { title: r.title, text: r.text }; }) };\n\n  /* ---------- АЛҒАШҚЫ КАБИНЕТ: мұғалім бірде-бір рет тіркелмеген кезде ғана ашылады ---------- */\n  if (q.first) {\n    if (T.all('Мұғалімдер').length) return err('Кабинет ашылған. Өз кілтіңізбен кіріңіз.');\n    if (s(q.name).length < 2 || s(q.first, 60).length < 6) return err('Атыңызды және кемінде 6 таңбалы кілт жазыңыз.');\n    T.put('Мұғалімдер', 'key', { key: s(q.first, 60), name: s(q.name, 60), cls: '*' });\n    q = { key: s(q.first, 60), a: 'me' }; a = 'me';\n  }\n\n  /* ---------- СЫНЫП КОДЫМЕН ӨЗІ ТІРКЕЛУ ---------- */\n  if (q.join) {\n    if (T.blocked()) return err('Қате код тым көп енгізілді. 10 минуттан кейін қайталаңыз.');\n    var jc = where('Сыныптар', 'code', s(q.join, 20).toUpperCase())[0], jn = s(q.name, 40);\n    if (!jc) { T.fail(); return err('Мұндай сынып коды жоқ. Мұғалімнен сұра.'); }\n    if (jn.length < 2) return err('Атыңды жаз, мысалы: Аружан О.');\n    var same = where('Оқушылар', 'cls', jc.cls);\n    if (same.some(function (r) { return r.name.toLowerCase() === jn.toLowerCase(); })) return err('Бұл ат сыныпта бар. Бұрын тіркелсең, өз кодыңмен кір. Тіркелмесең, тегіңнің бірінші әрпін қос.');\n    if (same.length >= 45) return err('Сынып тізімі толды. Мұғаліміңе айт.');\n    q = { code: id(3) + '-' + id(4), a: 'me' }; a = 'me';\n    T.put('Оқушылар', 'code', { code: q.code, name: jn, cls: jc.cls, created: now, last: now });\n  }\n\n  /* ---------- ОҚУШЫ ---------- */\n  if (q.code) {\n    if (T.blocked()) return err('Қате код тым көп енгізілді. 10 минуттан кейін қайталаңыз.');\n    var st = where('Оқушылар', 'code', s(q.code, 20).toUpperCase())[0];\n    if (!st) { T.fail(); return err('Мұндай код табылмады. Кодты мұғалімнен тексеріңіз.'); }\n    var c = st.code;\n    if (a === 'save') {\n      var book = s(q.book, 120); if (!book) return err('Кітап атауы керек.');\n      var bid = c + '|' + book, old = where('Оқу', 'id', bid)[0] || { id: bid, code: c, book: book, min: 0 }, p = q.patch || {};\n      if ('pages' in p) old.pages = num(p.pages, 5000);\n      if ('total' in p) old.total = num(p.total, 5000);\n      if (p.addMin) {\n        var day = now.slice(0, 10), did = c + '|' + day, dd = where('Күндер', 'id', did)[0];\n        T.put('Күндер', 'id', { id: did, code: c, day: day, min: num(Number(dd ? dd.min : 0) + num(p.addMin, 120), 1000) });\n      }\n      if (p.addMin) old.min = num(Number(old.min || 0) + num(p.addMin, 120), 100000);\n      ['g1', 'g2', 'g3', 'g4'].forEach(function (g) { if (g in p) old[g] = s(p[g], 1500); });\n      old.updated = now; T.put('Оқу', 'id', old);\n    } else if (a === 'test') T.put('Тест', 'id', { id: c + '|' + now, code: c, pct: num(q.pct, 100), at: now });\n    else if (a === 'survey') {\n      var sg = q.stage === 'after' ? 'after' : 'before';\n      T.put('Сауалнама', 'id', { id: c + '|' + sg, code: c, stage: sg, a1: q.a1 ? 1 : 0, a2: q.a2 ? 1 : 0, a3: q.a3 ? 1 : 0, at: now });\n    } else if (a === 'work') {\n      var link = s(q.link, 500); if (link && !/^https:\\/\\//.test(link)) return err('Сілтеме https:// деп басталуы керек.');\n      if (!s(q.title)) return err('Жұмыстың атауын жазыңыз.');\n      T.put('Жұмыстар', 'id', { id: id(8), code: c, title: s(q.title, 120), type: s(q.type, 40), text: s(q.text, 3000), link: link, ok: '', at: now });\n    }\n    else if (a === 'stars') {\n      var gm = s(q.game, 30), gid = c + '|' + gm, had = where('Ұпай', 'id', gid)[0], sn = num(q.n, 3);\n      if (gm && (!had || Number(had.stars) < sn)) T.put('Ұпай', 'id', { id: gid, code: c, game: gm, stars: sn, at: now });\n    }\n    T.put('Оқушылар', 'code', { code: c, last: now });\n    var mates = where('Оқушылар', 'cls', st.cls), nm = {}; mates.forEach(function (m) { nm[m.code] = m.name; });\n    var mine = function (t) { return where(t, 'code', c); };\n    var sum = {}; T.all('Ұпай').forEach(function (r) { if (nm[r.code]) sum[r.code] = (sum[r.code] || 0) + Number(r.stars); });\n    var rank = Object.keys(sum).sort(function (x, y) { return sum[y] - sum[x]; });\n    return {\n      ok: true, role: 'student', stars: mine('Ұпай'), days: mine('Күндер'), place: rank.indexOf(c) + 1,\n      top: rank.slice(0, 5).map(function (k) { return { name: nm[k], stars: sum[k], me: k === c }; }), me: { code: c, name: st.name, cls: st.cls },\n      books: mine('Оқу'), tests: mine('Тест'), survey: mine('Сауалнама'), works: mine('Жұмыстар'),\n      /* сыныптастарға тек аты, кітабы, деңгейі және кеңесі көрінеді */\n      shelf: T.all('Оқу').filter(function (r) { return nm[r.code]; }).map(function (r) { return { name: nm[r.code], book: r.book, level: level(r), tip: r.g4 || '' }; }),\n      gallery: T.all('Жұмыстар').filter(function (r) { return r.ok && nm[r.code]; }).map(function (r) { return { name: nm[r.code], title: r.title, type: r.type, text: r.text, link: r.link }; })\n    };\n  }\n\n  /* ---------- МҰҒАЛІМ ---------- */\n  if (q.key) {\n    if (T.blocked()) return err('Қате кілт тым көп енгізілді. 10 минуттан кейін қайталаңыз.');\n    var t = where('Мұғалімдер', 'key', s(q.key, 60))[0];\n    if (!t) { T.fail(); return err('Мұғалім кілті дұрыс емес.'); }\n    var boss = t.cls === '*';\n    var mySt = function () { return T.all('Оқушылар').filter(function (r) { return boss || r.cls === t.cls; }); };\n    var owns = function (code) { return mySt().some(function (r) { return r.code === code; }); };\n    if (a === 'addStudents') {\n      var cls = boss ? s(q.cls, 10) : t.cls; if (!cls) return err('Сыныпты жазыңыз.');\n      (q.names || []).slice(0, 60).forEach(function (n) {\n        n = s(n, 60); if (n) T.put('Оқушылар', 'code', { code: id(3) + '-' + id(4), name: n, cls: cls, created: now, last: '' });\n      });\n    } else if (a === 'addClass') {\n      var nc = boss ? s(q.cls, 10) : t.cls; if (!nc) return err('Сыныпты жазыңыз.');\n      if (!where('Сыныптар', 'cls', nc)[0]) T.put('Сыныптар', 'code', { code: 'S' + id(4), cls: nc });\n    } else if (a === 'delStudent') {\n      if (!owns(q.student)) return err('Бұл оқушы сіздің сыныбыңызда емес.');\n      ['Оқу', 'Тест', 'Сауалнама', 'Жұмыстар', 'Ұпай', 'Күндер', 'Оқушылар'].forEach(function (n) { T.del(n, 'code', q.student); });\n    } else if (a === 'note') {\n      var r = where('Оқу', 'id', q.id)[0]; if (!r || !owns(r.code)) return err('Жазба табылмады.');\n      T.put('Оқу', 'id', { id: r.id, note: s(q.note, 500) });\n    } else if (a === 'approve') {\n      var w = where('Жұмыстар', 'id', q.id)[0]; if (!w || !owns(w.code)) return err('Жұмыс табылмады.');\n      T.put('Жұмыстар', 'id', { id: w.id, ok: q.on ? 1 : '' });\n    } else if (a === 'saveText' || a === 'delText') {\n      if (!boss) return err('Мәтінді тек кітапханашы өзгертеді.');\n      var tt = s(q.title, 120); if (!tt) return err('Өлеңнің атын жазыңыз.');\n      if (a === 'delText') T.del('Мәтіндер', 'title', tt);\n      else { if (s(q.text, 30000).length < 10) return err('Мәтінін қойыңыз.'); T.put('Мәтіндер', 'title', { title: tt, text: s(q.text, 30000) }); }\n    } else if (a === 'addTeacher') {\n      if (!boss) return err('Мұғалімді тек кітапханашы қосады.');\n      if (!s(q.name) || !s(q.cls)) return err('Аты мен сыныбын жазыңыз.');\n      T.put('Мұғалімдер', 'key', { key: 'M-' + id(8), name: s(q.name, 60), cls: s(q.cls, 10) });\n    }\n    var list = mySt(), has = {}; list.forEach(function (x) { has[x.code] = 1; });\n    var of = function (n) { return T.all(n).filter(function (r) { return has[r.code]; }); };\n    return { ok: true, role: 'teacher', me: { name: t.name, cls: t.cls, boss: boss }, students: list, books: of('Оқу'), tests: of('Тест'), survey: of('Сауалнама'), works: of('Жұмыстар'), stars: of('Ұпай'), days: of('Күндер'), classes: T.all('Сыныптар').filter(function (x) { return boss || x.cls === t.cls; }), teachers: boss ? T.all('Мұғалімдер').filter(function (x) { return x.cls !== '*'; }) : [] };\n  }\n  return err('Код не кілт керек.');\n}\n";
