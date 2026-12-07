# Progreso: Historial de commits y comparación de ramas

- Requisitos: REQ-004
- Plan: ./plan.md
- Última actualización: 2026-11-28

## Resumen de progreso

Todas las tareas completadas. La entrega de solo lectura de Git está implementada, probada y verificada; el plan se archiva en `completed/`.

## Trabajo completado

- Analizados el hito V0.4, la implementación Git existente (`git.ts`, `app.ts`, `GitPage`) y ADR-0007.
- Acordado el alcance: solo lectura primero; gestión mutable de ramas/worktrees y Pull Requests quedan para entregas posteriores.
- Creado REQ-004 con siete criterios de aceptación.
- Creado el plan de implementación con tareas, pruebas previstas y riesgos.
- Añadidos los contratos Zod compartidos de commits, ramas, comparación y diff de archivo; `ChangedFileSchema` se reutiliza en `GitStatusSchema`.
- Implementados el runner con código de salida, los validadores de referencias/SHAs y las consultas de lectura `getCommitLog`, `getCommitDetail`, `listBranches`, `compareRefs` y `getFileDiff`.
- Añadidos los endpoints de historial paginado, detalle, ramas, comparación y diff por archivo, con validación de parámetros y respuestas parseadas con los contratos.
- Ampliadas las pruebas de `apps/api/src/git.test.ts` para cubrir historial y paginación, detalle, ramas, comparación, diff versionado y no versionado, no mutación y rechazo de referencias, SHAs y rutas inválidas.
- Construidas las subvistas de Git en el frontend: Estado con diff por archivo, Historial paginado con detalle y Ramas con comparación; cliente de API y estilos añadidos.
- Ejecutada la verificación completa (`verify`, `typecheck`, `lint`, `test`, `build` y `git diff --check`) y revisado el diff final sin hallazgos de alcance, seguridad o mutaciones.

## Cambios realizados

- `docs/requirements/REQ-004-git-history-and-branch-comparison.md` añadido y aprobado.
- `docs/plans/active/v0-4-git-history-branch-comparison/` añadido con `plan.md` y `progress.md`; archivado en `docs/plans/completed/` al completar la entrega.
- Índice de requisitos y hoja de ruta actualizados para enlazar el requisito y el plan.
- `packages/contracts/src/index.ts`: añadidos `ChangedFileSchema`, `CommitSchema`, `CommitLogSchema`, `CommitDetailSchema`, `BranchSchema`, `BranchListSchema`, `ComparisonSchema` y `FileDiffSchema`, con sus tipos inferidos.
- `packages/contracts/src/index.ts`: añadidos los validadores `isValidRef`, `isValidSha` e `isValidFilePath` y los esquemas de entrada `CommitLogQuerySchema`, `ComparisonQuerySchema`, `FileDiffQuerySchema` y `CommitParamsSchema`.
- `apps/api/src/git.ts`: runner `runGitProcess` que expone el código de salida, `runGit` que falla en códigos distintos de cero, validadores `assertRef`/`assertSha`, validación de rutas y funciones `getCommitLog`, `getCommitDetail`, `listBranches`, `compareRefs` y `getFileDiff`.
- `apps/api/src/app.ts`: endpoints `GET /api/projects/:id/git/commits`, `/commits/:sha`, `/branches`, `/compare` y `/file`, con `safeParse` de parámetros y mensajes de error genéricos.
- `apps/api/src/git.test.ts`: fixture reutilizable con dos ramas y tres commits; diez pruebas que cubren estado, historial, paginación, detalle, ramas, comparación, diff, no mutación y validación.
- `apps/web/src/api.ts`: cliente de `commits`, `commit`, `branches`, `compare` y `fileDiff`, con parámetros codificados.
- `apps/web/src/App.tsx`: pestañas Estado, Historial y Ramas y comparación; archivo seleccionable con diff individual; historial paginado con detalle de commit; listado de ramas y formulario de comparación con `datalist`.
- `apps/web/src/styles.css`: estilos de pestañas, listas de commits, paginación, ramas y comparación.
- `apps/web/src/git.test.tsx`: pruebas de componente para el detalle de commit, el resultado de comparación y el recorrido completo de las tres subvistas con API simulada.

## Verificación

