# Progreso: Diff visual dividido en la vista Git

- Requisitos: REQ-005
- Plan: ./plan.md
- Última actualización: 2026-12-03

## Resumen de progreso

Implementación completada y verificada. La vista dividida sustituye al texto unificado en Estado, detalle de commit y comparación. El usuario confirmó la revisión visual y el plan queda archivado.

## Trabajo completado

- Analizadas las tres vistas que muestran diff y el formato unificado que devuelve el backend.
- Acordado el alcance: solo lectura, vista dividida con colores, sin botón «Ver todo», sin nuevas dependencias.
- Creado REQ-005 con seis criterios de aceptación y el plan de implementación.
- Implementado el parser de diff unificado y la alineación de filas.
- Creado `DiffView` con colores, números de línea, marcas `+`/`-`, fallback y límite de filas.
- Integrado en Estado, detalle de commit y comparación; eliminado el enlace «Ver todo».
- Añadidas pruebas del parser, del componente y de la integración.

## Cambios realizados

- `docs/requirements/REQ-005-diff-visual-dividido.md` añadido.
- `docs/plans/completed/v0-5-git-diff-visual/` añadido con `plan.md` y `progress.md`.
- `apps/web/src/diff.ts`: parser de diff unificado (`parseDiff`) y alineación de eliminaciones/adiciones (`buildDiffRows`).
- `apps/web/src/DiffView.tsx`: vista dividida con dos columnas, números de línea, colores, estado por archivo, fallback a texto plano y límite de 2000 filas.
- `apps/web/src/App.tsx`: uso de `DiffView` en Estado, detalle de commit y comparación; archivos seleccionables en comparación y toggle para volver al diff completo; sin enlace «Ver todo».
- `apps/web/src/styles.css`: estilos de tabla, columnas, gutters, rojo/verde, hunk headers, avisos y truncado.
- `apps/web/src/diff.test.ts`: 8 pruebas del parser y de las filas alineadas.
- `apps/web/src/diff-view.test.tsx`: 6 pruebas del componente, filtro por archivo, binarios, fallback, vacío y truncado.
- `apps/web/src/git.test.tsx`: integración actualizada con diffs unificados y comprobación de celdas añadidas.

## Verificación

| Comando/comprobación | Resultado | Notas |
|---|---|---|
| `pnpm run verify` | Correcto | Documentación y estructura del workspace. |
| `pnpm run typecheck` | Correcto | Contratos, API y web. |
| `pnpm run lint` | Correcto | ESLint en API, web y contratos. |
| `pnpm run test` | Correcto | API 27 pruebas y web 20 pruebas. |
| Pruebas de `apps/web/src/diff.test.ts` | Correctas | 8 pruebas: modificado, añadido, eliminado, binario, sin salto final, rutas con espacios, texto no reconocido y alineación de filas. |
| Pruebas de `apps/web/src/diff-view.test.tsx` | Correctas | 6 pruebas: columnas y colores, filtro por archivo, binario, fallback, vacío y límite de 2000 filas. |
| `pnpm run build` | Correcto | Contratos, web y API; solo aviso preexistente de tamaño de chunks. |
| `git diff --check` | Correcto | Sin errores de whitespace. |
| Revisión del diff | Correcta | Sin cambios en backend, contratos ni mutaciones; datos renderizados como texto. |
| Revisión visual del usuario | Correcta | Confirmó que V0.5 y V0.6 están probadas. |

## Decisiones y descubrimientos

- La vista dividida es la representación principal; no hay toggle unificado.
- No existe botón «Ver todo»: el diff completo se recupera pulsando de nuevo el archivo seleccionado, tanto en Estado como en Comparación.
- El parser y la alineación viven en `apps/web/src/diff.ts`, son puros y no añaden dependencias.
- Los binarios y las salidas no reconocidas usan texto plano como fallback.
- Se renderizan como máximo 2000 filas por archivo y se avisa de las omitidas.
- El color no es la única señal: cada fila incluye `+`/`-` y la tabla tiene cabeceras «Anterior»/«Nuevo».
- El resaltado intra-línea queda diferido a una entrega posterior.

## Preguntas abiertas / bloqueos

- Ninguno.

## Siguiente paso

Sin trabajo pendiente. El plan está archivado en `docs/plans/completed/v0-5-git-diff-visual/`.
