/* حصصي — الإعدادات والنسخ الاحتياطي والتصفير */
'use strict';

Views.settings = () => {
  const st = App.st, S = st.settings, sec = App.sec || {};
  const R = S.reminders;
  const folder = App.ui.folderInfo;
  const notif = window.IS_NATIVE ? (App.ui.nativeNotif || 'default') : 'Notification' in window ? Notification.permission : 'unsupported';
  const sw = (id, on, label, hint) => `<div class="set-row"><span class="stack"><span class="b">${label}</span>${hint ? `<span class="small muted">${hint}</span>` : ''}</span><button class="switch" role="switch" aria-checked="${!!on}" aria-label="${label}" data-act="${id}"></button></div>`;
  return `
  <header class="plain-head">${backBtn('#/home')}<h1>الإعدادات</h1></header>
  <main class="pad" style="gap:18px">
    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">شكل التطبيق</h2>
      <div class="card" style="display:flex;flex-direction:column;gap:14px">
        <div class="row" style="gap:14px">${brandIcon(64)}
          <label class="field grow">اسم التطبيق<input class="input" id="set-name" value="${esc(S.appName)}" maxlength="24" data-change="setName"></label></div>
        <div class="field">الأيقونة<div class="icon-grid">${APP_ICONS.map(n => `<button data-act="setIcon" data-n="${n}" class="${!S.iconData && S.iconId === n ? 'on' : ''}" aria-label="أيقونة ${n === 'logo' ? 'حصصي' : n}" ${n === 'logo' ? 'style="padding:3px;background:#fff"' : ''}>${n === 'logo' ? '<img src="icons/logo-96.png" alt="" style="width:100%;height:100%;border-radius:10px;object-fit:cover">' : ic(n, 22)}</button>`).join('')}</div>
          <button class="btn ghost sm" style="border-style:dashed" data-act="setIconImg">${ic('image', 18)} صورة من الموبايل</button></div>
        <div class="row between"><span class="b">اللون الأساسي</span><div class="swatches">${ACCENTS.map(c => `<button data-act="setAccent" data-c="${c}" class="${S.accent === c ? 'on' : ''}" style="background:${c}" aria-label="لون ${c}"></button>`).join('')}</div></div>
        <div class="banner blue">${ic('info', 18)}<span>الاسم والأيقونة والألوان اللي هنا بتظهر جوه التطبيق. أيقونة التطبيق المثبت على الشاشة الرئيسية هي أيقونة "حصصي" الرسمية.</span></div>
      </div></section>

    <section id="set-subjects" style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">المواد وأسعارها</h2>
      ${E.SUBJECTS.length ? `<div class="card tight">${[1, 2, 3].filter(gr => E.SUBJECTS.some(x => x.grade === gr)).map(gr => `<div class="label-sm" style="padding:10px 0 2px">${E.GRADES[gr]}</div>${E.SUBJECTS.filter(x => x.grade === gr).map(x => {
        const ng = st.groups.filter(g => g.subjectId === x.id).length;
        const ns = st.students.filter(s2 => s2.enrollments.some(e => e.subjectId === x.id && !e.endDate)).length;
        return `<button class="list-row tap" data-act="editSubject" data-id="${x.id}" style="width:100%;text-align:right"><span class="sub-ic g${gr}">${ic(x.project ? 'box' : 'book', 16)}</span>
          <span class="grow stack" style="gap:1px;min-width:0"><span class="b ellipsis">${esc(x.name)}</span><span class="small muted">${ng} ${ng === 1 ? 'مجموعة' : 'مجموعات'} · ${ns} طالب${x.project ? ' · مشروع تخرج' : ''}</span></span>
          <b class="num">${money(x.price)}</b>${ic('edit', 16)}</button>`;
      }).join('')}`).join('')}</div>`
      : `<div class="card empty" style="padding:20px"><span class="ic">${ic('book', 28)}</span><h3>لسه مفيش مواد</h3><span class="sm">ابدأ بإضافة المواد اللي بتدرّسها وسعر كل مادة في الشهر (كل ٤ حصص)</span></div>`}
      <button class="btn ${E.SUBJECTS.length ? 'soft' : 'accent'}" data-act="editSubject">${ic('plus', 18)} إضافة مادة</button>
      <div class="small muted" style="padding:0 4px">السعر = اشتراك الشهر (كل ٤ حصص). تغيير السعر بيأثر على كل حسابات المادة (القديمة والجديدة).</div></section>

    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">العروض</h2>
      ${(S.bundles || []).length ? `<div class="card tight">${S.bundles.map(b => {
        const subs = b.subjectIds.filter(id => E.SUBJ[id]);
        const base = subs.reduce((a, id) => a + E.SUBJ[id].price, 0);
        return `<button class="list-row tap" data-act="editBundle" data-id="${b.id}" style="width:100%;text-align:right"><span class="sub-ic g2">${ic('layers', 16)}</span>
          <span class="grow stack" style="gap:1px;min-width:0"><span class="b ellipsis">${esc(b.name)}</span><span class="small muted ellipsis">${subs.map(id => esc(E.SUBJ[id].short)).join(' + ') || 'مفيش مواد'}${base > b.price ? ' · بدل ' + money(base) : ''}</span></span>
          <b class="num">${money(b.price)}</b>${ic('edit', 16)}</button>`;
      }).join('')}</div>` : ''}
      ${E.SUBJECTS.length > 1 ? `<button class="btn soft" data-act="editBundle">${ic('plus', 18)} إضافة عرض</button>` : ''}
      <div class="small muted" style="padding:0 4px">العرض = مجموعة مواد بسعر واحد. الطالب اللي مشترك في كل مواد العرض بيتحسب عليه سعر العرض في مطالبة واحدة كل شهر.</div></section>

    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">قواعد مشروع التخرج</h2>
      <div class="card tight">
        <label class="set-row"><span class="stack"><span class="b">درجة السؤال الافتراضية</span><span class="small muted">تقدر تغيرها لكل سؤال لوحده</span></span><input class="input sm num" type="number" inputmode="decimal" value="${E.projRules(st).maxQ}" data-change="setProj" data-k="maxQ" style="width:72px;text-align:center;font-weight:700"></label>
        <div class="set-row" style="flex-direction:column;align-items:stretch;gap:8px"><span class="stack"><span class="b">خصم الغياب في الشهر</span><span class="small muted">درجات بتتخصم من درجة الطالب (من ١٠٠) عن كل غياب في الشهر: الأول، التاني، التالت، الرابع</span></span>
          <div class="grid3" style="grid-template-columns:repeat(4,minmax(0,1fr))">${E.projRules(st).steps.map((v, i) => `<label class="stack small muted" style="gap:4px;text-align:center">${['الأول', 'التاني', 'التالت', 'الرابع'][i]}<input class="input sm num" type="number" inputmode="numeric" value="${v}" data-change="setProj" data-k="step${i}" style="text-align:center;font-weight:700"></label>`).join('')}</div></div>
        <div class="set-row"><span class="stack"><span class="b">سماح غياب مرة واحدة</span><span class="small muted">لو غاب مرة واحدة بس في الشهر ميتخصمش منه</span></span><button class="switch" role="switch" aria-checked="${E.projRules(st).forgive}" aria-label="سماح غياب مرة واحدة" data-act="tForgive"></button></div>
        <div class="set-row"><span class="stack"><span class="b">أول ميعاد تأخير (افتراضي): لحد <input class="input sm num" type="number" inputmode="numeric" value="${E.projRules(st).lateDays}" data-change="setProj" data-k="lateDays" style="width:56px;display:inline-block;text-align:center;font-weight:700;min-height:34px;padding:0 4px"> أيام</span><span class="small muted">بيتملى تلقائي في أي سؤال جديد · نسبة الخصم</span></span><span class="row" style="gap:6px"><input class="input sm num" type="number" inputmode="numeric" value="${E.projRules(st).lateWeek}" data-change="setProj" data-k="lateWeek" style="width:72px;text-align:center;font-weight:700"><span class="sm muted">٪</span></span></div>
        <label class="set-row"><span class="stack"><span class="b">بعد آخر ميعاد (افتراضي)</span><span class="small muted">نسبة الخصم من درجة السؤال</span></span><span class="row" style="gap:6px"><input class="input sm num" type="number" inputmode="numeric" value="${E.projRules(st).lateAfter}" data-change="setProj" data-k="lateAfter" style="width:72px;text-align:center;font-weight:700"><span class="sm muted">٪</span></span></label>
      </div></section>

    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">السنة الدراسية والإجازات</h2>
      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        ${(S.terms || []).map(t => `<div class="stack" style="gap:6px"><span class="b">${esc(t.name)}</span><div class="grid2">
          <label class="field small muted" style="font-weight:600">من<input class="input sm" type="date" value="${t.start}" data-change="setTerm" data-t="${t.id}" data-f="start"></label>
          <label class="field small muted" style="font-weight:600">إلى<input class="input sm" type="date" value="${t.end}" data-change="setTerm" data-t="${t.id}" data-f="end"></label></div></div>`).join('')}
        <div class="small muted">مفيش حصص بتتولد خارج الترمين.</div>
        <div class="stack" style="gap:8px"><span class="b">الإجازات</span>
          ${(S.holidays || []).length ? S.holidays.map((h, i) => `<div class="row between sm" style="background:var(--ground);border-radius:12px;padding:8px 12px"><span>${esc(h.name || 'إجازة')} · ${E.fmtShort(h.from)}${h.to && h.to !== h.from ? ' ← ' + E.fmtShort(h.to) : ''}</span><button class="icon-btn light" style="width:34px;height:34px" data-act="delHoliday" data-i="${i}" aria-label="حذف الإجازة">${ic('x', 16)}</button></div>`).join('') : '<span class="small muted">مفيش إجازات</span>'}
          <button class="btn sm ghost" data-act="addHoliday">${ic('plus', 16)} أضف إجازة</button></div>
      </div></section>

    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">التنبيهات</h2>
      <div class="card tight">
        <label class="set-row"><span class="stack"><span class="b">تذكير قبل الحصة</span><span class="small muted">صوت وتنبيه والتطبيق مفتوح</span></span>
          <select class="input select sm" style="width:120px" data-change="setBefore">${[10, 15, 30, 45, 60, 90].map(m => `<option value="${m}" ${R.before === m ? 'selected' : ''}>قبلها ${m} د</option>`).join('')}</select></label>
        ${sw('tDaily', R.daily, 'ملخص اليوم', 'أول ما تفتح التطبيق كل يوم')}
        ${sw('tOverdue', R.overdue, 'تنبيه المتأخرات', 'صوت وحركة لما يكون فيه طلاب متأخرين')}
        ${sw('tMissing', R.missing !== false, 'تنبيه الغياب اللي متسجلش', 'إشعار بعد الحصة بساعة لو نسيت تسجل الغياب، وتذكير بالليل بالحصص الناقصة')}
        ${sw('tSound', R.sound, 'الأصوات', 'أصوات التنبيهات والتأكيد')}
        <div class="set-row"><span class="stack"><span class="b">إشعارات الموبايل</span><span class="small muted">${notif === 'granted' ? 'مفعّلة' : notif === 'denied' ? 'مقفولة من إعدادات المتصفح' : notif === 'unsupported' ? 'مش مدعومة على الجهاز ده' : 'اسمح للتطبيق يبعت إشعارات'}</span></span>
          ${notif === 'default' ? '<button class="btn sm" data-act="askNotif">تفعيل</button>' : notif === 'granted' ? '<span class="chip green">مفعّلة</span>' : ''}</div>
        <div class="set-row"><span class="stack"><span class="b">تجربة الصوت</span></span><div class="row" style="gap:6px"><button class="btn sm soft" data-act="testSound" data-k="chime">حصة</button><button class="btn sm soft" data-act="testSound" data-k="alert">متأخرات</button></div></div>
        <div class="set-row"><span class="stack"><span class="b">مواعيد الحصص في تقويم الموبايل</span><span class="small muted">تذكير مضمون حتى والتطبيق مقفول</span></span><button class="btn sm ghost" data-act="exportIcs">${ic('calPlus', 16)} تصدير</button></div>
      </div></section>

    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">الحماية والخصوصية</h2>
      <div class="card tight">
        ${sw('tHide', S.privacy.hide, 'إخفاء الأرصدة', 'الفلوس بتظهر •••• ولازم الباسورد أو البصمة علشان تظهر')}
        ${sw('tLock', sec.lock, 'قفل التطبيق', 'بيطلب الباسورد أو البصمة لما تقفل التطبيق، أو يفضل في الخلفية، أو ٥ دقايق من غير استخدام')}
        ${App.ui.bioAvail ? sw('tBio', !!sec.bio, 'الفتح بالبصمة', 'بصمة أو قفل شاشة الموبايل') : `<div class="set-row"><span class="stack"><span class="b">الفتح بالبصمة</span><span class="small muted">الجهاز أو المتصفح مش بيدعم البصمة هنا</span></span></div>`}
        <div class="set-row"><span class="b">تغيير باسورد التطبيق</span><button class="btn sm ghost" data-act="changePin">${ic('key', 16)} تغيير</button></div>
        <div class="set-row"><span class="stack"><span class="b">تغيير باسورد الأدمن</span><span class="small muted">للتصفير واسترجاع النسخ والحذف النهائي</span></span><button class="btn sm ghost" data-act="changeAdmin">${ic('shield', 16)} تغيير</button></div>
      </div></section>

    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">مراجعة الحساب</h2>
      <button class="card row tap" data-act="audit" style="gap:12px;text-align:right;border:0;width:100%"><span class="task-ic green" style="width:42px;height:42px;border-radius:14px;display:flex;align-items:center;justify-content:center">${ic('shield', 20)}</span><span class="grow stack" style="gap:2px"><span class="b">فحص الحساب والبيانات</span><span class="small muted">يدوّر على أي حاجة ممكن تغلّط الحساب: تواريخ التحاق غريبة، دفعات متكررة، مجموعات ممسوحة…</span></span>${ic('chev', 18)}</button>
    </section>
    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm">النسخ الاحتياطي</h2>
      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="banner green">${ic('check', 18)}<span>بيتعمل نسخة تلقائي كل يوم أول ما تفتح التطبيق، وبيتحفظ <b>آخر ${Backup.KEEP} نسخ بس</b> والأقدم بيتمسح لوحده.<br>آخر نسخة: <b>${S.backup.lastAuto ? E.fmtDate(S.backup.lastAuto) : 'لسه'}</b></span></div>
        ${Backup.folderSupported() ? `<div class="stack" style="gap:8px"><span class="b">فولدر على ذاكرة الموبايل</span>
          ${folder ? `<div class="row between sm" style="background:var(--ground);border-radius:12px;padding:10px 12px"><span class="row" style="gap:8px">${ic('folder', 18)} ${esc(folder.name)}</span><span class="chip ${folder.perm === 'granted' ? 'green' : 'amber'}">${folder.perm === 'granted' ? 'شغال' : 'محتاج إذن'}</span></div>
            <div class="small muted">آخر نسخة في الفولدر: ${S.backup.lastFolder ? E.fmtDate(S.backup.lastFolder) : 'لسه'} · بيحتفظ بآخر ${Backup.KEEP} ملفات</div>
            <div class="grid2"><button class="btn sm" data-act="folderNow">${ic('refresh', 16)} انسخ دلوقتي</button>${window.IS_NATIVE ? '' : '<button class="btn sm ghost" data-act="pickFolder">تغيير الفولدر</button>'}</div>` :
            `<button class="btn" data-act="pickFolder">${ic('folder', 18)} اختار فولدر للنسخ اليومي</button>`}</div>` :
          `<div class="banner amber">${ic('info', 18)}<span>المتصفح ده مش بيسمح للتطبيق يكتب في فولدر لوحده. علشان كده كل يوم هيظهرلك زرار <b>"حفظ نسخة اليوم"</b> بضغطة واحدة بتنزل الملف في Downloads.</span></div>`}
        <div class="stack" style="gap:10px;border-top:1px solid var(--line-2);padding-top:14px">
          <span class="b">نسخة على Google Drive أو واتساب</span>
          <button class="btn" data-act="shareBackup">${ic('share', 18)} ابعت نسخة دلوقتي (Drive / واتساب)</button>
          <div class="row between" style="gap:10px"><span class="stack"><span class="b sm">نسخة يومية في معاد ثابت</span><span class="small muted">${S.backup.daily ? (Drive.configured() ? 'بيترفع على الدرايف في المعاد ده كل يوم' : 'هيفكّرك بزرار "ابعت" في المعاد ده كل يوم') : 'مقفول'}</span></span>
            <span class="row" style="gap:8px">${S.backup.daily ? `<input class="input sm" type="time" value="${esc(S.backup.time || '21:00')}" data-change="setCloudTime" style="width:132px;text-align:center;font-weight:700" aria-label="معاد النسخة اليومية">` : ''}<button class="switch" role="switch" aria-checked="${!!S.backup.daily}" aria-label="نسخة يومية في معاد ثابت" data-act="tCloud"></button></span></div>
          <div class="small muted">آخر نسخة اتبعتت أو اترفعت: <b>${S.backup.lastCloudAt ? E.fmtDate(S.backup.lastCloudAt.slice(0, 10)) + ' · ' + new Date(S.backup.lastCloudAt).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }) : 'لسه'}</b></div>
          ${Drive.configured() ? `<div class="stack" style="gap:8px;background:var(--ground);border-radius:14px;padding:12px">
              <div class="row between"><span class="row" style="gap:8px">${ic('upload', 18)}<span class="stack"><span class="b sm">Google Drive مربوط</span><span class="small muted ellipsis" style="max-width:190px;direction:ltr;text-align:right">${esc(S.backup.driveEmail || 'فولدر: ' + Drive.FOLDER)}</span></span></span>
                <span class="chip ${Drive.hasToken() ? 'green' : 'amber'}">${Drive.hasToken() ? 'متصل' : 'محتاج دخول'}</span></div>
              <div class="grid2"><button class="btn sm" data-act="driveNow">${ic('upload', 16)} ارفع دلوقتي</button><a class="btn sm ghost" href="#/drive">${ic('layers', 16)} النسخ على الدرايف</a></div>
              <div class="small muted">الدخول على جوجل بيفضل صالح ساعة. لو المعاد جه وهو صالح، النسخة بتترفع لوحدها؛ غير كده هيظهرلك زرار "ارفع" بضغطة واحدة.</div>
              <button class="btn sm soft" data-act="driveOff" style="align-self:flex-start">إلغاء ربط الدرايف</button></div>`
            : (window.IS_NATIVE ? '' : `<button class="btn soft" data-act="driveSetup">${ic('plug', 18)} ربط Google Drive مباشرة (اختياري)</button>
              <div class="small muted">من غير ربط: زرار "ابعت" بيفتح قايمة المشاركة وتختار منها Drive أو واتساب. الربط بيخلّي التطبيق يرفع بنفسه في فولدر "${Drive.FOLDER}" وتسترجع من جوه التطبيق.</div>`)}
        </div>
        <button class="btn sm ghost" data-act="dlBackup">${ic('download', 16)} تنزيل نسخة على الموبايل</button>
        <a class="btn sm soft" href="#/attlog">${ic('edit', 16)} سجل تعديلات الغياب</a>
        <a class="btn sm soft" href="#/backups">${ic('layers', 16)} النسخ المحفوظة واسترجاعها</a>
        ${window.IS_NATIVE ? `<div class="banner green">${ic('shield', 18)}<span><b>حفظ دائم:</b> البيانات متخزنة جوه التطبيق نفسه، ومسح بيانات Chrome مش بيأثر عليها. وبعد كل تعديل بتتحفظ نسخة في ذاكرة الموبايل في فولدر <b dir="ltr">Documents/Hesasy</b> — الفولدر ده بيفضل حتى لو اتمسح التطبيق.${Native.lastSaved() ? '<br>آخر حفظ: ' + Native.lastSaved().toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }) : ''}</span></div>` : `<div class="banner red">${ic('alert', 18)}<span><b>مهم:</b> "مسح بيانات المتصفح" أو مسح بيانات Chrome بيمسح كل حاجة جوه التطبيق، ومعاها النسخ الداخلية. النسخة الوحيدة اللي بتفضل هي الملف اللي نزّلته على الموبايل — احتفظ بيه، ويفضّل تبعته لنفسك على واتساب أو Drive.</span></div>`}
      </div></section>

    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label-sm" style="color:var(--red)">منطقة الخطر</h2>
      <div class="card" style="display:flex;flex-direction:column;gap:10px;border:1px solid #F3C4C0">
        <div class="sm muted" style="line-height:1.7">تصفير البرنامج بيمسح كل الطلاب والمجموعات والدفعات والغياب علشان تبدأ من جديد. محتاج باسورد الأدمن وجملة تأكيد، وبيتعمل نسخة احتياطية قبلها.</div>
        <button class="btn danger" data-act="resetApp">${ic('trash', 18)} تصفير البرنامج بالكامل</button>
      </div></section>

    <div class="row between small muted" style="padding:0 4px 8px"><span>${esc(S.appName)} · إصدار ${App.version}</span><button class="btn sm soft" data-act="lockNow">${ic('lock', 16)} قفل الآن</button></div>
  </main>`;
};
Views.settings_after = async () => {
  const info = Backup.folderSupported() ? await Backup.folderInfo() : null;
  const bio = await Security.bioAvailable();
  if (JSON.stringify(info) !== JSON.stringify(App.ui.folderInfo) || bio !== App.ui.bioAvail) { App.ui.folderInfo = info; App.ui.bioAvail = bio; render(); }
};

