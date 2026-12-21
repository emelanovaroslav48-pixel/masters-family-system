import "./style.css";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
const supabase = createClient("https://wofhtpfonynjaplbbgma.supabase.co", "sb_publishable_AR7URj7C6nIK7EZoIiaoeQ_cns_mgap");

const root = document.querySelector("#root");
const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();

const base = import.meta.env.BASE_URL;
const tabs = [
  ["home", "Главная", "⌂"],
  ["members", "Состав", "♙"],
  ["council", "Совет", "⚖"],
  ["decrees", "Указы", "▤"],
  ["documents", "Документы", "§"]
];
let active = "home";
let siteTheme = (() => { try { return localStorage.getItem("masters-site-theme") === "winter" ? "winter" : "classic"; } catch { return "classic"; } })();
let homeSection = "overview";
const familyVehicles = ["Volvo FH16 460","Cargobob нефтевоз","BMW M5 g90","Peterbilt 579","Bugatti Atlantic","MB 6x6","Trans-AM 20000","Seymoor Creeps School Bus","Scania Chimera","Фура Зверя Tier 2"];
let activeLeadershipGroup = "Все";
let activeRosterSection = "Члены семьи";
let selectedMember = null;
let selectedFamilyMember = null;
let applicationPanelOpen = false;
let adminPanelOpen = false;
let menuOpen = false;
let adminUser = null;
let isFamilyAdmin = false;
let accountProfile = null;
let myApplications = [];
let memberAuthNotice = "";
let memberProfileNotice = "";
let adminApplications = [];
let applicationNotice = "";
let adminNotice = "";
let activeCouncilSection = "Состав";
let rankRequests = [];
let rankNotice = "";
let activeRankSection = "Подать заявку";
let selectedRankTarget = 2;
let activeAdminSection = "Заявки на регистрацию";
let notifications = [];
let adminActionLogs = [];
let notificationNotice = "";
let data = { members: [], decrees: [] };
let loadError = false;

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[ch]));

