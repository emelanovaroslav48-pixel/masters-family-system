import "./style.css";

const root = document.querySelector("#root");
const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

const base = import.meta.env.BASE_URL;
const tabs = [
  ["home", "Главная", "⌂"],
  ["members", "Руководство", "♙"],
  ["council", "Совет", "⚖"],
  ["decrees", "Указы", "▤"],
  ["history", "История", "◷"],
  ["rules", "Правила", "§"],
  ["regulations", "Положения", "▧"]
];
let active = "home";
let activeLeadershipGroup = "Все";
let selectedMember = null;
let activeCouncilSection = "Состав";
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
    <section class="social-links">
      <b>Мы в социальных сетях</b>
      <p>Следите за новостями и жизнью семьи «Мастера».</p>
      <div class="social-actions">
        <a class="social-link vk-link" href="https://vk.ru/invite/BH9QT4X" target="_blank" rel="noopener noreferrer">
          <span class="social-icon">ВК</span><span><strong>Группа ВКонтакте</strong><small>Присоединиться к сообществу</small></span><span class="social-arrow">↗</span>
        </a>
        <a class="social-link youtube-link" href="https://youtube.com/channel/UCuJBh4ZLMheNEvWDvL_LPqA?si=lEjUpCp1OqPGh7cS" target="_blank" rel="noopener noreferrer">
          <span class="social-icon">▶</span><span><strong>YouTube-канал</strong><small>Смотреть наши видео</small></span><span class="social-arrow">↗</span>
        </a>
      </div>
    </section>
    <p class="notice">Информация загружается из открытых файлов проекта GitHub. Изменения вносит руководство через репозиторий.</p>`;
}

function structure() {
  const findAll = position => data.members.filter(m => m.position.includes(position));
  const card = (position, rank) => {
    const people = findAll(position);
    return (people.length ? people : [{nickname:'Вакантно',vacant:true,rank}]).map(person =>
      '<div class="org-person ' + (person.vacant ? 'org-vacant' : '') + '"><b>' + esc(position) + ' <span>' + esc(person.rank || rank) + '</span></b><small>' + esc(person.nickname || 'Вакантно') + '</small></div>'
    ).join('');
  };
  const special = ['Медиа-менеджер семьи','Модератор ВК','Модератор Discord','Вербовщик'].map(position => {
    const person = findAll(position)[0];
    return '<div class="org-person ' + (person?.vacant ? 'org-vacant' : '') + '"><b>' + esc(position) + '</b><small>' + esc(person?.nickname || 'Вакантно') + '</small></div>';
  }).join('');
  return '<section class="org-chart"><div class="org-level">' + card('Главный Мастер','[10]') + '</div><div class="org-connector"></div><div class="org-level">' + card('Глав.Зам.Мастер','[9.5]') + '</div>' +
    '<div class="org-branches"><section class="org-branch"><h3>Совет Семьи</h3>' + card('Председатель Совета','[9]') + card('Член Совета','[9]') + '<p>Коллегиальный орган управления</p></section>' +
    '<section class="org-branch"><h3>Старший Состав</h3>' + card('Советник Семьи','[8.5]') + card('Мастер Наставник','[8]') + card('Старший Мастер','[7]') + '</section></div>' +
    '<section class="org-special"><h3>Специализированные должности</h3><p>Отдельное функциональное направление, не входящее в Старший Состав.</p><div class="org-special-grid">' + special + '</div></section>' +
    '<p class="org-note">Схема отражает утверждённые должности и ранги. Персональные назначения отображаются по актуальному составу.</p></section>';
}
function memberProfile(member) {
  const profile = member.profile || {};
  return `<button class="back-button" data-back-members>← К списку руководства</button>
    <section class="profile-card">
      <div class="profile-avatar">${esc((member.nickname || "?").slice(0,1))}</div>
      <h1>${esc(member.nickname)}</h1>
      <p class="profile-position">${esc(profile.displayPosition || member.position)} ${esc(member.rank || "")}</p>
      <div class="profile-section"><h2>Основная информация</h2>
        <div class="profile-row"><span>Статус</span><b>${esc(profile.status || "Не указан")}</b></div>
        <div class="profile-row"><span>Telegram</span><b>${esc(profile.telegram || "Не указан")}</b></div>
        <div class="profile-row"><span>Дата назначения</span><b>${esc(profile.appointmentDate || "Не указана")}</b></div>
      </div>
      <div class="profile-section"><h2>История должностей</h2>${(profile.positionHistory || []).length ? `<ul>${profile.positionHistory.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>Не указана</p>"}</div>
      <div class="profile-section"><h2>Повышения и переводы</h2><p>${esc(profile.promotionsTransfers || "Не указаны")}</p></div>
    </section>`;
}