ACT.setName = el => { const v = el.value.trim(); if (!v) return; commit(st => { st.settings.appName = v; }, 'الاسم اتغير'); applyIdentity(); };
ACT.setIcon = el => { commit(st => { st.settings.iconId = el.dataset.n; st.settings.iconData = null; }, null); applyIdentity(); };
ACT.setAccent = el => { commit(st => { st.settings.accent = el.dataset.c; }, null); applyIdentity(); };
ACT.setIconImg = async () => {
  const f = await pickFile('image/*'); if (!f) return;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d'); const s = Math.min(img.width, img.height);
    x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 512, 512);
    const data = c.toDataURL('image/png');
    commit(st => { st.settings.iconData = data; }, 'الأيقونة اتغيرت'); applyIdentity();
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(f);
};
ACT.setProj = el => {
  const v = +el.value; if (!(v >= 0)) return;
  commit(st => {
    const p = st.settings.project = Object.assign({}, E.projRules(st), st.settings.project || {});
    p.steps = p.steps.slice();
    const k = el.dataset.k;
    if (k.startsWith('step')) p.steps[+k.slice(4)] = v;
    else if (k === 'lateDays') p.lateDays = Math.max(1, Math.round(v));
    else if (k === 'maxQ') p.maxQ = Math.max(0.5, v);
    else p[k] = Math.min(100, v);
  }, 'اتحفظ');
};
ACT.tForgive = () => commit(st => { const p = st.settings.project = Object.assign({}, E.projRules(st), st.settings.project || {}); p.forgive = !p.forgive; });
ACT.setTerm = el => { if (!el.value) return; commit(st => { st.settings.terms.find(t => t.id === el.dataset.t)[el.dataset.f] = el.value; }, 'التاريخ اتعدل'); };
ACT.addHoliday = () => {
  const s = sheet(`<h2>إضافة إجازة</h2><label class="field">الاسم<input class="input" id="h-n" placeholder="مثلاً: إجازة نص السنة" autofocus></label>
    <div class="grid2"><label class="field">من<input class="input" type="date" id="h-f" value="${E.today()}"></label><label class="field">إلى<input class="input" type="date" id="h-t" value="${E.today()}"></label></div>
    <div class="banner blue">${ic('info', 18)}<span>الحصص في الأيام دي مش هتتولد ومش هتتحسب.</span></div>
    <div class="grid2"><button class="btn ghost" data-close>رجوع</button><button class="btn" id="h-ok">إضافة</button></div>`);
  $('#h-ok', s.el).onclick = () => { const from = $('#h-f', s.el).value, to = $('#h-t', s.el).value || from; if (!from) return; s.close(); commit(st => st.settings.holidays.push({ name: $('#h-n', s.el).value.trim(), from, to: to < from ? from : to }), 'الإجازة اتضافت'); };
};
ACT.delHoliday = el => commit(st => st.settings.holidays.splice(+el.dataset.i, 1), 'الإجازة اتشالت', { type: 'warn' });
ACT.setBefore = el => commit(st => { st.settings.reminders.before = +el.value; }, 'اتحفظ');
ACT.tDaily = () => commit(st => { st.settings.reminders.daily = !st.settings.reminders.daily; });
ACT.tMissing = () => commit(st => { st.settings.reminders.missing = st.settings.reminders.missing === false; });
ACT.tOverdue = () => commit(st => { st.settings.reminders.overdue = !st.settings.reminders.overdue; });
ACT.tSound = () => commit(st => { st.settings.reminders.sound = !st.settings.reminders.sound; });
ACT.testSound = el => Sound.play(el.dataset.k, true);
ACT.askNotif = async () => { try { const p = await Notification.requestPermission(); if (p === 'granted') toast('الإشعارات اتفعلت'); } catch (e) {} render(); };
ACT.tHide = async () => {
  if (App.st.settings.privacy.hide && !(await askPin('إلغاء إخفاء الأرصدة'))) return;
  commit(st => { st.settings.privacy.hide = !st.settings.privacy.hide; }, App.st.settings.privacy.hide ? 'الأرصدة هتظهر علطول' : 'الأرصدة اتخفت');
};
ACT.tLock = async () => {
  if (!(await askPin('تأكيد'))) return;
  App.sec.lock = !App.sec.lock; await Security.set(App.sec); render();
  toast(App.sec.lock ? 'القفل اتفعل' : 'القفل اتلغى', { type: App.sec.lock ? 'ok' : 'warn' });
};
ACT.tBio = async () => {
  if (App.sec.bio) { await Security.bioRemove(); App.sec = await Security.get(); render(); return toast('الفتح بالبصمة اتلغى', { type: 'warn' }); }
  if (!(await askPin('تفعيل البصمة'))) return;
  try { await Security.bioRegister(App.st.settings.appName); App.sec = await Security.get(); render(); toast('البصمة اتفعلت', { sound: 'ok' }); }
  catch (e) { toast('مقدرناش نفعّل البصمة: ' + (e.name === 'NotAllowedError' ? 'اتلغى' : e.message), { type: 'err', sound: 'err', ms: 4500 }); }
};
ACT.changePin = async () => {
  if (!(await askPin('الباسورد الحالي'))) return;
  const pin = await newPinFlow('الباسورد الجديد');
  if (pin) { await Security.setPin(pin); App.sec = await Security.get(); toast('الباسورد اتغير', { sound: 'ok' }); }
};
ACT.changeAdmin = async () => {
  if (!(await askAdmin('تغيير باسورد الأدمن', { ok: 'التالي' }))) return;
  const s = sheet(`<h2>باسورد الأدمن الجديد</h2>
    <label class="field">الباسورد الجديد<input class="input" type="password" id="na1" autofocus></label>
    <label class="field">تأكيد الباسورد<input class="input" type="password" id="na2"></label>
    <div class="err" id="na-e" style="color:var(--red);font-weight:600;min-height:20px"></div>
    <button class="btn lg" id="na-ok">حفظ</button>`, { center: true });
  $('#na-ok', s.el).onclick = async () => {
    const a = $('#na1', s.el).value, b = $('#na2', s.el).value;
    if (a.length < 4) return $('#na-e', s.el).textContent = '٤ حروف أو أرقام على الأقل';
    if (a !== b) return $('#na-e', s.el).textContent = 'الباسورد مش متطابق';
    await Security.setAdmin(a); s.close(); toast('باسورد الأدمن اتغير', { sound: 'ok' });
  };
};
ACT.lockNow = () => lockApp();

