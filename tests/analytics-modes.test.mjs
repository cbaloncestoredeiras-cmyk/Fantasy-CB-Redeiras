import test from 'node:test';
import assert from 'node:assert/strict';
import {playerSeasonStats,playerMetricValue,ANALYTICS_MODES} from '../site/analytics.js';
import {analyticsPage,playerAdvancedPanel} from '../site/analytics-view.js';

const fixture=(round,status='finalized')=>({id:'f'+round,round_number:round,status});
const p1={id:'a',name:'Juan'};
const p2={id:'b',name:'Diego'};
const row=(round,playerId,minutes,points,additional={})=>({
 fixture_id:'f'+round,player_id:playerId,played:true,
 fantasy_points:points+2,pir:points-1,points,minutes,vote_bonus:2,
 rebounds:0,rebounds_recorded:true,assists:0,assists_recorded:true,
 ...additional
});
const data={
 players:[p1,p2],
 fixtures:[fixture(5),fixture(6),fixture(7),fixture(8,'scheduled')],
 stats:[
  row(5,'a',10,5,{rebounds:2,fg_made:1,fg_attempted:2,plus_minus:-4}),
  row(6,'a',20,10,{rebounds_recorded:false,rebounds:null,fg_made:null,fg_attempted:null,plus_minus:1}),
  row(7,'a',30,20,{rebounds:8,fg_made:1,fg_attempted:8,plus_minus:-2}),
  row(8,'a',40,100,{rebounds:99,fg_made:55,fg_attempted:66,plus_minus:20}),
  row(5,'b',20,12,{rebounds:10}),
  row(6,'b',20,12,{rebounds:10}),
 ],
};
test('modes display average, total, and normalized per40 without changing base data',()=>{
 const snapshot=JSON.stringify(data);
 const m=playerSeasonStats(data,'a');
 assert.equal(m.played,3);
 assert.equal(m.averages.points,11.67);
 assert.equal(m.totals.points,35);
 assert.equal(m.per40.points,23.33);
 assert.equal(m.averages.fantasy_points,13.67);
 assert.equal(m.totals.fantasy_points,41);
 assert.equal(m.per40.fantasy_points,27.33);
 assert.equal(playerMetricValue(m,'points','per_game'),11.67);
 assert.equal(playerMetricValue(m,'points','total'),35);
 assert.equal(playerMetricValue(m,'points','per40'),23.33);
 assert.deepEqual(Object.keys(ANALYTICS_MODES),['per_game','total','per40']);
 assert.equal(JSON.stringify(data),snapshot);
});
test('partial rebounds use only minutes of the same games that recorded rebounds',()=>{
 const m=playerSeasonStats(data,'a');
 assert.equal(m.observedGames.rebounds,2);
 assert.equal(m.observedMinutes.rebounds,40);
 assert.equal(m.totals.rebounds,10);
 assert.equal(m.averages.rebounds,5);
 assert.equal(m.per40.rebounds,10);
 assert.equal(m.per40Games.rebounds,2);
});
test('shooting percentages are attempt-weighted in all three modes, never added or multiplied',()=>{
 const m=playerSeasonStats(data,'a');
 assert.equal(m.observedGames.fg_pct,2);
 assert.equal(playerMetricValue(m,'fg_pct','per_game'),20);
 assert.equal(playerMetricValue(m,'fg_pct','total'),20);
 assert.equal(playerMetricValue(m,'fg_pct','per40'),20);
 assert.equal(m.totals.fg_pct,null);
});
test('per40 handles negative +/- and keeps real minutes instead of fake constant 40',()=>{
 const m=playerSeasonStats(data,'a');
 assert.equal(m.per40.plus_minus,-3.33);
 assert.equal(m.averages.minutes,20);
 assert.equal(m.totals.minutes,60);
 assert.equal(m.per40.minutes,null);
 assert.equal(playerMetricValue(m,'minutes','per40'),20);
});
test('invalid or zero-minutes games cannot create infinite per40 averages',()=>{
 const d={players:[p1],fixtures:[fixture(5)],stats:[row(5,'a',0,9,{rebounds:2})]};
 const m=playerSeasonStats(d,'a');
 assert.equal(m.totals.points,9);
 assert.equal(m.per40.points,null);
 assert.equal(m.per40.rebounds,null);
 assert.equal(m.observedMinutes.rebounds,null);
});
test('statistics panel sorts correctly by current mode and shows both selectors',()=>{
 const person=p=>'<b>'+p.name+'</b>';
 const perGame=analyticsPage(data,'points',person,'per_game');
 const total=analyticsPage(data,'points',person,'total');
 const per40=analyticsPage(data,'points',person,'per40');
 assert.match(perGame,/id="analytics-mode"/);
 assert.match(perGame,/id="analytics-sort"/);
 assert.match(perGame,/Por partido/);
 assert.match(total,/Total acumulado/);
 assert.match(per40,/Por 40 minutos/);
 assert.match(per40,/60 min/);
 // Juan leads by total points (35 vs 24); Diego leads by per40 (24 vs 23.33).
 assert.ok(total.indexOf('Juan')<total.indexOf('Diego'));
 assert.ok(per40.indexOf('Diego')<per40.indexOf('Juan'));
 assert.match(analyticsPage(data,'fg_pct',person,'total'),/20 %/);
 assert.match(analyticsPage(data,'minutes',person,'per40'),/Minutos \(media real\)/);
});
test('player profile summary follows selected mode but per-game history remains raw',()=>{
 const total=playerAdvancedPanel(data,'a','total');
 const per40=playerAdvancedPanel(data,'a','per40');
 assert.match(total,/Vista: Total/);
 assert.match(per40,/Vista: Por 40 minutos/);
 assert.match(per40,/Minutos reais por partido/);
 assert.match(total,/X5/);
 assert.doesNotMatch(total,/X8/);
});


test('J5-style partial video is excluded from /40 extrapolation, not erased from observed totals',()=>{
 const marked={...data,fixtures:data.fixtures.map(f=>f.id==='f5'
  ?{...f,supplemental_stats_note:'Boxscore parcial ata a lesión; minutos, puntos e VAL oficiais.'}:f)};
 const m=playerSeasonStats(marked,'a');
 assert.equal(m.totals.rebounds,10);
 assert.equal(m.averages.rebounds,5);
 assert.equal(m.observedGames.rebounds,2);
 assert.equal(m.per40.rebounds,10.67);
 assert.equal(m.per40Games.rebounds,1);
 assert.equal(m.observedMinutes.rebounds,30);
 assert.equal(m.per40.points,23.33);
 assert.equal(m.per40.fantasy_points,27.33);
});