| Comando/comprobación | Resultado | Notas |
|---|---|---|
| `pnpm run verify` | Correcto | Documentación y estructura del workspace tras los cambios. |
| `pnpm --filter @agentic-workbench/contracts typecheck` | Correcto | Sin errores de tipos en los contratos. |
| `pnpm --filter @agentic-workbench/contracts build` | Correcto | Genera `dist` con declaraciones. |
| `pnpm run typecheck` | Correcto | Contratos, API y web. |
| `pnpm run test` | Correcto | API 27 pruebas y web 6 pruebas. |
| `pnpm run lint` | Correcto | ESLint en API, web y contratos. |
| Pruebas de `apps/api/src/git.test.ts` | Correctas | 10 pruebas: historial ordenado y paginado, detalle con archivos/diff, ramas con actual, comparación, diff versionado/no versionado, snapshot sin mutación y rechazo de entradas inválidas antes de Git. |
| Pruebas de `apps/web/src/git.test.tsx` | Correctas | 3 pruebas: detalle de commit, resultado de comparación y recorrido Estado → Historial → Ramas con API simulada, incluido el diff individual y la comparación. |
| Validación de esquemas con datos de muestra | Correcta | Los cinco contratos aceptan payloads válidos y rechazan una fecha no ISO. |
| `pnpm --filter @agentic-workbench/api build` | Correcto | Compila `git.ts` sin errores. |
| Prueba manual con repositorio fixture | Correcta | Historial paginado con `hasMore`, detalle con archivos y diff, ramas con actual, comparación, diff versionado y no versionado; `git status` y HEAD intactos; referencias y SHAs inválidos rechazados. |
| Repositorio sin commits | Correcto | `getCommitLog` devuelve lista vacía en lugar de error. |
| Prueba manual de endpoints con `app.request` | Correcta | `201` al registrar el proyecto; `200` en historial, detalle, ramas, comparación, diff versionado y no versionado; `400` en `base=-x`, `base=a..b`, `limit=500`, SHA inválido y ruta con `..`; `git status` y HEAD intactos. |
| `pnpm run build` | Correcto | Contratos, web y API; solo aviso preexistente de tamaño de chunks. |
| `git diff --check` | Correcto | Sin errores de whitespace. |
| Revisión final del diff | Correcta | Sin cambios fuera de alcance, secretos ni mutaciones; los datos Git se tratan como texto plano. |

## Decisiones y descubrimientos

- El alcance de V0.4 se divide en lectura (esta entrega) y mutación (entrega posterior con ADR de seguridad).
- "Vistas vinculadas a tareas" se interpreta como diff por archivo, sin vinculación a tareas.
- La integración con Pull Requests se difiere.
- Paginación de 50 commits por página; referencias locales (ramas, etiquetas y SHAs); archivos no versionados como contenido nuevo.
- `ChangedFileSchema` se comparte entre estado, detalle de commit y comparación para no duplicar `{ path, status }`.
- `CommitLogSchema` devuelve `offset`, `limit` y `hasMore`; el endpoint rechaza `limit > 200` y la función recorta el valor por defensa.
- `CommitSchema.date` exige ISO 8601 con zona (`datetime({ offset: true })`); `git log` usa `%aI`.
- El diff se mantiene como texto plano (`z.string()`), sin modelo de hunks, igual que `GitStatusSchema`.
- `runGitProcess` resuelve con el código de salida y `runGit` falla si no es cero; así el historial de un repositorio sin commits devuelve una lista vacía y no un error.
- `getFileDiff` obtiene el estado con `git status`, usa `git diff HEAD` para archivos versionados y `git diff --no-index` contra `os.devNull` para no versionados.
- Las rutas se pasan con el pathspec literal `:(literal)` para impedir que se interpreten como globs; las referencias se validan antes de ejecutar Git.
- La comparación usa `base..head` para los commits y `git diff base head` para archivos y diff.
- El campo `message` del historial corresponde al asunto del commit (`%s`).
- Los esquemas de query viven en `packages/contracts` para no añadir `zod` como dependencia directa de `apps/api` y compartir la validación con las funciones Git.
- Los endpoints validan con `safeParse` y devuelven mensajes genéricos; las respuestas se parsean con los contratos antes de enviarse.
- Las pruebas formales viven en `git.test.ts` a nivel de funciones Git, según la trazabilidad del plan; el comportamiento de los endpoints se comprobó manualmente con `app.request` y repositorio fixture.
- El fixture de pruebas usa el nombre de rama por defecto del entorno en lugar de asumir `main`, para no depender de la configuración de Git.
- La sección Git se divide en pestañas locales (Estado, Historial, Ramas y comparación) sin cambiar la ruta; `GitPage` se remonta con `key={project.id}` para reiniciar la subvista al cambiar de proyecto.
- En Estado, la lista de archivos es seleccionable y el diff individual se consulta bajo demanda; "Ver todo" vuelve al diff completo.
- El historial usa páginas de 50 commits y limpia la selección al cambiar de página.
- La comparación inicializa Base y Destino con una rama distinta y la rama actual; los campos aceptan ramas, etiquetas o SHAs y muestran sugerencias de ramas con `datalist`.
- Los datos de Git se renderizan como texto plano en `pre` y componentes de texto, sin HTML.
- La revisión final no encontró cambios fuera de alcance, secretos, dependencias nuevas ni operaciones mutables.
- La entrega cubre los siete criterios de REQ-004; la gestión mutable de ramas/worktrees, la integración con Pull Requests y la vinculación con tareas siguen fuera de alcance.

## Preguntas abiertas / bloqueos

- Ninguno.

## Siguiente paso

Ninguno; plan completado y archivado en `docs/plans/completed/`.
