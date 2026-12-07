# Plan de implementación: Versión de entrega en el catálogo de requisitos

- Estado: Listo para revisión
- Requisitos: REQ-007
- ADR relacionados: ADR-0008
- Riesgo: Bajo
- Aprobación: Aprobado

Estados del plan: Pendiente | En curso | Bloqueado | Listo para revisión | Completado. La aprobación es un campo separado.

## Objetivo

Mostrar en cada fila del catálogo de requisitos la versión del roadmap que declara el requisito, eliminando los botones «Plan» y el ruido de `progress.md` sin cambiar el backend ni el contrato.

## Alcance

### Incluye

- Utilidad pura para obtener la etiqueta corta de una versión.
- Utilidad pura para construir el mapa requisito → versiones desde los hitos del roadmap.
- Consulta del estado del proyecto desde la página de requisitos.
- Sustitución de los botones «Plan» por etiquetas de versión pulsables.
- Estado «Sin versión» para requisitos no declarados en el roadmap.
- Pruebas puras del mapa y pruebas de componente de la página.

### No incluye

- Cambios en `apps/api` o `packages/contracts`.
- Eliminar el campo `plans` de la respuesta de requisitos.
- Cambiar la vista de Estado del proyecto.
- Deducir versiones desde rutas de planes o desde backlinks.
- Modificar prioridad, estado de aprobación o contenido de los documentos.

## Situación actual

- `apps/web/src/App.tsx` define `FeaturesPage`, que consulta `api.features` y pinta un botón «Plan» por cada ruta devuelta en `feature.plans`.
- El endpoint de requisitos incluye todos los archivos de `docs/plans/` que mencionan un `REQ-###`, incluidos `progress.md`, por lo que una fila puede mostrar varios botones idénticos.
- `apps/web/src/project-state-view.ts` ya contiene el reconocimiento y orden de versiones introducido en REQ-006.
- La respuesta de estado expone los hitos con sus `requirements` enlazados, que es la relación declarada en el roadmap.
- No existe una prueba específica de la página de requisitos en la web; `apps/api/src/features.test.ts` cubre el endpoint.

## Diseño propuesto

- `apps/web/src/project-state-view.ts`:
  - `milestoneVersionLabel(title)`: devuelve `V0.1` cuando el título empieza por una versión y el título completo en caso contrario.
  - `requirementVersionsByPath(milestones)`: ordena los hitos con el criterio existente, recorre sus requisitos y devuelve un `Map` de ruta de requisito a versiones distintas `{ title, label, path }`.
- `apps/web/src/App.tsx`:
  - Exportar `FeaturesPage` para probarla.
  - Consultar `api.state` con la misma `queryKey` usada por la vista de Estado para aprovechar la caché.
  - Construir el mapa de versiones y, por cada fila, mostrar botones de versión que abren `milestone.path` (el roadmap).
  - Eliminar el renderizado de `feature.plans`.
  - Mostrar «Sin versión» cuando el mapa no tenga una entrada y la consulta de estado no esté cargando.
  - Mantener prioridad, estado de aprobación, título y enlace al requisito.
- `apps/web/src/styles.css`: sustituir el estilo `.plan-link` por `.version-link` y añadir `.version-empty`.
- Pruebas:
  - Ampliar `apps/web/src/project-state-view.test.ts` con etiqueta corta y mapa de versiones.
  - Crear `apps/web/src/features-page.test.tsx` con TanStack Query y API simulada.

## Archivos y áreas que se prevé modificar

- `apps/web/src/project-state-view.ts` — etiqueta de versión y mapa requisito → versiones.
- `apps/web/src/App.tsx` — consulta de estado y nueva presentación de la fila.
- `apps/web/src/styles.css` — estilos de versión y estado vacío.
- `apps/web/src/project-state-view.test.ts` — pruebas de las nuevas utilidades.
- `apps/web/src/features-page.test.tsx` — pruebas de la página con versión, varias versiones, sin versión y navegación.
- `docs/product/roadmap.md` — hito V0.7 y enlaces.
- `docs/requirements/README.md` — alta de REQ-007.

## Tareas

| Tarea | Estado | Criterios relacionados |
|---|---|---|
| Añadir etiqueta corta y mapa requisito → versiones | Completada | REQ-007-AC-01, REQ-007-AC-02, REQ-007-AC-03 |
| Consultar el estado y renderizar versiones en la fila | Completada | REQ-007-AC-01, REQ-007-AC-02, REQ-007-AC-04 |
| Retirar los botones «Plan» y ajustar estilos | Completada | REQ-007-AC-01, REQ-007-AC-05 |
| Añadir pruebas puras y de componente | Completada | REQ-007-AC-01, REQ-007-AC-02, REQ-007-AC-03, REQ-007-AC-04, REQ-007-AC-05, REQ-007-AC-06 |
| Ejecutar verificación completa y revisar el diff | Completada | Todos |

## Criterios de aceptación y relación con pruebas

| Criterio de aceptación | Verificación |
|---|---|
| REQ-007-AC-01 | Test de componente: REQ-001 con V0.1 y ausencia de «Plan». |
| REQ-007-AC-02 | Test puro y de componente con V0.3 y V0.1 en orden descendente. |
| REQ-007-AC-03 | Test de componente con un requisito sin hito enlazado. |
| REQ-007-AC-04 | Test de componente: pulsar versión abre el roadmap; pulsar título abre el requisito. |
| REQ-007-AC-05 | Test de componente con `plan.md` y `progress.md` en `feature.plans`: no generan botones. |
| REQ-007-AC-06 | Test de componente: prioridad y estado declarados permanecen visibles. |

## Riesgos y reversión

- La consulta de estado falla o tarda: la lista de requisitos sigue visible; no se atribuye versión si no se conoce.
- Requisito en varias versiones: se deduplican por título de hito y se ordenan como en Estado.
- Título de hito sin formato de versión: se usa el título completo como etiqueta.
- Reversión localizada: volver a renderizar `feature.plans` y retirar la consulta de estado; no hay cambios de API ni de datos.

## Decisiones que requieren aprobación

- Origen de la versión: línea `Requisitos:` del roadmap.
- Acción al pulsar: abrir el roadmap.
- Retirar los botones «Plan» en lugar de mantenerlos.

## Comandos de verificación

- `pnpm run typecheck`
- `pnpm run test`
- `pnpm run lint`
- `pnpm run build`
- `pnpm run verify`

## Condiciones de entrega

REQ-007 se cumple; las pruebas nuevas y existentes pasan; `typecheck`, `test`, `lint`, `build` y `verify` quedan registrados en `progress.md`; el diff final no incluye cambios de backend, contratos ni dependencias.
