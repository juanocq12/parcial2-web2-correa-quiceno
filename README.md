# Parcial 2 — Biblioteca

API de préstamos de biblioteca construida sobre el proyecto del Parcial 1. Incluye JWT y roles, carga de portadas, eventos en tiempo real, el microservicio interno de multas, un API Gateway y Redis.

## Arquitectura

```text
Cliente
  │
  ▼
gateway :4000  ── proxy HTTP + WebSocket ──► core :4001
                                              ├── db :5432 (PostgreSQL 16)
                                              ├── cache :6379 (Redis 7)
                                              └── multas :4002 (red interna)
```

En Docker Compose **solo `gateway` publica un puerto**. `multas`, `core`, PostgreSQL y Redis no se exponen al host. El gateway reenvía `/api`, `/portadas` y `/socket.io`; deliberadamente no publica rutas `/multas`.

## Requisitos

- Node.js 24 LTS (o Node.js 22.18 o superior para desarrollo local).
- Docker Desktop con Docker Compose.
- Git.

## Arranque desde un clon limpio

1. Crea en GitHub un repositorio público vacío llamado `parcial2-web2-correa-quiceno` y clona este proyecto.
2. Prepara los archivos de entorno (si ya existe `.env`, agrega las claves que falten sin reemplazar tus valores):

   ```powershell
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   if (-not (Test-Path gateway\.env)) { Copy-Item gateway\.env.example gateway\.env }
   if (-not (Test-Path multas\.env)) { Copy-Item multas\.env.example multas\.env }
   ```

3. Usa valores secretos propios para `JWT_SECRET` y `TOKEN_INTERNO`. `JWT_SECRET` debe tener al menos 32 caracteres. En `multas/.env`, configura `TOKEN_INTERNO` con el mismo valor de la raíz.
4. Construye y arranca el stack:

   ```powershell
   docker compose up --build -d
   docker compose ps
   ```

   El servicio `core` aplica las migraciones al arrancar. Espera a que los servicios estén `healthy`.
5. Siembra los datos de demostración y las contraseñas:

   ```powershell
   docker compose exec core npm run seed
   ```

   El seed conserva `TRUNCATE ... RESTART IDENTITY`, prepara tres socios, cinco libros y tres préstamos activos. **Solo ejecútalo contra la base local del parcial:** reinicia sus datos.
6. Comprueba el gateway:

   ```powershell
   Invoke-RestMethod http://localhost:4000/salud
   ```

   Para detener el stack sin borrar datos: `docker compose down`. `docker compose down -v` también elimina los volúmenes de PostgreSQL y portadas.

## Cuentas de demostración

Después de ejecutar el seed:

| Rol | Email | Contraseña |
| --- | --- | --- |
| Bibliotecario | `laura@ucaldas.edu.co` | `Biblio123!` |
| Socio | `andres@ucaldas.edu.co` | `Socio123!` |
| Socio | `sofia@ucaldas.edu.co` | `Socio123!` |

El seed genera hashes bcrypt. Las respuestas de autenticación y las consultas públicas no exponen `passwordHash`.

## API

La URL pública es `http://localhost:4000`.

| Método | Ruta | Acceso |
| --- | --- | --- |
| `POST` | `/api/auth/registro` | Público; crea un rol `SOCIO` |
| `POST` | `/api/auth/login` | Público |
| `GET` | `/api/libros` | Público; filtros `buscar`, `disponibles`, `pagina`, `porPagina` |
| `GET` | `/api/libros/:id` | Público |
| `POST` | `/api/libros` | `BIBLIOTECARIO` |
| `POST` | `/api/libros/:id/portada` | `BIBLIOTECARIO`; form-data `portada`, JPEG/PNG/WebP, máximo 1 MB |
| `POST` | `/api/prestamos` | Autenticado; `libroId` en el cuerpo y socio derivado del token |
| `GET` | `/api/prestamos/mios` | Autenticado; historial propio |
| `GET` | `/api/prestamos` | `BIBLIOTECARIO`; listado general |
| `GET` | `/api/prestamos/:id` | Dueño del préstamo o `BIBLIOTECARIO` |
| `PATCH` | `/api/prestamos/:id/devolucion` | Dueño del préstamo o `BIBLIOTECARIO` |
| `GET` | `/api/socios/:id/prestamos` | El socio correspondiente o `BIBLIOTECARIO` |
| `GET` | `/api/reportes/resumen` | `BIBLIOTECARIO`; caché Redis de 60 s |
| `GET` | `/salud` | Gateway; verifica `core` y `multas` |

