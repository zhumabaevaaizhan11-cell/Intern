/* Экраны HR: список стажировок, создание, кандидаты, оценка и решение. */
function pageHead(title, sub, actions) {
  return h('div', { class: 'head' }, h('div', null, h('h1', null, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'row' }, actions) : null);
}
const goBtn = (route, text, cls) => h('a', { href: '#' + route, class: 'btn ' + (cls || '') }, text);
const notFound = (text, back, backText) => [emptyState('Не нашли страницу', text, goBtn(back, backText, 'pri'))];
const REASONS = ['Решение не выполняет требования задания', 'Качество решения ниже ожидаемого', 'Выбрали другого кандидата', 'Другая причина'];

function viewHrList() {
  const u = me();
  const list = internshipsOfHr(u.id).sort((a, b) => b.createdAt - a.createdAt);
  const out = [pageHead('Мои стажировки', 'Создайте стажировку с тестовым заданием и смотрите работы кандидатов.', [goBtn('hr-new', 'Создать стажировку', 'pri')])];
  if (!list.length) {
    out.push(emptyState('Пока нет стажировок', 'Опишите задание и критерии оценки, студенты увидят стажировку сразу после создания.', goBtn('hr-new', 'Создать стажировку', 'pri')));
    return out;
  }
  out.push(h('div', { class: 'grid' }, list.map(i => {
    const apps = appsOfInternship(i.id);
    const wait = apps.filter(a => a.status === 'submitted').length;
    return h('a', { href: '#hr-int-' + i.id, class: 'card', style: 'text-decoration:none;color:inherit' },
      h('div', { class: 'row between' }, h('h3', null, i.title), pill(i.open ? 'Набор открыт' : 'Набор закрыт', i.open ? 'ok' : 'gray')),
      h('div', { class: 'small muted' }, i.direction, ' · срок ', i.days, ' дн.', i.demo ? ' · ' : '', i.demo ? pill('Демо', 'demo') : null),
      h('div', { class: 'row' }, pill('Откликов: ' + apps.length, 'gray'), wait ? pill('Ждут проверки: ' + wait, 'wait') : null));
  })));
  return out;
}

function viewHrNew() {
  const f = draft('hrnew', { title: '', direction: 'Frontend', desc: '', task: '', days: '5', hours: '2', criteria: ['', '', ''], preview: false });
  const E = drafts.hrnewErr || (drafts.hrnewErr = {});
  const set = k => v => { f[k] = v; };
  const out = [pageHead('Новая стажировка', 'Студент увидит название, описание и задание. Критерии оценки видите только вы.')];
  const crit = h('div', { class: 'col' }, h('div', { class: 'lab', style: 'font-weight:700;font-size:14px' }, 'Критерии оценки', h('span', { class: 'req' }, ' *')),
    h('div', { class: 'hint' }, 'От 1 до 5 критериев. По каждому вы поставите оценку от 1 до 5.'));
  f.criteria.forEach((c, k) => {
    crit.append(h('div', { class: 'row', style: 'flex-wrap:nowrap' },
      h('div', { style: 'flex:1' }, field({ id: 'c' + k, label: 'Критерий ' + (k + 1), value: c, max: 100, placeholder: 'Например: читаемость кода', onInput: v => { f.criteria[k] = v; } })),
      f.criteria.length > 1 ? h('button', { type: 'button', class: 'btn sm dng', style: 'margin-top:26px', onclick: () => { f.criteria.splice(k, 1); renderApp(); } }, 'Убрать') : null));
  });
  if (E.criteria) crit.append(h('div', { class: 'err', role: 'alert' }, E.criteria));
  if (f.criteria.length < 5) crit.append(h('div', null, h('button', { type: 'button', class: 'btn sm', onclick: () => { f.criteria.push(''); renderApp(); } }, 'Добавить критерий')));

  const form = h('div', { class: 'card' },
    field({ id: 'title', label: 'Название стажировки', required: true, value: f.title, max: 90, placeholder: 'Стажёр frontend-разработчик', error: E.title, onInput: set('title') }),
    h('div', { class: 'two' },
      field({ id: 'dir', label: 'Направление', value: f.direction, options: DIRECTIONS, onInput: set('direction') }),
      field({ id: 'days', label: 'Срок выполнения, дней', required: true, type: 'number', min: 1, max: 30, value: f.days, error: E.days, hint: 'Считается с момента, когда студент взял задание.', onInput: set('days') })),
    field({ id: 'desc', label: 'О стажировке', required: true, rows: 4, value: f.desc, error: E.desc, placeholder: 'Чем будет заниматься стажёр, с кем работать, какой формат', onInput: set('desc') }),
    field({ id: 'task', label: 'Тестовое задание', required: true, rows: 6, value: f.task, error: E.task, max: 3000, placeholder: 'Что нужно сделать и что прислать в ответ', onInput: set('task') }),
    field({ id: 'hours', label: 'Сколько часов займёт задание', value: f.hours, options: ['1', '2', '3', '5', '8'], hint: 'Студент увидит это до отклика.', onInput: set('hours') }),
    crit);

  const side = h('div', { class: 'col' },
    h('div', { class: 'card' }, h('h3', null, 'Публикация'),
      h('p', { class: 'small muted' }, 'После публикации стажировка появится в списке студентов. Закрыть набор можно в любой момент.'),
      h('button', { type: 'button', class: 'btn pri', onclick: publish }, 'Опубликовать стажировку'),
      h('button', { type: 'button', class: 'btn', onclick: () => { f.preview = !f.preview; renderApp(); } }, f.preview ? 'Скрыть предпросмотр' : 'Как увидит студент')),
    f.preview ? previewCard(f) : null);
  out.push(h('div', { class: 'split' }, form, side));
  return out;

  function publish() {
    Object.keys(E).forEach(k => delete E[k]);
    const days = Number(f.days), crits = f.criteria.map(c => c.trim()).filter(Boolean);
    if (!f.title.trim()) E.title = 'Укажите название стажировки.';
    if (!f.desc.trim()) E.desc = 'Опишите стажировку в паре предложений.';
    if (f.task.trim().length < 20) E.task = 'Опишите задание подробнее: что сделать и что прислать (минимум 20 символов).';
    if (!Number.isInteger(days) || days < 1 || days > 30) E.days = 'Введите целое число дней от 1 до 30.';
    if (!crits.length) E.criteria = 'Добавьте хотя бы один критерий.';
    if (Object.keys(E).length) { renderApp(); focusFirstError(); if (E.criteria && !document.querySelector('[aria-invalid="true"]')) toast(E.criteria, true); return; }
    const i = { id: 'i' + uid(), hrId: me().id, company: me().company || 'Компания', title: f.title.trim(), direction: f.direction, desc: f.desc.trim(), task: f.task.trim(),
      days, hours: Number(f.hours), criteria: crits, open: true, createdAt: Date.now() };
    db.internships.push(i); persist();
    delete drafts.hrnew; delete drafts.hrnewErr;
    toast('Стажировка опубликована');
    go('hr-int-' + i.id);
  }
}

