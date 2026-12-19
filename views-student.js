/* Экраны студента: каталог стажировок, отклик, выполнение задания, результат, профиль. */
function profileComplete(u) { return !!(u.university && u.university.trim() && u.cv && u.cv.trim()); }

function viewStList() {
  const u = me();
  const F = draft('stlist', { q: '', dir: 'Все' });
  const mine = appsOfStudent(u.id);
  const out = [pageHead('Стажировки', 'Выберите стажировку, откликнитесь и выполните тестовое задание прямо на платформе.')];
  const filt = h('div', { class: 'card' }, h('div', { class: 'two' },
    field({ id: 'q', label: 'Поиск', value: F.q, placeholder: 'Название или компания', onInput: v => { F.q = v; fillList(); } }),
    field({ id: 'dir', label: 'Направление', value: F.dir, options: ['Все', ...DIRECTIONS], onInput: v => { F.dir = v; fillList(); } })));
  const box = h('div', { class: 'col' });
  out.push(filt, box);
  if (!profileComplete(u)) out.splice(1, 0, h('div', { class: 'note warn' }, 'Чтобы откликнуться, заполните ', h('a', { href: '#st-profile' }, 'профиль'), ': учёба и резюме.'));
  fillList();
  return out;

  function fillList() {
    const q = F.q.trim().toLowerCase();
    const list = db.internships.filter(i => i.open && (F.dir === 'Все' || i.direction === F.dir) && (!q || (i.title + ' ' + i.company).toLowerCase().includes(q))).sort((a, b) => b.createdAt - a.createdAt);
    box.replaceChildren(list.length ? h('div', { class: 'grid' }, list.map(i => {
      const app = mine.find(a => a.internshipId === i.id);
      return h('a', { href: '#st-int-' + i.id, class: 'card', style: 'text-decoration:none;color:inherit' },
        h('div', { class: 'row between' }, h('h3', null, i.title), app ? pill(STATUS_ST[app.status], STATUS_TONE[app.status]) : null),
        h('div', { class: 'small muted' }, i.company, ' · ', i.direction),
        h('p', { class: 'small' }, i.desc.length > 120 ? i.desc.slice(0, 120) + '…' : i.desc),
        h('div', { class: 'row' }, pill('Срок ' + i.days + ' дн.', 'gray'), pill('Задание ~' + i.hours + ' ч', 'gray'), i.demo ? pill('Демо', 'demo') : null));
    })) : emptyState('Ничего не нашли', 'Измените запрос или направление.'));
  }
}

function viewStInt(id) {
  const i = internshipById(id), u = me();
  if (!i) return notFound('Такой стажировки нет.', 'st', 'К стажировкам');
  const app = appsOfStudent(u.id).find(a => a.internshipId === id);
  const out = [pageHead(i.title, i.company + ' · ' + i.direction, [i.demo ? pill('Демо', 'demo') : null, pill(i.open ? 'Набор открыт' : 'Набор закрыт', i.open ? 'ok' : 'gray')])];
  out.push(h('div', { class: 'split' },
    h('div', { class: 'col' },
      h('div', { class: 'card' }, h('h3', null, 'О стажировке'), h('p', { class: 'review' }, i.desc)),
      h('div', { class: 'card' }, h('h3', null, 'Тестовое задание'), h('p', { class: 'review' }, i.task),
        h('div', { class: 'small muted' }, 'Критерии, по которым оценят работу: ', i.criteria.join('; ')))),
    h('div', { class: 'card' }, h('h3', null, 'Как это работает'),
      h('ul', { class: 'list small' }, h('li', null, 'Срок на задание: ', i.days, ' дн. после отклика.'), h('li', null, 'Время на задание: около ', i.hours, ' ч.'),
        h('li', null, 'Решение отправляете здесь же, HR получает его вместе с вашим резюме.'), h('li', null, 'Ответ придёт на сайт: приглашение или отказ с причиной.')),
      applyBlock())));
  return out;

  function applyBlock() {
    if (app) return [h('div', { class: 'note' }, 'Вы откликнулись: ' + STATUS_ST[app.status] + '.'), goBtn('st-app-' + app.id, 'Открыть мой отклик', 'pri')];
    if (!i.open) return h('div', { class: 'note warn' }, 'Набор закрыт, откликнуться нельзя.');
    if (!profileComplete(u)) return [h('div', { class: 'note warn' }, 'Сначала заполните профиль: учёба и резюме. HR увидит их вместе с решением.'), goBtn('st-profile', 'Заполнить профиль', 'pri')];
    return h('button', { type: 'button', class: 'btn pri', onclick: () => {
      const a = { id: 'a' + uid(), internshipId: i.id, studentId: u.id, status: 'applied', appliedAt: Date.now(), submittedAt: null, link: '', note: '', scores: i.criteria.map(() => 0), comment: '', decision: null };
      db.applications.push(a); persist(); toast('Вы откликнулись. Задание готово'); go('st-app-' + a.id);
    } }, 'Откликнуться и взять задание');
  }
}

