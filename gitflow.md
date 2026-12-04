# Guia de Gitflow para Bicicleteria

Esta guia define el flujo de trabajo del equipo para colaborar sin romper la rama principal.

## Objetivo

- La rama `main` siempre debe estar estable.
- Nadie hace push directo a `main`.
- Todo cambio entra por Pull Request (PR) con revision y checks aprobados.

## Convencion de ramas

Usar nombres descriptivos y consistentes:

- `feat/<funcionalidad>-<opcional>`
- `fix/<bug>-<opcional>`
- `chore/<tarea>-<opcional>`
- `hotfix/<urgente>-<opcional>`

Ejemplos:

- `feat/inventario-filtros`
- `fix/login-validacion-email`
- `chore/actualizar-readme`
- `hotfix/error-500-health`

## Flujo de trabajo

1. Actualizar `main` local:

```bash
git checkout main
git pull origin main
```

2. Crear rama de trabajo:

```bash
git checkout -b feat/<funcionalidad>-<opcional>
```

3. Desarrollar y commitear:

```bash
git add .
git commit -m "feat: descripcion corta y clara"
```

4. Subir rama al remoto:

```bash
git push -u origin feat/<funcionalidad>-<opcional>
```

5. Abrir Pull Request:

- Base: `main`
- Compare: `feat/...` (o `fix/...`, `chore/...`)
- Completar descripcion: contexto, cambios y como probar.

6. Esperar CI y revision:

- El check requerido `format-and-build` debe pasar.
- Resolver comentarios de revision.
- Mantener rama actualizada con `main` si hace falta.

7. Merge a `main`:

- Solo luego de aprobacion.
- Se recomienda `squash merge` para historial limpio.

## Checklist antes de abrir PR

- El codigo compila y corre localmente.
- `npm run format:check` pasa.
- `npm run frontend:build` pasa.
- Cambios limitados a una sola funcionalidad/tarea, no mezclar varias ej. refact-ui-y-new-feature.
- Descripcion del PR clara y completa.
- Mensajes de commit claros.

## Reglas del repositorio (main)

- PR obligatorio para mergear.
- 1 aprobacion minima.
- Status checks obligatorios (`format-and-build`).
- Historial lineal requerido.
- Bloqueado force push en `main`.

## Buenas practicas

- PR pequenos y enfocados.
- No mezclar refactor grande con funcionalidad nueva.
- Describir impacto funcional y tecnico en el PR.
- Si hay cambios visuales, incluir captura o video corto.

## Comandos utiles

Ver ramas locales y remotas:

```bash
git branch -a
```

Traer cambios remotos:

```bash
git fetch --all --prune
```

Rebase de rama feature sobre main:

```bash
git checkout feat/<funcionalidad>-<opcional>
git fetch origin
git rebase origin/main
```

## Nota final

Este flujo aplica para todo el equipo. Si una tarea es urgente, usar `hotfix/...` y abrir PR igual, con prioridad de revision.

> Se excluye este archivo de la regla de PR obligatorio para permitir actualizaciones rapidas sin necesidad de revision, dado que es un documento de referencia y no codigo de produccion. Sin embargo, se recomienda seguir el mismo flujo para mantener orden y trazabilidad.
