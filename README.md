# SensConverter

Conversor de sensibilidad de ratón entre juegos, con el **cm/360** como referencia física. La calculadora funciona al 100 % sin cuenta y sin backend. Las cuentas son opcionales y solo añaden guardado y sincronización.

**En producción:** https://sensicore-zeta.vercel.app

> El nombre (antes «SensiCore») está centralizado en `src/lib/brand.ts`. La URL de Vercel conserva el nombre antiguo.

## Qué incluye

- Conversión en vivo entre juegos con modelo yaw lineal.
- Tres métodos: distancia 360°, FOV aware y distancia de monitor. El método específico del juego permanece desactivado hasta tener una fórmula verificada.
- Herramienta global de cm/360 con equivalencias por juego.
- Biblioteca de juegos con búsqueda, filtros y estado de verificación real.
- Calculadora anónima sin login, sin base de datos y sin resultados inventados.
- Cuentas opcionales con Neon Auth (Managed Better Auth): registro, acceso, recuperación de contraseña, sesión persistente, cierre de sesión y borrado de la propia cuenta.
- Perfiles guardados en Postgres: crear, editar, renombrar, duplicar, borrar, favoritos y un perfil preferido por juego.
- Preferencia global (cm/360 y DPI) guardada por usuario.
- RLS activado: cada usuario solo puede leer y modificar sus propios registros.
- Diseño claro estilo SaaS (blanco, grises neutros, un acento índigo, Geist), documentado en `DESIGN.md`; responsive, con foco visible, `prefers-reduced-motion` y anuncios de resultados.

## Stack

- Next.js 16.4 (App Router, Turbopack) + React 19.3
- TypeScript estricto + Tailwind CSS 4 con tokens CSS propios (sistema "Retícula", ver `DESIGN.md`)
- GSAP + Lenis para el movimiento y el scroll suave; Three.js para el anillo de 360° (carga diferida)
- Neon: Lakebase Postgres con RLS, Neon Auth (`@neon/auth`) y Data API (`@neon/postgrest-js`)
- Zod para validación en servidor
- Vitest para unitarias y Playwright para E2E
- npm

## Requisitos

- Node.js 20.9 o superior (recomendado 22 LTS).
- npm 10 o superior.
- Para las cuentas: un proyecto de Neon con Auth y Data API. Sin él, la calculadora sigue funcionando.

## Puesta en marcha

```powershell
npm install
npm run dev
```

Abre `http://localhost:3000`.

La calculadora y la biblioteca funcionan sin crear `.env.local`. Las páginas de cuenta muestran un aviso explicando qué falta; no simulan un login ni un guardado.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en `http://localhost:3000` |
| `npm run build` | Build de producción (incluye TypeScript) |
| `npm start` | Sirve el build de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest, 147 pruebas unitarias |
| `npm run test:watch` | Vitest en modo watch |
| `npm run test:e2e` | Playwright: escritorio, móvil y un servidor sin backend |

Una sola prueba unitaria:

```powershell
npx vitest run src/lib/conversion/engine.test.ts
npx vitest run src/lib/conversion/engine.test.ts -t "cm/360"
```

Una sola prueba E2E:

```powershell
npx playwright install chromium
npx playwright test tests/e2e/calculator.spec.ts --project=chromium
```

El servidor de Playwright arranca en el puerto `3100` para no chocar con el desarrollo normal.

## Configurar Neon (opcional)