function viewStMy() {
  const u = me();
  const list = appsOfStudent(u.id).sort((a, b) => b.appliedAt - a.appliedAt);
  const out = [pageHead('Мои отклики', 'Здесь видно, что делать дальше и что решил HR.')];
  if (!list.length) { out.push(emptyState('Откликов пока нет', 'Выберите стажировку и возьмите тестовое задание.', goBtn('st', 'Смотреть стажировки', 'pri'))); return out; }
  out.push(h('div', { class: 'card' }, h('div', { class: 'tablewrap' }, h('table', null,
    h('thead', null, h('tr', null, ['Стажировка', 'Статус', 'Срок', ''].map(t => h('th', null, t)))),
    h('tbody', null, list.map(a => {
      const i = internshipById(a.internshipId);
      return h('tr', null, h('td', null, h('b', null, i ? i.title : 'Стажировка'), h('div', { class: 'small muted' }, i ? i.company : '')),
        h('td', null, pill(STATUS_ST[a.status], STATUS_TONE[a.status])),
        h('td', null, a.status === 'applied' ? 'до ' + fmtDate(dueAt(a)) : '—'),
        h('td', null, goBtn('st-app-' + a.id, a.status === 'applied' ? 'Выполнить' : 'Открыть', 'sm' + (a.status === 'applied' || a.status === 'invited' ? ' pri' : ''))));
    }))))));
  return out;
}

function viewStApp(id) {
  const a = appById(id), i = a && internshipById(a.internshipId);
  if (!a || !i || a.studentId !== me().id) return notFound('Такого отклика нет.', 'st-my', 'К моим откликам');
  const E = drafts['sterr_' + id] || (drafts['sterr_' + id] = {});
  const order = ['applied', 'submitted', 'result'];
  const stepNow = a.status === 'applied' ? 0 : a.status === 'submitted' ? 1 : 2;
  const out = [pageHead(i.title, i.company, [pill(STATUS_ST[a.status], STATUS_TONE[a.status])])];
  out.push(h('ol', { class: 'steps', 'aria-label': 'Этапы' }, ['Задание', 'Проверка HR', 'Результат'].map((t, k) => h('li', { class: k < stepNow ? 'done' : k === stepNow ? 'now' : '' }, (k + 1) + '. ' + t))));

  const overdue = a.status === 'applied' && Date.now() > dueAt(a);
  const left = h('div', { class: 'col' }, h('div', { class: 'card' }, h('h3', null, 'Задание'), h('p', { class: 'review' }, i.task),
    h('div', { class: 'small muted' }, 'Критерии: ', i.criteria.join('; '), '. Срок: до ', fmtDate(dueAt(a)), '.')));

  if (a.status === 'applied') {
    left.append(h('div', { class: 'card' }, h('h3', null, 'Ваше решение'),
      overdue ? h('div', { class: 'note warn' }, 'Срок вышел ' + fmtDate(dueAt(a)) + '. Отправить решение уже нельзя.') : null,
      field({ id: 'link', label: 'Ссылка на решение', required: true, value: a.link, placeholder: 'https://github.com/…', hint: 'Ссылка должна начинаться с https:// и открываться без входа.', error: E.link, onInput: v => { a.link = v; persist(); } }),
      field({ id: 'note', label: 'Как вы делали задание', rows: 4, value: a.note, placeholder: 'Коротко: какие решения приняли и чем пользовались, в том числе ИИ', hint: 'Пригодится на интервью. Черновик сохраняется автоматически.', onInput: v => { a.note = v; persist(); } }),
      h('div', { class: 'row stack' }, h('button', { type: 'button', class: 'btn pri', disabled: overdue, onclick: trySubmit }, 'Отправить решение'))));
  }

  const right = h('div', { class: 'col' });
  if (a.status === 'submitted') right.append(h('div', { class: 'card' }, h('h3', null, 'Решение отправлено'), h('p', { class: 'small' }, 'HR получил его ' + fmtDateTime(a.submittedAt) + ' вместе с вашим резюме. Ответ появится на этой странице.'),
    h('dl', { class: 'kv' }, h('dt', null, 'Ссылка'), h('dd', null, safeUrl(a.link) ? h('a', { href: a.link.trim(), target: '_blank', rel: 'noopener' }, a.link.trim()) : a.link))));
  if (a.status === 'invited') right.append(h('div', { class: 'card' }, pill('Приглашение', 'ok'), h('h3', null, 'Вас пригласили на интервью'),
    h('p', null, 'Время: ', h('b', null, fmtDateTime(a.decision.time))), a.decision.message ? h('p', { class: 'review small' }, a.decision.message) : null,
    h('button', { type: 'button', class: 'btn pri', onclick: () => { a.status = 'confirmed'; persist(); toast('Участие подтверждено'); renderApp(); } }, 'Подтвердить участие')));
  if (a.status === 'confirmed') right.append(h('div', { class: 'card' }, pill('Участие подтверждено', 'ok'), h('h3', null, 'Вы идёте на интервью'),
    h('p', null, 'Время: ', h('b', null, fmtDateTime(a.decision.time))), a.decision.message ? h('p', { class: 'review small' }, a.decision.message) : null));
  if (a.status === 'rejected') right.append(h('div', { class: 'card' }, pill('Отказ', 'warn'), h('h3', null, 'В этот раз без приглашения'),
    h('p', null, 'Причина: ', a.decision.reason), a.decision.comment ? h('p', { class: 'review small' }, a.decision.comment) : null,
    goBtn('st', 'Другие стажировки', 'pri')));
  if (a.status === 'applied') right.append(h('div', { class: 'card' }, h('h3', null, 'Что дальше'), h('p', { class: 'small muted' }, 'После отправки решение нельзя изменить. HR оценит работу по критериям и ответит приглашением или отказом с причиной.')));
  if (a.decision) right.append(h('div', { class: 'card flat' }, h('p', { class: 'small muted' }, 'Вы дошли до результата. Расскажите, как вам сайт.'), fbLink('st')));
  out.push(h('div', { class: 'split' }, left, right));
  return out;

  function trySubmit() {
    Object.keys(E).forEach(k => delete E[k]);
    if (!a.link.trim()) E.link = 'Добавьте ссылку на решение, без неё отправить нельзя.';
    else if (!safeUrl(a.link)) E.link = 'Ссылка должна начинаться с https:// и не содержать пробелов.';
    if (E.link) { renderApp(); focusFirstError(); return; }
    modal({ title: 'Отправить решение?', body: h('p', null, 'После отправки изменить ответ нельзя. Проверьте ссылку: ', h('b', { style: 'overflow-wrap:anywhere' }, a.link.trim())),
      actions: [{ label: 'Вернуться' }, { label: 'Да, отправить', primary: true, onClick: () => { a.link = a.link.trim(); a.status = 'submitted'; a.submittedAt = Date.now(); persist(); toast('Решение отправлено'); renderApp(); } }] });
  }
}

