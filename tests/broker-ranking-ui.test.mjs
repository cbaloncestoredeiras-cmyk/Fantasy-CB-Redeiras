import test from 'node:test';
import assert from 'node:assert/strict';

// Only the DOM root and build config are accessed during module import.
// We test the actual rendering function rather than a duplicated HTML mock.
globalThis.window={FANTASY_CONFIG:{}};
globalThis.document={querySelector:()=>null};
const {ranking,state}=await import('../site/pages.js');

const data={
 fixtures:[{id:'f9',status:'finalized',round_number:9,opponent:'CB Puerto Vigo'},
           {id:'f10',status:'scheduled',round_number:10,opponent:'CB Apóstol Santiago'}],
 brokerLeaderboard:[
  {position:1,team_id:'a',team_name:'Dexter',manager_alias:'Mánager A',total_value:8915000,profit:2915000},
  {position:2,team_id:'b',team_name:'Iago',manager_alias:'Mánager B',total_value:8225000,profit:2225000}
 ],
 brokerWeeklyRanking:[
  {round_number:9,position:1,team_id:'b',team_name:'Iago',manager_alias:'Mánager B',round_profit:150000,wealth_after_round:8225000},
  {round_number:9,position:2,team_id:'a',team_name:'Dexter',manager_alias:'Mánager A',round_profit:-25000,wealth_after_round:8915000}
 ],
 team:{id:'b'}
};

test('broker general ranks actual wealth, preserving own-team marker and round selector',()=>{
 state.rankMode='broker';state.rankRound='general';state.data=data;
 const html=ranking();
 assert.match(html,/Tipo de clasificaci/);
 assert.match(html,/id="ranking-mode"/);
 assert.match(html,/id="ranking-round"/);
 assert.match(html,/8\.915\.000 €|8915000 €/);
 assert.match(html,/2\.915\.000 €|2915000 €/);
 assert.match(html,/Dexter/);
 assert.match(html,/ranking-own/);
 assert.doesNotMatch(html,/X10 · CB Apóstol Santiago/);
});

test('broker X9 uses published weekly gain and displays post-round portfolio',()=>{
 state.rankMode='broker';state.rankRound='9';state.data=data;
 const html=ranking();
 assert.match(html,/Clasificaci.+X9/);
 assert.match(html,/150\.000 €|150000 €/);
 assert.match(html,/−25\.000 €|−25000 €/);
 assert.match(html,/Patrimonio tras X9/);
 assert.match(html,/8\.225\.000 €|8225000 €/);
 assert.ok(html.indexOf('Iago') < html.indexOf('Dexter'));
});
