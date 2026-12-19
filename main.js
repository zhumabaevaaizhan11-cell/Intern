/* Маршрутизация, шапка, хлебные крошки, вход, главная. Маршрут лежит в hash простыми именами: hr-int-<id>. */
const LOGIN_DEFAULTS = { role: 'hr', name: '', email: '', company: '' };

const route = () => (location.hash || '#home').slice(1) || 'home';
function parseRoute(r) {
  const p = r.split('-');
  if ((p[0] === 'hr' || p[0] === 'st') && (p[1] === 'int' || p[1] === 'app') && p[2]) return { name: p[0] + '-' + p[1], id: p[2] };
  return { name: r };
}
const roleHome = u => u.role === 'hr' ? 'hr' : 'st';
function go(r) { if (route() === r) renderApp(); else location.hash = '#' + r; }

const VIEWS = {
  home: viewHome, login: viewLogin, hr: viewHrList, 'hr-new': viewHrNew, 'hr-int': p => viewHrInt(p.id), 'hr-app': p => viewHrApp(p.id),
  st: viewStList, 'st-int': p => viewStInt(p.id), 'st-my': viewStMy, 'st-app': p => viewStApp(p.id), 'st-profile': viewStProfile,
  'hr-feedback': () => viewFeedback('hr'), 'st-feedback': () => viewFeedback('st')
};

function guard(p) {
  const u = me();
  const need = p.name === 'hr' || p.name.startsWith('hr-') ? 'hr' : p.name === 'st' || p.name.startsWith('st-') ? 'student' : null;
  if (need && !u) { drafts.next = route(); return 'login'; }
  if (need && u.role !== need) { toast('Эта страница для роли: ' + (need === 'hr' ? 'HR' : 'студент'), true); return roleHome(u); }
  if (p.name === 'login' && u) return roleHome(u);
  if (!VIEWS[p.name]) return u ? roleHome(u) : 'home';
  return null;
}

function crumbsFor(p) {
  const nm = id => { const a = appById(id), s = a && userById(a.studentId); return s ? s.name : 'Кандидат'; };
  switch (p.name) {
    case 'home': return [];
    case 'login': return [['Главная', 'home'], ['Вход']];
    case 'hr': return [['Кабинет HR']];
    case 'hr-new': return [['Кабинет HR', 'hr'], ['Новая стажировка']];
    case 'hr-int': { const i = internshipById(p.id); return [['Кабинет HR', 'hr'], [i ? i.title : 'Стажировка']]; }
    case 'hr-app': { const a = appById(p.id), i = a && internshipById(a.internshipId); return [['Кабинет HR', 'hr'], [i ? i.title : 'Стажировка', i ? 'hr-int-' + i.id : 'hr'], [nm(p.id)]]; }
    case 'st': return [['Стажировки']];
    case 'st-int': { const i = internshipById(p.id); return [['Стажировки', 'st'], [i ? i.title : 'Стажировка']]; }
    case 'st-my': return [['Стажировки', 'st'], ['Мои отклики']];
    case 'st-app': { const a = appById(p.id), i = a && internshipById(a.internshipId); return [['Стажировки', 'st'], ['Мои отклики', 'st-my'], [i ? i.title : 'Отклик']]; }
    case 'st-profile': return [['Стажировки', 'st'], ['Профиль']];
    case 'hr-feedback': return [['Кабинет HR', 'hr'], ['Обратная связь']];
    case 'st-feedback': return [['Стажировки', 'st'], ['Обратная связь']];
  }
  return [];
}