/* ---------- النسخ الاحتياطي ---------- */
ACT.pickFolder = async () => {
  try { const n = await Backup.pickFolder(); const r = await Backup.writeFolder(App.st, true); if (r.ok) App.st.settings.backup.lastFolder = E.today(); Store.save(App.st); App.ui.folderInfo = null; render(); toast('النسخ اليومي هيتحفظ في فولدر ' + esc(n)); }
  catch (e) { if (e.name !== 'AbortError') toast('مقدرناش نوصل للفولدر: ' + e.message, { type: 'err' }); }
};
ACT.folderNow = async () => {
  try { const r = await Backup.writeFolder(App.st, true); if (r.ok) { App.st.settings.backup.lastFolder = E.today(); Store.save(App.st); App.ui.folderInfo = null; render(); toast('النسخة اتحفظت في ' + esc(r.folder)); } else toast('محتاج تسمح للتطبيق بالفولدر', { type: 'warn' }); }
  catch (e) { toast('حصلت مشكلة: ' + e.message, { type: 'err' }); }
};
ACT.dlBackup = () => { Backup.download(App.st); commit(st => { st.settings.backup.lastDownload = E.today(); }, 'النسخة نزلت في Downloads', { noRender: true }); };
ACT.shareBackup = async () => {
  App.picking = true;
  try {
    if (await Backup.share(App.st)) { commit(st => { st.settings.backup.lastCloud = E.today(); st.settings.backup.lastCloudAt = new Date().toISOString(); }, 'النسخة اتبعتت', { sound: false }); }
    else { Backup.download(App.st); toast('المتصفح ده مش بيدعم المشاركة — النسخة نزلت في Downloads، ارفعها على الدرايف من هناك', { type: 'warn', ms: 6000 }); }
  } catch (e) {
    if (e && e.name === 'AbortError') return;               // قفلت قايمة المشاركة
    Backup.download(App.st);
    toast('المشاركة مكملتش (' + esc((e && e.name) || 'خطأ') + ') — النسخة نزلت في Downloads بدلها', { type: 'warn', ms: 6000 });
  } finally { setTimeout(() => { App.picking = false; }, 1500); }
};
ACT.tCloud = () => commit(st => { st.settings.backup.daily = !st.settings.backup.daily; }, App.st.settings.backup.daily ? 'النسخة اليومية اتقفلت' : 'النسخة اليومية اتفعلت');
ACT.setCloudTime = el => { if (!/^\d\d:\d\d$/.test(el.value)) return; localStorage.removeItem('hesasy-cloud-ask'); commit(st => { st.settings.backup.time = el.value; }, 'معاد النسخة اليومية بقى ' + E.fmtTime(el.value)); };
ACT.driveNow = () => cloudBackupNow(false);
ACT.driveOff = async () => {
  if (!(await confirmBox({ title: 'إلغاء ربط Google Drive؟', text: 'النسخ اللي اترفعت قبل كده بتفضل في الدرايف في فولدر "' + esc(Drive.FOLDER) + '". تقدر تربط تاني في أي وقت.', ok: 'إلغاء الربط', cancel: 'رجوع', icon: 'plug' }))) return;
  Drive.disconnect();
  commit(st => { Object.assign(st.settings.backup, { driveClient: '', driveFolder: '', driveEmail: '' }); }, 'اتلغى ربط الدرايف', { type: 'warn' });
};
/* خطوات الربط: Client ID من Google Cloud مرة واحدة */
ACT.driveSetup = () => {
  const origin = location.origin;
  const steps = [
    ['افتح Google Cloud', 'من الموبايل أو الكمبيوتر افتح <b dir="ltr">console.cloud.google.com</b> بحساب جوجل اللي هتحفظ عليه، واعمل مشروع جديد (اسمه مثلًا hesasy).'],
    ['فعّل Google Drive API', 'من القايمة: <b dir="ltr">APIs &amp; Services ← Library</b>، دوّر على <b dir="ltr">Google Drive API</b> واضغط <b dir="ltr">Enable</b>.'],
    ['شاشة الموافقة', 'من <b dir="ltr">Google Auth Platform</b> (أو OAuth consent screen): اكتب اسم التطبيق وإيميلك، واختار <b dir="ltr">External</b>. في <b dir="ltr">Audience ← Test users</b> ضيف إيميلك.'],
    ['اعمل Client ID', 'من <b dir="ltr">Clients</b> (أو Credentials ← Create credentials ← OAuth client ID): النوع <b dir="ltr">Web application</b>، وفي <b dir="ltr">Authorized JavaScript origins</b> حط الرابط اللي تحت بالظبط، وبعدين <b dir="ltr">Create</b>.'],
    ['انسخ الـ Client ID', 'هيطلعلك كود آخره <b dir="ltr">.apps.googleusercontent.com</b> — انسخه وحطه هنا تحت.']
  ];
  const s = sheet(`<h2>ربط Google Drive</h2>
    <div class="small muted" style="margin-top:-8px;line-height:1.8">مرة واحدة بس (حوالي ٥ دقايق). التطبيق هياخد صلاحية على الملفات اللي هو بيعملها بس، مش على باقي الدرايف.</div>
    <ol class="stack" style="gap:10px;margin:0;padding-inline-start:20px">${steps.map(([h, t]) => `<li class="sm" style="line-height:1.8"><b>${h}:</b> ${t}</li>`).join('')}</ol>
    <div class="row between" style="background:var(--ground);border-radius:12px;padding:10px 12px;gap:8px"><code dir="ltr" class="sm b" style="word-break:break-all">${esc(origin)}</code><button class="btn sm ghost" id="dv-cp">نسخ</button></div>
    <label class="field">Client ID<input class="input" id="dv-id" dir="ltr" placeholder="xxxx.apps.googleusercontent.com" autocomplete="off" spellcheck="false" value="${esc(App.st.settings.backup.driveClient || '')}"></label>
    <div id="dv-e" style="color:var(--red);font-weight:600;font-size:14px;min-height:20px"></div>
    <div class="grid2"><button class="btn ghost" data-close>رجوع</button><button class="btn" id="dv-ok">${ic('plug', 18)} ربط وتجربة</button></div>`);
  $('#dv-cp', s.el).onclick = async () => { try { await navigator.clipboard.writeText(origin); toast('الرابط اتنسخ'); } catch (e) {} };
  $('#dv-ok', s.el).onclick = async () => {
    const id = $('#dv-id', s.el).value.trim(), err = $('#dv-e', s.el);
    if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) { err.textContent = 'الكود لازم يكون آخره .apps.googleusercontent.com'; Sound.play('err'); return; }
    const B = App.st.settings.backup, prev = B.driveClient;
    B.driveClient = id; err.textContent = '';
    $('#dv-ok', s.el).disabled = true; $('#dv-ok', s.el).textContent = 'بيفتح جوجل…';
    try {
      await Drive.signIn(true);
      await Drive.whoAmI();
      await Drive.folderId();
      Store.save(App.st);
      s.close();
      toast('Google Drive اتربط ✓ — بنرفع أول نسخة', { ms: 3000 });
      await cloudBackupNow(false);
      render();
    } catch (e) {
      B.driveClient = prev;
      err.textContent = (e && e.message) || 'الربط مكملش';
      Sound.play('err');
      const b = $('#dv-ok', s.el); if (b) { b.disabled = false; b.innerHTML = ic('plug', 18) + ' ربط وتجربة'; }
    }
  };
};

