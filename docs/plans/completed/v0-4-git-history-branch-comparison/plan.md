# Plan de implementación: Historial de commits y comparación de ramas

- Estado: Completado
- Requisitos: REQ-004
- ADR relacionados: ADR-0005, ADR-0007
- Riesgo: Bajo
- Aprobación: Aprobado

Estados del plan: Pendiente | En curso | Bloqueado | Listo para revisión | Completado. La aprobación es un campo separado.

## Objetivo

Ampliar la vista Git de solo lectura con historial de commits, detalle de commit, listado y comparación de ramas y diff por archivo, manteniendo el backend como único acceso a Git y sin mutar el repositorio.

## Alcance

### Incluye

- Reutilizar el runner Git seguro existente y añadir validación de referencias y SHAs.
- Nuevas consultas de backend: historial paginado, detalle de commit, ramas, comparación y diff por archivo.
- Endpoints de solo lectura y esquemas Zod compartidos.
- Subvistas de frontend integradas en la sección Git.
- Pruebas de API, contratos y componentes.

### No incluye

- Operaciones mutables de Git (ramas, worktrees, checkout, commit, etc.).
- Integración con Pull Requests o remotos.
- Vinculación de diffs o commits con tareas de los planes.
- Paginación infinita o actualización automática.

## Situación actual

`apps/api/src/git.ts` expone `runGit` (spawn sin shell, timeout de 5 s, salida máxima de 1 MiB) y `getGitStatus`. `apps/api/src/app.ts` sirve `GET /api/projects/:id/git`. `packages/contracts` define `GitStatusSchema`. La sección `GitPage` de `apps/web/src/App.tsx` muestra rama, archivos modificados y diff. `apps/api/src/git.test.ts` verifica que la consulta actual no muta el repositorio.

## Diseño propuesto

- `git.ts` conserva un único runner seguro `runGit(project, args)` y añade funciones de dominio que devuelven datos ya parseados: `getCommitLog`, `getCommitDetail`, `listBranches`, `compareRefs` y `getFileDiff`.
- Se añade un helper de validación (`assertRef`/`assertSha`) aplicado antes de pasar referencias como argumentos; se usa `--` donde Git lo admite para separar rutas y evitar inyección de opciones.
- Los endpoints de `app.ts` validan parámetros con Zod, obtienen el proyecto registrado y devuelven contratos parseados; los errores se traducen a mensajes genéricos.
- El frontend añade subvistas dentro de la sección Git (Estado, Historial, Ramas/Comparar) y mantiene TanStack Query para el estado remoto.
- Todos los comandos son de lectura: `log`, `show`, `for-each-ref`, `rev-list` y `diff`.

Decisiones técnicas de esta entrega:

- Paginación del historial: 50 commits por página (máximo 200), con desplazamiento.
- Referencias comparables: ramas locales, etiquetas y SHAs; sin ramas remotas.
- Archivos no versionados: se muestran como contenido nuevo en el diff por archivo.
- Detalle de commit: archivos afectados obtenidos con `--name-status` y diff con límites existentes.

## Archivos y áreas que se prevé modificar

- `apps/api/src/git.ts` — runner y consultas de solo lectura.
- `apps/api/src/app.ts` — endpoints de historial, commit, ramas, comparación y diff por archivo.
- `packages/contracts/src/index.ts` — esquemas Zod de commits, ramas, comparación y diff.
- `apps/api/src/git.test.ts` — pruebas de las nuevas consultas y de validación.
- `apps/web/src/api.ts` — cliente de los nuevos endpoints.
- `apps/web/src/App.tsx` — subvistas de la sección Git.
- `apps/web/src/styles.css` — estilos de las subvistas.

## Tareas

Registra aquí las tareas de este plan; no mantengas un backlog separado.
Estados permitidos: Pendiente | En curso | Bloqueada | Completada.

| Tarea | Estado | Criterios relacionados |
|---|---|---|
| Añadir contratos Zod de commits, ramas, comparación y diff de archivo | Completada | REQ-004-AC-01, REQ-004-AC-02, REQ-004-AC-03, REQ-004-AC-04, REQ-004-AC-05 |
| Implementar validación de referencias/SHAs y funciones Git de solo lectura | Completada | REQ-004-AC-06, REQ-004-AC-07 |
| Añadir endpoints de solo lectura con validación Zod | Completada | REQ-004-AC-01, REQ-004-AC-02, REQ-004-AC-03, REQ-004-AC-04, REQ-004-AC-05 |
| Ampliar pruebas de API (historial, comparación, diff, validación y no mutación) | Completada | REQ-004-AC-01, REQ-004-AC-02, REQ-004-AC-03, REQ-004-AC-04, REQ-004-AC-05, REQ-004-AC-06, REQ-004-AC-07 |
| Construir las subvistas de Git en el frontend | Completada | REQ-004-AC-01, REQ-004-AC-02, REQ-004-AC-03, REQ-004-AC-04, REQ-004-AC-05 |
| Ejecutar verificación completa y revisar el diff final | Completada | Todos |

## Criterios de aceptación y relación con pruebas

| Criterio de aceptación | Verificación |
|---|---|
| REQ-004-AC-01 | Test API de `getCommitLog` con repositorio fixture: orden y metadatos. |
| REQ-004-AC-02 | Test API de detalle de commit: archivos y diff; estado del repositorio intacto. |
| REQ-004-AC-03 | Test API de listado de ramas con marca de rama actual. |
| REQ-004-AC-04 | Test API de comparación: commits divergentes y diff entre referencias. |
| REQ-004-AC-05 | Test API de diff por archivo versionado y no versionado. |
| REQ-004-AC-06 | Comparar `git status` y HEAD antes y después de las consultas. |
| REQ-004-AC-07 | Tests de referencias inválidas (`-x`, `a..b`) rechazadas sin ejecutar Git. |

## Riesgos y reversión

- Inyección de opciones Git mediante referencias: mitigado con validación estricta y separador `--`.
- Salidas grandes: mantener el límite de 1 MiB y el timeout; paginar el historial.
- Renderizado de datos no confiables: tratar mensajes, ramas y contenido como texto plano.
- Reversión localizada: retirar endpoints y subvistas; `getGitStatus` y la vista actual permanecen intactos.

## Decisiones que requieren aprobación

- Aprobar REQ-004 y este plan antes de iniciar la implementación.

## Comandos de verificación

- `pnpm run typecheck`
- `pnpm run test`
- `pnpm run build`
- `pnpm run lint`
- `pnpm run verify`

## Condiciones de entrega

REQ-004 se cumple; las pruebas de los siete criterios pasan; `pnpm run verify`, `typecheck`, `test`, `build` y `lint` quedan registrados en `progress.md`; la revisión del diff final no encuentra mutaciones ni cambios fuera de alcance.