function home() {
  if (homeSection === "fleet") return `
    <button class="back-button" data-home-back>← На главную</button>
    <section class="estate-hero fleet-hero"><span>МАСТЕРА · АВТОПАРК</span><h1>Наш<br><em>автопарк</em></h1><p>Техника и транспорт семьи «Мастера».</p><div class="estate-symbol">✦</div></section>
    <div class="estate-count"><strong>${familyVehicles.length}</strong><span>единиц транспорта</span></div>
    <div class="vehicle-grid">${familyVehicles.map((name,i)=>`<article class="vehicle-card"><div class="vehicle-icon">${i===1?"🚁":i===7?"🚌":"🚘"}</div><div><small>ТРАНСПОРТ · ${String(i+1).padStart(2,"0")}</small><b>${esc(name)}</b></div></article>`).join("")}</div>`;
  if (homeSection === "house") return `
    <button class="back-button" data-home-back>← На главную</button>
    <section class="estate-hero house-hero"><span>МАСТЕРА · НЕДВИЖИМОСТЬ</span><h1>Наш<br><em>дом</em></h1><p>Семейная недвижимость и место встреч.</p><div class="estate-symbol">⌂</div></section>
    <article class="estate-property"><div class="property-art house-art">⌂</div><div class="property-copy"><small>СЕМЕЙНЫЙ ДОМ</small><h2>Дом № 1864</h2><p>Семейный дом семьи «Мастера».</p><span class="property-status">В собственности семьи</span></div></article>`;
  if (homeSection === "apartment") return `
    <button class="back-button" data-home-back>← На главную</button>
    <section class="estate-hero apartment-hero"><span>МАСТЕРА · НЕДВИЖИМОСТЬ</span><h1>Наша<br><em>квартира</em></h1><p>Семейное пространство в жилом комплексе.</p><div class="estate-symbol">▦</div></section>
    <article class="estate-property"><div class="property-art apartment-art">▦</div><div class="property-copy"><small>СЕМЕЙНАЯ КВАРТИРА</small><h2>Квартира № 69</h2><p>ЖК «Аксиома».</p><span class="property-status">В собственности семьи</span></div></article>`;
  return `
    <section class="welcome">
      <b>Добро пожаловать!</b>
      <p>Официальная электронная система семьи «Мастера».</p>
      <div class="stats">
        <div><strong>${(data.familyMembers || []).length}</strong><span>зарегистрировано на сайте</span></div>
        <div><strong>337</strong><span>всего членов семьи</span></div>
        <div><strong>${data.decrees.length}</strong><span>указов</span></div>
      </div>
    </section>
    <section class="new-year-banner">
      <div class="ny-garland">✦　❄　✧　❄　✦　❄　✧</div>
      <div class="ny-copy"><span>❄ ЗИМНИЙ СЕЗОН · 2026/2027 ❄</span><b>С наступающим Новым годом!</b><small>Пусть новый год принесёт семье «Мастера» новые победы и достижения.</small></div>
      <div class="ny-tree" aria-hidden="true">🎄</div>
    </section>
    <section class="honor-board">
      <details class="honor-board-toggle">
        <summary class="honor-board-head">
          <div class="honor-board-icon">★</div>
          <div><b>Доска почёта</b><small>Лучшие из лучших · 8 участников</small></div>
          <span class="honor-board-mark">⌄</span>
        </summary>
        <div class="honor-list">${(data.boardOfHonor || []).map(person => `
        <details class="honor-entry">
          <summary class="honor-entry-summary">
            <span class="honor-avatar">${esc((person.nickname || "М").slice(0,1))}</span>
            <span class="honor-entry-title"><b>${esc(person.nickname)}</b><small>${esc(person.date || "Дата внесения утрачена")}</small></span>
            <span class="honor-entry-chevron">⌄</span>
          </summary>
          <div class="honor-entry-content">
            <div class="honor-former">РАНЬШЕ: ${esc(person.formerNames || "Не указано")}</div>
            <p>${esc(person.description)}</p>
            ${person.awards?.length ? `<div class="honor-awards"><b>Награды семьи</b>${person.awards.map(a => `<span>🏆 ${esc(a)}</span>`).join("")}</div>` : ""}
            <div class="honor-entry-date"><b>Внесён в доску:</b> ${esc(person.date || "Дата утрачена")}${person.reason ? `<span>${esc(person.reason)}</span>` : ""}</div>
          </div>
        </details>`).join("")}</div>
      </details>
    </section>
    <section class="hero">
      <small>ЕДИНАЯ ЦИФРОВАЯ СРЕДА</small>
      <h1>Семья<br><span>Мастера</span></h1>
      <p>Порядок в составе. История каждого решения. Единство семьи.</p>
      <div class="seal">М</div>
    </section>
    <section class="estate-shortcuts">
      <button class="estate-shortcut fleet-shortcut" data-home-section="fleet"><span class="shortcut-icon">✦</span><span><small>ТРАНСПОРТ</small><b>Наш автопарк</b><em>10 единиц техники</em></span><i>↗</i></button>
      <button class="estate-shortcut house-shortcut" data-home-section="house"><span class="shortcut-icon">⌂</span><span><small>НЕДВИЖИМОСТЬ</small><b>Наш дом</b><em>Семейный дом № 1864</em></span><i>↗</i></button>
      <button class="estate-shortcut apartment-shortcut" data-home-section="apartment"><span class="shortcut-icon">▦</span><span><small>НЕДВИЖИМОСТЬ</small><b>Наша квартира</b><em>№ 69 · ЖК «Аксиома»</em></span><i>↗</i></button>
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
      '<div class="org-person ' + (person.vacant ? 'org-vacant' : '') + '"><b>' + esc(position) + ' <span>' + esc((position === 'Председатель Совета' || position === 'Член Совета') ? '[9]' : rankDisplay(person.rank || rank)) + '</span></b><small>' + esc(person.nickname || 'Вакантно') + '</small></div>'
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
      <p class="profile-position">${esc(profile.displayPosition || member.position)} ${member.rank ? esc(rankDisplay(member.rank)) : ""}</p>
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
  if (selectedFamilyMember !== null) {
    const person = (data.familyMembers || [])[selectedFamilyMember];
    if (person) return memberProfile({
      nickname: person.nickname,
      position: person.position || "Член семьи",
      rank: person.rank || "",
      profile: {
        status: person.status,
        telegram: person.telegram,
        appointmentDate: person.appointmentDate,
        positionHistory: person.positionHistory || [],
        promotionsTransfers: person.promotionsTransfers || ""
      }
    });
    selectedFamilyMember = null;
  }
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

  const familyMembers = data.familyMembers || [];
  const familyContent = (familyMembers.length
    ? '<div class="cards">' + familyMembers.map(m => `
        <article class="item member-card" data-family-profile="${familyMembers.indexOf(m)}">
          <div class="avatar">${esc((m.nickname || "?").slice(0,1))}</div>
          <div class="member-info"><b>${esc(m.nickname || "Участник")}</b>
            <p>${esc([m.position, m.rank && m.rank !== "Нет" && m.rank !== "Не указан" ? rankDisplay(m.rank) : ""].filter(Boolean).join(" · ") || "Член семьи")}</p>
            <p>${esc(m.status || "Действующий")}${m.telegram && m.telegram !== "Не указан" ? " · " + esc(m.telegram) : ""}</p>
          </div>
        </article>`).join("") + '</div>'
    : '<div class="empty"><b>Пока нет опубликованных карточек</b><p>Одобренные карточки участников будут отображаться здесь.</p></div>');

  const sections = groups.map(group => {
    if (activeLeadershipGroup !== "Все" && activeLeadershipGroup !== group.key) return "";
    const people = data.members.filter(m => m.group === group.key);
    if (!people.length) return "";
    return `<section class="member-group"><h2>${esc(group.label)}</h2><div class="cards">` +
      people.map(m => `
        <article class="item member-card ${m.vacant ? "vacant" : ""}" ${m.vacant ? "" : `data-profile="${data.members.indexOf(m)}"`}>
          <div class="avatar">${m.vacant ? "—" : esc((m.nickname || "?").slice(0,1))}</div>
          <div class="member-info"><b>${esc(m.position)} ${m.rank ? esc(rankDisplay(m.rank)) : ""}</b>
            <p>${esc(m.nickname)}</p>
          </div>
          ${m.vacant ? '<span class="vacancy">Вакантно</span>' : ""}
        </article>`).join("") + '</div></section>';
  }).join("");

  const leadershipContent = `
    <p class="muted">Руководящие органы, должности и организационная структура семьи «Мастера».</p>
    <div class="leadership-filters">
      <button data-group="Структура" class="${activeLeadershipGroup === "Структура" ? "selected" : ""}">Схема структуры</button>
      <button data-group="Все" class="${activeLeadershipGroup === "Все" ? "selected" : ""}">Все</button>
      ${groups.map(g => `<button data-group="${esc(g.key)}" class="${activeLeadershipGroup === g.key ? "selected" : ""}">${esc(g.label)}</button>`).join("")}
    </div>
    ${activeLeadershipGroup === "Структура" ? structure() : (sections || '<div class="empty">В этом подразделе пока нет назначений.</div>')}`;

  return `
    <h1>Состав семьи</h1>
    <div class="council-tabs roster-tabs">
      <button data-roster-section="Члены семьи" class="${activeRosterSection === "Члены семьи" ? "selected" : ""}">Члены семьи</button>
      <button data-roster-section="Руководство" class="${activeRosterSection === "Руководство" ? "selected" : ""}">Руководство</button>
    </div>
    ${activeRosterSection === "Члены семьи" ? familyContent : leadershipContent}`;
}

function applicationForm() {
  return '<section class="application-panel"><div class="application-panel-head"><div><small>СЕМЬЯ «МАСТЕРА»</small><h2>Заявка на вступление</h2></div><button type="button" class="panel-close" data-close-application>×</button></div><p>Заполни форму. Заявка поступит руководству семьи на рассмотрение.</p><form id="family-application-form" class="family-form"><label>Игровой никнейм<input name="nickname" minlength="2" maxlength="40" required placeholder="Например, Ярик Мастер"></label><label>Текущий ранг<input name="game_rank" maxlength="30" required placeholder="Например, 6"></label><label>Telegram<input name="telegram" maxlength="80" required placeholder="@username"></label><label>Дополнительная информация<textarea name="message" maxlength="1000" rows="3" placeholder="Необязательно"></textarea></label><button class="apply-button" type="submit">Отправить заявку</button><p class="form-notice">' + esc(applicationNotice) + '</p></form></section>';
}
function adminPanel() {
  if (!adminUser) return '<section class="admin-panel"><button class="admin-panel-toggle" type="button" data-admin-toggle><span>⚙ Панель руководства</span><span>' + (adminPanelOpen ? "−" : "+") + '</span></button>' + (adminPanelOpen ? '<div class="admin-auth"><h2>Вход для руководства</h2><p>Доступ предоставляется только заранее назначенным администраторам.</p><form id="admin-login-form" class="family-form"><label>Email<input name="email" type="email" required></label><label>Пароль<input name="password" type="password" required minlength="8"></label><button class="apply-button" type="submit">Войти</button></form><details class="admin-signup"><summary>Первичная регистрация аккаунта руководителя</summary><p>Создай аккаунт на свою почту. После подтверждения адреса сообщи мне email — я добавлю его в список администраторов.</p><form id="admin-signup-form" class="family-form"><label>Email<input name="email" type="email" required></label><label>Пароль<input name="password" type="password" required minlength="8"></label><button class="secondary-button" type="submit">Создать аккаунт</button></form></details><p class="form-notice">' + esc(adminNotice) + '</p></div>' : "") + '</section>';
  const adminTabs = ["Заявки на регистрацию", "Заявки на повышение", "Изменение ранга", "Журнал действий"];
  const adminMembers = (data.familyMembers || []).filter(person => person.authUserId);
  const adminManualForm = '<section class="rank-admin-queue"><h2>Изменение ранга участника</h2><p class="muted">Выбери участника и установи ему новый ранг.</p><form id="manual-rank-form" class="family-form"><label>Участник<select name="user_id" required><option value="">Выбери участника</option>' + adminMembers.map(person => '<option value="' + esc(person.authUserId) + '" data-nickname="' + esc(person.nickname) + '" data-rank="' + esc(person.rank || "") + '">' + esc(person.nickname) + ' — ' + esc(rankDisplay(person.rank || "")) + '</option>').join("") + '</select></label><label>Новый ранг<select name="requested_rank" required><option value="">Выбери ранг</option>' + ["[1]","[2]","[3]","[4]","[5]","[6]","[7]","[8]","[8.5]","[9]","[9.5]","[10]"].map(rank => '<option value="' + rank + '">' + esc(rankDisplay(rank)) + '</option>').join("") + '</select></label><label>Основание<textarea name="reason" minlength="10" maxlength="1000" required rows="3"></textarea></label><button class="apply-button" type="submit">Сохранить новый ранг</button></form></section>';
  const rankQueue = rankRequests.filter(r => r.status === "На рассмотрении");
  const adminRankQueue = '<section class="rank-admin-queue"><h2>Заявки на повышение</h2>' + (rankQueue.length ? rankQueue.map(r => '<article class="rank-request-card"><div class="rank-request-top"><b>' + esc(r.nickname) + '</b><span class="application-status">На рассмотрении</span></div><div class="rank-transition"><strong>' + esc(rankDisplay(r.current_rank)) + '</strong><span>→</span><strong>' + esc(rankDisplay(r.requested_rank)) + '</strong></div><p>' + esc(r.reason) + '</p>' + (r.criteria?.tasks?.length ? '<ul>' + r.criteria.tasks.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul>' : '') + (r.criteria?.alternative ? '<p>Альтернатива: ' + esc(r.criteria.alternative) + '</p>' : '') + (r.criteria?.evidence ? '<p>Подтверждение: ' + esc(r.criteria.evidence) + '</p>' : '') + '<label>Комментарий<textarea data-rank-note="' + r.id + '" rows="2"></textarea></label><div class="admin-actions"><button type="button" data-rank-review="' + r.id + '" data-status="Одобрена">Одобрить</button><button type="button" data-rank-review="' + r.id + '" data-status="Отклонена">Отклонить</button></div></article>').join("") : '<div class="empty">Заявок на повышение нет.</div>') + '<button class="secondary-button" type="button" data-refresh-ranks>Обновить заявки</button></section>';
  let adminContent = "";
  if (activeAdminSection === "Заявки на регистрацию") adminContent = '<div class="admin-applications">' + (adminApplications.filter(app => app.status === "На рассмотрении").length ? adminApplications.filter(app => app.status === "На рассмотрении").map(app => '<article class="admin-application"><div class="admin-application-top"><b>' + esc(app.nickname) + '</b><span class="application-status">' + esc(app.status) + '</span></div><p>Заявленный ранг: ' + esc(rankDisplay(app.game_rank)) + '</p><p>' + esc(app.message || "") + '</p><small>' + new Date(app.created_at).toLocaleString("ru-RU") + '</small><label>Комментарий<textarea data-decision-note="' + app.id + '" rows="2"></textarea></label><div class="admin-actions"><button type="button" data-review="' + app.id + '" data-status="Одобрена">Одобрить</button><button type="button" data-review="' + app.id + '" data-status="Отклонена">Отклонить</button></div></article>').join("") : '<div class="empty">Новых заявок на регистрацию нет.</div>') + '</div><button class="secondary-button" type="button" data-refresh-applications>Обновить список</button>';
  else if (activeAdminSection === "Заявки на повышение") adminContent = adminRankQueue;
  else if (activeAdminSection === "Изменение ранга") adminContent = adminManualForm;
  else adminContent = '<section class="admin-audit"><div class="notifications-toolbar"><b>Последние действия руководства</b><button type="button" class="secondary-button" data-refresh-audit>Обновить журнал</button></div>' + (adminActionLogs.length ? adminActionLogs.map(log => '<article class="audit-card"><div class="audit-card-top"><b>' + esc(log.action) + '</b><small>' + new Date(log.created_at).toLocaleString("ru-RU") + '</small></div><p><strong>Кто:</strong> ' + esc(log.actor_email || "Руководство") + '</p><p><strong>Участник:</strong> ' + esc(log.target_nickname || "—") + '</p>' + (log.details?.reason ? '<p><strong>Основание:</strong> ' + esc(log.details.reason) + '</p>' : '') + (log.details?.from_rank || log.details?.to_rank ? '<p><strong>Изменение:</strong> ' + esc(log.details.from_rank || "—") + ' → ' + esc(log.details.to_rank || "—") + '</p>' : '') + '</article>').join("") : '<div class="empty">Записей пока нет.</div>') + '</section>';
  return '<section class="admin-panel"><div class="admin-panel-head"><div><small>ЗАКРЫТЫЙ РАЗДЕЛ</small><h2>Инструменты руководства</h2><p>' + esc(adminUser.email || "") + '</p><p class="form-notice">' + esc(adminNotice || rankNotice) + '</p></div></div><div class="council-tabs admin-tools-tabs">' + adminTabs.map(name => '<button type="button" data-admin-section="' + name + '" class="' + (activeAdminSection === name ? "selected" : "") + '">' + name + '</button>').join("") + '</div>' + adminContent + '</section>';
}
async function loadMemberAccount() {
  if (!adminUser) return;
  const [profileResult, applicationResult, adminResult] = await Promise.all([
    supabase.from("member_profiles").select("user_id,nickname,telegram,game_rank").eq("user_id", adminUser.id).maybeSingle(),
    supabase.from("applications").select("id,status,decision_note,created_at").eq("user_id", adminUser.id).order("created_at", { ascending: false }),
    supabase.from("family_admins").select("user_id").eq("user_id", adminUser.id).maybeSingle()
  ]);
  // The member profile is the source of truth: manual leadership rank changes update it directly.
  // Old approved rank requests must not overwrite a newer rank assigned by leadership.
  accountProfile = profileResult.data || { user_id: adminUser.id, nickname: "", telegram: "", game_rank: "" };
  myApplications = applicationResult.data || [];
  isFamilyAdmin = !!adminResult.data;
  await refreshRankRequests();
  await refreshNotifications();
}
async function refreshApprovedMembers() {
  const result = await supabase.from("applications").select("id,user_id,nickname,game_rank,created_at").eq("status", "Одобрена").order("created_at", { ascending: false });
  if (result.error) return;
  const approved = (result.data || []).map(app => ({
    requestId: "supabase-" + app.id,
    nickname: app.nickname,
    rank: app.game_rank,
    position: "Член семьи",
    status: "Действующий",
    authUserId: app.user_id || null
  }));
  const approvedIds = new Set(approved.map(person => person.authUserId).filter(Boolean));
  const approvedNames = new Set(approved.map(person => String(person.nickname || "").trim().toLowerCase()));
  const saved = (data.familyMembers || []).filter(person =>
    !String(person.requestId || "").startsWith("supabase-") &&
    !(person.authUserId && approvedIds.has(person.authUserId)) &&
    !approvedNames.has(String(person.nickname || "").trim().toLowerCase())
  );
  data.familyMembers = saved.concat(approved);
}
async function refreshRankRequests() {
  if (!adminUser) { rankRequests = []; return; }
  const result = await supabase.from("rank_requests").select("*").order("created_at", { ascending: false });
  if (result.error) { rankNotice = "Не удалось загрузить кадровые заявки: " + result.error.message; rankRequests = []; return; }
  rankRequests = result.data || [];
}
async function refreshAdminApplications() {
  const result = await supabase.from("applications").select("*").order("created_at", { ascending: false });
  if (result.error) { adminNotice = "Нет доступа: аккаунт ещё не назначен администратором."; adminApplications = []; } else { adminApplications = result.data || []; adminNotice = ""; }
  render();
}
async function refreshNotifications() {
  if (!adminUser) { notifications = []; return; }
  const result = await supabase.from("notifications").select("*").eq("user_id", adminUser.id).order("created_at", { ascending: false }).limit(100);
  if (result.error) { notificationNotice = "Не удалось загрузить уведомления: " + result.error.message; return; }
  notifications = result.data || [];
  notificationNotice = "";
}
async function refreshAdminActionLogs() {
  if (!isFamilyAdmin) { adminActionLogs = []; return; }
  const result = await supabase.from("admin_action_logs").select("*").order("created_at", { ascending: false }).limit(200);
  if (result.error) { adminNotice = "Не удалось загрузить журнал: " + result.error.message; return; }
  adminActionLogs = result.data || [];
}
async function sendNotification(userId, title, body, kind = "info", href = "profile") {
  if (!userId || !adminUser) return null;
  const result = await supabase.from("notifications").insert({ user_id: userId, title, body, kind, href });
  return result;
}
async function writeAdminLog(action, targetUserId, targetNickname, details = {}) {
  if (!adminUser || !isFamilyAdmin) return null;
  return await supabase.from("admin_action_logs").insert({
    actor_id: adminUser.id, actor_email: adminUser.email || "",
    action, target_user_id: targetUserId || null, target_nickname: targetNickname || "", details
  });
}
function notificationsPage() {
  if (!adminUser) return '<h1>Уведомления</h1><p class="muted">Войди в личный кабинет, чтобы просматривать уведомления.</p>' + accountAuth();
  const unread = notifications.filter(item => !item.is_read).length;
  return '<h1>Центр уведомлений</h1><p class="muted">Здесь собраны решения руководства и важные события твоего аккаунта.</p>' +
    '<div class="notifications-toolbar"><span>' + (unread ? 'Непрочитанных: ' + unread : 'Все уведомления прочитаны') + '</span><button type="button" class="secondary-button" data-read-all ' + (unread ? '' : 'disabled') + '>Прочитать все</button><button type="button" class="secondary-button" data-refresh-notifications>Обновить</button></div>' +
    '<p class="form-notice">' + esc(notificationNotice) + '</p>' +
    (notifications.length ? '<div class="notification-list">' + notifications.map(item => '<article class="notification-card ' + (item.is_read ? 'is-read' : 'is-unread') + '"><div class="notification-card-top"><b>' + esc(item.title) + '</b><small>' + new Date(item.created_at).toLocaleString("ru-RU") + '</small></div><p>' + esc(item.body) + '</p><div class="notification-card-actions">' + (!item.is_read ? '<button type="button" data-read-notification="' + item.id + '">Отметить прочитанным</button>' : '<span>Прочитано</span>') + '</div></article>').join('') + '</div>' : '<div class="empty"><b>Пока уведомлений нет</b><p>Здесь появятся сообщения об одобрении заявок, повышениях и решениях руководства.</p></div>');
}
function decrees() {
  return '<h1>Указы семьи</h1>' + (data.decrees.length
    ? '<div class="cards">' + data.decrees.slice().sort((a,b) => b.number-a.number).map(d => `
      <article class="item decree"><div class="number">№ ${esc(d.number)}</div><div><b>${esc(d.title)}</b><p>${esc(d.date || "Дата не указана")}</p><p class="detail">${esc(d.summary || "")}</p></div></article>`).join("") + '</div>'
    : '<div class="empty">Архив пока пуст.</div>');
}

function council() {
  const sections = ["Состав", "Планируемые заседания", "Завершённые заседания"];
  const councilMembers = data.members.filter(m => m.group === "Совет семьи");
  const appointed = councilMembers.filter(m => !m.vacant);
  const vacant = councilMembers.filter(m => m.vacant);
  const planned = data.council?.plannedMeetings || [];
  const completed = data.council?.completedMeetings || [];
  const agendaList = items => {
    if (Array.isArray(items)) return '<ol class="council-agenda">' + items.map(item => '<li>' + esc(typeof item === "string" ? item : item.title || item.text || "") + '</li>').join("") + '</ol>';
    return '<p>' + esc(items || "Не указана") + '</p>';
  };
  let content = "";
  if (activeCouncilSection === "Состав") {
    content = `<section class="council-intro"><b>Совет Семьи</b><p>Коллегиальный орган управления семьи «Мастера». Создан указом № 136 от 08.09.2026.</p></section>
      <h2 class="council-heading">Председатель и члены Совета</h2>
      <div class="cards">${appointed.map(m => `<article class="item council-member"><div class="avatar">${esc((m.nickname || "?").slice(0,1))}</div><div class="member-info"><b>${esc(m.position)} ${m.rank ? esc(rankDisplay(m.rank)) : ""}</b><p>${esc(m.nickname)}</p><p>${esc(m.profile?.status || "Статус не указан")}${m.profile?.telegram ? " · " + esc(m.profile.telegram) : ""}</p></div></article>`).join("")}</div>
      ${vacant.length ? `<h2 class="council-heading">Вакантные места</h2><div class="cards">${vacant.map(m => `<article class="item vacant"><div class="avatar">—</div><div class="member-info"><b>${esc(m.position)} ${esc(m.rank || "")}</b><p>Вакантно</p></div><span class="vacancy">Вакантно</span></article>`).join("")}</div>` : ""}
      ${!appointed.length && !vacant.length ? '<div class="empty">Состав Совета пока не внесён.</div>' : ""}`;
  } else if (activeCouncilSection === "Планируемые заседания") {
    content = '<h2 class="council-heading">Предстоящие заседания</h2>' + (planned.length ? planned.map((m, i) => `<article class="council-record"><div class="council-record-top"><b>${esc(m.title || "Заседание Совета № " + (i + 1))}</b><span>Запланировано</span></div><p><strong>Дата и время:</strong> ${esc(m.date || "Не указаны")}</p><p><strong>Участники:</strong> ${esc(m.participants || "Не указаны")}</p><div class="council-record-agenda"><b>Повестка</b>${agendaList(m.agenda)}</div></article>`).join("") : '<div class="empty">Планируемых заседаний пока нет.</div>');
  } else {
    content = '<h2 class="council-heading">Архив завершённых заседаний</h2>' + (completed.length ? completed.map((m, i) => `<article class="council-record"><div class="council-record-top"><b>${esc(m.title || "Заседание Совета № " + (i + 1))}</b><span>${esc(m.status || "Завершено")}</span></div><div class="council-record-agenda"><b>Повестка</b>${agendaList(m.agenda)}</div><p><strong>Статус:</strong> ${esc(m.status || "Не указан")}</p><p><strong>Дата рассмотрения:</strong> ${esc(m.reviewDate || m.date || "Не указана")}</p><div class="council-record-decision"><b>Решение</b><p>${esc(m.decision || "Решение не внесено")}</p></div></article>`).join("") : '<div class="empty">Завершённых заседаний пока нет. После проведения заседания его итоги появятся здесь.</div>');
  }
  return `<h1>Совет Семьи</h1><p class="muted">Состав Совета, предстоящие заседания и архив рассмотренных вопросов.</p>
    <div class="council-tabs">${sections.map(name => `<button data-council-section="${name}" class="${activeCouncilSection === name ? "selected" : ""}">${name}</button>`).join("")}</div>
    <section class="council-content">${content}</section>`;
}

function regulations() {
  const docs = data.regulations || [];
  return '<p class="muted">Выберите документ, чтобы открыть его полный текст.</p>' +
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
  if (!r) return '<div class="empty">Текст правил пока не загружен.</div>';
  const list = (items) => items.map((item, i) => `<article class="rule-item"><span class="rule-number">${i+1}.</span><p>${esc(item)}</p></article>`).join("");
  const chapters = (r.chapters || []).map(ch => `
    <section class="rule-chapter">
      <h2>${esc(ch.title)}</h2>
      ${ch.rules.map(([num,body]) => `<article class="rule-item"><span class="rule-number">${esc(num)}</span><p>${esc(body)}</p></article>`).join("")}
    </section>`).join("");
  return `
    <section class="rule-panel"><h2>Содержание</h2><ol>${r.contents.map(x => `<li>${esc(x)}</li>`).join("")}</ol></section>
    <section class="rule-chapter"><h2>Общее положение семьи</h2>${list(r.general)}</section>
    <section class="rule-chapter"><h2>Виды наказаний в семье «Мастера»</h2>
      ${r.penalties.map(([name,desc]) => `<article class="penalty-item"><b>${esc(name)}</b><p>${esc(desc)}</p></article>`).join("")}
    </section>
    ${chapters}
    <p class="notice">Правила отображены в редакции, предоставленной руководством семьи.</p>`;
}


function promotionRulesDocument() {
  const stages = [
    { from: 1, to: 2, tasks: ["Вступить в Telegram-канал семьи", "Прочитать правила семьи"] },
    { from: 2, to: 3, tasks: ["Поучаствовать в событии 1 раз", "Занять 1–3 место в событии", "Положить в семейный бюджет 200 000", "Нарисовать 5 граффити"], alternative: "Положить в семейный бюджет 5 000 000" },
    { from: 3, to: 4, tasks: ["Создать розыгрыш", "Предложить событие и провести его", "Положить в семейный бюджет 400 000", "Нарисовать 10 граффити"], alternative: "Положить в семейный бюджет 10 000 000", bonus: "Сменить никнейм на формат Имя_Master (быстрое повышение до [4])" },
    { from: 4, to: 5, tasks: ["Создать 1 розыгрыш", "Предложить 2 события и провести их", "Положить в семейный бюджет 600 000", "Нарисовать 20 граффити"], alternative: "Положить в семейный бюджет 15 000 000" },
    { from: 5, to: 6, tasks: ["Создать 2 розыгрыша", "Предложить 3 события и провести их", "Положить в семейный бюджет 1 000 000", "Нарисовать 25 граффити", "Поставить никнейм в формате Имя_Master"] }
  ];
  return '<div class="promotion-document">' +
    '<p class="muted">Требования для самостоятельного повышения. Ранг [1] выдаётся при вступлении. Повышение на [7] и выше осуществляется исключительно по решению руководства.</p>' +
    stages.map(stage => '<article class="promotion-document-stage"><h3>' + esc(rankDisplay("[" + stage.from + "]")) + ' → ' + esc(rankDisplay("[" + stage.to + "]")) + '</h3><b>Обязательные требования</b><ol>' + stage.tasks.map(task => '<li>' + esc(task) + '</li>').join("") + '</ol>' + (stage.alternative ? '<p><b>Альтернативный вариант:</b> ' + esc(stage.alternative) + '</p>' : '') + (stage.bonus ? '<p><b>Бонусный вариант:</b> ' + esc(stage.bonus) + '</p>' : '') + '</article>').join("") +
    '<div class="promotion-document-stage leadership-only"><h3>С [6] на [7] и выше</h3><p>Только по исключительному решению руководства семьи «Мастера».</p></div></div>';
}
function documentsPage() {
  return '<h1>Документы семьи</h1><p class="muted">Все правила, положения и кадровые требования семьи «Мастера» собраны на одной странице.</p>' +
    '<section class="documents-section"><details class="document-accordion"><summary class="document-accordion-title"><span>Правила семьи</span><span class="document-accordion-toggle">Раскрыть</span></summary><div class="document-accordion-content">' + rules() + '</div></details></section>' +
    '<section class="documents-section"><details class="document-accordion"><summary class="document-accordion-title"><span>Положения семьи</span><span class="document-accordion-toggle">Раскрыть положения</span></summary><div class="document-accordion-content">' + regulations() + '</div></details></section>' +
    '<section class="documents-section"><details class="document-accordion"><summary class="document-accordion-title"><span>Система повышения</span><span class="document-accordion-toggle">Раскрыть требования</span></summary><div class="document-accordion-content">' + promotionRulesDocument() + '</div></details></section>';
}

function rankDisplay(value) {
  const raw = String(value ?? "").trim();
  const number = Number(raw.replace(/[^0-9.]/g, ""));
  const names = {
    1: "Печенюшки", 2: "Обычный чел", 3: "Падаван", 4: "Страж",
    5: "Подмастерье", 6: "Младший Мастер", 7: "Старший Мастер",
    8: "Мастер Наставник", 8.5: "Советник Семьи", 9: "Совет [9]",
    9.5: "Главный Заместитель", 10: "Главный Мастер"
  };
  if (!Number.isFinite(number) || !names[number]) return raw || "Ранг не указан";
  return names[number] + " [" + number + "]";
}

function rankSystem() {
  if (!adminUser) return '<h1>Кадровая система</h1><p class="muted">Войди в личный кабинет, чтобы подать заявку на повышение и следить за её рассмотрением.</p>' + accountAuth();
  const mine = rankRequests.filter(r => r.user_id === adminUser.id);
  const pending = mine.find(r => r.status === "На рассмотрении");
  const isMember = isFamilyAdmin || myApplications.some(app => app.status === "Одобрена");
  const current = Number(String(accountProfile?.game_rank || "").replace(/[^0-9.]/g, ""));
  const history = mine.filter(r => r.status === "Одобрена");
  const stages = {
    1: { to: 2, title: "Обычный чел [2]", tasks: ["Вступить в Telegram-канал семьи", "Прочитать правила семьи"] },
    2: { to: 3, title: "Падаван [3]", tasks: ["Поучаствовать в событии 1 раз", "Занять 1–3 место в событии", "Положить в семейный бюджет 200 000", "Нарисовать 5 граффити"], alternative: "Положить в семейный бюджет 5 000 000" },
    3: { to: 4, title: "Страж [4]", tasks: ["Создать розыгрыш", "Предложить событие и провести его", "Положить в семейный бюджет 400 000", "Нарисовать 10 граффити"], alternative: "Положить в семейный бюджет 10 000 000", bonus: "Сменить никнейм на формат Имя_Master (быстрое повышение до [4])" },
    4: { to: 5, title: "Подмастерье [5]", tasks: ["Создать 1 розыгрыш", "Предложить 2 события и провести их", "Положить в семейный бюджет 600 000", "Нарисовать 20 граффити"], alternative: "Положить в семейный бюджет 15 000 000" },
    5: { to: 6, title: "Младший Мастер [6]", tasks: ["Создать 2 розыгрыша", "Предложить 3 события и провести их", "Положить в семейный бюджет 1 000 000", "Нарисовать 25 граффити", "Поставить никнейм в формате Имя_Master"] }
  };
  const availableTargets = [2, 3, 4, 5, 6].filter(rank => rank > current);
  if (!availableTargets.includes(selectedRankTarget)) selectedRankTarget = availableTargets[0] || 2;
  const stage = stages[selectedRankTarget - 1];
  const sections = ["Подать заявку", "Мои заявки", "История повышений"];
  const criteriaView = c => {
    if (!c || typeof c !== "object") return "";
    const tasks = Array.isArray(c.tasks) ? c.tasks : [];
    return '<div class="rank-criteria-summary"><b>Отмеченные требования</b>' + (tasks.length ? '<ul>' + tasks.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul>' : '<p>Основные требования не отмечены.</p>') + (c.alternative ? '<p><b>Альтернативный вариант:</b> ' + esc(c.alternative) + '</p>' : '') + (c.bonus ? '<p><b>Бонус:</b> ' + esc(c.bonus) + '</p>' : '') + (c.evidence ? '<p><b>Подтверждение:</b> ' + esc(c.evidence) + '</p>' : '') + '</div>';
  };
  const requestCard = r => '<article class="rank-request-card"><div class="rank-request-top"><b>' + esc(r.nickname) + '</b><span class="application-status">' + esc(r.status) + '</span></div><div class="rank-transition"><strong>' + esc(rankDisplay(r.current_rank)) + '</strong><span>→</span><strong>' + esc(rankDisplay(r.requested_rank)) + '</strong></div>' + criteriaView(r.criteria) + '<p>' + esc(r.reason) + '</p><small>Подано: ' + new Date(r.created_at).toLocaleString("ru-RU") + '</small>' + (r.admin_note ? '<div class="rank-admin-note"><b>Комментарий руководства</b><p>' + esc(r.admin_note) + '</p></div>' : "") + '</article>';
  let content = "";
  if (activeRankSection === "Подать заявку") {
    if (!isMember) content = '<div class="empty"><b>Повышение доступно действующим членам семьи</b><p>Сначала дождись одобрения заявки на вступление.</p></div>';
    else if (pending) content = '<div class="empty"><b>Заявка уже находится на рассмотрении</b><p>Дождись решения руководства. Одновременно можно иметь только одну активную заявку.</p></div>' + requestCard(pending);
    else if (!stage) content = '<section class="rank-info"><b>Повышение до Старшего Мастера [7] и выше</b><p>Согласно системе семьи, начиная с ранга Старший Мастер [7] повышения производятся исключительно по решению руководства. Самостоятельная заявка через эту форму не подаётся.</p></section>';
    else content = `<section class="rank-info"><b>Выбери желаемый ранг</b><p>Выбери ранг от [2] до [6]. После выбора появятся требования именно для него. Ранг [1] выдаётся при вступлении, а [7] и выше — только решением руководства.</p></section><form id="rank-request-form" class="family-form rank-form"><label>Желаемый ранг<select name="requested_rank" id="rank-target-select" required>${availableTargets.map(rank => '<option value="' + rank + '"' + (rank === selectedRankTarget ? ' selected' : '') + '>' + esc(rankDisplay("[" + rank + "]")) + '</option>').join("")}</select></label><div class="rank-stage-label">Текущий ранг: ${esc(rankDisplay(accountProfile?.game_rank))} → ${esc(rankDisplay("[" + selectedRankTarget + "]"))}</div><div class="rank-checklist"><b>Обязательные требования</b>${stage.tasks.map((task,i) => `<label class="rank-check"><input type="checkbox" name="task" value="${esc(task)}"><span>${i+1}. ${esc(task)}</span></label>`).join("")}</div>${stage.alternative ? `<div class="rank-alternative"><b>ИЛИ альтернативный вариант</b><label class="rank-check"><input type="checkbox" name="alternative" value="${esc(stage.alternative)}"><span>${esc(stage.alternative)}</span></label></div>` : ""}${stage.bonus ? `<div class="rank-alternative rank-bonus"><b>Бонусный вариант</b><label class="rank-check"><input type="checkbox" name="bonus" value="${esc(stage.bonus)}"><span>${esc(stage.bonus)}</span></label></div>` : ""}<label>Ссылка или описание подтверждений<textarea name="evidence" minlength="5" maxlength="1500" rows="3" required placeholder="Ссылки на скриншоты, видео или описание подтверждений…"></textarea></label><label>Комментарий к заявке<textarea name="reason" minlength="10" maxlength="1000" rows="3" required placeholder="Дополнительная информация для руководства…"></textarea></label><button class="apply-button" type="submit">Отправить заявку на повышение</button></form>`;
  } else if (activeRankSection === "Мои заявки") {
    content = mine.length ? mine.map(requestCard).join("") : '<div class="empty">Ты ещё не подавал заявки на повышение.</div>';
  } else {
    content = history.length ? history.map(requestCard).join("") : '<div class="empty">Одобренных повышений пока нет.</div>';
  }
  const pendingRequests = rankRequests.filter(r => r.status === "На рассмотрении");

  return '<h1>Кадровая система</h1><p class="muted">Повышение рангов по утверждённым требованиям семьи «Мастера».</p><div class="council-tabs rank-tabs">' + sections.map(name => '<button data-rank-section="' + name + '" class="' + (activeRankSection === name ? "selected" : "") + '">' + name + '</button>').join("") + '</div><p class="form-notice">' + esc(rankNotice) + '</p><section class="rank-content">' + content + '</section>' + '';
}

function accountAuth() {
  return '<section class="account-card"><div class="account-kicker">ЛИЧНЫЙ КАБИНЕТ</div><h2>Вход в систему</h2><p>Войди, чтобы открыть профиль и подать заявку в семью.</p>' +
    '<form id="member-login-form" class="family-form"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Пароль<input name="password" type="password" autocomplete="current-password" required minlength="8"></label><button class="apply-button" type="submit">Войти</button></form>' +
    '<div class="account-or">Ещё нет аккаунта?</div><form id="member-signup-form" class="family-form"><label>Email<input name="email" type="email" required></label><label>Пароль<input name="password" type="password" required minlength="8"></label><button class="secondary-button" type="submit">Создать аккаунт</button></form><p class="form-notice">' + esc(memberAuthNotice) + '</p></section>';
}
function registration() {
  if (!adminUser) return '<h1>Регистрация</h1><p class="muted">Создай личный аккаунт или войди, если уже зарегистрирован.</p>' + accountAuth();
  const p = accountProfile || {};
  const latest = myApplications[0];
  const locked = latest && (latest.status === "На рассмотрении" || latest.status === "Одобрена");
  return '<h1>Регистрация в семье</h1><p class="muted">Заполни данные и отправь одну заявку. Telegram не требуется.</p>' +
    '<section class="account-card"><div class="account-kicker">ТВОЙ АККАУНТ</div><p>' + esc(adminUser.email || '') + '</p>' +
    (locked ? '<div class="profile-row"><span>Статус заявки</span><b>' + esc(latest.status) + '</b></div><p class="muted">' + (latest.status === "Одобрена" ? 'Твоя заявка уже одобрена руководством.' : 'Заявка уже отправлена и ожидает решения руководства.') + '</p>' :
    '<form id="member-application-form" class="family-form">' +
    '<label>Игровой никнейм<input name="nickname" required minlength="2" maxlength="40" value="' + esc(p.nickname || '') + '" placeholder="Например, Ярик Мастер"></label>' +
    '<label>Текущий игровой ранг<input name="game_rank" required maxlength="30" value="' + esc(p.game_rank || '') + '" placeholder="Например, 6"></label>' +
    '<label>Дополнительная информация<textarea name="message" rows="3" maxlength="1000" placeholder="Необязательно"></textarea></label>' +
    '<button class="apply-button" type="submit">Сохранить данные и отправить заявку</button></form>') +
    '<p class="form-notice">' + esc(applicationNotice) + '</p></section>';
}
function profilePage() {
  if (!adminUser) return '<h1>Мой профиль</h1><p class="muted">Войди в личный кабинет, чтобы посмотреть свою карточку.</p>' + accountAuth();
  const p = accountProfile || {};
  const latest = myApplications[0];
  return '<h1>Мой профиль</h1><section class="account-card profile-account"><div class="profile-avatar">' + esc((p.nickname || adminUser.email || '?').slice(0,1).toUpperCase()) + '</div><h2>' + esc(p.nickname || 'Новый участник') + '</h2><p class="profile-email">' + esc(adminUser.email || '') + '</p>' +
    '<div class="profile-row"><span>Игровой ранг</span><b>' + esc(p.game_rank ? rankDisplay(p.game_rank) : 'Не указан') + '</b></div><div class="profile-row"><span>Заявка</span><b>' + esc(latest ? latest.status : 'Не подавалась') + '</b></div>' +
    (latest && latest.decision_note ? '<p class="form-notice">' + esc(latest.decision_note) + '</p>' : '') +
    '<button class="secondary-button" type="button" data-edit-profile>Изменить данные</button><button class="secondary-button" type="button" data-account-signout>Выйти из аккаунта</button></section><p class="muted">Должность и статус участника отображаются после решения руководства.</p>';
}
function adminPage() { return isFamilyAdmin ? '<h1>Панель руководства</h1>' + adminPanel() : '<h1>Панель руководства</h1><div class="empty">Этот раздел доступен только руководству семьи.</div>'; }

function render() {
  const pages = { home, members, council, decrees, documents: documentsPage, registration, profile: profilePage, admin: adminPage, ranks: rankSystem, notifications: notificationsPage };
  root.innerHTML = `
    <div class="app">
      <div class="snowfall" aria-hidden="true"></div>
      <header><div class="logo">М</div><div class="brand-title"><small>ОФИЦИАЛЬНАЯ СИСТЕМА</small><b>Семья Мастера</b></div><div class="header-actions">${adminUser ? '<button class="notification-bell" type="button" data-notifications-open aria-label="Центр уведомлений">🔔' + (notifications.some(n => !n.is_read) ? '<i>' + notifications.filter(n => !n.is_read).length + '</i>' : '') + '</button>' : ""}<button class="theme-switch" data-theme-toggle aria-label="Переключить оформление">${siteTheme === "winter" ? "☀ Обычная" : "❄ Новый год"}</button><button class="menu-button" data-menu-toggle aria-label="Открыть меню" aria-expanded="${menuOpen}"><span></span><span></span><span></span></button></div></header>
      ${menuOpen ? `<div class="site-menu-backdrop" data-menu-backdrop><section class="site-menu" role="dialog" aria-label="Меню сайта"><div class="site-menu-head"><b>Меню</b><button type="button" data-menu-close>×</button></div><button data-menu-page="registration"><span>＋</span><span><b>Регистрация</b><small>Создать аккаунт и подать заявку</small></span></button><button data-menu-page="profile"><span>♙</span><span><b>Мой профиль</b><small>Личная карточка участника</small></span></button>${adminUser ? '<button data-menu-page="notifications"><span>🔔</span><span><b>Уведомления' + (notifications.some(n => !n.is_read) ? ' · ' + notifications.filter(n => !n.is_read).length : '') + '</b><small>Решения и события аккаунта</small></span></button>' : ""}<button data-menu-page="ranks"><span>↗</span><span><b>Кадровая система</b><small>Повышение рангов и история</small></span></button>${isFamilyAdmin ? '<button data-menu-page="admin"><span>⚙</span><span><b>Инструменты руководства</b><small>Заявки и управление составом</small></span></button>' : ""}</section></div>` : ""}
      <main>${pages[active]()}${loadError ? '<p class="notice">Не удалось загрузить файл данных. Проверьте public/data.json.</p>' : ""}</main>
      <nav>${tabs.map(([id,label,icon]) => `<button data-tab="${id}" class="${active===id?"selected":""}"><span>${icon}</span>${label}</button>`).join("")}</nav>
      <footer>Проект семьи «Мастера» · GitHub Pages</footer>
    </div>`;
  root.querySelector("[data-notifications-open]")?.addEventListener("click", async () => { active = "notifications"; await refreshNotifications(); render(); });
  root.querySelector("[data-menu-toggle]")?.addEventListener("click", () => { menuOpen = !menuOpen; render(); });
  root.querySelector("[data-menu-close]")?.addEventListener("click", () => { menuOpen = false; render(); });
  root.querySelector("[data-menu-backdrop]")?.addEventListener("click", event => { if (event.target === event.currentTarget) { menuOpen = false; render(); } });
  root.querySelectorAll("[data-menu-page]").forEach(button => button.addEventListener("click", () => { active = button.dataset.menuPage; menuOpen = false; render(); }));
  root.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
    siteTheme = siteTheme === "winter" ? "classic" : "winter";
    try { localStorage.setItem("masters-site-theme", siteTheme); } catch {}
    document.documentElement.dataset.theme = siteTheme;
    render();
  });
  document.documentElement.dataset.theme = siteTheme;
  root.querySelector("[data-back-members]")?.addEventListener("click", () => { selectedMember = null; selectedFamilyMember = null; render(); });
  root.querySelectorAll("[data-family-profile]").forEach(card => card.addEventListener("click", () => { selectedFamilyMember = Number(card.dataset.familyProfile); render(); }));
  root.querySelectorAll("[data-profile]").forEach(card => card.addEventListener("click", () => { selectedMember = Number(card.dataset.profile); render(); }));
  root.querySelectorAll("[data-roster-section]").forEach(button => button.addEventListener("click", () => {
    activeRosterSection = button.dataset.rosterSection;
    selectedMember = null;
    render();
  }));
  root.querySelectorAll("[data-council-section]").forEach(button => button.addEventListener("click", () => { activeCouncilSection = button.dataset.councilSection; render(); }));
  root.querySelectorAll("[data-group]").forEach(button => button.addEventListener("click", () => {
    activeLeadershipGroup = button.dataset.group;
    render();
  }));
  root.querySelectorAll("[data-home-section]").forEach(button => button.addEventListener("click", () => {
    homeSection = button.dataset.homeSection;
    render();
  }));
  root.querySelector("[data-home-back]")?.addEventListener("click", () => {
    homeSection = "overview";
    render();
  });
  root.querySelector("#member-signup-form")?.addEventListener("submit", async event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const result = await supabase.auth.signUp({ email: values.email.trim(), password: values.password, options: { emailRedirectTo: "https://emelanovaroslav48-pixel.github.io/masters-family-system/" } }); memberAuthNotice = result.error ? "Не удалось создать аккаунт. Проверь email и пароль." : "Аккаунт создан. Подтверди почту по ссылке из письма, затем войди."; render(); });
  root.querySelector("#member-login-form")?.addEventListener("submit", async event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const result = await supabase.auth.signInWithPassword({ email: values.email.trim(), password: values.password }); if (result.error) { memberAuthNotice = "Не удалось войти. Проверь email и пароль."; render(); return; } adminUser = result.data.user; await loadMemberAccount(); render(); });
  root.querySelector("#member-application-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!adminUser) { applicationNotice = "Сначала войди в аккаунт."; render(); return; }
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const nickname = String(values.nickname || "").trim();
    const gameRank = String(values.game_rank || "").trim();
    const message = String(values.message || "").trim();
    if (nickname.length < 2 || !gameRank) { applicationNotice = "Укажи игровой никнейм и текущий ранг."; render(); return; }
    const button = event.currentTarget.querySelector("button[type=submit]");
    if (button) { button.disabled = true; button.textContent = "Сохраняем и отправляем…"; }
    const profilePayload = { user_id: adminUser.id, nickname, telegram: "Не указан", game_rank: gameRank, updated_at: new Date().toISOString() };
    const profileResult = await supabase.from("member_profiles").upsert(profilePayload, { onConflict: "user_id" });
    if (profileResult.error) {
      applicationNotice = "Не удалось сохранить данные: " + profileResult.error.message;
      render();
      return;
    }
    accountProfile = profilePayload;
    const existing = await supabase.from("applications").select("id,status").eq("user_id", adminUser.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (existing.error) {
      applicationNotice = "Не удалось проверить предыдущую заявку: " + existing.error.message;
      render();
      return;
    }
    if (existing.data && (existing.data.status === "На рассмотрении" || existing.data.status === "Одобрена")) {
      applicationNotice = existing.data.status === "Одобрена" ? "Твоя заявка уже одобрена." : "Заявка уже находится на рассмотрении.";
      await loadMemberAccount();
      render();
      return;
    }
    const result = await supabase.from("applications").insert({
      user_id: adminUser.id,
      nickname,
      game_rank: gameRank,
      telegram: "Не указан",
      message
    });
    if (result.error) {
      applicationNotice = "Не удалось отправить заявку: " + result.error.message;
    } else {
      applicationNotice = "Заявка отправлена! Она появилась в панели руководства.";
      await loadMemberAccount();
    }
    render();
  });
  root.querySelector("[data-edit-profile]")?.addEventListener("click", () => { active = "registration"; render(); });
  root.querySelector("[data-account-signout]")?.addEventListener("click", async () => { await supabase.auth.signOut(); adminUser = null; isFamilyAdmin = false; accountProfile = null; myApplications = []; notifications = []; active = "profile"; render(); });
  root.querySelector("[data-admin-toggle]")?.addEventListener("click", () => { adminPanelOpen = !adminPanelOpen; render(); });
  root.querySelector("#admin-login-form")?.addEventListener("submit", async event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const result = await supabase.auth.signInWithPassword({ email: values.email, password: values.password }); if (result.error) { adminNotice = "Не удалось войти. Проверь email и пароль."; render(); return; } adminUser = result.data.user; await refreshAdminApplications(); });
  root.querySelector("#admin-signup-form")?.addEventListener("submit", async event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const result = await supabase.auth.signUp({ email: values.email, password: values.password, options: { emailRedirectTo: "https://emelanovaroslav48-pixel.github.io/masters-family-system/" } }); adminNotice = result.error ? "Не удалось создать аккаунт: " + result.error.message : "Аккаунт создан. Подтверди почту, затем сообщи мне email для выдачи доступа."; render(); });
  root.querySelector("[data-refresh-applications]")?.addEventListener("click", refreshAdminApplications);
  root.querySelectorAll("[data-review]").forEach(button => button.addEventListener("click", async () => {
    const id = button.dataset.review;
    const note = root.querySelector('[data-decision-note="' + id + '"]')?.value || "";
    const app = adminApplications.find(item => item.id === id);
    const result = await supabase.from("applications").update({ status: button.dataset.status, decision_note: note, reviewed_at: new Date().toISOString(), reviewed_by: adminUser.id }).eq("id", id);
    if (result.error) adminNotice = "Не удалось сохранить решение.";
    else {
      const approved = button.dataset.status === "Одобрена";
      if (app?.user_id) await sendNotification(app.user_id, approved ? "Заявка на вступление одобрена" : "Заявка на вступление отклонена", approved ? "Руководство одобрило твою заявку. Добро пожаловать в семью «Мастера»!" : (note || "Руководство отклонило заявку. Обратись к руководству за подробностями."), approved ? "success" : "warning", "profile");
      await writeAdminLog(approved ? "Одобрение заявки на вступление" : "Отклонение заявки на вступление", app?.user_id, app?.nickname, { reason: note });
      await refreshApprovedMembers();
      await refreshAdminActionLogs();
    }
    await refreshAdminApplications();
  }));
  root.querySelectorAll("[data-rank-section]").forEach(button => button.addEventListener("click", () => { activeRankSection = button.dataset.rankSection; render(); }));
  root.querySelector("#rank-target-select")?.addEventListener("change", event => { selectedRankTarget = Number(event.currentTarget.value); rankNotice = ""; render(); });
  root.querySelectorAll("[data-admin-section]").forEach(button => button.addEventListener("click", async () => { activeAdminSection = button.dataset.adminSection; if (activeAdminSection === "Журнал действий") await refreshAdminActionLogs(); render(); }));
  root.querySelector("[data-refresh-audit]")?.addEventListener("click", async () => { await refreshAdminActionLogs(); render(); });
  root.querySelector("[data-refresh-notifications]")?.addEventListener("click", async () => { await refreshNotifications(); render(); });
  root.querySelectorAll("[data-read-notification]").forEach(button => button.addEventListener("click", async () => { const result = await supabase.from("notifications").update({ is_read: true }).eq("id", button.dataset.readNotification).eq("user_id", adminUser.id); if (result.error) notificationNotice = "Не удалось отметить уведомление."; await refreshNotifications(); render(); }));
  root.querySelector("[data-read-all]")?.addEventListener("click", async () => { const result = await supabase.from("notifications").update({ is_read: true }).eq("user_id", adminUser.id).eq("is_read", false); if (result.error) notificationNotice = "Не удалось обновить уведомления."; await refreshNotifications(); render(); });
  root.querySelector("#rank-request-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!adminUser || !accountProfile?.nickname || !accountProfile?.game_rank || (!isFamilyAdmin && !myApplications.some(app => app.status === "Одобрена"))) { rankNotice = "Повышение доступно только действующим членам семьи."; render(); return; }
    const current = Number(String(accountProfile.game_rank || "").replace(/[^0-9.]/g, ""));
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const target = Number(values.requested_rank);
    const stages = {
      1: { to: 2, tasks: ["Вступить в Telegram-канал семьи", "Прочитать правила семьи"] },
      2: { to: 3, tasks: ["Поучаствовать в событии 1 раз", "Занять 1–3 место в событии", "Положить в семейный бюджет 200 000", "Нарисовать 5 граффити"], alternative: "Положить в семейный бюджет 5 000 000" },
      3: { to: 4, tasks: ["Создать розыгрыш", "Предложить событие и провести его", "Положить в семейный бюджет 400 000", "Нарисовать 10 граффити"], alternative: "Положить в семейный бюджет 10 000 000", bonus: "Сменить никнейм на формат Имя_Master (быстрое повышение до [4])" },
      4: { to: 5, tasks: ["Создать 1 розыгрыш", "Предложить 2 события и провести их", "Положить в семейный бюджет 600 000", "Нарисовать 20 граффити"], alternative: "Положить в семейный бюджет 15 000 000" },
      5: { to: 6, tasks: ["Создать 2 розыгрыша", "Предложить 3 события и провести их", "Положить в семейный бюджет 1 000 000", "Нарисовать 25 граффити", "Поставить никнейм в формате Имя_Master"] }
    };
    const stage = stages[target - 1];
    if (!Number.isInteger(target) || target < 2 || target > 6 || target <= current || !stage) { rankNotice = "Выбери доступный ранг выше текущего — от [2] до [6]."; render(); return; }
    const completed = Array.from(form.querySelectorAll('input[name="task"]:checked')).map(input => input.value);
    const alternative = form.querySelector('input[name="alternative"]:checked')?.value || "";
    const bonus = form.querySelector('input[name="bonus"]:checked')?.value || "";
    const evidence = String(values.evidence || "").trim();
    const reason = String(values.reason || "").trim();
    const allTasks = stage.tasks.every(task => completed.includes(task));
    const validBonus = target === 4 && !!bonus && /_Master$/i.test(accountProfile.nickname);
    if (!allTasks && !alternative && !validBonus) { rankNotice = "Отметь все основные требования либо выбери доступный альтернативный вариант."; render(); return; }
    if (alternative && allTasks) { rankNotice = "Выбери один путь повышения: все основные требования или альтернативный взнос."; render(); return; }
    if (bonus && !validBonus) { rankNotice = "Для бонусного повышения никнейм должен оканчиваться на _Master."; render(); return; }
    if (evidence.length < 5 || reason.length < 10) { rankNotice = "Добавь подтверждение и комментарий к заявке."; render(); return; }
    const button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Отправляем…"; }
    const criteria = { tasks: allTasks ? completed : [], alternative, bonus, evidence };
    const result = await supabase.from("rank_requests").insert({ user_id: adminUser.id, nickname: accountProfile.nickname, current_rank: accountProfile.game_rank, requested_rank: "[" + target + "]", reason, criteria });
    if (result.error) rankNotice = result.error.code === "23505" ? "У тебя уже есть заявка на рассмотрении." : "Не удалось отправить заявку: " + result.error.message;
    else rankNotice = "Заявка отправлена руководству на проверку.";
    await refreshRankRequests();
    render();
  });
  root.querySelector("#manual-rank-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!isFamilyAdmin || !adminUser) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    const option = form.querySelector('select[name="user_id"] option:checked');
    const nickname = option?.dataset.nickname || "";
    const currentRank = option?.dataset.rank || "Не указан";
    const requestedRank = String(values.requested_rank || "");
    const reason = String(values.reason || "").trim();
    const userId = String(values.user_id || "");
    if (!userId || !requestedRank || reason.length < 10) { rankNotice = "Укажи основание изменения ранга (не менее 10 символов)."; render(); return; }
    const next = Number(requestedRank.replace(/[^0-9.]/g, ""));
    const current = Number(currentRank.replace(/[^0-9.]/g, ""));
    if (Number.isFinite(current) && next === current) { rankNotice = "У участника уже установлен этот ранг."; render(); return; }
    const button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Сохраняем решение…"; }
    const profileUpdate = await supabase.from("member_profiles").update({ game_rank: requestedRank, updated_at: new Date().toISOString() }).eq("user_id", userId).select("user_id,game_rank").maybeSingle();
    if (profileUpdate.error || !profileUpdate.data) { rankNotice = "Не удалось изменить ранг в профиле. Проверь права руководства и наличие профиля участника." + (profileUpdate.error ? " " + profileUpdate.error.message : " Запись не была обновлена."); render(); return; }
    const appUpdate = await supabase.from("applications").update({ game_rank: requestedRank }).eq("user_id", userId).eq("status", "Одобрена");
    if (appUpdate.error) { rankNotice = "Не удалось обновить карточку участника: " + appUpdate.error.message; render(); return; }
    const historyInsert = await supabase.from("rank_requests").insert({ user_id: userId, nickname, current_rank: currentRank, requested_rank: requestedRank, reason, status: "Одобрена", reviewed_at: new Date().toISOString(), reviewed_by: adminUser.id, criteria: { leadership_decision: true } });
    if (historyInsert.error) rankNotice = "Ранг обновлён, но не удалось записать историю: " + historyInsert.error.message;
    else rankNotice = "Ранг участника успешно назначен решением руководства.";
    await sendNotification(userId, "Изменён игровой ранг", "Руководство изменило твой ранг: " + rankDisplay(currentRank) + " → " + rankDisplay(requestedRank) + ". Основание: " + reason, "rank", "profile");
    await writeAdminLog("Ручное изменение ранга", userId, nickname, { from_rank: currentRank, to_rank: requestedRank, reason });
    await refreshAdminActionLogs();
    await refreshApprovedMembers();
    await refreshRankRequests();
    render();
  });
  root.querySelector("[data-refresh-ranks]")?.addEventListener("click", async () => { await refreshRankRequests(); render(); });
  root.querySelectorAll("[data-rank-review]").forEach(button => button.addEventListener("click", async () => {
    if (!isFamilyAdmin || !adminUser) return;
    const id = button.dataset.rankReview;
    const request = rankRequests.find(item => item.id === id);
    if (!request) return;
    const note = root.querySelector("[data-rank-note=\"" + id + "\"]")?.value?.trim() || "";
    button.disabled = true;
    if (button.dataset.status === "Одобрена") {
      const profileUpdate = await supabase.from("member_profiles").update({ game_rank: request.requested_rank, updated_at: new Date().toISOString() }).eq("user_id", request.user_id);
      if (profileUpdate.error) { rankNotice = "Не удалось обновить ранг в профиле: " + profileUpdate.error.message; render(); return; }
      const appUpdate = await supabase.from("applications").update({ game_rank: request.requested_rank }).eq("user_id", request.user_id).eq("status", "Одобрена");
      if (appUpdate.error) { rankNotice = "Не удалось обновить ранг участника: " + appUpdate.error.message; render(); return; }
    }
    const result = await supabase.from("rank_requests").update({ status: button.dataset.status, admin_note: note, reviewed_at: new Date().toISOString(), reviewed_by: adminUser.id }).eq("id", id);
    if (result.error) rankNotice = "Не удалось сохранить решение: " + result.error.message;
    else {
      const approved = button.dataset.status === "Одобрена";
      rankNotice = approved ? "Повышение одобрено. Ранг участника обновлён." : "Заявка отклонена.";
      await sendNotification(request.user_id, approved ? "Повышение одобрено" : "Заявка на повышение отклонена", approved ? "Руководство одобрило повышение до " + rankDisplay(request.requested_rank) + "." : (note || "Руководство отклонило заявку на повышение."), approved ? "success" : "warning", "profile");
      await writeAdminLog(approved ? "Одобрение повышения" : "Отклонение заявки на повышение", request.user_id, request.nickname, { from_rank: request.current_rank, to_rank: request.requested_rank, reason: note || request.reason });
      await refreshAdminActionLogs();
    }
    await refreshRankRequests();
    await refreshApprovedMembers();
    if (adminUser) await loadMemberAccount();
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
  .then(async json => { data = { ...data, ...json }; await refreshApprovedMembers(); const session = await supabase.auth.getSession(); adminUser = session.data.session?.user || null; if (adminUser) await loadMemberAccount(); render(); })
  .catch(() => { loadError = true; render(); });
