# Bróker Redeiras V4 · entra en vigor na X9 (decembro 2026)

## Por que cambiar
A fórmula V3 perseguía directamente `1.080.000 € + 125.000 € × media acumulada`, cunha variación de ±15 % por xornada. Isto causaba subidas do 15 % aínda con resultados moi negativos: na X7 Álex obtivo -1,89 e Iago -1,22 e ambos subiron o máximo. Non se deben penalizar todas as puntuacións negativas: a esixencia depende do prezo e da forma.

**V4 é unha regra de deseño, non un modelo de predición estatística validado**: só temos catro xornadas dispoñibles (X5-X8) e poucos partidos por xogador. É intencionadamente sinxela, estable, transparente e sensible ao prezo.

## Fórmula exacta
Entradas:
- P = prezo do xogador antes da xornada, en euros.
- S = puntos **Fantasy** da xornada (VAL + bonus por vitoria + bonus de votos, sen arredondar de novo).
- F = media ponderada dos últimos **ata tres** partidos previos finalizados nos que **si xogou**, con pesos 1, 2, 3 de antigo a recente. As ausencias non contan.
- Sen partidos anteriores, non se usa F.

Referencia de rendemento (puntos Fantasy):
- Se existe F: `R = 0,85 × (P − 1.150.000) / 125.000 + 0,15 × F`.
- Se non existe F: `R = (P − 1.150.000) / 125.000`.

Cambio porcentual: `d = max(−0,15, min(+0,15, 0,02 × (S − R)))`.

Prezo novo: `max(450.000, min(floor(P × 1,15 / 5.000) × 5.000, max(ceil(P × 0,85 / 5.000) × 5.000, round(P × (1 + d) / 5.000) × 5.000)))`.

A fórmula mantén o ±15 % como máximo, prezo mínimo de 450.000 € e múltiplos de 5.000 €. Un xogador que non xoga mantén exactamente o prezo (sen penalización nin incremento).

**Regra histórica**: todos os partidos con `round_number < 9` seguen usando a fórmula V3 en previsualización, revisión ou corrección. Os datos, fichaxes, patrimonios e prezos X5-X8 non se recalculan nin reescriben.

## Simulación retrospectiva con resultados reais X5–X8 (19 xogadores)
Partindo dos prezos de apertura e reexecutando os mesmos puntos Fantasy:
- 13 actuacións con puntos negativos; V3: dúas subidas ≥10 % con negativo. V4: ningunha.
- V4 aínda permite tres subidas **pequenas** con negativo (Álex X5 +1,88 %, Iago X7 +1,92 % e Iván X5 +1,76 %).
- V3: mercado final 26,365 M€; V4 contrafactual: 25,86 M€.
- Quintetos teóricos por baixo de 6 M€ con BA+interior distintos e prezos da X8: V3 1.389; V4 1.998. Isto non incorpora ganancias de cada usuario nin convocatorias/lesións.

## Exixencia para X9 cos prezos reais despois da X8
| Xogador | Para empezar a subir | Para subir +15 % | Para baixar −15 % |
|---|---:|---:|---:|
| Juan | +13,78 | +21,18 | ≤+6,27 |
| Álvaro | +5,29 | +12,52 | ≤−2,11 |
| Mateo | +2,72 | +9,86 | ≤−4,62 |
| Álex | +0,70 | +7,99 | ≤−6,81 |
| Iago | −1,40 | +5,62 | ≤−8,71 |

Por exemplo, Iago (925.000 €) consegue 935.000 € con −1 Fantasy; Álvaro (1.590.000 €) baixa a 1.355.000 € con −12 Fantasy. A recompensa é relativa ao rendemento e ao prezo.

## Probas de rachas e converxencia
- Iago con cinco partidos futuros consecutivos de +7: 925k → 1.060k → 1.210k → 1.350k → 1.475k → 1.585k (V4).
- Álvaro con cinco partidos futuros consecutivos de +15: 1.590k → 1.825k → 2.095k → 2.355k → 2.570k → 2.730k.
- Con rendemento constante S, o equilibrio do modelo tende a `P ≈ 1.150.000 € + 125.000 € × S`, coa forma recente converxendo a S: hai límite natural, non crecemento indefinido por rachas.
- Tres partidos de −12 para Álvaro: 1.590k → 1.355k → 1.155k → 985k.

## Seguridade, publicación e revisión
- Fonte autoritativa: `private.next_price_v4`, chamada por `private.fantasy_calculate_fixture` só para `round_number >= 9`.
- A UI calcula os limiares con `brokerEstimateV4` e presenta o modelo real; a contaxe de puntos anteriores ordénase por número de xornada.
- Non activar o cambio de backend ata que a web de Cloudflare publique esta nova interface: unha versión antiga mostraría limiares **incorrectos**. A aplicación de Supabase e a publicación da web deben coordinarse.
- Validar `npm test`, `npm run check`, `npm run build`, revisión SQL reversible e comparación de puntos/prezos X5-X8 antes de publicar X9.
- A regra está fixada para o resto da temporada: monitorizar efectos anómalos pero non axustar parámetros de forma oculta nin a metade dunha xornada.
- Non se pode garantir que nunca haxa que revisala: a base dispoñible é pequena e lesións/roles poden cambiar.

## Referencia externa
O SuperManager ACB usa un mecanismo de prezo teórico baseado na media e ±15 %, que **ás veces concede +15 % con resultados negativos elevados**. O Fantasy Redeiras V4 é unha decisión propia que pretende limitar esa inercia, e **non unha copia do sistema ACB**.

https://acb.com/es/liga/noticias/supermanager-acb-para-novatos-25-26-como-funciona-el-broker-143456