### Autenticación

Login:

```powershell
$login = Invoke-RestMethod http://localhost:4000/api/auth/login `
  -Method Post -ContentType 'application/json' `
  -Body '{"email":"sofia@ucaldas.edu.co","password":"Socio123!"}'
$token = $login.token
```

Crear un préstamo como el socio autenticado:

```powershell
Invoke-RestMethod http://localhost:4000/api/prestamos `
  -Method Post -ContentType 'application/json' `
  -Headers @{ Authorization = "Bearer $token" } `
  -Body '{"libroId":1}'
```

El backend ignora cualquier `socioId` enviado por el cliente y usa el `sub` del JWT verificado. Sin token la respuesta es 401; con un rol sin permisos es 403.

### Portadas

Sube el archivo en el campo `portada` (Postman: Body → form-data → tipo File). Se guarda bajo `uploads/portadas`, su nombre es aleatorio, y se sirve en `/portadas/<archivo>`. Compose conserva los archivos mediante el volumen `portadas`.

### Multas y devoluciones

Al confirmar la devolución, `core` actualiza préstamo e inventario en una transacción y **después** consulta a `multas`. El cálculo es de $1.000 por cada periodo completo de 24 horas posterior a `fechaLimite`. Si el servicio de multas no responde, la devolución se mantiene confirmada; la respuesta informa que el cálculo no estuvo disponible y el servidor registra el error. El endpoint interno requiere `x-token-interno` y no se enruta desde el gateway.

### Tiempo real

Socket.IO se publica por el gateway en `/socket.io`. El cliente entrega el JWT en el handshake:

```javascript
const socket = io('http://localhost:4000', {
  auth: { token },
});
socket.on('prestamo:creado', (prestamo) => console.log(prestamo));
socket.on('prestamo:actualizado', (prestamo) => console.log(prestamo));
```

El servidor verifica el token y asigna las salas a partir de sus claims (`socio:<id>` y `rol:<rol>`). El cliente no puede escoger salas arbitrarias; los eventos llegan al socio correspondiente y a los bibliotecarios.

### Redis

`GET /api/reportes/resumen` cachea los conteos de libros, socios y préstamos por 60 segundos. Crear o devolver un préstamo invalida esa entrada.

## Migraciones y semilla

La migración del Parcial 2 agrega el rol, el hash de contraseña obligatorio y la portada opcional, sin modificar la migración inicial del Parcial 1. En Compose se aplica `prisma migrate deploy` al arrancar `core`. Para regenerar el cliente después de modificar el schema:

```powershell
npx prisma generate
```

## Pruebas y diagnóstico

```powershell
npm install
npm test
docker compose logs -f core
docker compose logs -f gateway
docker compose logs -f multas
```

Las pruebas automatizadas cubren respuestas 400/401/403/404 y validación sin requerir consultas a PostgreSQL. Las pruebas funcionales de persistencia, uploads, Socket.IO, Redis, multas y la concurrencia necesitan el stack completo.

## Variables de entorno

- `.env.example`: configuración del core y Compose.
- `gateway/.env.example`: configuración del gateway para ejecución local.
- `multas/.env.example`: configuración del servicio interno de multas.

Los `.env` reales y las portadas subidas están excluidos de Git.