/* ---------- النسخ اللي على Google Drive ---------- */
Views.drive = () => `
  <header class="plain-head">${backBtn('#/settings')}<h1>النسخ على Google Drive</h1></header>
  <main class="pad">
    <div class="banner blue">${ic('info', 18)}<span>دي النسخ اللي في فولدر "<b>${esc(Drive.FOLDER)}</b>" على الدرايف (بيتحفظ آخر ${Drive.KEEP}). الاسترجاع محتاج باسورد الأدمن، وقبله بتشوف عدد الطلاب والدفعات اللي في النسخة.</span></div>
    ${!Drive.configured() ? `<div class="banner amber">${ic('alert', 18)}<span>الدرايف مش مربوط. اربطه من الإعدادات، أو استرجع من "النسخ المحفوظة ← استرجاع من ملف" واختار Drive من القايمة.</span></div>` :
      `<div id="dv-list" class="card tight">${Drive.hasToken() ? '<div class="sm muted" style="padding:14px 0">بيحمّل…</div>' : `<div class="empty"><span class="ic">${ic('lock', 26)}</span><h3>محتاج تدخل على جوجل</h3><span class="sm">علشان نجيب قايمة النسخ من الدرايف</span></div>`}</div>
      ${Drive.hasToken() ? '' : `<button class="btn" data-act="driveLogin">${ic('key', 18)} دخول على جوجل</button>`}
      <button class="btn accent" data-act="driveNow">${ic('upload', 18)} ارفع نسخة دلوقتي</button>`}
  </main>`;
