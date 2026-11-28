# CardataScraper · Dashboard de análisis (Tremor)

Dashboard de análisis **Next.js 14 + [Tremor](https://tremor.so)** (`@tremor/react` v3)
conectado a **[Neon](https://neon.tech)** (PostgreSQL serverless). Muestra **toda
la información** de la base de datos y es un punto de partida listo para
desplegar en internet.

## Qué hace

- **Resumen (`/`)**: KPIs + gráficos Tremor sobre la tabla `cars` (autos
  normalizados): total, precio mediano/promedio, rango, marcas/modelos, km,
  anuncios por marca, precio mediano por marca, histograma de precios,
  autos por año, combustible, transmisión, carrocería, ubicación, evolución
  temporal de `created_at`, y cobertura de datos.
- **Autos (`/cars`)**: tabla completa con búsqueda, filtros (marca, combustible,
  transmisión, carrocería, año, precio), orden y paginación.
- **Explorador (`/explorer`)**: descubre **todas** las tablas de la base de datos
  en vivo desde `information_schema`, diccionario de columnas, y permite ver
  **cada tabla completa** (`/explorer/[tabla]`, paginación, orden, búsqueda).
- **Calidad de datos (`/quality`)**: completitud (% nulos) y cardinalidad por
  columna de **toda** la base de datos.

## API JSON (solo lectura)

| Endpoint | Descripción |
|---|---|
| `GET /api/health` | Estado y conexión a la DB |
| `GET /api/overview` | KPIs + todas las agregaciones del resumen |
| `GET /api/cars?make=&model=&year=&price_min=&price_max=&limit=&offset=&sort=&order=&search=…` | Autos filtrados + `total` |
| `GET /api/tables` | Todas las tablas + columnas + conteo de filas |
| `GET /api/tables/[name]?schema=public&limit=&offset=&sort=&order=&q=&quality=1` | Filas de cualquier tabla; `quality=1` perfil de calidad |

Los identificadores de tabla/columna se validan contra `information_schema`
(whitelist) y se escapan; los valores siempre van como parámetros. **Solo
SELECT**: el dashboard nunca modifica la base de datos.

## Conexión a Neon

Variables de entorno (elige **una** forma):

```bash
# (A) Cadena de conexión completa de Neon (recomendado; usa el pooler):
DATABASE_URL=postgresql://usuario:clave@ep-xxxx-pooler.region.aws.neon.tech/basedatos?sslmode=require

# (B) Variables separadas (mismos nombres que usa CardataScraper):
NEON_HOST=ep-xxxx-pooler.region.aws.neon.tech
NEON_PORT=5432
NEON_DB=cardata
NEON_USER=usuario
NEON_PASSWORD=clave
```

También se aceptan `POSTGRES_URL` y `NEON_DATABASE_URL`. Si se construye la URL
desde `NEON_*`, se fuerza `sslmode=require`. **Nunca** subas `.env.local` a git
(ya está ignorado) ni pongas credenciales en el repositorio.

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # rellena DATABASE_URL o NEON_*
npm run dev                  # http://localhost:3000
```

## Despliegue en internet (Vercel)

Este proyecto es Next.js puro y Tremor se integra nativamente con Vercel.

```bash
npx vercel            # o conecta el repo en vercel.com/new
npx vercel --prod
```

En **Settings → Environment Variables** del proyecto en Vercel, define
`DATABASE_URL` (o las `NEON_*`) con los valores de tu proyecto Neon. No hace
falta ninguna otra configuración: el build (`next build`) no necesita acceso a
la base de datos porque todas las páginas son dinámicas
(`force-dynamic`). Cualquier host de Node que soporte Next.js (Render, Railway,
Netlify, Fly…) funciona igual.

## Estructura

```
app/
  page.tsx                 Resumen (Tremor)
  cars/page.tsx            Tabla de autos + filtros
  explorer/page.tsx        Lista de tablas + diccionario
  explorer/[table]/page.tsx Ver cualquier tabla completa
  quality/page.tsx         Calidad de datos
  api/...                  Rutas JSON (solo lectura)
components/
  ui.tsx                   Re-export de Tremor como client components
  Charts.tsx               Gráficos Tremor (client)
  CarsFilters.tsx          Filtros (client)
  Nav.tsx                  Navegación
lib/
  db.ts                    Conexión Neon + quoting seguro
  schema.ts                Descubrimiento de schema + lectura genérica
  cars.ts                  Analítica de `cars`
  format.ts                Formato es-MX (MXN, números, fechas)
```

## Notas sobre los datos

Los datos provienen del scraper CardataScraper. La tabla `cars` tiene campos
anulables (p. ej. `body_type`, `fuel_type`, `mileage`, `transmission` a menudo
vacíos), `price` en MXN enteros con **outliers** (ver "Calidad de datos" y el
histograma robusto P1–P99), y `created_at` = momento de inserción en Neon. Los
KPIs distinguen **promedio vs. mediana** y siempre reportan la **cobertura**.