1. Crea un proyecto en [neon.com](https://neon.com) (región AWS) y activa **Auth** y **Data API** (Data API con Neon Auth como proveedor).
2. Aplica `neon/migrations/0001_init.sql` desde el SQL Editor de Neon: tablas, índices, triggers, RLS, grants, el límite de 200 perfiles y `delete_own_account()`.
3. Copia `.env.example` a `.env.local` y rellena:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   ```dotenv
   NEON_AUTH_BASE_URL=https://ep-xxx.neonauth.c-x.region.aws.neon.tech/neondb/auth
   NEON_DATA_API_URL=https://ep-xxx.apirest.c-x.region.aws.neon.tech/neondb/rest/v1
   NEON_AUTH_COOKIE_SECRET=una-cadena-aleatoria-de-32-o-mas-caracteres
   ```

   El secreto firma las cookies de sesión: genéralo con `openssl rand -base64 32` y usa uno distinto por entorno.
4. Reinicia `npm run dev`.

Cómo encaja:

- El navegador solo habla con `/api/auth/[...path]`, el proxy de Neon Auth en el propio dominio. Ninguna URL ni secreto de Neon llega al cliente y la CSP sigue en `connect-src 'self'`.
- Las server actions piden el JWT de la sesión (`auth.token()`) y consultan la Data API con él. RLS usa `auth.uid()` (pg_session_jwt); el id de usuario nunca viene del cliente.
- Las variables no son `NEXT_PUBLIC_*`: se leen en el servidor en tiempo de ejecución.
- `localhost` está permitido por defecto como dominio de confianza de Neon Auth. Cada dominio de despliegue hay que añadirlo en Auth → Domains.
- Neon Auth no admite triggers sobre su tabla de usuarios: la fila de `profiles` se crea al primer guardado (upsert).
- Mínimo de 8 caracteres en la contraseña (lo impone Better Auth). La verificación de correo al registrarse está desactivada: la sesión se crea al momento.

### Correo en producción

La recuperación de contraseña envía un enlace que vuelve a `/reset-password?token=…`. El correo compartido de Neon sirve para probar, pero los enlaces en producción requieren **SMTP propio** (Auth → Email en Neon). Un enlace caducado o usado vuelve con `?error=INVALID_TOKEN` y la página ofrece pedir otro.

## Pruebas E2E autenticadas

Las pruebas de cuenta y de aislamiento RLS se omiten si faltan variables. Playwright carga `.env.local`, así que basta con dejar allí `TEST_USER_EMAIL` y `TEST_USER_PASSWORD` (un usuario de Neon Auth) junto a `NEON_DATA_API_URL`:

```powershell
npm run test:e2e
```

Las pruebas autenticadas crean, editan y eliminan un perfil real; no uses una cuenta con datos que quieras conservar. Con usuario de prueba, Playwright usa un solo worker para que escritorio y móvil no compitan por el mismo perfil.

## Fórmulas y criterio

Para juegos con modelo yaw lineal:

```text
cm/360     = (360 × 2.54) / (DPI × sensibilidad × yaw)
sensibilidad = (360 × 2.54) / (DPI × cm/360 × yaw)
```

- El resultado se calcula en doble precisión y se redondea solo al mostrarlo o copiarlo, según los decimales que acepta el juego de destino. La calculadora muestra cuánto cambia el giro por ese redondeo (µm o mm por vuelta).
- Las constantes que son un ángulo exacto se guardan sin redondear (0.0001 rad en Rainbow Six y Reflex, 0.00075 rad en Hunt, 1/60° en Diabotical).
- FOV aware conserva el ángulo en el centro de la mira: `tan(FOV_destino/2) / tan(FOV_origen/2)`.
- Distancia de monitor conserva una fracción del ancho de pantalla: `atan(p × tan(FOV_destino/2)) / atan(p × tan(FOV_origen/2))`.
- Un mismo cm/360 no garantiza la misma sensación: FOV, zoom, ADS, recoil, aceleración y suavizado también influyen.

No se inventan constantes. Si un juego no tiene una fórmula documentada, permanece como **pendiente** y no devuelve un número.

## Juegos soportados

Verificados (24): la constante sale del motor o la dan al menos dos fuentes independientes.

| Juego | Yaw (°/count) |
| --- | ---: |
| Counter-Strike 2 | 0.022 |
| Counter-Strike 1.6 / Source / CS:GO | 0.022 |
| Deadlock | 0.044 |
| Apex Legends | 0.022 |
| Titanfall 2 | 0.022 |
| Team Fortress 2 | 0.022 |
| Left 4 Dead 2 | 0.022 |
| Insurgency (2014) / Day of Infamy | 0.022 |
| VALORANT | 0.07 |
| Overwatch 2 | 0.0066 |
| Destiny 2 | 0.0066 |
| Marvel Rivals | 0.0175 |
| Call of Duty: Warzone / MW2019 → BO7 | 0.0066 |
| Call of Duty 4 / MW2 (2009) / Black Ops I–III | 0.022 |
| Fortnite | 0.005555 |
| THE FINALS | 0.001 |
| Halo Infinite | 0.0225 |
| Quake Champions | 0.022 |
| Quake Live / Quake III Arena | 0.022 |
| DOOM Eternal / DOOM (2016) | 0.022 |
| Diabotical | 0.016666667 |
| Reflex Arena | 0.005729578 |
| Rainbow Six Siege X | 0.005729578 |
| Hunt: Showdown 1896 | 0.042971835 |

Experimentales (13): una sola fuente; la calculadora los convierte pero avisa.

| Juego | Yaw (°/count) |
| --- | ---: |
| ARC Raiders | 0.001375 |
| Insurgency: Sandstorm | 0.14 |
| Ready or Not | 0.1750004 |
| Squad | 0.1749825 |
| Arena Breakout: Infinite | 0.102374 |
| Delta Force | 0.01 |
| FragPunk | 0.0499127 |
| BATTALION: Legacy (1944) | 0.0175 |
| Escape from Tarkov | 0.125 |
| Rust | 0.1125 |
| Halo: The Master Chief Collection | 0.0222222 |
| Far Cry 5 / New Dawn / 6 | 0.022 |
| Krunker | 0.13750955 |

Pendientes, sin conversión (5): PUBG: Battlegrounds, Battlefield 6 / 2042, Splitgate, Paladins, Unreal Tournament. No siguen un modelo yaw lineal (curva exponencial, offset o yaw que depende del FOV) y no se devuelve un número.

Las fuentes de cada constante están enlazadas en `/methodology`. Una actualización del juego puede invalidar una constante: comprueba siempre en el rango de práctica.

## Estructura

```text
src/
  app/                 Rutas, server actions, proxy /api/auth
  components/          Calculadora, biblioteca, cuenta, perfiles, UI
  lib/
    conversion/        Motor puro + pruebas unitarias
    games/             Registro data-driven de juegos
    backend/           Neon Auth (servidor y navegador), Data API y configuración
    db/                Consultas y tipos de la base de datos
  app/globals.css      Tokens, superficies y componentes del sistema visual
DESIGN.md              Sistema visual normativo (tokens, reglas, componentes)
neon/migrations/       Esquema, RLS, triggers e índices
tests/e2e/             Flujos anónimos, de cuenta y de aislamiento
```

El motor de conversión (`src/lib/conversion`) no importa React, el backend ni componentes. La UI no tiene condicionales por juego: lee capacidades y estado del registro.

## Despliegue

### Vercel

Desplegado en **https://sensicore-zeta.vercel.app** (proyecto `sensicore`). Configuración aplicada:

- `NEON_AUTH_BASE_URL`, `NEON_DATA_API_URL` y `NEON_AUTH_COOKIE_SECRET` en Production y Preview (con un secreto propio por entorno). No se sube `.env.local`: `.vercelignore` lo excluye.
- El dominio de producción está dado de alta como dominio de confianza en Neon Auth; los previews necesitan el suyo.
- Migración aplicada en el proyecto Neon real (`sensconverter`).

Para volver a desplegar desde este directorio:

```powershell
npx vercel deploy --prod
```

Si cambias el dominio, añádelo como dominio de confianza en Neon Auth o el inicio de sesión responderá `invalid domain`.

### Node / VPS

```powershell
npm ci
npm run build
npm start
```

Sirve el proceso detrás de HTTPS (por ejemplo, con un reverse proxy) y define las variables de Neon en el entorno del proceso. No uses `next dev` en producción.

## Limitaciones conocidas

- El FOV y la resolución se editan en cada lado de la calculadora, junto al DPI; el FOV se convierte a su valor real según esa resolución (horizontal 4:3, horizontal 16:9 o vertical, todos Hor+). Fortnite no tiene FOV documentado y no ofrece métodos con FOV.
- Miras: solo TF2 (modelo de Source SDK, verificado) y la AWP de CS2 (experimental). El resto de juegos no tiene un modelo de zoom público y la app no da valores de mira. Viewspeed no está disponible por falta de una fórmula verificable; el método específico del juego está desactivado.
- No se modelan recoil, aceleración del ratón, suavizado ni la respuesta interna del motor.
- Los juegos pendientes no se pueden elegir en la calculadora; la biblioteca explica por qué.
- El slider de cada juego puede redondear o limitar el valor calculado. Ajusta el valor exacto en el juego si no coincide.
- Sin cuenta, la preferencia global se guarda en `localStorage` (`sensicore.global.v1`) y se dice explícitamente. No es almacenamiento en la nube ni se presenta como tal.
- El estado de la calculadora no se persiste entre visitas.
- No hay cambio de email desde la app; la recuperación de contraseña y el borrado de cuenta sí están disponibles.
- Las cuentas creadas en Supabase no se migraron: Neon Auth no acepta sus hashes de contraseña, así que hay que registrarse de nuevo.
- Las pruebas autenticadas y el aislamiento RLS requieren Neon configurado y un usuario de prueba. Con un solo usuario, el aislamiento se prueba desde su lado: solo lee filas propias y escribir a nombre de otro id devuelve la violación de política 42501.
- La verificación de constantes es una revisión documental, no una medición física continua.

## Estado de verificación

Comprobado en este repositorio:

- `npm run lint`: sin errores.
- `npm run typecheck`: sin errores.
- `npm test`: 147 pruebas superadas (incluida la ida y vuelta sin perder una micra en cada juego).
- `npm run build`: build de producción correcto.
- `npm run test:e2e`: 52 superadas. Incluye cuenta, RLS entre usuarios, Chromium de escritorio, Pixel 7 y la app sin backend.

Las pruebas autenticadas se omiten si no hay Neon configurado o usuario de prueba; las omitidas no cuentan como aprobadas.
