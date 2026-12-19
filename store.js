/* Данные сайта хранятся в localStorage браузера. Если он недоступен, работаем из памяти. */
const STORE_KEY = 'intern.site.v1';
const DIRECTIONS = ['Frontend', 'Backend', 'Аналитика данных', 'QA', 'Дизайн', 'Другое'];
const COURSES = ['1 курс', '2 курс', '3 курс', '4 курс', 'Магистратура', 'Выпускник'];
const STATUS_HR = { applied: 'Выполняет задание', submitted: 'Ждёт проверки', invited: 'Приглашён', rejected: 'Отказ', confirmed: 'Участие подтверждено' };
const STATUS_ST = { applied: 'Нужно выполнить задание', submitted: 'На проверке', invited: 'Вас пригласили', rejected: 'Отказ', confirmed: 'Участие подтверждено' };
const STATUS_TONE = { applied: 'wait', submitted: 'info', invited: 'ok', rejected: 'warn', confirmed: 'ok' };
const DAY = 86400000;

let db = null;
let storageOk = true;

const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);

function seedData() {
  const now = Date.now();
  return {
    session: null,
    users: [{ id: 'demohr', role: 'hr', name: 'Демо HR', email: 'demo-hr@example.com', company: 'Демо-компания', demo: true }],
    internships: [
      {
        id: 'd1', hrId: 'demohr', company: 'Демо-компания', demo: true, open: true, createdAt: now - 3 * DAY,
        title: 'Стажёр frontend-разработчик', direction: 'Frontend', days: 5, hours: 2,
        desc: 'Поможете делать интерфейсы внутреннего сервиса. Работа в команде с наставником, формат гибридный.',
        task: 'Сверстайте форму отклика на стажировку: поля имени, почты и ссылки на резюме, проверка ошибок и аккуратный вид на телефоне. Пришлите ссылку на репозиторий или демо.',
        criteria: ['Форма работает и проверяет ошибки', 'Читаемость кода', 'Вёрстка на телефоне']
      },
      {
        id: 'd2', hrId: 'demohr', company: 'Демо-компания', demo: true, open: true, createdAt: now - 2 * DAY,
        title: 'Стажёр-аналитик данных', direction: 'Аналитика данных', days: 7, hours: 3,
        desc: 'Будете помогать считать метрики продукта и готовить выводы для команды. Наставник на полставки.',
        task: 'Опишите, какие три метрики вы бы посчитали, чтобы понять, почему в интернет-магазине падают повторные заказы, и как вы будете их считать. Пришлите ссылку на документ.',
        criteria: ['Выбор метрик обоснован', 'Понятно, как считать', 'Выводы и следующие шаги']
      },
      {
        id: 'd3', hrId: 'demohr', company: 'Демо-компания', demo: true, open: true, createdAt: now - DAY,
        title: 'Стажёр QA', direction: 'QA', days: 5, hours: 2,
        desc: 'Будете тестировать новые функции вместе с командой разработки и писать тест-кейсы.',
        task: 'Составьте 10 тест-кейсов для формы регистрации (почта, пароль, подтверждение пароля). Пришлите ссылку на таблицу.',
        criteria: ['Покрытие основных сценариев', 'Негативные проверки', 'Чёткие шаги и ожидаемый результат']
      }
    ],
    applications: [],
    feedback: []
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) { const d = JSON.parse(raw); if (d && d.users && d.internships && d.applications) { d.feedback = d.feedback || []; return d; } }
  } catch (e) { storageOk = false; }
  return seedData();
}
function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (e) { storageOk = false; }
}
function resetDb() { db = seedData(); persist(); }

const me = () => db.users.find(u => u.id === db.session) || null;
const userById = id => db.users.find(u => u.id === id) || null;
const internshipById = id => db.internships.find(i => i.id === id) || null;
const appById = id => db.applications.find(a => a.id === id) || null;
const appsOfInternship = id => db.applications.filter(a => a.internshipId === id);
const appsOfStudent = id => db.applications.filter(a => a.studentId === id);
const internshipsOfHr = id => db.internships.filter(i => i.hrId === id);
const dueAt = a => { const i = internshipById(a.internshipId); return a.appliedAt + (i ? i.days : 5) * DAY; };
function avgScore(a) {
  const s = (a.scores || []).filter(x => x > 0);
  return s.length ? s.reduce((p, c) => p + c, 0) / s.length : null;
}
const allScored = a => { const i = internshipById(a.internshipId); return !!i && i.criteria.every((_, k) => (a.scores || [])[k] > 0); };
const fmtScore = n => n == null ? '—' : n.toFixed(1).replace('.', ',');
const fmtDate = t => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const fmtDateTime = t => new Date(t).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const safeUrl = s => /^https:\/\/\S+$/i.test((s || '').trim()) ? s.trim() : null;

/* Демо-кандидат помогает HR потренироваться, когда откликов ещё нет. */
const DEMO_NAMES = ['Айдана С.', 'Данияр К.', 'Алина М.', 'Тимур Б.', 'Мадина Ж.'];
function addDemoCandidate(internshipId) {
  const i = internshipById(internshipId); if (!i) return;
  const n = appsOfInternship(internshipId).filter(a => a.demo).length;
  const stu = { id: 'ds' + uid(), role: 'student', demo: true, name: DEMO_NAMES[n % DEMO_NAMES.length], email: 'demo-student@example.com',
    university: 'Демо-университет', course: '3 курс', direction: i.direction, cv: 'https://example.com/demo-cv', about: 'Демо-кандидат для тренировки.' };
  db.users.push(stu);
  const t = Date.now() - 6 * 3600000;
  db.applications.push({ id: 'a' + uid(), internshipId, studentId: stu.id, status: 'submitted', appliedAt: t - 2 * DAY, submittedAt: t, demo: true,
    link: 'https://example.com/demo-solution', note: 'Демо-ответ: решение собрано по условиям задания, ИИ использовался для проверки вёрстки.',
    scores: i.criteria.map(() => 0), comment: '', decision: null });
  persist();
}

db = loadDb();
persist();
