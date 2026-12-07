# Progreso: Versión de entrega en el catálogo de requisitos

- Requisitos: REQ-007
- Plan: ./plan.md
- Última actualización: 2026-12-03

## Resumen de progreso

Implementación y verificación completadas. El catálogo de requisitos muestra la versión declarada en el roadmap, permite abrirla y ya no pinta botones «Plan». Queda pendiente la revisión visual del usuario antes de archivar el plan.

## Trabajo completado

- Analizada la página de requisitos y confirmado que los botones «Plan» eran backlinks a `plan.md` y `progress.md`.
- Aprobados REQ-007 y el plan con las decisiones de producto.
- Añadidas utilidades puras para la etiqueta corta de versión y el mapa requisito → versiones.
- Integrada la consulta de estado del proyecto en la página de requisitos.
- Sustituidos los botones «Plan» por etiquetas de versión pulsables.
- Añadido el estado «Sin versión» y conservados prioridad y aprobación.
- Añadidas pruebas puras y de componente.

## Cambios realizados

- `apps/web/src/project-state-view.ts`: `milestoneVersionLabel` y `requirementVersionsByPath`, con deduplicación por hito y orden de más nueva a más antigua.
- `apps/web/src/App.tsx`: `FeaturesPage` ahora consulta `api.state`, construye el mapa de versiones y abre el roadmap al pulsar una versión; se elimina el renderizado de `feature.plans`.
- `apps/web/src/styles.css`: `.feature-versions`, `.version-link` y `.version-empty`; retirado `.plan-link`.
- `apps/web/src/project-state-view.test.ts`: pruebas de etiqueta corta y mapa de versiones.
- `apps/web/src/features-page.test.tsx`: pruebas de versión, varias versiones, ausencia de planes, navegación y «Sin versión».
- `docs/requirements/REQ-007-version-entrega-catalogo-requisitos.md`: requisito aprobado.
- `docs/plans/active/v0-7-requirement-versions/plan.md`: plan aprobado y en revisión.
- `docs/product/roadmap.md` y `docs/requirements/README.md`: alta y enlaces de V0.7/REQ-007.

## Verificación

| Comando/comprobación | Resultado | Notas |
|---|---|---|
| `pnpm --filter @agentic-workbench/web test` | Correcto | 7 archivos y 33 pruebas, incluidas las 3 nuevas de la página y las 2 de utilidades. |
| `pnpm --filter @agentic-workbench/web typecheck` | Correcto | TypeScript de la web sin errores. |
| `pnpm run lint` | Correcto | ESLint en API, web y contratos. |
| `pnpm run test` | Correcto | API 27 pruebas y web 33 pruebas. |
| `pnpm run build` | Correcto | Contratos, web y API; solo el aviso preexistente de tamaño de chunks de Mermaid. |
| `pnpm run verify` | Correcto | 93 archivos Markdown y 21 obligatorios válidos; workspace válido. |
| `git diff --check` | Correcto | Sin errores de whitespace. |
| Servidor local en `127.0.0.1:4173` | Correcto | `/` responde 200 con el build nuevo. |
| Inspección visual en navegador | No ejecutada | No hay navegador de escritorio conectado a la sesión; pendiente de revisión del usuario. |

## Decisiones y descubrimientos

- La versión se deriva del roadmap, no de los planes que mencionan el requisito.
- Un requisito puede mostrar varias versiones; se deduplican por título de hito y se ordenan como en Estado.
- La etiqueta muestra solo `Vx.y`; el título completo queda en el atributo `title`.
- Si la consulta de estado falla o no encuentra la relación, la fila muestra «Sin versión» y la lista sigue disponible.
- El campo `plans` de la API se conserva, aunque la interfaz ya no lo muestra.
- La consulta de estado comparte `queryKey` con la vista de Estado, por lo que reutiliza la caché.

## Preguntas abiertas / bloqueos

- Pendiente la revisión visual del usuario.

## Siguiente paso

Revisar el catálogo de requisitos. Si la presentación es correcta, mover el plan a `docs/plans/completed/` y cerrar REQ-007.
