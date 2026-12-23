import {canVoteFixture} from './vote-access.js';
import {euro,pts,escapeHtml as h,byId,validateLineup,transferPlan,originalPlayerUsage,brokerEstimate,pickUpcoming,parseDelimited,rowsFromTable} from './logic.js';
import {availabilityBadge,availabilityWarning} from './availability.js';
import {callupBadge,callupSummary} from './callups.js';
import {formBadge,compareButton,comparisonPanel} from './insights-view.js';
import {playerForm} from './insights.js';
import {simulatorPanel,idealTeamPanel} from './strategy-view.js';
import {homeExperience,guidePage,deadline,countdown} from './experience.js';
import {courtLineup,popularityPanel,analyticsPage,recordsPanel} from './analytics-view.js';
import {rankingMoves} from './ranking-trends.js';
import {brokerEuros,brokerRankRows} from './broker-ranking.js';
import {navIcon} from './nav-icons.js';

const cfg=window.FANTASY_CONFIG||{};
const root=document.querySelector('#root');
const state={client:null,session:null,page:'home',data:null,draft:[],search:'',filter:'all',compareIds:[],rankRound:'general',rankMode:'points',analyticsSort:'fantasy_points',analyticsMode:'per_game',guideStep:0,installHelp:false,modal:null,rawPdf:'',importRows:null,unmatchedStatsPlayers:[],loading:false,authMode:'password',recoveringPassword:false,mobileMenuOpen:false,marketTool:'compare',marketSort:'price-desc',adminTab:'partido'};
const LOGO='<img class="brand-emblem" src="assets/redeiras-logo.webp" alt="Escudo do CB Redeiras">';
const NAV=[['home','⌂','Inicio'],['market','◫','Mercado'],['team','▣','O meu equipo'],['ranking','♛','Clasificación'],['analytics','◈','Estatísticas'],['calendar','▦','Calendario'],['vote','✦','Votación'],['guide','?','Guía'],['admin','⚙','Administración']];
function toast(message,error=false){document.querySelector('.toast')?.remove();const div=document.createElement('div');div.className='toast'+(error?' error':'');div.textContent=message;div.setAttribute('role',error?'alert':'status');div.setAttribute('aria-live',error?'assertive':'polite');document.body.append(div);setTimeout(()=>div.remove(),6000);}
const dateText=(v,opts={day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})=>v?new Intl.DateTimeFormat('gl-ES',{timeZone:'Europe/Madrid',...opts}).format(new Date(v)):'Horario por confirmar';
const euroShort=n=>new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format((n||0)/1000000)+' M€';
const admin=()=>state.data?.role==='admin';
const current=()=>{const result=pickUpcoming(state.data.fixtures,state.data.season);return {...result,open:Boolean(state.data.season?.active&&result.open)};};
const player=(id)=>state.data?.playerMap[id];
const prices=()=>state.data?.prices||{};
const option=(value,label,selected='')=>'<option value="'+h(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+h(label)+'</option>';
const pageHeader=(title,subtitle='',extras='')=>'<div class="heading"><div><span class="eyebrow">FANTASY CB REDEIRAS / 2026-27</span><h1>'+h(title)+'</h1><p>'+h(subtitle)+'</p></div>'+extras+'</div>';
const panel=(content,extra='')=>'<section class="panel '+extra+'">'+content+'</section>';
const empty=(message,emoji='◌')=>'<div class="empty-state"><div class="symbol">'+emoji+'</div>'+h(message)+'</div>';
const playerAvatar=(p,extra='')=>{
 const url=state.data?.photoUrls?.[p.id];
 return '<span class="playerlogo '+h(extra)+'">'+(url?'<img class="playerphoto" loading="lazy" alt="Foto de '+h(p.name)+'" src="'+h(url)+'">':h(p.name.slice(0,2).toUpperCase()))+'</span>';
};
const person=(p)=>'<div class="person">'+playerAvatar(p)+'<div><b>'+h(p.name)+'</b><div class="mini muted">'+h(p.positions.join(' · '))+'</div>'+availabilityBadge(p)+callupBadge(state.data,current().pending,p.id)+'</div></div>';
const friendlyError=(error)=>error?.message||String(error||'Erro descoñecido');
async function rpc(name,args){const {data,error}=await state.client.rpc(name,args);if(error)throw error;return data;}
async function query(table,columns='*',filter=()=>{}){const r=await filter(state.client.from(table).select(columns));if(r.error)throw r.error;return r.data||[];}

function renderAuth(){
 const good=!!(cfg.url&&cfg.key);
 const mode=state.authMode||'password';
 const title=mode==='setup'?'Crear contrasinal':mode==='reset'?'Recuperar contrasinal':'Entra no Fantasy';
 const description=mode==='setup'?'Xa recibiches unha invitación? Solicita unha ligazón de correo para crear a túa primeira contrasinal.':mode==='reset'?'Enviarémosche unha ligazón para establecer unha contrasinal nova.':'Introduce o correo da túa invitación e a túa contrasinal para acceder.';
 const emailField='<div class="field"><label for="auth-email">Correo electrónico</label><input id="auth-email" name="email" type="email" required autocomplete="email" placeholder="nome@exemplo.com"></div>';
 const passwordField='<div class="field"><label for="auth-password-input">Contrasinal</label><input id="auth-password-input" name="password" type="password" required autocomplete="current-password" placeholder="A túa contrasinal" minlength="8"></div>';
 const primary=mode==='setup'?'Enviar ligazón para crear contrasinal':mode==='reset'?'Enviar correo de recuperación':'Iniciar sesión';
 const form=mode==='setup'?'auth-setup':mode==='reset'?'auth-reset':'auth-password';
 const extras=mode==='password'
   ?'<div class="auth-extras"><button type="button" class="auth-link" data-auth-mode="reset">Esqueciches a contrasinal?</button><button type="button" class="auth-link" data-auth-mode="setup">Primeiro acceso ou sen contrasinal?</button></div>'
   :'<div class="auth-extras"><button type="button" class="auth-link" data-auth-mode="password">Volver a iniciar sesión</button></div>';
 root.innerHTML='<div class="auth-page"><section class="auth-art"><div class="brand">'+LOGO+'<div><b>FANTASY REDEIRAS</b><small>O XOGO DO NOSO CLUB</small></div></div><h1>O teu quinteto.<br>A túa estratexia.</h1><p>Constrúe o teu equipo con 6 millóns virtuais, segue o bróker e compite cos demais redeiristas. Acceso gratuíto e por invitación.</p><div class="actions"><span class="tag">18 xogadores</span><span class="tag">5 no quinteto</span><span class="tag">3 cambios/xornada</span></div></section><section class="auth-form"><div class="panel"><span class="eyebrow">TEMPADA 2026/27</span><h2>'+title+'</h2><p>'+description+'</p>'+(!good?'<div class="notice">Falta configurar a conexión segura co servidor.</div>':'<form id="'+form+'" class="auth-fields">'+emailField+(mode==='password'?passwordField:'')+'<button class="btn primary full" type="submit">'+primary+' →</button><div class="auth-feedback" role="status" aria-live="polite" hidden></div></form>'+extras)+'<p class="mini">Só persoas invitadas polo CB Redeiras. Sen apostas nin premios económicos.</p><hr class="separator"><div class="actions"><a href="legal.html">Aviso legal e privacidade</a></div></div></section></div>';
}
function securityPage(){
 return pageHeader(state.recoveringPassword?'Recupera a contrasinal':'Contrasinal da conta',
   'Establece ou actualiza a túa contrasinal para poder iniciar sesión sen recibir unha ligazón cada vez.')+
 panel('<form id="auth-set-password" class="auth-fields" style="max-width:450px"><div class="field"><label for="security-new-password">Nova contrasinal</label><input id="security-new-password" type="password" name="password" autocomplete="new-password" minlength="10" maxlength="128" required placeholder="Mínimo 10 caracteres"></div><div class="field"><label for="security-confirm-password">Confirmar contrasinal</label><input id="security-confirm-password" type="password" name="confirm" autocomplete="new-password" minlength="10" maxlength="128" required placeholder="Repite a contrasinal"></div><p class="help">Usa unha contrasinal única de polo menos 10 caracteres. Nunca compartas a túa contrasinal co club.</p><button class="btn primary" type="submit">Gardar contrasinal</button></form>');
}
function renderForbidden(){
 root.innerHTML='<div class="auth-page"><section class="auth-art"><div class="brand">'+LOGO+'<div><b>FANTASY REDEIRAS</b><small>ÁREA DE PARTICIPANTES</small></div></div><h1>Acceso por invitación.</h1><p>A túa conta está autenticada, pero aínda non está autorizada no club.</p></section><div class="auth-form"><div class="panel"><h2>Pendente de activación</h2><p>O administrador do CB Redeiras debe asociar a túa conta á competición. Contacta con cbaloncestoredeiras@gmail.com.</p><button class="btn full" data-action="logout">Saír</button></div></div></div>';
}
function shell(body){
 const d=state.data,{pending,open}=current(),hasTeam=!!d.team;
 const status=open?'Mercado aberto':'Mercado pechado';
 const nav=NAV.filter(n=>n[0]!=='admin'||admin());
 const mobilePrimary=nav.filter(n=>['home','market','team','ranking'].includes(n[0]));
 const mobileSecondary=nav.filter(n=>['calendar','vote','guide','analytics','admin'].includes(n[0]));
 const moreActive=['calendar','vote','guide','analytics','admin','security'].includes(state.page);
 const navButton=n=>'<button type="button" class="nav '+(state.page===n[0]?'active':'')+'" data-page="'+n[0]+'" aria-label="'+h(n[2])+'" title="'+h(n[2])+'" '+(state.page===n[0]?'aria-current="page"':'')+'><span class="sym" aria-hidden="true">'+navIcon(n[0])+'</span><span class="nav-label">'+n[2]+'</span>'+(n[0]==='team'&&!hasTeam?'<span class="smallmark">NOVO</span>':'')+'</button>';
 const bottomButton=n=>'<button type="button" class="'+(state.page===n[0]?'active':'')+'" data-page="'+n[0]+'" '+(state.page===n[0]?'aria-current="page"':'')+'><span aria-hidden="true">'+navIcon(n[0])+'</span>'+n[2]+'</button>';
 const moreMenu=
 '<div class="mobile-more-backdrop" data-overlay="mobile-more" '+(state.mobileMenuOpen?'':'hidden')+'><section class="mobile-more-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-more-title"><div class="row"><h2 id="mobile-more-title">Máis opcións</h2><button type="button" class="btn secondary menuclose" data-action="close-more" aria-label="Pechar menú">Pechar ×</button></div><nav class="mobile-more-links" aria-label="Outras seccións">'+mobileSecondary.map(n=>'<button type="button" data-page="'+n[0]+'" class="mobile-more-link '+(state.page===n[0]?'active':'')+'"><span aria-hidden="true">'+navIcon(n[0])+'</span>'+n[2]+'</button>').join('')+'</nav><hr class="separator"><div class="mobile-account"><div><b>'+h(d.alias||'Participante')+'</b><small>'+h(state.session.user.email)+'</small></div><div class="actions"><button class="btn secondary" data-action="set-alias">Editar alias</button><button class="btn secondary" data-action="password-page">Contrasinal</button><button class="btn outline" data-action="logout">Saír</button></div></div></section></div>';
 root.innerHTML='<a href="#main-content" class="skip-link">Saltar ao contido principal</a><div class="layout"><aside class="sidebar"><div class="brand">'+LOGO+'<div class="brand-words"><b>FANTASY</b><small>CB REDEIRAS</small></div></div><div class="navgroup">COMPETICIÓN</div><nav class="sidebar-links" aria-label="Navegación principal">'+nav.map(navButton).join('')+'</nav><div class="sidefoot"><b>'+h(d.alias||'Participante')+'</b><small>'+h(state.session.user.email)+'</small><button data-action="set-alias" aria-label="Editar alias" title="Editar alias"><span aria-hidden="true">✎</span> <span class="side-action-label">Editar alias</span></button> <button data-action="password-page" aria-label="Configurar contrasinal" title="Contrasinal"><span aria-hidden="true">⚿</span> <span class="side-action-label">Contrasinal</span></button> <button data-action="logout" aria-label="Pechar sesión" title="Saír"><span aria-hidden="true">↪</span> <span class="side-action-label">Saír</span></button></div></aside><div class="content"><header class="topbar"><div class="topbar-match"><span class="eyebrow">XORNADA '+h(pending?.round_number||'—')+'</span><b>'+h(pending?.opponent||'CB Redeiras')+'</b></div><div class="topright"><span class="pill '+(open?'':'negative')+'">'+status+'</span><button type="button" class="avatar" data-action="password-page" title="Contrasinal da conta" aria-label="Abrir a configuración da conta">'+h((d.alias||'R').slice(0,1).toUpperCase())+'</button></div></header><main id="main-content" tabindex="-1" class="container">'+body+'<footer class="foot">© CB Redeiras · Competición gratuíta · Prezos virtuais <a href="legal.html">Legal e privacidade</a></footer></main></div><nav class="mobilebar" aria-label="Navegación móbil">'+mobilePrimary.map(bottomButton).join('')+'<button type="button" data-action="mobile-more" aria-haspopup="dialog" aria-expanded="'+(state.mobileMenuOpen?'true':'false')+'" class="'+(moreActive?'active':'')+'"><span aria-hidden="true">☰</span>Máis</button></nav>'+moreMenu+'</div>';
}

function home(){
 const d=state.data,{pending,open}=current(),status=deadline(state);
 const myRow=d.team?d.leaderboard.find(t=>t.team_id===d.team.id):null;
 const points=myRow?Number(myRow.total_points||0):0;
 const rank=myRow?.position==null?'—':myRow.position+' / '+d.leaderboard.length;
 const rosterValue=d.roster.reduce((n,id)=>n+Number(d.prices[id]||0),0);
 const balance=d.team?Number(d.team.cash||0):6000000;
 const changesUsed=originalPlayerUsage(d.transferStatus,d.roster,d.roster,d.transfers,pending?.round_number).used;
 const changesLeft=d.team?Math.max(0,3-changesUsed):3;
 const gameLabel=pending?.opponent?'CB Redeiras · '+h(pending.opponent):'Próximo partido por confirmar';
 const closeLabel=status.status==='open'?countdown(status.ms):
   status.status==='closed'?'Mercado pechado':'Consulta o calendario';
 const cta=d.team?'Ver o meu quinteto':'Crear o meu quinteto';
 const allRows=d.leaderboard||[];
 const lastFinalized=d.fixtures.filter(f=>f.status==='finalized').sort((a,b)=>Number(b.round_number)-Number(a.round_number))[0];
 const lastWeek=lastFinalized&&d.team?(d.weeklyRanking||[]).find(r=>r.team_id===d.team.id&&Number(r.round_number)===Number(lastFinalized.round_number)):null;
 return pageHeader('A túa xornada','Os datos que importan para competir, nun só lugar.',
   '<div class="actions"><button class="btn primary" data-page="market">Abrir mercado</button></div>')+
 '<section class="dashboard-match-hero" aria-label="Estado da xornada e acceso ao quinteto">'+
 '<div class="dashboard-match-content"><span class="dashboard-kicker">TEMPADA 26/27 · XORNADA '+h(pending?.round_number||'—')+'</span>'+
 '<h2>Todo listo para competir.</h2>'+
 '<p class="dashboard-match-rival">'+gameLabel+'</p>'+
 '<div class="dashboard-match-meta"><span class="tag '+(open?'good':'warn')+'">'+(open?'Mercado aberto':'Mercado pechado')+'</span>'+
 '<span class="dashboard-deadline">'+h(closeLabel)+'</span></div>'+
 '<button class="btn primary" data-page="'+(d.team?'team':'market')+'">'+cta+'</button></div>'+
 '<aside class="dashboard-performance">'+
 '<img class="dashboard-match-emblem" src="assets/redeiras-logo.webp" alt="" loading="lazy">'+
 '<div class="dashboard-performance-score"><span>'+(lastWeek?'ÚLTIMA XORNADA · X'+lastFinalized.round_number:'PUNTOS TOTAIS')+'</span>'+
 '<strong>'+(lastWeek?pts(lastWeek.round_points):pts(points))+'</strong><small>puntos Fantasy</small>'+
 (myRow?.position?'<em>'+h(myRow.position)+'º posto xeral</em>':'')+'</div></aside></section>'+
 '<div class="grid four dashboard-kpis" aria-label="Resumo do equipo">'+[
   ['A túa posición',rank,'Clasificación xeral'],
   ['Puntos Fantasy',pts(points),'Xornadas publicadas'],
   ['Patrimonio',euroShort(rosterValue+balance),'Quinteto + efectivo'],
   ['Cambios dispoñibles',String(changesLeft)+' / 3','Esta xornada']
 ].map(k=>panel('<div class="kpi-label">'+h(k[0])+'</div><div class="kpi">'+h(k[1])+'</div><div class="kpi-caption">'+h(k[2])+'</div>')).join('')+'</div>'+
 '<div class="grid two dashboard-snapshots">'+
 panel('<div class="row"><h2>Próximo encontro</h2><span class="tag">'+(pending?(pending.is_home?'NA CASA':'FÓRA'):'PENDENTE')+'</span></div>'+
 (pending?'<p class="dashboard-opponent">'+gameLabel+'</p><p>'+h(dateText(pending.starts_at))+'</p>':empty('Horario aínda por confirmar'))+
 '<button class="btn secondary" data-page="calendar">Ver calendario</button>')+
 panel('<div class="row"><h2>Clasificación · Top 5</h2><button class="btn small outline" data-page="ranking">Ver toda</button></div>'+
 (allRows.length?allRows.slice(0,5).map(x=>'<div class="dashboard-ranking-row '+(d.team?.id===x.team_id?'mine':'')+'"><span>'+h(x.position)+'. '+h(x.team_name)+'</span><b>'+pts(x.total_points)+' pts</b></div>').join(''):empty('Aínda non hai equipos inscritos','♙')))+
 '</div>'+homeExperience(state);
}
function marketTable(){
 const d=state.data,round=current().pending?.round_number||5;
 const called=new Set(d.callups.filter(c=>c.fixture_id===current().pending?.id).map(c=>c.player_id));
 const pPopularity=new Map((d.popularity||[]).map(x=>[x.player_id,Number(x.pick_percent)||0]));
 const form=new Map(d.players.map(p=>[p.id,playerForm(p.id,d.fixtures,d.stats).recentAverage]));
 const sorted=(a,b)=>{
   const priceA=Number(prices()[a.id]||0),priceB=Number(prices()[b.id]||0);
   if(state.marketSort==='price-asc')return priceA-priceB||a.name.localeCompare(b.name);
   if(state.marketSort==='form-desc')return (form.get(b.id)??-999)-(form.get(a.id)??-999)||a.name.localeCompare(b.name);
   if(state.marketSort==='popularity-desc')return (pPopularity.get(b.id)||0)-(pPopularity.get(a.id)||0)||a.name.localeCompare(b.name);
   return priceB-priceA||a.name.localeCompare(b.name);
 };
 const list=d.players.filter(p=>{
   const matches=state.filter==='all'||p.positions.includes(state.filter)||
    (state.filter==='junior'&&p.category==='junior')||
    (state.filter==='outside'&&p.positions.some(x=>['BA','ES','AL'].includes(x)))||
    (state.filter==='inside'&&p.positions.some(x=>['AP','P'].includes(x)))||
    (state.filter==='called'&&called.size>=3&&called.has(p.id));
   return matches&&p.name.toLowerCase().includes(state.search.toLowerCase());
 }).sort(sorted);
 const draft=state.draft;
 const controls=(p)=>p.available_from_round>round
  ?'<span class="tag warn">Desde X'+p.available_from_round+'</span>'
  :'<button type="button" class="btn small '+(draft.includes(p.id)?'danger':'primary')+'" data-action="toggle" data-id="'+p.id+'" aria-label="'+(draft.includes(p.id)?'Quitar ':'Fichar ')+h(p.name)+'">'+(draft.includes(p.id)?'Quitar':'Fichar')+'</button>';
 if(!list.length)return empty('Non se atoparon xogadores cos filtros seleccionados.','⌕');
 const table='<div class="tablewrap market-tablewrap"><table class="table"><thead><tr><th scope="col">Xogador</th><th scope="col">Posicións</th><th scope="col" class="num">Prezo</th><th scope="col">Forma (3P)</th><th scope="col" class="num">Acción</th></tr></thead><tbody>'+
 list.map(p=>'<tr><td>'+person(p)+'</td><td><span class="tag '+(p.category==='junior'?'junior':'')+'">'+(p.category==='junior'?'JÚNIOR · ':'')+h(p.positions.join(' / '))+'</span></td><td class="num"><b>'+euroShort(prices()[p.id])+'</b></td><td>'+formBadge(d,p.id)+'</td><td class="num"><div class="actions action-right"><button type="button" class="btn small secondary" data-player="'+p.id+'">Detalles</button>'+compareButton(p.id,state.compareIds)+controls(p)+'</div></td></tr>').join('')+'</tbody></table></div>';
 const cards='<ul class="market-cards" aria-label="Xogadores dispoñibles">'+list.map(p=>
 '<li class="market-player-card"><div class="market-player-top">'+person(p)+'<span class="tag '+(p.category==='junior'?'junior':'')+'">'+(p.category==='junior'?'JÚNIOR · ':'')+h(p.positions.join(' / '))+'</span></div>'+
 '<div class="market-player-bottom"><div><span class="kpi-label">Prezo</span><strong>'+euroShort(prices()[p.id])+'</strong>'+formBadge(d,p.id)+'</div><div class="actions"><button type="button" class="btn small secondary" data-player="'+p.id+'">Detalles</button>'+compareButton(p.id,state.compareIds)+controls(p)+'</div></div></li>'
 ).join('')+'</ul>';
 return '<div class="market-results">'+table+cards+'</div>';
}

function market(){
 const d=state.data,{pending,open}=current();
 const isFirst=!d.team,summary=validateLineup(state.draft,d.playerMap,prices());
 const plan=d.team?transferPlan(d.roster,state.draft,d.team.cash,prices()):{cashAfter:6000000-summary.cost,changes:0};
 const usage=originalPlayerUsage(d.transferStatus,d.roster,state.draft,d.transfers,pending?.round_number);
 const used=usage.used;
 const remaining=usage.remainingAfter;
 const legal=summary.valid&&plan.cashAfter>=0&&(!d.team||usage.valid);
 const active=['compare','simulate','popularity'].includes(state.marketTool)?state.marketTool:'compare';
 const marketTools=[
  ['compare','Comparador',comparisonPanel(d,state.compareIds,person)],
  ['simulate','Simulador',simulatorPanel(d,state.draft,pending?.round_number||d.season.start_round,open)],
  ['popularity','Popularidade',popularityPanel(d)]
 ];
 const toolTabs='<div class="market-tool-tabs" role="tablist" aria-label="Ferramentas do mercado">'+
  marketTools.map(t=>'<button type="button" role="tab" class="market-tool-tab '+(active===t[0]?'active':'')+
  '" data-market-tool="'+t[0]+'" id="market-tab-'+t[0]+'" aria-controls="market-tool-'+t[0]+'" aria-selected="'+(active===t[0])+'">'+
  h(t[1])+(t[0]==='compare'&&state.compareIds.length?' · '+state.compareIds.length+'/2':'')+'</button>').join('')+'</div>';
 const toolPanels=marketTools.map(t=>'<div class="market-tool-panel" id="market-tool-'+t[0]+'" role="tabpanel" aria-labelledby="market-tab-'+t[0]+'" '+(active===t[0]?'':'hidden')+'>'+t[2]+'</div>').join('');
 return pageHeader('Mercado de fichaxes','Busca xogadores, compara valoracións e prepara os cinco que competirán.')+
 '<div class="market-status-strip"><span><b>Saldo:</b> '+euroShort(isFirst?6000000:d.team.cash)+'</span>'+
 '<span><b>Quinteto:</b> '+state.draft.length+' / 5</span>'+
 '<span><b>Cambios:</b> '+(isFirst?'0':used)+' / '+usage.max+' respecto ao quinteto inicial</span>'+
 '<span class="tag '+(open?'good':'warn')+'">'+(open?'Mercado aberto':'Mercado pechado')+'</span></div>'+
 '<a class="mobile-draft-link" href="#draft-summary"><span>Ver o teu quinteto</span><strong>'+state.draft.length+' / 5 · '+euroShort(summary.cost)+'</strong></a>'+
 '<div class="grid two market-layout"><section class="panel market-panel"><div class="row"><h2>Buscar e fichar xogadores</h2><span class="tag">'+d.players.length+' xogadores</span></div>'+
 '<div class="toolbar"><input id="search" aria-label="Buscar xogador" placeholder="Buscar xogador…" value="'+h(state.search)+'"/>'+
 '<select id="pos-filter" aria-label="Filtrar xogadores por posición">'+
 [['all','Todas as posicións'],['BA','Bases'],['outside','Exteriores'],['inside','Interiores'],['called','Convocados'],['junior','Júniors'],['ES','Escoltas'],['AL','Aleros'],['AP','Ala-pivotes'],['P','Pivotes']].map(v=>option(...v,state.filter)).join('')+
 '</select><select id="market-sort" aria-label="Ordenar xogadores">'+
 [['price-desc','Prezo: maior a menor'],['price-asc','Prezo: menor a maior'],['form-desc','Mellor forma'],['popularity-desc','Máis populares']].map(v=>option(...v,state.marketSort)).join('')+'</select></div>'+
 '<div class="market-filter-chips" role="group" aria-label="Filtros rápidos">'+
 [['all','Todos'],['BA','Bases'],['outside','Exteriores'],['inside','Interiores'],['junior','Júniors'],['called','Convocados']].map(v=>
 '<button type="button" class="market-filter-chip '+(state.filter===v[0]?'active':'')+'" data-market-filter="'+v[0]+'" aria-pressed="'+(state.filter===v[0])+'">'+v[1]+'</button>').join('')+
 '</div>'+
 callupSummary(d,pending)+'<div id="market-table">'+marketTable()+'</div></section>'+
 '<aside id="draft-summary" class="panel draft-panel" tabindex="-1"><h2>O teu quinteto</h2><div class="stack">'+state.draft.map(id=>{const p=player(id);return p?'<div class="playeritem">'+person(p)+'<div class="actions"><b>'+euroShort(prices()[id])+'</b><button class="btn small secondary" data-action="toggle" data-id="'+id+'" aria-label="Retirar '+h(p.name)+'">×</button></div></div>':''}).join('')+
 Array.from({length:Math.max(0,5-state.draft.length)},()=>'<div class="playeritem" style="color:#a0b1ba;border-style:dashed">＋ Praza libre</div>').join('')+'</div><hr class="separator">'+
 '<div class="row"><span class="muted mini">Custo de selección</span><b>'+euroShort(summary.cost)+'</b></div>'+
 '<div class="row" style="margin-top:10px"><span class="muted mini">Efectivo tras confirmar</span><b style="color:'+(plan.cashAfter<0?'var(--bad)':'var(--good)')+'">'+euroShort(plan.cashAfter)+'</b></div>'+
 '<div class="metricbar" style="margin-top:12px"><span style="width:'+Math.min(100,summary.cost/(isFirst?6000000:(d.team.cash+d.roster.reduce((n,id)=>n+(prices()[id]||0),0)))*100)+'%"></span></div>'+
 '<p class="help">Quinteto de 5 xogadores: mínimo un BA e un AP/P distintos. Máximo tres xogadores diferentes respecto ao quinteto inicial da xornada. Se recuperas un xogador orixinal, liberas esa praza de cambio. Podes confirmar tantas veces como queiras co mercado aberto.</p>'+
 (summary.errors.length?'<div class="notice">'+summary.errors.map(h).join(' · ')+'</div>':'')+
 (plan.cashAfter<0?'<div class="notice error">Fáltanche '+euro(-plan.cashAfter)+'</div>':'')+
 availabilityWarning(state.draft,d.playerMap)+
 (!open?'<div class="notice">Mercado pechado: podes preparar cambios, pero non gardalos ata a reapertura.</div>':'')+
 (isFirst?'<div class="field" style="margin:17px 0"><label>Nome do teu equipo</label><input id="team-name" maxlength="40" placeholder="Ex.: Redeiras de Ouro" autocomplete="off"></div>':
 '<p class="mini muted">Xogadores substituídos nesta operación: '+plan.changes+' · Diferenzas actuais: '+used+' / '+usage.max+' · Tras confirmar: '+usage.usedAfter+' / '+usage.max+'. Recuperar un orixinal libera unha praza.</p>')+
 '<button class="btn primary full" data-action="save-lineup" '+(!legal||!open?'disabled':'')+'>'+
 (isFirst?'Crear equipo':'Confirmar fichaxes')+' →</button></aside></div>'+
 '<section class="market-tools" id="market-tools" aria-label="Análise e ferramentas do mercado">'+
 '<div class="market-tools-heading"><div><h2>Analiza antes de fichar</h2><p>Comparador, simulador e popularidade; as fichaxes só se gardan co botón de confirmación.</p></div></div>'+
 toolTabs+toolPanels+'</section>';
}
function team(){
 const d=state.data;
 if(!d.team)return pageHeader('O meu equipo','Prepara o teu primeiro quinteto.')+
 panel(empty('Sen un quinteto gardado de cinco xogadores non participarás nesta xornada. Confírmao no mercado antes do partido.','♙')+
 '<button class="btn primary" data-page="market">Abrir mercado</button>');
 const roster=d.roster.map(x=>player(x)).filter(Boolean),sum=roster.reduce((n,p)=>n+(prices()[p.id]||0),0);
 return pageHeader(d.team.name,'Toca os xogadores na pista para ver as súas estatísticas e dispoñibilidade.',
 '<button class="btn primary" data-page="market">Facer cambios →</button>')+
 availabilityWarning(d.roster,d.playerMap)+
 panel('<div class="team-court-header"><div><h2>O teu quinteto na pista</h2><p class="mini muted">Media pista de baloncesto · unha soa canastra</p></div><span class="tag">5 XOGADORES</span></div>'+
 courtLineup(d,d.roster,playerAvatar),'team-court-panel')+
 '<div class="grid three team-finances" aria-label="Valor económico do quinteto">'+[
 ['Valor de mercado',euroShort(sum),'Os teus cinco xogadores'],
 ['Efectivo',euroShort(d.team.cash),'Dispoñible para cambios'],
 ['Patrimonio total',euroShort(sum+d.team.cash),'Valor + saldo']
 ].map(k=>panel('<div class="kpi-label">'+h(k[0])+'</div><div class="kpi">'+h(k[1])+'</div><div class="kpi-caption">'+h(k[2])+'</div>')).join('')+'</div>'+
 '<details class="team-list-view"><summary>Ver os cinco xogadores en lista <span class="muted mini">Prezos, convocatoria e perfís</span></summary>'+
 panel('<div class="roster-list">'+roster.map(p=>'<div class="roster-card">'+playerAvatar(p)+'<b>'+h(p.name)+'</b><div class="small">'+h(p.positions.join(' / '))+'</div>'+
 '<div class="small" style="color:#146f94;font-weight:800">'+euroShort(prices()[p.id])+'</div>'+availabilityBadge(p)+
 callupBadge(d,current().pending,p.id)+'<button class="btn small secondary" data-player="'+p.id+'" style="margin-top:12px">Perfil</button></div>').join('')+'</div>')+'</details>'+
 '<div class="grid two team-support" style="margin-top:17px">'+
 panel('<h2>Normas do quinteto</h2><p>Confirma cinco xogadores antes do partido: un BA e un AP/P distintos. Máximo tres xogadores diferentes respecto ao quinteto inicial de cada xornada, sen límite de confirmacións mentres o mercado estea aberto. As lesións non dan cambios gratuítos.</p>')+
 panel('<h2>Historial de fichaxes</h2>'+(d.transfers.length?d.transfers.slice().reverse().slice(0,8).map(t=>
 '<div class="mini" style="margin:8px 0">X'+t.round_number+': '+h(player(t.sold_player_id)?.name||'?')+' → '+h(player(t.bought_player_id)?.name||'?')+'</div>').join(''):
 empty('Aínda non fixeches transferencias','⇄')))+'</div>';
}
function ranking(){
 const d=state.data;
 const finished=d.fixtures.filter(f=>f.status==='finalized').slice().sort((a,b)=>b.round_number-a.round_number);
 const requested=String(state.rankRound||'general');
 const selected=requested==='general'||!finished.some(f=>String(f.round_number)===requested)?'general':requested;
 const weekly=selected!=='general';
 const broker=state.rankMode==='broker';
 const rows=broker
  ?brokerRankRows(weekly?(d.brokerWeeklyRanking||[]).filter(t=>String(t.round_number)===selected):d.brokerLeaderboard||[],weekly)
  :weekly?(d.weeklyRanking||[]).filter(t=>String(t.round_number)===selected).map(t=>({
    position:t.position,team_id:t.team_id,team_name:t.team_name,manager_alias:t.manager_alias,total_points:t.round_points
   })):d.leaderboard;
 const movements=weekly||broker?new Map():rankingMoves(d.fixtures,d.weeklyRanking,rows);
 const moveLabel=row=>{
   const move=movements.get(row.team_id);
   if(move==null)return '';
   return '<span class="rank-movement '+(move>0?'up':move<0?'down':'steady')+'" aria-label="'+
     (move>0?'Subiu '+move+' postos':move<0?'Baixou '+Math.abs(move)+' postos':'Sen cambios')+'">'+
     (move>0?'↑ '+move:move<0?'↓ '+Math.abs(move):'—')+'</span>';
 };
 const mainValue=row=>broker?brokerEuros(row.amount,weekly):pts(row.total_points);
 const fullValue=row=>broker?mainValue(row):mainValue(row)+' pts';
 const secondaryValue=row=>broker?(weekly?'Patrimonio: ':'Ganancia: ')+brokerEuros(row.secondary,!weekly):'';
 const best=rows.slice(0,3);
 const podium=rows.length?'<div class="ranking-podium'+(broker?' broker-podium':'')+'" aria-label="Primeiros equipos da clasificación">'+best.map((t,i)=>
   '<div class="podium-card podium-'+(i+1)+(d.team?.id===t.team_id?' mine':'')+'"><span class="podium-rank">'+t.position+'º</span>'+
   '<div><strong>'+h(t.team_name)+'</strong><small>'+h(t.manager_alias||'')+'</small></div>'+
   '<b>'+fullValue(t)+'</b>'+(broker?'<small class="broker-secondary">'+secondaryValue(t)+'</small>':'')+'</div>').join('')+'</div>':'';
 const mainTitle=broker?(weekly?'Ganancia da xornada':'Patrimonio'):'Puntos';
 const secondaryTitle=weekly?'Patrimonio tras X'+selected:'Ganancia acumulada';
 const table='<div class="tablewrap ranking-tablewrap"><table class="table"><thead><tr><th scope="col">#</th><th scope="col">Equipo Fantasy</th><th scope="col">Mánager</th><th scope="col" class="num">'+mainTitle+'</th>'+
   (broker?'<th scope="col" class="num">'+secondaryTitle+'</th>':'')+'</tr></thead><tbody>'+
 rows.map(t=>'<tr class="'+(d.team?.id===t.team_id?'ranking-own':'')+'"><td><b>'+t.position+'</b></td>'+
 '<td><b>'+h(t.team_name)+'</b>'+(d.team?.id===t.team_id?' <span class="tag good">TI</span>':'')+
 (!weekly&&!broker?' '+moveLabel(t):'')+'</td><td>'+h(t.manager_alias||'')+'</td><td class="num"><b>'+mainValue(t)+'</b></td>'+
 (broker?'<td class="num">'+brokerEuros(t.secondary,!weekly)+'</td>':'')+'</tr>').join('')+'</tbody></table></div>';
 const cards='<ol class="ranking-cards'+(broker?' broker-cards':'')+'" aria-label="Clasificación de equipos">'+rows.map(t=>
 '<li class="ranking-card '+(d.team?.id===t.team_id?'ranking-own':'')+'"><span class="ranking-position">'+t.position+'</span>'+
 '<div class="ranking-names"><b>'+h(t.team_name)+'</b>'+(d.team?.id===t.team_id?' <span class="tag good">TI</span>':'')+
 '<small>'+h(t.manager_alias||'')+'</small>'+(!weekly&&!broker?moveLabel(t):'')+'</div>'+
 '<strong class="ranking-points">'+mainValue(t)+(broker?'<small>'+secondaryValue(t)+'</small>':'<small>pts</small>')+'</strong></li>').join('')+'</ol>';
 const filters='<div class="ranking-selector"><label for="ranking-mode">Tipo de clasificación</label><select id="ranking-mode">'+
 option('points','Puntos Fantasy',broker?'broker':'points')+
 option('broker','Bróker · patrimonio',broker?'broker':'points')+'</select></div>'+
 '<div class="ranking-selector"><label for="ranking-round">Ver clasificación</label><select id="ranking-round">'+
 option('general','Xeral',selected)+finished.map(f=>option(String(f.round_number),'X'+f.round_number+' · '+f.opponent,selected)).join('')+'</select></div>';
 const noRows=broker?(weekly?'Non hai quintetos completos e prezos publicados para esta xornada.':'Aínda non hai equipos co patrimonio dispoñible.')
  :weekly?'Aínda non hai puntuacións rexistradas para esta xornada.':'Aínda non hai puntuacións nin equipos';
 const errorMessage=broker?(weekly?d.brokerWeeklyRankingError:d.brokerRankingError):weekly?d.weeklyRankingError:null;
 const error=errorMessage?'<div class="notice error">Non foi posible cargar esta clasificación. Revisa a conexión e actualiza a páxina.</div>':'';
 const idealRound=weekly?Number(selected):finished[0]?.round_number;
 const myRow=rows.find(x=>x.team_id===d.team?.id);
 const description=broker?(weekly
  ?'Variación dos prezos dos cinco xogadores bloqueados nesta xornada. Sen contar os fichaxes posteriores.'
  :'Patrimonio actual = valor dos cinco xogadores + efectivo. A ganancia mídese desde os 6 M€ iniciais.')
  :(weekly?'Puntos oficiais desta xornada; non dependen do quinteto actual.':'Puntos acumulados das xornadas publicadas.');
 return pageHeader(weekly?'Clasificación · X'+selected:'Clasificación xeral',description)+
  '<div class="ranking-topline">'+filters+
 (myRow?'<div class="ranking-me"><span>O teu equipo · '+h(myRow.team_name)+'</span><strong>'+h(myRow.position)+'º · '+fullValue(myRow)+'</strong>'+
 (broker?'<small>'+secondaryValue(myRow)+'</small>':'')+'</div>':'')+'</div>'+
 podium+
 panel(error+(rows.length?'<div class="ranking-results">'+table+cards+'</div>':empty(noRows,'♛')))+
 (broker?'<p class="mini muted ranking-move-note">A clasificación de bróker é informativa: non cambia a puntuación Fantasy nin os prezos. As xornadas usan os quintetos e os cambios de prezo oficiais xa publicados.</p>':'')+
 (movements.size?'<p class="mini muted ranking-move-note">As frechas indican cambios de posición estimados fronte á xornada publicada anterior; en caso de empate poden diferir do desempate oficial.</p>':'')+
 (!broker?idealTeamPanel(d,idealRound,person)+recordsPanel(d):'');
}
function analytics(){
 return pageHeader('Estatísticas do Fantasy','Máis datos para analizar xogadores con resultados oficiais publicados.')+analyticsPage(state.data,state.analyticsSort,person,state.analyticsMode);
}
function calendar(){
 const d=state.data,{pending}=current();return pageHeader('Calendario de partidos','Os horarios definitivos confírmanse cada martes e poden cambiar.')+
 panel('<h2>Primeira fase · 2026/27</h2><div class="schedule">'+d.fixtures.map(f=>'<div class="match"><div class="date">X'+f.round_number+'</div><div style="flex:1"><strong>CB Redeiras · '+h(f.opponent)+'</strong><small>'+(f.is_home?'Na casa':'Fóra')+' · '+h(f.status.replaceAll('_',' '))+'</small></div><div><b class="mini">'+dateText(f.starts_at)+'</b>'+(f.id===pending?.id?' <span class="tag">PRÓXIMA</span>':'')+'</div></div>').join('')+'</div>');
}
function voting(){
 const d=state.data,usable=d.fixtures.filter(f=>
   canVoteFixture(f,d.eligibleFixtures,d.coachVoter));
 const isCoach=d.coachVoter===true;
 const subtitle=isCoach
   ?'Como adestrador autorizado, podes votar 3, 2 e 1 punto a tres xogadores convocados. O teu voto pesa igual ca o de cada xogador.'
   :'Os convocados poden dar 3, 2 e 1 punto a tres compañeiros. Non se permite o autovoto.';
 return pageHeader('Votación do vestiario',subtitle)+
 (usable.length?usable.map(f=>panel('<h2>'+(isCoach?'Voto do adestrador':'Votación')+' · Xornada '+f.round_number+
   '</h2><p>Prazo ata '+dateText(new Date(new Date(f.ended_at).getTime()+72*3600e3).toISOString())+
   '. Os votos permanecen privados ata pechar.</p><div class="vote-grid">'+
   [3,2,1].map(w=>'<div class="field"><label>'+w+' puntos</label><select id="vote-'+w+'">'+
     option('','Escoller xogador')+
     d.callups.filter(c=>c.fixture_id===f.id&&c.player_id!==d.linkedPlayer)
       .map(c=>option(c.player_id,player(c.player_id)?.name||'?')).join('')+
   '</select></div>').join('')+'</div><button class="btn primary" data-action="vote" data-fixture="'+f.id+
   '" style="margin-top:18px">Enviar votación</button>') ).join(''):
   panel(empty('Non tes votacións abertas. Só os xogadores convocados e o adestrador autorizado poden votar durante as 72 h posteriores ao partido.','✦')));
}

export {guidePage,state,renderAuth,renderForbidden,securityPage,shell,home,market,marketTable,team,ranking,analytics,calendar,voting,toast,rpc,query,admin,current,player,prices,h,dateText,panel,pageHeader,person,playerAvatar,option,euroShort};
