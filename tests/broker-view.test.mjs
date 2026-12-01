import test from 'node:test';
import assert from 'node:assert/strict';
import {brokerEstimate,brokerEstimateV4} from '../site/logic.js';
import {brokerProfileHtml} from '../site/broker-view.js';
test('profile has only 3 visible numeric broker thresholds and collapsed explanation',()=>{
 const estimate=brokerEstimate(2_250_000,0,true,[]);
 const html=brokerProfileHtml(2_250_000,estimate,0);
 assert.match(html,/Manter o prezo/);
 assert.match(html,/Subir un 15 %/);
 assert.match(html,/Baixar un 15 %/);
 assert.match(html,/Como funciona o bróker\?/);
 assert.match(html,/<details class="broker-explainer"><summary>/);
 assert.doesNotMatch(html,/<details[^>]* open/);
 assert.match(html,/>9,36</);
 assert.match(html,/≥ 12,02/);
 assert.match(html,/≤ 6,69/);
});
test('floor-limited players show the numerical threshold with a truthful footnote',()=>{
 const estimate=brokerEstimate(450_000,0,true);
 const html=brokerProfileHtml(450_000,estimate,0);
 assert.equal(estimate.canReachMinus15,false);
 assert.ok(Number.isFinite(estimate.thresholdMinus15));
 assert.ok(estimate.thresholdMinus15<0);
 assert.ok(estimate.maxDropPercent>-15);
 assert.match(html,/limiar teórico/);
 assert.match(html,/descenso do 15 % non é alcanzable/);
 assert.doesNotMatch(html,/Non alcanzable|NaN|undefined/);
});
test('three thresholds remain numeric for cheap and expensive players',()=>{
 for(const price of [700_000,1_350_000,2_250_000]){
  const estimate=brokerEstimate(price,0,true);
  assert.ok([estimate.expected,estimate.thresholdPlus15,estimate.thresholdMinus15].every(Number.isFinite));
  const html=brokerProfileHtml(price,estimate,0);
  assert.match(html,/Baixar un 15 %/);
  assert.match(html,/Subir un 15 %/);
 }
});
test('broker explanation is stable with games counted and no extra market actions',()=>{
 const html=brokerProfileHtml(700_000,brokerEstimate(700_000,0,true),2);
 assert.match(html,/Partidos Fantasy puntuados: 2/);
 assert.match(html,/1.080.000 € \+ 125.000 €/);
 assert.doesNotMatch(html,/data-action="toggle"|data-action="save-lineup"/);
});

test('V4 market explanation and thresholds use new price-aware model',()=>{
 const e=brokerEstimateV4(925_000,0,true,[2.17,-1.22]);
 const html=brokerProfileHtml(925_000,e,2);
 assert.match(html,/Dende a X9/);
 assert.match(html,/15 % da media ponderada/);
 assert.match(html,/Subir un 15 %/);
 assert.match(html,/≥ 5,62/);
 assert.doesNotMatch(html,/1.080.000 € \+ 125.000 €/);
});
