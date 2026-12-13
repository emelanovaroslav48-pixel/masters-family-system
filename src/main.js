import "./style.css";

const root = document.querySelector("#root");
const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

const base = import.meta.env.BASE_URL;
const tabs = [
  ["home", "Главная", "⌂"],
  ["members", "Состав", "♙"],
  ["decrees", "Указы", "▤"],
  ["history", "История", "◷"],
  ["council", "Совет", "⚖"],
  ["rules", "Правила", "§"]
];
let active = "home";
let data = { members: [], decrees: [], history: [] };
let loadError = false;

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[ch]));

function home() {
  return `
    <section class="hero">
      <small>ЕДИНАЯ ЦИФРОВАЯ СРЕДА</small>
      <h1>Семья<br><span>Мастера</span></h1>
      <p>Порядок в составе. История каждого решения. Единство семьи.</p>
      <div class="seal">М</div>
    </section>
    <section class="welcome">
      <b>Добро пожаловать!</b>
      <p>Официальная электронная система семьи «Мастера».</p>
      <div class="stats">
        <div><strong>${data.members.length}</strong><span>участников</span></div>
        <div><strong>${data.decrees.length}</strong><span>указов</span></div>
        <div><strong>${data.history.length}</strong><span>событий</span></div>
      </div>
    </section>
    <p class="notice">Информация загружается из открытых файлов проекта GitHub. Изменения вносит руководство через репозиторий.</p>`;
}

function members() {
  if (!data.members.length) return '<h1>Состав семьи</h1><div class="empty">Список участников пока не заполнен.</div>';
  const groups = [
    "Руководящий состав",
    "Совет семьи",
    "Старший состав",
    "Члены семьи со Специализированными Должностями"
  ];
  return '<h1>Состав семьи</h1>' + groups.map(group => {
    const people = data.members.filter(m => m.group === group);
    if (!people.length) return "";
    return `<section class="member-group"><h2>${esc(group)}</h2><div class="cards">` +
      people.map(m => `
        <article class="item member-card ${m.vacant ? "vacant" : ""}">
          <div class="avatar">${m.vacant ? "—" : esc((m.nickname || "?").slice(0,1))}</div>
          <div class="member-info"><b>${esc(m.position)}</b>
            <p>${esc(m.nickname)} ${m.rank ? "· " + esc(m.rank) : ""}</p>
          </div>
          ${m.vacant ? '<span class="vacancy">Вакантно</span>' : ""}
        </article>`).join("") + '</div></section>';
  }).join("");
}

function decrees() {
  return '<h1>Указы семьи</h1>' + (data.decrees.length
    ? '<div class="cards">' + data.decrees.slice().sort((a,b) => b.number-a.number).map(d => `
      <article class="item decree"><div class="number">№ ${esc(d.number)}</div><div><b>${esc(d.title)}</b><p>${esc(d.date || "Дата не указана")}</p><p class="detail">${esc(d.summary || "")}</p></div></article>`).join("") + '</div>'
    : '<div class="empty">Архив пока пуст.</div>');
}

function history() {
  return '<h1>История назначений</h1>' + (data.history.length
    ? '<div class="timeline">' + data.history.map(h => `<article><b>${esc(h.title)}</b><p>${esc(h.date || "")}</p><span>${esc(h.details || "")}</span></article>`).join("") + '</div>'
    : '<div class="empty">История будет отображаться после внесения записей в public/data.json.</div>');
}

function council() {
  return `<h1>Совет Семьи</h1>
    <section class="welcome"><b>Коллегиальный орган управления семьи «Мастера»</b>
    <p>Совет Семьи создан указом № 136 от 08.09.2026.</p>
    <p>Предусмотренные должности: Председатель Совета, Представитель Совета, Член Совета, Советник Семьи.</p></section>
    <div class="empty">Актуальный персональный состав Совета появится после его подтверждения руководством.</div>`;
}

function rules() {
  const documents = data.regulations || [];
  return `<h1>Правила и положения семьи</h1>
    <p class="muted">Официальные документы, определяющие устройство и деятельность семьи «Мастера».</p>
    ${documents.length
      ? '<div class="cards">' + documents.map(doc => `
        <article class="item regulation">
          <div class="reg-icon">§</div>
          <div><b>${esc(doc.title)}</b>
          <p>${esc(doc.reference || "Документ семьи")}</p>
          <p class="detail">${esc(doc.summary || "")}</p>
          <span class="doc-status">${esc(doc.status || "Документ")}</span></div>
        </article>`).join("") + '</div>'
      : '<div class="empty">Документы пока не добавлены.</div>'}
    <p class="notice">Полные тексты положений будут опубликованы после внесения и проверки утверждённых редакций.</p>`;
}

function render() {
  const pages = { home, members, decrees, history, council, rules };
  root.innerHTML = `
    <div class="app">
      <header><div class="logo">М</div><div><small>ОФИЦИАЛЬНАЯ СИСТЕМА</small><b>Семья Мастера</b></div></header>
      <main>${pages[active]()}${loadError ? '<p class="notice">Не удалось загрузить файл данных. Проверьте public/data.json.</p>' : ""}</main>
      <nav>${tabs.map(([id,label,icon]) => `<button data-tab="${id}" class="${active===id?"selected":""}"><span>${icon}</span>${label}</button>`).join("")}</nav>
      <footer>Проект семьи «Мастера» · GitHub Pages</footer>
    </div>`;
  root.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => {
    active = button.dataset.tab;
    render();
  }));
}

render();
fetch(base + "data.json")
  .then(response => { if (!response.ok) throw new Error("data.json not found"); return response.json(); })
  .then(json => { data = { ...data, ...json }; render(); })
  .catch(() => { loadError = true; render(); });