function members() {
  if (selectedMember !== null) {
    const member = data.members[selectedMember];
    if (member && !member.vacant) return memberProfile(member);
    selectedMember = null;
  }
  const groups = [
    { key: "Руководящий состав", label: "Руководящий состав" },
    { key: "Совет семьи", label: "Совет Семьи" },
    { key: "Старший состав", label: "Старший Состав" },
    { key: "Члены семьи со Специализированными Должностями", label: "Специализированные должности" }
  ];
  const filtered = activeLeadershipGroup === "Все"
    ? data.members
    : data.members.filter(m => m.group === activeLeadershipGroup);
  const sections = groups.map(group => {
    if (activeLeadershipGroup !== "Все" && activeLeadershipGroup !== group.key) return "";
    const people = data.members.filter(m => m.group === group.key);
    if (!people.length) return "";
    return `<section class="member-group"><h2>${esc(group.label)}</h2><div class="cards">` +
      people.map(m => `
        <article class="item member-card ${m.vacant ? "vacant" : ""}" ${m.vacant ? "" : `data-profile="${data.members.indexOf(m)}"`}>
          <div class="avatar">${m.vacant ? "—" : esc((m.nickname || "?").slice(0,1))}</div>
          <div class="member-info"><b>${esc(m.position)} ${m.rank ? esc(m.rank) : ""}</b>
            <p>${esc(m.nickname)}</p>
          </div>
          ${m.vacant ? '<span class="vacancy">Вакантно</span>' : ""}
        </article>`).join("") + '</div></section>';
  }).join("");
  return `
    <h1>Руководство семьи</h1>
    <p class="muted">Структура управления и специализированные должности семьи «Мастера».</p>
    <div class="leadership-filters">
      <button data-group="Структура" class="${activeLeadershipGroup === "Структура" ? "selected" : ""}">Схема структуры</button>
      <button data-group="Все" class="${activeLeadershipGroup === "Все" ? "selected" : ""}">Все</button>
      ${groups.map(g => `<button data-group="${esc(g.key)}" class="${activeLeadershipGroup === g.key ? "selected" : ""}">${esc(g.label)}</button>`).join("")}
    </div>
    ${activeLeadershipGroup === "Структура" ? structure() : (sections || '<div class="empty">В этом подразделе пока нет назначений.</div>')}`;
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
  const sections = ["Состав", "Заседания", "Повестка", "Решения", "Документы", "История"];
  const councilMembers = data.members.filter(m => m.group === "Совет семьи");
  const appointed = councilMembers.filter(m => !m.vacant);
  const vacant = councilMembers.filter(m => m.vacant);
  let content = "";
  if (activeCouncilSection === "Состав") {
    content = `<section class="council-intro"><b>Совет Семьи</b><p>Коллегиальный орган управления семьи «Мастера». Создан указом № 136 от 08.09.2026.</p></section>
      <h2 class="council-heading">Председатель и члены Совета</h2>
      <div class="cards">${appointed.map(m => `<article class="item council-member"><div class="avatar">${esc((m.nickname || "?").slice(0,1))}</div><div class="member-info"><b>${esc(m.position)} ${esc(m.rank || "")}</b><p>${esc(m.nickname)}</p><p>${esc(m.profile?.status || "Статус не указан")}${m.profile?.telegram ? " · " + esc(m.profile.telegram) : ""}</p></div></article>`).join("")}</div>
      ${vacant.length ? `<h2 class="council-heading">Вакантные места</h2><div class="cards">${vacant.map(m => `<article class="item vacant"><div class="avatar">—</div><div class="member-info"><b>${esc(m.position)} ${esc(m.rank || "")}</b><p>Вакантно</p></div><span class="vacancy">Вакантно</span></article>`).join("")}</div>` : ""}
      ${!appointed.length && !vacant.length ? '<div class="empty">Состав Совета пока не внесён.</div>' : ""}`;
  } else if (activeCouncilSection === "Заседания") {
    const meetings = data.council?.meetings || [];
    content = '<h2 class="council-heading">Заседания Совета</h2>' + (meetings.length ? meetings.map(m => `<article class="council-record"><div class="council-record-top"><b>${esc(m.title || "Заседание Совета")}</b><span>${esc(m.status || "Статус не указан")}</span></div><p>Дата: ${esc(m.date || "Не указана")}</p><p>Участники: ${esc(m.participants || "Не указаны")}</p><p>${esc(m.summary || "")}</p></article>`).join("") : '<div class="empty">Заседания пока не опубликованы.</div>');
  } else if (activeCouncilSection === "Повестка") {
    const agenda = data.council?.agenda || [];
    content = '<h2 class="council-heading">Повестка Совета</h2>' + (agenda.length ? '<div class="cards">' + agenda.map(a => `<article class="council-record"><b>${esc(a.title || a)}</b><p>${esc(a.date || "Дата рассмотрения не указана")}</p><p>${esc(a.details || "")}</p></article>`).join("") + '</div>' : '<div class="empty">Вопросы для рассмотрения пока не опубликованы.</div>');
  } else if (activeCouncilSection === "Решения") {
    const decisions = data.council?.decisions || [];
    content = '<h2 class="council-heading">Решения Совета</h2>' + (decisions.length ? decisions.map(d => `<article class="council-record"><div class="council-record-top"><b>Решение Совета № ${esc(d.number ?? "—")}</b><span>${esc(d.status || "Принято")}</span></div><p>${esc(d.title || "")}</p><p>Дата: ${esc(d.date || "Не указана")}</p><p>${esc(d.text || d.summary || "")}</p></article>`).join("") : '<div class="empty">Принятые решения будут размещаться здесь с номером, датой и содержанием.</div>');
  } else if (activeCouncilSection === "Документы") {
    const docs = (data.regulations || []).filter(d => /совет семьи/i.test(d.title || ""));
    content = '<h2 class="council-heading">Документы Совета</h2>' + (docs.length ? docs.map(d => `<details class="regulation-card"><summary class="regulation-select"><div class="regulation-head"><div class="reg-icon">§</div><div class="regulation-meta"><b>${esc(d.title)}</b><p>${esc(d.reference || "")}</p></div></div><span class="regulation-toggle">Открыть</span></summary><div class="regulation-content"><div class="regulation-fulltext">${esc(d.fullText || d.summary || "Текст не добавлен.")}</div></div></details>`).join("") : '<div class="empty">Документы Совета пока не добавлены.</div>');
  } else {
    const historyItems = data.council?.history || [];
    content = '<h2 class="council-heading">История Совета</h2>' + (historyItems.length ? '<div class="timeline">' + historyItems.map(h => `<article><b>${esc(h.title)}</b><p>${esc(h.date || "")}</p><span>${esc(h.details || "")}</span></article>`).join("") + '</div>' : '<div class="empty">История деятельности Совета будет отображаться здесь. Создание Совета — 08.09.2026 (указ № 136).</div>');
  }
  return `<h1>Совет Семьи</h1><p class="muted">Состав, заседания и деятельность коллегиального органа управления.</p>
    <div class="council-tabs">${sections.map(name => `<button data-council-section="${name}" class="${activeCouncilSection === name ? "selected" : ""}">${name}</button>`).join("")}</div>
    <section class="council-content">${content}</section>`;
}

