# AGENTS.md — SensConverter

## Estado del repo

- Implementado: calculadora anónima, motor de conversión, biblioteca, herramienta global, auth opcional con Neon Auth, perfiles guardados, migraciones y pruebas.
- `SensConverter.md` sigue siendo la fuente de verdad funcional, salvo el backend: la spec pide Supabase y el proyecto migró a Neon (rama `feat/neon-migration`, diciembre de 2026). `README.md` documenta instalación, Neon, despliegue, juegos soportados y límites conocidos.
- El `AGENTS.md` de la raíz del workspace describe otro proyecto (`atlas`); al trabajar aquí, prevalece este archivo.
- Repositorio Git en `main`, desplegado en Vercel (`https://sensicore-zeta.vercel.app`). Comprueba `git log` antes de dar nada por publicado.
- `.env.local` (ignorado por Git) tiene el proyecto Neon real (`sensconverter`, `long-bird-67809513`, Frankfurt), el secreto de cookies y un usuario de prueba de Neon Auth. `npm run test:e2e` lo carga y ejecuta también las pruebas autenticadas y de RLS. Sin ese archivo o sin `TEST_USER_*`, esas pruebas se omiten y las omitidas no cuentan como aprobadas.
- No hay claves de base de datos en la app: el navegador solo habla con el proxy `/api/auth` y el servidor consulta la Data API con el JWT del usuario. `NEON_AUTH_COOKIE_SECRET` es distinto por entorno y no se sube al repo.

## Stack real

- Next.js 16.4.3 (App Router, Turbopack) + React 19.3 + TypeScript estricto + Tailwind CSS 4.
- Neon: Lakebase Postgres con RLS (`auth.uid()` de pg_session_jwt), Neon Auth / Managed Better Auth (`@neon/auth`) y Data API (`@neon/postgrest-js`) en `src/lib/backend`. Zod para validación. Esquema en `neon/migrations/0001_init.sql`.
- Vitest (unitarias) y Playwright (E2E: Chromium de escritorio y Pixel 7).
- npm como gestor de paquetes. Entorno Windows/PowerShell.
- Tema negro por defecto con selector en la cabecera (colorway negro en `[data-theme="dark"]` de `globals.css`, claro off-white en `:root`); el servidor de desarrollo a veces no recarga cambios de CSS: si un estilo nuevo no aparece, comprueba con `npm run build` antes de depurar.
- La estética es el tema Terrazzo de Hallmark: ficha técnica en papel y tinta, un único acento óxido, esquinas a 0, reglas de 2 px, Syne en titulares, Onest en el texto y JetBrains Mono solo para cifras. La calculadora y la referencia global van en `.plate` (borde de tinta y sombra dura sin desenfoque). Movimiento quieto: cifras que ruedan, el dial de la mira gira al elegir un ejemplo, fundido entre páginas; todo con versión `prefers-reduced-motion`. `DESIGN.md` es el documento normativo; `src/app/tokens.css` (valores del tema) y `src/app/globals.css` (nombres del proyecto) son la implementación. Las primeras líneas de `globals.css` son el sello de Hallmark y sus excepciones: no las borres. Son anti-referencia el sistema índigo anterior (aurora, cristal, pastillas), la "hoja de retransmisión" y el "Liquid Glass".

## Reglas que un agente suele romper

- El calculador debe funcionar al 100% sin cuenta y sin backend configurado. Nunca bloquearlo con login ni con un modal.
- No inventar yaw constants, fórmulas ni compatibilidades. Si no está verificado, la conversión se marca como no soportada/experimental.
- No simular auth ni guardado: nada de "guardado en la nube" sobre `localStorage`. Sin backend configurado, se dice explícitamente.
- Motor de conversión aislado de UI, auth y base de datos (`lib/conversion`, `lib/games`).
- Registro de juegos data-driven con capacidades declaradas; la UI no debe tener condicionales por juego.
- Fórmula base solo para modelos yaw: `cm360 = (360 × 2.54) / (DPI × sensitivity × yaw)`; inversa para obtener sensibilidad. Valida entradas y evita `NaN`/`Infinity`.
- El FOV se guarda en las unidades de cada juego (`fov.scale`) y se convierte con `lib/conversion/fov.ts`; las miras solo existen si el juego declara `zoom` con fuente. Viewspeed está desactivado a propósito: no hay fórmula pública verificable.
- RLS activado en tablas de usuario; nunca confiar en un user ID enviado por el cliente.
- Los inputs de DPI usan `step={1}`. No vuelvas a `step={50}` con `min={1}`: hace que 800 o 1600 sean valores HTML inválidos y bloquea el envío de los formularios.
- El nombre del producto es SensConverter (antes SensiCore). Marca, logo y colores siguen centralizados en `src/lib/brand.ts` y `globals.css`. La URL de Vercel (`sensicore-zeta`) y la clave de `localStorage` (`sensicore.global.v1`) conservan el nombre antiguo a propósito: cambiarlas rompe enlaces o borra preferencias guardadas.

