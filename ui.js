/* Маленькая библиотека интерфейса: элементы, формы, окна, уведомления. Весь пользовательский текст идёт через textContent. */
function h(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const k in (props || {})) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'value') n.value = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  kids.flat(Infinity).forEach(c => { if (c == null || c === false) return; n.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return n;
}
const $ = id => document.getElementById(id);

/* Черновики форм живут в памяти страницы и возвращаются после её обновления. */
const drafts = {};
function draft(key, defaults) { return drafts[key] || (drafts[key] = structuredClone(defaults)); }

function toast(msg, bad) {
  const t = h('div', { class: 'toast' + (bad ? ' bad' : '') }, msg);
  $('toasts').append(t);
  setTimeout(() => t.remove(), 3500);
}

function pill(text, tone) { return h('span', { class: 'pill ' + (tone || 'gray') }, text); }

function field(o) {
  const id = 'f-' + o.id;
  const wrap = h('div', { class: 'fld' + (o.error ? ' bad' : '') });
  wrap.append(h('label', { for: id }, o.label, o.required ? h('span', { class: 'req' }, ' *') : null));
  let inp;
  if (o.options) {
    inp = h('select', { id }, o.options.map(x => h('option', { value: x }, x)));
  } else if (o.rows) {
    inp = h('textarea', { id, rows: o.rows, placeholder: o.placeholder, maxlength: o.max || 2000 });
  } else {
    inp = h('input', { id, type: o.type || 'text', placeholder: o.placeholder, min: o.min, max: o.max, maxlength: o.type === 'number' ? null : (o.maxlength || 200), autocomplete: o.autocomplete });
  }
  inp.value = o.value == null ? '' : o.value;
  inp.setAttribute('aria-invalid', o.error ? 'true' : 'false');
  if (o.error) inp.setAttribute('aria-describedby', id + '-e');
  inp.addEventListener('input', () => o.onInput && o.onInput(inp.value));
  wrap.append(inp);
  if (o.hint) wrap.append(h('div', { class: 'hint' }, o.hint));
  if (o.error) wrap.append(h('div', { class: 'err', id: id + '-e', role: 'alert' }, o.error));
  return wrap;
}

/* Кнопки-варианты: одна выбранная (radio) */
function choice(o) {
  const box = h('div', { class: 'fld' + (o.error ? ' bad' : '') });
  box.append(h('div', { class: 'lab' }, o.label, o.required ? h('span', { class: 'req' }, ' *') : null));
  const row = h('div', { class: o.stacked ? 'radios' : 'seg', role: 'group', 'aria-label': o.label });
  o.options.forEach(opt => {
    const b = h('button', { type: 'button', 'aria-pressed': String(o.value === opt.v) }, opt.t);
    b.addEventListener('click', () => o.onPick(opt.v));
    row.append(b);
  });
  box.append(row);
  if (o.error) box.append(h('div', { class: 'err', role: 'alert' }, o.error));
  return box;
}

function focusFirstError() {
  const e = document.querySelector('[aria-invalid="true"]');
  if (e) { e.focus(); e.scrollIntoView({ block: 'center' }); }
}

/* Окно. actions: [{label, primary, danger, onClick(close) -> false оставляет окно открытым}] */
function modal(o) {
  const root = $('modal-root');
  const prev = document.activeElement;
  const close = () => { root.replaceChildren(); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const body = o.build ? o.build(rerender) : o.body;
  const box = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title });
  function rerender() { fill(); }
  function fill() {
    box.replaceChildren(h('h2', null, o.title), o.build ? o.build(rerender) : body,
      h('div', { class: 'row' }, (o.actions || []).map(a => h('button', {
        type: 'button', class: 'btn' + (a.primary ? ' pri' : '') + (a.danger ? ' dng' : ''),
        onclick: () => { const r = a.onClick ? a.onClick(close, rerender) : undefined; if (r !== false) close(); }
      }, a.label))));
  }
  fill();
  const scrim = h('div', { class: 'scrim', onclick: e => { if (e.target === scrim) close(); } }, box);
  root.replaceChildren(scrim);
  document.addEventListener('keydown', onKey);
  const first = box.querySelector('input,textarea,select,button');
  if (first) first.focus();
  return close;
}

function emptyState(title, text, action) {
  return h('div', { class: 'card empty' }, h('h3', null, title), text ? h('p', null, text) : null, action || null);
}
