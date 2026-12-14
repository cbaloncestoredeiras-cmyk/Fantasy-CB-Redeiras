// Presentation-only helpers for the read-only broker leaderboards.
// Database RPCs are authoritative for membership, historical lineups and market prices.
export function brokerRankRows(rows=[],weekly=false){
 return rows.map(row=>({
  ...row,
  amount:Number(weekly?row.round_profit:row.total_value),
  secondary:Number(weekly?row.wealth_after_round:row.profit)
 }));
}
export function brokerEuros(value,signed=false){
 const number=Number(value);
 if(!Number.isFinite(number))return '—';
 const sign=number<0?'−':signed&&number>0?'+':'';
 return sign+new Intl.NumberFormat('es-ES',{maximumFractionDigits:0,useGrouping:'always'}).format(Math.abs(number))+' €';
}
