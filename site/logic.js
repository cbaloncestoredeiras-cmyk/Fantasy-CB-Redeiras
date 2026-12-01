import {BOX_FIELDS} from './boxscore.js';
// Shared client-side previews. The database RPCs are the authoritative validators.
export const FANTASY_BUDGET = 6_000_000;
export const MAX_TRANSFERS = 3;
// Informational mirror only; private.fantasy_calculate_fixture is authoritative.
// Applies only when the player has played and the team has won.
export function victoryBonus(pir,teamWon,played=true){
  const val=Number(pir);
  if(!played||!teamWon||!Number.isFinite(val))return 0;
  return val>=5?Math.round(val*20)/100:1;
}

export const euro = n => new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n||0);
export const pts = n => new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format(Number(n)||0);
export const byId = arr => Object.fromEntries((arr||[]).map(x=>[x.id,x]));
export const escapeHtml = text => String(text ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const hasPosition = (p,pos) => (p?.positions||[]).includes(pos);
export const isInterior = p => hasPosition(p,'AP')||hasPosition(p,'P');

export function validateLineup(ids,players,prices){
  const unique=[...new Set(ids)];
  const chosen=unique.map(id=>players[id]).filter(Boolean);
  const cost=chosen.reduce((s,p)=>s+(prices[p.id]||0),0);
  const pair=chosen.flatMap(b=>hasPosition(b,'BA')?chosen.filter(i=>i.id!==b.id&&isInterior(i)).map(i=>[b,i]):[])[0];
  const base=pair?.[0]||chosen.find(p=>hasPosition(p,'BA'));
  const inside=pair?.[1]||null;
  const valid=ids.length===5&&unique.length===5&&chosen.length===5&&!!pair;
  return {valid,cost,base:base?.id||null,inside:inside?.id||null,
    errors:[...(ids.length!==5?['Precisas exactamente 5 xogadores']:[]),
    ...(unique.length!==ids.length?['Hai xogadores repetidos']:[]),
    ...(!base?['Falta un base (BA)']:[]),
    ...(!inside?['Falta un interior (AP/P) diferente do base']:[])]};
}

export function transferPlan(oldIds,newIds,cash,prices){
  const removed=oldIds.filter(x=>!newIds.includes(x));
  const added=newIds.filter(x=>!oldIds.includes(x));
  const sales=removed.reduce((s,id)=>s+(prices[id]||0),0);
  const buys=added.reduce((s,id)=>s+(prices[id]||0),0);
  return {removed,added,sales,buys,cashAfter:cash+sales-buys,changes:removed.length};
}

// Count only the original five who are ABSENT from the selected lineup.
// Bringing an original back frees its slot, regardless of prior transactions.
export function originalPlayerUsage(status,currentRoster=[],draft=currentRoster,transfers=[],round=null){
 const max=Number(status?.max||MAX_TRANSFERS);
 const original=Array.isArray(status?.original_player_ids)?status.original_player_ids:currentRoster;
 const current=new Set(currentRoster);
 const selected=new Set(draft);
 const usedIds=original.filter(id=>!current.has(id));
 const afterIds=original.filter(id=>!selected.has(id));
 return {max,used:usedIds.length,usedAfter:afterIds.length,
   remaining:Math.max(0,max-usedIds.length),remainingAfter:Math.max(0,max-afterIds.length),
   valid:afterIds.length<=max,originalPlayerIds:original,changedPlayerIds:afterIds};
}

// Browser-only preview. The SQL private.next_price function is authoritative.
// Redeiras V3 (ACB-inspired): cumulative Fantasy average determines the theoretical
// price directly. Only +/-15%, 450k floor and nearest 5k rounding constrain it.
// Played zero-score matches count; absences never alter price or the mean.
export const BROKER_MODEL=Object.freeze({
  base:1_080_000,perPoint:125_000,pacing:1,
  floor:450_000,maxChange:0.15,roundTo:5_000
});
export function brokerEstimate(price,points,played=true,previousPoints=[]){
  const history=(Array.isArray(previousPoints)?previousPoints:[]).map(Number).filter(Number.isFinite);
  const pastTotal=history.reduce((sum,score)=>sum+score,0);
  const games=history.length+1;
  const average=(pastTotal+(Number(points)||0))/games;
  const {base,perPoint,floor,roundTo}=BROKER_MODEL;
  // Exact integer percentage arithmetic avoids float rounding at price bands.
  const high=Math.floor(price*115/(100*roundTo))*roundTo;
  const low=Math.ceil(price*85/(100*roundTo))*roundTo;
  const target=Math.max(floor,base+perPoint*average);
  // Stabilize binary floating point at exact 2,500 € rounding ties (SQL uses exact numeric).
  const suggested=Math.round((target+1e-6)/roundTo)*roundTo;
  const after=played?Math.max(floor,Math.min(high,Math.max(low,suggested))):price;
  const requiredScore=theoreticalPrice=>((theoreticalPrice-base)/perPoint)*games-pastTotal;
  // Published fantasy points use 2 decimal places. These are *attainable*
  // limits at that precision, including the 5k price rounding boundaries.
  const upBoundary=requiredScore(high-roundTo/2);
  const downBoundary=requiredScore(low+roundTo/2);
  const ceilCents=n=>Math.ceil(n*100-1e-8)/100;
  const minimumPrice=Math.max(floor,Math.min(high,Math.max(low,Math.round(floor/roundTo)*roundTo)));
  return {
    before:price,after,delta:after-price,
    average:played?average:(history.length?pastTotal/history.length:null),
    playedGames:history.length+(played?1:0),
    target,expected:requiredScore(price),
    thresholdPlus15:ceilCents(upBoundary),      // >= score
    thresholdMinus15:ceilCents(downBoundary)-0.01, // <= score
    canReachMinus15:minimumPrice===low,
    maxDropPercent:(minimumPrice-price)/price*100
  };
}

// Redeiras V4 (from round 9): price-aware difficulty + recent form.
// Preserve V3 brokerEstimate for historical rounds 5-8 and older previews.
// Previous scores MUST be supplied in chronological order, games played only.
export const BROKER_V4=Object.freeze({
 referencePrice:1_150_000,eurosPerPoint:125_000,formWeight:0.15,
 pctPerPoint:0.02,floor:450_000,maxChange:0.15,roundTo:5_000
});
const lastThreeWeighted=scores=>{
 const recent=scores.slice(-3);if(!recent.length)return null;
 let sum=0,weights=0;
 recent.forEach((s,i)=>{sum+=Number(s)*(i+1);weights+=i+1;});
 return sum/weights;
};
const v4Price=(price,score,played,reference)=>{
 const {floor,maxChange,pctPerPoint,roundTo}=BROKER_V4;
 if(!played)return price;
 const difference=Number(score)-reference;
 const variation=Math.max(-maxChange,Math.min(maxChange,pctPerPoint*difference));
 const high=Math.floor(price*1.15/roundTo+1e-9)*roundTo;
 const low=Math.ceil(price*0.85/roundTo-1e-9)*roundTo;
 const raw=Math.round(price*(1+variation)/roundTo+1e-10)*roundTo;
 return Math.max(floor,Math.min(high,Math.max(low,raw)));
};
export function brokerEstimateV4(price,score,played=true,previousPoints=[]){
 const p=Number(price),history=(Array.isArray(previousPoints)?previousPoints:[])
  .map(Number).filter(Number.isFinite);
 const recentForm=lastThreeWeighted(history);
 const b=BROKER_V4;
 const implied=(p-b.referencePrice)/b.eurosPerPoint;
 const reference=recentForm===null?implied:
   (1-b.formWeight)*implied+b.formWeight*recentForm;
 const after=v4Price(p,score,played,reference);
 const high=Math.floor(p*1.15/b.roundTo+1e-9)*b.roundTo;
 const low=Math.ceil(p*0.85/b.roundTo-1e-9)*b.roundTo;
 const minimumPrice=Math.max(b.floor,Math.min(high,Math.max(low,b.floor)));
 const priceForCents=cents=>v4Price(p,cents/100,true,reference);
 // Binary search on achievable two-decimal Fantasy points, not on
 // floating-point price targets; ensures the advertised thresholds work.
 const firstScoreFor=condition=>{
   let left=-10000,right=10000;
   if(!condition(right))return null;
   while(left<right){
     const mid=Math.floor((left+right)/2);
     if(condition(mid))right=mid;else left=mid+1;
   }
   return left/100;
 };
 const plus15=firstScoreFor(c=>priceForCents(c)>=high);
 const firstAboveLow=firstScoreFor(c=>priceForCents(c)>low);
 const minus15=minimumPrice===low&&firstAboveLow!==null
    ?Math.round((firstAboveLow-.01)*100)/100:null;
 const priorTotal=history.reduce((s,n)=>s+n,0);
 const total=priorTotal+(played?(Number(score)||0):0);
 const games=history.length+(played?1:0);
 return {
   model:'v4',before:p,after,delta:after-p,
   average:games?total/games:null,playedGames:games,
   recentForm,reference,target:b.referencePrice+b.eurosPerPoint*reference,
   expected:reference,thresholdPlus15:plus15,thresholdMinus15:minus15,
   canReachMinus15:minimumPrice===low,maxDropPercent:(minimumPrice-p)/p*100
 };
}

export function pickUpcoming(fixtures,season){
  const sorted=[...(fixtures||[])].filter(f=>f.round_number>=season.start_round).sort((a,b)=>a.round_number-b.round_number);
  const pending=sorted.find(f=>f.status!=='finalized'&&f.status!=='cancelled');
  const previous=sorted.find(f=>f.round_number===pending?.round_number-1);
  const open=!!pending&&pending.status==='scheduled'&&!!pending.starts_at
    &&new Date(pending.starts_at).getTime()>Date.now()
    &&(!previous || previous.status==='finalized');
  return {pending,previous,open};
}

export function parseDelimited(input,separator){
  const text=String(input||'').replace(/^\ufeff/,'');
  const first=text.split(/\r?\n/,1)[0];
  const sep=separator||(first.includes('\t')?'\t':(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',');
  const rows=[],row=[];let field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
    else if(c===sep&&!quoted){row.push(field);field='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(v=>String(v).trim()))rows.push([...row]);row.length=0;field='';}
    else field+=c;
  }
  row.push(field);if(row.some(v=>String(v).trim()))rows.push(row);
  if(quoted)throw new Error('CSV malformado: comiñas sen pechar');
  return rows;
}
const norm=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
export function rowsFromTable(table,players){
  if(!Array.isArray(table)||table.length<2)return [];
  const headers=table[0].map(norm);
  const idx=(...names)=>headers.findIndex(x=>names.includes(x));
  const cols={
    player:idx('jugador','xogador','player','nome','nombre','name'),
    pir:idx('pir','valoracion','valoracionacb','val','valacb'),
    min:idx('min','minutos','minutes','tempo'),
    pts:idx('pts','puntos','points','ptos'),
    reb:idx('reb','rebotes','rebounds'),
    ast:idx('ast','asistencias','assists','asis'),
    stl:idx('stl','robos','steals','recuperaciones'),
    blk:idx('blk','tapones','blocks'),
    tov:idx('tov','perdidas','turnovers')
  };
  const extraColumns=BOX_FIELDS.map(field=>({
    key:field.key,label:field.label,
    col:table[0].findIndex(raw=>field.aliases.some(alias=>
      alias==='+/-'?String(raw??'').trim()==='+/-':norm(raw)===norm(alias)))
  }));
  // Never silently use EFF when PIR isn't present.
  if(cols.player===-1||cols.pir===-1)throw new Error('A táboa necesita columnas Xogador e PIR/Valoración (EFF non equivale a PIR).');
  const names=Object.fromEntries(players.map(p=>[norm(p.name),p.id]));
  // Confirmed basketball-statistics alias, not a guess.
  if(names.adan)names.dunkos=names.adan;
  // Confirmed by the club: Pola (#30) is Edu Pola in source box scores.
  if(names.edu)names.pola=names.edu;
  const number=value=>{
    const raw=String(value??'').trim();if(raw==='')return 0;
    const n=Number(raw.replace(',','.'));return Number.isFinite(n)?n:NaN;
  };
  return table.slice(1).filter(row=>row.some(x=>String(x??'').trim())).map((row,i)=>{
    const name=String(row[cols.player]??'').trim(), player_id=names[norm(name)]||'';
    // Basketball Stats Assistant exports time as MM:SS (e.g. 03:21),
    // while some federation CSVs use numeric minutes. Accept both.
    const parseMinutes=value=>{
      const raw=String(value??'').trim();
      const mmss=raw.match(/^(\d{1,2}):(\d{2})$/);
      if(mmss){
        const m=Number(mmss[1]),sec=Number(mmss[2]);
        return sec<60?Math.round((m+sec/60)*100)/100:NaN;
      }
      return number(value);
    };
    const minutes=cols.min>=0?parseMinutes(row[cols.min]):0;
    const pir=number(row[cols.pir]);
    if(!Number.isFinite(pir)||!Number.isFinite(minutes))throw new Error('Número incorrecto na fila '+(i+2));
    // Blank or missing REB/AST means "unknown", whereas numeric 0 is
    // a real observed zero. These two states must never be conflated.
    const optionalCount=(col,label,signed=false)=>{
      if(col<0||String(row[col]??'').trim()==='')return null;
      const value=number(row[col]);
      if(!Number.isInteger(value)||value<(signed?-200:0)||value>(signed?200:100))
        throw new Error(label+' incorrecto na fila '+(i+2));
      return value;
    };
    let rebounds=optionalCount(cols.reb,'REB'),assists=optionalCount(cols.ast,'AST');
    const extra=Object.fromEntries(extraColumns.map(c=>[c.key,optionalCount(c.col,c.label,c.key==='eff'||c.key==='plus_minus')]));
    if(rebounds===null&&extra.off_reb!==null&&extra.def_reb!==null)
      rebounds=extra.off_reb+extra.def_reb;
    if(extra.fg_made===null&&extra.two_made!==null&&extra.three_made!==null)
      extra.fg_made=extra.two_made+extra.three_made;
    if(extra.fg_attempted===null&&extra.two_attempted!==null&&extra.three_attempted!==null)
      extra.fg_attempted=extra.two_attempted+extra.three_attempted;
    return {player_id,name,minutes,pir,played:minutes>0||pir!==0,
      points:cols.pts>=0?number(row[cols.pts]):0,
      rebounds,assists,
      rebounds_recorded:rebounds!==null,assists_recorded:assists!==null,
      ...extra,
      steals_recorded:extra.steals!==null,
      blocks_recorded:extra.blocks!==null,
      turnovers_recorded:extra.turnovers!==null};
  });
}
