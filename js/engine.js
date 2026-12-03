/* حصصي — محرك الحسابات
 * دوال نقية بدون واجهة: توليد الحصص، الدورات، الأسعار والعروض، السحب،
 * توزيع المدفوعات (الأقدم أولًا) والتقارير. يشتغل في المتصفح وفي node للاختبار. */
(function (root) {
  'use strict';

  /* المواد كلها بيحددها المدرس من الإعدادات (st.settings.subjects): اسم + صف + سعر شهري.
   * LEGACY = مواد النسخ القديمة — بتتحول لمواد عادية مرة واحدة عند التحديث علشان البيانات القديمة متضيعش. */
  const LEGACY = [
    { id: 'g1a', grade: 1, name: 'خامات', short: 'خامات' },
    { id: 'g1b', grade: 1, name: 'أساسيات هندسة كهربية', short: 'أساسيات' },
    { id: 'g2a', grade: 2, name: 'تحكم آلي', short: 'تحكم' },
    { id: 'g2b', grade: 2, name: 'مقايسات كهربية', short: 'مقايسات' },
    { id: 'g2c', grade: 2, name: 'تركيبات كهربية', short: 'تركيبات' },
    { id: 'g2d', grade: 2, name: 'آلات كهربية', short: 'آلات' },
    { id: 'g3a', grade: 3, name: 'مشروع التخرج', short: 'المشروع', project: true }
  ];
  const SUBJECTS = [];
  const SUBJ = {};
  let BUNDLE_NAMES = {};
  function setSubjects(list) {
    SUBJECTS.splice(0);
    Object.keys(SUBJ).forEach(k => delete SUBJ[k]);
    (list || []).forEach(c => {
      if (!c || !c.id || !c.name || SUBJ[c.id]) return;
      const sub = { id: c.id, grade: +c.grade || 1, name: c.name, short: c.short || c.name.split(' ')[0], price: Math.max(0, +c.price || 0), project: !!c.project };
      SUBJECTS.push(sub); SUBJ[c.id] = sub;
    });
  }
  const isProject = id => !!(SUBJ[id] && SUBJ[id].project);
  function setCatalog(settings) {
    setSubjects(settings.subjects);
    BUNDLE_NAMES = {}; (settings.bundles || []).forEach(b => { BUNDLE_NAMES[b.id] = b.name; });
  }
  /* تحويل بيانات النسخ القديمة (المواد الثابتة + أسعار single/project + عروض الصف الأول والتاني) */
  function legacySubjects(settings) {
    const P = settings.prices || {};
    const single = P.single != null ? +P.single : 250, project = P.project != null ? +P.project : 400;
    const subjects = LEGACY.map(x => Object.assign({}, x, { price: x.project ? project : single }))
      .concat((settings.customSubjects || []).map(c => ({ id: c.id, name: c.name, short: c.short, grade: +c.grade || 1, price: +c.price || 0 })));
    const bundles = [
      { id: 'b1', name: 'عرض الصف الأول', subjectIds: ['g1a', 'g1b'], price: P.g1Bundle != null ? +P.g1Bundle : 400, oneBill: false },
      { id: 'b2', name: 'عرض الصف الثاني', subjectIds: ['g2a', 'g2b', 'g2c', 'g2d'], price: P.g2Bundle != null ? +P.g2Bundle : 700, oneBill: true }
    ];
    return { subjects, bundles };
  }
  const GRADES = { 1: 'الصف الأول', 2: 'الصف الثاني', 3: 'الصف الثالث' };
  // ترتيب الأسبوع المصري: السبت أولًا. القيم = getDay()
  const WEEK = [6, 0, 1, 2, 3, 4, 5];
  const DAY_NAMES = { 6: 'السبت', 0: 'الأحد', 1: 'الاثنين', 2: 'الثلاثاء', 3: 'الأربعاء', 4: 'الخميس', 5: 'الجمعة' };
  const METHODS = { cash: 'نقدي', instapay: 'إنستاباي', wallet: 'محفظة كاش' };
  const payMethod = p => p.kind === 'discount' ? 'discount' : (p.method && METHODS[p.method] ? p.method : 'cash');
  const payLabel = p => p.kind === 'discount' ? 'خصم / إعفاء' : METHODS[payMethod(p)];
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /* ---------- التواريخ (نصوص YYYY-MM-DD بالتوقيت المحلي) ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const dow = s => parse(s).getDay();
  const today = () => iso(new Date());
  const monthKey = s => s.slice(0, 7);
  const monthStart = s => s.slice(0, 7) + '-01';
  const monthEnd = s => { const d = parse(monthStart(s)); d.setMonth(d.getMonth() + 1); d.setDate(0); return iso(d); };
  const addMonths = (s, n) => { const d = parse(monthStart(s)); d.setMonth(d.getMonth() + n); return iso(d); };
  const monthName = s => MONTHS[parse(s).getMonth()];
  const monthLabel = s => monthName(s) + ' ' + parse(s).getFullYear();
  const weekStart = s => { const off = (dow(s) - 6 + 7) % 7; return addDays(s, -off); }; // السبت
  const fmtDate = s => { const d = parse(s); return DAY_NAMES[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; };
  const fmtShort = s => { const d = parse(s); return d.getDate() + ' ' + MONTHS[d.getMonth()]; };
  const fmtTime = t => {
    if (!t) return '';
    let [h, m] = t.split(':').map(Number);
    const pm = h >= 12; h = h % 12 || 12;
    return h + ':' + pad(m) + (pm ? ' م' : ' ص');
  };

  /* ---------- الحالة الافتراضية ---------- */
  function defaultState() {
    const y = new Date().getFullYear();
    const m = new Date().getMonth();
    const sy = m >= 7 ? y : y - 1; // السنة الدراسية تبدأ سبتمبر
    return {
      v: 1,
      seq: 1,
      settings: {
        appName: 'حصصي',
        iconId: 'logo',
        iconData: null,
        accent: '#E8962E',
        subjects: [],          // المواد: {id, name, short, grade, price, project}
        bundles: [],           // العروض: {id, name, subjectIds, price}
        subjectsV2: true,
        terms: [
          { id: 't1', name: 'الترم الأول', start: sy + '-09-01', end: (sy + 1) + '-01-31' },
          { id: 't2', name: 'الترم الثاني', start: (sy + 1) + '-02-01', end: (sy + 1) + '-06-15' }
        ],
        holidays: [],
        reminders: { before: 30, daily: true, overdue: true, sound: true, missing: true },
        privacy: { hide: true },
        backup: { lastAuto: null, lastFolder: null, lastDownload: null, daily: true, time: '21:00', lastCloud: null, driveClient: '', driveFolder: '', driveEmail: '' }
      },
      groups: [],
      students: [],
      overrides: {},
      makeups: [],
      attendance: {},
      payments: [],
      projectItems: [],
      projectPays: {},
      questions: [],
      qgrades: {}
    };
  }

  const uid = st => (st.seq = (st.seq || 1) + 1, Date.now().toString(36) + st.seq.toString(36));

  /* ---------- أيام الدراسة ---------- */
  function isActiveDay(st, d) {
    const terms = st.settings.terms || [];
    if (terms.length && !terms.some(t => t.start && t.end && d >= t.start && d <= t.end)) return false;
    return !(st.settings.holidays || []).some(h => d >= h.from && d <= (h.to || h.from));
  }
  function termOf(st, d) {
    return (st.settings.terms || []).find(t => d >= t.start && d <= t.end) || null;
  }

  /* ---------- المجموعات ومواعيدها ----------
   * group.schedule = [{from, day, time}] — تاريخ تغيير المعاد محفوظ علشان الحسابات القديمة متتغيرش */
  const groupById = (st, id) => st.groups.find(g => g.id === id);
  function groupScheduleAt(g, d) {
    const v = (g.schedule || []).filter(x => x.from <= d).sort((a, b) => a.from.localeCompare(b.from));
    return v.length ? v[v.length - 1] : (g.schedule || [])[0];
  }
  function currentSchedule(g) { return groupScheduleAt(g, today()); }
  function groupLabel(st, g) {
    if (!g) return 'مجموعة محذوفة';
    const s = currentSchedule(g) || {};
    return (g.name ? g.name + ' · ' : '') + DAY_NAMES[s.day] + ' ' + fmtTime(s.time);
  }

  /* كل حصص المجموعة في فترة (عادية + تعويضية) مع حالتها */
  function occurrences(st, gid, from, to) {
    const g = groupById(st, gid);
    if (!g || from > to) return [];
    const out = [];
    const vers = (g.schedule || []).slice().sort((a, b) => a.from.localeCompare(b.from));
    vers.forEach((v, i) => {
      const vFrom = i === 0 ? from : (v.from > from ? v.from : from);
      const vTo = i < vers.length - 1 ? (addDays(vers[i + 1].from, -1) < to ? addDays(vers[i + 1].from, -1) : to) : to;
      if (i > 0 && v.from > to) return;
      if (vFrom > vTo) return;
      let d = addDays(vFrom, (v.day - dow(vFrom) + 7) % 7);
      for (; d <= vTo; d = addDays(d, 7)) {
        if (g.created && d < g.created) continue;
        if (!isActiveDay(st, d)) continue;
        const key = gid + '@' + d;
        const ov = st.overrides[key] || {};
        out.push({ key, groupId: gid, date: d, time: v.time, type: 'regular', status: ov.status || 'normal', reason: ov.reason || '', makeupId: ov.makeupId || null });
      }
    });
    for (const m of st.makeups) {
      if (m.groupId === gid && m.date >= from && m.date <= to) {
        out.push({ key: 'm:' + m.id, groupId: gid, date: m.date, time: m.time, type: 'makeup', status: 'normal', originDate: m.originDate, makeupId: m.id, reason: m.reason || '' });
      }
    }
    out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return out;
  }

  function sessionByKey(st, key) {
    if (key.startsWith('m:')) {
      const m = st.makeups.find(x => 'm:' + x.id === key);
      return m ? { key, groupId: m.groupId, date: m.date, time: m.time, type: 'makeup', status: 'normal', originDate: m.originDate, makeupId: m.id } : null;
    }
    const [gid, date] = key.split('@');
    return occurrences(st, gid, date, date).find(o => o.key === key) || null;
  }

  /* ---------- الاشتراكات ----------
   * enrollment = {id, subjectId, groupHist:[{from, groupId}], startDate, endDate|null} */
  const groupOfEnrollment = (e, d) => {
    const h = (e.groupHist || []).filter(x => x.from <= d).sort((a, b) => a.from.localeCompare(b.from));
    return h.length ? h[h.length - 1].groupId : (e.groupHist && e.groupHist[0] ? e.groupHist[0].groupId : null);
  };
  const currentGroupId = e => groupOfEnrollment(e, '9999-12-31');
  const isEnrollmentActive = (e, d) => e.startDate <= d && (!e.endDate || e.endDate >= d);

  /* الحصص المحسوبة على الطالب في المادة لحد تاريخ معين (العادية والتعويضية، من غير الملغية والمؤجلة) */
  /* الساعة دلوقتي: الحصة بتتحسب "اتعملت" بس بعد معادها، مش من أول اليوم.
   * setNow(today, 'HH:MM') بيتنده من التطبيق؛ في الاختبارات من غيره اليوم كله بيتحسب زي الأول. */
  let NOW = null;
  function setNow(d, t) { NOW = d && t ? { d, t } : null; }
  const notYet = (o, upTo) => NOW && upTo === NOW.d && o.date === NOW.d && o.time > NOW.t;

  /* أسبوع الحصة (من السبت للجمعة) */
  const weekOf = d => { const x = parse(d); return addDays(d, -((x.getDay() + 1) % 7)); };
  /* صاحب الاشتراك (الطالب) — بكاش بسيط */
  let OWN = { arr: null, len: -1, map: new Map() };
  function ownerOf(st, e) {
    const build = () => { OWN = { arr: st.students, len: st.students.length, map: new Map() }; st.students.forEach(s => s.enrollments.forEach(x => OWN.map.set(x.id, s))); };
    if (OWN.arr !== st.students || OWN.len !== st.students.length) build();
    let s = OWN.map.get(e.id);
    if (!s || !s.enrollments.includes(e)) { build(); s = OWN.map.get(e.id); }
    return s || null;
  }
  /* ---------- النقل في نص الأسبوع ----------
   * لو الطالب اتنقل وكان ليه حصة في المجموعة القديمة وحصة في الجديدة في نفس الأسبوع (السبت→الجمعة)،
   * الاتنين بيتحسبوا حصة واحدة بس للأسبوع ده (ومفيش غياب عليه في التانية).
   * الحصة اللي بتتحسب: اللي حضرها (لو حضر واحدة منهم)، وإلا اللي متسجل فيها حاجة، وإلا القديمة.
   * بيرجع Map: مفتاح الحصة اللي مش هتتحسب → الحصة اللي اتحسبت بدالها. */
  function coveredMap(st, e, segs) {
    const out = new Map();
    if (!segs) segs = enrollmentSegments(st, e);
    if (segs.length < 2) return out;
    const s = ownerOf(st, e), sid = s ? s.id : null;
    for (let i = 1; i < segs.length; i++) {
      if (segs[i].groupId === segs[i - 1].groupId) continue;
      const A = segs[i - 1].list, B = segs[i].list;
      if (!A.length || !B.length) continue;
      const a = A[A.length - 1], b = B[0];
      if (weekOf(a.date) !== weekOf(b.date)) continue;
      const va = sid && (st.attendance[a.key] || {})[sid], vb = sid && (st.attendance[b.key] || {})[sid];
      const keepB = (vb === 'p' && va !== 'p') || (!va && vb);
      if (keepB) out.set(a.key, b); else out.set(b.key, a);
    }
    return out;
  }
  function enrollmentSegments(st, e, end) {
    end = end || (e.endDate || '9999-12-31');
    if (e.endDate && e.endDate < end) end = e.endDate;
    const hist = (e.groupHist || []).slice().sort((a, b) => a.from.localeCompare(b.from));
    const segs = [];
    hist.forEach((h, i) => {
      const from = i === 0 ? e.startDate : (h.from > e.startDate ? h.from : e.startDate);
      const to = i < hist.length - 1 ? addDays(hist[i + 1].from, -1) : end;
      const realTo = to < end ? to : end;
      const list = from <= realTo && realTo !== '9999-12-31' ? occurrences(st, h.groupId, from, realTo).filter(o => o.status === 'normal')
        : from <= realTo ? occurrences(st, h.groupId, from, addDays(today(), 120)).filter(o => o.status === 'normal') : [];
      segs.push({ groupId: h.groupId, from, to: realTo, list });
    });
    return segs;
  }
  /* all=true: كل حصص اليوم حتى اللي لسه مجاش معادها (لمعرفة رقم حصة معينة) */
  function enrollmentSessions(st, e, upTo, all) {
    const end = e.endDate && e.endDate < upTo ? e.endDate : upTo;
    if (e.startDate > end) return [];
    // نحسب التداخل على أسبوع النقل كامل (حتى لو الحصة التانية لسه جاية) علشان العدد ميتغيرش بعدين
    const segs = enrollmentSegments(st, e, addDays(end, 7) < (e.endDate || '9999-12-31') ? addDays(end, 7) : (e.endDate || addDays(end, 7)));
    const cov = coveredMap(st, e, segs);
    let out = [];
    segs.forEach(sg => { out = out.concat(sg.list.filter(o => o.date <= end)); });
    return out.filter(o => !cov.has(o.key) && (all || !notYet(o, upTo)));
  }
  /* الحصة دي اتحسبت للطالب في مجموعة تانية نفس الأسبوع؟ (للعرض في شاشة الحصة وملخص المجموعة) */
  function coveredBy(st, e, key) { const m = coveredMap(st, e); return m.get(key) || null; }

  /* ---------- الأسعار والعروض ---------- */
  /* تاريخ تسجيل الاشتراك في المادة (مش تاريخ أول حصة) */
  const regDate = (s, e) => e.registered || s.created || e.startDate;
  /* أول دورة بتتحسب من يوم التسجيل أو أول حصة، أيهما أقدم — علشان الطالب اللي دفع الباقة
   * يتحسبله كل المواد حتى لو مادة لسه حصتها الأولى مجتش */
  const firstChargeDate = (s, e) => { const r = regDate(s, e); return r < e.startDate ? r : e.startDate; };

  /* العرض بيتحدد بالمواد اللي الطالب مسجل فيها ومنسحبش منها — مش بالمواد اللي حصتها بدأت.
   * D = بداية الدورة. في أول دورة بنشوف المواد اللي اتسجلت معاها لحد يوم تسجيلها. */
  function priceFor(st, student, e, D) {
    const subj = SUBJ[e.subjectId];
    if (!subj) return { price: 0, bundle: false };
    const bundles = (st.settings.bundles || []).filter(b => b.subjectIds && b.subjectIds.length > 1 && b.subjectIds.includes(e.subjectId) && b.subjectIds.every(id => SUBJ[id]));
    if (bundles.length) {
      const r = regDate(student, e);
      const at = D < r ? r : D;
      const active = new Set(student.enrollments
        .filter(x => x.id === e.id || (regDate(student, x) <= at && (!x.endDate || x.endDate > at)))
        .map(x => x.subjectId));
      const ok = bundles.filter(b => b.subjectIds.every(id => active.has(id))).sort((a, b) => b.subjectIds.length - a.subjectIds.length)[0];
      if (ok) {
        // سعر العرض بيتقسم على المواد بأرقام صحيحة ومجموعها = سعر العرض بالظبط
        const n = ok.subjectIds.length, tot = Math.round(+ok.price || 0), base = Math.floor(tot / n), rem = tot - base * n;
        const idx = ok.subjectIds.slice().sort().indexOf(e.subjectId);
        return { price: base + (idx < rem ? 1 : 0), bundle: true, bundleId: ok.id };
      }
    }
    return { price: subj.price, bundle: false };
  }

  /* الاشتراك الشهري لمجموعة مواد (العروض اللي موادها كلها موجودة + سعر باقي المواد) */
  function monthlyTotal(st, grade, subjectIds) {
    const ids = subjectIds.filter(id => SUBJ[id]);
    const base = ids.reduce((a, id) => a + SUBJ[id].price, 0);
    if (!ids.length) return { total: 0, base: 0, offer: null };
    let left = new Set(ids), total = 0;
    const used = [];
    (st.settings.bundles || []).filter(b => b.subjectIds && b.subjectIds.length > 1 && b.subjectIds.every(id => SUBJ[id]))
      .sort((a, b) => b.subjectIds.length - a.subjectIds.length)
      .forEach(b => { if (b.subjectIds.every(id => left.has(id))) { used.push(b); total += +b.price || 0; b.subjectIds.forEach(id => left.delete(id)); } });
    left.forEach(id => { total += SUBJ[id].price; });
    const per = ids.length ? Math.round(total / ids.length) : 0;
    return { total, base, offer: used.length ? used.map(b => b.name).join(' + ') : null, per: used.length === 1 ? (+used[0].price || 0) / used[0].subjectIds.length : per };
  }

  /* ---------- الدورات (الشهور) والمستحقات ---------- */
  function enrollmentCharges(st, s, e, asOf) {
    const first = firstChargeDate(s, e);
    if (first > asOf) return [];
    const ses = enrollmentSessions(st, e, asOf);
    const n = ses.length;
    const ended = !!e.endDate && e.endDate <= asOf;
    const cycles = Math.max(1, Math.ceil(n / 4));
    const out = [];
    for (let k = 1; k <= cycles; k++) {
      const start = k === 1 ? first : ses[4 * (k - 1)].date;
      const { price, bundle, bundleId } = priceFor(st, s, e, start);
      const held = Math.max(0, Math.min(4, n - 4 * (k - 1)));
      let amount = price, partial = false;
      if (ended && k === cycles && held < 4) { amount = Math.round(price * held / 4); partial = true; }
      if (partial && amount <= 0) continue;
      out.push({
        id: e.id + '#' + k, studentId: s.id, enrollmentId: e.id, subjectId: e.subjectId,
        groupId: groupOfEnrollment(e, start), cycle: k, date: start, amount, price, held,
        latest: k === cycles && !ended, partial, bundle, bundleId: bundleId || null, ended
      });
    }
    return out;
  }

  /* ---------- العرض = مطالبة واحدة ----------
   * مواد العرض بيتحسبوا شهر بشهر كـ"فاتورة" واحدة بسعر العرض بدل مطالبة لكل مادة.
   * الشهر رقم j في العرض لكل مادة بيتجمع مع الشهر j للمواد التانية، وأول ما أي مادة تبدأ شهرها
   * الجديد في العرض، المطالبة بتنزل كاملة (المواد اللي لسه حصتها مجتش بتتحسب "pending"). */
  function buildBills(st, s, charges, asOf) {
    const series = new Map();                       // bundleId|enrollmentId -> عدد شهور العرض
    const bills = [];
    const byBundle = new Map();                     // bundleId -> [bill لكل شهر]
    const one = new Set((st.settings.bundles || []).filter(b => b.oneBill !== false).map(b => b.id));
    for (const c of charges) {
      if (!c.bundle || !c.bundleId || !one.has(c.bundleId)) { bills.push({ id: 's:' + c.id, kind: 'single', date: c.date, parts: [c], j: 0 }); continue; }
      const sk = c.bundleId + '|' + c.enrollmentId;
      const j = (series.get(sk) || 0) + 1;
      series.set(sk, j);
      c.bj = j;
      const arr = byBundle.get(c.bundleId) || []; byBundle.set(c.bundleId, arr);
      let b = arr[j - 1];
      if (!b) { b = arr[j - 1] = { id: 'b:' + s.id + ':' + c.bundleId + '#' + j, kind: 'bundle', bundleId: c.bundleId, date: c.date, parts: [], j }; bills.push(b); }
      b.parts.push(c);
      if (c.date < b.date) b.date = c.date;
    }
    byBundle.forEach((arr, bid) => {
      const B = (st.settings.bundles || []).find(x => x.id === bid);
      // آخر شهر في العرض: المواد اللي لسه شهرها مبدأش بتنزل معاه
      const last = arr[arr.length - 1];
      if (last && B) {
        for (const e of s.enrollments) {
          if (!B.subjectIds.includes(e.subjectId) || (e.endDate && e.endDate <= asOf) || firstChargeDate(s, e) > asOf) continue;
          if (last.parts.some(c => c.enrollmentId === e.id)) continue;
          if ((series.get(bid + '|' + e.id) || 0) !== last.j - 1) continue;
          const pr = priceFor(st, s, e, last.date);
          if (!pr.bundle || pr.bundleId !== bid) continue;
          const k = charges.filter(x => x.enrollmentId === e.id).length + 1;
          const c = { id: e.id + '#' + k, studentId: s.id, enrollmentId: e.id, subjectId: e.subjectId, groupId: currentGroupId(e), cycle: k, date: last.date,
            amount: pr.price, price: pr.price, held: 0, latest: true, partial: false, bundle: true, bundleId: bid, ended: false, pending: true, bj: last.j };
          last.parts.push(c);
          charges.push(c);
        }
      }
      for (const b of arr) {
        if (!b) continue;
        b.latest = b === last && b.parts.some(c => !c.ended);
        b.parts.forEach(c => { c.latest = b.latest; c.billId = b.id; });
        b.parts.sort((x, y) => x.subjectId.localeCompare(y.subjectId));
      }
    });
    for (const b of bills) {
      b.amount = b.parts.reduce((t, c) => t + c.amount, 0);
      if (b.kind === 'single') { b.latest = b.parts[0].latest; b.parts[0].billId = b.id; }
      b.held = Math.max(...b.parts.map(c => c.held));
      b.partial = b.parts.some(c => c.partial);
      b.cycle = b.kind === 'single' ? b.parts[0].cycle : b.j;
      b.subjectIds = b.parts.map(c => c.subjectId);
    }
    bills.sort((a, b) => a.date.localeCompare(b.date) || a.cycle - b.cycle || (a.subjectIds[0] || '').localeCompare(b.subjectIds[0] || ''));
    return bills;
  }
  function billLabel(b) {
    if (b.kind === 'bundle') return (BUNDLE_NAMES[b.bundleId] || 'العرض') + ' (' + b.parts.length + ' مواد)';
    return (SUBJ[b.subjectIds[0]] || {}).name || '—';
  }
  function billShort(b) {
    if (b.kind === 'bundle') return BUNDLE_NAMES[b.bundleId] || 'العرض';
    return (SUBJ[b.subjectIds[0]] || {}).short || '—';
  }

  function studentLedger(st, s, asOf) {
    asOf = asOf || today();
    const charges = s.enrollments.flatMap(e => enrollmentCharges(st, s, e, asOf));
    const bills = buildBills(st, s, charges, asOf);
    charges.sort((a, b) => a.date.localeCompare(b.date) || a.cycle - b.cycle || a.subjectId.localeCompare(b.subjectId));
    const pays = st.payments.filter(p => p.studentId === s.id).sort((a, b) => a.date.localeCompare(b.date));
    const paidSum = pays.reduce((t, p) => t + (+p.amount || 0), 0);
    let pool = paidSum;
    // الدفع بيتوزع على الفواتير من الأقدم للأحدث، وجوه فاتورة العرض بيتقسم على المواد بالنسبة
    for (const b of bills) {
      b.paid = Math.min(b.amount, pool); pool -= b.paid; b.due = b.amount - b.paid;
      let left = b.paid;
      b.parts.forEach((c, i) => {
        const share = i === b.parts.length - 1 ? left : Math.min(c.amount, Math.round(b.paid * c.amount / (b.amount || 1)));
        c.paid = Math.max(0, Math.min(c.amount, share)); left -= c.paid; c.due = c.amount - c.paid;
      });
      for (const c of b.parts) { if (left <= 0) break; const add = Math.min(left, c.due); c.paid += add; c.due -= add; left -= add; }
    }
    const total = charges.reduce((t, c) => t + c.amount, 0);
    const late = charges.filter(c => !c.latest).reduce((t, c) => t + c.due, 0);
    const current = charges.filter(c => c.latest).reduce((t, c) => t + c.due, 0);
    const balance = total - paidSum;
    let status = 'clear';
    if (late > 0) status = 'late'; else if (current > 0) status = 'current'; else if (balance < 0) status = 'credit';
    const partPaid = bills.some(b => b.paid > 0 && b.due > 0);
    return { student: s, charges, bills, payments: pays, total, paid: paidSum, balance, due: Math.max(0, balance), credit: Math.max(0, -balance), late, current, status, partPaid };
  }

  /* موقع الطالب في الدورة عند حصة معينة: "حصة 3 من 4" */
  function cyclePosition(st, e, date, all) {
    const ses = enrollmentSessions(st, e, date, all);
    const n = ses.length;
    if (!n) return { cycle: 1, pos: 0, n: 0 };
    return { cycle: Math.ceil(n / 4), pos: ((n - 1) % 4) + 1, n };
  }

  /* ---------- حساب شامل (يتعمل مرة واحدة بعد أي تعديل) ---------- */
  function computeAll(st, asOf) {
    asOf = asOf || today();
    const ledgers = new Map();
    const charges = [];
    for (const s of st.students) {
      const L = studentLedger(st, s, asOf);
      ledgers.set(s.id, L);
      charges.push(...L.charges);
    }
    return { asOf, ledgers, charges };
  }

  function periodSummary(st, C, from, to) {
    const inP = C.charges.filter(c => c.date >= from && c.date <= to);
    const due = inP.reduce((t, c) => t + c.amount, 0);
    const paid = inP.reduce((t, c) => t + c.paid, 0);
    const prior = C.charges.filter(c => c.date < from).reduce((t, c) => t + c.due, 0);
    const cash = st.payments.filter(p => p.date >= from && p.date <= to && p.kind !== 'discount').reduce((t, p) => t + (+p.amount || 0), 0);
    const discount = st.payments.filter(p => p.date >= from && p.date <= to && p.kind === 'discount').reduce((t, p) => t + (+p.amount || 0), 0);
    const byMethod = { cash: 0, instapay: 0, wallet: 0 };
    st.payments.forEach(p => { if (p.date >= from && p.date <= to && p.kind !== 'discount') byMethod[payMethod(p)] += (+p.amount || 0); });
    return { due, paid, remaining: due - paid, prior, cash, discount, byMethod, pct: due ? Math.round(paid / due * 100) : 100 };
  }

  /* مستحقات كل مجموعة: مين عليه في الشهر الحالي ومين عليه شهر وبدأ التاني */
  function groupDues(st, C, gid, from, to) {
    const rows = new Map();
    let due = 0, paid = 0;
    for (const c of C.charges) {
      if (c.groupId !== gid) continue;
      const inPeriod = !from || (c.date >= from && c.date <= to);
      if (inPeriod) { due += c.amount; paid += c.paid; }
      if (c.due <= 0) continue;
      if (from && c.date > to) continue;
      const r = rows.get(c.studentId) || { studentId: c.studentId, late: 0, current: 0, items: [] };
      if (c.latest) r.current += c.due; else r.late += c.due;
      r.items.push(c);
      rows.set(c.studentId, r);
    }
    const list = [...rows.values()].map(r => ({ ...r, total: r.late + r.current }));
    return {
      due, paid, remaining: due - paid,
      late: list.filter(r => r.late > 0).sort((a, b) => b.total - a.total),
      current: list.filter(r => r.late === 0 && r.current > 0).sort((a, b) => b.total - a.total),
      owed: list.reduce((t, r) => t + r.total, 0)
    };
  }

  function studentsInSession(st, sess) {
    const res = [];
    for (const s of st.students) {
      for (const e of s.enrollments) {
        if (groupOfEnrollment(e, sess.date) === sess.groupId && isEnrollmentActive(e, sess.date)) { res.push({ student: s, enrollment: e }); break; }
      }
    }
    return res.sort((a, b) => a.student.name.localeCompare(b.student.name, 'ar'));
  }

  function sessionsOnDay(st, d) {
    return st.groups.flatMap(g => occurrences(st, g.id, d, d)).sort((a, b) => a.time.localeCompare(b.time));
  }

  /* ---------- مشروع التخرج ---------- */
  function projectStudents(st, item) {
    const ids = item.groupIds && item.groupIds.length ? item.groupIds : st.groups.filter(g => isProject(g.subjectId)).map(g => g.id);
    const out = [];
    const d = today();
    for (const s of st.students) {
      if (!s.enrollments.some(x => isProject(x.subjectId))) continue;
      const e = s.enrollments.find(x => isProject(x.subjectId) && (!x.endDate || x.endDate >= (item.created || d)));
      if (!e) continue;
      const gid = currentGroupId(e);
      if (!ids.includes(gid)) continue;
      const pay = st.projectPays[item.id + '|' + s.id];
      const paid = pay ? +pay.amount || 0 : 0;
      out.push({ student: s, groupId: gid, paid, done: paid >= item.price, date: pay ? pay.date : null });
    }
    return out.sort((a, b) => a.student.name.localeCompare(b.student.name, 'ar'));
  }

  /* ---------- مشروع التخرج: خصم الغياب وتقييم الأسئلة ---------- */
  const PROJ_DEFAULT = { steps: [5, 10, 15, 20], forgive: true, lateDays: 7, lateWeek: 25, lateAfter: 50, maxQ: 10, total: 100 };
  const projRules = st => Object.assign({}, PROJ_DEFAULT, (st.settings && st.settings.project) || {});
  const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const round2 = n => Math.round(n * 100) / 100;

  /* خصم الشهر: أول غياب 5، التاني 10، التالت 15، الرابع 20 (تراكمي).
   * لو غاب مرة واحدة بس في الشهر → سماح ومفيش خصم. أكتر من مرة → الخصم كامل من أول غياب. */
  function absenceDeduction(st, abs) {
    const R = projRules(st);
    if (abs <= 0 || (R.forgive && abs === 1)) return 0;
    let t = 0;
    for (let i = 0; i < abs; i++) t += +R.steps[Math.min(i, R.steps.length - 1)] || 0;
    return t;
  }
  /* شهور الطالب في مشروع التخرج: كل ٤ حصص محسوبة = شهر، بنفس دورة الحساب */
  function projectCycles(st, s, asOf) {
    asOf = asOf || today();
    const R = projRules(st);
    const out = [];
    s.enrollments.filter(e => isProject(e.subjectId)).sort((a, b) => a.startDate.localeCompare(b.startDate)).forEach(e => {
      const all = enrollmentSessions(st, e, addDays(asOf, 70));
      const ended = !!e.endDate && e.endDate <= asOf;
      for (let i = 0; i < all.length; i += 4) {
        const ses = all.slice(i, i + 4);
        if (ses[0].date > asOf) break;
        const items = ses.map(o => {
          const v = (st.attendance[o.key] || {})[s.id];
          const mark = o.date > asOf ? 'future' : v === 'a' ? 'a' : v === 'p' ? 'p' : 'none';
          return { key: o.key, date: o.date, time: o.time, type: o.type, mark };
        });
        const abs = items.filter(x => x.mark === 'a').length;
        const complete = (ses.length === 4 && ses[3].date <= asOf) || (ended && items.every(x => x.mark !== 'future'));
        out.push({
          enrollmentId: e.id, groupId: groupOfEnrollment(e, ses[0].date), from: ses[0].date, to: ses[ses.length - 1].date,
          items, abs, pres: items.filter(x => x.mark === 'p').length, none: items.filter(x => x.mark === 'none').length,
          deduction: absenceDeduction(st, abs), forgiven: R.forgive && abs === 1, complete
        });
      }
    });
    out.forEach((c, i) => { c.n = i + 1; });
    return out;
  }
  /* طلاب الصف التالت في مجموعات معينة (أو الكل) */
  function projectRoster(st, groupIds, since) {
    const ids = groupIds && groupIds.length ? groupIds : st.groups.filter(g => isProject(g.subjectId)).map(g => g.id);
    const out = [];
    for (const s of st.students) {
      if (!s.enrollments.some(x => isProject(x.subjectId))) continue;
      const e = s.enrollments.filter(x => isProject(x.subjectId) && (!x.endDate || x.endDate >= (since || today()))).pop();
      if (!e) continue;
      const gid = currentGroupId(e);
      if (ids.includes(gid)) out.push({ student: s, groupId: gid });
    }
    return out.sort((a, b) => a.student.name.localeCompare(b.student.name, 'ar'));
  }
  /* مواعيد التأخير ونسب الخصم لكل سؤال:
   * q.tiers = [{until:'YYYY-MM-DD', pct}] بالترتيب، و q.after = نسبة الخصم بعد آخر ميعاد.
   * لو السؤال قديم ومفيهوش tiers بنستخدم القاعدة العامة (لحد X أيام −٪، بعد كده −٪). */
  function questionTiers(st, q) {
    const R = projRules(st);
    if (Array.isArray(q.tiers) && q.tiers.length) {
      const tiers = q.tiers.filter(t => t && t.until).map(t => ({ until: t.until, pct: Math.max(0, Math.min(100, +t.pct || 0)) })).sort((a, b) => a.until.localeCompare(b.until));
      return { tiers, after: Math.max(0, Math.min(100, q.after == null ? R.lateAfter : +q.after)) };
    }
    if (!q.due) return { tiers: [], after: 0 };
    return { tiers: [{ until: addDays(q.due, R.lateDays), pct: R.lateWeek }], after: R.lateAfter };
  }
  /* درجة السؤال بعد خصم التأخير: في الميعاد كاملة، وبعده حسب مواعيد ونسب السؤال */
  function questionResult(st, q, rec) {
    if (!rec || rec.raw == null || rec.raw === '') return null;
    const R = projRules(st);
    const max = +q.max || R.maxQ;
    const raw = Math.max(0, Math.min(max, +rec.raw));
    const late = q.due ? Math.max(0, diffDays(q.due, rec.date)) : 0;
    let pct = 0, tier = 0;
    if (late > 0) {
      const T = questionTiers(st, q);
      const i = T.tiers.findIndex(t => rec.date <= t.until);
      if (i >= 0) { pct = T.tiers[i].pct; tier = i + 1; } else { pct = T.after; tier = T.tiers.length + 1; }
    }
    return { raw, max, date: rec.date, late, pct, tier, minus: round2(raw * pct / 100), final: round2(raw * (1 - pct / 100)) };
  }
  function studentQuestions(st, s) {
    return (st.questions || []).map(q => {
      const inIt = projectRoster(st, q.groupIds, q.created).some(x => x.student.id === s.id);
      return { q, inIt, res: questionResult(st, q, (st.qgrades || {})[q.id + '|' + s.id]) };
    }).filter(x => x.inIt || x.res);
  }

  /* ---------- درجات مشروع التخرج من ١٠٠ ----------
   * الدرجة = مجموع درجات الأسئلة بعد خصم التأخير − خصم الغياب كل شهر (حسب نسب الغياب في الإعدادات).
   * كل سؤال بيتحسب في الشهر اللي ميعاد تسليمه جواه (الشهر = ٤ حصص محسوبة). */
  function projectReport(st, s, asOf) {
    asOf = asOf || today();
    const R = projRules(st);
    const cy = projectCycles(st, s, asOf);
    const qs = studentQuestions(st, s).filter(x => x.inIt || x.res);
    const months = cy.map((c, i) => ({ n: c.n, from: c.from, to: c.to, upTo: cy[i + 1] ? cy[i + 1].from : null, cycle: c, abs: c.abs, deduction: c.deduction, forgiven: c.forgiven, complete: c.complete, qs: [] }));
    if (!months.length && qs.length) months.push({ n: 1, from: null, to: null, upTo: null, cycle: null, abs: 0, deduction: 0, forgiven: false, complete: false, qs: [] });
    for (const x of qs) {
      const d = x.q.due || '';
      let m = months.find(m => (!m.upTo || d < m.upTo));
      if (!m) m = months[months.length - 1];
      if (m) m.qs.push(x);
    }
    let lost = 0;
    months.forEach(m => {
      m.attLost = m.deduction;
      lost += m.attLost;
      m.qGot = round2(m.qs.reduce((a, x) => a + (x.res ? x.res.final : 0), 0));
      m.qMax = m.qs.reduce((a, x) => a + (+x.q.max || R.maxQ), 0);
      m.qMissing = m.qs.filter(x => !x.res).length;
      m.qLateMinus = round2(m.qs.reduce((a, x) => a + (x.res ? x.res.minus : 0), 0));
      m.lostAll = round2(m.attLost + m.qLateMinus);
    });
    const qMax = qs.reduce((a, x) => a + (+x.q.max || R.maxQ), 0);
    const qGot = round2(qs.reduce((a, x) => a + (x.res ? x.res.final : 0), 0));
    return { months, qs, attLost: lost, qMax, qGot, total: round2(Math.max(0, qGot - lost)), outOf: qMax, target: R.total || 100 };
  }
  /* مجموع درجات كل الأسئلة المقررة على مجموعة (أو الكل)، علشان نتأكد إنه ١٠٠ */
  function projectPlan(st, gid) {
    const R = projRules(st);
    const qs = (st.questions || []).filter(q => !gid || !q.groupIds || !q.groupIds.length || q.groupIds.includes(gid));
    const qMax = qs.reduce((a, q) => a + (+q.max || R.maxQ), 0);
    return { qs: qs.length, qMax, sum: qMax, target: R.total || 100 };
  }

  /* ---------- شهور المجموعة (كل ٤ حصص محسوبة = شهر) ----------
   * الشهر بيبدأ من أول حصة لأول طالب في المجموعة، والحصص الملغية والمؤجلة مش بتتحسب */
  function groupAnchor(st, gid) {
    let a = null;
    for (const s of st.students) for (const e of s.enrollments) {
      const h = (e.groupHist || []).slice().sort((x, y) => x.from.localeCompare(y.from));
      h.forEach((x, i) => {
        if (x.groupId !== gid) return;
        const f = i === 0 || x.from < e.startDate ? e.startDate : x.from;
        if (e.endDate && f > e.endDate) return;
        if (!a || f < a) a = f;
      });
    }
    return a;
  }
  /* nowT (اختياري "HH:MM") علشان الحصة اللي النهارده متتحسبش خلصت قبل معادها */
  function groupCycles(st, gid, asOf, nowT) {
    asOf = asOf || today();
    const a = groupAnchor(st, gid);
    if (!a) return [];
    const all = occurrences(st, gid, a, addDays(asOf, 70)).filter(o => o.status === 'normal');
    const done = o => o.date < asOf || (o.date === asOf && (!nowT || o.time <= nowT));
    const out = [];
    for (let i = 0; i < all.length; i += 4) {
      const ses = all.slice(i, i + 4);
      if (ses[0].date > asOf) break;
      const last = ses[ses.length - 1];
      out.push({ n: i / 4 + 1, sessions: ses, from: ses[0].date, to: last.date, held: ses.filter(done).length, complete: ses.length === 4 && done(last) });
    }
    return out;
  }
  /* اشتراك الطالب اللي كان في المجموعة يوم الحصة */
  const enrollmentInGroup = (s, gid, d) => s.enrollments.find(e => groupOfEnrollment(e, d) === gid && isEnrollmentActive(e, d)) || null;

  /* ملخص شهر المجموعة: كل طالب وحضوره وغيابه في الـ٤ حصص، وعدد حصصه الكلي */
  function groupCycleSummary(st, gid, cyc, asOf, nowT) {
    asOf = asOf || today();
    const g = groupById(st, gid);
    const done = o => o.date < asOf || (o.date === asOf && (!nowT || o.time <= nowT));
    const members = new Map();
    cyc.sessions.forEach(o => studentsInSession(st, o).forEach(x => { if (!members.has(x.student.id)) members.set(x.student.id, x); }));
    const rows = [...members.values()].map(({ student: s, enrollment: e0 }) => {
      const items = cyc.sessions.map(o => {
        const e = enrollmentInGroup(s, gid, o.date);
        const v = (st.attendance[o.key] || {})[s.id];
        const cov = e && (e.groupHist || []).length > 1 && coveredBy(st, e, o.key);
        const mark = !e ? 'out' : cov ? 'cov' : !done(o) ? 'future' : v === 'p' ? 'p' : v === 'a' ? 'a' : 'none';
        return { key: o.key, date: o.date, time: o.time, type: o.type, mark };
      });
      const e = cyc.sessions.map(o => enrollmentInGroup(s, gid, o.date)).filter(Boolean).pop() || e0;
      const ref = cyc.to < asOf ? cyc.to : asOf;
      const pos = cyclePosition(st, e, ref);
      let tp = 0, ta = 0;
      enrollmentSessions(st, e, asOf).forEach(o => { const v = (st.attendance[o.key] || {})[s.id]; if (v === 'p') tp++; else if (v === 'a') ta++; });
      // نقل من / لمجموعة تانية جوه الشهر ده
      const hist = (e.groupHist || []).slice().sort((x, y) => x.from.localeCompare(y.from));
      const moves = [];
      hist.forEach((h, i) => {
        if (i === 0) return;
        if (h.from < cyc.from || h.from > addDays(cyc.to, 0)) return;
        const prev = hist[i - 1].groupId;
        if (h.groupId === gid && prev !== gid) moves.push({ kind: 'in', date: h.from, other: prev });
        else if (prev === gid && h.groupId !== gid) moves.push({ kind: 'out', date: h.from, other: h.groupId });
      });
      if (e.endDate && e.endDate >= cyc.from && e.endDate <= cyc.to) moves.push({ kind: 'left', date: e.endDate });
      return {
        student: s, enrollment: e, items, moves,
        pres: items.filter(x => x.mark === 'p').length, abs: items.filter(x => x.mark === 'a').length,
        none: items.filter(x => x.mark === 'none').length, total: pos.n, pos, allPres: tp, allAbs: ta,
        stillHere: !!enrollmentInGroup(s, gid, cyc.to)
      };
    }).sort((a, b) => a.student.name.localeCompare(b.student.name, 'ar'));
    const P = rows.reduce((t, r) => t + r.pres, 0), A = rows.reduce((t, r) => t + r.abs, 0);
    return { group: g, cycle: cyc, rows, pres: P, abs: A, rate: P + A ? Math.round(P / (P + A) * 100) : null, unrecorded: rows.reduce((t, r) => t + r.none, 0) };
  }

  /* ---------- حضور وغياب المجموعة في فترة (شهر / ترم / سنة) ----------
   * كل الحصص العادية والتعويضية في الفترة، والطالب بيتحسب في الحصص اللي كان فيها في المجموعة بس
   * (لو اتنقل أو انسحب أو اشترك في النص). الملغية والمؤجلة بتظهر لوحدها ومش بتتحسب. */
  function groupAttendance(st, gid, from, to, asOf, nowT) {
    asOf = asOf || today();
    const occ = occurrences(st, gid, from, to);
    // الحصص اللي كان فيها طلاب في المجموعة بس (مش حصص قبل ما حد يشترك)
    const ses = occ.filter(o => o.status === 'normal' && studentsInSession(st, o).length);
    const off = occ.filter(o => o.status !== 'normal');
    const done = o => o.date < asOf || (o.date === asOf && (!nowT || o.time <= nowT));
    const held = ses.filter(done);
    const months = [];
    ses.forEach(o => { const m = monthStart(o.date); if (!months.includes(m)) months.push(m); });
    const members = new Map();
    ses.forEach(o => studentsInSession(st, o).forEach(x => { if (!members.has(x.student.id)) members.set(x.student.id, x.student); }));
    const rows = [...members.values()].map(s => {
      const items = ses.map(o => {
        const eG = enrollmentInGroup(s, gid, o.date), inG = !!eG;
        const v = (st.attendance[o.key] || {})[s.id];
        const cov = inG && (eG.groupHist || []).length > 1 && coveredBy(st, eG, o.key);
        const mark = !inG ? 'out' : cov ? 'cov' : !done(o) ? 'future' : v === 'p' ? 'p' : v === 'a' ? 'a' : 'none';
        return { key: o.key, date: o.date, time: o.time, type: o.type, mark };
      });
      const byMonth = months.map(m => {
        const it = items.filter(x => monthStart(x.date) === m);
        return { m, pres: it.filter(x => x.mark === 'p').length, abs: it.filter(x => x.mark === 'a').length, none: it.filter(x => x.mark === 'none').length, inG: it.some(x => x.mark !== 'out') };
      });
      const pres = items.filter(x => x.mark === 'p').length, abs = items.filter(x => x.mark === 'a').length;
      const none = items.filter(x => x.mark === 'none').length;
      return { student: s, items, byMonth, pres, abs, none, counted: pres + abs + none, rate: pres + abs ? Math.round(pres / (pres + abs) * 100) : null, here: !!enrollmentInGroup(s, gid, to < asOf ? to : asOf) };
    }).sort((a, b) => a.student.name.localeCompare(b.student.name, 'ar'));
    const P = rows.reduce((t, r) => t + r.pres, 0), A = rows.reduce((t, r) => t + r.abs, 0);
    return { group: groupById(st, gid), from, to, sessions: ses, held: held.length, off, months, rows, pres: P, abs: A,
      none: rows.reduce((t, r) => t + r.none, 0), rate: P + A ? Math.round(P / (P + A) * 100) : null };
  }

  /* ---------- نقل طالب من مجموعة لمجموعة تانية لنفس المادة ----------
   * الحضور والغياب متخزنين بالحصة، وعدد الحصص بيتحسب على كل المجموعات اللي الطالب كان فيها،
   * فالنقل بيضيف بس سطر في groupHist: من التاريخ ده الطالب في المجموعة الجديدة. */
  function transferPreview(st, s, e, toGid, from) {
    const start = from < e.startDate ? e.startDate : from;
    const oldGid = groupOfEnrollment(e, start);
    const lost = [];
    // حصص في المجموعة القديمة من تاريخ النقل ومتسجل فيها غياب الطالب ده → مش هتتحسب بعد النقل
    const hist = (e.groupHist || []).slice().sort((x, y) => x.from.localeCompare(y.from));
    hist.forEach((h, i) => {
      if (h.groupId === toGid) return;
      const hFrom = i === 0 || h.from < e.startDate ? e.startDate : h.from;
      const hTo = i < hist.length - 1 ? addDays(hist[i + 1].from, -1) : (e.endDate || '9999-12-31');
      const a = hFrom > start ? hFrom : start;
      const b = hTo < today() ? hTo : today();
      if (a > b) return;
      occurrences(st, h.groupId, a, b).forEach(o => { const v = (st.attendance[o.key] || {})[s.id]; if (o.status === 'normal' && v) lost.push({ o, v }); });
    });
    const before = enrollmentSessions(st, e, addDays(start, -1));
    return { start, oldGid, lost, counted: before.length, pos: before.length ? ((before.length - 1) % 4) + 1 : 0, cycle: Math.max(1, Math.ceil(before.length / 4)) };
  }
  /* تطبيق النقل على اشتراك (بيعدّل groupHist بس — الحضور والغياب متخزنين بالحصة ومبيتمسحوش) */
  function applyTransfer(e, toGid, from) {
    const start = from < e.startDate ? e.startDate : from;
    const hist = (e.groupHist || []).slice().sort((x, y) => x.from.localeCompare(y.from)).filter(h => h.from < start);
    if (!hist.length || start <= e.startDate) e.groupHist = [{ from: e.startDate, groupId: toGid }];
    else {
      if (hist[hist.length - 1].groupId !== toGid) hist.push({ from: start, groupId: toGid });
      e.groupHist = hist;
    }
    return e;
  }
  function transferEnrollment(st, studentId, enrollmentId, toGid, from) {
    const s = st.students.find(x => x.id === studentId);
    const e = s && s.enrollments.find(x => x.id === enrollmentId);
    const g = groupById(st, toGid);
    if (!e || !g) throw new Error('بيانات النقل ناقصة');
    if (g.subjectId !== e.subjectId) throw new Error('لازم المجموعة الجديدة تكون لنفس المادة');
    return applyTransfer(e, toGid, from);
  }
  /* لو الطالب حضر في المجموعة القديمة نفس أسبوع أول حصة في الجديدة → الأسبوع بيتحسب حصة واحدة */
  function transferWeekMerge(st, s, e, toGid, from) {
    const tmp = JSON.parse(JSON.stringify(e));
    applyTransfer(tmp, toGid, from);
    const tmpSt = Object.assign({}, st, { students: st.students.map(x => x.id === s.id ? Object.assign({}, x, { enrollments: x.enrollments.map(y => y.id === e.id ? tmp : y) }) : x) });
    const m = coveredMap(tmpSt, tmp);
    const out = [];
    m.forEach((kept, key) => { const dropped = sessionByKey(st, key); if (dropped) out.push({ kept, dropped, keptMark: (st.attendance[kept.key] || {})[s.id] || null }); });
    return out;
  }

  /* ---------- تعديل تاريخ الالتحاق (أول حصة) ----------
   * لو التاريخ اتسجل غلط، الحصص اللي قبله مش هتتحسب (والحضور المتسجل فيها بيفضل محفوظ، مش بيتمسح)،
   * ولو اتغير لتاريخ أقدم الحصص اللي قبل كده بتتحسب عليه. المجموعة اللي كان فيها في التاريخ الجديد بتفضل زي ما هي. */
  function applyStartDate(e, ns) {
    const hist = (e.groupHist || []).slice().sort((a, b) => a.from.localeCompare(b.from));
    if (!hist.length) return e;
    if (ns <= e.startDate) { hist[0] = Object.assign({}, hist[0], { from: ns }); e.groupHist = hist; }
    else {
      const g0 = groupOfEnrollment(e, ns);
      e.groupHist = [{ from: ns, groupId: g0 }].concat(hist.filter(h => h.from > ns));
    }
    e.startDate = ns;
    // تاريخ التسجيل (registered) مبيتغيرش: بيحدد عروض الصف الأول/التاني، وأول شهر بيبدأ من الأقدم فيهم
    return e;
  }
  function startDatePreview(st, s, changes, asOf) {
    asOf = asOf || today();
    const clone = JSON.parse(JSON.stringify(s));
    const rows = [];
    for (const { enrollmentId, date } of changes) {
      const e0 = s.enrollments.find(x => x.id === enrollmentId), e1 = clone.enrollments.find(x => x.id === enrollmentId);
      if (!e0 || !e1 || !date || date === e0.startDate) continue;
      if (e0.endDate && date > e0.endDate) { rows.push({ e: e0, error: 'التاريخ بعد ما الطالب انسحب من المادة' }); continue; }
      applyStartDate(e1, date);
      rows.push({ e: e0, e1, from: e0.startDate, to: date });
    }
    const st2 = Object.assign({}, st, { students: st.students.map(x => x.id === s.id ? clone : x) });
    rows.forEach(r => {
      if (r.error) return;
      const A = enrollmentSessions(st, r.e, asOf), B = enrollmentSessions(st2, r.e1, asOf);
      const bKeys = new Set(B.map(o => o.key)), aKeys = new Set(A.map(o => o.key));
      const att = o => (st.attendance[o.key] || {})[s.id];
      r.before = A.length; r.after = B.length;
      r.removed = A.filter(o => !bKeys.has(o.key));
      r.removedMarked = r.removed.filter(att);
      r.added = B.filter(o => !aKeys.has(o.key));
      r.cycBefore = A.length ? Math.ceil(A.length / 4) : 0; r.cycAfter = B.length ? Math.ceil(B.length / 4) : 0;
      const pa = A.length ? ((A.length - 1) % 4) + 1 : 0, pb = B.length ? ((B.length - 1) % 4) + 1 : 0;
      r.posBefore = pa; r.posAfter = pb;
    });
    const L0 = studentLedger(st, s, asOf), L1 = studentLedger(st2, clone, asOf);
    return { rows, clone, before: { total: L0.total, due: L0.due, credit: L0.credit }, after: { total: L1.total, due: L1.due, credit: L1.credit } };
  }
  function changeStartDates(st, sid, changes) {
    const s = st.students.find(x => x.id === sid);
    if (!s) throw new Error('الطالب مش موجود');
    for (const { enrollmentId, date } of changes) {
      const e = s.enrollments.find(x => x.id === enrollmentId);
      if (!e || !date || date === e.startDate) continue;
      if (e.endDate && date > e.endDate) throw new Error('التاريخ بعد الانسحاب');
      applyStartDate(e, date);
    }
    return s;
  }

  /* ---------- فحص الحساب والبيانات ----------
   * بيدوّر على أي حاجة ممكن تبوّظ الحساب: مجموعة اتمسحت، تاريخ التحاق غريب، دفعة غلط، حضور متسجل لطالب مش في الحصة… */
  function auditData(st, asOf) {
    asOf = asOf || today();
    const out = [];
    const add = (level, title, detail, studentId) => out.push({ level, title, detail, studentId: studentId || null });
    const term = termOf(st, asOf);
    for (const s of st.students) {
      for (const e of s.enrollments) {
        const sub = SUBJ[e.subjectId], name = sub ? sub.name : e.subjectId;
        (e.groupHist || []).forEach(h => { if (!groupById(st, h.groupId)) add('err', s.name + ': مجموعة ممسوحة', name + ' — الطالب كان في مجموعة مش موجودة، حصصه في الفترة دي مش بتتحسب. انقله لمجموعة موجودة.', s.id); });
        if (!e.groupHist || !e.groupHist.length) add('err', s.name + ': مادة من غير مجموعة', name, s.id);
        if (e.endDate && e.endDate < e.startDate) add('err', s.name + ': تاريخ انسحاب قبل الالتحاق', name, s.id);
        if (!e.endDate && e.startDate > addDays(asOf, 45)) add('warn', s.name + ': تاريخ التحاق بعيد', name + ' — يبدأ ' + e.startDate + '، اتأكد إنه مش غلط', s.id);
        if (term && e.startDate < term.start && !e.endDate) add('warn', s.name + ': تاريخ التحاق قبل بداية الترم', name + ' — ' + e.startDate + ' (الترم بيبدأ ' + term.start + ')', s.id);
        if (!e.endDate && e.startDate <= asOf) {
          const g = groupById(st, groupOfEnrollment(e, e.startDate));
          if (g && !occurrences(st, g.id, e.startDate, e.startDate).length) {
            const first = enrollmentSessions(st, e, addDays(e.startDate, 14), true)[0];
            if (first && diffDays(e.startDate, first.date) > 6) add('warn', s.name + ': تاريخ الالتحاق مش يوم حصة', name + ' — أول حصة اتحسبت ' + first.date, s.id);
          }
        }
      }
      const pays = st.payments.filter(p => p.studentId === s.id);
      pays.forEach(p => { if (!(+p.amount > 0)) add('err', s.name + ': دفعة بمبلغ غلط', (p.amount || 0) + ' ج بتاريخ ' + p.date, s.id); });
      pays.forEach(p => { if (p.date > asOf) add('warn', s.name + ': دفعة بتاريخ جاي', p.amount + ' ج بتاريخ ' + p.date, s.id); });
      const dupDay = new Map();
      pays.forEach(p => { const k = p.date + '|' + p.amount; dupDay.set(k, (dupDay.get(k) || 0) + 1); });
      dupDay.forEach((n, k) => { if (n > 1) add('warn', s.name + ': دفعة متكررة', n + ' دفعات بنفس المبلغ في نفس اليوم (' + k.replace('|', ' · ') + ' ج) — اتأكد إنها مش متسجلة مرتين', s.id); });
    }
    // مجموعة فاضية على مادة ومفيش مجموعة تانية لمادة أختها → ممكن تكون اتعملت على المادة الغلط
    st.groups.forEach(g => {
      const used = st.students.some(s => s.enrollments.some(e => (e.groupHist || []).some(h => h.groupId === g.id)));
      if (!used && SUBJ[g.subjectId]) add('info', 'مجموعة فاضية: ' + SUBJ[g.subjectId].name + ' · ' + groupLabel(st, g), 'مفيهاش طلاب. لو المفروض تكون لمادة تانية، غيّر مادتها من تعديل المجموعة (علشان تظهر في النقل).');
    });
    const ids = new Set(st.students.map(s => s.id));
    const orphanPays = st.payments.filter(p => !ids.has(p.studentId));
    if (orphanPays.length) add('warn', orphanPays.length + ' دفعة لطلاب ممسوحين', 'مش داخلة في أي حساب');
    // حضور متسجل لطالب في حصة هو مش فيها (بعد نقل أو تعديل تاريخ) — محفوظ بس مش محسوب
    let stray = 0; const strayBy = new Map();
    for (const key of Object.keys(st.attendance)) {
      const marks = st.attendance[key] || {}; const sids = Object.keys(marks); if (!sids.length) continue;
      const o = sessionByKey(st, key); if (!o || o.status !== 'normal') continue;
      const inS = new Set(studentsInSession(st, o).map(x => x.student.id));
      sids.forEach(id => { if (!inS.has(id) && ids.has(id)) { stray++; strayBy.set(id, (strayBy.get(id) || 0) + 1); } });
    }
    strayBy.forEach((n, id) => { const s = st.students.find(x => x.id === id); add('info', s.name + ': ' + n + ' تسجيل حضور مش محسوب', 'متسجل في حصص الطالب مكانش فيها (قبل التحاقه أو في مجموعة اتنقل منها). محفوظ ومش داخل في الحساب.', id); });
    const order = { err: 0, warn: 1, info: 2 };
    return out.sort((a, b) => order[a.level] - order[b.level]);
  }

  /* ---------- الغياب الناقص ----------
   * كل حصة اتعملت (من تاريخ أول حصة لكل طالب لحد دلوقتي) والطالب كان فيها ومتسجلش له حضور ولا غياب */
  function missingAttendance(st, asOf) {
    asOf = asOf || today();
    const by = new Map();
    for (const s of st.students) for (const e of s.enrollments) {
      for (const o of enrollmentSessions(st, e, asOf)) {
        if ((st.attendance[o.key] || {})[s.id]) continue;
        let r = by.get(o.key);
        if (!r) { r = { o, students: [] }; by.set(o.key, r); }
        if (!r.students.some(x => x.id === s.id)) r.students.push(s);
      }
    }
    const list = [...by.values()].sort((a, b) => (b.o.date + b.o.time).localeCompare(a.o.date + a.o.time));
    return { sessions: list, count: list.reduce((t, r) => t + r.students.length, 0) };
  }

  /* ---------- مكان الطالب في شهره + فلوس الشهر (لمادة واحدة) ----------
   * stage: 'new' لسه مبدأش · 'left3' بدأ الشهر (فاضله ٣) · 'left2' · 'left1' · 'done' خلص الـ٤ والجاية شهر جديد */
  function monthStatus(st, s, e, L, asOf) {
    asOf = asOf || today();
    const done = enrollmentSessions(st, e, asOf);
    const n = done.length;
    const doneKeys = new Set(done.map(o => o.key));
    const upcoming = (e.endDate && e.endDate <= asOf) ? [] : enrollmentSessions(st, e, addDays(asOf, 70), true).filter(o => !doneKeys.has(o.key));
    const cycle = n ? Math.ceil(n / 4) : 0;
    const pos = n ? ((n - 1) % 4) + 1 : 0;
    const left = n ? 4 - pos : 4;
    const stage = !n ? 'new' : left === 0 ? 'done' : 'left' + left;
    const mark = o => { const v = (st.attendance[o.key] || {})[s.id]; return v === 'p' ? 'p' : v === 'a' ? 'a' : 'none'; };
    const cur = n ? done.slice(n - pos).map(o => ({ date: o.date, key: o.key, mark: mark(o) })) : [];
    const coming = upcoming.slice(0, left || 4).map(o => ({ date: o.date, key: o.key, mark: 'future' }));
    const ch = (L ? L.charges : []).filter(c => c.enrollmentId === e.id);
    const last = ch[ch.length - 1] || null;
    const oldDue = ch.slice(0, -1).reduce((t, c) => t + c.due, 0);
    const curDue = last ? last.due : 0, curPaid = last ? last.paid : 0, curAmount = last ? last.amount : 0;
    const pay = !last ? 'none' : curDue <= 0 ? 'paid' : curPaid > 0 ? 'partial' : 'unpaid';
    // عدد الشهور اللي عليه فيها فلوس (لتلوين الصف: ٠ أخضر · ١ أصفر · أكتر أحمر)
    const owedMonths = ch.filter(c => c.due > 0).length;
    const tone = !last ? '' : owedMonths === 0 ? 'paid' : owedMonths === 1 ? 'one' : 'many';
    return { n, cycle, pos, left, stage, cur, coming, next: upcoming[0] ? upcoming[0].date : null,
      nextMonthAt: stage === 'done' ? (upcoming[0] ? upcoming[0].date : null) : (upcoming[left] ? upcoming[left].date : null),
      price: last ? last.price : null, curAmount, curPaid, curDue, oldDue, due: curDue + oldDue, pay, owedMonths, tone, monthFrom: cur[0] ? cur[0].date : null };
  }

  /* ---------- بداية ونهاية الشهور (كل ٤ حصص) ----------
   * finished: خلص الـ٤ حصص والحصة الجاية هتبدأ شهر جديد · started: بدأ شهر جديد في حصة النهارده */
  function cycleEvents(st, asOf) {
    asOf = asOf || today();
    const finished = [], started = [];
    for (const s of st.students) for (const e of s.enrollments) {
      if (e.endDate && e.endDate <= asOf) continue;
      const done = enrollmentSessions(st, e, asOf);
      const n = done.length;
      if (!n) continue;
      const row = { student: s, enrollment: e, subjectId: e.subjectId, groupId: currentGroupId(e), n, month: Math.ceil(n / 4) };
      if (n % 4 === 0) {
        const nxt = enrollmentSessions(st, e, addDays(asOf, 60), true).find(o => !done.some(d => d.key === o.key));
        finished.push(Object.assign(row, { last: done[n - 1].date, next: nxt ? nxt.date : null, nextMonth: n / 4 + 1 }));
      } else if (n % 4 === 1 && n > 1 && done[n - 1].date === asOf) {
        started.push(Object.assign(row, { date: asOf }));
      }
    }
    return { finished, started };
  }

  /* ---------- تذكيرات التحصيل ----------
   * third: وصل الحصة التالتة في الشهر ولسه مدفعش · ended: خلص الـ٤ حصص ولسه مدفعش */
  function dueAlerts(st, C) {
    const third = [], ended = [];
    for (const L of C.ledgers.values()) {
      const cur = L.charges.filter(c => c.latest && c.due > 0);
      if (!cur.length) continue;
      const held = Math.max(...cur.map(c => c.held));
      const amount = cur.reduce((a, c) => a + c.due, 0);
      const row = { L, held, amount, subjects: cur.map(c => c.subjectId) };
      if (held >= 4) ended.push(row); else if (held === 3) third.push(row);
    }
    const by = (a, b) => b.amount - a.amount;
    return { third: third.sort(by), ended: ended.sort(by) };
  }

  /* ---------- ملف التقويم (.ics) لتذكير الحصص من تقويم الموبايل ---------- */
  function icsFor(st, before) {
    const byday = { 6: 'SA', 0: 'SU', 1: 'MO', 2: 'TU', 3: 'WE', 4: 'TH', 5: 'FR' };
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hesasy//AR', 'CALSCALE:GREGORIAN'];
    const t = today();
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const alarm = ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:تذكير بالحصة', 'TRIGGER:-PT' + (before || 30) + 'M', 'END:VALARM'];
    const terms = st.settings.terms || [];
    const lastEnd = terms.map(x => x.end).sort().pop();
    for (const g of st.groups) {
      const s = currentSchedule(g);
      if (!s) continue;
      const first = addDays(t, (s.day - dow(t) + 7) % 7);
      const dt = first.replace(/-/g, '') + 'T' + s.time.replace(':', '') + '00';
      const [h, m] = s.time.split(':').map(Number);
      const endT = pad((h + 1) % 24) + pad(m) + '00';
      lines.push('BEGIN:VEVENT', 'UID:' + g.id + '@hesasy', 'DTSTAMP:' + stamp, 'DTSTART:' + dt, 'DTEND:' + first.replace(/-/g, '') + 'T' + endT,
        'RRULE:FREQ=WEEKLY;BYDAY=' + byday[s.day] + (lastEnd ? ';UNTIL=' + lastEnd.replace(/-/g, '') + 'T235959' : ''),
        'SUMMARY:' + SUBJ[g.subjectId].name + ' — ' + GRADES[SUBJ[g.subjectId].grade] + (g.name ? ' (' + g.name + ')' : ''), ...alarm, 'END:VEVENT');
    }
    for (const m of st.makeups) {
      if (m.date < t) continue;
      const g = groupById(st, m.groupId);
      if (!g) continue;
      const [h, mi] = m.time.split(':').map(Number);
      lines.push('BEGIN:VEVENT', 'UID:mk' + m.id + '@hesasy', 'DTSTAMP:' + stamp, 'DTSTART:' + m.date.replace(/-/g, '') + 'T' + m.time.replace(':', '') + '00',
        'DTEND:' + m.date.replace(/-/g, '') + 'T' + pad((h + 1) % 24) + pad(mi) + '00', 'SUMMARY:حصة تعويضية — ' + SUBJ[g.subjectId].name, ...alarm, 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  const E = {
    SUBJECTS, SUBJ, GRADES, LEGACY, setSubjects, setCatalog, isProject, legacySubjects, WEEK, DAY_NAMES, MONTHS, METHODS, payMethod, payLabel,
    iso, parse, addDays, dow, today, monthKey, monthStart, monthEnd, addMonths, monthName, monthLabel, weekStart, fmtDate, fmtShort, fmtTime,
    defaultState, uid, setNow, regDate, firstChargeDate, isActiveDay, termOf, groupById, groupScheduleAt, currentSchedule, groupLabel, occurrences, sessionByKey,
    groupOfEnrollment, currentGroupId, isEnrollmentActive, enrollmentSessions, coveredBy, coveredMap, weekOf, priceFor, monthlyTotal, enrollmentCharges, studentLedger, billLabel, billShort,
    cyclePosition, computeAll, periodSummary, groupDues, studentsInSession, sessionsOnDay, projectStudents, icsFor,
    missingAttendance, cycleEvents, monthStatus, PROJ_DEFAULT, projRules, diffDays, absenceDeduction, projectCycles, projectRoster, questionResult, questionTiers, studentQuestions, projectReport, projectPlan, dueAlerts,
    groupAttendance, groupAnchor, groupCycles, enrollmentInGroup, groupCycleSummary, transferPreview, transferEnrollment, transferWeekMerge, startDatePreview, changeStartDates, auditData
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.Engine = E;
})(typeof window !== 'undefined' ? window : globalThis);
