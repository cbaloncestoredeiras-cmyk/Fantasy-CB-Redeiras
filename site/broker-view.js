import {pts,escapeHtml as h} from './logic.js';

const threshold = n=>Number.isFinite(n)?pts(n):'Non alcanzable';

export function brokerProfileHtml(price,estimate,playedGames=0){
  // Thresholds are computed in exact hundredths of Fantasy points.
  const v4=estimate.model==='v4';
  const cards=[
    {label:'Manter o prezo',number:threshold(estimate.expected),detail:'pts Fantasy'},
    {label:'Subir un 15 %',number:'≥ '+threshold(estimate.thresholdPlus15),detail:'pts Fantasy'},
    {label:'Baixar un 15 %',number:'≤ '+threshold(estimate.thresholdMinus15),detail:estimate.canReachMinus15?'pts Fantasy':'pts · limiar teórico'}
  ];
  return '<section class="broker-overview" aria-label="Prezo e obxectivos do bróker">'+
    '<div class="broker-price"><div class="kpi-label">Prezo actual</div><strong>'+h(new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format((Number(price)||0)/1e6))+' M€</strong></div>'+
    '<div class="broker-targets">'+cards.map(c=>'<div class="broker-target"><span>'+h(c.label)+'</span><strong>'+h(c.number)+'</strong><small>'+h(c.detail)+'</small></div>').join('')+'</div>'+
    '<p class="broker-rounding">Limiares aproximados en puntos Fantasy.'+
    (estimate.canReachMinus15?'':' O descenso do 15 % non é alcanzable con este prezo: aínda cunha puntuación máis baixa, a caída máxima sería dun '+h(pts(Math.abs(estimate.maxDropPercent)))+' % polo prezo mínimo do bróker.')+'</p>'+
    '<details class="broker-explainer"><summary>Como funciona o bróker?</summary><div class="broker-explainer-content">'+
    (v4?
    '<p>Dende a X9, o bróker usa a <b>puntuación desta xornada</b> comparada cunha referencia individual: 85 % da esixencia correspondente ao prezo e 15 % da media ponderada dos últimos 3 partidos disputados (máis peso ao recente). Se aínda non xogou, úsase só o prezo.</p>'+
    '<p>Referencia = 0,85 × (prezo − 1.150.000 €) / 125.000 € + 0,15 × forma recente. Por cada punto Fantasy de diferenza, o prezo cambia un 2 %, con tope de ±15 % por xornada. Mínimo 450.000 € e redondeo a 5.000 €.</p>':
    '<p>Ata a X8, o bróker seguía a <b>media acumulada de puntos Fantasy</b>; os ausentes manteñen o prezo.</p>'+
    '<p>Prezo teórico histórico = 1.080.000 € + 125.000 € × media Fantasy; límite ±15 %, mínimo 450.000 € e redondeo a 5.000 €.</p>')+
    '<p>Os puntos Fantasy inclúen a valoración deportiva e as bonificacións correspondentes. Por iso un xogador barato pode subir incluso cun resultado negativo, pero non todos os xogadores soben coa mesma puntuación.</p>'+
    '<p>Os limiares son orientativos polo redondeo a 5.000 €. Os símbolos ≥ e ≤ marcan os puntos Fantasy necesarios para acadar as variacións máximas, tendo en conta o redondeo de 5.000 €. Se o prezo mínimo de 450.000 € impide baixar o 15 %, o valor amósase só como limiar teórico.</p>'+
    '<p class="mini muted">Partidos Fantasy puntuados: '+Math.max(0,Number(playedGames)||0)+'.</p>'+
    '</div></details></section>';
}
