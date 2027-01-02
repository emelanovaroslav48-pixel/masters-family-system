import "./style.css";
import { attachDocumentPreview } from "./document-preview.js";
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
  ["decrees", "Документы", "▤"],
  ["documents", "Положения", "§"],
  ["discipline", "Взыскания", "⚑"]
];
let active = "home";

let familyEvents = [];
let familyEventProposals = [];
let familyEventParticipants = [];
let eventNotice = "";
let activeEventFilter = "Активные";

let siteTheme = (() => { try { const saved = localStorage.getItem("masters-site-theme"); return ["classic", "winter", "special"].includes(saved) ? saved : "classic"; } catch { return "classic"; } })();
let homeSection = "overview";
let familyLotteries = [];
let lotteryTickets = [];
let myLotteryTicket = null;
let lotteryNotice = "";
let familyAnnouncements = [];
let announcementNotice = "";
let announcementCategory = "Все";
const familyVehicles = ["Volvo FH16 460","Cargobob нефтевоз","BMW M5 g90","Peterbilt 579","Bugatti Atlantic","MB 6x6","Trans-AM 20000","Seymoor Creeps School Bus","Scania Chimera","Фура Зверя Tier 2"];
let activeLeadershipGroup = "Все";
let activeRosterSection = "Члены семьи";
let rosterSearchQuery = "";
let selectedMember = null;
let selectedFamilyMember = null;
let applicationPanelOpen = false;
let adminPanelOpen = false;
let menuOpen = false;
let helperMenuOpen = false;
let supportRequests = [];
let supportNotice = "";let activeHelperSection = "members";let profileEditOpen = false;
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
let expandedCouncilProtocolId = null;
let councilMeetings=[]; let councilVotes=[]; let councilGuestRequests=[]; let councilGuestApprovals=[]; let councilAttendance=[]; let councilCandidates=[]; let councilNotice="";
let rankRequests = [];
let rankNotice = "";
let activeRankSection = "Подать заявку";
let selectedRankTarget = 2;
let activeAdminSection = "Заявки";
let notifications = [];
let adminActionLogs = [];
let disciplinaryActions = [];
let seniorDistinctionAwards = [];
let seniorPremiumTasks = [];
let seniorAwardNotice = "";
let disciplineAppeals = [];
let personnelEvents = [];
let seniorMeetings = [];
let seniorSectors = [], seniorSectorMembers = [], seniorSectorNotice = "";
let seniorMeetingNotice = "";
let activeSeniorSection = "Собрания";
let seniorReports=[], seniorReportNotice="", seniorShopOrders=[];
let seniorFinanceTransactions=[], seniorFinanceBalance=0, seniorFinanceOperationsCount=0, seniorFinanceIncome=0, seniorFinanceExpense=0, seniorFinanceNotice="";
function seniorReportRank(){const a=myApplications.find(x=>x.status==="Одобрена");return Number(String(accountProfile?.game_rank||a?.game_rank||"").replace(/[^0-9.]/g,""))||0;}
function seniorCanSubmitReport(){return !!adminUser&&[7,8,9].includes(seniorReportRank());}
function seniorCanReviewReport(){return !!adminUser&&seniorReportRank()>=9.5;}
function seniorReportWeek(){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()),g=t=>Number(p.find(x=>x.type===t).value),d=new Date(Date.UTC(g("year"),g("month")-1,g("day"))),dow=d.getUTCDay(),end=new Date(d);end.setUTCDate(d.getUTCDate()-(dow||7)+7);const start=new Date(end);start.setUTCDate(end.getUTCDate()-6);return{start:start.toISOString().slice(0,10),end:end.toISOString().slice(0,10)};}
function seniorMoscowDate(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Moscow",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
function seniorPointsExpiry(report){const d=new Date(report.week_end+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+7);return d.toISOString().slice(0,10);}
function seniorReportPoints(rank,v){const n=k=>Math.max(0,Number(v[k]||0)||0),r=rank===7?{g:3,e:4,i:2,a:1,s:1,w:1,sec:3,p:0}:rank===8?{g:2,e:3,i:2,a:1,s:1,w:1,sec:3,p:0}:{g:2,e:3,i:2,a:1,s:1,w:1,sec:3,p:2},b=({none:0,"2":1,"4":2,"10":5,"20":8,"40":10})[v.budget_tier]||0;return Math.min(n("giveaways"),3)*r.g+n("events")*r.e+n("invites")*r.i+n("answers")*r.a+n("sanctions")*r.s+n("awards")*r.w+n("promotions")*r.p+b+n("meetings")*3+n("capts")+n("won_capts")*2+Math.floor(n("graffiti")/5)+n("award_exchange")*3+n("special_task_points");}
async function refreshSeniorReports(){const r=await supabase.from("senior_weekly_reports").select("*").order("week_start",{ascending:false}).limit(150);if(r.error)seniorReportNotice="Ошибка загрузки: "+r.error.message;else seniorReports=r.data||[];}
async function refreshSeniorShopOrders(){const r=await supabase.from("senior_point_shop_orders").select("*").order("created_at",{ascending:false}).limit(150);if(!r.error)seniorShopOrders=r.data||[];}
async function refreshSeniorDistinctionAwards(){if(!adminUser){seniorDistinctionAwards=[];return;}const r=await supabase.from("senior_distinction_awards").select("*").order("issued_at",{ascending:false}).limit(500);if(!r.error)seniorDistinctionAwards=r.data||[];}
async function refreshSeniorPremiumTasks(){if(!canOpenSeniorStaff()){seniorPremiumTasks=[];return;}const r=await supabase.from("senior_premium_tasks").select("*").order("created_at",{ascending:false}).limit(300);if(!r.error)seniorPremiumTasks=r.data||[];else seniorAwardNotice="Не удалось загрузить список премий: "+r.error.message;}
async function saveSeniorReportReview(id,status,form){if(!seniorCanReviewReport())return;const v=form?Object.fromEntries(new FormData(form).entries()):{},points=Math.max(0,Math.min(999,Number(v.awarded_points||0))),r=await supabase.from("senior_weekly_reports").update({status,awarded_points:status==="approved"?points:null,reviewer_id:adminUser.id,reviewer_nickname:accountProfile?.nickname||adminUser.email||"Проверяющий",reviewer_note:String(v.reviewer_note||"").trim(),reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",id).in("status",["pending","revision"]).select("id,user_id,nickname,week_start,claimed_points").maybeSingle();if(r.error||!r.data)seniorReportNotice="Ошибка проверки: "+(r.error?.message||"отчёт уже обработан");else{seniorReportNotice=status==="approved"?"Отчёт одобрен, баллы начислены в журнал автоматически.":"Решение сохранено.";}await refreshSeniorReports();render();}
function seniorWeeklyPage(){const eligible=seniorCanSubmitReport(),review=seniorCanReviewReport(),week=seniorReportWeek(),mine=seniorReports.find(x=>x.user_id===adminUser?.id&&x.week_start===week.start),my=seniorReports.filter(x=>x.user_id===adminUser?.id);const field=(n,l,h="")=>'<label>'+l+(h?'<small>'+h+'</small>':'')+'<input type="number" name="'+n+'" min="0" max="999" value="0"></label>';const form=eligible&&!mine?'<section class="senior-meeting-create"><h2>Подать недельный отчёт</h2><p>Период: '+week.start+' — '+week.end+'. Тестовый режим: подача открыта постоянно.</p><form class="family-form" data-senior-report-form><div class="senior-report-grid">'+field("giveaways","Розыгрыши","Максимум 3 за неделю")+field("events","Проведённые события")+field("invites","Приглашённые участники")+field("answers","Ответы на заявки / предложения")+field("sanctions","Выданные санкции")+field("awards","Выданные награды")+'<label>Выполнение обязанностей по сектору<textarea name="sector_details" rows="4" required placeholder="Опиши, какие задачи выполнил по своему сектору за неделю."></textarea></label>'+field("promotions","Одобренные повышения")+field("capts","Участие в каптах")+field("won_capts","Участие в выигранных каптах")+field("graffiti","Граффити (по 5 за балл)")+field("meetings","Участие в заседаниях")+'<label>Предложения по улучшению семьи<textarea name="improvement_details" rows="4" placeholder="Опиши свои идеи и предложения. Баллы за них выставит проверяющий."></textarea></label>'+field("award_exchange","Обмен награды за отличие")+'</div><label>Пополнение бюджета<select name="budget_tier"><option value="none">Не было</option><option value="2">2 млн — 1 балл</option><option value="4">4 млн — 2 балла</option><option value="10">10 млн — 5 баллов</option><option value="20">20 млн — 8 баллов</option><option value="40">40 млн — 10 баллов</option></select></label>'+field("special_task_points","Баллы за задание от 9.5+","3–10 баллов")+ '<label>Описание задания<textarea name="special_task_details" rows="2"></textarea></label><p>Предварительно начислено: <b data-senior-points-preview>0</b> баллов</p><label>Получал наказание за нарушение ПС?<select name="discipline_received"><option value="no">Нет</option><option value="yes">Да</option></select></label><label>Если да — за что<textarea name="discipline_details"></textarea></label><label>Трудности и предложения<textarea name="difficulties"></textarea></label><label>Комментарий о работе за неделю<textarea name="comments"></textarea></label><label>Подпись<input name="signature" required></label><button class="apply-button" type="submit">Отправить отчёт</button></form></section>':eligible?'<section class="senior-meeting-create"><h2>Отчёт за неделю уже подан</h2><p>'+esc(mine.status)+' · '+mine.claimed_points+' баллов</p></section>':'<section class="senior-meeting-create"><h2>Подача недоступна</h2><p>Отчёты подают ранги 7, 8 и 9. Ранги 8.5, 9.5 и Председатель не подают.</p></section>';const reportLabels={giveaways:"Проведённые розыгрыши",events:"Проведённые события",invites:"Приглашённые участники",answers:"Ответы на заявки и предложения",sanctions:"Выданные санкции",awards:"Выданные награды",promotions:"Одобренные повышения",capts:"Участие в каптах",won_capts:"Участие в выигранных каптах",graffiti:"Граффити",meetings:"Участие в заседаниях",award_exchange:"Обмен награды за отличие",budget_tier:"Пополнение семейного бюджета",special_task_points:"Баллы за специальное задание",discipline_received:"Получал наказание за нарушение ПС",discipline_details:"За что получено наказание",difficulties:"Возникшие трудности",comments:"Комментарий о работе",signature:"Подпись"};const reportView=v=>{v=v||{};const rows=Object.entries(reportLabels).filter(([k])=>v[k]!==undefined&&v[k]!==""&&v[k]!=="0"&&v[k]!=="none").map(([k,l])=>'<div class="senior-report-detail"><span>'+esc(l)+'</span><b>'+esc(v[k])+(k==="budget_tier"?" млн":"")+(k==="graffiti"?" шт.":"")+(["giveaways","events","invites","answers","sanctions","awards","promotions","capts","won_capts","meetings","award_exchange","special_task_points"].includes(k)?" шт.":"")+"</b></div>").join("");return '<div class="senior-report-details">'+rows+'<section><b>Работа по сектору</b><p>'+esc(v.sector_details||"Не указано")+"</p></section>"+(v.improvement_details?'<section><b>Предложения по улучшению</b><p>'+esc(v.improvement_details)+"</p></section>":"")+(v.special_task_details?'<section><b>Описание специального задания</b><p>'+esc(v.special_task_details)+"</p></section>":"")+"</div>";};const approvedMine=my.filter(x=>x.status==="approved"&&seniorPointsExpiry(x)>=seniorMoscowDate()).sort((a,b)=>b.week_end.localeCompare(a.week_end))[0],myOrders=seniorShopOrders.filter(x=>x.user_id===adminUser?.id),approvedSpend=approvedMine?myOrders.filter(x=>x.report_id===approvedMine.id&&x.status==="approved").reduce((s,x)=>s+Number(x.points_cost||0),0):0,availablePoints=approvedMine?Math.max(0,Number(approvedMine.awarded_points||0)-10-approvedSpend):0,shopOrderForm=approvedMine?'<section class="senior-meeting-create senior-points-shop"><h2>Магазин баллов</h2><p>Подтверждено за неделю: <b>'+approvedMine.awarded_points+'</b>. Обязательная норма: 10 баллов. Доступно для покупок: <b>'+availablePoints+'</b>. Потратить остаток можно до '+esc(seniorPointsExpiry(approvedMine))+' включительно.</p><div class="senior-shop-items"><div><b>Премия</b><span>1 балл = 500 000 виртов · максимум 50 млн</span></div><div><b>Награда «За отличие»</b><span>10 баллов · не более 3 штук</span></div></div><form class="family-form" data-senior-shop-form><label>Покупка<select name="item_type"><option value="premium">Премия (сумма кратна 500 000)</option><option value="award">Награда «За отличие» — 10 баллов</option></select></label><label data-premium-amount-wrap>Сумма премии в виртах (только для премии)<input type="number" name="amount_virts" min="500000" max="50000000" step="500000" value="500000"></label><p data-shop-cost>Стоимость: 1 балл</p><button class="apply-button" type="submit">Отправить заявку на покупку</button></form></section>':'<section class="senior-meeting-create"><h2>Магазин баллов</h2><p>Магазин откроется после одобрения недельного отчёта. 10 баллов обязательной нормы не расходуются.</p></section>';const shopReview=review?seniorShopOrders.filter(x=>x.status==="pending").map(x=>'<article class="rank-request-card"><b>'+esc(x.nickname)+'</b><p>'+esc(({premium:"Премия",award:"Награда «За отличие»",warning_removal:"Снятие предупреждения",immunity:"Дисциплинарный иммунитет",norm_exemption:"Освобождение от недельной нормы"})[x.item_type]||x.item_type)+' · '+x.points_cost+' баллов'+(x.item_type==="premium"?" · "+Number(x.amount_virts).toLocaleString("ru-RU")+" виртов":"")+'</p><button class="apply-button" type="button" data-shop-approve="'+x.id+'">Одобрить покупку</button> <button class="secondary-button" type="button" data-shop-reject="'+x.id+'">Отклонить</button></article>').join(""):"";const pending=review?seniorReports.filter(x=>["pending","revision"].includes(x.status)).map(x=>'<article class="rank-request-card senior-report-review-card"><header><b>'+esc(x.nickname)+' · '+esc(x.game_rank)+'</b><span>'+esc(x.week_start)+' — '+esc(x.week_end)+"</span></header><p>Заявлено участником: <b>"+x.claimed_points+" баллов</b></p>"+reportView(x.report_data)+'<form class="family-form" data-senior-report-review="'+x.id+'"><label>Начислить баллов<input name="awarded_points" type="number" min="0" max="999" value="'+x.claimed_points+'"></label><label>Комментарий проверяющего<textarea name="reviewer_note" rows="3" placeholder="Укажи причину корректировки или замечания"></textarea></label><button class="apply-button" type="submit">Одобрить и начислить</button><button type="button" class="secondary-button" data-report-revision="'+x.id+'">Вернуть на доработку</button><button type="button" class="secondary-button" data-report-reject="'+x.id+'">Отклонить</button></form></article>').join(""):"";return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>КАБИНЕТ СТАРШЕГО СОСТАВА</span><h1>Еженедельная отчётность</h1><p>Подача и проверка еженедельных отчётов.</p></div><div class="senior-section-tabs"><button type="button" data-senior-section="Собрания">Собрания</button><button type="button" data-senior-section="Сектора">Распределение секторов</button><button type="button" class="selected" data-senior-section="Отчётность">Еженедельная отчётность</button><button type="button" data-senior-section="Премии">Премии</button><button type="button" class="'+(activeSeniorSection==="Награды"?"selected":"")+'" data-senior-section="Награды">Награды</button><button type="button" data-senior-section="Финансы">Финансы</button>'+((isFamilyAdmin||seniorReportRank()>=9.5)?'<button type="button" data-senior-section="Инструменты">Инструменты</button>':'')+'</div>'+(seniorReportNotice?'<p class="form-notice">'+esc(seniorReportNotice)+'</p>':'')+form+(review?'<section class="senior-meeting-create"><h2>Проверка отчётов</h2>'+(pending||'<p>Новых отчётов нет.</p>')+'</section>':'')+shopOrderForm+(review?'<section class="senior-meeting-create"><h2>Заявки магазина на проверку</h2>'+(shopReview||'<p>Новых заявок нет.</p>')+'</section>':'')+'<section class="senior-meeting-create"><h2>Мои покупки</h2>'+(myOrders.map(x=>'<p>'+esc(({premium:"Премия",award:"Награда «За отличие»",warning_removal:"Снятие предупреждения",immunity:"Дисциплинарный иммунитет",norm_exemption:"Освобождение от недельной нормы"})[x.item_type]||x.item_type)+' · '+x.points_cost+' баллов · '+esc(x.status)+'</p>').join("")||'<p>Покупок пока нет.</p>')+'</section><section class="senior-meeting-create"><h2>Мои отчёты</h2>'+(my.map(x=>'<p>'+esc(x.week_start)+' — '+esc(x.week_end)+' · '+esc(x.status)+' · '+x.claimed_points+' баллов</p>').join("")||'<p>Отчётов пока нет.</p>')+'</section></section>';}

function seniorAwardsPage(){
 const eligible=seniorReportRank()>=9.5;
 const names=[...(data.familyMembers||[]).map(x=>x.nickname),...(data.members||[]).filter(x=>!x.vacant).map(x=>x.nickname)].filter((x,i,a)=>x&&a.findIndex(y=>String(y).toLowerCase()===String(x).toLowerCase())===i).sort((a,b)=>a.localeCompare(b,"ru"));
 const options=names.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join("");
 const issued=seniorDistinctionAwards.filter(a=>a.status==="Выдана"),revoked=seniorDistinctionAwards.filter(a=>a.status==="Снята");
 const card=a=>'<article class="rank-request-card senior-award-card"><div class="rank-request-top"><b>'+esc(a.award_name||"Награда")+'</b><span class="application-status">'+(a.status==="Выдана"?"Выдана":"Снята")+'</span></div><p><b>Кому:</b> '+esc(a.target_nickname)+'</p>'+(a.award_description?'<p>'+esc(a.award_description)+'</p>':'')+'<p><b>Основание:</b> '+esc(a.reason)+'</p><small>'+esc(disciplineDate(a.issued_at))+' · Выдал: '+esc(a.issued_by_nickname)+'</small>'+(a.status==="Снята"?'<p><b>Причина снятия:</b> '+esc(a.removal_reason||"Не указана")+'</p>':'')+(eligible&&a.status==="Выдана"?'<form class="senior-award-action-form" data-award-remove="'+a.id+'"><label>Причина снятия<textarea name="removal_reason" minlength="3" maxlength="500" required></textarea></label><button class="secondary-button" type="submit">Снять награду</button></form>':'')+'</article>';
 return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>НАГРАДНОЙ РЕЕСТР</span><h1>Награды</h1><p>Выдача и история наград участников.</p></div><div class="senior-section-tabs"><button type="button" data-senior-section="Собрания">Собрания</button><button type="button" data-senior-section="Сектора">Распределение секторов</button><button type="button" data-senior-section="Отчётность">Еженедельная отчётность</button><button type="button" data-senior-section="Премии">Премии</button><button type="button" class="'+(activeSeniorSection==="Награды"?"selected":"")+'" data-senior-section="Награды">Награды</button><button type="button" data-senior-section="Финансы">Финансы</button>'+((isFamilyAdmin||seniorReportRank()>=9.5)?'<button type="button" data-senior-section="Инструменты">Инструменты</button>':'')+'</div><section class="senior-meeting-create"><h2>Выдать награду</h2><p>Награда сразу появляется в личной карточке и не требует отдельного исполнения.</p>'+(eligible?'<form class="family-form senior-award-form" data-award-issue-form><label>Участник<select name="target_nickname" required><option value="">Выбери участника</option>'+options+'</select></label><label>Вид награды<select name="award_kind"><option value="distinction">За отличие в выполнении должностных обязанностей</option><option value="custom">Другая награда</option></select></label><label data-custom-award-name hidden>Название своей награды<input name="custom_award_name" maxlength="120" placeholder="Например: За вклад в развитие семьи" disabled></label><label>Описание / отметка (необязательно)<textarea name="award_description" maxlength="1000" rows="3"></textarea></label><label>Основание выдачи<textarea name="reason" minlength="5" maxlength="1000" required></textarea></label><button class="apply-button" type="submit">Выдать награду</button></form>':'<p>Выдавать и снимать награды может ранг 9.5 и выше.</p>')+(seniorAwardNotice?'<p class="form-notice">'+esc(seniorAwardNotice)+'</p>':'')+'</section><section class="senior-meeting-create"><details class="senior-registry-group" open><summary>Выданные награды <span>'+issued.length+'</span></summary>'+(issued.map(card).join("")||'<p>Пока нет выданных наград.</p>')+'</details><details class="senior-registry-group"><summary>Снятые награды <span>'+revoked.length+'</span></summary>'+(revoked.map(card).join("")||'<p>Снятых наград нет.</p>')+'</details></section></section>';
}
function seniorStaffRank(){
 const approved=myApplications.find(x=>x.status==="Одобрена");
 const value=accountProfile?.game_rank||approved?.game_rank||"";
 const rank=Number(String(value).replace(/[^0-9.]/g,""));
 return Number.isFinite(rank)?rank:0;
}
function canOpenSeniorStaff(){return !!adminUser&&seniorStaffRank()>=7;}
async function refreshSeniorMeetings(){
 if(!canOpenSeniorStaff()){seniorMeetings=[];return;}
 const r=await supabase.from("senior_staff_meetings").select("*").order("scheduled_at",{ascending:false}).limit(100);
 if(r.error)seniorMeetingNotice="Не удалось загрузить собрания: "+r.error.message;
 else {seniorMeetings=r.data||[];seniorMeetingNotice="";}
}

function canManageSeniorSectors(){return !!adminUser&&(isFamilyAdmin||seniorReportRank()>=9.5);}
async function refreshSeniorSectors(){
 if(!canOpenSeniorStaff()){seniorSectors=[];seniorSectorMembers=[];return;}
 const [a,b]=await Promise.all([
  supabase.from("senior_sectors").select("*").order("created_at",{ascending:false}),
  supabase.from("senior_sector_members").select("*").order("assigned_at",{ascending:false})
 ]);
 if(a.error||b.error){seniorSectorNotice="Не удалось загрузить распределение: "+(a.error?.message||b.error?.message);return;}
 seniorSectors=a.data||[];seniorSectorMembers=b.data||[];seniorSectorNotice="";
}
function seniorSectorsPage(){
 const canManage=canManageSeniorSectors(),active=seniorSectors.filter(s=>s.status==="active"),archived=seniorSectors.filter(s=>s.status==="archived");
 const people=[...(data.familyMembers||[]).filter(p=>p.authUserId).map(p=>({id:p.authUserId,nickname:p.nickname,rank:p.rank||""})),...(data.members||[]).filter(p=>!p.vacant&&!((data.familyMembers||[]).some(a=>String(a.nickname||"").toLowerCase()===String(p.nickname||"").toLowerCase()))).map(p=>({id:"",nickname:p.nickname,rank:p.rank||""}))].filter((p,i,a)=>p.nickname&&a.findIndex(x=>String(x.nickname).toLowerCase()===String(p.nickname).toLowerCase())===i).sort((a,b)=>a.nickname.localeCompare(b.nickname,"ru"));
 const opts=(selected="")=>'<option value="">Не назначен</option>'+people.map(p=>{const value=p.id||("nick:"+p.nickname);return '<option value="'+esc(value)+'" data-nickname="'+esc(p.nickname)+'" '+(p.id===selected||p.nickname===selected?"selected":"")+'>'+esc(p.nickname)+(p.rank?" · "+esc(p.rank):"")+'</option>';}).join("");
 const sectorCard=s=>{
  const members=seniorSectorMembers.filter(m=>m.sector_id===s.id&&m.status==="active");
  const lead=s.lead_nickname?'<p class="senior-sector-lead"><b>Ответственный:</b> '+esc(s.lead_nickname)+'</p>':'<p class="muted">Ответственный пока не назначен.</p>';
  const peopleList=members.length?'<ul class="senior-sector-people">'+members.map(m=>'<li><span>'+esc(m.nickname)+'</span>'+(canManage?'<button type="button" class="secondary-button" data-sector-release="'+m.id+'">Освободить</button>':'')+'</li>').join("")+'</ul>':'<p class="muted">Участники пока не закреплены.</p>';
  const manage=canManage&&s.status==="active"?'<details class="senior-registry-group senior-sector-edit-details"><summary>Изменить</summary><form class="senior-sector-edit-form" data-sector-edit="'+s.id+'"><label>Название<input name="name" required minlength="2" maxlength="100" value="'+esc(s.name)+'"></label><label>Обязанности и задачи<textarea name="description" rows="3" maxlength="3000">'+esc(s.description||"")+'</textarea></label><button class="secondary-button" type="submit">Сохранить изменения</button></form></details><form class="senior-sector-lead-form" data-sector-lead="'+s.id+'"><label>Ответственный<select name="lead_user_id">'+opts(s.lead_user_id||s.lead_nickname||"")+'</select></label><button class="secondary-button" type="submit">Сохранить</button></form><form class="senior-sector-assign-form" data-sector-assign="'+s.id+'"><label>Добавить участника<select name="user_id" required><option value="">Выбери участника</option>'+people.filter(p=>p.id&&(s.unit_type!=="commission"||Number(String(p.rank||"").replace(/[^0-9.]/g,""))>=9)).map(p=>'<option value="'+esc(p.id)+'" data-nickname="'+esc(p.nickname)+'">'+esc(p.nickname)+(p.rank?" · "+esc(p.rank):"")+'</option>').join("")+'</select></label><button class="apply-button" type="submit">Закрепить</button></form><button type="button" class="secondary-button" data-sector-archive="'+s.id+'">Архивировать сектор</button>':canManage?'<button type="button" class="secondary-button" data-sector-restore="'+s.id+'">Вернуть из архива</button>':'';
  const kindLabel=s.unit_type==="unit"?"Отдельное подразделение":s.unit_type==="commission"?"Комиссия":"Основной сектор";const description=esc(s.description||"").replace(/\n/g,"<br>").replace(/https:\/\/docs\.google\.com\/spreadsheets\/d\/[^\\s<]+/g,"Финансовый журнал теперь ведётся на сайте во вкладке «Финансы».");return '<article class="rank-request-card senior-sector-card"><div class="rank-request-top"><b>'+esc(s.name)+'</b><span class="application-status">'+kindLabel+'</span></div>'+(s.description?'<p>'+description+'</p>':'<p class="muted">Описание не добавлено.</p>')+lead+'<div class="senior-sector-members"><b>Закреплённые участники · '+members.length+'</b>'+peopleList+'</div>'+manage+'</article>';
 };
 const groupBlock=(heading,items)=>'<section class="senior-meeting-create"><h2>'+heading+' · '+items.length+'</h2>'+(items.map(sectorCard).join("")||'<p class="muted">Пока не сформировано.</p>')+'</section>';return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>ОРГАНИЗАЦИЯ РАБОТЫ</span><h1>Сектора и подразделения</h1><p>Направления деятельности семьи, ответственные лица, задачи и условия балльного поощрения.</p></div><div class="senior-section-tabs"><button type="button" data-senior-section="Собрания">Собрания</button><button type="button" data-senior-section="Сектора" class="selected">Распределение секторов</button><button type="button" data-senior-section="Отчётность">Еженедельная отчётность</button><button type="button" data-senior-section="Премии">Премии</button><button type="button" data-senior-section="Награды">Награды</button><button type="button" data-senior-section="Финансы">Финансы</button>'+((isFamilyAdmin||seniorReportRank()>=9.5)?'<button type="button" data-senior-section="Инструменты">Инструменты</button>':'')+'</div>'+(seniorSectorNotice?'<p class="form-notice">'+esc(seniorSectorNotice)+'</p>':'')+(canManage?'<section class="senior-meeting-create"><h2>Создать сектор</h2><form class="family-form" data-sector-create><label>Название сектора<input name="name" required minlength="2" maxlength="100" placeholder="Например, Организация мероприятий"></label><label>Тип направления<select name="unit_type"><option value="sector">Основной сектор</option><option value="unit">Отдельное подразделение</option><option value="commission">Комиссия</option></select></label><label>Обязанности и задачи<textarea name="description" rows="3" maxlength="3000" placeholder="Что входит в работу направления"></textarea></label><label>Ответственный руководитель<select name="lead_user_id">'+opts()+'</select></label><button class="apply-button" type="submit">Создать сектор</button></form></section>':'<p class="muted">Просмотр доступен Старшему составу. Создавать и изменять распределение может руководство от 9.5 ранга.</p>')+groupBlock("Основные сектора",active.filter(x=>(x.unit_type||"sector")==="sector"))+groupBlock("Отдельные подразделения",active.filter(x=>x.unit_type==="unit"))+((seniorReportRank()>=9||isFamilyAdmin)?groupBlock("Комиссии",active.filter(x=>x.unit_type==="commission")):'<section class="senior-meeting-create"><h2>Комиссии</h2><p class="muted">Сведения о Комиссии по специализированным должностям доступны участникам с 9 ранга.</p></section>')+'<section class="senior-meeting-create"><details class="senior-registry-group"><summary>Архивные сектора <span>'+archived.length+'</span></summary>'+(archived.map(sectorCard).join("")||'<p>Архив пуст.</p>')+'</details></section></section>';
}
function seniorPremiumTasksPage(){
 const canComplete=seniorReportRank()>=9.5,pending=seniorPremiumTasks.filter(x=>x.status==="Ожидает выплаты"),paid=seniorPremiumTasks.filter(x=>x.status==="Выплачена"),cancelled=seniorPremiumTasks.filter(x=>x.status==="Отменена");
 const card=p=>'<article class="rank-request-card senior-award-card"><div class="rank-request-top"><b>'+esc(p.target_nickname)+'</b><span class="application-status">'+esc(p.status)+'</span></div><h3>'+Number(p.amount_virts).toLocaleString("ru-RU")+' вирт.</h3><p><b>Основание:</b> '+esc(p.reason)+'</p>'+(p.details?'<p>'+esc(p.details)+'</p>':'')+'<small>Назначил: '+esc(p.created_by_nickname)+' · '+esc(disciplineDate(p.created_at))+'</small>'+(p.status==="Выплачена"?'<p><b>Кем исполнено:</b> '+esc(p.completed_by_nickname)+'<br><b>Дата:</b> '+esc(disciplineDate(p.completed_at))+'<br>'+esc(p.execution_note||"")+'</p>':p.status==="Отменена"?'<p><b>Отменил:</b> '+esc(p.cancelled_by_nickname)+'<br><b>Причина:</b> '+esc(p.cancellation_reason||"")+'</p>':canComplete?'<form class="senior-premium-action-form" data-premium-complete="'+p.id+'"><label>Кем и как выплачено<textarea name="execution_note" minlength="2" maxlength="1000" required placeholder="Кто выдал премию и как передал"></textarea></label><button class="apply-button" type="submit">Отметить выплаченной</button></form><form class="senior-premium-action-form" data-premium-cancel="'+p.id+'"><label>Причина отмены<textarea name="cancellation_reason" minlength="3" maxlength="500" required></textarea></label><button class="secondary-button" type="submit">Отменить премию</button></form>':'<p class="muted">Обрабатывать премии может ранг 9.5 и выше.</p>')+'</article>';
 const group=(title,items,open)=>'<details class="senior-registry-group" '+(open?'open':'')+'><summary>'+title+' <span>'+items.length+'</span></summary>'+(items.map(card).join("")||'<p>В этой категории пока пусто.</p>')+'</details>';
 return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>КОНТРОЛЬ ПОРУЧЕНИЙ</span><h1>Премии</h1><p>Назначенные премии и контроль их выплаты.</p></div><div class="senior-section-tabs"><button type="button" data-senior-section="Собрания">Собрания</button><button type="button" data-senior-section="Сектора">Распределение секторов</button><button type="button" data-senior-section="Отчётность">Еженедельная отчётность</button><button type="button" class="selected" data-senior-section="Премии">Премии</button><button type="button" data-senior-section="Награды">Награды</button><button type="button" data-senior-section="Финансы">Финансы</button>'+((isFamilyAdmin||seniorReportRank()>=9.5)?'<button type="button" data-senior-section="Инструменты">Инструменты</button>':'')+'</div><section class="senior-meeting-create">'+group("Ожидают выдачи",pending,true)+group("Выданы и исполнены",paid,false)+group("Отменены",cancelled,false)+'</section></section>';
}

function seniorFinanceAllowedSectors(){
 const app=myApplications.find(x=>x.status==="Одобрена"),rank=Number(String(app?.game_rank||"").replace(/[^0-9.]/g,""))||0,nickname=String(app?.nickname||"").toLowerCase();
 const financial=seniorSectors.filter(s=>s.status==="active"&&["Сектор финансов и накоплений","Сектор финансового контроля и аудита"].includes(s.name));
 if(rank>=9.5)return financial;
 return financial.filter(s=>s.lead_user_id===adminUser?.id||String(s.lead_nickname||"").toLowerCase()===nickname||seniorSectorMembers.some(m=>m.sector_id===s.id&&m.status==="active"&&(m.user_id===adminUser?.id||String(m.nickname||"").toLowerCase()===nickname)));
}
function seniorCanWriteFinance(){return !!adminUser&&seniorFinanceAllowedSectors().length>0;}
async function refreshSeniorFinance(){
 if(!canOpenSeniorStaff()){seniorFinanceTransactions=[];seniorFinanceBalance=0;seniorFinanceOperationsCount=0;seniorFinanceIncome=0;seniorFinanceExpense=0;return;}
 await refreshSeniorSectors();
 const [rows,balance]=await Promise.all([
  supabase.from("family_finance_transactions").select("*").order("occurred_at",{ascending:false}).limit(500),
  supabase.from("family_finance_balance").select("balance,operations_count,total_income,total_expense").maybeSingle()
 ]);
 if(rows.error||balance.error){seniorFinanceNotice="Не удалось загрузить финансовый журнал: "+(rows.error?.message||balance.error?.message);return;}
 seniorFinanceTransactions=rows.data||[];
 seniorFinanceBalance=Number(balance.data?.balance||0);
 seniorFinanceOperationsCount=Number(balance.data?.operations_count||0);
 seniorFinanceIncome=Number(balance.data?.total_income||0);
 seniorFinanceExpense=Number(balance.data?.total_expense||0);
 seniorFinanceNotice="";
}
function seniorFinancePage(){
 const allowed=seniorFinanceAllowedSectors(),canWrite=seniorCanWriteFinance(),money=n=>Number(n||0).toLocaleString("ru-RU",{minimumFractionDigits:0,maximumFractionDigits:2}),sectors=allowed.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");
 const form=canWrite?'<section class="senior-meeting-create"><h2>Добавить операцию</h2><p>Запись сразу попадёт в журнал и будет учтена в балансе. Подтверждение не требуется.</p><form class="family-form" data-finance-entry><label>Тип операции<select name="operation_type" required><option value="income">Доход</option><option value="expense">Расход</option></select></label><label>Сумма, виртов<input name="amount" type="number" min="0.01" max="999999999999" step="0.01" required placeholder="Например, 5000000"></label><label>Категория<input name="category" minlength="2" maxlength="80" required placeholder="Например, Взнос, покупка, выплата"></label><label>Описание<textarea name="description" rows="3" minlength="2" maxlength="1000" required placeholder="Укажи назначение операции"></textarea></label><label>Финансовый сектор<select name="sector_id" required>'+sectors+'</select></label><button class="apply-button" type="submit">Добавить в журнал</button></form></section>':'<section class="senior-meeting-create"><h2>Внесение операций недоступно</h2><p>Добавлять доходы и расходы могут только уполномоченные сотрудники финансовых секторов, а также участники с рангом 9.5 и 10.</p></section>';
 const rows=seniorFinanceTransactions.map(x=>{const sector=seniorSectors.find(s=>s.id===x.sector_id);const sign=x.operation_type==="income"?"+":"−";return '<article class="rank-request-card senior-finance-row"><div class="rank-request-top"><b>'+esc(x.category)+'</b><span class="application-status">'+(x.operation_type==="income"?"Доход":"Расход")+'</span></div><div class="senior-finance-amount '+(x.operation_type==="income"?"income":"expense")+'">'+sign+money(x.amount)+' вирт.</div><p>'+esc(x.description)+'</p><small>№ '+esc(String(x.id||"").slice(0,8))+' · '+esc(new Date(x.occurred_at).toLocaleString("ru-RU"))+' · '+esc(x.created_by_nickname)+' · '+esc(sector?.name||"Финансовый сектор")+'</small></article>';}).join("");
 return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>ФИНАНСОВАЯ ОТЧЁТНОСТЬ СЕМЬИ</span><h1>Доходы и расходы</h1><p>Единый журнал финансовых операций семьи «Мастера».</p></div><div class="senior-section-tabs"><button type="button" data-senior-section="Собрания">Собрания</button><button type="button" data-senior-section="Сектора">Распределение секторов</button><button type="button" data-senior-section="Отчётность">Еженедельная отчётность</button><button type="button" data-senior-section="Премии">Премии</button><button type="button" data-senior-section="Награды">Награды</button><button type="button" class="selected" data-senior-section="Финансы">Финансы</button>'+((isFamilyAdmin||seniorReportRank()>=9.5)?'<button type="button" data-senior-section="Инструменты">Инструменты</button>':'')+'</div>'+(seniorFinanceNotice?'<p class="form-notice">'+esc(seniorFinanceNotice)+'</p>':'')+'<section class="senior-finance-summary"><div><span>Текущий баланс</span><b>'+money(seniorFinanceBalance)+' вирт.</b></div><div><span>Всего доходов</span><b>'+money(seniorFinanceIncome)+' вирт.</b></div><div><span>Всего расходов</span><b>'+money(seniorFinanceExpense)+' вирт.</b></div><div><span>Операций в журнале</span><b>'+seniorFinanceOperationsCount+'</b></div></section>'+form+'<section class="senior-meeting-create"><h2>История операций</h2><p>Все записи сохраняются с автором и временем внесения. Проведённые операции нельзя удалить или изменить; ошибку нужно исправлять отдельной корректирующей записью.</p>'+(rows||'<p class="muted">Операций пока нет.</p>')+'</section></section>';
}

function seniorGuidePage(){
 return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>СПРАВОЧНЫЙ РАЗДЕЛ</span><h1>Памятка Старшего состава</h1><p>Краткая инструкция по работе с кабинетом и основным обязанностям.</p></div><section class="senior-meeting-create"><h2>С чего начать</h2><ol><li>Открой нужный раздел через вкладки кабинета.</li><li>Перед внесением данных проверь никнейм, сумму, период и основание.</li><li>После отправки убедись, что запись появилась в соответствующем списке.</li><li>Если возникла ошибка, не создавай дублирующие записи — сначала проверь историю или обратись к руководству.</li></ol></section><details class="senior-registry-group" open><summary>Собрания Старшего состава</summary><ul><li>Укажи тему, дату и время, а также понятную повестку.</li><li>После проведения зафиксируй итог и принятое решение, затем заверши собрание.</li><li>Если собрание не состоится, используй отмену. Не оставляй завершённые вопросы без итоговой записи.</li></ul></details><details class="senior-registry-group"><summary>Распределение секторов</summary><ul><li>Сектор — это закреплённое направление работы с ответственным и перечнем обязанностей.</li><li>При распределении проверяй соответствие участника требованиям подразделения.</li><li>Следи, чтобы обязанности и ответственные были актуальны. При изменениях обновляй распределение, а не создавай дублирующий сектор.</li><li>Управление секторами доступно руководству от 9.5 ранга и администраторам семьи; остальным участникам Старшего состава доступен просмотр.</li></ul></details><details class="senior-registry-group"><summary>Еженедельная отчётность</summary><ul><li>Отчёт подают участники 7, 8 и 9 рангов. Ранги 8.5, 9.5 и Председатель Совета отчёт не подают.</li><li>Вноси реальные показатели за указанный период и обязательно описывай работу по своему сектору.</li><li>В поле предложений указывай конкретные идеи, а в комментарии — трудности и важные обстоятельства.</li><li>Проверять отчёты и принимать решения по ним могут участники с рангом 9.5 и выше.</li><li>Не завышай показатели: сведения из отчёта используются для оценки работы и начисления баллов.</li></ul></details><details class="senior-registry-group"><summary>Премии</summary><ul><li>В разделе собраны премии, ожидающие выплаты, уже выплаченные и отменённые.</li><li>После фактической выплаты укажи, кто и каким способом её передал, затем отметь премию выплаченной.</li><li>Если выплата не состоится, укажи причину отмены. Не отмечай премию выплаченной до фактической передачи.</li><li>Обрабатывать выплату и отмену премий могут участники с рангом 9.5 и выше.</li></ul></details><details class="senior-registry-group"><summary>Награды</summary><ul><li>Награда сразу появляется в личной карточке участника — отдельное подтверждение или исполнение не требуется.</li><li>При выдаче выбери участника, вид награды и укажи конкретное основание.</li><li>Снимать уже выданную награду можно с указанием причины. Выдача и снятие доступны рангу 9.5 и выше.</li></ul></details><details class="senior-registry-group"><summary>Финансы: доходы и расходы</summary><ul><li>Вноси каждую операцию отдельной записью: доход или расход, сумма, категория, описание и финансовый сектор.</li><li>Запись сразу попадает в общий журнал и влияет на баланс. Дополнительное подтверждение не требуется.</li><li>Добавлять операции могут уполномоченные участники финансовых секторов, а также ранги 9.5 и 10.</li><li>Проверяй сумму и тип операции до отправки: проведённую запись нельзя изменить или удалить.</li><li>Если допущена ошибка, внеси отдельную корректирующую операцию с понятным описанием.</li></ul></details><details class="senior-registry-group"><summary>Инструменты руководства</summary><ul><li>Используй административные функции только в пределах своих полномочий.</li><li>Перед кадровым или дисциплинарным действием проверь участника, действующий ранг, основание и содержание решения.</li><li>Не передавай доступ к своему аккаунту другим лицам и не вноси изменения от имени другого сотрудника.</li></ul></details><section class="senior-meeting-create"><h2>Общие правила работы</h2><ul><li>Все записи должны быть достоверными, своевременными и понятными другим участникам руководства.</li><li>Не создавай повторные заявки, отчёты, награды или финансовые операции из-за задержки интерфейса — сначала обнови раздел и проверь историю.</li><li>Не используй чужой аккаунт и не сообщай пароль.</li><li>Если функция недоступна, это может означать, что действие ограничено рангом или назначенными полномочиями.</li><li>При технической ошибке сохрани её текст и передай руководству, не пытайся обходить ограничения.</li></ul></section></section>';
}
function seniorMeetingsPage(){
 if(!canOpenSeniorStaff()) return '<section class="senior-denied"><div class="senior-denied-icon">🔒</div><h1>Старший состав</h1><h2>Доступ запрещён</h2><p>Раздел доступен только действующим участникам Старшего состава с 7 ранга.</p><button class="secondary-button" data-senior-back>Вернуться на главную</button></section>';
 if(activeSeniorSection==="Памятка")return seniorGuidePage();
 if(activeSeniorSection==="Сектора")return seniorSectorsPage();
 if(activeSeniorSection==="Финансы")return seniorFinancePage();
 if(activeSeniorSection==="Отчётность")return seniorWeeklyPage();
 if(activeSeniorSection==="Премии")return seniorPremiumTasksPage();
 if(activeSeniorSection==="Награды")return seniorAwardsPage();
 if(activeSeniorSection==="Инструменты"&&(isFamilyAdmin||seniorReportRank()>=9.5))return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>ВНУТРЕННИЙ РАБОЧИЙ РАЗДЕЛ</span><h1>Старший состав</h1><p>Инструменты управления семьёй.</p></div><div class="senior-section-tabs"><button type="button" data-senior-section="Собрания">Собрания</button><button type="button" data-senior-section="Сектора">Распределение секторов</button><button type="button" data-senior-section="Отчётность">Еженедельная отчётность</button><button type="button" data-senior-section="Премии">Премии</button><button type="button" class="'+(activeSeniorSection==="Награды"?"selected":"")+'" data-senior-section="Награды">Награды</button><button type="button" data-senior-section="Финансы">Финансы</button><button type="button" class="selected" data-senior-section="Инструменты">Инструменты</button></div>'+adminPanel()+'</section>';
 const cards=seniorMeetings.map(m=>'<article class="rank-request-card senior-meeting-card"><div class="rank-request-top"><b>'+esc(m.title)+'</b><span class="application-status">'+(m.status==="planned"?"Запланировано":m.status==="completed"?"Завершено":"Отменено")+'</span></div><p><b>'+esc(new Date(m.scheduled_at).toLocaleString("ru-RU"))+'</b></p><p><b>Повестка</b></p><div class="senior-agenda">'+esc(m.agenda).replace(/\n/g,"<br>")+'</div>'+(m.decision?'<p><b>Итог:</b> '+esc(m.decision)+'</p>':'')+'<small>Созвал: '+esc(m.called_by_nickname||"Неизвестно")+'</small>'+(m.status==="planned"?'<form class="senior-meeting-finish" data-senior-finish="'+esc(m.id)+'"><label>Итог / принятое решение<textarea name="decision" rows="2" required minlength="3" placeholder="Зафиксируй итоги собрания"></textarea></label><div class="senior-meeting-actions"><button class="apply-button" type="submit">Завершить собрание</button><button class="secondary-button" type="button" data-senior-cancel="'+esc(m.id)+'">Отменить</button></div></form>':'')+'</article>').join("");
 return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>ВНУТРЕННИЙ РАБОЧИЙ РАЗДЕЛ</span><h1>Старший состав</h1><p>Организация работы, координация и решения руководства семьи.</p><div class="senior-staff-rank">Доступ подтверждён · ранг '+esc(rankDisplay(myApplications.find(x=>x.status==="Одобрена")?.game_rank||""))+'</div></div><div class="senior-section-tabs"><button type="button" class="'+(activeSeniorSection==="Собрания"?"selected":"")+'" data-senior-section="Собрания">Собрания</button><button type="button" class="'+(activeSeniorSection==="Сектора"?"selected":"")+'" data-senior-section="Сектора">Распределение секторов</button><button type="button" class="'+(activeSeniorSection==="Отчётность"?"selected":"")+'" data-senior-section="Отчётность">Еженедельная отчётность</button><button type="button" class="'+(activeSeniorSection==="Премии"?"selected":"")+'" data-senior-section="Премии">Премии</button><button type="button" data-senior-section="Финансы">Финансы</button>'+((isFamilyAdmin||seniorReportRank()>=9.5)?'<button type="button" class="'+(activeSeniorSection==="Инструменты"?"selected":"")+'" data-senior-section="Инструменты">Инструменты</button>':"")+'</div><section class="senior-meeting-create"><h2>Созвать собрание</h2><p>Укажи тему, дату и вопросы для обсуждения. После создания собрание появится в общем списке Старшего состава.</p><form class="family-form" data-senior-meeting-form><label>Тема собрания<input name="title" required minlength="3" maxlength="160" placeholder="Например, Итоги недели и текущие задачи"></label><label>Дата и время<input name="scheduled_at" type="datetime-local" required></label><label>Повестка собрания<textarea name="agenda" rows="5" required minlength="3" maxlength="5000" placeholder="Каждый вопрос с новой строки"></textarea></label><button class="apply-button" type="submit">Создать собрание</button></form></section>'+(seniorMeetingNotice?'<p class="form-notice">'+esc(seniorMeetingNotice)+'</p>':'')+'<h2 class="senior-list-title">Собрания Старшего состава</h2>'+(cards||'<div class="empty">Собраний пока нет. Можно созвать первое.</div>')+'</section>';
}

let personnelBaseRoster = null;
let personnelNotice = "";
let disciplineNotice = "";
let notificationNotice = "";
let data = { members: [], decrees: [] };
let familyDocuments = [];
let documentNotice = "";
let activeDocumentType = "Указ";
let loadError = false;

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[ch]));

async function refreshFamilyLotteries(){
  lotteryNotice="";
  if(!adminUser){familyLotteries=[];lotteryTickets=[];myLotteryTicket=null;return;}
  const draws=await supabase.from("family_lotteries").select("id,title,description,status,created_at,closed_at,drawn_at").order("created_at",{ascending:false}).limit(20);
  if(draws.error){lotteryNotice="Не удалось загрузить розыгрыш: "+draws.error.message;return;}
  familyLotteries=draws.data||[];
  const activeDraw=familyLotteries[0];
  lotteryTickets=[];myLotteryTicket=null;
  if(!activeDraw)return;
  const [tickets,mine]=await Promise.all([
    supabase.from("family_lottery_tickets").select("id,lottery_id,nickname,ticket_number,winner_position,created_at").eq("lottery_id",activeDraw.id).order("ticket_number",{ascending:true}),
    supabase.rpc("family_lottery_my_ticket",{p_lottery_id:activeDraw.id})
  ]);
  if(tickets.error)lotteryNotice="Не удалось загрузить список билетов: "+tickets.error.message;
  else lotteryTickets=tickets.data||[];
  if(mine.error)lotteryNotice=lotteryNotice||"Не удалось загрузить личный билет: "+mine.error.message;
  else myLotteryTicket=Array.isArray(mine.data)?mine.data[0]||null:mine.data||null;
}
function lotteryPage(){
  const draw=familyLotteries[0]||null;
  const canManage=canManageAnnouncements();
  const ticket=myLotteryTicket;
  const status=draw?.status==="open"?"Приём заявок открыт":draw?.status==="closed"?"Приём заявок завершён":draw?.status==="drawn"?"Розыгрыш завершён":"Нет активного розыгрыша";
  const winners=lotteryTickets.filter(t=>t.winner_position).sort((a,b)=>a.winner_position-b.winner_position);
  return `
    <button class="back-button" data-home-back>← На главную</button>
    <section class="lottery-hero"><span>СЕМЬЯ «МАСТЕРА» · НОВЫЙ 2027 ГОД</span><h1>Новогодняя<br><em>лотерея</em></h1><p>Один участник — один именной билет. Пусть удача выберет победителей!</p><div class="lottery-big-ticket">🎟</div></section>
    ${lotteryNotice?'<p class="form-notice">'+esc(lotteryNotice)+'</p>':""}
    ${!draw?`<section class="lottery-panel"><h2>Розыгрыш ещё не создан</h2><p>Руководство может открыть регистрацию на новогоднюю лотерею.</p></section>`:`
      <section class="lottery-panel">
        <div class="lottery-panel-head"><div><small>ТЕКУЩЕЕ МЕРОПРИЯТИЕ</small><h2>${esc(draw.title)}</h2><p>${esc(draw.description||"Новогодний розыгрыш семьи «Мастера».")}</p></div><span class="lottery-status ${draw.status}">${status}</span></div>
        <div class="lottery-stats"><div><b>${lotteryTickets.length}</b><small>выдано билетов</small></div><div><b>${winners.length}</b><small>определено победителей</small></div></div>
        ${ticket?`<div class="my-lottery-ticket"><small>ВАШ ИМЕННОЙ БИЛЕТ</small><b>№ ${String(ticket.ticket_number).padStart(4,"0")}</b><span>${esc(ticket.nickname)}</span><em>Один билет на участника</em>${ticket.winner_position?'<strong>🏆 Победитель · место '+ticket.winner_position+'</strong>':""}</div>`:
          draw.status==="open"?'<button class="lottery-get-ticket" data-lottery-join>🎟 Получить свой билет</button>':'<div class="lottery-closed-note">Приём заявок завершён. Получить билет больше нельзя.</div>'}
        <h3 class="lottery-list-title">Участники розыгрыша</h3>
        <div class="lottery-ticket-list">${lotteryTickets.length?lotteryTickets.map(t=>'<div><span>БИЛЕТ № '+String(t.ticket_number).padStart(4,"0")+'</span><b>'+esc(t.nickname)+'</b>'+(t.winner_position?'<strong>🏆 Победитель · '+t.winner_position+'</strong>':"")+'</div>').join(""):'<p>Пока никто не зарегистрировался.</p>'}</div>
        ${winners.length?'<div class="lottery-result-banner">🎉 Победители: '+winners.map(t=>t.winner_position+'. '+esc(t.nickname)+' — № '+String(t.ticket_number).padStart(4,"0")).join(' · ')+'</div>':""}
        ${canManage?`<div class="lottery-admin-tools">
          ${draw.status==="open"?'<button type="button" data-lottery-close>Закрыть приём заявок</button>':""}
          ${draw.status!=="drawn"?'<label>Количество победителей<input type="number" min="1" max="50" value="1" data-lottery-winner-count></label><button type="button" data-lottery-draw>Завершить розыгрыш</button>':""}
          ${draw.status==="drawn"?'<button type="button" class="lottery-delete-button" data-lottery-delete>Удалить из истории</button>':""}
        </div>`:""}
      </section>`}
    ${canManage&&(!draw||draw.status==="drawn")?`<form class="lottery-create-form" data-lottery-create-form><h3>Создать новогодний розыгрыш</h3><label>Название<input name="title" maxlength="120" required value="Новогодняя лотерея 2027"></label><label>Описание<textarea name="description" rows="2">Один участник — один именной билет. Удачи!</textarea></label><button type="submit">Открыть регистрацию</button></form>`:""}
    ${canManage&&draw?.status==="drawn"?'<p class="lottery-closed-note">Розыгрыш завершён. Результаты сохранены и доступны участникам.</p>':""}
  `;
}

function eventRankValue(){
  const raw=accountProfile?.game_rank||myApplications.find(x=>x.status==="Одобрена")?.game_rank||"";
  const n=Number(String(raw).replace(/[^0-9.]/g,""));
  return Number.isFinite(n)?n:0;
}
function eventCanManage(){
  return !!adminUser&&(isFamilyAdmin||eventRankValue()>=7);
}
function eventCanPropose(){
  return !!adminUser&&eventRankValue()>=1&&myApplications.some(x=>x.status==="Одобрена");
}
function eventDateLabel(value){
  if(!value)return "Дата не указана";
  const d=new Date(value);
  return Number.isNaN(d.getTime())?"Дата не указана":new Intl.DateTimeFormat("ru-RU",{dateStyle:"long",timeStyle:"short"}).format(d);
}
function eventDateMin(){
  const d=new Date(Date.now()-new Date().getTimezoneOffset()*60000);
  return d.toISOString().slice(0,16);
}
async function refreshFamilyEvents(){
  const eventsResult=await supabase.from("family_events").select("*").order("starts_at",{ascending:true}).limit(200);
  if(eventsResult.error){eventNotice="Не удалось загрузить мероприятия: "+eventsResult.error.message;return;}
  familyEvents=eventsResult.data||[];
  if(adminUser){
    const [proposalsResult,participantsResult]=await Promise.all([
      supabase.from("family_event_proposals").select("*").order("created_at",{ascending:false}).limit(200),
      supabase.from("family_event_participants").select("*").limit(2000)
    ]);
    if(proposalsResult.error)eventNotice="Не удалось загрузить предложения: "+proposalsResult.error.message;
    else familyEventProposals=proposalsResult.data||[];
    if(participantsResult.error)eventNotice=eventNotice||"Не удалось загрузить список участников: "+participantsResult.error.message;
    else familyEventParticipants=participantsResult.data||[];
  }else{
    familyEventProposals=[];familyEventParticipants=[];
  }
}
function eventFormFields(){
  return '<label>Название мероприятия<input name="title" required minlength="3" maxlength="120" placeholder="Например, семейный турнир"></label>'+
    '<label>Основная информация<textarea name="description" required minlength="5" maxlength="5000" rows="4" placeholder="Правила, программа, условия участия и важные подробности…"></textarea></label>'+
    '<label>Призовой фонд <small>Необязательно — оставь пустым, если призов не предусмотрено.</small><input name="prize_fund" maxlength="250" placeholder="Например, 50 000 000 виртов или ценные награды"></label>'+
    '<label>Дата и время начала<input name="starts_at" type="datetime-local" min="'+eventDateMin()+'" required></label>'+
    '<label>Место проведения<input name="location" required minlength="2" maxlength="180" placeholder="Сервер, координаты, локация или ссылка"></label>'+
    '<div class="event-form-grid"><label>Формат<select name="event_format"><option>Внутриигровое</option><option>Внеигровое</option><option>Онлайн</option></select></label>'+
    '<label>Лимит участников <small>Необязательно.</small><input name="max_participants" type="number" min="1" max="10000" placeholder="Без ограничений"></label></div>';
}
function familyEventsPage(){
  const canManage=eventCanManage(),canPropose=eventCanPropose(),now=Date.now();
  const visible=familyEvents.filter(e=>{
    if(activeEventFilter==="Активные")return e.status==="Опубликовано";
    if(activeEventFilter==="Завершённые")return e.status==="Завершено";
    if(activeEventFilter==="Отменённые")return e.status==="Отменено";
    return true;
  });
  const myId=adminUser?.id;
  const cards=visible.map(e=>{
    const people=familyEventParticipants.filter(p=>p.event_id===e.id);
    const joined=people.some(p=>p.user_id===myId);
    const full=e.max_participants!==null&&people.length>=Number(e.max_participants);
    const upcoming=new Date(e.starts_at).getTime()>now;
    const canJoin=!!adminUser&&eventCanPropose()&&e.status==="Опубликовано"&&e.registration_open&&upcoming&&!full;
    const statusClass=e.status==="Опубликовано"?"active":e.status==="Завершено"?"done":"cancelled";
    const statusText=e.status==="Опубликовано"?(upcoming?"Предстоящее":"Идёт / ожидает завершения"):e.status;
    return '<article class="family-event-card"><div class="family-event-card-head"><span class="family-event-number">МЕРОПРИЯТИЕ №'+String(e.event_number).padStart(3,"0")+'</span><span class="family-event-status '+statusClass+'">'+esc(statusText)+'</span></div>'+
      '<h2>'+esc(e.title)+'</h2><p class="family-event-description">'+esc(e.description)+'</p>'+
      '<div class="family-event-details"><div><small>ДАТА И ВРЕМЯ</small><b>'+esc(eventDateLabel(e.starts_at))+'</b></div><div><small>МЕСТО ПРОВЕДЕНИЯ</small><b>'+esc(e.location)+'</b></div><div><small>ФОРМАТ</small><b>'+esc(e.event_format)+'</b></div>'+
      (e.prize_fund?'<div><small>ПРИЗОВОЙ ФОНД</small><b>'+esc(e.prize_fund)+'</b></div>':'<div><small>ПРИЗОВОЙ ФОНД</small><b>Не предусмотрен</b></div>')+
      '<div><small>УЧАСТНИКИ</small><b>'+(adminUser?people.length+(e.max_participants?' / '+e.max_participants:''):'Войти для просмотра')+'</b></div></div>'+
      (e.registration_open&&e.status==="Опубликовано"?'<div class="family-event-registration-open">Регистрация '+(full?'заполнена':'открыта')+'</div>':'<div class="family-event-registration-closed">Регистрация закрыта</div>')+
      (adminUser?'<details class="family-event-participants"><summary>Список участников ('+people.length+')</summary>'+(people.length?'<ul>'+people.map(p=>'<li>'+esc(p.nickname||"Участник")+'</li>').join("")+'</ul>':'<p>Пока никто не записался.</p>')+'</details>':'')+
      (canJoin?(joined?'<button class="secondary-button" type="button" data-event-leave="'+e.id+'">Отменить запись</button>':'<button class="apply-button" type="button" data-event-join="'+e.id+'" '+(full?'disabled':'')+'>Записаться на мероприятие</button>'):'')+
      (canManage?'<div class="family-event-admin-actions"><button class="secondary-button" type="button" data-event-toggle="'+e.id+'">'+(e.registration_open?'Закрыть запись':'Открыть запись')+'</button>'+(e.status==="Опубликовано"?'<button class="secondary-button" type="button" data-event-finish="'+e.id+'">Завершить</button><button class="event-danger-button" type="button" data-event-cancel="'+e.id+'">Отменить мероприятие</button>':'')+'</div>':'')+
      '<small class="family-event-author">Организатор: '+esc(e.created_by_nickname||"Руководство")+'</small></article>';
  }).join("");
  const proposals=familyEventProposals.map(p=>{
    const manager=canManage&&p.status==="На рассмотрении";
    return '<article class="family-event-proposal"><div class="family-event-card-head"><span class="family-event-number">ПРЕДЛОЖЕНИЕ</span><span class="family-event-status '+(p.status==="Одобрено"?"done":p.status==="Отклонено"?"cancelled":"pending")+'">'+esc(p.status)+'</span></div><h3>'+esc(p.title)+'</h3><p>'+esc(p.description)+'</p><div class="family-event-proposal-meta"><span>Автор: <b>'+esc(p.proposed_by_nickname||"Участник")+'</b></span><span>'+esc(eventDateLabel(p.starts_at))+'</span><span>Место: '+esc(p.location)+'</span>'+(p.prize_fund?'<span>Приз: '+esc(p.prize_fund)+'</span>':'')+'</div>'+(p.reviewer_note?'<p class="family-event-review-note">Комментарий руководства: '+esc(p.reviewer_note)+'</p>':'')+(manager?'<div class="family-event-admin-actions"><button class="apply-button" type="button" data-event-proposal-approve="'+p.id+'">Одобрить и опубликовать</button><button class="event-danger-button" type="button" data-event-proposal-reject="'+p.id+'">Отклонить</button></div>':'')+'</article>';
  }).join("");
  return '<section class="family-events-page"><div class="family-events-hero"><span>ЖИЗНЬ СЕМЬИ · СОБЫТИЯ</span><h1>Мероприятия</h1><p>Турниры, встречи, конкурсы и другие события семьи «Мастера».</p><div class="family-events-hero-mark">✦</div></div>'+
    (eventNotice?'<p class="form-notice">'+esc(eventNotice)+'</p>':'')+
    '<div class="family-events-toolbar">'+["Активные","Все","Завершённые","Отменённые"].map(x=>'<button type="button" data-event-filter="'+x+'" class="'+(activeEventFilter===x?'selected':'')+'">'+x+'</button>').join("")+'</div>'+
    (cards||'<div class="family-events-empty"><b>Мероприятий пока нет</b><span>Здесь появятся опубликованные события семьи.</span></div>')+
    (canPropose?'<details class="family-event-form-panel"><summary>＋ Предложить мероприятие</summary><p>Предложение поступит руководству на рассмотрение. После одобрения мероприятие появится в общем списке.</p><form class="family-form" data-event-proposal-form>'+eventFormFields()+'<button class="apply-button" type="submit">Отправить предложение</button></form></details>':!adminUser?'<section class="family-event-hint"><b>Хочешь предложить мероприятие?</b><p>Войди в аккаунт участника с одобренной заявкой и рангом от 1-го.</p></section>':'<section class="family-event-hint"><b>Предлагать мероприятия можно с 1-го ранга</b><p>После одобрения заявки откроется форма подачи предложения.</p></section>')+
    (canManage?'<details class="family-event-form-panel"><summary>＋ Создать мероприятие</summary><p>Создание и публикация доступны руководству с 7-го ранга. Номер присваивается автоматически при сохранении.</p><form class="family-form" data-event-create-form>'+eventFormFields()+'<button class="apply-button" type="submit">Опубликовать мероприятие</button></form></details><section class="family-event-review"><div class="family-event-review-head"><span>РАБОТА С ПРЕДЛОЖЕНИЯМИ</span><h2>Предложения участников</h2></div>'+(proposals||'<p class="empty">Новых предложений нет.</p>')+'</section>':(proposals?'<section class="family-event-review"><div class="family-event-review-head"><span>МОЯ АКТИВНОСТЬ</span><h2>Мои предложения</h2></div>'+proposals+'</section>':''))+
    '</section>';
}

function home() {
  if (homeSection === "lottery") return lotteryPage();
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
    <section class="portal-welcome">
      <div class="portal-welcome-copy"><span class="portal-eyebrow">ОФИЦИАЛЬНЫЙ ПОРТАЛ · РОДИНА РП</span><h2>Добро пожаловать<br>в семью «Мастера»</h2><p>Единое пространство семьи: состав, решения руководства, документы и события.</p></div>
      <div class="portal-emblem" aria-hidden="true">М</div>
      <div class="portal-stats">
        <div><strong>${(data.familyMembers || []).length}</strong><span>участников на сайте</span></div>
        <div><strong>337</strong><span>членов семьи</span></div>
        <div><strong>${familyDocuments.length || data.decrees.length}</strong><span>документов</span></div>
      </div>
    </section>
    <section class="portal-quick">
      <div class="portal-section-heading"><span>НАВИГАЦИЯ</span><h2>Быстрый доступ</h2><p>Основные разделы портала в одном месте.</p></div>
      <div class="portal-quick-grid">
        <button type="button" data-tab="members"><span class="portal-quick-icon">♙</span><b>Состав семьи</b><small>Участники и руководство</small><i>↗</i></button>
        <button type="button" data-tab="council"><span class="portal-quick-icon">⚖</span><b>Совет семьи</b><small>Заседания и решения</small><i>↗</i></button>
        <button type="button" data-tab="decrees"><span class="portal-quick-icon">▤</span><b>Документы</b><small>Приказы и постановления</small><i>↗</i></button>
        <button type="button" data-tab="documents"><span class="portal-quick-icon">§</span><b>Положения</b><small>Правила и нормативы</small><i>↗</i></button>
      </div>
    </section>
    ${siteTheme !== "special" ? `<section class="new-year-banner">
      <div class="ny-garland">✦　❄　✧　❄　✦　❄　✧</div>
      <div class="ny-copy"><span>❄ ЗИМНИЙ СЕЗОН · 2026/2027 ❄</span><b>С наступающим Новым годом!</b><small>Пусть новый год принесёт семье «Мастера» новые победы и достижения.</small></div>
      <div class="ny-tree" aria-hidden="true">🎄</div>
    </section>` : ""}
    <section class="lottery-teaser"><div class="lottery-teaser-art" aria-hidden="true">▤<span>✦</span></div><div class="lottery-teaser-copy"><small>НОВОГОДНЕЕ СОБЫТИЕ · 2027</small><h2>Новогодняя лотерея</h2><p>Получи именной билет и участвуй в розыгрыше.</p><button type="button" data-home-section="lottery">Открыть лотерею →</button></div></section>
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
    <section class="estate-shortcuts">
      <button class="estate-shortcut fleet-shortcut" data-home-section="fleet"><span class="shortcut-icon">✦</span><span><small>ТРАНСПОРТ</small><b>Наш автопарк</b><em>10 единиц техники</em></span><i>↗</i></button>
      <button class="estate-shortcut house-shortcut" data-home-section="house"><span class="shortcut-icon">⌂</span><span><small>НЕДВИЖИМОСТЬ</small><b>Наш дом</b><em>Семейный дом № 1864</em></span><i>↗</i></button>
      <button class="estate-shortcut apartment-shortcut" data-home-section="apartment"><span class="shortcut-icon">▦</span><span><small>НЕДВИЖИМОСТЬ</small><b>Наша квартира</b><em>№ 69 · ЖК «Аксиома»</em></span><i>↗</i></button>
    </section>
    <section class="family-announcements">
      <div class="family-announcements-head"><div><span>ЖИЗНЬ СЕМЬИ</span><h2>Доска объявлений</h2><p>Главное из жизни семьи — в одном месте.</p></div><div class="announcement-head-icon">✉</div></div>
      <div class="announcement-toolbar"><label class="announcement-filter"><span>Раздел</span><select data-announcement-category>${["Все","Новости","Акции","Объявления","Важное","Конкурсы","Поздравления"].map(cat=>'<option value="'+cat+'" '+(announcementCategory===cat?"selected":"")+'>'+cat+'</option>').join("")}</select></label><span class="announcement-count">${familyAnnouncements.length} публикаций</span></div>
      ${announcementNotice?'<p class="form-notice">'+esc(announcementNotice)+'</p>':""}
      <div class="announcement-feed">${familyAnnouncements.filter(a=>announcementCategory==="Все"||a.category===announcementCategory).slice(0,3).map(a=>'<article class="announcement-card '+(a.is_pinned?"announcement-pinned":"")+'">'+(a.image_url?'<img class="announcement-photo" src="'+esc(a.image_url)+'" alt="Фото к публикации" loading="lazy">':"")+'<div class="announcement-card-content"><div class="announcement-card-top"><span class="announcement-category">'+(a.is_pinned?"📌 ":"")+esc(a.category)+'</span><time>'+esc(documentDate(a.created_at))+'</time></div><h3>'+esc(a.title)+'</h3><p class="announcement-body" data-announcement-body="'+a.id+'">'+esc(a.body)+'</p>'+(String(a.body||"").length>150?'<button type="button" class="announcement-read-more" data-announcement-expand="'+a.id+'">Читать полностью</button>':"")+'<div class="announcement-card-bottom"><span>'+esc(a.created_by_nickname||"Руководство")+'</span>'+(canManageAnnouncements()?'<div><button type="button" data-announcement-pin="'+a.id+'">'+(a.is_pinned?"Открепить":"Закрепить")+'</button><button type="button" class="announcement-remove" data-announcement-delete="'+a.id+'">Удалить</button></div>':"")+'</div></div></article>').join("")||'<div class="announcement-empty"><b>Пока нет публикаций</b><small>Здесь появятся новости и события семьи.</small></div>'}</div>
      ${familyAnnouncements.filter(a=>announcementCategory==="Все"||a.category===announcementCategory).length>3?'<p class="announcement-more">Показаны 3 последние публикации</p>':""}
      ${canManageAnnouncements()?'<details class="announcement-create"><summary>＋ Новая публикация</summary><form class="announcement-form" id="announcement-create-form"><label>Заголовок<input name="title" required minlength="3" maxlength="120" placeholder="Заголовок новости"></label><label>Раздел<select name="category"><option>Новости</option><option>Акции</option><option>Объявления</option><option>Важное</option><option>Конкурсы</option><option>Поздравления</option></select></label><label>Текст<textarea name="body" required minlength="3" maxlength="5000" rows="3" placeholder="Текст публикации…"></textarea></label><label class="announcement-photo-picker">Фото к публикации <small>JPG, PNG, WEBP или GIF · до 5 МБ</small><input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/gif"><span class="announcement-photo-preview" id="announcement-photo-preview">Фото не выбрано</span></label><label class="announcement-check"><input type="checkbox" name="is_pinned"> Закрепить сверху</label><label>Показывать до (необязательно)<input type="date" name="expires_at" min="'+new Date().toISOString().slice(0,10)+'"></label><button class="apply-button" type="submit">Опубликовать</button></form></details>':""}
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
function disciplineRank(){const approved=myApplications.find(x=>x.status==="Одобрена");const source=accountProfile?.game_rank||approved?.game_rank||"";const n=Number(String(source).replace(/[^0-9.]/g,""));return Number.isFinite(n)?n:0;}
function canIssueDiscipline(){return !!adminUser&&(isFamilyAdmin||disciplineRank()>=8);}
function canReviewDiscipline(){return !!adminUser&&(isFamilyAdmin||disciplineRank()>=9);}
async function refreshDisciplineData(){
 if(!adminUser){disciplinaryActions=[];disciplineAppeals=[];return;}
 const [a,p]=await Promise.all([supabase.from("family_disciplinary_actions").select("*").order("issued_at",{ascending:false}),supabase.from("family_discipline_appeals").select("*").order("created_at",{ascending:false})]);
 if(a.error)disciplineNotice="Не удалось загрузить взыскания: "+a.error.message;else disciplinaryActions=a.data||[];
 if(p.error)disciplineNotice="Не удалось загрузить жалобы: "+p.error.message;else disciplineAppeals=p.data||[];
}
async function refreshPersonnelData(){
 if(!adminUser){personnelEvents=[];return;}
 const r=await supabase.from("family_personnel_events").select("*").order("event_date",{ascending:false}).order("created_at",{ascending:false}).limit(500);
 if(r.error)personnelNotice="Не удалось загрузить кадровую историю: "+r.error.message;
 else {personnelEvents=r.data||[];personnelNotice="";}
}
async function recordPersonnelEvent(payload){
 const result=await supabase.from("family_personnel_events").insert(payload).select("id").maybeSingle();
 if(result.error)personnelNotice="Ранг обновлён, но кадровая история не записана: "+result.error.message;
 else await refreshPersonnelData();
 return !result.error;
}
function personnelDate(v){return v?new Date(v+"T00:00:00").toLocaleDateString("ru-RU"):"Дата не указана";}
function personnelEventLabel(e){
 const parts=[];
 if(e.from_position||e.to_position)parts.push((e.from_position||"—")+" → "+(e.to_position||"—"));
 if(e.from_rank||e.to_rank)parts.push("Ранг: "+(e.from_rank||"—")+" → "+(e.to_rank||"—"));
 if(e.from_group||e.to_group)parts.push("Подразделение: "+(e.from_group||"—")+" → "+(e.to_group||"—"));
 return parts.join(" · ")||e.event_type;
}
function personnelManagement(){
 const people=(data.familyMembers||[]).filter(p=>p.authUserId);
 const memberOptions=people.map(p=>{
   const current=(data.members||[]).find(m=>!m.vacant&&String(m.nickname||"").toLowerCase()===String(p.nickname||"").toLowerCase());
   return '<option value="'+esc(p.authUserId)+'" data-nickname="'+esc(p.nickname)+'">'+esc(p.nickname)+' · '+esc(current?.position||p.position||"Член семьи")+' · '+esc(current?.rank||p.rank||"—")+'</option>';
 }).join("");
 const roleOptions=(data.members||[]).map((m,i)=>({m,i})).filter(({m})=>m.position!=="Лидер семьи · Главный Мастер"&&(isFamilyAdmin||(Number(String(m.rank||"").replace(/[^0-9.]/g,""))||0)<=9)).map(({m,i})=>'<option value="'+i+'">'+esc(m.position)+' · '+esc(m.group||"Подразделение не указано")+' · '+(m.vacant?"Вакантно":esc(m.nickname))+'</option>').join("");
 const form='<form class="family-form personnel-form" data-family-personnel-form>'+
 '<section class="rank-info"><b>Одно кадровое решение</b><p>Выбери участника, укажи должность и/или новый ранг. Система сама определит вид решения по действующему составу.</p></section>'+
 '<label>Участник<select name="target_user_id" required><option value="">Выбери участника</option>'+memberOptions+'</select></label>'+
 '<label>Новая должность<select name="target_role"><option value="">Оставить текущую должность</option><option value="-1">Освободить от должности</option>'+roleOptions+'</select></label>'+
 '<label>Новый ранг <span class="field-hint">(необязательно)</span><input name="to_rank" maxlength="20" placeholder="Например, [6]"></label>'+
 '<label>Дата вступления решения в силу<input name="event_date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></label>'+
 '<label>Номер указа / приказа<input name="decree_number" maxlength="40" placeholder="Например, #144"></label>'+
 '<label class="inline-check"><input type="checkbox" name="silent_sync" value="yes"> Техническое восстановление уже назначенной должности — без нового указа и записи в журнале</label>'+
 '<label>Основание / примечание<textarea name="reason" minlength="5" maxlength="1500" rows="3" required placeholder="Например: должность ранее назначена указом №…"></textarea></label>'+
 '<button class="apply-button" type="submit">Зарегистрировать кадровое решение</button></form>';
 const rows=personnelEvents.filter(e=>e.event_type!=="Синхронизация должности").map(e=>'<article class="rank-request-card personnel-event-card"><div class="rank-request-top"><b>'+esc(e.target_nickname)+'</b><span class="application-status">'+esc(e.event_type)+'</span></div><p><b>'+esc(personnelDate(e.event_date))+'</b> · '+esc(e.created_by_nickname||"Руководство")+'</p><p>'+esc(personnelEventLabel(e))+'</p>'+(e.decree_number?'<p>Документ: '+esc(e.decree_number)+'</p>':'')+'<p>'+esc(e.reason)+'</p></article>').join("");
 return '<section class="rank-info"><b>Кадровые решения</b><p>Одна форма для всех изменений. Должности берутся из действующего списка руководства, история сохраняется в личном деле, а состав обновляется автоматически.</p></section>'+form+(personnelNotice?'<p class="form-notice">'+esc(personnelNotice)+'</p>':'')+'<h2>Журнал кадровых решений</h2>'+(rows||'<div class="empty">Кадровых решений пока нет.</div>');
}
function disciplineDate(v){return v?new Date(v).toLocaleString("ru-RU"):"Не указано";}
function memberProfile(member){
 const profile=member.profile||{},nickname=String(member.nickname||"");
 const linked=(data.familyMembers||[]).find(x=>String(x.nickname||"").toLowerCase()===nickname.toLowerCase());
 const userId=member.userId||member.authUserId||linked?.authUserId||(accountProfile?.nickname?.toLowerCase()===nickname.toLowerCase()?adminUser?.id:null);
 const actions=disciplinaryActions.filter(a=>(userId&&a.target_user_id===userId)||(!a.target_user_id&&String(a.target_nickname||"").toLowerCase()===nickname.toLowerCase()));
 const warnings=actions.filter(a=>a.sanction_type==="Предупреждение"&&a.status==="Действует").sort((a,b)=>new Date(b.issued_at)-new Date(a.issued_at));
 const own=!!(adminUser&&userId===adminUser.id);
 const decrees=(data.decrees||[]).filter(d=>String((d.title||"")+" "+(d.summary||"")).toLowerCase().includes(nickname.toLowerCase()));
 const personalEvents=personnelEvents.filter(e=>e.event_type!=="Синхронизация должности"&&((userId&&e.target_user_id===userId)||String(e.target_nickname||"").toLowerCase()===nickname.toLowerCase()));
 const distinctionAwards=seniorDistinctionAwards.filter(a=>(userId&&a.target_user_id===userId)||String(a.target_nickname||"").toLowerCase()===nickname.toLowerCase());
 const awardHistory=distinctionAwards.length?distinctionAwards.map(a=>'<li><b>'+esc(a.award_name||"Награда")+(a.status==="Снята"?" · Снята":"")+"</b><br>"+(a.award_description?esc(a.award_description)+"<br>":"")+"Основание: "+esc(a.reason)+"<br>Выдал: "+esc(a.issued_by_nickname)+" · "+esc(disciplineDate(a.issued_at))+(a.status==="Снята"?"<br>Причина снятия: "+esc(a.removal_reason||"Не указана"):"")+"</li>").join(""):"<li>Наград пока нет.</li>";
 const historyItems=personalEvents.map(e=>'<li><b>'+esc(personnelDate(e.event_date))+' · '+esc(e.event_type)+'</b><br>'+esc(personnelEventLabel(e))+(e.decree_number?' · '+esc(e.decree_number):'')+'<br>'+esc(e.reason)+'</li>');
 const legacyItems=(profile.positionHistory||[]).map(x=>'<li>'+esc(x)+'</li>');
 const history=historyItems.length||legacyItems.length?"<ul>"+historyItems.concat(legacyItems).join("")+"</ul>":"<p>История должностей пока не заполнена.</p>";
 const records=!adminUser?'<div class="empty">Войди в аккаунт, чтобы просматривать дисциплинарную историю.</div>':actions.length?actions.map(a=>{
  const appeals=disciplineAppeals.filter(x=>x.sanction_id===a.id),pending=appeals.find(x=>x.status==="На рассмотрении"),mine=appeals.find(x=>x.user_id===adminUser?.id);
  return '<article class="discipline-record"><div class="discipline-record-head"><b>'+esc(a.sanction_type==="ЧС"?"Чёрный список · "+(a.blacklist_scope||""):a.sanction_type)+'</b><span class="discipline-status '+(a.status==="Действует"?"active":"")+'">'+esc(a.status)+'</span></div><p><b>Дата:</b> '+esc(disciplineDate(a.issued_at))+' · <b>Выдал:</b> '+esc(a.issued_by_nickname||"Руководство")+'</p>'+(a.rule_reference?'<p><b>Основание:</b> '+esc(a.rule_reference)+'</p>':'')+'<p>'+esc(a.reason)+'</p>'+(a.amount!==null&&a.amount!==undefined?'<p><b>Штраф:</b> '+Number(a.amount).toLocaleString("ru-RU")+' вирт.</p>':'')+(a.from_rank||a.to_rank?'<p><b>Ранг:</b> '+esc(a.from_rank||"—")+' → '+esc(a.to_rank||"—")+'</p>':'')+(a.details?'<p><b>Дополнительно:</b> '+esc(a.details)+'</p>':'')+(a.removal_reason?'<p><b>Отметка:</b> '+esc(a.removal_reason)+'</p>':'')+(pending?'<p class="discipline-appeal-state">Жалоба ожидает рассмотрения</p>':mine?'<p class="discipline-appeal-state">Жалоба: '+esc(mine.status)+'</p>':'')+(own&&a.status==="Действует"&&!pending?'<form class="discipline-appeal-form" data-discipline-appeal="'+a.id+'"><label>Оспорить взыскание<textarea name="message" minlength="10" maxlength="1500" required placeholder="Опиши причины несогласия"></textarea></label><button type="submit" class="secondary-button">Подать жалобу</button></form>':'')+(canReviewDiscipline()&&pending?'<div class="discipline-review"><p><b>Жалоба:</b> '+esc(pending.message)+'</p><label>Комментарий<input data-appeal-note="'+pending.id+'" maxlength="500"></label><div class="admin-actions"><button type="button" data-appeal-review="'+pending.id+'" data-status="Удовлетворена">Удовлетворить</button><button type="button" data-appeal-review="'+pending.id+'" data-status="Отклонена">Отклонить</button></div></div>':'')+(canReviewDiscipline()&&a.status==="Действует"?'<form class="discipline-remove-form" data-discipline-remove="'+a.id+'"><label>Основание снятия<input name="reason" minlength="5" maxlength="500" required></label><button type="submit" class="secondary-button">Снять взыскание</button></form>'+(a.sanction_type!=="Предупреждение"?'<form class="discipline-remove-form" data-discipline-execute="'+a.id+'"><label>Отметка об исполнении<input name="reason" minlength="5" maxlength="500" required placeholder="Например, штраф оплачен"></label><button type="submit" class="secondary-button">Отметить исполненным</button></form>':''):'')+'</article>';
 }).join(""):'<div class="empty">Взысканий в личном деле нет.</div>';
 const issue=canIssueDiscipline()?'<details class="discipline-issue-panel"><summary>＋ Зарегистрировать взыскание</summary><form class="family-form" data-discipline-issue data-target-user-id="'+esc(userId||"")+'" data-target-nickname="'+esc(nickname)+'"><label>Мера взыскания<select name="sanction_type" required><option value="">Выбери меру</option>'+(disciplineRank()>=9.5?'<option value="ЧС">Чёрный список (ЧС)</option>':'')+'<option value="Предупреждение">Предупреждение</option>'+(disciplineRank()>=9.5?'<option value="Штраф">Штраф</option><option value="Понижение">Понижение</option><option value="Изгнание из семьи">Изгнание из семьи</option>':'')+'</select></label><label>Пункт Правил семьи<input name="rule_reference" maxlength="80" placeholder="Например, п. 5.1 ПС"></label><label>Основание и описание нарушения<textarea name="reason" minlength="5" maxlength="1500" required rows="3"></textarea></label><div class="discipline-only" data-for="ЧС" hidden><label>Вид чёрного списка<select name="blacklist_scope"><option value="">Выбери категорию ЧС</option><option>ЧС старшего состава</option><option>ЧС СОК</option><option>ЧС семьи</option><option>ЧС кредитной системы</option><option>ЧС без амнистии</option></select></label><label>Дополнительные условия / срок<input name="details" maxlength="1500" placeholder="Необязательно"></label></div><div class="discipline-only" data-for="Штраф" hidden><label>Сумма штрафа (вирты)<input name="amount" type="number" min="1" step="1"></label></div><div class="discipline-only" data-for="Понижение" hidden><div class="discipline-rank-fields"><label>Прежний ранг<input name="from_rank" placeholder="[8]"></label><label>Новый ранг<input name="to_rank" placeholder="[6]"></label></div></div><div class="discipline-only" data-for="Изгнание из семьи" hidden><label class="discipline-confirm"><input type="checkbox" name="confirm_expulsion" value="yes"> Подтверждаю, что решение об изгнании принято руководством</label></div><button type="submit" class="apply-button">Зарегистрировать взыскание</button><p class="muted">Выдача предупреждений: 8+. Остальные доступные меры — 9.5+. Снятие и рассмотрение жалоб: 9+.</p></form></details>':'<p class="muted">Регистрация предупреждений доступна с 8 ранга; расширенные меры — с 9.5 ранга.</p>';
 return '<button class="back-button" data-back-members>← К списку состава</button><section class="profile-card"><div class="profile-avatar">'+esc(nickname.slice(0,1)||"?")+'</div><h1>'+esc(nickname)+'</h1><p class="profile-position">'+esc(profile.displayPosition||member.position||"Член семьи")+' '+(member.rank?esc(rankDisplay(member.rank)):"")+'</p><div class="profile-section"><h2>Основная информация</h2><div class="profile-row"><span>Статус</span><b>'+esc(profile.status||"Действующий")+'</b></div><div class="profile-row"><span>Telegram</span><b>'+esc(profile.telegram||"Не указан")+'</b></div><div class="profile-row"><span>Дата назначения</span><b>'+esc(profile.appointmentDate||"Не указана")+'</b></div><div class="profile-row"><span>Игровой ранг</span><b>'+esc(member.rank||"Не указан")+'</b></div></div><div class="profile-section"><h2>Кадровая история</h2><h3>История должностей</h3>'+history+'<h3>Повышения и переводы</h3><p>'+esc(profile.promotionsTransfers||"Записи отсутствуют")+'</p><h3>Связанные указы</h3>'+(decrees.length?"<ul>"+decrees.map(d=>"<li>Указ №"+esc(d.number)+" от "+esc(d.date)+": "+esc(d.title)+"</li>").join("")+"</ul>":"<p>Связанных опубликованных указов не найдено.</p>")+'</div><div class="profile-section"><details class="profile-awards-details"><summary>Награды ('+distinctionAwards.length+')</summary><ul>'+awardHistory+'</ul></details></div><div class="profile-section"><details class="profile-awards-details"><summary>Дисциплинарные взыскания ('+actions.length+') · предупреждения '+warnings.length+'/3</summary><div class="discipline-warning-counter"><b>Активные предупреждения: '+warnings.length+'/3</b>'+'<p>Предупреждения бессрочные и могут быть сняты только решением руководства.</p></div>'+records+'</details></div>'+issue+(disciplineNotice?'<p class="form-notice">'+esc(disciplineNotice)+'</p>':'')+'</section>';
}

function members() {
  if (selectedFamilyMember !== null) {
    const person = (data.familyMembers || [])[selectedFamilyMember];
    if (person) return memberProfile({
      nickname: person.nickname,
      position: person.position || "Член семьи",
      rank: person.rank || "",
      userId: person.authUserId || null,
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
    if (member && !member.vacant) return memberProfile({...member,userId:(data.familyMembers||[]).find(x=>String(x.nickname||"").toLowerCase()===String(member.nickname||"").toLowerCase())?.authUserId||null});
    selectedMember = null;
  }

  const groups = [
    { key: "Руководящий состав", label: "Руководящий состав" },
    { key: "Совет семьи", label: "Совет Семьи" },
    { key: "Старший состав", label: "Старший Состав" },
    { key: "Члены семьи со Специализированными Должностями", label: "Специализированные должности" }
  ];

  const familyMembers = data.familyMembers || [];
  const normalizeRosterText = value => String(value || "").toLocaleLowerCase("ru").replace(/ё/g,"е").trim();
  const rosterQuery = normalizeRosterText(rosterSearchQuery);
  const filteredFamilyMembers = familyMembers.filter(m => !rosterQuery || normalizeRosterText([m.nickname,m.position,m.rank,m.status,m.telegram].join(" ")).includes(rosterQuery));
  const familyContent = (filteredFamilyMembers.length
    ? '<div class="cards">' + filteredFamilyMembers.map(m => `
        <article class="item member-card" data-family-profile="${familyMembers.indexOf(m)}" data-roster-card data-search-text="${esc([m.nickname,m.position,m.rank,m.status,m.telegram].filter(Boolean).join(" "))}">
          <div class="avatar">${esc((m.nickname || "?").slice(0,1))}</div>
          <div class="member-info"><b>${esc(m.nickname || "Участник")}</b>
            <p>${esc([m.position, m.rank && m.rank !== "Нет" && m.rank !== "Не указан" ? ((m.position === "Председатель Совета" || m.position === "Член Совета") && Number(String(m.rank).replace(/[^0-9.]/g,"")) === 9 ? "" : rankDisplay(m.rank)) : ""].filter(Boolean).join(" · ") + ((m.position === "Председатель Совета" || m.position === "Член Совета") && Number(String(m.rank||"").replace(/[^0-9.]/g,"")) === 9 ? " [9]" : "") || "Член семьи")}</p>
            <p>${esc(m.status || "Действующий")}${m.telegram && m.telegram !== "Не указан" ? " · " + esc(m.telegram) : ""}</p>
          </div>
        </article>`).join("") + '</div>'
    : '<div class="empty"><b>'+(rosterQuery?'Ничего не найдено':'Пока нет опубликованных карточек')+'</b><p>'+(rosterQuery?'Попробуй изменить запрос или проверить написание никнейма.':'Одобренные карточки участников будут отображаться здесь.')+'</p></div>');

  const sections = groups.map(group => {
    if (activeLeadershipGroup !== "Все" && activeLeadershipGroup !== group.key) return "";
    const people = data.members.filter(m => m.group === group.key && (!rosterQuery || normalizeRosterText([m.nickname,m.position,m.rank,m.group].join(" ")).includes(rosterQuery)));
    if (!people.length) return "";
    return `<section class="member-group"><h2>${esc(group.label)}</h2><div class="cards">` +
      people.map(m => `
        <article class="item member-card ${m.vacant ? "vacant" : ""}" data-roster-card data-search-text="${esc([m.nickname,m.position,m.rank,m.group].filter(Boolean).join(" "))}" ${m.vacant ? "" : `data-profile="${data.members.indexOf(m)}"`}>
          <div class="avatar">${m.vacant ? "—" : esc((m.nickname || "?").slice(0,1))}</div>
          <div class="member-info"><b>${esc(m.position)} ${m.rank ? esc((m.position === "Председатель Совета" || m.position === "Член Совета") ? "[9]" : rankDisplay(m.rank)) : ""}</b>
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
    ${activeLeadershipGroup === "Структура" && activeRosterSection === "Руководство" ? "" : `<div class="roster-search"><span aria-hidden="true">⌕</span><input id="roster-search-input" type="search" value="${esc(rosterSearchQuery)}" placeholder="${activeRosterSection === "Члены семьи" ? "Поиск по никнейму, должности или рангу" : "Поиск по должности, никнейму или рангу"}" autocomplete="off"><button type="button" data-clear-roster-search ${rosterSearchQuery ? "" : "hidden"} aria-label="Очистить поиск">×</button></div>`}
    ${activeRosterSection === "Члены семьи" ? familyContent : leadershipContent}`;
}

function applicationForm() {
  return '<section class="application-panel"><div class="application-panel-head"><div><small>СЕМЬЯ «МАСТЕРА»</small><h2>Заявка на вступление</h2></div><button type="button" class="panel-close" data-close-application>×</button></div><p>Заполни форму. Заявка поступит руководству семьи на рассмотрение.</p><form id="family-application-form" class="family-form"><label>Игровой никнейм<input name="nickname" minlength="2" maxlength="40" required placeholder="Например, Ярик Мастер"></label><label>Текущий ранг<input name="game_rank" maxlength="30" required placeholder="Например, 6"></label><label>Telegram<input name="telegram" maxlength="80" required placeholder="@username"></label><label>Дополнительная информация<textarea name="message" maxlength="1000" rows="3" placeholder="Необязательно"></textarea></label><button class="apply-button" type="submit">Отправить заявку</button><p class="form-notice">' + esc(applicationNotice) + '</p></form></section>';
}

function disciplineRegistryPage(){
 if(!adminUser)return '<h1>Дисциплинарный реестр</h1><div class="empty">Войди в аккаунт одобренного участника семьи, чтобы просматривать реестр.</div>';
 const groups=new Map();
 disciplinaryActions.forEach(a=>{const key=String(a.target_nickname||"Участник");if(!groups.has(key))groups.set(key,[]);groups.get(key).push(a);});
 const active=disciplinaryActions.filter(a=>a.status==="Действует");
 const warnings=active.filter(a=>a.sanction_type==="Предупреждение").length;
 const fines=active.filter(a=>a.sanction_type==="Штраф").length;
 const blacklists=active.filter(a=>a.sanction_type==="ЧС").length;
 const rows=[...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0],"ru")).map(([nickname,items])=>{
  const current=items.filter(a=>a.status==="Действует");
  const history=items.filter(a=>a.status!=="Действует");
  const renderRecord=a=>'<article class="discipline-record"><div class="discipline-record-head"><b>'+esc(a.sanction_type==="ЧС"?"Чёрный список · "+(a.blacklist_scope||"категория не указана"):a.sanction_type)+'</b><span class="discipline-status '+(a.status==="Действует"?"active":"")+'">'+esc(a.status)+'</span></div><p><b>Дата:</b> '+esc(disciplineDate(a.issued_at))+' · <b>Выдал:</b> '+esc(a.issued_by_nickname||"Руководство")+'</p>'+(a.amount!==null&&a.amount!==undefined?'<p><b>Сумма штрафа:</b> '+Number(a.amount).toLocaleString("ru-RU")+' вирт.</p>':'')+(a.from_rank||a.to_rank?'<p><b>Изменение ранга:</b> '+esc(a.from_rank||"—")+' → '+esc(a.to_rank||"—")+'</p>':'')+(a.rule_reference?'<p><b>Пункт:</b> '+esc(a.rule_reference)+'</p>':'')+'<p>'+esc(a.reason)+'</p>'+(a.removal_reason?'<p><b>Отметка:</b> '+esc(a.removal_reason)+'</p>':'')+'</article>';
  return '<section class="discipline-person"><h2>'+esc(nickname)+'</h2>'+(current.length?'<h3>Действующие меры</h3>'+current.map(renderRecord).join(""):'<p class="muted">Действующих взысканий нет.</p>')+(history.length?'<details class="discipline-history"><summary>История ('+history.length+')</summary>'+history.map(renderRecord).join("")+'</details>':'')+'</section>';
 }).join("");
 return '<h1>Дисциплинарный реестр</h1><p class="muted">Действующие меры и история взысканий участников семьи.</p><div class="discipline-registry-stats"><div><b>'+warnings+'</b><span>предупреждений</span></div><div><b>'+fines+'</b><span>штрафов</span></div><div><b>'+blacklists+'</b><span>чёрных списков</span></div></div>'+(disciplineNotice?'<p class="form-notice">'+esc(disciplineNotice)+'</p>':'')+(rows||'<div class="empty">Взысканий пока нет.</div>')+'<button type="button" class="secondary-button" data-refresh-discipline>Обновить реестр</button>';
}

function disciplineAdminPanel(){
 const active=disciplinaryActions.filter(a=>a.status==="Действует");
 const pending=disciplineAppeals.filter(a=>a.status==="На рассмотрении");
 return '<section class="discipline-admin"><h2>Действующие взыскания</h2>'+(active.length?active.map(a=>'<article class="discipline-record"><div class="discipline-record-head"><b>'+esc(a.target_nickname)+' · '+esc(a.sanction_type)+'</b><span class="discipline-status active">Действует</span></div><p>'+esc(a.rule_reference||"Без ссылки на пункт")+' · '+esc(disciplineDate(a.issued_at))+'</p><p>'+esc(a.reason)+'</p><form class="discipline-remove-form" data-discipline-remove="'+a.id+'"><label>Основание снятия / исполнения<input name="reason" minlength="5" maxlength="500" required></label><button type="submit" class="secondary-button">Снять взыскание</button></form></article>').join(""):'<div class="empty">Действующих взысканий нет.</div>')+'<h2>Жалобы на взыскания</h2>'+(pending.length?pending.map(a=>{const s=disciplinaryActions.find(x=>x.id===a.sanction_id);return '<article class="discipline-record"><b>'+esc(s?.target_nickname||"Участник")+' · '+esc(s?.sanction_type||"Взыскание")+'</b><p>'+esc(a.message)+'</p><label>Комментарий<input data-appeal-note="'+a.id+'" maxlength="500"></label><div class="admin-actions"><button type="button" data-appeal-review="'+a.id+'" data-status="Удовлетворена">Удовлетворить</button><button type="button" data-appeal-review="'+a.id+'" data-status="Отклонена">Отклонить</button></div></article>';}).join(""):'<div class="empty">Жалоб на рассмотрении нет.</div>')+'</section>';
}
function adminPanel() {
  if (!adminUser) return '<section class="admin-panel"><button class="admin-panel-toggle" type="button" data-admin-toggle><span>⚙ Панель руководства</span><span>' + (adminPanelOpen ? "−" : "+") + '</span></button>' + (adminPanelOpen ? '<div class="admin-auth"><h2>Вход для руководства</h2><p>Доступ предоставляется только заранее назначенным администраторам.</p><form id="admin-login-form" class="family-form"><label>Email<input name="email" type="email" required></label><label>Пароль<input name="password" type="password" required minlength="8"></label><button class="apply-button" type="submit">Войти</button></form><details class="admin-signup"><summary>Первичная регистрация аккаунта руководителя</summary><p>Создай аккаунт на свою почту. После подтверждения адреса сообщи мне email — я добавлю его в список администраторов.</p><form id="admin-signup-form" class="family-form"><label>Email<input name="email" type="email" required></label><label>Пароль<input name="password" type="password" required minlength="8"></label><button class="secondary-button" type="submit">Создать аккаунт</button></form></details><p class="form-notice">' + esc(adminNotice) + '</p></div>' : "") + '</section>';
  if (!isFamilyAdmin && seniorStaffRank() >= 9.5 && activeAdminSection === "Заявки на повышение") activeAdminSection = "Заявки";
  const adminTabs = ["Заявки", "Управление рангами", "Взыскания", "Журнал действий"];
  const adminMembers = (data.familyMembers || []).filter(person => person.authUserId);
  const assignableRanks = isFamilyAdmin ? ["[1]","[2]","[3]","[4]","[5]","[6]","[7]","[8]","[8.5]","[9]","[9.5]","[10]"] : ["[1]","[2]","[3]","[4]","[5]","[6]","[7]","[8]","[8.5]","[9]"];
  const adminManualForm = '<section class="rank-admin-queue"><h2>Изменение ранга участника</h2><p class="muted">Выбери участника и установи ему новый ранг.</p><form id="manual-rank-form" class="family-form"><label>Участник<select name="user_id" required><option value="">Выбери участника</option>' + adminMembers.map(person => '<option value="' + esc(person.authUserId) + '" data-nickname="' + esc(person.nickname) + '" data-rank="' + esc(person.rank || "") + '">' + esc(person.nickname) + ' — ' + esc(rankDisplay(person.rank || "")) + '</option>').join("") + '</select></label><label>Новый ранг<select name="requested_rank" required><option value="">Выбери ранг</option>' + assignableRanks.map(rank => '<option value="' + rank + '">' + esc(rankDisplay(rank)) + (rank === "[9]" ? " — должность назначается отдельно" : "") + '</option>').join("") + '</select></label><label>Основание<textarea name="reason" minlength="10" maxlength="1000" required rows="3"></textarea></label><button class="apply-button" type="submit">Сохранить новый ранг</button></form></section>';
  const rankQueue = rankRequests.filter(r => r.status === "На рассмотрении" && (isFamilyAdmin || (Number(String(r.requested_rank || "").replace(/[^0-9.]/g, "")) <= 9 && Number(String(r.current_rank || "").replace(/[^0-9.]/g, "")) <= 9)));
  const adminRankQueue = '<section class="rank-admin-queue"><h2>Заявки на повышение</h2>' + (rankQueue.length ? rankQueue.map(r => '<article class="rank-request-card"><div class="rank-request-top"><b>' + esc(r.nickname) + '</b><span class="application-status">На рассмотрении</span></div><div class="rank-transition"><strong>' + esc(rankDisplay(r.current_rank)) + '</strong><span>→</span><strong>' + esc(rankDisplay(r.requested_rank)) + '</strong></div><p>' + esc(r.reason) + '</p>' + (r.criteria?.tasks?.length ? '<ul>' + r.criteria.tasks.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul>' : '') + (r.criteria?.alternative ? '<p>Альтернатива: ' + esc(r.criteria.alternative) + '</p>' : '') + (r.criteria?.evidence ? '<p>Подтверждение: ' + esc(r.criteria.evidence) + '</p>' : '') + '<label>Комментарий<textarea data-rank-note="' + r.id + '" rows="2"></textarea></label><div class="admin-actions"><button type="button" data-rank-review="' + r.id + '" data-status="Одобрена">Одобрить</button><button type="button" data-rank-review="' + r.id + '" data-status="Отклонена">Отклонить</button></div></article>').join("") : '<div class="empty">Заявок на повышение нет.</div>') + '<button class="secondary-button" type="button" data-refresh-ranks>Обновить заявки</button></section>';
  let adminContent = "";
  if (activeAdminSection === "Заявки") adminContent = '<div class="admin-application-groups"><section class="rank-admin-queue"><h2>Заявки на вступление</h2>' + (adminApplications.filter(app => app.status === "На рассмотрении").length ? adminApplications.filter(app => app.status === "На рассмотрении").map(app => '<article class="admin-application"><div class="admin-application-top"><b>' + esc(app.nickname) + '</b><span class="application-status">На рассмотрении</span></div><p>Заявленный ранг: ' + esc(rankDisplay(app.game_rank)) + '</p><p>' + esc(app.message || "") + '</p><small>' + new Date(app.created_at).toLocaleString("ru-RU") + '</small><label>Комментарий<textarea data-decision-note="' + app.id + '" rows="2"></textarea></label><div class="admin-actions"><button type="button" data-review="' + app.id + '" data-status="Одобрена">Одобрить</button><button type="button" data-review="' + app.id + '" data-status="Отклонена">Отклонить</button></div></article>').join("") : '<div class="empty">Новых заявок на вступление нет.</div>') + '<button class="secondary-button" type="button" data-refresh-applications>Обновить заявки</button></section>' + adminRankQueue + '</div>';
  else if (activeAdminSection === "Управление рангами") adminContent = adminManualForm;
  else if (activeAdminSection === "Взыскания") adminContent = disciplineAdminPanel();
  else if (activeAdminSection === "Журнал действий") adminContent = '<section class="admin-audit"><div class="notifications-toolbar"><b>Последние действия руководства</b><button type="button" class="secondary-button" data-refresh-audit>Обновить журнал</button></div>' + (adminActionLogs.length ? adminActionLogs.map(log => '<article class="audit-card"><div class="audit-card-top"><b>' + esc(log.action) + '</b><small>' + new Date(log.created_at).toLocaleString("ru-RU") + '</small></div><p><strong>Кто:</strong> ' + esc(log.actor_email || "Руководство") + '</p><p><strong>Участник:</strong> ' + esc(log.target_nickname || "—") + '</p>' + (log.details?.reason ? '<p><strong>Основание:</strong> ' + esc(log.details.reason) + '</p>' : '') + (log.details?.from_rank || log.details?.to_rank ? '<p><strong>Изменение:</strong> ' + esc(log.details.from_rank || "—") + ' → ' + esc(log.details.to_rank || "—") + '</p>' : '') + '</article>').join("") : '<div class="empty">Записей пока нет.</div>') + '</section>';;
  const pendingApplications=adminApplications.filter(app=>app.status==="На рассмотрении").length;
  const pendingRanks=rankRequests.filter(r=>r.status==="На рассмотрении").length;
  const unreadNotifications=notifications.filter(n=>!n.is_read).length;
  const overview='<section class="admin-overview" aria-label="Сводка руководства"><div class="admin-overview-head"><div><small>РАБОЧАЯ СВОДКА</small><b>Требует внимания</b></div><span>Актуальные данные кабинета</span></div><div class="admin-overview-grid"><button type="button" data-admin-section="Заявки"><span>Заявки на вступление</span><strong>'+pendingApplications+'</strong><small>Открыть очередь →</small></button><button type="button" data-admin-section="Заявки"><span>Заявки на повышение</span><strong>'+pendingRanks+'</strong><small>Перейти к заявкам →</small></button><button type="button" data-notifications-open><span>Непрочитанные уведомления</span><strong>'+unreadNotifications+'</strong><small>Открыть центр →</small></button></div></section>';
  return '<section class="admin-panel"><div class="admin-panel-head"><div><small>ЗАКРЫТЫЙ РАЗДЕЛ</small><h2>Инструменты Старшего состава</h2><p>' + esc(adminUser.email || "") + '</p><p class="form-notice">' + esc(adminNotice || rankNotice) + '</p></div></div>'+overview+'<div class="council-tabs admin-tools-tabs">' + adminTabs.map(name => '<button type="button" data-admin-section="' + name + '" class="' + (activeAdminSection === name ? "selected" : "") + '">' + name + '</button>').join("") + '</div>' + adminContent + '</section>';
}
async function loadMemberAccount() {
  if (!adminUser) return;
  const [profileResult, applicationResult, adminResult] = await Promise.all([
    supabase.from("member_profiles").select("user_id,nickname,telegram,game_rank").eq("user_id", adminUser.id).maybeSingle(),
    supabase.from("applications").select("id,status,nickname,game_rank,decision_note,created_at").eq("user_id", adminUser.id).order("created_at", { ascending: false }),
    supabase.from("family_admins").select("user_id").eq("user_id", adminUser.id).maybeSingle()
  ]);
  // The member profile is the source of truth: manual leadership rank changes update it directly.
  // Old approved rank requests must not overwrite a newer rank assigned by leadership.
  accountProfile = profileResult.data || { user_id: adminUser.id, nickname: "", telegram: "", game_rank: "" };
  myApplications = applicationResult.data || [];
  isFamilyAdmin = !!adminResult.data;
  if (!hasSiteAccess()) return;
  await refreshRankRequests();
  await refreshPersonnelData();
  await refreshApprovedMembers();
  await refreshNotifications();
  await refreshDisciplineData();
  await refreshSeniorDistinctionAwards();
  await refreshSeniorPremiumTasks();
  await refreshFamilyLotteries();
}
async function refreshApprovedMembers() {
  const rosterColumns = adminUser ? "id,user_id,nickname,game_rank,created_at" : "id,nickname,game_rank,created_at";
  const result = await supabase.from("member_roster").select(rosterColumns).eq("status", "Одобрена").order("created_at", { ascending: false });
  if (result.error) return;
  const events=(personnelEvents||[]).slice().sort((a,b)=>new Date(a.event_date||a.created_at)-new Date(b.event_date||b.created_at)||new Date(a.created_at)-new Date(b.created_at));
  const latestPosition=new Map(),latestRank=new Map();
  events.forEach(e=>{
    if(!e.target_user_id)return;
    if(e.event_type==="Освобождение от должности"||(["Назначение","Перевод","Синхронизация должности"].includes(e.event_type)&&String(e.to_position||"").trim()))latestPosition.set(e.target_user_id,e);
    if(String(e.to_rank||"").trim()&&["Изменение ранга","Назначение","Перевод","Освобождение от должности","Синхронизация должности"].includes(e.event_type))latestRank.set(e.target_user_id,e);
  });
  const approved=(result.data||[]).map(app=>{
    const pe=latestPosition.get(app.user_id),re=latestRank.get(app.user_id);
    const position=pe?(pe.event_type==="Освобождение от должности"?"Член семьи":pe.to_position||"Член семьи"):"Член семьи";
    const group=pe&&pe.event_type!=="Освобождение от должности"?(pe.to_group||""):"";
    return {requestId:"supabase-"+app.id,nickname:app.nickname,rank:app.game_rank,position,group,status:"Действующий",authUserId:app.user_id||null};
  });
  const approvedIds=new Set(approved.map(p=>p.authUserId).filter(Boolean));
  const approvedNames=new Set(approved.map(p=>String(p.nickname||"").trim().toLowerCase()));
  const saved=(data.familyMembers||[]).filter(p=>!String(p.requestId||"").startsWith("supabase-")&&!(p.authUserId&&approvedIds.has(p.authUserId))&&!approvedNames.has(String(p.nickname||"").trim().toLowerCase()));
  data.familyMembers=saved.concat(approved);
  let roster=(personnelBaseRoster||data.members||[]).map(m=>({...m,profile:m.profile?{...m.profile}:m.profile}));
  for(const e of events){
    const nickname=String(e.target_nickname||"").toLowerCase();
    let currentIndex=roster.findIndex(m=>!m.vacant&&String(m.nickname||"").toLowerCase()===nickname);
    if(e.event_type==="Освобождение от должности"){
      if(currentIndex>=0){const old=roster[currentIndex];roster[currentIndex]={...old,nickname:"Вакантно",vacant:true};}
    }else if((e.event_type==="Назначение"||e.event_type==="Перевод"||e.event_type==="Синхронизация должности")&&String(e.to_position||"").trim()){
      if(currentIndex>=0){const old=roster[currentIndex];roster[currentIndex]={...old,nickname:"Вакантно",vacant:true};}
      let slot=roster.findIndex(m=>String(m.position||"").toLowerCase()===String(e.to_position||"").toLowerCase()&&String(m.group||"").toLowerCase()===String(e.to_group||"").toLowerCase());
      if(slot<0)slot=roster.findIndex(m=>String(m.position||"").toLowerCase()===String(e.to_position||"").toLowerCase());
      const assigned={group:e.to_group||"Старший состав",position:e.to_position,rank:e.to_rank||"",nickname:e.target_nickname,vacant:false};
      if(slot>=0)roster[slot]={...roster[slot],...assigned};
      else roster.push(assigned);
    }else if(e.event_type==="Изменение ранга"&&currentIndex>=0&&String(e.to_rank||"").trim()){
      roster[currentIndex]={...roster[currentIndex],rank:e.to_rank||roster[currentIndex].rank};
    }
  }
  data.members=roster;
}
async function refreshRankRequests() {
  if (!adminUser) { rankRequests = []; return; }
  let query = supabase.from("rank_requests").select("*");
  if (!isFamilyAdmin && seniorStaffRank() < 9.5) query = query.eq("user_id", adminUser.id);
  const result = await query.order("created_at", { ascending: false });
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
  if (!adminUser || (!isFamilyAdmin && seniorStaffRank() < 9.5)) { adminActionLogs = []; return; }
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
  if (!adminUser || (!isFamilyAdmin && seniorStaffRank() < 9.5)) return null;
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

function documentCanCreate(type){
 if(!adminUser)return false;
 const rank=seniorStaffRank();
 const chair=councilRole()==="Председатель Совета";
 if(type==="Указ")return rank>=10;
 if(type==="Приказ")return rank>=9.5&&rank<=10;
 if(type==="Распоряжение")return (rank>=9&&rank<=10)||chair;
 if(type==="Постановление")return rank>=10||chair;
 return false;
}
function documentCanDelete(){return !!adminUser&&(isFamilyAdmin||seniorStaffRank()>=9.5);}
async function refreshFamilyAnnouncements(){
 const r=await supabase.from("family_announcements").select("*").order("is_pinned",{ascending:false}).order("created_at",{ascending:false}).limit(100);
 if(r.error){announcementNotice="Не удалось загрузить объявления: "+r.error.message;return;}
 const today=new Date().toISOString().slice(0,10);
 familyAnnouncements=(r.data||[]).filter(a=>!a.expires_at||a.expires_at>=today);announcementNotice="";
}
function canManageAnnouncements(){return !!adminUser&&(isFamilyAdmin||seniorStaffRank()>=9.5);}
async function refreshFamilyDocuments(){
 const r=await supabase.from("family_documents").select("*").order("document_date",{ascending:false}).order("document_number",{ascending:false});
 if(r.error){documentNotice="Не удалось загрузить документы: "+r.error.message;return;}
 familyDocuments=r.data||[];documentNotice="";
}
function documentDate(value){
 if(!value)return "Дата не указана";
 const p=String(value).slice(0,10).split("-");
 return p.length===3?p[2]+"."+p[1]+"."+p[0]:String(value);
}
function documentTypeInfo(type){
 const info={
  "Указ":{icon:"✦",subtitle:"Стратегические и кадровые решения",issuer:"Главный Мастер [10]",purpose:"Изменение структуры семьи, кадровые назначения и освобождения, утверждение и изменение правил и положений, амнистии и иные решения высшего руководства.",basis:"Положение «О Старшем Составе», раздел II: высшая власть, управление правилами и кадровые решения."},
  "Приказ":{icon:"▤",subtitle:"Обязательные поручения и организационные решения",issuer:"Главный Мастер [10]. В СОК — Верховный Главнокомандующий и Главнокомандующий в пределах компетенции.",purpose:"Установление обязательных задач, назначение ответственных, организация мероприятий, проверок и исполнения решений руководства.",basis:"Положение «О Семейном Отряде Каптов», разделы IV–V: полномочия Верховного Главнокомандующего и Главнокомандующего СОК."},
  "Распоряжение":{icon:"➤",subtitle:"Оперативные и текущие задачи",issuer:"Старший состав [9–10], включая Председателя Совета.",purpose:"Оперативная организация работы, доведение поручений, определение порядка исполнения, ответственных лиц и сроков.",basis:"Положение «О Совете Семьи», раздел IX, пункты 5–7; Положение «О Старшем Составе», раздел III."},
  "Постановление":{icon:"⚖",subtitle:"Оформление коллегиального решения Совета Семьи",issuer:"Главный Мастер [10] или Председатель Совета после утверждения решения Совета.",purpose:"Официальная фиксация принятого Советом решения, порядка его исполнения, ответственных лиц и установленных сроков. Председатель не принимает такое решение единолично.",basis:"Положение «О Совете Семьи», разделы VIII–IX, пункты 1–7 раздела IX."}
 };
 return info[type]||info["Указ"];
}
function documentPrintHtml(d){
 const nl=s=>esc(s||"").replace(/\\n/g,"<br>");
 const type=esc(d.document_type||"Документ");
 const number=esc(d.document_number??"—");
 const date=esc(documentDate(d.document_date));
 const signer=esc(d.signer_nickname||"Руководство семьи");
 const rawRank=String(d.signer_rank||"Уполномоченное лицо");
 const rosterPosition=(data.members||[]).find(m=>!m.vacant&&String(m.nickname||"").toLowerCase()===String(d.signer_nickname||"").toLowerCase())?.position;
 const rank=esc(rosterPosition||rawRank.replace(/\s*\[\d+(?:\.\d+)?\]\s*/g,"").trim()||"Уполномоченное лицо");
 const scope=esc(d.scope||"Семья «Мастера»");
 const title=esc(d.title||"Без названия");
 const basis=d.basis?'<p class="basis"><b>Основание:</b> '+nl(d.basis)+'</p>':"";
 const bodyText=String(d.body||"").trim();
 const numberedMarkers=[...bodyText.matchAll(/(?:^|\s)(\d+)[.)]\s+/g)];
 let paragraphs="";
 if(numberedMarkers.length>1){
  const firstStart=numberedMarkers[0].index+(bodyText[numberedMarkers[0].index]===" "?1:0);
  const intro=bodyText.slice(0,firstStart).trim();
  if(intro) paragraphs+='<p>'+nl(intro)+'</p>';
  numberedMarkers.forEach((match,index)=>{
   const contentStart=match.index+match[0].length;
   const end=index+1<numberedMarkers.length?numberedMarkers[index+1].index:bodyText.length;
   const item=bodyText.slice(contentStart,end).trim();
   paragraphs+='<p class="numbered"><b class="item-number">'+match[1]+'.</b><span>'+nl(item)+'</span></p>';
  });
 }else{
  paragraphs=bodyText.split(/\\n{2,}/).filter(Boolean).map(x=>'<p>'+nl(x)+'</p>').join("");
 }
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><title>'+type+' №'+number+'</title><style>'+
 '*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,sans-serif;background:#f0f3f6;color:#172536}.viewer{min-height:100vh;display:grid;grid-template-columns:290px minmax(0,1fr);gap:22px;padding:22px}.panel{position:sticky;top:22px;align-self:start;display:grid;gap:12px;max-width:290px}.crumb{font-size:12px;color:#71849a}.panel h1{font-size:23px;margin:0 0 4px;color:#142d46}.sub{color:#71849a;font-size:13px;margin:0}.info,.actions,.hint{padding:15px;border:1px solid #dce4eb;border-radius:13px;background:#fff}.info h2,.actions h2{font-size:13px;margin:0 0 10px;color:#25445f}.row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #edf1f4;font-size:12px}.row span{color:#78899a}.row b{text-align:right;max-width:62%;overflow-wrap:anywhere;color:#20384e}.actions{display:grid;gap:9px}.actions h2{margin-bottom:2px}.actions button{min-height:44px;border-radius:10px;border:1px solid #d2dce5;background:#f7fafc;color:#27465f;font-weight:700}.actions .primary{border-color:#a92f40;background:#a92f40;color:#fff}.actions button:disabled{opacity:.65}.hint{font-size:12px;line-height:1.5;color:#687d91}.stage{min-width:0;display:flex;justify-content:center;align-items:flex-start;padding:0 0 24px}.paper{position:relative;width:min(100%,794px);aspect-ratio:210/297;min-height:0;padding:7.4% 8.2% 6.4%;background:#fbf8f0;color:#20242a;box-shadow:0 12px 34px #26384b20;font-family:"Times New Roman",serif;overflow:hidden}.paper:before{content:"";position:absolute;inset:2.5%;border:4px double #263f5c;pointer-events:none}.paper:after{content:"";position:absolute;inset:3.5%;border:1px solid #b39a69;pointer-events:none}.corner{position:absolute;width:8%;color:#263f5c;font-size:clamp(23px,5vw,48px);line-height:1;z-index:1}.tl{top:3%;left:4%}.tr{top:3%;right:4%;transform:scaleX(-1)}.bl{bottom:3%;left:4%;transform:scaleY(-1)}.br{bottom:3%;right:4%;transform:scale(-1)}.paper-inner{position:relative;z-index:2;height:100%;display:flex;flex-direction:column}.crest{align-self:center;width:13%;aspect-ratio:0.78;background:#173653;color:#fbf6e9;clip-path:polygon(0 0,100% 0,100% 72%,50% 100%,0 72%);display:flex;flex-direction:column;align-items:center;justify-content:center}.crest strong{font-size:clamp(24px,5vw,52px);line-height:1;font-weight:400}.crest span{font-size:clamp(5px,1vw,10px);letter-spacing:1px}.overline{text-align:center;font-size:clamp(10px,1.8vw,16px);margin:2.2% 0 3%;letter-spacing:.3px}.doc-type{text-align:center;font-size:clamp(19px,4vw,36px);letter-spacing:.16em;font-weight:bold;color:#183958;margin:1% 0}.doc-number{text-align:center;font-size:clamp(10px,1.7vw,15px)}.ornament{text-align:center;color:#967c4d;letter-spacing:.3em;margin:1.5% 0;font-size:clamp(10px,1.8vw,16px)}.doc-title{text-align:center;color:#243f60;font-size:clamp(13px,2.4vw,21px);font-weight:bold;margin:3% 0 3.5%}.doc-date{text-align:center;color:#5e6267;margin:0 0 3.5%;font-size:clamp(9px,1.5vw,13px)}.basis{font-size:clamp(9px,1.6vw,14px);font-style:italic;margin:0 0 2.5%;line-height:1.4}.body{font-size:clamp(10px,1.75vw,15px);line-height:1.52;text-align:justify;overflow-wrap:anywhere}.body p{margin:0 0 2%}.seal{position:relative;width:clamp(58px,10vw,94px);aspect-ratio:1;border:2px solid #963e49;border-radius:50%;margin: auto auto 0;color:#963e49;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;transform:rotate(-7deg);font-size:clamp(5px,.8vw,8px);font-weight:bold;letter-spacing:.06em;line-height:1.25;flex:0 0 auto}.seal:before{content:"";position:absolute;inset:5px;border:1px solid #963e49;border-radius:50%}.seal b{display:block;font-size:clamp(20px,3.8vw,34px);line-height:1.05;font-family:Georgia,serif;font-weight:normal}.seal small{font-size:clamp(4px,.7vw,7px);letter-spacing:.02em}.paper-footer{display:flex;justify-content:space-between;gap:10px;margin-top:3%;font-size:clamp(8px,1.4vw,12px)}.paper-footer span{white-space:nowrap}.paper-bottom{text-align:center;color:#8a7046;font-size:clamp(7px,1.1vw,10px);margin-top:1.8%;letter-spacing:.15em}.save-note{font-size:11px;color:#71849a;line-height:1.4;margin:0}@media(max-width:760px){html,body{width:100%;min-width:0;overflow-x:hidden}.viewer{display:grid;grid-template-columns:minmax(0,1fr);width:100%;min-width:0;min-height:100vh;padding:10px;gap:10px}.panel{position:static;display:grid;grid-template-columns:minmax(0,1fr);width:100%;max-width:none;min-width:0;gap:8px}.panel>div:first-child,.info,.hint{display:none}.panel h1{font-size:19px}.sub{font-size:12px}.actions{width:100%;padding:10px;gap:8px}.actions h2{display:none}.actions button{width:100%;min-height:46px;font-size:15px}.stage{display:block;width:100%;min-width:0;padding:0;overflow:visible}.paper{display:block;width:100%;max-width:none;min-width:0;height:auto;aspect-ratio:210/297;padding:7.4% 8.2% 6.4%}.paper-inner{min-height:100%;height:100%}.body{font-size:clamp(12px,1.65vw,15px);line-height:1.48}.basis{font-size:clamp(11px,1.55vw,14px)}.doc-title{font-size:clamp(15px,2.4vw,21px)}.doc-date{font-size:clamp(11px,1.5vw,13px)}.seal{width:clamp(76px,15vw,100px);font-size:8px}.seal b{font-size:30px}.seal small{font-size:6px}.issuer{font-size:11px}.paper-footer{font-size:11px}.save-note{font-size:11px}}.issuer{display:grid;justify-items:center;gap:3px;margin-top:auto;padding-top:5%;text-align:center;color:#243f60;line-height:1.25}.issuer span{font-family:Arial,sans-serif;font-size:clamp(6px,.9vw,9px);font-weight:bold;letter-spacing:.16em;color:#8a7046}.issuer strong{font-size:clamp(10px,1.55vw,14px);font-weight:bold}.issuer b{font-size:clamp(12px,1.8vw,16px);font-weight:bold}.seal{margin:8px auto 0;border:3px double #8e3545;box-shadow:inset 0 0 0 3px #fbf8f0,inset 0 0 0 4px #8e3545;background:#fbf8f0}.seal:before{inset:7px;border:1px solid #8e3545}.seal-top,.seal-bottom{font-family:Arial,sans-serif;font-size:clamp(5px,.72vw,7px);font-weight:800;letter-spacing:.08em}.seal b{font-size:clamp(25px,4vw,36px);color:#8e3545}.seal-bottom{border-top:1px solid #8e3545;padding-top:2px;margin-top:2px}.body p.numbered{display:grid;grid-template-columns:1.6em minmax(0,1fr);gap:.35em;text-align:left;margin:0 0 2.2%;break-inside:avoid}.item-number{font-weight:700;text-align:right;white-space:nowrap}.issuer-row{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:clamp(8px,2.2vw,22px);width:100%;margin-top:auto;padding-top:5%;color:#243f60}.issuer-side{display:flex;flex-direction:column;gap:5px;min-width:0;line-height:1.25}.issuer-left{text-align:left;align-items:flex-start}.issuer-right{text-align:right;align-items:flex-end}.issuer-side span{font-family:Arial,sans-serif;font-size:clamp(6px,.9vw,9px);font-weight:bold;letter-spacing:.12em;color:#8a7046}.issuer-side strong{font-size:clamp(9px,1.45vw,14px);overflow-wrap:anywhere}.issuer-row .seal{margin:0;width:clamp(66px,10vw,94px);flex-shrink:0}.issuer-row .seal{position:relative;display:block;padding:0;border:0;border-radius:50%;background:transparent;box-shadow:none;aspect-ratio:1;transform:none;color:#8e3545;overflow:visible}.issuer-row .seal:before{display:none}.seal-lettering{display:block;width:100%;height:100%;overflow:visible}.seal-arc{font-family:Arial,sans-serif;font-size:7.1px;font-weight:800;letter-spacing:1.05px;fill:currentColor}.seal-arc-bottom{font-size:6.5px;letter-spacing:.8px}.seal-monogram{font-family:Georgia,serif;font-size:31px;fill:currentColor}@media print{@page{size:A4;margin:0}html,body{width:210mm;height:297mm;background:#fff!important}.viewer{display:block;padding:0;min-height:0}.panel{display:none!important}.stage{display:block;padding:0}.paper{width:210mm;height:297mm;aspect-ratio:auto;padding:18mm 19mm 16mm;box-shadow:none;margin:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}.paper-inner{height:263mm}.paper:before{inset:5mm}.paper:after{inset:7mm}.corner{font-size:42pt}.crest{width:29mm;height:36mm}.doc-type{font-size:30pt}.doc-title{font-size:18pt}.body{font-size:13pt;line-height:1.5}.seal{width:29mm;font-size:7pt}.seal b{font-size:26pt}.paper-footer{font-size:11pt}}'+
 '</style></head><body><div class="viewer"><aside class="panel"><div class="crumb">Документооборот　›　'+type+'　›　№'+number+'</div><div><h1>Официальный документ</h1><p class="sub">Семья «Мастера» · '+type+' №'+number+'</p></div><section class="info"><h2>Реквизиты документа</h2><div class="row"><span>Дата</span><b>'+date+'</b></div><div class="row"><span>Подписант</span><b>'+signer+'<br>'+rank+'</b></div><div class="row"><span>Направление</span><b>'+scope+'</b></div></section><section class="actions"><h2>Действия</h2><button class="primary" id="save-pdf">↓　Сохранить в PDF</button><button id="close-window">Закрыть</button><p class="save-note" id="save-note">PDF сформируется и скачается автоматически. Переход в системную печать не требуется.</p></section><section class="hint">Официальный документ семьи «Мастера». Печать — декоративный реквизит RP-документа.</section></aside><main class="stage"><article class="paper" id="document-paper"><span class="corner tl">❦</span><span class="corner tr">❦</span><span class="corner bl">❦</span><span class="corner br">❦</span><div class="paper-inner"><div class="crest"><strong>М</strong><span>МАСТЕРА</span></div><div class="overline">Руководство семьи «Мастера»</div><div class="doc-type">'+type.toUpperCase()+'</div><div class="doc-number">№ '+number+'</div><div class="ornament">━━ ❧ ✦ ❧ ━━</div><h1 class="doc-title">«'+title+'»</h1><p class="doc-date">Дата издания: '+date+'</p>'+(basis||"")+'<section class="body">'+paragraphs+'</section><div class="issuer-row"><div class="issuer-side issuer-left"><span>ДОЛЖНОСТЬ</span><strong>'+rank+'</strong></div><div class="seal"><svg class="seal-lettering" viewBox="0 0 100 100" aria-label="Круглая печать семьи Мастера"><defs><path id="sealTopArc" d="M 13,50 A 37,37 0 0,1 87,50"/><path id="sealBottomArc" d="M 87,50 A 37,37 0 0,1 13,50"/></defs><circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width=".8"/><text class="seal-arc"><textPath href="#sealTopArc" startOffset="50%" text-anchor="middle">СЕМЬЯ «МАСТЕРА»</textPath></text><text class="seal-arc seal-arc-bottom"><textPath href="#sealBottomArc" startOffset="50%" text-anchor="middle">ОФИЦИАЛЬНАЯ ПЕЧАТЬ</textPath></text><text x="50" y="61" class="seal-monogram" text-anchor="middle">М</text><circle cx="50" cy="50" r="22" fill="none" stroke="currentColor" stroke-width=".7"/></svg></div><div class="issuer-side issuer-right"><span>ДОКУМЕНТ ИЗДАЛ</span><strong>'+signer+'</strong></div></div><div class="paper-footer"><span>Дата: '+date+'</span><span>Номер: №'+number+'</span></div><div class="paper-bottom">✦　СЕМЬЯ «МАСТЕРА»　✦</div></div></article></main></div></body></html>'; 
}
function documentsArchivePage(){
 const types=["Указ","Приказ","Распоряжение","Постановление"];
 const info=documentTypeInfo(activeDocumentType);
 const items=familyDocuments.filter(d=>d.document_type===activeDocumentType).sort((a,b)=>Number(b.document_number)-Number(a.document_number));
 const approvedMeetings=(councilMeetings||[]).filter(m=>m.status==="approved"&&m.approval_status==="approved");
 const canCreate=documentCanCreate(activeDocumentType);
 const createForm=canCreate?'<section class="document-create-card"><div class="document-create-head"><span class="document-create-icon">'+info.icon+'</span><div><h2>Создать '+activeDocumentType.toLowerCase()+'</h2><p>Номер присвоится автоматически при сохранении.</p></div></div><form class="family-form document-create-form" data-family-document-form><label>Заголовок документа<input name="title" required minlength="3" maxlength="180" placeholder="Кратко сформулируй решение"></label><label>Дата документа<input name="document_date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></label><label>Основание / ссылка на решение<textarea name="basis" rows="2" maxlength="1500" placeholder="Положение, пункт, протокол или причина издания"></textarea></label><label>Текст документа<textarea name="body" rows="7" required minlength="3" maxlength="12000" placeholder="Изложи решение, поручения, ответственных и сроки..."></textarea></label><label>Для какого направления<select name="scope"><option value="Семья">Вся семья</option><option value="Совет Семьи">Совет Семьи</option><option value="Семейный Отряд Каптов">Семейный Отряд Каптов (СОК)</option></select></label>'+((activeDocumentType==="Постановление"||(activeDocumentType==="Распоряжение"&&seniorStaffRank()<9.5&&councilRole()==="Председатель Совета"))?'<label>Утверждённое заседание Совета<select name="council_meeting_id" required><option value="">Выбери утверждённое заседание</option>'+approvedMeetings.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.title)+' · '+esc(documentDate(m.scheduled_at))+'</option>').join("")+'</select></label>'+(approvedMeetings.length?"":'<p class="document-warning">Нет утверждённых заседаний Совета. Сначала заверши голосование и получи утверждение Главного Мастера.</p>'):"")+'<p class="document-signer">Подписант: <b>'+esc(accountProfile?.nickname||"Главный Мастер")+'</b> · '+esc(accountProfile?.game_rank||"Ранг не указан")+'</p><button class="apply-button" type="submit">Сохранить документ</button></form></section>':'<section class="document-permission-note"><b>Создание этого документа недоступно твоему аккаунту.</b><p>Полномочия: '+esc(info.issuer)+'.</p></section>';
 const cards=items.map(d=>'<article class="family-document-card"><div class="family-document-top"><div class="family-document-number">'+info.icon+' № '+esc(d.document_number)+'</div><span class="family-document-date">'+esc(documentDate(d.document_date))+'</span></div><h3>'+esc(d.title)+'</h3><p class="family-document-body">'+esc(d.body||"").replace(/\n/g,"<br>")+'</p>'+(d.basis?'<p class="family-document-basis"><b>Основание:</b> '+esc(d.basis)+'</p>':'')+'<div class="family-document-meta"><span>Подписант: <b>'+esc(d.signer_nickname||"Не указан")+'</b></span><span>'+esc(d.scope||"Семья")+'</span></div><div class="family-document-actions"><button type="button" class="secondary-button" data-document-print="'+esc(d.id)+'">Печать / PDF</button>'+(documentCanDelete()?'<button type="button" class="document-delete-button" data-document-delete="'+esc(d.id)+'">Удалить</button>':"")+'</div></article>').join("");
 const guide=types.map(type=>{const x=documentTypeInfo(type);return '<article class="document-rule-card"><div class="document-rule-icon">'+x.icon+'</div><div><b>'+type+'</b><p>'+esc(x.subtitle)+'</p><small><b>Кто издаёт:</b> '+esc(x.issuer)+'</small><small><b>Для чего:</b> '+esc(x.purpose)+'</small><small class="document-rule-basis">'+esc(x.basis)+'</small></div></article>';}).join("");
 return '<section class="document-management-page"><div class="document-management-hero"><span>ОФИЦИАЛЬНЫЕ АКТЫ · СЕМЬЯ «МАСТЕРА»</span><h1>Документооборот</h1><p>Указы, приказы, распоряжения и постановления. Каждый документ имеет собственную нумерацию и официальный печатный вид.</p><div class="document-hero-stats"><div><b>'+familyDocuments.length+'</b><span>документов в архиве</span></div><div><b>4</b><span>вида документов</span></div></div></div><section class="document-rules-section"><h2>Порядок издания документов</h2><p class="muted">Полномочия распределены по действующим положениям семьи. Документы Совета оформляются только после коллегиального решения и утверждения, когда оно требуется.</p><div class="document-rules-grid">'+guide+'</div></section><div class="document-type-tabs">'+types.map(type=>'<button type="button" data-document-type="'+type+'" class="'+(activeDocumentType===type?"selected":"")+'"><span>'+documentTypeInfo(type).icon+'</span>'+type+' <small>'+familyDocuments.filter(d=>d.document_type===type).length+'</small></button>').join("")+'</div><section class="document-current-info"><div><span>'+info.icon+'</span><div><h2>'+activeDocumentType+'</h2><p>'+esc(info.purpose)+'</p></div></div><small><b>Издаёт:</b> '+esc(info.issuer)+'</small></section>'+(documentNotice?'<p class="form-notice">'+esc(documentNotice)+'</p>':"")+createForm+'<section class="family-document-archive"><div class="family-document-archive-head"><h2>Архив: '+activeDocumentType+'</h2><span>'+items.length+' документов</span></div>'+(cards||'<div class="empty"><b>Документов пока нет</b><p>В этом разделе появятся сохранённые '+activeDocumentType.toLowerCase()+'.</p></div>')+'</section></section>';
}

function decrees(){ return documentsArchivePage(); }

async function refreshCouncilData(){
 if(!adminUser){councilMeetings=[];councilVotes=[];councilGuestRequests=[];councilGuestApprovals=[];councilAttendance=[];councilCandidates=[];return;}
 const rs=await Promise.all([supabase.from("council_meetings").select("*").order("scheduled_at",{ascending:false}),supabase.from("council_votes").select("*"),supabase.from("council_guest_requests").select("*"),supabase.from("council_guest_approvals").select("*"),supabase.from("council_attendance").select("*"),supabase.from("member_roster").select("user_id,nickname,status").eq("status","Одобрена")]);
 councilMeetings=rs[0].data||[];councilVotes=rs[1].data||[];councilGuestRequests=rs[2].data||[];councilGuestApprovals=rs[3].data||[];councilAttendance=rs[4].data||[];councilCandidates=rs[5].data||[];councilNotice=rs.slice(0,5).find(x=>x.error)?.error?.message||"";
}
function councilRole(){const n=String(accountProfile?.nickname||"").toLowerCase();const roster=(data.members||[]).find(m=>!m.vacant&&m.group==="Совет семьи"&&String(m.nickname||"").toLowerCase()===n)?.position;if(roster)return roster;const events=personnelEvents.filter(e=>String(e.target_user_id||"")===String(adminUser?.id||"")).sort((a,b)=>new Date(b.created_at||b.event_date||0)-new Date(a.created_at||a.event_date||0));return events.find(e=>e.to_position||e.from_position)?.to_position||"";}
function councilIds(){const names=new Set((data.members||[]).filter(m=>m.group==="Совет семьи"&&!m.vacant).map(m=>String(m.nickname||"").toLowerCase()));return councilCandidates.filter(a=>names.has(String(a.nickname||"").toLowerCase())).map(a=>a.user_id);}
function councilCanCall(){return !!adminUser&&(isFamilyAdmin||councilRole()==="Председатель Совета"||String(accountProfile?.game_rank||"").includes("[9.5]")||String(accountProfile?.game_rank||"").includes("[10]"));}
function councilStatusLabel(value){
 const labels={planned:"Запланировано",in_progress:"Заседание идёт",voting:"Идёт голосование",completed:"Завершено",pending_approval:"Ожидает утверждения",approved:"Одобрено",rejected:"Отклонено",vetoed:"Наложено вето",suspended:"Приостановлено",cancelled:"Отменено",invited:"Приглашение отправлено",accepted:"Приглашение принято",declined:"Приглашение отклонено"};
 return labels[String(value||"").toLowerCase()]||String(value||"Не указан");
}
function councilDecisionLabel(value){
 const labels={approve:"Согласен",reject:"Отказал",approved:"Утверждено",rejected:"Отклонено",pending:"Ожидает утверждения",not_required:"Не требуется",suspended:"Приостановлено",cancelled:"Отменено"};
 return labels[String(value||"").toLowerCase()]||String(value||"Не указано");
}
function councilBuildMinutes(meeting, finalDecision) {
 const attendees=councilAttendance.filter(x=>x.meeting_id===meeting.id);
 const councilMemberIds=new Set(councilIds());
 const presentCouncil=attendees.filter(x=>x.status==="accepted"&&councilMemberIds.has(x.user_id));
 const activeSeats=data.members.filter(x=>x.group==="Совет семьи"&&!x.vacant).length;
 const quorum=activeSeats>0&&presentCouncil.length>Math.floor(activeSeats/2);
 const personName=id=>{
  if(!id)return "Не указано";
  if(id===adminUser?.id&&accountProfile?.nickname)return accountProfile.nickname;
  return councilCandidates.find(x=>x.user_id===id)?.nickname||"Участник (профиль не найден)";
 };
 const lines=[
  "СЕМЬЯ «МАСТЕРА»",
  "ПРОТОКОЛ ЗАСЕДАНИЯ СОВЕТА СЕМЬИ",
  "",
  "№: СФ-"+new Date(meeting.scheduled_at||Date.now()).toISOString().slice(0,10).replace(/-/g,"")+"-"+String(meeting.id||"").replace(/-/g,"").slice(0,6).toUpperCase(),
  "Тема заседания: "+(meeting.title||"Не указана"),
  "Дата и время заседания: "+(meeting.scheduled_at?new Date(meeting.scheduled_at).toLocaleString("ru-RU"):"Не указаны"),
  "Инициатор созыва: "+personName(meeting.called_by),
  "Протокол сформирован: "+new Date().toLocaleString("ru-RU"),
  "",
  "1. ПРИСУТСТВИЕ И КВОРУМ",
  "Действующих мест Совета по опубликованному составу: "+activeSeats,
  "Подтвердили участие члены Совета: "+presentCouncil.length,
  "Кворум по п. 8 раздела VIII Положения: "+(quorum?"имеется":"не подтверждён"),
  activeSeats>0&&!quorum&&presentCouncil.length<3
   ?"Примечание: при присутствии менее трёх членов Совета возможность принятия решения подлежит отдельному рассмотрению по п. 9 раздела VIII Положения."
   :activeSeats===0?"Примечание: в опубликованном составе не обнаружены действующие места Совета.":""
 ];
 if(attendees.length){
  lines.push("Список приглашённых и отметки об участии:");
  attendees.forEach(x=>lines.push("• "+personName(x.user_id)+" — "+councilStatusLabel(x.status)));
 }else lines.push("Отметки об участии в системе отсутствуют.");
 const agenda=Array.isArray(meeting.agenda)?meeting.agenda:[];
 lines.push("","2. ПОВЕСТКА И РЕЗУЛЬТАТЫ ГОЛОСОВАНИЯ");
 if(!agenda.length)lines.push("Повестка не заполнена.");
 agenda.forEach((q,i)=>{
  const agendaId=String(q?.id??i);
  const title=typeof q==="string"?q:(q?.title||"Вопрос без названия");
  const votes=councilVotes.filter(v=>v.meeting_id===meeting.id&&String(v.agenda_item_id)===agendaId);
  const yes=votes.filter(v=>v.vote==="За").length;
  const no=votes.filter(v=>v.vote==="Против").length;
  const abstain=votes.filter(v=>v.vote==="Воздержался").length;
  const total=yes+no+abstain;
  const outcome=total===0?"Голосование не проводилось":yes>total/2?"Решение принято большинством голосов «За»":"Необходимое большинство голосов «За» не набрано; решение не принято";
  lines.push("",(i+1)+". "+title,"   За: "+yes+" | Против: "+no+" | Воздержались: "+abstain+" | Всего голосов: "+total,"   Итог: "+outcome);
  if(votes.length)votes.forEach(v=>lines.push("   • "+(v.voter_name||personName(v.user_id))+": "+v.vote));
  else lines.push("   Голоса не поступили.");
  const guests=councilGuestRequests.filter(g=>g.meeting_id===meeting.id&&String(g.agenda_item_id)===agendaId);
  if(guests.length){
   lines.push("   Приглашённые лица:");
   guests.forEach(g=>{
    const approvals=councilGuestApprovals.filter(a=>a.request_id===g.id);
    lines.push("   • "+g.guest_name+" — "+councilStatusLabel(g.status)+"; согласий: "+approvals.filter(a=>a.decision==="approve").length+"; отказов: "+approvals.filter(a=>a.decision==="reject").length);
    if(g.reason)lines.push("     Основание приглашения: "+g.reason);
   });
  }
 });
 lines.push("","3. ИТОГОВОЕ РЕШЕНИЕ",finalDecision||meeting.decision||"Итоговое решение не внесено.");
 lines.push("","4. УТВЕРЖДЕНИЕ ГЛАВНЫМ МАСТЕРОМ",councilDecisionLabel(meeting.approval_status||"not_required"));
 if(meeting.approval_note)lines.push("Отметка: "+meeting.approval_note);
 lines.push("","5. СЛУЖЕБНАЯ ОТМЕТКА","Документ сформирован автоматически на основании сведений, сохранённых в электронной системе семьи «Мастера». При обнаружении неточностей протокол подлежит проверке уполномоченным лицом.");
 return lines.filter((line)=>line!==null&&line!==undefined).join("\n");
}
function council(){
 const appointed=data.members.filter(m=>m.group==="Совет семьи"&&!m.vacant),vacant=data.members.filter(m=>m.group==="Совет семьи"&&m.vacant),my=adminUser?.id,member=["Председатель Совета","Член Совета"].includes(councilRole()),call=councilCanCall();
 const tabs=["Состав","Планируемые заседания","Голосования","Завершённые заседания"];let body="";
 if(activeCouncilSection==="Состав"){body="<section class=\"council-intro\"><b>Совет Семьи</b><p>Коллегиальный орган управления. Председатель имеет один голос и не обладает правом единоличного решения.</p></section><h2>Состав Совета</h2><div class=\"cards\">"+appointed.map(m=>"<article class=\"item\"><b>"+esc(m.position)+" "+esc(m.rank||"")+"</b><p>"+esc(m.nickname)+"</p></article>").join("")+"</div>"+vacant.map(m=>"<p>Вакантно: "+esc(m.position)+"</p>").join("");}
 else if(activeCouncilSection==="Планируемые заседания"){
 body=(call?"<form id=\"council-create-form\" class=\"council-form\"><h3>Создать заседание</h3><label>Название<input name=\"title\" required></label><label>Дата и время<input name=\"scheduled_at\" type=\"datetime-local\" required></label><label>Повестка (каждый вопрос с новой строки)<textarea name=\"agenda\" required rows=\"4\"></textarea></label><label>Участники Совета<select name=\"participants\" multiple size=\"4\">"+appointed.map(m=>{const x=councilCandidates.find(a=>String(a.nickname).toLowerCase()===String(m.nickname).toLowerCase());return x?"<option value=\""+x.user_id+"\">"+esc(m.nickname)+"</option>":""}).join("")+"</select></label><p class=\"muted\">Обычное уведомление — не менее чем за 24 часа.</p><button type=\"submit\">Создать заседание</button></form>":"")
 +(councilMeetings.filter(m=>["planned","in_progress"].includes(m.status)).map(m=>"<article class=\"council-record\"><b>"+esc(m.title)+"</b><p>"+esc(new Date(m.scheduled_at).toLocaleString("ru-RU"))+"</p><ol>"+(m.agenda||[]).map(q=>"<li>"+esc(typeof q==="string"?q:q.title)+"</li>").join("")+"</ol><p>Участников: "+(m.participant_ids||[]).length+"</p>"+(my&&(m.participant_ids||[]).includes(my)&&!councilAttendance.some(x=>x.meeting_id===m.id&&x.user_id===my)?"<button data-council-presence=\""+m.id+"\">Подтвердить участие</button>":"")+(councilAttendance.some(x=>x.meeting_id===m.id&&x.user_id===my&&x.status==="invited")?"<button data-council-presence=\""+m.id+"\">Подтвердить участие</button>":"")+(call&&m.status==="planned"?"<button data-council-start=\""+m.id+"\">Начать заседание</button>":"")+(call&&m.status==="in_progress"?"<button data-council-open-voting=\""+m.id+"\">Открыть голосование</button>":"")+(call&&m.status==="planned"?" <button data-council-cancel=\""+m.id+"\">Отменить</button>":"")+"</article>").join("")||"<div class=\"empty\">Заседаний пока нет.</div>");
 } else if(activeCouncilSection==="Голосования"){
 body=councilMeetings.filter(m=>["in_progress","voting","pending_approval"].includes(m.status)).map(m=>"<article class=\"council-record\"><h3>"+esc(m.title)+"</h3>"+(m.agenda||[]).map((q,i)=>{const id=String(q.id??i),label=typeof q==="string"?q:q.title;const vs=councilVotes.filter(v=>v.meeting_id===m.id&&v.agenda_item_id===id);const mine=vs.find(v=>v.user_id===my);const guest=councilGuestRequests.filter(g=>g.meeting_id===m.id&&g.agenda_item_id===id);const guestOk=guest.find(g=>g.guest_user_id===my&&g.status==="approved");const canVote=(member&&councilAttendance.some(x=>x.meeting_id===m.id&&x.user_id===my&&x.status==="accepted"))||!!guestOk;let s="<section class=\"council-question\"><h4>"+esc(label)+"</h4><p>За: "+vs.filter(v=>v.vote==="За").length+" · Против: "+vs.filter(v=>v.vote==="Против").length+" · Воздержались: "+vs.filter(v=>v.vote==="Воздержался").length+"</p>";if(canVote&&m.status==="voting")s+="<form data-council-vote=\""+m.id+"\" data-agenda=\""+esc(id)+"\"><select name=\"vote\"><option "+(mine?.vote==="За"?"selected":"")+" >За</option><option "+(mine?.vote==="Против"?"selected":"")+">Против</option><option "+(mine?.vote==="Воздержался"?"selected":"")+">Воздержался</option></select><button>Подать голос</button></form>";else if(m.status==="in_progress")s+="<p class=\"council-vote-hint\">Заседание начато. Голосование по этому вопросу ещё не открыто.</p>";else if(m.status==="voting"&&!canVote){const myGuest=guest.find(g=>g.guest_user_id===my);const approvals=councilGuestApprovals.filter(a=>myGuest&&a.request_id===myGuest.id);if(myGuest?.status==="invited")s+="<p class=\"council-vote-hint\">Тебе направлено приглашение. Сначала прими его, затем Совет рассмотрит предоставление права голоса.</p>";else if(myGuest?.status==="accepted")s+="<p class=\"council-vote-hint\">Приглашение принято. Право голоса пока не предоставлено: требуется согласие всех присутствующих членов Совета. Согласий: "+approvals.filter(a=>a.decision==="approve").length+".</p>";else s+="<p class=\"council-vote-hint\">Кнопки голосования доступны членам Совета, подтвердившим участие, и приглашённым участникам после единогласного одобрения Совета.</p>";}else if(m.status==="voting"&&canVote&&mine)s+="<p class=\"council-vote-hint\">Твой голос учтён: <b>"+esc(mine.vote)+"</b>. При необходимости его можно изменить до завершения голосования.</p>";
 if(call&&councilAttendance.filter(x=>x.meeting_id===m.id&&x.status==="accepted"&&councilIds().includes(x.user_id)).length<3)s+="<details><summary>Пригласить участника с возможностью получить право голоса</summary><form data-council-guest=\""+m.id+"\" data-agenda=\""+esc(id)+"\"><select name=\"guest\" required><option value=\"\">Выбери участника семьи</option>"+councilCandidates.map(x=>"<option value=\""+x.user_id+"\">"+esc(x.nickname)+"</option>").join("")+"</select><input name=\"reason\" required placeholder=\"Почему его участие необходимо?\"><button>Отправить приглашение</button></form><small>Исключительный случай: менее трёх членов Совета. Приглашённый голосует только по этому вопросу и только с согласия всех присутствующих членов Совета.</small></details>";
 s+=guest.map(g=>{const ap=councilGuestApprovals.filter(x=>x.request_id===g.id),mineAp=ap.find(x=>x.council_user_id===my);let z="<p>Приглашённый: "+esc(g.guest_name)+" · "+esc(councilStatusLabel(g.status))+"</p>";if(g.guest_user_id===my&&g.status==="invited")z+="<button data-guest-response=\""+g.id+"\" data-response=\"accepted\">Принять</button> <button data-guest-response=\""+g.id+"\" data-response=\"declined\">Отклонить</button>";if(member&&g.status==="accepted"&&!mineAp)z+="<button data-guest-approval=\""+g.id+"\" data-decision=\"approve\">Согласен предоставить голос</button> <button data-guest-approval=\""+g.id+"\" data-decision=\"reject\">Отказать</button>";z+="<small>Согласий: "+ap.filter(x=>x.decision==="approve").length+" · Отказов: "+ap.filter(x=>x.decision==="reject").length+"</small>";return z;}).join("");return s+"</section>";}).join("")+(call&&["in_progress","voting"].includes(m.status)?"<form data-council-finish=\""+m.id+"\"><label>Итоговое решение<textarea name=\"decision\" required rows=\"3\"></textarea></label><label><input type=\"checkbox\" name=\"requires_approval\"> Требуется утверждение Главного Мастера</label><button>Завершить заседание</button></form>":"")+"</article>").join("")||"<div class=\"empty\">Открытых голосований нет.</div>";
 const mineInv=councilGuestRequests.filter(g=>g.guest_user_id===my&&g.status==="invited");if(mineInv.length)body="<h3>Приглашения на голосование</h3>"+mineInv.map(g=>"<article class=\"council-record\"><p>"+esc(g.reason)+"</p><button data-guest-response=\""+g.id+"\" data-response=\"accepted\">Принять</button> <button data-guest-response=\""+g.id+"\" data-response=\"declined\">Отклонить</button></article>").join("")+body;
 if(adminUser&&String(accountProfile?.game_rank||"").includes("[10]"))body+=councilMeetings.filter(m=>m.status==="pending_approval").map(m=>"<article class=\"council-record\"><b>На утверждение: "+esc(m.title)+"</b><p>"+esc(m.decision)+"</p><button data-council-approval=\""+m.id+"\" data-status=\"approved\">Утвердить</button><button data-council-approval=\""+m.id+"\" data-status=\"rejected\">Отклонить</button><button data-council-approval=\""+m.id+"\" data-status=\"suspended\">Приостановить</button></article>").join("");
 } else {body=councilMeetings.filter(m=>["completed","approved","rejected","vetoed","suspended","cancelled"].includes(m.status)).map(m=>{const opened=expandedCouncilProtocolId===m.id;const minutes=m.minutes||"";return "<article class=\"council-record council-archive-record\"><div class=\"council-archive-head\"><b>"+esc(m.title)+"</b><span class=\"council-status\">"+esc(councilStatusLabel(m.status))+"</span></div><p>"+esc(m.scheduled_at?new Date(m.scheduled_at).toLocaleString("ru-RU"):"Дата не указана")+"</p><p><b>Итоговое решение:</b> "+esc(m.decision||"Не указано")+"</p><p><b>Утверждение:</b> "+esc(councilDecisionLabel(m.approval_status||"not_required"))+"</p>"+(minutes?"<details class=\"council-protocol\" "+(opened?"open":"")+"><summary>Открыть протокол заседания</summary><pre class=\"council-protocol-paper\">"+esc(minutes)+"</pre><button type=\"button\" data-council-protocol-download=\""+m.id+"\">Скачать протокол (.txt)</button><button type=\"button\" data-council-protocol-print>Печать</button></details>":"<p class=\"council-vote-hint\">Протокол не сформирован. Для завершённых после обновления заседаний он будет создаваться автоматически.</p>")+"</article>";}).join("")||"<div class=\"empty\">Архив пока пуст.</div>";}
 return "<h1>Совет Семьи</h1><p class=\"muted\">Заседания, повестка, голосования, приглашения и архив решений.</p>"+(councilNotice?"<p class=\"notice\">"+esc(councilNotice)+"</p>":"")+(adminUser?"<p class=\"muted\">Твой статус: "+esc(councilRole()||"участник семьи")+"</p>":"<p class=\"notice\">Войди в аккаунт для участия в работе Совета.</p>")+"<div class=\"council-tabs\">"+tabs.map(n=>"<button data-council-section=\""+n+"\" class=\""+(activeCouncilSection===n?"selected":"")+"\">"+n+"</button>").join("")+"</div><section class=\"council-content\">"+body+"</section>";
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
    8: "Мастер Наставник", 8.5: "Советник Семьи", 9: "Ранг",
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
  const sections = ["Подать заявку", "Мои заявки", "История повышений", ...(isFamilyAdmin || seniorStaffRank() >= 9.5 ? ["Кадровые решения"] : [])];
  const criteriaView = c => {
    if (!c || typeof c !== "object") return "";
    const tasks = Array.isArray(c.tasks) ? c.tasks : [];
    return '<div class="rank-criteria-summary"><b>Отмеченные требования</b>' + (tasks.length ? '<ul>' + tasks.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul>' : '<p>Основные требования не отмечены.</p>') + (c.alternative ? '<p><b>Альтернативный вариант:</b> ' + esc(c.alternative) + '</p>' : '') + (c.bonus ? '<p><b>Бонус:</b> ' + esc(c.bonus) + '</p>' : '') + (c.evidence ? '<p><b>Подтверждение:</b> ' + esc(c.evidence) + '</p>' : '') + '</div>';
  };
  const requestCard = r => '<article class="rank-request-card"><div class="rank-request-top"><b>' + esc(r.nickname) + '</b><span class="application-status">' + esc(r.status) + '</span></div><div class="rank-transition"><strong>' + esc(rankDisplay(r.current_rank)) + '</strong><span>→</span><strong>' + esc(rankDisplay(r.requested_rank)) + '</strong></div>' + criteriaView(r.criteria) + '<p>' + esc(r.reason) + '</p><small>Подано: ' + new Date(r.created_at).toLocaleString("ru-RU") + '</small>' + (r.admin_note ? '<div class="rank-admin-note"><b>Комментарий руководства</b><p>' + esc(r.admin_note) + '</p></div>' : "") + '</article>';
  let content = "";
  if (activeRankSection === "Кадровые решения" && (isFamilyAdmin || seniorStaffRank() >= 9.5)) { content = personnelManagement(); }
   else if (activeRankSection === "Подать заявку") {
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
  return '<section class="account-card"><div class="account-kicker">ЛИЧНЫЙ КАБИНЕТ</div><h2>Вход в систему</h2><p>Войди или создай аккаунт по игровому никнейму. Доступ к порталу откроется после одобрения заявки.</p>' +
    '<form id="member-login-form" class="family-form"><label>Игровой никнейм<input name="nickname" type="text" autocomplete="username" required minlength="2" maxlength="40"></label><label>Пароль<input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128"></label><button class="apply-button" type="submit">Войти</button></form>' +
    '<div class="account-or">Ещё нет аккаунта?</div><form id="member-signup-form" class="family-form"><label>Игровой никнейм<input name="nickname" type="text" autocomplete="username" required minlength="2" maxlength="40"></label><label>Пароль<input name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="128"></label><small class="muted">Пароль должен содержать не менее 8 символов. Электронная почта не требуется.</small><button class="secondary-button" type="submit">Создать аккаунт</button></form><p class="form-notice">' + esc(memberAuthNotice) + '</p></section>';
}
function registration() {
  if (!adminUser) return '<h1>Регистрация</h1><p class="muted">Создай личный аккаунт или войди, если уже зарегистрирован.</p>' + accountAuth();
  const p = accountProfile || {};
  const latest = myApplications[0];
  const locked = latest && (latest.status === "На рассмотрении" || latest.status === "Одобрена");
  return '<h1>Регистрация в семье</h1><p class="muted">Заполни данные и отправь одну заявку. Telegram не требуется.</p>' +
    '<section class="account-card"><div class="account-kicker">ТВОЙ АККАУНТ</div><p>' + esc(p.nickname || adminUser.user_metadata?.nickname || "Аккаунт по игровому никнейму") + '</p>' +
    (locked ? '<div class="profile-row"><span>Статус заявки</span><b>' + esc(latest.status) + '</b></div><p class="muted">' + (latest.status === "Одобрена" ? 'Твоя заявка уже одобрена руководством.' : 'Заявка уже отправлена и ожидает решения руководства.') + '</p><button class="secondary-button" type="button" data-profile-edit-toggle>' + (profileEditOpen ? "Скрыть редактирование" : "Изменить личные данные") + '</button>' + (profileEditOpen ? '<form id="member-profile-edit" class="family-form"><label>Игровой никнейм<input name="nickname" required minlength="2" maxlength="40" value="' + esc(p.nickname || latest.nickname || "") + '" /></label><label>Telegram (необязательно)<input name="telegram" maxlength="80" value="' + esc(p.telegram && p.telegram !== "Не указан" ? p.telegram : "") + '" placeholder="@username" /></label><p class="muted">Игровой ранг изменяется только руководством.</p><button class="apply-button" type="submit">Сохранить изменения</button></form>' : "") :
    '<form id="member-application-form" class="family-form">' +
    '<label>Игровой никнейм<input name="nickname" required minlength="2" maxlength="40" value="' + esc(p.nickname || '') + '" placeholder="Например, Ярик Мастер"></label>' +
    '<label>Текущий игровой ранг<select name="game_rank" required><option value="" disabled ' + (!p.game_rank ? 'selected' : '') + '>Выбери ранг</option>' + [1, 2, 3, 4, 5, 6].map(rank => '<option value="' + rank + '" ' + (String(p.game_rank || '').replace(/[^0-9]/g, '') === String(rank) ? 'selected' : '') + '>' + rank + '</option>').join('') + '</select></label>' +
    '<label>Дополнительная информация<textarea name="message" rows="3" maxlength="1000" placeholder="Необязательно"></textarea></label>' +
    '<button class="apply-button" type="submit">Сохранить данные и отправить заявку</button></form>') +
    '<p class="form-notice">' + esc(applicationNotice) + '</p></section>';
}
function profilePage() {
  if (!adminUser) return '<h1>Мой профиль</h1><p class="muted">Войди в личный кабинет, чтобы посмотреть свою карточку.</p>' + accountAuth();
  const p = accountProfile || {};
  const latest = myApplications[0];
  const nickname = String(p.nickname || "");
  const myAwards = seniorDistinctionAwards.filter(a => a.target_user_id === adminUser.id || (!a.target_user_id && String(a.target_nickname || "").toLowerCase() === nickname.toLowerCase()));
  const myActions = disciplinaryActions.filter(a => a.target_user_id === adminUser.id || (!a.target_user_id && String(a.target_nickname || "").toLowerCase() === nickname.toLowerCase()));
  const activeWarnings = myActions.filter(a => a.sanction_type === "Предупреждение" && a.status === "Действует").length;
  const awardRows = myAwards.length ? myAwards.map(a => '<article class="account-history-item"><div><b>' + esc(a.award_name || "Награда") + '</b><span class="account-history-status ' + (a.status === "Выдана" ? "positive" : "neutral") + '">' + esc(a.status || "Выдана") + '</span></div>' + (a.award_description ? '<p>' + esc(a.award_description) + '</p>' : '') + '<small>' + esc(a.issued_by_nickname || "Руководство") + ' · ' + esc(disciplineDate(a.issued_at)) + '</small>' + (a.status === "Снята" && a.removal_reason ? '<p>Причина снятия: ' + esc(a.removal_reason) + '</p>' : '') + '</article>').join("") : '<p class="muted">Наград пока нет. Полученные награды будут отображаться здесь.</p>';
  const actionRows = myActions.length ? myActions.map(a => '<article class="account-history-item"><div><b>' + esc(a.sanction_type === "ЧС" ? "Чёрный список · " + (a.blacklist_scope || "") : a.sanction_type || "Взыскание") + '</b><span class="account-history-status ' + (a.status === "Действует" ? "warning" : "neutral") + '">' + esc(a.status || "Статус не указан") + '</span></div><p>' + esc(a.reason || "Основание не указано") + '</p><small>' + esc(a.issued_by_nickname || "Руководство") + ' · ' + esc(disciplineDate(a.issued_at)) + '</small>' + (a.removal_reason ? '<p>Отметка: ' + esc(a.removal_reason) + '</p>' : '') + '</article>').join("") : '<p class="muted">Взысканий нет. Если руководство зарегистрирует взыскание, оно появится в этом разделе.</p>';
  const accountId = 'MF-' + String(adminUser.id || '').replace(/-/g, '').slice(0, 12).toUpperCase();
  return '<h1>Мой профиль</h1><section class="account-card profile-account"><div class="profile-avatar">' + esc((p.nickname || '?').slice(0,1).toUpperCase()) + '</div><h2>' + esc(p.nickname || 'Новый участник') + '</h2>' +
    '<div class="profile-row"><span>Игровой ранг</span><b>' + esc(p.game_rank ? rankDisplay(p.game_rank) : 'Не указан') + '</b></div><div class="profile-row"><span>Заявка</span><b>' + esc(latest ? latest.status : 'Не подавалась') + '</b></div><div class="profile-row profile-account-id"><span>ID аккаунта</span><b title="Постоянный идентификатор аккаунта">' + esc(accountId) + '</b></div>' +
    (latest && latest.decision_note ? '<p class="form-notice">' + esc(latest.decision_note) + '</p>' : '') +
    '<section class="account-history-section"><div class="account-history-heading"><span class="account-history-icon">✦</span><div><h3>Мои награды</h3><small>Всего записей: ' + myAwards.length + '</small></div></div>' + awardRows + '</section>' +
    '<section class="account-history-section"><div class="account-history-heading"><span class="account-history-icon">⚑</span><div><h3>Мои наказания</h3><small>Взысканий: ' + myActions.length + ' · Активных предупреждений: ' + activeWarnings + '</small></div></div>' + actionRows + '</section>' +
    '<button class="secondary-button" type="button" data-edit-profile>Изменить данные</button><button class="secondary-button" type="button" data-account-signout>Выйти из аккаунта</button></section><p class="muted">Должность и статус участника отображаются после решения руководства.</p>';
}
function adminPage() { return isFamilyAdmin ? '<h1>Панель руководства</h1>' + adminPanel() : '<h1>Панель руководства</h1><div class="empty">Этот раздел доступен только руководству семьи.</div>'; }


function canManageSupport(){return !!adminUser&&(isFamilyAdmin||seniorStaffRank()>=9.5);}
async function refreshSupportRequests(){
 if(!adminUser){supportRequests=[];return;}
 const r=await supabase.from("site_support_requests").select("*").order("created_at",{ascending:false}).limit(150);
 if(r.error){supportNotice="Не удалось загрузить обращения: "+r.error.message;return;}
 supportRequests=r.data||[];
}
function supportPage(){
 if(!adminUser)return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>ПОМОЩЬ И ОБРАТНАЯ СВЯЗЬ</span><h1>Техническая поддержка</h1><p>Сообщи об ошибке, предложи улучшение или задай вопрос по работе сайта.</p></div><section class="senior-meeting-create"><p>Чтобы отправить обращение и отслеживать ответ, сначала войди в личный аккаунт.</p>'+accountAuth()+'</section></section>';
 const nickname=accountProfile?.nickname||myApplications.find(x=>x.status==="Одобрена")?.nickname||"Участник";
 const card=x=>'<article class="rank-request-card support-request-card"><div class="rank-request-top"><b>'+esc(x.request_type)+'</b><span class="application-status">'+esc(x.status)+'</span></div><p><b>От:</b> '+esc(x.nickname||"Участник")+' · <b>Раздел:</b> '+esc(x.page_name||"Не указан")+' · <b>Дата:</b> '+esc(new Date(x.created_at).toLocaleString("ru-RU"))+'</p><p class="support-request-text">'+esc(x.description).replace(/\n/g,"<br>")+'</p>'+(x.attachment_url?'<p><a href="'+esc(x.attachment_url)+'" target="_blank" rel="noopener noreferrer">Открыть скриншот / вложение ↗</a></p>':"")+(x.admin_reply?'<div class="support-admin-reply"><b>Ответ поддержки</b><p>'+esc(x.admin_reply).replace(/\n/g,"<br>")+'</p></div>':"")+(canManageSupport()&&!["Решено","Закрыто"].includes(x.status)?'<form class="family-form support-review-form" data-support-update="'+esc(x.id)+'"><label>Ответ пользователю<textarea name="admin_reply" rows="3" maxlength="2000">'+esc(x.admin_reply||"")+'</textarea></label><div class="support-actions"><button class="apply-button" type="submit">Сохранить ответ</button><button class="secondary-button" type="button" data-support-resolve="'+esc(x.id)+'">Решено</button><button class="secondary-button" type="button" data-support-close="'+esc(x.id)+'">Закрыть</button></div></form>':(["Решено","Закрыто"].includes(x.status)?'<p class="support-closed-note">Обращение отмечено как решённое или закрыто. Редактирование недоступно.</p>':""))+'</article>';
 const own=supportRequests.filter(x=>x.user_id===adminUser.id);
 const list=canManageSupport()?supportRequests:own;
 const groups=["Новое","В работе","Решено","Закрыто"];
 const grouped=groups.map((status,index)=>{const items=list.filter(x=>x.status===status);return '<details class="support-status-group" '+(index===0&&items.length?'open':'')+'><summary><span>'+status+'</span><b>'+items.length+'</b></summary><div class="support-request-list">'+(items.map(card).join("")||'<p class="muted">Обращений нет.</p>')+'</div></details>';}).join("");
 return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>ПОМОЩЬ И ОБРАТНАЯ СВЯЗЬ</span><h1>Техническая поддержка</h1><p>Сообщи об ошибке, предложи улучшение или задай вопрос по работе сайта.</p></div>'+(supportNotice?'<p class="form-notice">'+esc(supportNotice)+'</p>':"")+'<section class="senior-meeting-create"><h2>Оставить обращение</h2><p>Опиши, что произошло, на какой странице и что ты ожидал увидеть. Если ошибка повторяется, приложи ссылку на скриншот.</p><form class="family-form" data-support-form><label>Тип обращения<select name="request_type" required><option value="Ошибка на сайте">Сообщить об ошибке</option><option value="Предложение">Предложение по улучшению</option><option value="Вопрос">Вопрос по работе сайта</option></select></label><label>Раздел сайта<select name="page_name"><option value="">Не знаю / другой раздел</option><option>Главная</option><option>Состав</option><option>Совет</option><option>Документооборот</option><option>Положения</option><option>Взыскания</option><option>Регистрация и профиль</option><option>Кадровая система</option><option>Помощник по сайту</option><option>Кабинет Старшего состава</option><option>Другое</option></select></label><label>Описание<textarea name="description" rows="5" required minlength="10" maxlength="3000" placeholder="Например: при открытии личной карточки кнопка не реагирует. Происходит на телефоне после нажатия..."></textarea></label><label>Ссылка на скриншот (необязательно)<input type="url" name="attachment_url" maxlength="500" placeholder="https://..."></label><p class="muted">Обращение будет отправлено от имени: <b>'+esc(nickname)+'</b>.</p><button class="apply-button" type="submit">Отправить обращение</button></form></section><section class="senior-meeting-create"><h2>'+(canManageSupport()?"Все обращения":"Мои обращения")+' · '+list.length+'</h2><button class="secondary-button" type="button" data-support-refresh>Обновить список</button>'+grouped+'</section></section>';
}

function siteHelperPage(){
 const tabs='<div class="senior-section-tabs"><button type="button" class="'+(activeHelperSection==="senior"?"selected":"")+'" data-helper-section="senior">Старший состав</button><button type="button" class="'+(activeHelperSection==="members"?"selected":"")+'" data-helper-section="members">Члены семьи</button><button type="button" class="'+(activeHelperSection==="special"?"selected":"")+'" data-helper-section="special">Специализированные должности</button></div>';
 let content="";
 if(activeHelperSection==="senior"){
  content=seniorGuidePage()+'<section class="senior-meeting-create"><p class="muted">Рабочий кабинет доступен действующим участникам Старшего состава с 7 ранга.</p></section>';
 }else if(activeHelperSection==="members"){
  content='<section class="senior-meeting-create"><h2>Помощь членам семьи</h2><p>Основные возможности сайта и порядок работы с личным аккаунтом.</p></section><details class="senior-registry-group" open><summary>Регистрация и заявка</summary><ul><li>Открой «Регистрация» в меню сайта, создай аккаунт и заполни данные игрового персонажа.</li><li>Проверь никнейм и игровой ранг перед отправкой заявки. Дополнительную информацию указывай по делу.</li><li>После отправки следи за статусом заявки в личном профиле и проверяй уведомления.</li></ul></details><details class="senior-registry-group"><summary>Личный профиль</summary><ul><li>В меню открой «Мой профиль»: там отображаются данные аккаунта, игровой ранг и статус последней заявки.</li><li>Если изменились данные, воспользуйся кнопкой изменения профиля и отправь актуальную информацию.</li><li>Не передавай пароль и не используй чужой аккаунт.</li></ul></details><details class="senior-registry-group"><summary>Разделы сайта</summary><ul><li>«Состав» — список участников и руководство семьи.</li><li>«Совет» — информация о Совете Семьи и его заседаниях.</li><li>«Документооборот» — официальные указы, приказы, распоряжения и постановления.</li><li>«Документы» — правила и положения семьи. Перед обращением к руководству сначала проверь соответствующий документ.</li><li>«Взыскания» — реестр дисциплинарных решений и доступные участнику сведения.</li></ul></details><details class="senior-registry-group"><summary>Кадровая система</summary><ul><li>Открой в меню «Кадровая система», чтобы ознакомиться с порядком повышения и подать заявку, если ты соответствуешь требованиям.</li><li>Выбирай целевой ранг и внимательно отмечай выполненные требования.</li><li>Отправленная заявка рассматривается руководством. Не отправляй повторную заявку, пока предыдущая находится на рассмотрении.</li></ul></details><section class="senior-meeting-create"><h2>Если что-то не работает</h2><ul><li>Обнови страницу и проверь, сохранилось ли действие.</li><li>Не отправляй повторно одну и ту же заявку, пока не проверил её статус.</li><li>Если ошибка повторяется, сделай скриншот и обратись к руководству семьи.</li></ul></section>';
 }else{
  content='<section class="senior-meeting-create"><h2>Помощь по специализированным должностям</h2><p>Эти должности являются отдельными функциональными направлениями и не входят в Старший состав. Ниже — практические ориентиры по работе; они не заменяют утверждённые правила и поручения руководства.</p></section><details class="senior-registry-group" open><summary>Медиа-менеджер семьи</summary><ul><li>Готовь материалы о жизни семьи: новости, публикации, фото и другие согласованные материалы.</li><li>Перед публикацией проверяй факты, оформление и отсутствие личной или закрытой информации.</li><li>Согласовывай официальные заявления и спорные публикации с руководством. Не выдавай личное мнение за официальную позицию семьи.</li></ul></details><details class="senior-registry-group"><summary>Модератор ВК</summary><ul><li>Следи за порядком в официальном сообществе и комментариях.</li><li>Рассматривай обращения пользователей спокойно и по действующим правилам площадки и семьи.</li><li>Не придумывай собственные санкции и не удаляй материалы без основания. Спорные случаи передавай руководству.</li></ul></details><details class="senior-registry-group"><summary>Модератор Discord</summary><ul><li>Поддерживай порядок на сервере и помогай участникам с навигацией по каналам.</li><li>Реагируй на нарушения в рамках выданных полномочий и действующих правил.</li><li>При серьёзных или спорных ситуациях сохраняй контекст и передавай вопрос руководству; не расширяй полномочия самостоятельно.</li></ul></details><details class="senior-registry-group"><summary>Вербовщик</summary><ul><li>Рассказывай кандидатам о семье, её правилах, требованиях и порядке вступления.</li><li>Помогай заполнить заявку и объясняй, где посмотреть её статус.</li><li>Не обещай вступление, повышение или особые условия до решения уполномоченного руководства.</li><li>Общайся корректно и не скрывай от кандидатов действующие требования семьи.</li></ul></details><section class="senior-meeting-create"><h2>Общее для всех специализированных должностей</h2><ul><li>Выполняй обязанности добросовестно и в пределах назначенной должности.</li><li>Не устанавливай новые правила и не применяй меры, которые не утверждены руководством.</li><li>Если поручение непонятно или выходит за пределы полномочий, сначала уточни его у руководства.</li></ul></section>';
 }
 return '<section class="senior-staff-page"><div class="senior-staff-hero"><span>ЦЕНТР ПОДСКАЗОК</span><h1>Помощник по сайту</h1><p>Инструкции для разных категорий участников семьи «Мастера».</p></div>'+tabs+content+'</section>';
}

function hasSiteAccess() {
  return !!adminUser && (isFamilyAdmin || myApplications.some(application => application.status === "Одобрена"));
}

function render() {
  const pages = { home, members, events: familyEventsPage, council, decrees, documents: documentsPage, discipline: disciplineRegistryPage, registration, profile: profilePage, admin: adminPage, ranks: rankSystem, notifications: notificationsPage, "senior-staff": seniorMeetingsPage, "site-helper": siteHelperPage, "support": supportPage };
  const siteAccess = hasSiteAccess();
  root.innerHTML = `
    <div class="app">
      <div class="snowfall" aria-hidden="true"></div>
      <header><div class="logo">М</div><div class="brand-title"><small>ОФИЦИАЛЬНАЯ СИСТЕМА</small><b>Семья Мастера</b></div><div class="header-actions">${adminUser ? '<button class="notification-bell" type="button" data-notifications-open aria-label="Центр уведомлений">🔔' + (notifications.some(n => !n.is_read) ? '<i>' + notifications.filter(n => !n.is_read).length + '</i>' : '') + '</button>' : ""}<label class="theme-picker" aria-label="Выбор оформления"><span>Тема</span><select data-theme-select aria-label="Выбрать тему"><option value="classic" ${siteTheme === "classic" ? "selected" : ""}>☀ Обычная</option><option value="winter" ${siteTheme === "winter" ? "selected" : ""}>❄ Новогодняя</option><option value="special" ${siteTheme === "special" ? "selected" : ""}>✦ Особенная</option></select></label>${siteAccess ? '<button class="menu-button" data-menu-toggle aria-label="Открыть меню" aria-expanded="' + menuOpen + '"><span></span><span></span><span></span></button>' : ""}</div></header>
      ${siteAccess && menuOpen ? `<div class="site-menu-backdrop" data-menu-backdrop><section class="site-menu" role="dialog" aria-label="Меню сайта"><div class="site-menu-head"><b>Меню</b><button type="button" data-menu-close>×</button></div><button data-menu-page="registration"><span>＋</span><span><b>Регистрация</b><small>Создать аккаунт и подать заявку</small></span></button><button data-menu-page="profile"><span>♙</span><span><b>Мой профиль</b><small>Личная карточка участника</small></span></button><button data-menu-page="events"><span>✦</span><span><b>Мероприятия</b><small>События семьи и запись на участие</small></span></button>${adminUser ? '<button data-menu-page="notifications"><span>🔔</span><span><b>Уведомления' + (notifications.some(n => !n.is_read) ? ' · ' + notifications.filter(n => !n.is_read).length : '') + '</b><small>Решения и события аккаунта</small></span></button>' : ""}<button data-menu-page="support"><span>✉</span><span><b>Техническая поддержка</b><small>Сообщить об ошибке или задать вопрос</small></span></button><button data-menu-page="ranks"><span>↗</span><span><b>Кадровая система</b><small>Повышение рангов и история</small></span></button><div class="site-menu-helper"><button type="button" data-helper-menu-toggle aria-expanded="${helperMenuOpen}"><span>❔</span><span><b>Помощник по сайту</b><small>Инструкции для всех категорий</small></span><span class="helper-chevron">${helperMenuOpen?"−":"＋"}</span></button>${helperMenuOpen ? `<div class="site-menu-helper-items"><button type="button" data-helper-menu-section="senior">Старший состав</button><button type="button" data-helper-menu-section="members">Члены семьи</button><button type="button" data-helper-menu-section="special">Специализированные должности</button></div>` : ""}</div><button data-menu-page="senior-staff"><span>♜</span><span><b>Старший состав</b><small>Рабочий кабинет · доступ с 7 ранга</small></span></button></section></div>` : ""}
      <main>${siteAccess ? pages[active]() : '<section class="access-gate"><span>ЗАКРЫТЫЙ ПОРТАЛ</span><h1>Доступ только участникам семьи</h1><p>Разделы сайта открываются после одобрения заявки руководством. Создай аккаунт, отправь заявку и дождись решения.</p></section>' + registration()}${!siteAccess && adminUser ? '<button class="secondary-button access-signout" type="button" data-account-signout>Выйти из аккаунта</button>' : ""}${loadError ? '<p class="notice">Не удалось загрузить защищённые данные сайта. Обнови страницу или обратись в поддержку.</p>' : ""}</main>
      ${siteAccess ? '<nav>' + tabs.map(([id,label,icon]) => '<button data-tab="' + id + '" class="' + (active===id?"selected":"") + '"><span>' + icon + '</span>' + label + '</button>').join("") + '</nav>' : ""}
      <footer>Проект семьи «Мастера» · GitHub Pages</footer>
    </div>`;


  root.querySelectorAll("[data-event-filter]").forEach(button=>button.addEventListener("click",()=>{activeEventFilter=button.dataset.eventFilter;render();}));
  root.querySelector("[data-event-proposal-form]")?.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!eventCanPropose())return;
    const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),start=new Date(v.starts_at);
    if(Number.isNaN(start.getTime())||start.getTime()<=Date.now()){eventNotice="Выбери будущую дату и время мероприятия.";render();return;}
    const result=await supabase.from("family_event_proposals").insert({
      title:String(v.title||"").trim(),description:String(v.description||"").trim(),prize_fund:String(v.prize_fund||"").trim()||null,
      starts_at:start.toISOString(),location:String(v.location||"").trim(),event_format:v.event_format,
      max_participants:v.max_participants?Number(v.max_participants):null,proposed_by:adminUser.id,proposed_by_nickname:accountProfile?.nickname||"Участник"
    }).select("id").single();
    if(result.error)eventNotice="Не удалось отправить предложение: "+result.error.message;
    else eventNotice="Предложение отправлено руководству на рассмотрение.";
    await refreshFamilyEvents();render();
  });
  root.querySelector("[data-event-create-form]")?.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!eventCanManage())return;
    const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),start=new Date(v.starts_at);
    if(Number.isNaN(start.getTime())||start.getTime()<=Date.now()){eventNotice="Выбери будущую дату и время мероприятия.";render();return;}
    const result=await supabase.from("family_events").insert({
      title:String(v.title||"").trim(),description:String(v.description||"").trim(),prize_fund:String(v.prize_fund||"").trim()||null,
      starts_at:start.toISOString(),location:String(v.location||"").trim(),event_format:v.event_format,
      max_participants:v.max_participants?Number(v.max_participants):null,created_by:adminUser.id,
      created_by_nickname:accountProfile?.nickname||"Руководство"
    }).select("event_number").single();
    if(result.error)eventNotice="Не удалось создать мероприятие: "+result.error.message;
    else eventNotice="Мероприятие №"+result.data.event_number+" опубликовано.";
    await refreshFamilyEvents();render();
  });
  root.querySelectorAll("[data-event-proposal-approve]").forEach(button=>button.addEventListener("click",async()=>{
    if(!eventCanManage())return;
    const proposal=familyEventProposals.find(x=>x.id===button.dataset.eventProposalApprove);if(!proposal)return;
    if(new Date(proposal.starts_at).getTime()<=Date.now()){eventNotice="Дата из предложения уже прошла. Попроси автора подать предложение с новой датой.";render();return;}
    const existing=await supabase.from("family_events").select("id,event_number").eq("source_proposal_id",proposal.id).maybeSingle();
    let created=existing.data;
    if(!created){
      const inserted=await supabase.from("family_events").insert({
        title:proposal.title,description:proposal.description,prize_fund:proposal.prize_fund,starts_at:proposal.starts_at,
        location:proposal.location,event_format:proposal.event_format,max_participants:proposal.max_participants,
        created_by:adminUser.id,created_by_nickname:accountProfile?.nickname||"Руководство",source_proposal_id:proposal.id
      }).select("id,event_number").single();
      if(inserted.error){eventNotice="Не удалось опубликовать предложение: "+inserted.error.message;render();return;}
      created=inserted.data;
    }
    const updated=await supabase.from("family_event_proposals").update({
      status:"Одобрено",reviewer_id:adminUser.id,reviewer_nickname:accountProfile?.nickname||"Руководство",
      reviewer_note:"Мероприятие опубликовано под №"+created.event_number,reviewed_at:new Date().toISOString()
    }).eq("id",proposal.id).eq("status","На рассмотрении").select("id").maybeSingle();
    eventNotice=updated.error?"Мероприятие №"+created.event_number+" опубликовано, но статус предложения не обновлён: "+updated.error.message:"Предложение одобрено. Опубликовано мероприятие №"+created.event_number+".";
    await refreshFamilyEvents();render();
  }));
  root.querySelectorAll("[data-event-proposal-reject]").forEach(button=>button.addEventListener("click",async()=>{
    if(!eventCanManage())return;
    const proposal=familyEventProposals.find(x=>x.id===button.dataset.eventProposalReject);if(!proposal)return;
    const note=window.prompt("Причина отклонения предложения (необязательно):","")||"";
    const result=await supabase.from("family_event_proposals").update({
      status:"Отклонено",reviewer_id:adminUser.id,reviewer_nickname:accountProfile?.nickname||"Руководство",
      reviewer_note:note.trim(),reviewed_at:new Date().toISOString()
    }).eq("id",proposal.id).eq("status","На рассмотрении").select("id").maybeSingle();
    eventNotice=result.error?"Не удалось отклонить предложение: "+result.error.message:"Предложение отклонено.";
    await refreshFamilyEvents();render();
  }));
  root.querySelectorAll("[data-event-join]").forEach(button=>button.addEventListener("click",async()=>{
    if(!eventCanPropose()||!adminUser)return;
    const result=await supabase.from("family_event_participants").insert({event_id:button.dataset.eventJoin,user_id:adminUser.id,nickname:accountProfile?.nickname||"Участник"});
    eventNotice=result.error?"Не удалось записаться: "+(result.error.code==="23505"?"ты уже записан на это мероприятие.":result.error.message):"Ты записан на мероприятие.";
    await refreshFamilyEvents();render();
  }));
  root.querySelectorAll("[data-event-leave]").forEach(button=>button.addEventListener("click",async()=>{
    if(!adminUser)return;
    const result=await supabase.from("family_event_participants").delete().eq("event_id",button.dataset.eventLeave).eq("user_id",adminUser.id);
    eventNotice=result.error?"Не удалось отменить запись: "+result.error.message:"Запись на мероприятие отменена.";
    await refreshFamilyEvents();render();
  }));
  root.querySelectorAll("[data-event-toggle]").forEach(button=>button.addEventListener("click",async()=>{
    if(!eventCanManage())return;
    const item=familyEvents.find(x=>x.id===button.dataset.eventToggle);if(!item)return;
    const result=await supabase.from("family_events").update({registration_open:!item.registration_open,updated_at:new Date().toISOString()}).eq("id",item.id);
    eventNotice=result.error?"Не удалось изменить запись: "+result.error.message:item.registration_open?"Регистрация закрыта.":"Регистрация открыта.";
    await refreshFamilyEvents();render();
  }));
  root.querySelectorAll("[data-event-finish],[data-event-cancel]").forEach(button=>button.addEventListener("click",async()=>{
    if(!eventCanManage())return;
    const id=button.dataset.eventFinish||button.dataset.eventCancel,status=button.dataset.eventFinish?"Завершено":"Отменено";
    if(!window.confirm(status==="Завершено"?"Завершить это мероприятие?":"Отменить это мероприятие?"))return;
    const result=await supabase.from("family_events").update({status,registration_open:false,updated_at:new Date().toISOString()}).eq("id",id);
    eventNotice=result.error?"Не удалось изменить статус: "+result.error.message:"Статус мероприятия изменён: "+status+".";
    await refreshFamilyEvents();render();
  }));

  root.querySelectorAll("[data-document-type]").forEach(button=>button.addEventListener("click",()=>{activeDocumentType=button.dataset.documentType;render();}));
  root.querySelector("[data-family-document-form]")?.addEventListener("submit",async event=>{
   event.preventDefault();
   if(!documentCanCreate(activeDocumentType))return;
   const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries());
   if(activeDocumentType==="Постановление"&&(!v.council_meeting_id||councilRole()!=="Председатель Совета")){documentNotice="Постановление оформляет только Председатель Совета после утверждения решения Главным Мастером.";render();return;}
   if(activeDocumentType==="Распоряжение"&&seniorStaffRank()<9.5&&councilRole()==="Председатель Совета"&&!v.council_meeting_id){documentNotice="Для оформления решения Совета выбери утверждённое заседание.";render();return;}
   const result=await supabase.rpc("create_family_document",{p_document_type:activeDocumentType,p_document_date:v.document_date,p_title:String(v.title||"").trim(),p_basis:String(v.basis||"").trim(),p_body:String(v.body||"").trim(),p_scope:v.scope,p_signer_nickname:accountProfile?.nickname||"Главный Мастер",p_signer_rank:(data.members||[]).find(m=>!m.vacant&&String(m.nickname||"").toLowerCase()===String(accountProfile?.nickname||"").toLowerCase())?.position||accountProfile?.game_rank||"Главный Мастер",p_creator_nickname:accountProfile?.nickname||"Руководство",p_council_meeting_id:v.council_meeting_id||null});
   if(result.error){documentNotice="Не удалось сохранить документ: "+result.error.message;render();return;}
   documentNotice=activeDocumentType+" №"+(result.data?.document_number||"") +" успешно сохранён.";
   await refreshFamilyDocuments();
   await writeAdminLog("Создание документа: "+activeDocumentType,null,accountProfile?.nickname||"Руководство",{document_number:result.data?.document_number,title:v.title,scope:v.scope});
   render();
  });
  root.querySelectorAll("[data-document-print]").forEach(button=>button.addEventListener("click",()=>{
   const doc=familyDocuments.find(d=>d.id===button.dataset.documentPrint);if(!doc)return;
   const previewUrl=URL.createObjectURL(new Blob([documentPrintHtml(doc)],{type:"text/html;charset=utf-8"}));const win=window.open(previewUrl,"_blank");if(!win){URL.revokeObjectURL(previewUrl);documentNotice="Разреши всплывающие окна, чтобы открыть документ.";render();return;}win.addEventListener("load",()=>attachDocumentPreview(win,doc),{once:true});setTimeout(()=>URL.revokeObjectURL(previewUrl),60000);
  }));
  root.querySelectorAll("[data-document-delete]").forEach(button=>button.addEventListener("click",async()=>{
   if(!documentCanDelete())return;
   const doc=familyDocuments.find(d=>d.id===button.dataset.documentDelete);if(!doc)return;
   if(!window.confirm("Удалить "+doc.document_type.toLowerCase()+" №"+doc.document_number+"? Это действие нельзя отменить."))return;
   button.disabled=true;
   const result=await supabase.from("family_documents").delete().eq("id",doc.id).select("id").maybeSingle();
   if(result.error||!result.data){documentNotice="Не удалось удалить документ: "+(result.error?.message||"нет прав или документ уже удалён");}
   else{documentNotice="Документ №"+doc.document_number+" удалён.";await writeAdminLog("Удаление документа: "+doc.document_type,null,accountProfile?.nickname||"Руководство",{document_number:doc.document_number,title:doc.title});}
   await refreshFamilyDocuments();render();
  }));

  root.querySelectorAll("[data-notifications-open]").forEach(button=>button.addEventListener("click", async () => { active = "notifications"; await refreshNotifications(); render(); }));
  root.querySelector("[data-menu-toggle]")?.addEventListener("click", () => { menuOpen = !menuOpen; render(); });
  root.querySelector("[data-helper-menu-toggle]")?.addEventListener("click",()=>{helperMenuOpen=!helperMenuOpen;render();});
  root.querySelectorAll("[data-helper-menu-section]").forEach(button=>button.addEventListener("click",()=>{activeHelperSection=button.dataset.helperMenuSection;active="site-helper";menuOpen=false;helperMenuOpen=false;render();}));
  root.querySelectorAll("[data-helper-section]").forEach(button=>button.addEventListener("click",()=>{activeHelperSection=button.dataset.helperSection;render();}));
  root.querySelector("[data-senior-back]")?.addEventListener("click",()=>{active="home";render();});
  root.querySelectorAll("[data-senior-section]").forEach(button=>button.addEventListener("click",async()=>{activeSeniorSection=button.dataset.seniorSection;if(activeSeniorSection==="Сектора"){await refreshSeniorSectors();}else if(activeSeniorSection==="Финансы"){await refreshSeniorFinance();}else if(activeSeniorSection==="Инструменты"){if(isFamilyAdmin){await refreshAdminApplications();await refreshAdminActionLogs();}await refreshRankRequests();await refreshDisciplineData();await refreshSeniorDistinctionAwards();await refreshSeniorPremiumTasks();}else if(activeSeniorSection==="Премии"){await refreshSeniorPremiumTasks();}else if(activeSeniorSection==="Награды"){await refreshSeniorDistinctionAwards();}else if(activeSeniorSection==="Собрания")await refreshSeniorMeetings();else if(activeSeniorSection==="Отчётность"){await refreshSeniorReports();await refreshSeniorShopOrders();}render();}));


  root.querySelector("[data-support-refresh]")?.addEventListener("click",async()=>{supportNotice="";await refreshSupportRequests();render();});
  root.querySelector("[data-support-form]")?.addEventListener("submit",async event=>{
   event.preventDefault();
   if(!adminUser)return;
   const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),description=String(v.description||"").trim(),nickname=accountProfile?.nickname||myApplications.find(x=>x.status==="Одобрена")?.nickname||"Участник";
   if(description.length<10){supportNotice="Опиши проблему подробнее — минимум 10 символов.";render();return;}
   const r=await supabase.from("site_support_requests").insert({user_id:adminUser.id,nickname,request_type:v.request_type,page_name:String(v.page_name||""),description,attachment_url:String(v.attachment_url||"").trim()});
   supportNotice=r.error?"Не удалось отправить обращение: "+r.error.message:"Обращение отправлено. Его статус и ответ можно будет посмотреть ниже.";
   await refreshSupportRequests();render();
  });
  root.querySelectorAll("[data-support-update]").forEach(form=>form.addEventListener("submit",async event=>{
   event.preventDefault();
   if(!canManageSupport())return;
   const v=Object.fromEntries(new FormData(form).entries()),r=await supabase.from("site_support_requests").update({admin_reply:String(v.admin_reply||"").trim(),updated_at:new Date().toISOString()}).eq("id",form.dataset.supportUpdate).neq("status","Решено").neq("status","Закрыто").select("id").maybeSingle();
   supportNotice=r.error?"Не удалось сохранить обращение: "+r.error.message:!r.data?"Обращение уже решено/закрыто или нет доступа.":"Ответ сохранён.";
   await refreshSupportRequests();render();
  }));
  root.querySelectorAll("[data-support-resolve]").forEach(button=>button.addEventListener("click",async()=>{
   if(!canManageSupport())return;
   button.disabled=true;
   const r=await supabase.from("site_support_requests").update({status:"Решено",updated_at:new Date().toISOString()}).eq("id",button.dataset.supportResolve).neq("status","Решено").neq("status","Закрыто").select("id").maybeSingle();
   supportNotice=r.error?"Не удалось отметить вопрос решённым: "+r.error.message:!r.data?"Обращение уже решено/закрыто или не найдено.":"Вопрос отмечен как решённый.";
   await refreshSupportRequests();render();
  }));
  root.querySelectorAll("[data-support-close]").forEach(button=>button.addEventListener("click",async()=>{
   if(!canManageSupport()||!confirm("Закрыть вопрос? После закрытия редактирование будет недоступно."))return;
   button.disabled=true;
   const r=await supabase.from("site_support_requests").update({status:"Закрыто",updated_at:new Date().toISOString()}).eq("id",button.dataset.supportClose).neq("status","Решено").neq("status","Закрыто").select("id").maybeSingle();
   supportNotice=r.error?"Не удалось закрыть вопрос: "+r.error.message:!r.data?"Обращение уже решено/закрыто или не найдено.":"Вопрос закрыт. Редактирование отключено.";
   await refreshSupportRequests();render();
  }));

  root.querySelector("[data-finance-entry]")?.addEventListener("submit",async event=>{
   event.preventDefault();
   const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),allowed=seniorFinanceAllowedSectors();
   const amount=Number(v.amount),sector=allowed.find(x=>x.id===v.sector_id);
   if(!seniorCanWriteFinance()||!sector){seniorFinanceNotice="Нет прав на внесение операций в выбранный сектор.";render();return;}
   if(!Number.isFinite(amount)||amount<=0||amount>999999999999||String(v.category||"").trim().length<2||String(v.description||"").trim().length<2){seniorFinanceNotice="Проверь сумму, категорию и описание операции.";render();return;}
   const r=await supabase.from("family_finance_transactions").insert({operation_type:v.operation_type,amount,category:String(v.category).trim(),description:String(v.description).trim(),sector_id:sector.id});
   const resultNotice=r.error?"Не удалось добавить операцию: "+r.error.message:"Операция добавлена в журнал и учтена в балансе.";
   await refreshSeniorFinance();seniorFinanceNotice=resultNotice;render();
  });

  root.querySelector("[data-senior-report-form]")?.addEventListener("input",event=>{const v=Object.fromEntries(new FormData(event.currentTarget).entries()),out=event.currentTarget.querySelector("[data-senior-points-preview]");if(out)out.textContent=String(seniorReportPoints(seniorReportRank(),v));});
  root.querySelector("[data-senior-report-form]")?.addEventListener("submit",async event=>{event.preventDefault();if(!seniorCanSubmitReport())return;const v=Object.fromEntries(new FormData(event.currentTarget).entries()),task=Number(v.special_task_points||0);if(task>0&&(task<3||task>10||!String(v.special_task_details||"").trim())){seniorReportNotice="За специальное задание укажи 3–10 баллов и опиши его.";render();return;}const week=seniorReportWeek(),app=myApplications.find(x=>x.status==="Одобрена"),points=seniorReportPoints(seniorReportRank(),v),r=await supabase.from("senior_weekly_reports").insert({user_id:adminUser.id,nickname:app.nickname,game_rank:app.game_rank,week_start:week.start,week_end:week.end,report_data:v,claimed_points:points,status:"pending"});seniorReportNotice=r.error?(r.error.code==="23505"?"Отчёт за эту неделю уже существует.":"Не удалось отправить отчёт: "+r.error.message):"Отчёт отправлен на проверку.";await refreshSeniorReports();render();});
  root.querySelectorAll("[data-senior-report-review]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();await saveSeniorReportReview(form.dataset.seniorReportReview,"approved",form);}));
  root.querySelector("[data-award-issue-form]")?.addEventListener("change",event=>{const form=event.currentTarget,custom=form.elements.award_kind.value==="custom",wrap=form.querySelector("[data-custom-award-name]"),input=form.elements.custom_award_name;if(wrap)wrap.hidden=!custom;if(input){input.disabled=!custom;input.required=custom;}});
  root.querySelector("[data-award-issue-form]")?.addEventListener("submit",async event=>{event.preventDefault();if(seniorReportRank()<9.5)return;const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),name=v.award_kind==="custom"?String(v.custom_award_name||"").trim():"За отличие в выполнении должностных обязанностей";if(!name){seniorAwardNotice="Укажи название награды.";render();return;}const target=(data.familyMembers||[]).find(x=>String(x.nickname||"").toLowerCase()===String(v.target_nickname).toLowerCase()),r=await supabase.from("senior_distinction_awards").insert({target_user_id:target?.authUserId||null,target_nickname:v.target_nickname,issued_by:adminUser.id,issued_by_nickname:accountProfile?.nickname||"Руководство",reason:String(v.reason||"").trim(),award_name:name,award_description:String(v.award_description||"").trim(),status:"Выдана"}).select("id").maybeSingle();seniorAwardNotice=r.error?"Не удалось выдать награду: "+r.error.message:"Награда выдана и добавлена в личную карточку участника.";await refreshSeniorDistinctionAwards();render();});
  root.querySelectorAll("[data-award-complete]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();if(seniorReportRank()<9.5)return;const note=String(new FormData(form).get("execution_note")||"").trim(),r=await supabase.from("senior_distinction_awards").update({status:"Исполнена",execution_note:note,completed_by:adminUser.id,completed_by_nickname:accountProfile?.nickname||"Руководство",completed_at:new Date().toISOString()}).eq("id",form.dataset.awardComplete).in("status",["Ожидает исполнения","Выдана"]).select("id").maybeSingle();seniorAwardNotice=r.error?"Не удалось отметить исполнение: "+r.error.message:!r.data?"Эта награда уже обработана.":"Исполнение награды зафиксировано.";await refreshSeniorDistinctionAwards();render();}));
  root.querySelectorAll("[data-award-remove]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();if(seniorReportRank()<9.5)return;const reason=String(new FormData(form).get("removal_reason")||"").trim(),r=await supabase.from("senior_distinction_awards").update({status:"Снята",removed_by:adminUser.id,removed_by_nickname:accountProfile?.nickname||"Руководство",removed_at:new Date().toISOString(),removal_reason:reason}).eq("id",form.dataset.awardRemove).eq("status","Выдана").select("id").maybeSingle();seniorAwardNotice=r.error?"Не удалось снять награду: "+r.error.message:!r.data?"Эта награда уже обработана.":"Награда снята, запись сохранена.";await refreshSeniorDistinctionAwards();render();}));


  root.querySelector("[data-premium-issue-form]")?.addEventListener("submit",async event=>{event.preventDefault();if(seniorReportRank()<9.5)return;const v=Object.fromEntries(new FormData(event.currentTarget).entries()),amount=Number(v.amount_virts),target=(data.familyMembers||[]).find(x=>String(x.nickname||"").toLowerCase()===String(v.target_nickname).toLowerCase());if(!Number.isSafeInteger(amount)||amount<=0){seniorAwardNotice="Укажи корректную сумму премии.";render();return;}const r=await supabase.from("senior_premium_tasks").insert({target_user_id:target?.authUserId||null,target_nickname:v.target_nickname,amount_virts:amount,reason:String(v.reason||"").trim(),details:String(v.details||"").trim(),status:"Ожидает выплаты",created_by:adminUser.id,created_by_nickname:accountProfile?.nickname||"Руководство"}).select("id").maybeSingle();seniorAwardNotice=r.error?"Не удалось назначить премию: "+r.error.message:"Премия добавлена в список ожидающих выплаты.";await refreshSeniorPremiumTasks();render();});
  root.querySelectorAll("[data-premium-complete]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();if(seniorReportRank()<9.5)return;const note=String(new FormData(form).get("execution_note")||"").trim(),r=await supabase.from("senior_premium_tasks").update({status:"Выплачена",execution_note:note,completed_by:adminUser.id,completed_by_nickname:accountProfile?.nickname||"Руководство",completed_at:new Date().toISOString()}).eq("id",form.dataset.premiumComplete).eq("status","Ожидает выплаты").select("id").maybeSingle();seniorAwardNotice=r.error?"Не удалось отметить выплату: "+r.error.message:!r.data?"Эта премия уже обработана.":"Выплата отмечена, исполнитель и дата сохранены.";await refreshSeniorPremiumTasks();render();}));
  root.querySelectorAll("[data-premium-cancel]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();if(seniorReportRank()<9.5)return;const reason=String(new FormData(form).get("cancellation_reason")||"").trim(),r=await supabase.from("senior_premium_tasks").update({status:"Отменена",cancellation_reason:reason,cancelled_by:adminUser.id,cancelled_by_nickname:accountProfile?.nickname||"Руководство",cancelled_at:new Date().toISOString()}).eq("id",form.dataset.premiumCancel).eq("status","Ожидает выплаты").select("id").maybeSingle();seniorAwardNotice=r.error?"Не удалось отменить премию: "+r.error.message:!r.data?"Эта премия уже обработана.":"Премия отменена, запись сохранена.";await refreshSeniorPremiumTasks();render();}));

  root.querySelector("[data-senior-shop-form]")?.addEventListener("change",event=>{const form=event.currentTarget,type=form.elements.item_type.value,amount=Number(form.elements.amount_virts.value||0),cost=type==="premium"?amount/500000:({award:10,warning_removal:5,immunity:10,norm_exemption:20}[type]||0),wrap=form.querySelector("[data-premium-amount-wrap]");if(wrap)wrap.hidden=type!=="premium";form.elements.amount_virts.disabled=type!=="premium";const out=form.querySelector("[data-shop-cost]");if(out)out.textContent="Стоимость: "+(type==="premium"?(Number.isInteger(cost)&&cost>0?cost:"укажи сумму кратную 500 000"):cost)+" баллов";});
  root.querySelector("[data-senior-shop-form]")?.addEventListener("submit",async event=>{event.preventDefault();const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),approved=seniorReports.filter(x=>x.user_id===adminUser?.id&&x.status==="approved"&&seniorPointsExpiry(x)>=seniorMoscowDate()).sort((a,b)=>b.week_end.localeCompare(a.week_end))[0];if(!approved){seniorReportNotice="Сначала дождись одобрения отчёта.";render();return;}const amount=Number(v.amount_virts||0),cost=v.item_type==="premium"?amount/500000:({award:10}[v.item_type]||0);if(!Number.isInteger(cost)||cost<1||cost>100||(v.item_type==="premium"&&(amount<500000||amount>50000000||amount%500000!==0))){seniorReportNotice="Проверь стоимость покупки. Для премии сумма должна быть от 500 000 до 50 млн с шагом 500 000.";render();return;}const spent=seniorShopOrders.filter(x=>x.report_id===approved.id&&x.status==="approved").reduce((s,x)=>s+Number(x.points_cost||0),0),available=Math.max(0,Number(approved.awarded_points||0)-10-spent);if(cost>available){seniorReportNotice="Недостаточно баллов. Доступно: "+available;render();return;}const app=myApplications.find(x=>x.status==="Одобрена"),r=await supabase.from("senior_point_shop_orders").insert({user_id:adminUser.id,nickname:app?.nickname||accountProfile?.nickname||"Участник",report_id:approved.id,week_start:approved.week_start,item_type:v.item_type,points_cost:cost,amount_virts:v.item_type==="premium"?amount:0});seniorReportNotice=r.error?"Не удалось отправить покупку: "+r.error.message:"Заявка на покупку отправлена на проверку.";await refreshSeniorShopOrders();render();});
  root.querySelectorAll("[data-shop-approve]").forEach(button=>button.addEventListener("click",async()=>{const r=await supabase.rpc("review_senior_point_shop_order",{p_order_id:button.dataset.shopApprove,p_approve:true,p_reviewer_nickname:accountProfile?.nickname||"Проверяющий",p_note:""});seniorReportNotice=r.error?"Не удалось одобрить покупку: "+r.error.message:"Покупка одобрена, баллы списаны.";await refreshSeniorShopOrders();render();}));
  root.querySelectorAll("[data-shop-reject]").forEach(button=>button.addEventListener("click",async()=>{const r=await supabase.rpc("review_senior_point_shop_order",{p_order_id:button.dataset.shopReject,p_approve:false,p_reviewer_nickname:accountProfile?.nickname||"Проверяющий",p_note:""});seniorReportNotice=r.error?"Не удалось отклонить покупку: "+r.error.message:"Заявка отклонена.";await refreshSeniorShopOrders();render();}));

  root.querySelectorAll("[data-report-revision]").forEach(button=>button.addEventListener("click",async()=>saveSeniorReportReview(button.dataset.reportRevision,"revision")));
  root.querySelectorAll("[data-report-reject]").forEach(button=>button.addEventListener("click",async()=>saveSeniorReportReview(button.dataset.reportReject,"rejected")));
  root.querySelector("[data-sector-create]")?.addEventListener("submit",async event=>{event.preventDefault();if(!canManageSeniorSectors())return;const form=event.currentTarget,v=Object.fromEntries(new FormData(form).entries()),lead=form.querySelector("[name=lead_user_id] option:checked"),nickname=lead?.dataset.nickname||"";if(String(v.name||"").trim().length<2){seniorSectorNotice="Укажи название сектора.";render();return;}const r=await supabase.from("senior_sectors").insert({name:String(v.name).trim(),description:String(v.description||"").trim(),lead_user_id:String(v.lead_user_id||"").startsWith("nick:")?null:(v.lead_user_id||null),lead_nickname:nickname,unit_type:v.unit_type||"sector",created_by:adminUser.id,created_by_nickname:accountProfile?.nickname||"Руководство"});seniorSectorNotice=r.error?"Не удалось создать сектор: "+r.error.message:"Сектор создан.";await refreshSeniorSectors();render();});
  root.querySelectorAll("[data-sector-edit]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();if(!canManageSeniorSectors())return;const v=Object.fromEntries(new FormData(form).entries()),name=String(v.name||"").trim();if(name.length<2){seniorSectorNotice="Название сектора должно содержать минимум 2 символа.";render();return;}const r=await supabase.from("senior_sectors").update({name,description:String(v.description||"").trim(),updated_at:new Date().toISOString()}).eq("id",form.dataset.sectorEdit);seniorSectorNotice=r.error?"Не удалось изменить сектор: "+r.error.message:"Изменения сектора сохранены.";await refreshSeniorSectors();render();}));
  root.querySelectorAll("[data-sector-restore]").forEach(button=>button.addEventListener("click",async()=>{if(!canManageSeniorSectors())return;const r=await supabase.from("senior_sectors").update({status:"active",updated_at:new Date().toISOString()}).eq("id",button.dataset.sectorRestore);seniorSectorNotice=r.error?"Не удалось восстановить сектор: "+r.error.message:"Сектор восстановлен.";await refreshSeniorSectors();render();}));
  root.querySelectorAll("[data-sector-lead]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();if(!canManageSeniorSectors())return;const option=form.querySelector("[name=lead_user_id] option:checked"),value=option?.value||"",userId=value.startsWith("nick:")?null:(value||null),nickname=option?.dataset.nickname||"";const r=await supabase.from("senior_sectors").update({lead_user_id:userId,lead_nickname:nickname||"Вакантно",updated_at:new Date().toISOString()}).eq("id",form.dataset.sectorLead);seniorSectorNotice=r.error?"Не удалось назначить ответственного: "+r.error.message:"Ответственный обновлён.";await refreshSeniorSectors();render();}));
  root.querySelectorAll("[data-sector-assign]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();if(!canManageSeniorSectors())return;const option=form.querySelector("[name=user_id] option:checked"),userId=option?.value,nickname=option?.dataset.nickname||"";if(!userId||!nickname){seniorSectorNotice="Выбери участника с подтверждённым аккаунтом.";render();return;}const r=await supabase.from("senior_sector_members").insert({sector_id:form.dataset.sectorAssign,user_id:userId,nickname,assigned_by:adminUser.id,assigned_by_nickname:accountProfile?.nickname||"Руководство"});seniorSectorNotice=r.error?(r.error.code==="23505"?"Этот участник уже закреплён за сектором.":"Не удалось закрепить участника: "+r.error.message):"Участник закреплён за сектором.";await refreshSeniorSectors();render();}));
  root.querySelectorAll("[data-sector-release]").forEach(button=>button.addEventListener("click",async()=>{if(!canManageSeniorSectors()||!confirm("Освободить участника от этого сектора?"))return;const r=await supabase.from("senior_sector_members").update({status:"released",released_by:adminUser.id,released_by_nickname:accountProfile?.nickname||"Руководство",released_at:new Date().toISOString(),release_reason:"Изменение распределения"}).eq("id",button.dataset.sectorRelease).eq("status","active");seniorSectorNotice=r.error?"Не удалось изменить закрепление: "+r.error.message:"Участник освобождён от сектора.";await refreshSeniorSectors();render();}));
  root.querySelectorAll("[data-sector-archive]").forEach(button=>button.addEventListener("click",async()=>{if(!canManageSeniorSectors()||!confirm("Переместить сектор в архив?"))return;const r=await supabase.from("senior_sectors").update({status:"archived",updated_at:new Date().toISOString()}).eq("id",button.dataset.sectorArchive);seniorSectorNotice=r.error?"Не удалось архивировать сектор: "+r.error.message:"Сектор перемещён в архив.";await refreshSeniorSectors();render();}));
  root.querySelector("[data-senior-meeting-form]")?.addEventListener("submit",async event=>{event.preventDefault();if(!canOpenSeniorStaff())return;const form=event.currentTarget;const v=Object.fromEntries(new FormData(form).entries());const date=new Date(v.scheduled_at);if(!v.title?.trim()||!v.agenda?.trim()||Number.isNaN(date.getTime())){seniorMeetingNotice="Заполни тему, дату и повестку.";render();return;}const result=await supabase.from("senior_staff_meetings").insert({title:v.title.trim(),scheduled_at:date.toISOString(),agenda:v.agenda.trim(),called_by:adminUser.id,called_by_nickname:accountProfile?.nickname||adminUser.email||"Руководитель"});if(result.error)seniorMeetingNotice="Не удалось создать собрание: "+result.error.message;else{seniorMeetingNotice="Собрание создано.";await refreshSeniorMeetings();}render();});
  root.querySelectorAll("[data-senior-finish]").forEach(form=>form.addEventListener("submit",async event=>{event.preventDefault();if(!canOpenSeniorStaff())return;const decision=String(new FormData(form).get("decision")||"").trim();if(decision.length<3)return;const r=await supabase.from("senior_staff_meetings").update({status:"completed",decision,updated_at:new Date().toISOString()}).eq("id",form.dataset.seniorFinish);if(r.error)seniorMeetingNotice="Не удалось завершить собрание: "+r.error.message;else await refreshSeniorMeetings();render();}));
  root.querySelectorAll("[data-senior-cancel]").forEach(button=>button.addEventListener("click",async()=>{if(!canOpenSeniorStaff()||!confirm("Отменить это собрание?"))return;const r=await supabase.from("senior_staff_meetings").update({status:"cancelled",updated_at:new Date().toISOString()}).eq("id",button.dataset.seniorCancel);if(r.error)seniorMeetingNotice="Не удалось отменить собрание: "+r.error.message;else await refreshSeniorMeetings();render();}));
  root.querySelector("[data-menu-close]")?.addEventListener("click", () => { menuOpen = false; render(); });
  root.querySelector("[data-menu-backdrop]")?.addEventListener("click", event => { if (event.target === event.currentTarget) { menuOpen = false; render(); } });
  root.querySelectorAll("[data-menu-page]").forEach(button => button.addEventListener("click", async () => { active = button.dataset.menuPage; menuOpen = false; if(active==="senior-staff"&&canOpenSeniorStaff())await refreshSeniorMeetings(); if(active==="events")await refreshFamilyEvents(); if(active==="support"){supportNotice="";await refreshSupportRequests();} render(); }));
  root.querySelector("[data-theme-select]")?.addEventListener("change", event => {
    siteTheme = ["classic", "winter", "special"].includes(event.target.value) ? event.target.value : "classic";
    try { localStorage.setItem("masters-site-theme", siteTheme); } catch {}
    document.documentElement.dataset.theme = siteTheme;
    render();
  });
  document.documentElement.dataset.theme = siteTheme;
  root.querySelector("[data-back-members]")?.addEventListener("click", () => { selectedMember = null; selectedFamilyMember = null; render(); });
  root.querySelectorAll("[data-family-profile]").forEach(card => card.addEventListener("click", () => { selectedFamilyMember = Number(card.dataset.familyProfile); render(); }));
  root.querySelectorAll("[data-profile]").forEach(card => card.addEventListener("click", () => { selectedMember = Number(card.dataset.profile); render(); }));
  root.querySelectorAll("[data-discipline-issue]").forEach(form=>{
    const select=form.querySelector('[name="sanction_type"]');
    const syncFields=()=>{
      form.querySelectorAll(".discipline-only").forEach(group=>{
        const show=group.dataset.for===select.value;group.hidden=!show;
        group.querySelectorAll("input,select").forEach(input=>{input.required=show&&(input.name==="blacklist_scope"||input.name==="amount"||input.name==="from_rank"||input.name==="to_rank"||input.name==="confirm_expulsion");});
      });
    };
    select?.addEventListener("change",syncFields);syncFields();
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      if(!canIssueDiscipline()||!adminUser)return;
      const values=Object.fromEntries(new FormData(form).entries());
      const reason=String(values.reason||"").trim(),targetNickname=form.dataset.targetNickname||"",type=values.sanction_type;
      const allowed=["ЧС","Предупреждение","Штраф","Понижение","Изгнание из семьи"];
      if(!targetNickname||reason.length<5||!allowed.includes(type)){disciplineNotice="Проверь участника, меру взыскания и основание.";render();return;}
      if(type==="Штраф"&&(!values.amount||Number(values.amount)<=0)){disciplineNotice="Для штрафа обязательно укажи сумму больше нуля.";render();return;}
      if(type==="Понижение"&&(!String(values.from_rank||"").trim()||!String(values.to_rank||"").trim())){disciplineNotice="Для понижения укажи прежний и новый ранг.";render();return;}
      if(type==="ЧС"&&!values.blacklist_scope){disciplineNotice="Выбери категорию чёрного списка.";render();return;}
      if(type==="Изгнание из семьи"&&values.confirm_expulsion!=="yes"){disciplineNotice="Подтверди решение об изгнании.";render();return;}
      const amount=type==="Штраф"?Number(values.amount):null;
            const payload={target_user_id:form.dataset.targetUserId||null,target_nickname:targetNickname,sanction_type:type,blacklist_scope:type==="ЧС"?values.blacklist_scope:null,rule_reference:String(values.rule_reference||"").trim(),reason,details:String(values.details||"").trim(),amount,from_rank:type==="Понижение"?String(values.from_rank||"").trim():"",to_rank:type==="Понижение"?String(values.to_rank||"").trim():"",status:"Действует",issued_by:adminUser.id,issued_by_nickname:accountProfile?.nickname||adminUser.email||"Руководство"};
      if(type==="Предупреждение"){
        const existingWarnings=disciplinaryActions.filter(a=>a.sanction_type==="Предупреждение"&&a.status==="Действует"&&((payload.target_user_id&&a.target_user_id===payload.target_user_id)||(!payload.target_user_id&&!a.target_user_id&&String(a.target_nickname||"").toLowerCase()===targetNickname.toLowerCase()))).length;
        if(existingWarnings>=3){disciplineNotice="У участника уже 3/3 активных предупреждения. Сначала необходимо рассмотреть вопрос о понижении либо снять одно из предупреждений.";render();return;}
      }
      const result=await supabase.from("family_disciplinary_actions").insert(payload).select().single();
      if(result.error)disciplineNotice="Не удалось зарегистрировать взыскание: "+result.error.message;
      else{disciplineNotice="Взыскание зарегистрировано и добавлено в личное дело.";if(payload.target_user_id)await sendNotification(payload.target_user_id,"Взыскание внесено в личное дело",type+(type==="Штраф"?" · "+amount.toLocaleString("ru-RU")+" вирт.":type==="ЧС"?" · "+values.blacklist_scope:"")+" · "+reason,"warning","profile");}
      await refreshDisciplineData();render();
    });
  });
    root.querySelectorAll("[data-discipline-remove]").forEach(form=>form.addEventListener("submit",async event=>{
    event.preventDefault();if(!canReviewDiscipline())return;
    const reason=String(new FormData(form).get("reason")||"").trim();if(reason.length<5){disciplineNotice="Укажи основание снятия взыскания.";render();return;}
    const action=disciplinaryActions.find(x=>x.id===form.dataset.disciplineRemove);if(!action)return;
    const result=await supabase.from("family_disciplinary_actions").update({status:"Снято",removed_by:adminUser.id,removed_by_nickname:accountProfile?.nickname||"Руководство",removed_at:new Date().toISOString(),removal_reason:reason}).eq("id",action.id).eq("status","Действует").select("id").maybeSingle();
    disciplineNotice=result.error?"Не удалось снять взыскание: "+result.error.message:!result.data?"Взыскание уже изменено или недоступно.":"Взыскание снято; запись сохранена в истории.";
    if(result.data&&action.target_user_id)await sendNotification(action.target_user_id,"Взыскание снято",action.sanction_type+" · "+reason,"success","profile");
    await refreshDisciplineData();render();
  }));
  root.querySelectorAll("[data-discipline-execute]").forEach(form=>form.addEventListener("submit",async event=>{
    event.preventDefault();if(!canReviewDiscipline())return;
    const reason=String(new FormData(form).get("reason")||"").trim();
    if(reason.length<5){disciplineNotice="Укажи основание исполнения взыскания.";render();return;}
    const action=disciplinaryActions.find(x=>x.id===form.dataset.disciplineExecute);if(!action)return;
    const result=await supabase.from("family_disciplinary_actions").update({status:"Исполнено",removed_by:adminUser.id,removed_by_nickname:accountProfile?.nickname||"Руководство",removed_at:new Date().toISOString(),removal_reason:reason}).eq("id",action.id).eq("status","Действует").select("id").maybeSingle();
    disciplineNotice=result.error?"Не удалось отметить исполнение: "+result.error.message:!result.data?"Взыскание уже изменено или недоступно.":"Исполнение взыскания зафиксировано в личном деле.";
    if(result.data&&action.target_user_id)await sendNotification(action.target_user_id,"Взыскание исполнено",action.sanction_type+" · "+reason,"success","profile");
    await refreshDisciplineData();render();
  }));
  root.querySelectorAll("[data-discipline-appeal]").forEach(form=>form.addEventListener("submit",async event=>{
    event.preventDefault();if(!adminUser)return;
    const message=String(new FormData(form).get("message")||"").trim();if(message.length<10){disciplineNotice="Опиши причины обжалования подробнее (не менее 10 символов).";render();return;}
    const result=await supabase.from("family_discipline_appeals").insert({sanction_id:form.dataset.disciplineAppeal,user_id:adminUser.id,message}).select("id").maybeSingle();
    disciplineNotice=result.error?(result.error.code==="23505"?"По этому взысканию уже есть жалоба на рассмотрении.":"Не удалось подать жалобу: "+result.error.message):"Жалоба направлена на рассмотрение уполномоченному руководству.";
    await refreshDisciplineData();render();
  }));
  root.querySelectorAll("[data-appeal-review]").forEach(button=>button.addEventListener("click",async()=>{
    if(!canReviewDiscipline())return;
    const appeal=disciplineAppeals.find(x=>x.id===button.dataset.appealReview);if(!appeal)return;
    const note=String(root.querySelector('[data-appeal-note="'+appeal.id+'"]')?.value||"").trim(),status=button.dataset.status;
    if(status==="Удовлетворена"){
      const sanction=disciplinaryActions.find(x=>x.id===appeal.sanction_id);
      if(sanction?.status==="Действует"){
        const removed=await supabase.from("family_disciplinary_actions").update({status:"Снято",removed_by:adminUser.id,removed_by_nickname:accountProfile?.nickname||"Руководство",removed_at:new Date().toISOString(),removal_reason:"Жалоба удовлетворена. "+note}).eq("id",sanction.id).eq("status","Действует").select("id").maybeSingle();
        if(removed.error||!removed.data){disciplineNotice="Не удалось снять взыскание по жалобе: "+(removed.error?.message||"запись уже изменена");render();return;}
      }
    }
    const result=await supabase.from("family_discipline_appeals").update({status,review_note:note,reviewed_by:adminUser.id,reviewed_at:new Date().toISOString()}).eq("id",appeal.id).eq("status","На рассмотрении").select("id").maybeSingle();
    disciplineNotice=result.error?"Не удалось сохранить решение по жалобе: "+result.error.message:!result.data?"Жалоба уже рассмотрена или недоступна.":"Решение по жалобе сохранено.";
    if(result.data)await sendNotification(appeal.user_id,status==="Удовлетворена"?"Жалоба удовлетворена":"Жалоба отклонена",note||"Руководство рассмотрело твоё обращение.",status==="Удовлетворена"?"success":"warning","profile");
    await refreshDisciplineData();render();
  }));

  const rosterSearchInput = root.querySelector("#roster-search-input");
  rosterSearchInput?.addEventListener("input", () => {
    rosterSearchQuery = rosterSearchInput.value;
    const q = rosterSearchQuery.toLocaleLowerCase("ru").replace(/ё/g,"е").trim();
    root.querySelectorAll("[data-roster-card]").forEach(card => {
      const haystack = String(card.dataset.searchText || "").toLocaleLowerCase("ru").replace(/ё/g,"е");
      card.hidden = !!q && !haystack.includes(q);
    });
    root.querySelectorAll(".member-group").forEach(group => {
      group.hidden = !group.querySelector("[data-roster-card]:not([hidden])");
    });
    root.querySelectorAll(".roster-search [data-clear-roster-search]").forEach(button => button.hidden = !q);
    let empty = root.querySelector(".roster-search-empty");
    const hasVisible = !!root.querySelector("[data-roster-card]:not([hidden])");
    if (!hasVisible && q) {
      if (!empty) { empty = document.createElement("div"); empty.className = "empty roster-search-empty"; empty.innerHTML = "<b>Ничего не найдено</b><p>Попробуй изменить запрос или проверить написание.</p>"; root.querySelector(".roster-search")?.after(empty); }
    } else empty?.remove();
  });
  root.querySelector("[data-clear-roster-search]")?.addEventListener("click", () => {
    rosterSearchQuery = "";
    render();
  });
  root.querySelectorAll("[data-roster-section]").forEach(button => button.addEventListener("click", () => {
    activeRosterSection = button.dataset.rosterSection;
    selectedMember = null;
    render();
  }));
  root.querySelectorAll("[data-council-section]").forEach(button => button.addEventListener("click", () => { activeCouncilSection = button.dataset.councilSection; render(); }));
  root.querySelector("#council-create-form")?.addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,v=Object.fromEntries(new FormData(f).entries()),ids=Array.from(f.querySelector("[name=participants]").selectedOptions).map(x=>x.value),agenda=String(v.agenda).split("\n").map((title,i)=>({id:String(i),title:title.trim()})).filter(x=>x.title);if(!agenda.length)return; if(Date.parse(v.scheduled_at)-Date.now()<86400000&&!isFamilyAdmin){councilNotice="Уведомление о заседании обычно направляется минимум за 24 часа.";render();return;}const r=await supabase.from("council_meetings").insert({title:v.title,scheduled_at:new Date(v.scheduled_at).toISOString(),agenda,participant_ids:ids,called_by:adminUser.id,status:"planned"}).select().single();if(r.error)councilNotice=r.error.message;else{for(const id of ids){await supabase.from("council_attendance").insert({meeting_id:r.data.id,user_id:id,status:"invited"});await sendNotification(id,"Созвано заседание Совета",v.title+" · "+new Date(v.scheduled_at).toLocaleString("ru-RU"),"info","council");}councilNotice="Заседание создано, участники уведомлены.";}await refreshCouncilData();render();});
  root.querySelectorAll("[data-council-start],[data-council-cancel]").forEach(b=>b.addEventListener("click",async()=>{const id=b.dataset.councilStart||b.dataset.councilCancel,status=b.dataset.councilStart?"in_progress":"cancelled";const present=councilAttendance.filter(x=>x.meeting_id===id&&x.status==="accepted"&&councilIds().includes(x.user_id)).length,activeSeats=data.members.filter(m=>m.group==="Совет семьи"&&!m.vacant).length;const r=await supabase.from("council_meetings").update({status}).eq("id",id).select("id,status").maybeSingle();if(r.error)councilNotice="Не удалось изменить заседание: "+r.error.message;else if(!r.data)councilNotice="Статус не изменён: нет доступа к этому заседанию.";else councilNotice=b.dataset.councilStart?(present<Math.floor(activeSeats/2)+1?"Заседание начато в исключительном порядке (п. 9 раздела VIII Положения): подтверждено "+present+" членов Совета из "+activeSeats+".":"Заседание начато. Кворум подтверждён."):"Заседание отменено.";await refreshCouncilData();render();}));
  root.querySelectorAll("[data-council-open-voting]").forEach(b=>b.addEventListener("click",async()=>{const r=await supabase.from("council_meetings").update({status:"voting"}).eq("id",b.dataset.councilOpenVoting).eq("status","in_progress").select("id,status").maybeSingle();councilNotice=r.error?"Не удалось открыть голосование: "+r.error.message:!r.data?"Голосование не открыто: заседание уже изменило статус или недоступно.":"Голосование открыто. Участники с правом голоса могут подавать голоса по вопросам повестки.";await refreshCouncilData();activeCouncilSection="Голосования";render();}));
  root.querySelectorAll("[data-council-presence]").forEach(b=>b.addEventListener("click",async()=>{const r=await supabase.from("council_attendance").update({status:"accepted",responded_at:new Date().toISOString()}).eq("meeting_id",b.dataset.councilPresence).eq("user_id",adminUser.id).eq("status","invited").select("id").maybeSingle();councilNotice=r.error?"Не удалось подтвердить участие: "+r.error.message:!r.data?"Приглашение не найдено или уже обработано.":"Участие подтверждено.";await refreshCouncilData();render();}));
  root.querySelectorAll("[data-council-vote]").forEach(f=>f.addEventListener("submit",async e=>{e.preventDefault();const vote=new FormData(f).get("vote"),meetingId=f.dataset.councilVote,agendaId=f.dataset.agenda;let r=await supabase.from("council_votes").update({vote}).eq("meeting_id",meetingId).eq("agenda_item_id",agendaId).eq("user_id",adminUser.id).select("id").maybeSingle();if(!r.error&&!r.data)r=await supabase.from("council_votes").insert({meeting_id:meetingId,agenda_item_id:agendaId,user_id:adminUser.id,voter_name:accountProfile?.nickname||"",vote}).select("id").maybeSingle();councilNotice=r.error?.message||"Голос учтён.";await refreshCouncilData();render();}));
  root.querySelectorAll("[data-council-guest]").forEach(f=>f.addEventListener("submit",async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f).entries()),g=councilCandidates.find(x=>x.user_id===v.guest);if(!g)return;const r=await supabase.from("council_guest_requests").insert({meeting_id:f.dataset.councilGuest,agenda_item_id:f.dataset.agenda,guest_user_id:g.user_id,guest_name:g.nickname,reason:v.reason,invited_by:adminUser.id});if(r.error)councilNotice=r.error.message;else{await sendNotification(g.user_id,"Приглашение на голосование Совета","Тебя пригласили поучаствовать в обсуждении. Прими или отклони приглашение в разделе «Совет». Причина: "+v.reason,"info","council");councilNotice="Приглашение отправлено. Право голоса ещё не предоставлено.";}await refreshCouncilData();render();}));
  root.querySelectorAll("[data-guest-response]").forEach(b=>b.addEventListener("click",async()=>{const r=await supabase.from("council_guest_requests").update({status:b.dataset.response,responded_at:new Date().toISOString()}).eq("id",b.dataset.guestResponse).eq("guest_user_id",adminUser.id);councilNotice=r.error?.message||"Ответ на приглашение сохранён.";await refreshCouncilData();render();}));
  root.querySelectorAll("[data-guest-approval]").forEach(b=>b.addEventListener("click",async()=>{let r=await supabase.from("council_guest_approvals").update({decision:b.dataset.decision}).eq("request_id",b.dataset.guestApproval).eq("council_user_id",adminUser.id).select("id").maybeSingle();if(!r.error&&!r.data)r=await supabase.from("council_guest_approvals").insert({request_id:b.dataset.guestApproval,council_user_id:adminUser.id,decision:b.dataset.decision}).select("id").maybeSingle();if(r.error)councilNotice=r.error.message;else{const req=councilGuestRequests.find(x=>x.id===b.dataset.guestApproval),present=councilAttendance.filter(x=>x.meeting_id===req?.meeting_id&&x.status==="accepted"&&councilIds().includes(x.user_id)).map(x=>x.user_id),approvals=councilGuestApprovals.filter(x=>x.request_id===req?.id&&x.council_user_id!==adminUser.id),yes=approvals.filter(x=>x.decision==="approve"&&present.includes(x.council_user_id)).length+(b.dataset.decision==="approve"&&present.includes(adminUser.id)?1:0),no=approvals.some(x=>x.decision==="reject"&&present.includes(x.council_user_id))||(b.dataset.decision==="reject"&&present.includes(adminUser.id));if(no){await supabase.from("council_guest_requests").update({status:"rejected"}).eq("id",req.id).eq("status","accepted");councilNotice="В праве голоса отказано.";}else if(present.length&&yes>=present.length){await supabase.from("council_guest_requests").update({status:"approved"}).eq("id",req.id).eq("status","accepted");await sendNotification(req.guest_user_id,"Предоставлено право голоса","Совет согласовал право голоса по одному вопросу заседания.","success","council");councilNotice="Право голоса предоставлено только по этому вопросу.";}else councilNotice="Твоё согласие записано; ожидается согласие остальных присутствующих членов Совета.";}await refreshCouncilData();render();}));
  root.querySelectorAll("[data-council-finish]").forEach(f=>f.addEventListener("submit",async e=>{e.preventDefault();const v=new FormData(f),decision=String(v.get("decision")||"").trim(),requires=v.has("requires_approval"),status=requires?"pending_approval":"completed",meeting=councilMeetings.find(x=>x.id===f.dataset.councilFinish);if(!meeting||!decision){councilNotice="Не удалось сформировать протокол: заседание или итоговое решение не найдены.";render();return;}const approvalStatus=requires?"pending":"not_required";const minutes=councilBuildMinutes({...meeting,decision,approval_status:approvalStatus},decision);const r=await supabase.from("council_meetings").update({decision,minutes,status,decision_requires_approval:requires,approval_status:approvalStatus,updated_at:new Date().toISOString()}).eq("id",f.dataset.councilFinish).in("status",["in_progress","voting"]).select("id,minutes,status").maybeSingle();councilNotice=r.error?"Не удалось сохранить заседание и протокол: "+r.error.message:!r.data?"Заседание не изменено: оно уже завершено или его статус изменился.":"Протокол сформирован и сохранён. "+(requires?"Решение направлено Главному Мастеру; до утверждения исполнять его нельзя.":"Заседание завершено и помещено в архив.");await refreshCouncilData();activeCouncilSection="Завершённые заседания";expandedCouncilProtocolId=meeting.id;render();}));
  root.querySelectorAll("[data-council-protocol-print]").forEach(b=>b.addEventListener("click",()=>{const details=b.closest(".council-protocol");if(details){details.open=true;window.print();}}));
   root.querySelectorAll("[data-council-protocol-download]").forEach(b=>b.addEventListener("click",()=>{const meeting=councilMeetings.find(x=>x.id===b.dataset.councilProtocolDownload);if(!meeting?.minutes){councilNotice="Текст протокола не найден.";render();return;}const blob=new Blob(["\uFEFF"+meeting.minutes],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="Протокол_Совета_"+(meeting.scheduled_at?new Date(meeting.scheduled_at).toISOString().slice(0,10):"заседание")+".txt";document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);}));
   root.querySelectorAll("[data-council-approval]").forEach(b=>b.addEventListener("click",async()=>{const meeting=councilMeetings.find(x=>x.id===b.dataset.councilApproval),approvalNote="Решение рассмотрено Главным Мастером.",updatedMeeting=meeting?{...meeting,status:b.dataset.status,approval_status:b.dataset.status,approval_note:approvalNote}:null,minutes=updatedMeeting?councilBuildMinutes(updatedMeeting,meeting.decision):undefined;const r=await supabase.from("council_meetings").update({status:b.dataset.status,approval_status:b.dataset.status,approval_note:approvalNote,...(minutes?{minutes}:{}),updated_at:new Date().toISOString()}).eq("id",b.dataset.councilApproval);councilNotice=r.error?.message||"Решение и протокол обновлены.";await refreshCouncilData();activeCouncilSection="Завершённые заседания";expandedCouncilProtocolId=b.dataset.councilApproval;render();}));
  root.querySelectorAll("[data-group]").forEach(button => button.addEventListener("click", () => {
    activeLeadershipGroup = button.dataset.group;
    render();
  }));
  root.querySelector("[data-announcement-category]")?.addEventListener("change",event=>{announcementCategory=event.target.value;render();});
  root.querySelectorAll("[data-announcement-expand]").forEach(button=>button.addEventListener("click",()=>{
    const body=root.querySelector('[data-announcement-body="'+button.dataset.announcementExpand+'"]');
    if(!body)return;
    const expanded=body.classList.toggle("announcement-body-expanded");
    button.textContent=expanded?"Свернуть":"Читать полностью";
  }));
  root.querySelector('input[name="photo"]')?.addEventListener("change",event=>{
    const file=event.target.files?.[0],preview=root.querySelector("#announcement-photo-preview");if(!preview)return;
    if(!file){preview.textContent="Фото не выбрано";return;}
    if(file.size>5*1024*1024){event.target.value="";preview.textContent="Файл больше 5 МБ";return;}
    preview.textContent=file.name;
  });
  root.querySelector("#announcement-create-form")?.addEventListener("submit",async event=>{
    event.preventDefault();if(!canManageAnnouncements())return;
    const form=event.currentTarget,values=Object.fromEntries(new FormData(form).entries()),file=form.querySelector('input[name="photo"]').files?.[0];
    const submit=form.querySelector('button[type="submit"]');if(submit){submit.disabled=true;submit.textContent="Публикуем…";}
    let imageUrl=null,imagePath=null;
    if(file){
      if(file.size>5*1024*1024||!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){announcementNotice="Выбери изображение JPG, PNG, WEBP или GIF до 5 МБ.";render();return;}
      const ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"})[file.type];
      imagePath=adminUser.id+"/"+Date.now()+"-"+Math.random().toString(36).slice(2)+"."+ext;
      const uploaded=await supabase.storage.from("family-announcements").upload(imagePath,file,{cacheControl:"3600",upsert:false,contentType:file.type});
      if(uploaded.error){announcementNotice="Не удалось загрузить фото: "+uploaded.error.message;await refreshFamilyAnnouncements();render();return;}
      imageUrl=supabase.storage.from("family-announcements").getPublicUrl(imagePath).data.publicUrl;
    }
    const result=await supabase.from("family_announcements").insert({title:String(values.title||"").trim(),category:values.category,body:String(values.body||"").trim(),is_pinned:values.is_pinned==="on",expires_at:values.expires_at||null,image_url:imageUrl,image_path:imagePath,created_by:adminUser.id,created_by_nickname:accountProfile?.nickname||"Руководство"});
    if(result.error){if(imagePath)await supabase.storage.from("family-announcements").remove([imagePath]);announcementNotice="Не удалось опубликовать: "+result.error.message;}else announcementNotice="Публикация добавлена.";
    await refreshFamilyAnnouncements();render();
  });
  root.querySelectorAll("[data-announcement-pin]").forEach(button=>button.addEventListener("click",async()=>{
    if(!canManageAnnouncements())return;const item=familyAnnouncements.find(a=>a.id===button.dataset.announcementPin);if(!item)return;
    const result=await supabase.from("family_announcements").update({is_pinned:!item.is_pinned,updated_at:new Date().toISOString()}).eq("id",item.id);
    if(result.error)announcementNotice="Не удалось изменить закрепление: "+result.error.message;
    await refreshFamilyAnnouncements();render();
  }));
  root.querySelectorAll("[data-announcement-delete]").forEach(button=>button.addEventListener("click",async()=>{
    if(!canManageAnnouncements()||!confirm("Удалить эту публикацию вместе с фото?"))return;
    const item=familyAnnouncements.find(a=>a.id===button.dataset.announcementDelete);if(!item)return;
    const result=await supabase.from("family_announcements").delete().eq("id",item.id);
    if(result.error)announcementNotice="Не удалось удалить публикацию: "+result.error.message;
    else if(item.image_path){const removed=await supabase.storage.from("family-announcements").remove([item.image_path]);if(removed.error)announcementNotice="Публикация удалена, но фото не удалось удалить из хранилища: "+removed.error.message;}
    await refreshFamilyAnnouncements();render();
  }));
  root.querySelectorAll("[data-home-section]").forEach(button => button.addEventListener("click", () => {
    homeSection = button.dataset.homeSection;
    render();
  }));
  root.querySelector("[data-lottery-create-form]")?.addEventListener("submit",async event=>{
    event.preventDefault();
    if(!canManageAnnouncements())return;
    const values=Object.fromEntries(new FormData(event.currentTarget).entries());
    const result=await supabase.rpc("family_lottery_create",{p_title:String(values.title||"").trim(),p_description:String(values.description||"").trim()});
    if(result.error){lotteryNotice="Не удалось создать розыгрыш: "+result.error.message;render();return;}
    await refreshFamilyLotteries();homeSection="lottery";render();
  });
  root.querySelector("[data-lottery-join]")?.addEventListener("click",async()=>{
    const draw=familyLotteries[0];if(!draw||draw.status!=="open"||!adminUser)return;
    const result=await supabase.rpc("family_lottery_issue_ticket",{p_lottery_id:draw.id});
    if(result.error)lotteryNotice=result.error.message;else lotteryNotice="Ваш именной билет успешно получен.";
    await refreshFamilyLotteries();render();
  });
  root.querySelector("[data-lottery-close]")?.addEventListener("click",async()=>{
    const draw=familyLotteries[0];if(!draw||!canManageAnnouncements()||!confirm("Закрыть приём заявок? После этого новые билеты получить будет нельзя."))return;
    const result=await supabase.rpc("family_lottery_close",{p_lottery_id:draw.id});
    if(result.error)lotteryNotice="Не удалось закрыть приём заявок: "+result.error.message;
    await refreshFamilyLotteries();render();
  });
  root.querySelector("[data-lottery-draw]")?.addEventListener("click",async()=>{
    const draw=familyLotteries[0];if(!draw||!canManageAnnouncements())return;
    const count=Math.max(1,Math.min(50,Number(root.querySelector("[data-lottery-winner-count]")?.value)||1));
    if(!confirm("Завершить розыгрыш и случайным образом определить "+count+" победителей? Это действие нельзя отменить."))return;
    const result=await supabase.rpc("family_lottery_draw",{p_lottery_id:draw.id,p_winner_count:count});
    if(result.error)lotteryNotice="Не удалось завершить розыгрыш: "+result.error.message;
    else lotteryNotice="Розыгрыш завершён. Победители определены и сохранены.";
    await refreshFamilyLotteries();render();
  });
  root.querySelector("[data-lottery-delete]")?.addEventListener("click",async()=>{
    const draw=familyLotteries[0];
    if(!draw||draw.status!=="drawn"||!canManageAnnouncements())return;
    if(!confirm("Удалить завершённый розыгрыш «"+draw.title+"» из истории? Все его билеты и результаты будут удалены без возможности восстановления."))return;
    const button=root.querySelector("[data-lottery-delete]");
    if(button){button.disabled=true;button.textContent="Удаляем…";}
    const result=await supabase.rpc("family_lottery_delete",{p_lottery_id:draw.id});
    if(result.error)lotteryNotice="Не удалось удалить завершённый розыгрыш: "+result.error.message;
    else lotteryNotice="Завершённый розыгрыш удалён из истории вместе с билетами и результатами.";
    await refreshFamilyLotteries();render();
  });
  root.querySelector("[data-home-back]")?.addEventListener("click", () => {
    homeSection = "overview";
    render();
  });
  root.querySelector("#member-signup-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const button = event.currentTarget.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Создаём аккаунт…"; }
    const response = await supabase.functions.invoke("nickname-auth", { body: { action: "register", nickname: String(values.nickname || "").trim(), password: values.password } });
    if (response.error || !response.data?.access_token || !response.data?.refresh_token) {
      const code = response.data?.error;
      memberAuthNotice = code === "nickname_taken" ? "Этот игровой никнейм уже занят." : code === "invalid_password" ? "Пароль должен содержать не менее 8 символов." : "Не удалось создать аккаунт. Попробуй ещё раз.";
      render(); return;
    }
    const session = await supabase.auth.setSession({ access_token: response.data.access_token, refresh_token: response.data.refresh_token });
    if (session.error || !session.data.user) { memberAuthNotice = "Аккаунт создан, но не удалось выполнить вход. Попробуй войти вручную."; render(); return; }
    adminUser = session.data.user;
    await loadMemberAccount();
    memberAuthNotice = "Аккаунт создан. Теперь заполни и отправь заявку на вступление.";
    active = "registration";
    render();
  });
  root.querySelector("#member-login-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const button = event.currentTarget.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Входим…"; }
    const response = await supabase.functions.invoke("nickname-auth", { body: { action: "login", nickname: String(values.nickname || "").trim(), password: values.password } });
    if (response.error || !response.data?.access_token || !response.data?.refresh_token) {
      memberAuthNotice = response.data?.error === "nickname_ambiguous_contact_support" ? "Для этого никнейма найдено несколько старых аккаунтов. Обратись к руководству." : "Неверный игровой никнейм или пароль.";
      render(); return;
    }
    const session = await supabase.auth.setSession({ access_token: response.data.access_token, refresh_token: response.data.refresh_token });
    if (session.error || !session.data.user) { memberAuthNotice = "Не удалось выполнить вход. Попробуй ещё раз."; render(); return; }
    adminUser = session.data.user;
    await loadMemberAccount();
    active = hasSiteAccess() ? "home" : "registration";
    render();
  });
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
    const profileResult = await supabase.from("member_profiles").upsert(profilePayload, { onConflict: "user_id" }).select("*").single();
    if (profileResult.error || !profileResult.data) {
      applicationNotice = "Не удалось сохранить данные: " + (profileResult.error?.message || "профиль не вернулся из базы");
      render();
      return;
    }
    // Use the database value: unapproved self-reported ranks are cleared by
    // the profile guard and must not be trusted in local UI authorization.
    accountProfile = profileResult.data;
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
  root.querySelector("[data-profile-edit-toggle]")?.addEventListener("click",()=>{profileEditOpen=!profileEditOpen;render();});
  root.querySelector("#member-profile-edit")?.addEventListener("submit",async event=>{event.preventDefault();if(!adminUser)return;const v=Object.fromEntries(new FormData(event.currentTarget).entries()),nickname=String(v.nickname||"").trim(),telegram=String(v.telegram||"").trim()||"Не указан";if(nickname.length<2){applicationNotice="Никнейм должен содержать минимум 2 символа.";render();return;}const update=await supabase.from("member_profiles").update({nickname,telegram,updated_at:new Date().toISOString()}).eq("user_id",adminUser.id);if(update.error){applicationNotice="Не удалось сохранить данные: "+update.error.message;render();return;}const appUpdate=await supabase.from("applications").update({nickname,telegram}).eq("user_id",adminUser.id).in("status",["На рассмотрении","Одобрена"]);if(appUpdate.error){applicationNotice="Профиль обновлён, но карточка заявки не обновилась: "+appUpdate.error.message;}else{applicationNotice="Личные данные успешно обновлены.";profileEditOpen=false;}await loadMemberAccount();render();});
  root.querySelector("[data-account-signout]")?.addEventListener("click", async () => { await supabase.auth.signOut(); adminUser = null; isFamilyAdmin = false; accountProfile = null; myApplications = []; notifications = []; active = "registration"; render(); });
  root.querySelector("[data-admin-toggle]")?.addEventListener("click", () => { adminPanelOpen = !adminPanelOpen; render(); });
  root.querySelector("#admin-login-form")?.addEventListener("submit", async event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const result = await supabase.auth.signInWithPassword({ email: values.email, password: values.password }); if (result.error) { adminNotice = "Не удалось войти. Проверь email и пароль."; render(); return; } adminUser = result.data.user; await refreshAdminApplications(); });
  root.querySelector("#admin-signup-form")?.addEventListener("submit", async event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const result = await supabase.auth.signUp({ email: values.email, password: values.password, options: { emailRedirectTo: "https://emelanovaroslav48-pixel.github.io/masters-family-system/" } }); adminNotice = result.error ? "Не удалось создать аккаунт: " + result.error.message : "Аккаунт создан. Подтверди почту, затем сообщи мне email для выдачи доступа."; render(); });
  root.querySelector("[data-refresh-applications]")?.addEventListener("click", refreshAdminApplications);
  root.querySelectorAll("[data-review]").forEach(button => button.addEventListener("click", async () => {
    if (!adminUser || (!isFamilyAdmin && seniorStaffRank() < 9.5)) return;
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
  root.querySelectorAll("[data-rank-section]").forEach(button => button.addEventListener("click", async () => { activeRankSection = button.dataset.rankSection; if(activeRankSection==="Кадровые решения") await refreshPersonnelData(); render(); }));
  const personnelForm=root.querySelector("[data-family-personnel-form]");
  if(personnelForm){
    personnelForm.addEventListener("submit",async event=>{
      event.preventDefault();if(!adminUser||(!isFamilyAdmin&&seniorStaffRank()<9.5))return;
      const values=Object.fromEntries(new FormData(personnelForm).entries()),option=personnelForm.querySelector('[name="target_user_id"] option:checked'),nickname=option?.dataset.nickname||"",reason=String(values.reason||"").trim();
      const person=(data.familyMembers||[]).find(p=>p.authUserId===values.target_user_id);
      const currentIndex=(data.members||[]).findIndex(m=>!m.vacant&&String(m.nickname||"").toLowerCase()===nickname.toLowerCase());
      const current=currentIndex>=0?data.members[currentIndex]:null;
      const roleIndex=values.target_role===""||values.target_role===undefined?-2:Number(values.target_role),role=roleIndex>=0?data.members[roleIndex]:null;
      if(!person||!nickname||reason.length<5){personnelNotice="Проверь участника и основание решения.";render();return;}
      if(roleIndex>=0&&!role){personnelNotice="Выбранная должность не найдена в действующей структуре.";render();return;}
      const roleRank=Number(String(role?.rank||"").replace(/[^0-9.]/g,""))||0;
      if(!isFamilyAdmin&&role&&roleRank>9){personnelNotice="Ранг 9.5 может назначать только на должности до [9] включительно.";render();return;}
      if(role&&!role.vacant&&String(role.nickname||"").toLowerCase()!==nickname.toLowerCase()){personnelNotice="Эта должность уже занята другим участником. Выбери вакантную должность.";render();return;}
      if(role&&current&&currentIndex===roleIndex){personnelNotice="Участник уже занимает эту должность.";render();return;}
      if(roleIndex===-1&&!current){personnelNotice="У участника нет действующей должности, от которой можно освободить.";render();return;}
      const requestedRank=String(values.to_rank||"").trim();
      const requestedRankNumber=Number(requestedRank.replace(/[^0-9.]/g,""))||0;
      if(!isFamilyAdmin&&requestedRank&&requestedRankNumber>9){personnelNotice="Ранг 9.5 может назначать ранги только до [9] включительно.";render();return;}
      const nextPosition=role?role.position:(roleIndex===-1?"":"");
      const nextGroup=role?role.group||"":(roleIndex===-1?"":"");
      const positionChanged=roleIndex===-1||(role&&(!current||current.position!==nextPosition||String(current.group||"")!==String(nextGroup)));
      const currentRank=String(person.rank||current?.rank||"").trim();
      const currentRankNumber=Number(currentRank.replace(/[^0-9.]/g,""))||0;
      if(!isFamilyAdmin&&currentRankNumber>9){personnelNotice="Ранг 9.5 не может изменять должности участников рангов [9.5] и [10].";render();return;}
      const nextRank=requestedRank||(role?.rank?String(role.rank):currentRank);
      // Назначенный ранг должности тоже должен синхронизироваться с профилем.
      const rankChanged=!!nextRank&&nextRank!==currentRank;
      if(!positionChanged&&!rankChanged){personnelNotice="Изменений нет. Выбери новую должность, освобождение или укажи другой ранг.";render();return;}
      const silentSync=values.silent_sync==="yes";
      const eventType=silentSync?"Синхронизация должности":positionChanged?(roleIndex===-1?"Освобождение от должности":current?"Перевод":"Назначение"):"Изменение ранга";
      const payload={target_user_id:values.target_user_id,target_nickname:nickname,event_type:eventType,from_position:current?.position||"",to_position:positionChanged?nextPosition:(current?.position||""),from_group:current?.group||"",to_group:positionChanged?nextGroup:(current?.group||""),from_rank:currentRank,to_rank:rankChanged?nextRank:"",event_date:values.event_date,decree_number:String(values.decree_number||"").trim(),reason,created_by:adminUser.id,created_by_nickname:accountProfile?.nickname||adminUser.email||"Руководство"};
      let personnelRankRequestId=null;
      if(rankChanged){
        // Триггер БД требует предварительную кадровую заявку для ранга [9.5].
        if(!isFamilyAdmin){
          const pending=await supabase.from("rank_requests").insert({user_id:values.target_user_id,nickname,current_rank:currentRank||"Не указан",requested_rank:nextRank,reason,status:"На рассмотрении",criteria:{leadership_personnel:true}}).select("id").maybeSingle();
          if(pending.error||!pending.data){personnelNotice="Не удалось подготовить изменение ранга: "+(pending.error?.message||"кадровая запись не создана");render();return;}
          personnelRankRequestId=pending.data.id;
        }
        // The approved application is the source of truth. Its database trigger
        // synchronizes member_profiles.game_rank in the same transaction.
        const applicationSync=await supabase.from("applications").update({game_rank:nextRank}).eq("user_id",values.target_user_id).eq("status","Одобрена").select("user_id").maybeSingle();
        if(applicationSync.error||!applicationSync.data){
          if(personnelRankRequestId)await supabase.from("rank_requests").update({status:"Отклонена",admin_note:"Не удалось синхронизировать карточку участника.",reviewed_at:new Date().toISOString(),reviewed_by:adminUser.id}).eq("id",personnelRankRequestId);
          personnelNotice="Не удалось синхронизировать ранг с карточкой состава: "+(applicationSync.error?.message||"одобренная заявка не найдена");render();return;
        }
        if(personnelRankRequestId){
          const approved=await supabase.from("rank_requests").update({status:"Одобрена",reviewed_at:new Date().toISOString(),reviewed_by:adminUser.id}).eq("id",personnelRankRequestId);
          if(approved.error){personnelNotice="Ранг обновлён, но не удалось закрыть кадровую запись: "+approved.error.message;render();return;}
        }
      }
      const button=personnelForm.querySelector('button[type="submit"]');
      if(button){button.disabled=true;button.textContent="Сохраняем решение…";}
      try{
        // Не запрашиваем RETURNING: для кадрового INSERT достаточно подтверждения API,
        // а дополнительный SELECT не должен блокировать само назначение.
        const result=await supabase.from("family_personnel_events").insert(payload).abortSignal(AbortSignal.timeout(20000));
        if(result.error){
          personnelNotice="Не удалось сохранить кадровое решение: "+result.error.message+(result.error.code?" ["+result.error.code+"]":"");
        }else{
          personnelNotice=silentSync?"Должность восстановлена в составе сайта без нового указа и публичной записи.":rankChanged?"Кадровое решение сохранено. Новый ранг обновлён в профиле и составе участника.":"Назначение сохранено. Игровой ранг не изменён.";
          // Уведомления и журнал действий — дополнительные операции; их сбой
          // не должен отменять отображение результата кадрового INSERT.
          if(!silentSync){
            try{await sendNotification(values.target_user_id,"Кадровое решение внесено в личное дело",eventType+" · "+reason,"info","profile");}catch(notificationError){console.warn("Personnel notification failed",notificationError);}
          }
          try{await writeAdminLog(silentSync?"Техническое восстановление должности":"Кадровое решение: "+eventType,values.target_user_id,nickname,{from_position:payload.from_position,to_position:payload.to_position,from_rank:payload.from_rank,to_rank:payload.to_rank,reason,decree_number:payload.decree_number});}catch(logError){console.warn("Personnel audit log failed",logError);}
          try{await refreshAdminActionLogs();}catch(logRefreshError){console.warn("Personnel audit refresh failed",logRefreshError);}
          await refreshPersonnelData();
          await refreshApprovedMembers();
        }
      }catch(saveError){
        console.error("Personnel decision save failed",saveError);
        personnelNotice="Сохранение прервано: "+(saveError?.message||String(saveError));
      }finally{
        render();
      }
    });
  }
  root.querySelector("#rank-target-select")?.addEventListener("change", event => { selectedRankTarget = Number(event.currentTarget.value); rankNotice = ""; render(); });
  root.querySelectorAll("[data-admin-section]").forEach(button => button.addEventListener("click", async () => { activeAdminSection = button.dataset.adminSection; if (activeAdminSection === "Журнал действий") await refreshAdminActionLogs(); if (activeAdminSection === "Заявки") { await refreshAdminApplications(); await refreshRankRequests(); } if (activeAdminSection === "Взыскания") await refreshDisciplineData(); render(); }));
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
    if (!adminUser || (!isFamilyAdmin && seniorStaffRank() < 9.5)) return;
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
    if (!isFamilyAdmin && next > 9) { rankNotice = "Ранг 9.5 может повышать участников только до [9] включительно."; render(); return; }
    if (!isFamilyAdmin && current > 9) { rankNotice = "Ранг 9.5 не может изменять ранги [9.5] и [10]."; render(); return; }
    if (Number.isFinite(current) && next === current) { rankNotice = "У участника уже установлен этот ранг."; render(); return; }
    const button = form.querySelector('button[type="submit"]');
    if (button) { button.disabled = true; button.textContent = "Сохраняем решение…"; }
    let deputyRequestId = null;
    if (!isFamilyAdmin) {
      const pendingInsert = await supabase.from("rank_requests").insert({ user_id: userId, nickname, current_rank: currentRank, requested_rank: requestedRank, reason, status: "На рассмотрении", criteria: { leadership_manual: true } }).select("id").maybeSingle();
      if (pendingInsert.error || !pendingInsert.data) { rankNotice = "Не удалось создать запись кадрового решения: " + (pendingInsert.error?.message || "запись не создана"); render(); return; }
      deputyRequestId = pendingInsert.data.id;
    }
    // Update the approved application first; the database trigger synchronizes
    // the profile rank atomically with this change.
    const appUpdate = await supabase.from("applications").update({ game_rank: requestedRank }).eq("user_id", userId).eq("status", "Одобрена").select("user_id").maybeSingle();
    if (appUpdate.error || !appUpdate.data) {
      if (deputyRequestId) await supabase.from("rank_requests").update({ status: "Отклонена", admin_note: "Не удалось изменить карточку участника.", reviewed_at: new Date().toISOString(), reviewed_by: adminUser.id }).eq("id", deputyRequestId);
      rankNotice = "Не удалось изменить ранг: " + (appUpdate.error?.message || "одобренная заявка участника не найдена."); render(); return;
    }
    let historyError = null;
    if (deputyRequestId) {
      const historyUpdate = await supabase.from("rank_requests").update({ status: "Одобрена", reviewed_at: new Date().toISOString(), reviewed_by: adminUser.id }).eq("id", deputyRequestId);
      historyError = historyUpdate.error;
    } else {
      const historyInsert = await supabase.from("rank_requests").insert({ user_id: userId, nickname, current_rank: currentRank, requested_rank: requestedRank, reason, status: "Одобрена", reviewed_at: new Date().toISOString(), reviewed_by: adminUser.id, criteria: { leadership_decision: true } });
      historyError = historyInsert.error;
    }
    if (historyError) rankNotice = "Ранг обновлён, но не удалось записать историю: " + historyError.message;
    else rankNotice = "Ранг участника успешно назначен решением руководства.";
    await recordPersonnelEvent({target_user_id:userId,target_nickname:nickname,event_type:"Изменение ранга",from_rank:currentRank,to_rank:requestedRank,reason,event_date:new Date().toISOString().slice(0,10),created_by:adminUser.id,created_by_nickname:accountProfile?.nickname||adminUser.email||"Руководство"});
    await sendNotification(userId, "Изменён игровой ранг", "Руководство изменило твой ранг: " + rankDisplay(currentRank) + " → " + rankDisplay(requestedRank) + ". Основание: " + reason, "rank", "profile");
    await writeAdminLog("Ручное изменение ранга", userId, nickname, { from_rank: currentRank, to_rank: requestedRank, reason });
    await refreshAdminActionLogs();
    await refreshApprovedMembers();
    await refreshRankRequests();
    render();
  });
  root.querySelector("[data-refresh-ranks]")?.addEventListener("click", async () => { await refreshRankRequests(); render(); });
  root.querySelectorAll("[data-rank-review]").forEach(button => button.addEventListener("click", async () => {
    if (!adminUser) return;
    const id = button.dataset.rankReview;
    const request = rankRequests.find(item => item.id === id);
    if (!request || (!isFamilyAdmin && !(seniorStaffRank() >= 9.5 && Number(String(request.requested_rank || "").replace(/[^0-9.]/g, "")) <= 9))) return;
    const note = root.querySelector("[data-rank-note=\"" + id + "\"]")?.value?.trim() || "";
    button.disabled = true;
    if (button.dataset.status === "Одобрена") {
      // The application is authoritative; its trigger updates the profile rank
      // in the same transaction, avoiding a partially synchronized account.
      const appUpdate = await supabase.from("applications").update({ game_rank: request.requested_rank }).eq("user_id", request.user_id).eq("status", "Одобрена").select("user_id").maybeSingle();
      if (appUpdate.error || !appUpdate.data) { rankNotice = "Не удалось обновить ранг участника: " + (appUpdate.error?.message || "одобренная заявка не найдена"); render(); return; }
    }
    const result = await supabase.from("rank_requests").update({ status: button.dataset.status, admin_note: note, reviewed_at: new Date().toISOString(), reviewed_by: adminUser.id }).eq("id", id);
    if (result.error) rankNotice = "Не удалось сохранить решение: " + result.error.message;
    else {
      const approved = button.dataset.status === "Одобрена";
      rankNotice = approved ? "Повышение одобрено. Ранг участника обновлён." : "Заявка отклонена.";
      if(approved)await recordPersonnelEvent({target_user_id:request.user_id,target_nickname:request.nickname,event_type:"Изменение ранга",from_rank:request.current_rank,to_rank:request.requested_rank,reason:note||request.reason,event_date:new Date().toISOString().slice(0,10),created_by:adminUser.id,created_by_nickname:accountProfile?.nickname||adminUser.email||"Руководство"});
      await sendNotification(request.user_id, approved ? "Повышение одобрено" : "Заявка на повышение отклонена", approved ? "Руководство одобрило повышение до " + rankDisplay(request.requested_rank) + "." : (note || "Руководство отклонило заявку на повышение."), approved ? "success" : "warning", "profile");
      await writeAdminLog(approved ? "Одобрение повышения" : "Отклонение заявки на повышение", request.user_id, request.nickname, { from_rank: request.current_rank, to_rank: request.requested_rank, reason: note || request.reason });
      await refreshAdminActionLogs();
    }
    await refreshRankRequests();
    await refreshApprovedMembers();
    if (adminUser) await loadMemberAccount();
    render();
  }));
  root.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", async () => {
    active = button.dataset.tab;
    if (active === "council" && adminUser) await refreshCouncilData();
    if (active === "events") await refreshFamilyEvents();
    if (active === "decrees") { if (adminUser) { await refreshCouncilData(); await refreshPersonnelData(); } await refreshFamilyDocuments(); }
    if (active === "discipline" && adminUser) await refreshDisciplineData();
    if (active === "ranks" && adminUser) await refreshPersonnelData();
    render();
  }));
  root.querySelector("[data-refresh-discipline]")?.addEventListener("click",async()=>{await refreshDisciplineData();render();});
}

