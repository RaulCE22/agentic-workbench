# Plan de implementación: Diff visual dividido en la vista Git

- Estado: Completado
- Requisitos: REQ-005
- ADR relacionados: ninguno (solo lectura)
- Riesgo: Bajo
- Aprobación: Aprobado

Estados del plan: Pendiente | En curso | Bloqueado | Listo para revisión | Completado. La aprobación es un campo separado.

## Objetivo

Sustituir el diff en texto unificado por una vista dividida de dos columnas, con eliminaciones en rojo y adiciones en verde, en Estado, Historial y Comparación, manteniendo el backend sin cambios y el repositorio intacto.

## Alcance

### Incluye

- Parser de diff unificado en TypeScript puro, sin dependencias.
- Componente de diff dividido con números de línea, marcas `+`/`-` y colores.
- Integración en Estado, detalle de commit y comparación.
- Selección de archivo en la comparación y toggle para volver al diff completo, sin botón «Ver todo».
- Fallback a texto plano para binarios o salidas no reconocidas.
- Límite de 2000 filas por archivo con aviso.
- Pruebas del parser, del componente y de la integración.

### No incluye

- Operaciones mutables de Git, Pull Requests o vinculación con tareas.
- Resaltado intra-línea.
- Dependencias nuevas.
- Cambios en contratos o endpoints.

## Situación actual

`apps/api/src/git.ts` devuelve `diff` como texto unificado (`--no-renames --no-color`). `apps/web/src/App.tsx` lo muestra en un `<pre>` dentro de `GitStatusView`, `CommitDetailView` y `ComparisonResult`. La comparación lista archivos y muestra un diff conjunto. `apps/web/src/git.test.tsx` cubre las subvistas con API simulada.

## Diseño propuesto

- `apps/web/src/diff.ts`: tipos `DiffFile`, `DiffHunk`, `DiffLine` y `DiffRow`; funciones `parseDiff(text)` y `buildDiffRows(hunk)`.
  - `parseDiff` reconoce cabeceras `diff --git`, `---`/`+++`, `new file mode`, `deleted file mode`, `Binary files`, hunks `@@` y líneas de contexto/eliminadas/añadidas.
  - `buildDiffRows` empareja eliminaciones y adiciones consecutivas para alinearlas en dos columnas y rellena el lado que falte.
- `apps/web/src/DiffView.tsx`: componente presentacional que memoiza el parseo, filtra por archivo cuando recibe `path`, aplica el límite de filas y muestra fallback en texto plano.
- `apps/web/src/App.tsx`: sustituir los `<pre>` por `DiffView`; en la comparación, la lista de archivos pasa a ser seleccionable y el archivo seleccionado se alterna al volver a pulsarlo. Se elimina el enlace «Ver todo».
- `apps/web/src/styles.css`: estilos de tabla, columnas, números de línea, rojo/verde y avisos.
- Pruebas: `diff.test.ts`, `diff-view.test.tsx` y ajustes en `git.test.tsx`.

## Archivos y áreas que se prevé modificar

- `apps/web/src/diff.ts` — nuevo parser y utilidades de filas.
- `apps/web/src/DiffView.tsx` — nuevo componente de renderizado.
- `apps/web/src/App.tsx` — integración y selección en comparación.
- `apps/web/src/styles.css` — estilos del diff dividido.
- `apps/web/src/diff.test.ts` — pruebas del parser.
- `apps/web/src/diff-view.test.tsx` — pruebas del componente.
- `apps/web/src/git.test.tsx` — ajuste de la integración.

## Tareas

| Tarea | Estado | Criterios relacionados |
|---|---|---|
| Implementar el parser de diff y las filas alineadas | Completada | REQ-005-AC-01 |
| Crear `DiffView` con colores, números, fallback y límite | Completada | REQ-005-AC-01, REQ-005-AC-04, REQ-005-AC-06 |
| Integrar en Estado, Historial y Comparación y quitar «Ver todo» | Completada | REQ-005-AC-02, REQ-005-AC-03 |
| Ampliar pruebas del parser, componente e integración | Completada | REQ-005-AC-01, REQ-005-AC-02, REQ-005-AC-03, REQ-005-AC-04, REQ-005-AC-05, REQ-005-AC-06 |
| Ejecutar verificación completa y revisar el diff | Completada | Todos |

## Criterios de aceptación y relación con pruebas

| Criterio de aceptación | Verificación |
|---|---|
| REQ-005-AC-01 | Tests del parser y del componente con un diff con contexto, eliminaciones y adiciones. |
| REQ-005-AC-02 | Test de integración con API simulada en Estado, Historial y Comparación. |
| REQ-005-AC-03 | Test de comparación: seleccionar archivo, ver su diff y volver a pulsarlo. |
| REQ-005-AC-04 | Test con diff binario y diff no reconocido. |
| REQ-005-AC-05 | Las consultas siguen siendo de solo lectura; no se añaden comandos Git. |
| REQ-005-AC-06 | Test con más de 2000 filas y aviso de recorte. |

## Riesgos y reversión

- Casos borde del formato unificado (rutas con espacios, binarios, ausencia de salto final): el parser cae a texto plano si no reconoce la salida.
- Diffs grandes: límite de 2000 filas por archivo y memoización del parseo.
- Accesibilidad: se añaden marcas `+`/`-` además del color.
- Reversión localizada: retirar `DiffView` y volver a los `<pre>` existentes; no hay cambios de API.

## Decisiones que requieren aprobación

- Sin botón «Ver todo»: volver al diff completo se hace pulsando de nuevo el archivo seleccionado.
- Sin toggle unificado: la vista dividida es la única representación; el texto plano queda solo como fallback.
- Resaltado intra-línea diferido.

## Comandos de verificación

- `pnpm run typecheck`
- `pnpm run test`
- `pnpm run build`
- `pnpm run lint`
- `pnpm run verify`

## Condiciones de entrega

REQ-005 se cumple; las pruebas del parser, componente e integración pasan; `verify`, `typecheck`, `test`, `build` y `lint` quedan registrados en `progress.md`; la revisión final no encuentra mutaciones ni cambios fuera de alcance.
