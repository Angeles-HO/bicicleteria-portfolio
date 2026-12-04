# Bicicletería - Re

Proyecto académico final de la materia PPIV: aplicación web para una tienda
de bicicletas, con catálogo, inventario y flujo de compra. El repositorio
incluye código experimental y componentes heredados; no se presenta como un
sistema listo para producción. Por ejemplo, las contraseñas de usuarios se
almacenan en texto plano y la autorización requiere una revisión de seguridad.

## Funcionalidades implementadas

- Catálogo de bicicletas y repuestos, carrito y checkout.
- Registro e inicio de sesión, y administración de productos y categorías.
- Consulta y actualización de estados de envío.
- Integración de checkout de Mercado Pago configurable; transferencia manual y
  modo de prueba para desarrollo. PayPal no está integrado.

## Tecnologías y herramientas

- **Frontend:** React, TypeScript, Vite, Bootstrap y SCSS.
- **Backend:** Node.js y Express; PostgreSQL mediante `pg`.
- **Entorno:** Docker Compose con aplicación, PostgreSQL, migraciones SQL y Redis.
  Los scripts Python del repositorio son componentes de apoyo heredados.
- **Calidad:** pruebas de Node.js, Prettier, Husky y GitHub Actions.

## Arquitectura

El frontend consume la API HTTP de Express, que utiliza PostgreSQL para los
datos. Compose también inicia Redis; su presencia en el entorno no implica que
ya se haya implementado una cola o almacenamiento de sesiones con Redis.

# Estructura del Proyecto

```
src/main/Backend/server.js
src/main/Backend/scripts/
  legacy/
    pago_service.py
src/main/Frontend/app/
	configs/
	modules/
		home/
		login/
		inventory/
		checkout/
			legacy/
				ShipmentTrackingLegacy.tsx
				shipment-tracking-legacy.scss
	shared/
		auth/
		layout/
		model/
```

# Como levantar el proyecto

- Copiar `.env.example` a `.env` y establecer una contraseña propia en
  `DB_PASSWORD`. No subir `.env` al repositorio.
- Instalar dependencias en raiz: `npm install`
- Levantar backend + frontend juntos: `npm run dev:full`
- Solo backend: `npm run backend:dev`
- Solo frontend: `npm run frontend:dev`
- Build frontend: `npm run frontend:build`

o

- usar: ./setup-dev.sh para levantar todo con Docker Compose (recomendado)

No se crean usuarios de demostración automáticamente. Se puede registrar un
usuario desde la aplicación; la administración requiere configurar un usuario
administrador en la base de datos de desarrollo.

# Contenedores y Docker

- Construir imagenes: `npm run docker:build`
- Levantar stack completo (API + PostgreSQL + Redis): `npm run docker:up`
- Ver estado de contenedores: `npm run docker:ps`
- Ver logs: `npm run docker:logs`
- Bajar stack: `npm run docker:down`

Archivo principal de orquestacion:

- `docker-compose.yml`

Variables de entorno de referencia:

- `.env.example`

Servicios incluidos:

- `app`: API de bicicleteria en puerto 3000
- `postgres`: base de datos relacional en puerto 5432
- `redis`: cache/mensajeria liviana en puerto 6379

# Integracion y escalabilidad

## Integracion entre capas

- Frontend consume API Node por HTTP.
- Backend expone `/health` para observabilidad basica.
- Configuracion de integraciones via variables de entorno (`DB_*`, `REDIS_*`).
- Docker Compose conecta servicios por red interna (`bicicleteria_net`).

## Mejoras propuestas

- Separar dominios funcionales en backend: inventario, ventas, clientes, auth.
- Mover scripts Python a un worker dedicado (cola con Redis).
- Evaluar una herramienta de migraciones como Prisma o Knex, además de los
  scripts SQL actuales.
- Versionar API con prefijo (`/api/v1`) y contratos OpenAPI para Postman.
- Habilitar metrics/tracing para crecimiento (Prometheus + Grafana).

## CI/CD y calidad

- Git + GitHub como flujo principal de ramas y PRs.
- Hooks locales con Husky para validar formato/tests en pre-commit.
- Prettier para estandarizar codigo y `.gitattributes` para EOL consistente.
- GitHub Actions ejecuta instalación de dependencias, comprobación de formato,
  pruebas y compilación del frontend en pushes y pull requests a `main`.
  El despliegue no forma parte de ese workflow.

## Deploy en Dockploy

- Usar el repositorio y `docker-compose.yml` como fuente de despliegue.
- Definir variables de entorno seguras en Dockploy (no hardcodear secretos).
- Escalar por servicio segun carga (app, postgres, redis) y activar reinicio automatico.

# Flujo base actual

- Home (`/`): estado de backend y sesion
- Login (`/login`): acceso mediante la API de autenticación
- Inventario (`/inventario`): ruta protegida por autenticacion

# Pagos reales (Mercado Pago)

Estado actual:

- Mercado Pago: integrado (sandbox/live segun configuracion).
- Transferencia bancaria: alternativa manual si se configuran `BANK_NAME`,
  `BANK_CBU` y `BANK_ALIAS` en el entorno.
- PayPal: no integrado aun (se oculta del checkout para evitar fallas).

## Como habilitar Mercado Pago real

1. Crear credenciales en Mercado Pago Developers.
2. Definir variables en tu entorno/backend:

- `MP_ACCESS_TOKEN`: token de acceso de Mercado Pago.
- `MP_MODE`: `sandbox` o `live` (default recomendado en desarrollo: `sandbox`).
- `MP_SUCCESS_URL`: URL de retorno al aprobar.
- `MP_FAILURE_URL`: URL de retorno si falla.
- `MP_PENDING_URL`: URL de retorno pendiente.
- `MP_ALLOW_MOCK`: `true` o `false`.

3. Reiniciar backend y probar checkout con metodo Mercado Pago.

## Comportamiento esperado

- Si hay `MP_ACCESS_TOKEN`: se crea preferencia real y se abre checkout de Mercado Pago.
- Si no hay `MP_ACCESS_TOKEN` y `MP_ALLOW_MOCK=true`: se devuelve checkout mock para entorno local.
- Si no hay `MP_ACCESS_TOKEN` y `MP_ALLOW_MOCK=false`: la API responde error claro de configuracion.

## Endpoint util de diagnostico

- `GET /api/payments/providers`

Devuelve estado de proveedores (`enabled`, `configured`, `mode`, `requiresSetup`) para confirmar rapido si Mercado Pago quedo correctamente activo.

## Credenciales de prueba (sandbox)

Para probar la integración, crear una cuenta y credenciales de prueba propias.
No incluir tokens, contraseñas ni identificadores de cuentas en el repositorio.

Referencia oficial:

- https://www.mercadopago.com.ar/developers/es/docs/your-integrations/credentials

Seguridad:

- No guardar ni versionar contrasenia ni codigo de verificacion de usuarios de prueba.

# Orden y convenciones

- El root debe contener solo configuracion y orquestacion del proyecto.
- Nuevas pantallas React deben ir bajo `src/main/Frontend/app/modules/*`.
- Scripts Python experimentales o de apoyo deben ir bajo `src/main/Backend/scripts/*`.
- Se limpiaron archivos monoliticos sueltos del root y quedaron reubicados en carpetas `legacy`.