## Convenciones de la spec

- La spec tiene rutas sin barras (`componentscalculator`, `libconversion`): interprétalas como `components/calculator`, `lib/conversion`, etc.
- Redondea según la precisión aceptada por cada juego y explica que el valor puede requerir redondeo; no muestres precisión falsa.
- `prefers-reduced-motion`, foco visible, labels y anuncios de resultados son requisitos, no extras.
- Actualiza el checklist de tareas al avanzar; no marcar algo como hecho solo por haber creado archivos.

## Comandos

Verificados en este repo:

```powershell
npm install
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck
npm test             # Vitest: 46 pruebas
npm run test:e2e     # Playwright: 50 pruebas (escritorio, móvil y sin backend)
npm run build        # incluye TypeScript; no hace falta tsc aparte
npm start            # sirve el build de producción
```

Una sola prueba:

```powershell
npx vitest run src/lib/conversion/engine.test.ts
npx vitest run src/lib/conversion/engine.test.ts -t "cm/360"
npx playwright test tests/e2e/calculator.spec.ts --project=chromium
```

- `next.config.ts` incluye `allowedDevOrigins: ["127.0.0.1"]`. Sin eso, Playwright carga la página desde `127.0.0.1` pero Next bloquea los recursos de desarrollo y la app no hidrata; los inputs parecen ignorar los cambios.
- `NEON_AUTH_BASE_URL`, `NEON_DATA_API_URL` y `NEON_AUTH_COOKIE_SECRET` se leen en el servidor en tiempo de ejecución; sin ellas, las páginas de cuenta muestran el aviso de configuración y `/api/auth` responde 503. `getCurrentUser()` lee `cookies()` fuera del try a propósito: si no, Next prerenderiza las páginas de cuenta como "sin sesión".
- Neon Auth no admite triggers sobre `neon_auth."user"`: la fila de `profiles` se crea por upsert al primer guardado. Contraseña mínima de 8 caracteres (Better Auth).
- Las pruebas autenticadas necesitan Neon migrado, `NEON_DATA_API_URL` y `TEST_USER_EMAIL` / `TEST_USER_PASSWORD` (usuario de Neon Auth); `playwright.config.ts` carga `.env.local` y usa un solo worker cuando hay usuario de prueba.
- `test:e2e` arranca dos servidores: el normal en 3100 y otro en 3101 sin backend (`NEXT_DIST_DIR=.next-e2e-sin-supabase`, variables con valor no válido para que Next no las lea de `.env.local`). Tras ejecutarlo, `next-env.d.ts` puede apuntar a esa carpeta; el siguiente `npm run dev` lo regenera. Las rutas de esa carpeta ya están en `tsconfig.json`.
- `SECURITY.md` recoge la revisión de seguridad. Las cabeceras (CSP, anti-iframe…) viven en `next.config.ts`; si añades un origen externo (analítica, imágenes, scripts), amplía la CSP o se bloqueará. El navegador no habla con Neon directamente, así que `connect-src` es solo `'self'`.
- En este equipo, `next dev` se detiene la primera vez que arranca para avisar de una vulnerabilidad de Next 16.4.3; al relanzarlo sigue. Si `test:e2e` falla con "webServer was not able to start", arranca antes los servidores de 3100 y 3101 y Playwright los reutiliza.
- Las clases de componente de `globals.css` viven en `@layer components` para que las utilidades de Tailwind (`md:hidden`, `min-w-0`, `pr-14`…) puedan sobrescribirlas. No las devuelvas al CSS sin capa.
- Playwright inyecta `caret-color: transparent` al hacer capturas. Si la captura ocurre antes de hidratar, React avisa de un `style` distinto; es un artefacto del test, no de la app.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
