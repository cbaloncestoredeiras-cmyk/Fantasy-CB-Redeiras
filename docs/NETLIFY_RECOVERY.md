# Fantasy CB Redeiras · Aloxamento alternativo Netlify

O código actual pode despregarse nun host independente de `workers.dev`, mantendo a base de datos e as contas de Supabase orixinais.

**Configuración xa incluída en `netlify.toml`:**
- Repositorio: `cbaloncestoredeiras-cmyk/Fantasy-CB-Redeiras`.
- Branch: `main`.
- Build command: `npm run build`.
- Publish directory: `dist`.
- Node 22.
- `/config.js` é unha chave **pública** de Supabase; o login e os datos seguen protexidos por Supabase Auth + RLS. Nunca poñer service role/secret nas variables de contorno.

**Primeira publicación:** conectar Netlify ao repositorio de GitHub e seleccionar Deploy. O enderezo asignado por Netlify debe probarse antes de compartilo con xogadores. A configuración está preparada para autodespregar cada novo commit.

**Probas obrigatorias tras a publicación:**
1. `/` devolve HTML con `Content-Type: text/html` e sen `Content-Security-Policy: sandbox`.
2. `/app.js`, `/config.js`, `/sw.js`, `/style.css`, `/assets/redeiras-logo.webp` devolven o tipo correcto (HTTP 200).
3. En Safari e Chrome, aparece a pantalla de acceso sen erros.
4. Unha conta de proba autorizada pode iniciar sesión e ver os mesmos datos, clasificación e quinteto (non usar contas reais en scripts de diagnóstico).
5. Verificar dispoñibilidade desde operador afectado.
6. Os correos de recuperación e invitación poderían requirir engadir a URL alternativa na configuración de URL de redirección de Supabase Auth (non afecta ao login mediante contrasinal).

A app principal de Cloudflare pode continuar; non se modifica a URL anterior nin o bróker. Se ambas as URL funcionan, pódese publicar o enlace alternativo ás familias. A instalación PWA é distinta por orixe, pero comparten Supabase.

**Por que non usaremos funcións Supabase como host estático:** o gateway impón `Content-Type: text/plain` e `Content-Security-Policy: default-src 'none'; sandbox` sobre respostas HTML do Edge Function (verificación en Chrome), impedindo renderizar a aplicación. **Por que non usaremos raw.githack.com:** introduce unha páxina intermedia de advertencia e non é un aloxamento oficial para unha aplicación con acceso privado.