Views.drive_after = async () => {
  const el = $('#dv-list');
  if (!el || !Drive.configured() || !Drive.hasToken()) return;
  try {
    const list = await Drive.list();
    if (!$('#dv-list')) return;
    el.innerHTML = list.length ? list.map(f => { const d = new Date(f.createdTime); return `<div class="list-row"><span class="avatar">${ic('upload', 18)}</span><span class="grow stack"><span class="b">${E.fmtDate(E.iso(d))} · ${d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}</span><span class="small muted" dir="ltr" style="text-align:right">${Math.max(1, Math.round((+f.size || 0) / 1024))} KB</span></span><button class="btn sm ghost" data-act="driveRestore" data-id="${esc(f.id)}">استرجاع</button></div>`; }).join('') : '<div class="sm muted" style="padding:14px 0">مفيش نسخ على الدرايف لسه</div>';
  } catch (e) { el.innerHTML = `<div class="sm" style="padding:14px 0;color:var(--red)">${esc(e.message || 'مقدرش يجيب النسخ')}</div>`; }
};
ACT.driveLogin = async () => { try { await Drive.signIn(); render(); } catch (e) { toast(esc(e.message), { type: 'err', ms: 5000 }); } };
ACT.driveRestore = async el => {
  el.disabled = true; el.textContent = 'بيحمّل…';
  try { const j = await Drive.read(el.dataset.id); await restoreData(j.data, j.at, 'استرجاع من Google Drive'); }
  catch (e) { toast(esc(e.message || 'مقدرش يحمّل النسخة'), { type: 'err', sound: 'err', ms: 5000 }); }
  finally { if (el.isConnected) { el.disabled = false; el.textContent = 'استرجاع'; } }
};