function previewCard(f) {
  return h('div', { class: 'card flat' }, h('div', { class: 'small muted' }, 'Так увидит студент'),
    h('h3', null, f.title.trim() || 'Название стажировки'),
    h('div', { class: 'small muted' }, f.direction, ' · срок ', f.days || '…', ' дн. · задание на ~', f.hours, ' ч'),
    h('p', { class: 'review small' }, f.desc.trim() || 'Описание стажировки'),
    h('h3', { style: 'font-size:14px' }, 'Задание'),
    h('p', { class: 'review small' }, f.task.trim() || 'Текст задания'));
}

function viewHrInt(id) {
  const i = internshipById(id);
  if (!i || i.hrId !== me().id) return notFound('Такой стажировки нет или она принадлежит другому HR.', 'hr', 'К моим стажировкам');
  const F = draft('hrint_' + id, { filter: 'all' });
  const apps = appsOfInternship(id).sort((a, b) => (b.submittedAt || b.appliedAt) - (a.submittedAt || a.appliedAt));
  const count = s => apps.filter(a => a.status === s).length;
  const out = [pageHead(i.title, i.direction + ' · срок ' + i.days + ' дн. · задание на ~' + i.hours + ' ч', [
    h('button', { type: 'button', class: 'btn', onclick: () => { i.open = !i.open; persist(); toast(i.open ? 'Набор открыт' : 'Набор закрыт'); renderApp(); } }, i.open ? 'Закрыть набор' : 'Открыть набор')])];
  out.push(h('div', { class: 'stat' },
    h('div', null, h('b', null, apps.length), h('span', null, 'Всего откликов')),
    h('div', null, h('b', null, count('submitted')), h('span', null, 'Ждут проверки')),
    h('div', null, h('b', null, count('invited') + count('confirmed')), h('span', null, 'Приглашены')),
    h('div', null, h('b', null, count('rejected')), h('span', null, 'Отказ'))));
  out.push(h('div', { class: 'card' }, h('h3', null, 'Задание для кандидатов'), h('p', { class: 'review' }, i.task),
    h('div', { class: 'small muted' }, 'Критерии: ', i.criteria.join('; '))));

  if (!apps.length) {
    out.push(emptyState('Откликов пока нет', 'Когда студент возьмёт задание и сдаст решение, он появится здесь. Чтобы потренироваться, добавьте демо-кандидата с готовым решением.',
      h('button', { type: 'button', class: 'btn pri', onclick: () => { addDemoCandidate(id); toast('Демо-кандидат добавлен'); renderApp(); } }, 'Добавить демо-кандидата')));
    return out;
  }
  const filters = [['all', 'Все'], ['submitted', 'Ждут проверки'], ['applied', 'Выполняют'], ['invited', 'Приглашены'], ['rejected', 'Отказ']];
  const shown = apps.filter(a => F.filter === 'all' || a.status === F.filter || (F.filter === 'invited' && a.status === 'confirmed'));
  const tbl = h('table', null,
    h('thead', null, h('tr', null, ['Кандидат', 'Статус', 'Оценка', 'Сдано', ''].map(t => h('th', null, t)))),
    h('tbody', null, shown.map(a => {
      const st = userById(a.studentId);
      return h('tr', null,
        h('td', null, h('b', null, st ? st.name : 'Кандидат'), a.demo ? ' ' : '', a.demo ? pill('Демо', 'demo') : null),
        h('td', null, pill(STATUS_HR[a.status], STATUS_TONE[a.status])),
        h('td', { class: 'num' }, fmtScore(avgScore(a))),
        h('td', null, a.submittedAt ? fmtDate(a.submittedAt) : '—'),
        h('td', null, goBtn('hr-app-' + a.id, a.status === 'submitted' ? 'Проверить' : 'Открыть', 'sm' + (a.status === 'submitted' ? ' pri' : ''))));
    })));
  out.push(h('div', { class: 'card' },
    h('div', { class: 'row between' }, h('h3', null, 'Кандидаты'),
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Фильтр по статусу' }, filters.map(([k, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(F.filter === k), onclick: () => { F.filter = k; renderApp(); } }, t)))),
    shown.length ? h('div', { class: 'tablewrap' }, tbl) : h('p', { class: 'muted' }, 'В этом статусе кандидатов нет.'),
    h('div', null, h('button', { type: 'button', class: 'btn sm', onclick: () => { addDemoCandidate(id); toast('Демо-кандидат добавлен'); renderApp(); } }, 'Добавить демо-кандидата'))));
  return out;
}

function viewHrApp(id) {
  const a = appById(id), i = a && internshipById(a.internshipId), st = a && userById(a.studentId);
  if (!a || !i || i.hrId !== me().id) return notFound('Такого отклика нет или он относится к стажировке другого HR.', 'hr', 'К моим стажировкам');
  const locked = a.status !== 'submitted';
  const out = [pageHead(st ? st.name : 'Кандидат', i.title, [pill(STATUS_HR[a.status], STATUS_TONE[a.status])])];

  const link = safeUrl(a.link);
  const left = h('div', { class: 'col' },
    h('div', { class: 'card' }, h('h3', null, 'Кандидат'),
      h('dl', { class: 'kv' },
        h('dt', null, 'Учёба'), h('dd', null, st ? [st.university || '—', ' · ', st.course || '—'].join('') : '—'),
        h('dt', null, 'Резюме'), h('dd', null, st && safeUrl(st.cv) ? h('a', { href: st.cv.trim(), target: '_blank', rel: 'noopener' }, st.cv.trim()) : (st && st.cv) || '—'),
        h('dt', null, 'О себе'), h('dd', { class: 'review' }, (st && st.about) || '—'))),
    h('div', { class: 'card' }, h('h3', null, 'Решение'),
      a.status === 'applied' ? h('div', { class: 'note warn' }, 'Кандидат ещё не сдал решение. Срок: до ' + fmtDate(dueAt(a)) + '.') : [
        h('dl', { class: 'kv' },
          h('dt', null, 'Сдано'), h('dd', null, fmtDateTime(a.submittedAt)),
          h('dt', null, 'Ссылка'), h('dd', null, link ? h('a', { href: link, target: '_blank', rel: 'noopener' }, link) : a.link),
          h('dt', null, 'Как делал'), h('dd', { class: 'review' }, a.note || '—'))]),
    h('div', { class: 'card flat' }, h('h3', { style: 'font-size:14px' }, 'Задание'), h('p', { class: 'review small' }, i.task)));

  const right = h('div', { class: 'col' });
  const scoreCard = h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h3', null, 'Ваша оценка'), h('b', { style: 'font-size:26px;color:var(--acc)' }, fmtScore(avgScore(a)))));
  i.criteria.forEach((c, k) => {
    scoreCard.append(h('div', { class: 'col', style: 'gap:6px' }, h('div', { style: 'font-weight:700;font-size:14px' }, c),
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Оценка: ' + c }, [1, 2, 3, 4, 5].map(v =>
        h('button', { type: 'button', 'aria-pressed': String((a.scores || [])[k] === v), disabled: locked || a.status === 'applied',
          onclick: () => { a.scores = a.scores || []; a.scores[k] = v; persist(); renderApp(); } }, v)))));
  });
  const cm = h('div', { class: 'fld' }, h('label', { for: 'f-cm' }, 'Заметка для себя'), h('textarea', { id: 'f-cm', rows: 3, maxlength: 1000, disabled: locked && a.status === 'applied' }));
  cm.querySelector('textarea').value = a.comment || '';
  cm.querySelector('textarea').addEventListener('input', e => { a.comment = e.target.value; persist(); });
  scoreCard.append(cm);
  right.append(scoreCard);

  const dec = h('div', { class: 'card' }, h('h3', null, 'Решение по кандидату'));
  if (a.status === 'submitted') {
    const ready = allScored(a);
    dec.append(ready ? null : h('div', { class: 'note warn' }, 'Оцените все ' + i.criteria.length + ' критерия, чтобы принять решение.'));
    dec.append(h('button', { type: 'button', class: 'btn pri', disabled: !ready, onclick: () => inviteModal(a) }, 'Пригласить на интервью'),
      h('button', { type: 'button', class: 'btn', disabled: !ready, onclick: () => rejectModal(a) }, 'Отказать с причиной'));
  } else if (a.decision) {
    const d = a.decision;
    dec.append(d.type === 'invite'
      ? h('div', { class: 'note ok' }, 'Приглашение отправлено на ' + fmtDateTime(d.time) + (a.status === 'confirmed' ? '. Кандидат подтвердил участие.' : '. Ждём подтверждения кандидата.'))
      : h('div', { class: 'note warn' }, 'Отказ отправлен. Причина: ' + d.reason + (d.comment ? '. ' + d.comment : '')));
  } else dec.append(h('p', { class: 'small muted' }, 'Решение можно принять после того, как кандидат сдаст работу.'));
  if (a.decision) dec.append(fbLink('hr'));
  right.append(dec);
  out.push(h('div', { class: 'split' }, left, right));
  return out;
}