function viewStProfile() {
  const u = me();
  const f = draft('stprofile', { name: u.name, university: u.university || '', course: u.course || '3 курс', direction: u.direction || 'Frontend', cv: u.cv || '', about: u.about || '' });
  const E = drafts.stprofileErr || (drafts.stprofileErr = {});
  const set = k => v => { f[k] = v; };
  const out = [pageHead('Профиль', 'HR увидит эти данные вместе с вашим решением.')];
  out.push(h('div', { class: 'card', style: 'max-width:680px' },
    field({ id: 'name', label: 'Имя', required: true, value: f.name, error: E.name, autocomplete: 'name', onInput: set('name') }),
    h('div', { class: 'two' },
      field({ id: 'uni', label: 'Университет', required: true, value: f.university, error: E.university, placeholder: 'Название вуза', onInput: set('university') }),
      field({ id: 'course', label: 'Курс', options: COURSES, value: f.course, onInput: set('course') })),
    field({ id: 'pdir', label: 'Интересное направление', options: DIRECTIONS, value: f.direction, onInput: set('direction') }),
    field({ id: 'cv', label: 'Резюме', required: true, value: f.cv, error: E.cv, placeholder: 'Ссылка https://… или краткий текст', max: 300, hint: 'Ссылка на резюме или пара строк об опыте.', onInput: set('cv') }),
    field({ id: 'about', label: 'О себе', rows: 3, value: f.about, placeholder: 'Чем увлекаетесь, что уже делали', onInput: set('about') }),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn pri', onclick: save }, 'Сохранить профиль'))));
  return out;

  function save() {
    Object.keys(E).forEach(k => delete E[k]);
    if (!f.name.trim()) E.name = 'Укажите имя.';
    if (!f.university.trim()) E.university = 'Укажите университет.';
    if (!f.cv.trim()) E.cv = 'Добавьте резюме: ссылку или краткий текст.';
    if (Object.keys(E).length) { renderApp(); focusFirstError(); return; }
    Object.assign(u, { name: f.name.trim(), university: f.university.trim(), course: f.course, direction: f.direction, cv: f.cv.trim(), about: f.about.trim() });
    persist(); delete drafts.stprofile; delete drafts.stprofileErr; toast('Профиль сохранён'); renderApp();
  }
}