Views.backups = () => `
  <header class="plain-head">${backBtn('#/settings')}<h1>النسخ الاحتياطية</h1></header>
  <main class="pad">
    <div class="banner blue">${ic('info', 18)}<span>دي النسخ اللي جوه التطبيق (آخر ${Backup.KEEP_DAILY} أيام + النسخ اللي بتتعمل قبل وبعد الاسترجاع والتصفير). قبل الاسترجاع هتشوف عدد الطلاب والدفعات اللي في النسخة، والاسترجاع محتاج باسورد الأدمن.</span></div>
    <div id="bk-list" class="card tight"><div class="sm muted" style="padding:14px 0">بيحمّل…</div></div>
    <button class="btn" data-act="backupNow">${ic('refresh', 18)} اعمل نسخة دلوقتي</button>
    ${Drive.configured() ? `<a class="btn lg" href="#/drive">${ic('upload', 20)} استرجاع من Google Drive</a>` : ''}
    <button class="btn accent lg" data-act="restoreFile">${ic('upload', 20)} استرجاع من ملف (الموبايل أو Drive)</button>
    <div class="small muted" style="padding:0 4px">لو النسخة على الدرايف أو جاتلك على واتساب: اضغط "استرجاع من ملف" واختار <b>Drive</b> من القايمة، أو نزّل الملف من واتساب الأول.</div>
  </main>`;
Views.backups_after = async () => {
  const list = await Backup.list();
  const el = $('#bk-list'); if (!el) return;
  el.innerHTML = list.length ? list.map(b => `<div class="list-row"><span class="avatar">${ic('layers', 18)}</span><span class="grow stack"><span class="b">${E.fmtDate(b.at.slice(0, 10))} · ${new Date(b.at).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}</span><span class="small muted">${esc(b.reason)} · ${b.students} طالب</span></span><button class="btn sm ghost" data-act="restoreInternal" data-id="${b.id}">استرجاع</button></div>`).join('') : '<div class="sm muted" style="padding:14px 0">مفيش نسخ لسه</div>';
};
ACT.backupNow = async () => { await Backup.add(App.st, 'يدوي'); toast('اتعملت نسخة'); render(); };
/* ملخص محتوى النسخة قبل الاسترجاع */
function backupSummary(data) {
  const pays = (data.payments || []).filter(p => p.kind !== 'discount');
  return { students: (data.students || []).length, groups: (data.groups || []).length, payments: pays.length, paid: pays.reduce((a, p) => a + (+p.amount || 0), 0), att: Object.keys(data.attendance || {}).length, items: (data.projectItems || []).length };
}
function confirmRestore(data, at, label, needAdmin) {
  const b = backupSummary(data);
  const empty = !b.students && !b.groups;
  return new Promise(res => {
    let done = false;
    const s = sheet(`<h2>${esc(label)}</h2>
      ${at ? `<div class="sm muted">النسخة اتعملت: <b>${E.fmtDate(at.slice(0, 10))} · ${new Date(at).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}</b></div>` : ''}
      <div class="grid2">
        <div class="stat green"><span class="k">طلاب</span><span class="v">${b.students}</span></div>
        <div class="stat green"><span class="k">مجموعات</span><span class="v">${b.groups}</span></div>
        <div class="stat amber"><span class="k">دفعات</span><span class="v">${b.payments}</span></div>
        <div class="stat amber"><span class="k">إجمالي المدفوع</span><span class="v">${fmt(b.paid)} ج</span></div>
      </div>
      <div class="small muted">حصص متسجل غيابها: ${b.att} · بنود مشروع: ${b.items}</div>
      ${empty ? `<div class="banner red">${ic('alert', 18)}<span><b>النسخة دي فاضية</b> — مفيهاش طلاب ولا مجموعات. غالبًا اتعملت قبل ما تدخل البيانات. دوّر على ملف تاني أحدث.</span></div>` :
        `<div class="banner amber">${ic('info', 18)}<span>البيانات اللي في التطبيق دلوقتي هتتبدل بالنسخة دي${needAdmin ? '، وهنعمل نسخة من الحالي قبلها احتياطي' : ''}.</span></div>`}
      ${needAdmin ? `<label class="field">باسورد الأدمن<input class="input" type="password" id="rs-pw" autocomplete="off"></label><div id="rs-e" style="color:var(--red);font-weight:600;min-height:20px;font-size:14px"></div>` : ''}
      <div class="grid2"><button class="btn ghost" data-close>رجوع</button><button class="btn ${empty ? 'danger' : 'accent'}" id="rs-ok">${empty ? 'استرجعها برضو' : 'استرجاع'}</button></div>`,
      { center: true, onClose: () => { if (!done) res(false); } });
    $('#rs-ok', s.el).onclick = async () => {
      if (needAdmin && !(await Security.checkAdmin($('#rs-pw', s.el).value))) { $('#rs-e', s.el).textContent = 'باسورد الأدمن غلط'; Sound.play('err'); return; }
      done = true; s.close(); res(true);
    };
  });
}
async function applyRestore(data) {
  App.st = migrate(JSON.parse(JSON.stringify(data)));
  App.ui = {};
  recompute(); Store.save(App.st); await Store.flush();
  try { await Backup.add(App.st, 'بعد الاسترجاع'); App.st.settings.backup.lastAuto = E.today(); Store.save(App.st); } catch (e) {}
  applyIdentity();
}
window.confirmRestore = confirmRestore; window.applyRestore = applyRestore;
async function restoreData(data, at, label) {
  if (!(await confirmRestore(data, at, label, true))) return;
  await Backup.add(App.st, 'قبل الاسترجاع');
  await applyRestore(data);
  go('home'); render();
  const b = backupSummary(data);
  toast(`البيانات رجعت: ${b.students} طالب و${b.payments} دفعة`, { sound: 'ok', ms: 4500 });
}
ACT.restoreInternal = async el => { const b = await Backup.get(+el.dataset.id); if (b) restoreData(b.data, b.at, 'استرجاع نسخة داخلية'); };
ACT.restoreFile = async () => {
  const f = await pickFile();
  if (!f) return;
  try { const j = await Backup.readFile(f); restoreData(j.data, j.at, 'استرجاع: ' + f.name); }
  catch (e) { toast(e.message || 'الملف مش سليم', { type: 'err', sound: 'err', ms: 5000 }); }
};

