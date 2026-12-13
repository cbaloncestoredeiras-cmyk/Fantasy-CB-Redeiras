# Continxencia: acceso público ao Fantasy fóra de Cloudflare

## Incidencia do 13 de decembro de 2026
O navegador en Galicia mostraba «Safari no puede abrir la página porque no ha podido conectarse al servidor». Outros usuarios do club tamén informaban de fallo.

Diagnóstico executado desde un runner remoto de GitHub e 20 sondas globais:
- O Worker responde con **HTTP 200, HTTPS válido, sen redirección** en `/`, e tamén entrega `app.js`, `config.js`, `sw.js` e logo por HTTP 200.
- Os DNS públicos Cloudflare 1.1.1.1 e Google 8.8.8.8 devolven IPs públicas para a URL, sen erro NXDOMAIN.
- Sondas HTTP en EE.UU., España (Barcelona/Madrid), Portugal e resto de Europa responden con HTTP 200.
- **Sonda residencial en Madrid do operador DIGI (AS57269): a súa resolución DNS local devolveu `0.0.0.0` para o dominio `fantasy-cb-redeiras.cbaloncestoredeiras.workers.dev`.**
- A mesma sonda usando o DNS de Cloudflare `1.1.1.1` obtivo `188.114.96.5` e `188.114.97.5`, IPs públicas correctas.
- Na proba HTTPS forzando ese DNS, a mesma rede entregou **unha resposta de `nginx`, non a resposta normal de Cloudflare** (proba adicional de filtrado na rede).
- A base Supabase está `ACTIVE_HEALTHY`; estatísticas e datos non se tocaron. A V4 do bróker continúa sen activarse na función de cálculo real.

Isto **demostra filtrado DNS e de tráfico nunha rede española concreta** e explica por que o sitio pode estar publicado e accesible globalmente pero fallar para varias persoas. A orixe/razón administrativa do bloqueo (por exemplo, se é un bloqueo de LaLiga) non queda demostrada por estas probas. Tampouco proba que todos os provedores presenten o mesmo bloqueo.

Fontes de diagnóstico:
- GitHub Actions, PR #41 «Diagnóstico temporal del acceso público».
- Globalping measurement inicial `2rRnp5PhyTkQmKkRY00021gB4`.
- Globalping DNS local `21uhhFZXNUeyz2OWC00021gB6`.
- Globalping DNS 1.1.1.1 `2UCdwFb1kAZo67J0t00021gB6`.
- Globalping HTTPS 1.1.1.1 `2o5ps6Avew0WwTUBi00021gB6`.
- Check-host: https://check-host.net/check-report/5f35edadke60

## Solución estrutural
**Non depender dun único dominio nin dun único provedor.** Conservar Cloudflare Workers como host principal e publicar tamén a mesma interface estática en GitHub Pages, usando Supabase como base común. Isto proporciona unha ruta por outra rede/CDN sen migrar usuarios, contas nin resultados.

Código engadido:
- `scripts/build-pages.mjs`: xera `dist/`, axusta rutas e PWA para o subdirectorio de GitHub Pages e desactiva só no host secundario as funcións de Service Worker e Web Push; a funcionalidade de inicio de sesión, datos, mercado e estatísticas permanece.
- `.github/workflows/pages-backup.yml`: compila e desprega automaticamente a copia GitHub Pages tras cada actualización de `main`.

Habilitación inicial, cando sexa necesaria:
1. Ir a `https://github.com/cbaloncestoredeiras-cmyk/Fantasy-CB-Redeiras/settings/pages`.
2. En **Build and deployment**, seleccionar **Source: GitHub Actions**.
3. Volver á pestana **Actions**, abrir **Backup Fantasy on GitHub Pages** e executar **Run workflow** en `main` se non comeza automaticamente.
4. Verificar que o despregamento finaliza en verde e probar a URL que informa o job. A URL típica do proxecto é `https://cbaloncestoredeiras-cmyk.github.io/Fantasy-CB-Redeiras/`, pero debe validarse antes de compartila.

Esta copia de emerxencia é accesible coas credenciais habituais do Fantasy; as sesións locais non se comparten entre dominios, polo que é normal iniciar sesión unha vez en cada un. As contrasinais e os datos seguen almacenados en Supabase e non en GitHub Pages.

Limitacións importantes:
- A copia secundaría é unha **web**, non unha PWA offline: os avisos push e o service worker están desactivados nela para evitar redireccións e confusión de scopes.
- Na copia, enviar correos de recuperación pode necesitar engadir a nova orixe na lista de URL autorizadas de Supabase Auth; a autenticación ordinaria por contrasinal funciona de maneira independente dese axuste.
- GitHub Pages é público para calquera persoa que abra a URL, pero o Fantasy segue protexido polo login e as políticas RLS da base. A interface xa era pública en Cloudflare.
- Non activar o bróker V4 na BD ata confirmar sincronización de interfaces, pois hai risco de mostrar limiares distintos.