function renderChrome(p) {
  const u = me();
  const on = (n, ...more) => (p.name === n || more.some(m => p.name === m)) ? 'on' : '';
  const menu = !u ? [] : u.role === 'hr'
    ? [h('a', { href: '#hr', class: on('hr', 'hr-int', 'hr-app') }, 'Мои стажировки'), h('a', { href: '#hr-new', class: on('hr-new') }, 'Создать стажировку'), h('a', { href: '#hr-feedback', class: on('hr-feedback') }, 'Обратная связь')]
    : [h('a', { href: '#st', class: on('st', 'st-int') }, 'Стажировки'), h('a', { href: '#st-my', class: on('st-my', 'st-app') }, 'Мои отклики'), h('a', { href: '#st-profile', class: on('st-profile') }, 'Профиль'), h('a', { href: '#st-feedback', class: on('st-feedback') }, 'Обратная связь')];
  $('top').replaceChildren(h('div', { class: 'bar' },
    h('a', { href: '#' + (u ? roleHome(u) : 'home'), class: 'brand' }, h('i', null, 'I'), 'Intern'),
    h('nav', { class: 'menu', 'aria-label': 'Разделы' }, menu),
    u ? h('div', { class: 'who' }, h('span', null, u.name, ' ', h('small', null, u.role === 'hr' ? 'HR' : 'студент')), h('button', { type: 'button', class: 'btn sm', onclick: logout }, 'Выйти'))
      : (p.name === 'login' ? null : h('a', { href: '#login', class: 'btn sm pri' }, 'Войти'))));
  const c = crumbsFor(p);
  $('crumbs').hidden = c.length === 0;
  $('crumbs').replaceChildren(h('ol', null, c.map(([t, r], k) => h('li', null, r ? h('a', { href: '#' + r }, t) : h('span', { 'aria-current': 'page' }, t)))));
  document.title = c.length ? c[c.length - 1][0] + ' · Intern' : 'Intern, платформа стажировок';
}

function renderFoot() {
  $('foot').replaceChildren(...[
    h('span', null, 'Демо-версия: данные хранятся только в вашем браузере, письма не отправляются.'),
    me() ? h('a', { href: '#' + (me().role === 'hr' ? 'hr' : 'st') + '-feedback' }, 'Обратная связь о сайте') : null,
    h('button', { type: 'button', onclick: confirmReset }, 'Сбросить демо-данные'),
    ...(storageOk ? [] : [h('b', { style: 'color:var(--bad)' }, 'Браузер не сохраняет данные: после обновления страницы всё сбросится.')])].filter(Boolean));
}

function renderApp() {
  const y = window.scrollY;
  const r = route(), p = parseRoute(r), redir = guard(p);
  if (redir) { if (route() === redir) { renderApp(); } else location.hash = '#' + redir; return; }
  renderChrome(p);
  const view = VIEWS[p.name](p);
  $('app').replaceChildren(...[].concat(view).filter(Boolean));
  renderFoot();
  window.scrollTo(0, y);
}

function logout() { db.session = null; persist(); toast('Вы вышли'); go('home'); }
function confirmReset() {
  modal({ title: 'Сбросить демо-данные?', body: h('p', null, 'Все стажировки, отклики и аккаунты в этом браузере будут удалены, останутся только стартовые примеры.'),
    actions: [{ label: 'Отмена' }, { label: 'Сбросить', danger: true, onClick: () => { resetDb(); Object.keys(drafts).forEach(k => delete drafts[k]); toast('Данные сброшены'); go('home'); } }] });
}

