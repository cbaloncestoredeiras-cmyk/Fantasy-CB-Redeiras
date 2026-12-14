import test from 'node:test';
import assert from 'node:assert/strict';
import {brokerRankRows,brokerEuros} from '../site/broker-ranking.js';

test('general brokerage ranks are presentation-only current wealth and profit',()=>{
 const rows=brokerRankRows([
  {team_id:'a',position:1,total_value:'8915000',profit:'2915000'},
  {team_id:'b',position:2,total_value:'6000000',profit:'0'}
 ]);
 assert.equal(rows[0].amount,8915000);
 assert.equal(rows[0].secondary,2915000);
 assert.equal(rows[1].amount,6000000);
 assert.equal(rows[0].team_id,'a');
});
test('weekly brokerage shows locked-team price change, not total value',()=>{
 const rows=brokerRankRows([
  {round_number:9,position:1,round_profit:'275000',wealth_after_round:'8540000'},
  {round_number:9,position:2,round_profit:'-120000',wealth_after_round:'7600000'}
 ],true);
 assert.equal(rows[0].amount,275000);
 assert.equal(rows[0].secondary,8540000);
 assert.equal(rows[1].amount,-120000);
});
test('broker money displays exact 5k increments and negative returns',()=>{
 assert.equal(brokerEuros(8915000),'8.915.000 €');
 assert.equal(brokerEuros(5000,true),'+5.000 €');
 assert.equal(brokerEuros(-120000,true),'−120.000 €');
 assert.equal(brokerEuros(0,true),'0 €');
 assert.equal(brokerEuros('not-a-number'),'—');
});