function regulations() {
  const docs = data.regulations || [];
  return '<h1>Положения семьи</h1><p class="muted">Выберите документ, чтобы открыть его полный текст.</p>' +
    (docs.length ? docs.map(d => `
      <details class="regulation-card">
        <summary class="regulation-select">
          <div class="regulation-head"><div class="reg-icon">§</div><div class="regulation-meta"><b>${esc(d.title)}</b><p>${esc(d.reference || "")}</p><span class="doc-status">${esc(d.status || "Документ")}</span></div></div>
          <span class="regulation-toggle">Открыть положение</span>
        </summary>
        <div class="regulation-content">
          <p class="regulation-summary">${esc(d.summary || "")}</p>
          ${d.fullText ? `<div class="regulation-fulltext">${esc(d.fullText)}</div>` : '<div class="empty">Полный текст этого положения пока не добавлен.</div>'}
        </div>
      </details>`).join("") : '<div class="empty">Документы пока не добавлены.</div>');
}

function rules() {
  const r = data.familyRules;
  if (!r) return '<h1>Правила семьи</h1><div class="empty">Текст правил пока не загружен.</div>';
  const list = (items) => items.map((item, i) => `<article class="rule-item"><span class="rule-number">${i+1}.</span><p>${esc(item)}</p></article>`).join("");
  const chapters = (r.chapters || []).map(ch => `
    <section class="rule-chapter">
      <h2>${esc(ch.title)}</h2>
      ${ch.rules.map(([num,body]) => `<article class="rule-item"><span class="rule-number">${esc(num)}</span><p>${esc(body)}</p></article>`).join("")}
    </section>`).join("");
  return `
    <h1>Правила семьи «Мастера»</h1>
    <section class="rule-panel"><h2>Содержание</h2><ol>${r.contents.map(x => `<li>${esc(x)}</li>`).join("")}</ol></section>
    <section class="rule-chapter"><h2>Общее положение семьи</h2>${list(r.general)}</section>
    <section class="rule-chapter"><h2>Виды наказаний в семье «Мастера»</h2>
      ${r.penalties.map(([name,desc]) => `<article class="penalty-item"><b>${esc(name)}</b><p>${esc(desc)}</p></article>`).join("")}
    </section>
    ${chapters}
    <p class="notice">Правила отображены в редакции, предоставленной руководством семьи.</p>`;
}