function inviteModal(a) {
  const S = { time: '', message: 'Здравствуйте! Нам понравилось ваше решение. Приглашаем на интервью, чтобы разобрать его вместе.', err: {} };
  modal({
    title: 'Приглашение на интервью',
    build: () => h('div', { class: 'col' },
      field({ id: 'time', label: 'Дата и время интервью', type: 'datetime-local', required: true, value: S.time, error: S.err.time, onInput: v => { S.time = v; } }),
      field({ id: 'msg', label: 'Сообщение кандидату', rows: 4, value: S.message, onInput: v => { S.message = v; }, hint: 'Кандидат увидит его на сайте. Письмо в демо-версии не отправляется.' })),
    actions: [{ label: 'Отмена' }, {
      label: 'Отправить приглашение', primary: true, onClick: (close, rerender) => {
        S.err = {}; const t = new Date(S.time).getTime();
        if (!S.time || isNaN(t)) S.err.time = 'Выберите дату и время.';
        else if (t < Date.now()) S.err.time = 'Выберите время в будущем.';
        if (S.err.time) { rerender(); focusFirstError(); return false; }
        a.decision = { type: 'invite', time: t, message: S.message.trim(), at: Date.now() }; a.status = 'invited'; persist();
        toast('Приглашение отправлено'); renderApp();
      }
    }]
  });
}