/* ---------- التصفير ---------- */
const RESET_PHRASE = 'امسح كل حاجة';
ACT.resetApp = async () => {
  const r = await askAdmin('تصفير البرنامج بالكامل', {
    text: 'كل الطلاب والمجموعات والدفعات والغياب ومستلزمات المشروع هيتمسحوا. النسخة الاحتياطية الداخلية الأخيرة هتفضل موجودة إلا لو اخترت تمسحها.',
    phrase: RESET_PHRASE, danger: true, ok: 'تصفير',
    extra: `<label class="row sm" style="gap:10px;cursor:pointer"><input type="checkbox" data-extra="wipeBackups" style="width:20px;height:20px;accent-color:var(--red)"> امسح النسخ الاحتياطية الداخلية كمان</label>
      <label class="row sm" style="gap:10px;cursor:pointer"><input type="checkbox" data-extra="wipeSecurity" style="width:20px;height:20px;accent-color:var(--red)"> امسح الباسوردات والبصمة (هتعملهم من جديد)</label>`
  });
  if (!r) return;
  await Backup.add(App.st, 'قبل التصفير');
  if (r.wipeBackups) await Backup.clearAll();
  const keep = App.st.settings;
  App.st = E.defaultState();
  App.st.settings.appName = keep.appName; App.st.settings.iconId = keep.iconId; App.st.settings.iconData = keep.iconData; App.st.settings.accent = keep.accent; App.st.settings.subjects = keep.subjects; App.st.settings.bundles = keep.bundles; App.st.settings.subjectsV2 = true;
  App.st.settings.backup.lastAuto = r.wipeBackups ? null : E.today();
  App.ui = {};
  recompute(); Store.save(App.st); await Store.flush();
  if (r.wipeSecurity) { await Security.set({ pin: null, admin: null, bio: null, lock: true }); location.hash = '#/home'; location.reload(); return; }
  go('home'); render();
  toast('البرنامج اتصفّر — ابدأ من جديد', { sound: 'ok', ms: 4000 });
};

ACT.audit = () => {
  const L = E.auditData(App.st);
  const col = { err: 'red', warn: 'amber', info: 'blue' }, lab = { err: 'لازم يتصلح', warn: 'راجعه', info: 'للعلم' };
  const n = k => L.filter(x => x.level === k).length;
  const sh = sheet(`<h2>فحص الحساب والبيانات</h2>
    ${L.length ? `<div class="row" style="gap:6px;flex-wrap:wrap">${['err', 'warn', 'info'].filter(n).map(k => `<span class="chip ${col[k]}">${n(k)} ${lab[k]}</span>`).join('')}</div>
    <div class="card tight" style="box-shadow:none;border:1px solid var(--line);max-height:60vh;overflow:auto">${L.map(x => `<${x.studentId ? `a href="#/student/${x.studentId}" data-close` : 'div'} class="list-row tap" style="align-items:flex-start;text-decoration:none;color:inherit">
      <span class="pay-mark ${x.level === 'err' ? 'many' : x.level === 'warn' ? 'one' : ''}" style="margin-top:6px;${x.level === 'info' ? 'background:var(--blue)' : ''}"></span>
      <span class="grow stack" style="gap:2px"><span class="b sm">${esc(x.title)}</span><span class="small muted">${esc(x.detail)}</span></span>${x.studentId ? ic('chev', 16) : ''}</${x.studentId ? 'a' : 'div'}>`).join('')}</div>`
    : `<div class="empty"><span class="ic" style="background:var(--green-soft);color:var(--green)">${ic('check', 30, 2.6)}</span><h3>كله سليم</h3><span class="sm">مفيش أي حاجة غريبة في الحساب أو البيانات</span></div>`}
    <div class="small muted" style="line-height:1.7">${ic('info', 14)} الحساب نفسه بيتعمل من الأول بعد أي تعديل (الحصص المحسوبة × سعر الشهر − الدفعات)، فمفيش أرقام بتتجمع غلط مع الوقت. الفحص ده بيدوّر على أخطاء في البيانات اللي اتدخلت.</div>
    <button class="btn ghost" data-close>تمام</button>`);
};

/* إضافة / تعديل مادة */
ACT.editSubject = el => {
  const st = App.st, list = st.settings.subjects || [];
  const c = el.dataset.id ? list.find(x => x.id === el.dataset.id) : null;
  const groups = c ? st.groups.filter(g => g.subjectId === c.id) : [];
  const enr = c ? st.students.filter(s => s.enrollments.some(e => e.subjectId === c.id)) : [];
  const used = groups.length || enr.length;
  const sh = sheet(`<h2>${c ? 'تعديل المادة' : 'مادة جديدة'}</h2>
    <label class="field">اسم المادة<input class="input" id="cs-n" value="${esc(c ? c.name : '')}" placeholder="مثلاً: رياضيات" autofocus></label>
    <div class="grid2">
      <label class="field">السعر في الشهر<input class="input num" type="number" inputmode="numeric" id="cs-p" value="${c ? c.price : ''}" placeholder="مثلاً 250" style="font-weight:700"></label>
      <label class="field">اسم مختصر<input class="input" id="cs-s" value="${esc(c ? c.short || '' : '')}" placeholder="يظهر في الجدول"></label>
    </div>
    <div class="field">الصف<div class="seg" id="cs-g">${[1, 2, 3].map(g => `<button type="button" data-g="${g}" class="${(c ? +c.grade : 1) === g ? 'on' : ''}" ${used ? 'disabled' : ''}>${['', 'الأول', 'الثاني', 'الثالث'][g]}</button>`).join('')}</div>
      <span class="hint">${used ? 'الصف مش بيتغير بعد ما المادة يبقى ليها مجموعات أو طلاب' : 'المادة هتظهر لطلاب الصف ده لما تضيفهم'}</span></div>
    <label class="row check-card" style="flex-direction:row;padding:12px;cursor:pointer;gap:10px"><input type="checkbox" id="cs-pj" ${c && c.project ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--green)"><span class="grow stack" style="gap:2px"><span class="b sm">مادة مشروع تخرج</span><span class="small muted">بيظهرلها تاب "المشروع": المستلزمات، تقييم الأسئلة، والدرجات من ١٠٠</span></span></label>
    ${c && used ? `<div class="banner amber">${ic('info', 18)}<span>تغيير السعر بيأثر على كل حسابات المادة دي (القديمة والجديدة).</span></div>` : ''}
    <div class="grid2">${c ? `<button class="btn danger-ghost" id="cs-del">${ic('trash', 18)} حذف المادة</button>` : '<button class="btn ghost" data-close>رجوع</button>'}<button class="btn" id="cs-ok">${ic('check', 18)} حفظ</button></div>`);
  let grade = c ? +c.grade : 1;
  $('#cs-g', sh.el).onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; grade = +b.dataset.g; $$('#cs-g button', sh.el).forEach(x => x.classList.toggle('on', x === b)); };
  $('#cs-ok', sh.el).onclick = () => {
    const name = $('#cs-n', sh.el).value.trim().replace(/\s+/g, ' '), short = $('#cs-s', sh.el).value.trim(), pv = $('#cs-p', sh.el).value, price = Math.round(+pv), project = $('#cs-pj', sh.el).checked;
    if (!name) return toast('اكتب اسم المادة', { type: 'err', sound: 'err' });
    if (pv === '' || !(price >= 0)) return toast('اكتب سعر المادة في الشهر', { type: 'err', sound: 'err' });
    if (list.some(x => x.name === name && (!c || x.id !== c.id))) return toast('فيه مادة بنفس الاسم', { type: 'err', sound: 'err' });
    sh.close();
    commit(S => {
      const data = { name, short: short || name.split(' ')[0], price, grade, project };
      if (c) Object.assign(S.settings.subjects.find(x => x.id === c.id), data);
      else S.settings.subjects.push(Object.assign({ id: 'sb' + E.uid(S), created: E.today() }, data));
    }, c ? 'المادة اتعدلت' : 'المادة اتضافت — اعملها مجموعة (اليوم والساعة) من "المجموعات"', { ms: 4500 });
  };
  if (c) $('#cs-del', sh.el).onclick = async () => {
    sh.close();
    const active = enr.filter(s => s.enrollments.some(e => e.subjectId === c.id && !e.endDate));
    const bundles = (st.settings.bundles || []).filter(b => b.subjectIds.includes(c.id));
    const text = used ? `هيتمسح مع المادة:<br>• <b>${groups.length}</b> ${groups.length === 1 ? 'مجموعة' : 'مجموعات'} بمواعيدها وحصصها التعويضية<br>• اشتراك <b>${enr.length}</b> طالب في المادة دي (حصصها وحسابها)${bundles.length ? '<br>• ' + bundles.map(b => '«' + esc(b.name) + '»').join('، ') + ' هيتمسح (المواد الباقية فيه هترجع لسعرها العادي — تقدر تعمل عرض جديد ليها)' : ''}<br><br>الطلاب نفسهم ودفعاتهم مش هيتمسحوا — الفلوس اللي دفعوها للمادة دي هتظهر رصيد ليهم.${active.length ? `<br><b style="color:var(--red)">${active.length} طالب لسه مشتركين فيها دلوقتي.</b>` : ''}` : 'المادة مش مستخدمة في أي مجموعة.' + (bundles.length ? '<br>' + bundles.map(b => '«' + esc(b.name) + '»').join('، ') + ' هيتمسح معاها.' : '');
    const ok = used ? await askAdmin('حذف مادة ' + c.name, { text, danger: true, ok: 'حذف المادة' }) : await confirmBox({ title: 'حذف ' + esc(c.name) + '؟', text, ok: 'حذف', danger: true, icon: 'trash' });
    if (!ok) return;
    if (used) await Backup.add(App.st, 'قبل حذف مادة ' + c.name).catch(() => {});
    const gids = new Set(groups.map(g => g.id));
    commit(S => {
      S.settings.subjects = S.settings.subjects.filter(x => x.id !== c.id);
      // العرض اللي فيه المادة دي بيتمسح (سعره كان محسوب على المواد كلها) — تقدر تعمل عرض جديد للمواد الباقية
      S.settings.bundles = (S.settings.bundles || []).filter(b => !b.subjectIds.includes(c.id));
      S.groups = S.groups.filter(g => !gids.has(g.id));
      S.makeups = (S.makeups || []).filter(m => !gids.has(m.groupId));
      Object.keys(S.attendance).forEach(k => { if (gids.has(k.split('@')[0])) delete S.attendance[k]; });
      Object.keys(S.overrides || {}).forEach(k => { if (gids.has(k.split('@')[0])) delete S.overrides[k]; });
      (S.questions || []).forEach(q => { if (q.groupIds) q.groupIds = q.groupIds.filter(id => !gids.has(id)); });
      (S.projectItems || []).forEach(q => { if (q.groupIds) q.groupIds = q.groupIds.filter(id => !gids.has(id)); });
      S.students.forEach(s => {
        if (!s.enrollments.some(e => e.subjectId === c.id)) return;
        s.enrollments = s.enrollments.filter(e => e.subjectId !== c.id);
        if (typeof logEvent === 'function') logEvent(S, s.id, 'withdraw', 'اتمسحت مادة ' + c.name + ' من التطبيق (ومعاها اشتراكه فيها)');
        if (!s.enrollments.some(e => !e.endDate)) s.status = s.enrollments.length ? 'withdrawn' : s.status;
      });
    }, 'المادة اتمسحت' + (used ? ' بمجموعاتها' : ''), { type: 'warn', ms: 4500 });
  };
};

