import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {extname,resolve,sep} from 'node:path';
import assert from 'node:assert/strict';

const dist=resolve('dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const server=createServer(async(req,res)=>{
 const uri=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const file=resolve(dist,'.'+(uri==='/'?'/index.html':uri));
 if(file!==dist&&!file.startsWith(dist+sep)){res.writeHead(403).end();return;}
 try{const data=await readFile(file);res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'}).end(data);}
 catch{res.writeHead(404).end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
const mock="(function mockSDK(){\n const players=[\n  {id:\"a\",name:\"Juan\",category:\"senior\",active:true,available_from_round:5,jersey_number:1},\n  {id:\"b\",name:\"Mateo\",category:\"junior\",active:true,available_from_round:5,jersey_number:2},\n  {id:\"c\",name:\"Mario\",category:\"senior\",active:true,available_from_round:5,jersey_number:3},\n  {id:\"d\",name:\"Adri\",category:\"senior\",active:true,available_from_round:5,jersey_number:4},\n  {id:\"e\",name:\"Yoel\",category:\"senior\",active:true,available_from_round:5,jersey_number:5},\n  {id:\"f\",name:\"Gil\",category:\"junior\",active:true,available_from_round:5,jersey_number:6}\n ];\n const fixture={id:\"fixture-5\",season_id:\"season\",round_number:5,status:\"scheduled\",opponent:\"Nigrán\",starts_at:\"2027-01-15T19:00:00Z\",ended_at:null,is_home:true};\n const rows={\n  club_memberships:[{club_id:\"club\",role:\"admin\",user_id:\"mock-admin\"}],\n  clubs:[{id:\"club\",slug:\"cb-redeiras\",name:\"CB Redeiras\"}],\n  seasons:[{id:\"season\",club_id:\"club\",label:\"2026/27\",start_round:5,active:false}],\n  players,\n  player_positions:[{player_id:\"a\",position:\"BA\"},{player_id:\"b\",position:\"ES\"},{player_id:\"c\",position:\"AP\"},{player_id:\"d\",position:\"P\"},{player_id:\"e\",position:\"AL\"},{player_id:\"f\",position:\"BA\"}],\n  market_prices:players.map((p,i)=>({player_id:p.id,price:750000+i*100000,season_id:\"season\"})),\n  fixtures:[fixture],\n  fantasy_teams:[{id:\"t1\",season_id:\"season\",user_id:\"mock-admin\",name:\"Redeiras Azuis\",cash:650000}],\n  team_rosters:[{team_id:\"t1\",player_id:\"a\"},{team_id:\"t1\",player_id:\"c\"},{team_id:\"t1\",player_id:\"d\"},{team_id:\"t1\",player_id:\"e\"},{team_id:\"t1\",player_id:\"f\"}],\n  transfers:[],\n  profiles:[{display_name:\"Administrador de proba\"}],\n  fixture_callups:[],eligible_voters:[],player_accounts:[],game_stats:[],price_history:[]\n };\n window.supabase={createClient:()=>({\n  auth:{getSession:async()=>({data:{session:{user:{id:\"mock-admin\",email:\"demo@redeiras.test\"}}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},\n  from(table){\n   const query={select(){return this;},eq(){return this;},neq(){return this;},order(){return this;},limit(){return this;},\n    single(){return Promise.resolve({data:(rows[table]||[])[0]||null,error:null});},\n    maybeSingle(){return Promise.resolve({data:(rows[table]||[])[0]||null,error:null});},\n    then(resolve,reject){return Promise.resolve({data:rows[table]||[],error:null}).then(resolve,reject)}\n   };\n   return query;\n  },\n  rpc:async(name)=>({data:name===\"fantasy_admin_metrics\"?{members:2,teams:0,juniors:2,finalized_rounds:0}:name===\"fantasy_leaderboard\"?[{team_id:\"t1\",team_name:\"Redeiras Azuis\",manager_alias:\"Xan\",position:1,total_points:38}]:name===\"fantasy_preview_fixture\"?{fixture_id:\"fixture-5\",round:5,player_count:1,team_count:0,players:[{player_id:\"a\",name:\"Juan\",pir:10,vote_bonus:0.5,fantasy_points:12.5,price_before:850000,price_after:900000}],teams:[]}:name===\"fantasy_admin_participants\"?[{user_id:\"mock-admin\",email:\"demo@redeiras.test\",role:\"admin\",confirmed:true,linked_player:\"a\"}]:name===\"fantasy_admin_export\"?{format:\"redeiras-admin-export-v1\"}:null,error:null}),\n  storage:{from:()=>({createSignedUrls:async()=>({data:[],error:null})})}\n })};\n})();";
let browser;
mkdirSync('responsive-artifacts',{recursive:true});
const cases=[
 {label:'mobile-320',width:320,height:568},
 {label:'mobile-375',width:375,height:812},
 {label:'mobile-390',width:390,height:844},
 {label:'mobile-430',width:430,height:932},
 {label:'tablet-768',width:768,height:1024},
 {label:'tablet-820',width:820,height:1180},
 {label:'tablet-landscape',width:1024,height:768},
 {label:'desktop-1280',width:1280,height:800},
 {label:'desktop-1440',width:1440,height:900},
 {label:'desktop-1920',width:1920,height:1080}
];
try{
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 // A failed module must leave a usable exit from the initial splash.
 {
  const page=await browser.newPage({viewport:{width:320,height:568},serviceWorkers:'block'});
  await page.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:mock}));
  await page.route('**/app.js',r=>r.abort(),{times:1});
  await page.goto(url);
  const retry=page.getByRole('button',{name:'Volver cargar'});
  await retry.waitFor({timeout:4000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await retry.click();
  await page.locator('.topbar').waitFor({timeout:9000});
  assert.equal(await retry.count(),0);
  await page.close();
 }
 // A slow session can still finish normally without an automatic reload.
 {
  const page=await browser.newPage({viewport:{width:375,height:812},serviceWorkers:'block'});
  await page.clock.install();
  await page.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',
   body:'window.supabase={createClient:()=>({auth:{getSession:()=>new Promise(resolve=>window.finishSession=resolve),onAuthStateChange:()=>{}}})}'}));
  await page.goto(url);
  const retry=page.getByRole('button',{name:'Volver cargar'});
  assert.equal(await retry.isVisible(),false);
  await page.clock.fastForward(16000);
  assert.ok(await retry.isVisible());
  await page.evaluate(()=>window.finishSession({data:{session:null}}));
  await page.locator('#auth-password').waitFor({timeout:9000});
  assert.equal(await retry.count(),0);
  await page.close();
 }
 for(const size of cases){
  const page=await browser.newPage({viewport:{width:size.width,height:size.height},deviceScaleFactor:1});
  await page.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:mock}));
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'load'});
  await page.locator('.layout').waitFor({timeout:9000});
  // Visual contract: the new light workspace must be rendered, not just linked.
  const appearance=await page.evaluate(()=>({
    sidebar:getComputedStyle(document.querySelector('.sidebar')).backgroundColor,
    card:getComputedStyle(document.querySelector('.container .panel')).backgroundColor,
    canvas:getComputedStyle(document.body).backgroundColor,
    iconCount:document.querySelectorAll('.sidebar .nav svg,.mobilebar svg').length,
    workspaceStylesheet:!!document.querySelector('link[href="workspace.css"]')
  }));
  assert.ok(appearance.workspaceStylesheet,size.label+' missing workspace CSS');
  assert.equal(appearance.sidebar,'rgb(255, 255, 255)',size.label+' sidebar is not ClickUp-style light');
  assert.ok(['rgb(246, 248, 251)','rgb(247, 249, 251)'].includes(appearance.canvas),
    size.label+' workspace background: '+appearance.canvas);
  assert.ok(appearance.iconCount>=4,size.label+' missing outline navigation icons');
  if(['mobile-390','tablet-820','desktop-1440'].includes(size.label))
    await page.screenshot({path:'responsive-artifacts/'+size.label+'-workspace-home.png',fullPage:true});
  const manifest=await page.evaluate(async()=>await(await fetch('/manifest.webmanifest')).json());
  assert.equal(manifest.display,'standalone',size.label+' PWA manifest');
  assert.ok(manifest.icons.some(i=>i.sizes==='512x512'),size.label+' icon');
  const mobile=size.width<640;
  assert.equal(await page.locator('.mobilebar').isVisible(),mobile,size.label+' mobile nav');
  assert.equal(await page.locator('.sidebar').isVisible(),!mobile,size.label+' sidebar');
  if(size.width>=640&&size.width<=1099){
   const labels=await page.locator('.sidebar .nav-label').evaluateAll(nodes=>nodes.map(n=>({
    label:n.textContent,
    wrap:getComputedStyle(n).overflowWrap,
    clip:n.scrollWidth>n.clientWidth+2
   })));
   assert.ok(labels.every(x=>x.wrap!=='anywhere'&&!x.clip),size.label+' broken tablet labels '+JSON.stringify(labels));
  }
  if(mobile){
   await page.locator('.mobilebar [data-action="mobile-more"]').click();
   const drawer=page.locator('.mobile-more-sheet');
   assert.ok(await drawer.isVisible(),size.label+' more sheet');
   for(const route of ['vote','admin','calendar','guide','analytics'])
    assert.ok(await drawer.locator('[data-page="'+route+'"]').isVisible(),size.label+' missing '+route);
   await drawer.locator('[data-action="close-more"]').click();
  }
  const navigate=async route=>{
   const selector=mobile?'.mobilebar [data-page="'+route+'"]':'.sidebar [data-page="'+route+'"]';
   await page.locator(selector).click();
  };
  await navigate('team');
  assert.ok(await page.locator('.court-half').isVisible(),size.label+' FIBA half court');
  assert.equal(await page.locator('.court-half .court-rim').count(),1,size.label+' one hoop');
  assert.equal(await page.locator('.court-half .court-player').count(),5,size.label+' five court players');
  await page.screenshot({path:'responsive-artifacts/'+size.label+'-real-half-court.png',fullPage:true});
  await navigate('market');
  assert.ok(await page.locator('.market-results').isVisible(),size.label+' market');
  assert.ok(await page.locator('[data-market-filter]').count()>=5,size.label+' quick filters');
  assert.ok(await page.locator('#market-sort').isVisible(),size.label+' price sorting');
  await page.locator('[data-market-filter="junior"]').click();
  assert.equal(await page.locator('.market-cards li').count(),2,size.label+' junior quick filter');
  await page.locator('[data-market-filter="all"]').click();
  assert.equal(await page.locator('.market-cards li').count(),6,size.label+' reset quick filter');
  await page.locator('#market-sort').selectOption('price-asc');
  const marketFirst=await page.evaluate(()=>{
    const market=document.querySelector('.market-panel'),tools=document.querySelector('.market-tools');
    return !!(market&&tools&&market.getBoundingClientRect().top<tools.getBoundingClientRect().top);
  });
  assert.ok(marketFirst,size.label+' market must precede tools');
  await page.locator('[data-market-tool="simulate"]').click();
  assert.ok(await page.locator('#market-tool-simulate').isVisible(),size.label+' simulator tab');
  await page.locator('[data-market-tool="popularity"]').click();
  assert.ok(await page.locator('#market-tool-popularity').isVisible(),size.label+' popularity tab');
  if(size.width===320)assert.ok(await page.locator('.market-cards').isVisible(),size.label+' cards');
  await page.screenshot({path:'responsive-artifacts/'+size.label+'-market.png',fullPage:true});
  if(mobile){
   await page.locator('.mobilebar [data-action="mobile-more"]').click();
   await page.locator('.mobile-more-sheet [data-page="admin"]').click();
  }else await navigate('admin');
  await page.locator('[data-admin-tab="estatisticas"]').click();
  assert.ok(await page.locator('.admin-stats-table').isVisible(),size.label+' admin stats tab');
  if(mobile){
   // Opening and closing the menu must not lose unsaved data in the admin editor.
   const minutes=page.locator('[data-stat-min="a"]');
   await minutes.fill('23.5');
   await page.locator('.mobilebar [data-action="mobile-more"]').click();
   await page.locator('.mobile-more-sheet [data-action="close-more"]').click();
   assert.equal(await minutes.inputValue(),'23.5',size.label+' draft admin data was lost');
  }
  await page.screenshot({path:'responsive-artifacts/'+size.label+'-admin.png',fullPage:true});
  if(size.width===1280){
   await page.locator('[data-admin-tab="publicacion"]').click();
   await page.locator('[data-action="preview-round"]').click();
   await page.locator('#admin-preview-results .table').first().waitFor({timeout:3000});
   assert.match(await page.locator('#admin-preview-results').innerText(),/Juan/);
   await page.locator('[data-admin-tab="participantes"]').click();
   await page.locator('[data-action="load-participants"]').click();
   await page.locator('#admin-participants-results [data-member-role]').waitFor({timeout:3000});
   assert.match(await page.locator('#admin-participants-results').innerText(),/demo@redeiras.test/);
   assert.equal(await page.locator('[data-action="export-snapshot"]').count(),1);
  }

  // Every application route must remain usable and avoid viewport-level horizontal scrolling.
  const navigateAll=async route=>{
   if(mobile&&['calendar','vote','admin','guide','analytics'].includes(route)){
    await page.locator('.mobilebar [data-action="mobile-more"]').click();
    await page.locator('.mobile-more-sheet [data-page="'+route+'"]').click();
   }else await navigate(route);
   await page.locator('#main-content h1').waitFor({timeout:3000});
   const widths=await page.evaluate(()=>({viewport:innerWidth,body:document.body.scrollWidth,html:document.documentElement.scrollWidth}));
   assert.ok(widths.html<=widths.viewport+2,JSON.stringify({case:size.label,route,...widths}));
   assert.ok(await page.locator('.topbar').isVisible(),size.label+' '+route+' topbar');
  };
  for(const route of ['home','team','ranking','analytics','calendar','vote','market','guide','admin']){
   await navigateAll(route);
   if(['mobile-390','tablet-820','desktop-1440'].includes(size.label)&&['team','ranking'].includes(route))
    await page.screenshot({path:'responsive-artifacts/'+size.label+'-'+route+'.png',fullPage:true});
  }
  await navigateAll('analytics');
  assert.ok(await page.locator('.analytics-page').isVisible(),size.label+' advanced stats');
  await navigateAll('market');
  assert.ok(await page.locator('.popularity-panel').isVisible(),size.label+' popularity aggregate');
  await navigateAll('guide');
  assert.ok(await page.locator('.sea-guide').isVisible(),size.label+' guide');
  await page.locator('[data-action="guide-next"]').click();
  assert.match(await page.locator('.sea-step-number').innerText(),/02 \/ 04/);
  await navigateAll('market');
  const details=page.locator('.market-results [data-player]:visible').first();
  await details.click();
  assert.ok(await page.locator('.player-profile-hero').isVisible(),size.label+' redesigned profile');
  assert.ok(await page.locator('.player-profile-stats').isVisible(),size.label+' profile header stats');
  const modalBounds=await page.locator('.modal').evaluate(el=>({left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,viewport:innerWidth}));
  assert.ok(modalBounds.left>=-2&&modalBounds.right<=modalBounds.viewport+2,
    JSON.stringify({case:size.label,modal:modalBounds}));
  await page.locator('.modal [data-action="close-modal"]').click();
  assert.equal(await page.locator('.modal').count(),0,size.label+' modal close');
  await page.locator('.topbar [data-action="password-page"]').click();
  assert.ok(await page.locator('#auth-set-password').isVisible(),size.label+' security page');
  const widths=await page.evaluate(()=>({viewport:window.innerWidth,body:document.body.scrollWidth,html:document.documentElement.scrollWidth}));
  assert.ok(widths.html<=widths.viewport+2,JSON.stringify({case:size.label,...widths}));
  assert.deepEqual(errors,[],size.label+' JS exceptions');
  console.log('PASS',size.label,JSON.stringify(widths));
  await page.close();
 }
 for(const size of [{label:'mobile-login',width:390,height:844},{label:'tablet-login',width:820,height:1180},{label:'desktop-login',width:1440,height:900}]){
  const page=await browser.newPage({viewport:{width:size.width,height:size.height},deviceScaleFactor:1});
  await page.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:"window.__recoveryAttempts=[];window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null},error:null}),onAuthStateChange:()=>({}),resetPasswordForEmail:async(email)=>{window.__recoveryAttempts.push(email);return {error:null}}}})};"}));
  await page.goto(url,{waitUntil:'load'});
  await page.locator('#auth-password').waitFor({timeout:9000});
  assert.equal(await page.locator('#auth-password-input').count(),1,size.label+' password field');
  // Both first access and forgotten-password options must reach the same
  // supported Supabase recovery endpoint (not disabled OTP/magic links).
  await page.locator('[data-auth-mode="setup"]').click();
  await page.locator('#auth-setup').waitFor({timeout:3000});
  await page.locator('#auth-setup [name="email"]').fill('test@redeiras.test');
  await page.locator('#auth-setup button[type="submit"]').click();
  await page.locator('#auth-setup .auth-feedback:not([hidden])').waitFor({timeout:3000});
  assert.match(await page.locator('#auth-setup .auth-feedback').innerText(),/ligazón/);
  await page.locator('[data-auth-mode="password"]').click();
  await page.locator('[data-auth-mode="reset"]').click();
  await page.locator('#auth-reset [name="email"]').fill('test@redeiras.test');
  await page.locator('#auth-reset button[type="submit"]').click();
  await page.locator('#auth-reset .auth-feedback:not([hidden])').waitFor({timeout:3000});
  const attempts=await page.evaluate(()=>window.__recoveryAttempts||[]);
  assert.deepEqual(attempts,['test@redeiras.test','test@redeiras.test']);
  const w=await page.evaluate(()=>({viewport:innerWidth,page:document.documentElement.scrollWidth}));
  assert.ok(w.page<=w.viewport+2,size.label+' horizontal overflow');
  await page.screenshot({path:'responsive-artifacts/'+size.label+'.png',fullPage:true});
  console.log('PASS',size.label);
  await page.close();
 }
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