function rejectModal(a) {
  const S = { reason: '', comment: '', err: {} };
  modal({
    title: 'Отказ с причиной',
    build: rerender => h('div', { class: 'col' },
      choice({ label: 'Основная причина', required: true, stacked: true, value: S.reason, error: S.err.reason, options: REASONS.map(r => ({ v: r, t: r })), onPick: v => { S.reason = v; rerender(); } }),
      field({ id: 'rc', label: S.reason === 'Другая причина' ? 'Что именно' : 'Комментарий (по желанию)', required: S.reason === 'Другая причина', rows: 3, value: S.comment, error: S.err.comment,
        placeholder: 'Что получилось хорошо и что подтянуть', onInput: v => { S.comment = v; } })),
    actions: [{ label: 'Отмена' }, {
      label: 'Отправить отказ', danger: true, onClick: (close, rerender) => {
        S.err = {};
        if (!S.reason) S.err.reason = 'Выберите причину, кандидат её увидит.';
        else if (S.reason === 'Другая причина' && !S.comment.trim()) S.err.comment = 'Опишите причину своими словами.';
        if (Object.keys(S.err).length) { rerender(); focusFirstError(); return false; }
        a.decision = { type: 'reject', reason: S.reason, comment: S.comment.trim(), at: Date.now() }; a.status = 'rejected'; persist();
        toast('Отказ отправлен'); renderApp();
      }
    }]
  });
}