function render() {
  const pages = { home, members, council, decrees, history, rules, regulations };
  root.innerHTML = `
    <div class="app">
      <header><div class="logo">М</div><div><small>ОФИЦИАЛЬНАЯ СИСТЕМА</small><b>Семья Мастера</b></div></header>
      <main>${pages[active]()}${loadError ? '<p class="notice">Не удалось загрузить файл данных. Проверьте public/data.json.</p>' : ""}</main>
      <nav>${tabs.map(([id,label,icon]) => `<button data-tab="${id}" class="${active===id?"selected":""}"><span>${icon}</span>${label}</button>`).join("")}</nav>
      <footer>Проект семьи «Мастера» · GitHub Pages</footer>
    </div>`;
  root.querySelector("[data-back-members]")?.addEventListener("click", () => { selectedMember = null; render(); });
  root.querySelectorAll("[data-profile]").forEach(card => card.addEventListener("click", () => { selectedMember = Number(card.dataset.profile); render(); }));
  root.querySelectorAll("[data-council-section]").forEach(button => button.addEventListener("click", () => { activeCouncilSection = button.dataset.councilSection; render(); }));
  root.querySelectorAll("[data-group]").forEach(button => button.addEventListener("click", () => {
    activeLeadershipGroup = button.dataset.group;
    render();
  }));
  root.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => {
    active = button.dataset.tab;
    render();
  }));
}

render();
fetch(base + "data.json?v=20261213-2", { cache: "no-store" })
  .then(response => { if (!response.ok) throw new Error("data.json not found"); return response.json(); })
  .then(json => { data = { ...data, ...json }; render(); })
  .catch(() => { loadError = true; render(); });