/* إضافة / تعديل عرض (مجموعة مواد بسعر واحد) */
ACT.editBundle = el => {
  const st = App.st, list = st.settings.bundles || [];
  const b = el.dataset.id ? list.find(x => x.id === el.dataset.id) : null;
  const sh = sheet(`<h2>${b ? 'تعديل العرض' : 'عرض جديد'}</h2>
    <label class="field">اسم العرض<input class="input" id="bd-n" value="${esc(b ? b.name : '')}" placeholder="مثلاً: عرض الصف الثاني" autofocus></label>
    <div class="field">مواد العرض<div style="display:flex;flex-direction:column;gap:6px">${[1, 2, 3].filter(gr => E.SUBJECTS.some(x => x.grade === gr)).map(gr => `<div class="small muted b">${E.GRADES[gr]}</div>${E.SUBJECTS.filter(x => x.grade === gr).map(x => `<label class="row check-card" style="flex-direction:row;padding:10px 12px;cursor:pointer;gap:10px"><input type="checkbox" value="${x.id}" ${b && b.subjectIds.includes(x.id) ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--green)"><span class="grow">${esc(x.name)}</span><span class="small muted num">${money(x.price)}</span></label>`).join('')}`).join('')}</div></div>
    <label class="field">سعر العرض في الشهر<input class="input num" type="number" inputmode="numeric" id="bd-p" value="${b ? b.price : ''}" style="font-weight:700;font-size:20px"></label>
    <label class="row check-card" style="flex-direction:row;padding:12px;cursor:pointer;gap:10px"><input type="checkbox" id="bd-one" ${!b || b.oneBill !== false ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--green)"><span class="grow stack" style="gap:2px"><span class="b sm">مطالبة واحدة بسعر العرض كل شهر</span><span class="small muted">أول ما أي مادة تبدأ شهرها الجديد، سعر العرض كله بيتطلب مرة واحدة. لو شلتها، كل مادة بتتطلب بنصيبها لما شهرها يبدأ.</span></span></label>
    <div id="bd-prev" class="small muted"></div>
    <div class="grid2">${b ? `<button class="btn danger-ghost" id="bd-del">${ic('trash', 18)} حذف العرض</button>` : '<button class="btn ghost" data-close>رجوع</button>'}<button class="btn" id="bd-ok">${ic('check', 18)} حفظ</button></div>`);
  const ids = () => $$('input[type=checkbox]:checked', sh.el).map(x => x.value);
  const prev = () => { const I = ids(), base = I.reduce((a, id) => a + E.SUBJ[id].price, 0), p = +$('#bd-p', sh.el).value || 0; $('#bd-prev', sh.el).innerHTML = I.length > 1 ? `${I.length} مواد · سعرهم من غير عرض ${money(base)}${p ? (p < base ? ` · <b style="color:var(--green-text)">توفير ${money(base - p)}</b>` : '') : ''}` : 'اختار مادتين على الأقل'; };
  sh.el.addEventListener('input', prev); sh.el.addEventListener('change', prev); prev();
  $('#bd-ok', sh.el).onclick = () => {
    const name = $('#bd-n', sh.el).value.trim(), I = ids(), pv = $('#bd-p', sh.el).value, price = Math.round(+pv), oneBill = $('#bd-one', sh.el).checked;
    if (!name) return toast('اكتب اسم العرض', { type: 'err', sound: 'err' });
    if (I.length < 2) return toast('اختار مادتين على الأقل', { type: 'err', sound: 'err' });
    if (pv === '' || !(price >= 0)) return toast('اكتب سعر العرض', { type: 'err', sound: 'err' });
    sh.close();
    commit(S => {
      S.settings.bundles = S.settings.bundles || [];
      if (b) Object.assign(S.settings.bundles.find(x => x.id === b.id), { name, subjectIds: I, price, oneBill });
      else S.settings.bundles.push({ id: 'bd' + E.uid(S), name, subjectIds: I, price, oneBill });
    }, b ? 'العرض اتعدل — الحسابات اتعادت' : 'العرض اتضاف');
  };
  if (b) $('#bd-del', sh.el).onclick = async () => {
    sh.close();
    if (!(await confirmBox({ title: 'حذف العرض؟', text: 'الطلاب اللي عليه هيتحسبوا بسعر كل مادة لوحدها (في كل الحسابات القديمة والجديدة).', ok: 'حذف', danger: true, icon: 'trash' }))) return;
    commit(S => { S.settings.bundles = S.settings.bundles.filter(x => x.id !== b.id); }, 'العرض اتحذف', { type: 'warn' });
  };
};