/* ---------- Главная ---------- */
function viewHome() {
  const u = me();
  const pick = role => { draft('login', LOGIN_DEFAULTS).role = role; go('login'); };
  const card = (role, title, items, btnText) => h('div', { class: 'card' }, h('h2', null, title),
    h('ul', { class: 'list small muted' }, items.map(t => h('li', null, t))),
    u ? (u.role === role ? goBtn(roleHome(u), 'Перейти в кабинет', 'pri') : h('p', { class: 'small muted' }, 'Чтобы войти за другую роль, выйдите из аккаунта.'))
      : h('button', { type: 'button', class: 'btn pri', onclick: () => pick(role) }, btnText));
  return [
    h('div', { class: 'hero' }, h('h1', null, 'Стажировки, где тестовое задание выполняют прямо на платформе'),
      h('p', null, 'HR загружает задание, студент выполняет его на платформе, а HR получает результат и резюме в одной карточке.')),
    h('div', { class: 'roles' },
      card('hr', 'Я HR', ['Создайте стажировку с тестовым заданием', 'Оцените работы по своим критериям', 'Пригласите или откажите с причиной'], 'Войти как HR'),
      card('student', 'Я студент', ['Найдите стажировку по направлению', 'Выполните задание на платформе', 'Узнайте результат и причину решения'], 'Войти как студент')),
    h('div', { class: 'note' }, 'Хотите пройти путь целиком? Войдите как HR и создайте стажировку, затем выйдите и войдите как студент: откликнитесь, выполните задание и сдайте решение. После этого вернитесь в аккаунт HR и примите решение.')
  ];
}

/* ---------- Вход без пароля ---------- */
function viewLogin() {
  const f = draft('login', LOGIN_DEFAULTS);
  const E = drafts.loginErr || (drafts.loginErr = {});
  const set = k => v => { f[k] = v; };
  return [h('div', { class: 'auth col' }, h('h1', null, 'Вход в Intern'),
    h('div', { class: 'card' },
      choice({ label: 'Кто вы', value: f.role, options: [{ v: 'hr', t: 'HR' }, { v: 'student', t: 'Студент' }], onPick: v => { f.role = v; renderApp(); } }),
      field({ id: 'name', label: 'Имя', required: true, value: f.name, error: E.name, autocomplete: 'name', onInput: set('name') }),
      field({ id: 'email', label: 'Почта', required: true, type: 'email', value: f.email, error: E.email, autocomplete: 'email', onInput: set('email') }),
      f.role === 'hr' ? field({ id: 'company', label: 'Компания', required: true, value: f.company, error: E.company, onInput: set('company') }) : null,
      h('div', { class: 'hint' }, 'Пароль не нужен: это демо-версия. Аккаунт создаётся в вашем браузере, при повторном входе с той же почтой вы вернётесь к своим данным.'),
      h('button', { type: 'button', class: 'btn pri', onclick: submit }, 'Войти')))];

  function submit() {
    Object.keys(E).forEach(k => delete E[k]);
    const email = f.email.trim().toLowerCase();
    if (!f.name.trim()) E.name = 'Введите имя.';
    if (!/^\S+@\S+\.\S+$/.test(email)) E.email = 'Введите почту в формате name@example.com.';
    if (f.role === 'hr' && !f.company.trim()) E.company = 'Укажите компанию, студенты увидят её в стажировках.';
    if (Object.keys(E).length) { renderApp(); focusFirstError(); return; }
    let u = db.users.find(x => !x.demo && x.role === f.role && x.email === email);
    if (!u) {
      u = { id: 'u' + uid(), role: f.role, name: f.name.trim(), email };
      if (f.role === 'hr') u.company = f.company.trim();
      db.users.push(u);
    }
    db.session = u.id; persist();
    const next = drafts.next; delete drafts.next; delete drafts.login; delete drafts.loginErr;
    toast('Вы вошли как ' + (u.role === 'hr' ? 'HR' : 'студент'));
    const np = next && parseRoute(next);
    const ok = np && (np.name.startsWith(u.role === 'hr' ? 'hr' : 'st'));
    go(ok ? next : roleHome(u));
  }
}

/* ---------- Запуск ---------- */
function start(d) {
  const hot = window.claude && window.claude.hot;
  if (d && d.drafts) Object.assign(drafts, d.drafts);
  if (hot && hot.snapshot) hot.snapshot(() => ({ drafts }));
  window.addEventListener('hashchange', () => { renderApp(); window.scrollTo(0, 0); });
  renderApp();
}
window.claude && window.claude.hot && window.claude.hot.ready ? window.claude.hot.ready(start) : start((window.claude && window.claude.hot && window.claude.hot.data) || {});