render();
let notificationRefreshBusy=false;
async function refreshNotificationsOnReturn(){
  if(!adminUser||notificationRefreshBusy||document.visibilityState==="hidden")return;
  notificationRefreshBusy=true;
  const before=notifications.map(n=>n.id+":"+n.is_read).join("|");
  await refreshNotifications();
  const after=notifications.map(n=>n.id+":"+n.is_read).join("|");
  notificationRefreshBusy=false;
  if(before!==after||active==="notifications")render();
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")refreshNotificationsOnReturn();});
window.addEventListener("focus",refreshNotificationsOnReturn);
(async () => {
  const session = await supabase.auth.getSession();
  adminUser = session.data.session?.user || null;
  if (adminUser) await loadMemberAccount();
  if (hasSiteAccess()) {
    const contentResult = await supabase.from("site_content").select("content").eq("id", true).single();
    if (contentResult.error || !contentResult.data?.content) throw new Error("Не удалось получить защищённые данные портала");
    const json = contentResult.data.content;
    data = { ...data, ...json };
    personnelBaseRoster = (json.members || []).map(m => ({ ...m, profile: m.profile ? { ...m.profile } : m.profile }));
    await refreshApprovedMembers();
    await refreshFamilyDocuments();
    await refreshFamilyAnnouncements();
    await refreshFamilyLotteries();
  }
  render();
})().catch(() => { loadError = true; render(); });
