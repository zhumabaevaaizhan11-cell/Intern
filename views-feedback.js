/* Обратная связь: анкета из файла usability-теста. Ответы уходят автору через общую базу страницы, а если запись недоступна, респондент копирует их текстом. */
const FB_QS = [
  { id: 'seq', type: 'scale', min: 1, max: 5, req: true, q: 'Насколько сложно было выполнить задачи?', lo: 'очень сложно', hi: 'очень легко' },
  { id: 'confusing', type: 'text', q: 'Что было самым непонятным или раздражающим?' },
  { id: 'liked', type: 'text', q: 'Что понравилось, что бы вы оставили без изменений?' },
  { id: 'missing', type: 'text', q: 'Чего вам не хватило на экранах?' },
  { id: 'instead', type: 'opt', req: true, q: 'Воспользовались бы вы этим сервисом вместо текущего способа?', opts: ['Да', 'Скорее да', 'Скорее нет', 'Нет'] },
  { id: 'why', type: 'text', q: 'Почему так?' },
  { id: 'nps', type: 'scale', min: 0, max: 10, req: true, q: 'Порекомендуете ли вы сервис коллегам или друзьям?', lo: 'точно нет', hi: 'точно да' }
];
const fbLink = role => h('div', { class: 'small' }, h('a', { href: '#' + (role === 'hr' ? 'hr' : 'st') + '-feedback' }, 'Оставить обратную связь о сайте'));

function fbText(role, a) {
  return ['Обратная связь о сайте Intern · ' + (role === 'hr' ? 'HR' : 'студент'), ...FB_QS.map(q => q.q + ' ' + (a[q.id] === undefined || a[q.id] === '' ? '—' : a[q.id]))].join('\n');
}

async function saveRemote(key, value) {
  const url = window.INTERN_FEEDBACK_URL;
  if (url) {
    const a = value.a || {};
    const lim0 = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000));
    await Promise.race([fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ts: value.ts, role: value.role, seq: a.seq, confusing: a.confusing, liked: a.liked, missing: a.missing, instead: a.instead, why: a.why, nps: a.nps }) }), lim0]);
    return;
  }
  const c = window.claude;
  if (!c || !c.use) throw new Error('no runtime');
  const lim = p => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
  const dbr = await lim(c.use('db')), user = await lim(c.use('user'));
  if (!dbr || !user) throw new Error('no db');
  const ref = dbr.doc('responses/' + await user.id());
  const old = await lim(ref.get());
  await lim(ref.set({ ...(old.exists ? old.data() : {}), [key]: value }));
}

function viewFeedback(role) {
  const u = me();
  const K = 'fb_' + role;
  const F = draft(K, { a: {} });
  const E = drafts[K + 'Err'] || (drafts[K + 'Err'] = {});
  const rec = (db.feedback || []).find(x => x.userId === u.id && x.role === role);
  const crumbHome = role === 'hr' ? 'Кабинет HR' : 'Стажировки';
  const out = [pageHead('Обратная связь о сайте', 'Несколько вопросов после того, как вы попробовали сайт. Около 2 минут, ответы без имени.')];

  if (rec) {
    const card = h('div', { class: 'card', style: 'max-width:720px' }, pill('Ответ отправлен', 'ok'),
      h('h3', null, 'Спасибо!'),
      h('p', { class: 'small' }, rec.remote === true ? 'Ответы сохранены, автор их увидит.' : rec.remote === null ? 'Сохраняем…'
        : 'Автоматически сохранить не получилось. Нажмите «Скопировать ответы» и отправьте их автору сайта сообщением.'));
    if (rec.remote === false) {
      const txt = h('textarea', { rows: 9, readonly: '', 'aria-label': 'Ваши ответы', style: 'font:500 14px var(--font);width:100%;border:1px solid #cfd3e2;border-radius:10px;padding:10px' });
      txt.value = fbText(role, rec.a);
      card.append(txt, h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn pri', onclick: async e => {
        try { await navigator.clipboard.writeText(txt.value); e.target.textContent = 'Скопировано'; } catch (err) { txt.focus(); txt.select(); e.target.textContent = 'Выделено: нажмите Ctrl+C'; }
      } }, 'Скопировать ответы')));
    }
    card.append(h('div', null, h('button', { type: 'button', class: 'btn sm', onclick: () => { db.feedback = db.feedback.filter(x => x !== rec); persist(); delete drafts[K]; renderApp(); } }, 'Заполнить заново')));
    out.push(card);
    return out;
  }

  const form = h('div', { class: 'card', style: 'max-width:720px' });
  FB_QS.forEach(q => {
    if (q.type === 'text') {
      form.append(field({ id: 'fb-' + q.id, label: q.q, rows: 3, value: F.a[q.id] || '', onInput: v => { F.a[q.id] = v; } }));
    } else {
      const opts = q.type === 'scale' ? Array.from({ length: q.max - q.min + 1 }, (_, i) => String(q.min + i)) : q.opts;
      form.append(choice({ label: q.q + (q.lo ? ' (' + q.min + ' — ' + q.lo + ', ' + q.max + ' — ' + q.hi + ')' : ''), required: q.req, value: F.a[q.id],
        error: E[q.id], options: opts.map(o => ({ v: o, t: o })), onPick: v => { F.a[q.id] = v; delete E[q.id]; renderApp(); } }));
    }
  });
  form.append(h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn pri', onclick: send }, 'Отправить')));
  out.push(form);
  return out;

  async function send() {
    Object.keys(E).forEach(k => delete E[k]);
    FB_QS.filter(q => q.req && (F.a[q.id] === undefined || F.a[q.id] === '')).forEach(q => { E[q.id] = 'Выберите ответ.'; });
    if (Object.keys(E).length) { renderApp(); const e = document.querySelector('.err'); if (e) e.scrollIntoView({ block: 'center' }); return; }
    const r = { userId: u.id, role, a: { ...F.a }, ts: Date.now(), remote: null };
    db.feedback = db.feedback || []; db.feedback.push(r); persist(); delete drafts[K]; renderApp();
    try { await saveRemote('feedback_' + role, { role, a: r.a, ts: r.ts }); r.remote = true; } catch (e) { r.remote = false; }
    persist(); if (route() === role + '-feedback') renderApp();
  }
}
