# Progreso: Versiones plegables en el estado del proyecto

- Requisitos: REQ-006
- Plan: ./plan.md
- Última actualización: 2026-12-03

## Resumen de progreso

Implementación y verificación completadas. La vista ordena las versiones de más nueva a más antigua, abre solo la primera y permite plegar cada tarjeta conservando título y estado. El usuario confirmó la revisión visual y el plan queda archivado.

## Trabajo completado

- Analizada la vista actual, el parser del roadmap y el contrato de hitos.
- Aprobados REQ-006 y el plan con las decisiones de producto.
- Creado un módulo puro de reconocimiento y orden semántico de versiones.
- Convertidas las tarjetas de hito en versiones plegables accesibles.
- Aplicados el orden descendente, el estado inicial y la etiqueta «VERSIÓN».
- Añadidas pruebas de orden, estado inicial, plegado, enlaces y roadmap sin versiones.

## Cambios realizados

- `apps/web/src/project-state-view.ts`: reconocimiento de `Vx.y[.z]`, comparación numérica y orden estable con hitos sin versión al final.
- `apps/web/src/App.tsx`: orden de versiones antes de renderizar; tarjeta `ProjectVersionCard` con estado local de plegado, `aria-expanded`, `aria-controls`, etiqueta «VERSIÓN» y cuerpo oculto cuando está plegada.
- `apps/web/src/styles.css`: estilos de cabecera pulsable, foco visible, chevron, cuerpo plegable y ajuste responsive.
- `apps/web/src/project-state-view.test.ts`: pruebas puras de reconocimiento, orden numérico, estabilidad y hitos sin versión.
- `apps/web/src/project-state.test.tsx`: pruebas de orden, apertura inicial, plegado/desplegado, enlaces y fallback sin versiones.
- `docs/requirements/REQ-006-versiones-plegables-estado-proyecto.md`: requisito aprobado.
- `docs/plans/completed/v0-6-project-state-versions/plan.md`: plan aprobado y completado.
- `docs/product/roadmap.md` y `docs/requirements/README.md`: alta y enlaces de V0.6/REQ-006.

## Verificación

| Comando/comprobación | Resultado | Notas |
|---|---|---|
| `pnpm --filter @agentic-workbench/web test` | Correcto | 6 archivos y 28 pruebas, incluidas las 5 nuevas de orden y las 3 de interacción. |
| `pnpm --filter @agentic-workbench/web typecheck` | Correcto | TypeScript de la web sin errores. |
| `pnpm run lint` | Correcto | ESLint en API, web y contratos. |
| `pnpm run test` | Correcto | API 27 pruebas y web 28 pruebas. |
| `pnpm run build` | Correcto | Contratos, web y API; solo el aviso preexistente de tamaño de chunks de Mermaid. |
| `pnpm run verify` | Correcto | 90 archivos Markdown y 21 obligatorios válidos; workspace válido. |
| `git diff --check` | Correcto | Sin errores de whitespace. |
| Servidor local en `127.0.0.1:4173` | Correcto | `/` y `/api/projects` responden 200 con el build nuevo. |
| Inspección visual en navegador | Correcta | El usuario confirmó que V0.5 y V0.6 están probadas. |

## Decisiones y descubrimientos

- El orden se resuelve íntegramente en la web; el backend y el contrato siguen devolviendo los hitos en el orden del roadmap.
- La comparación de versiones es numérica por componentes, por lo que `V0.10` queda antes que `V0.9`.
- Los hitos sin versión se conservan al final con su orden original.
- El cuerpo plegable permanece en el DOM con `hidden`, de modo que `aria-controls` siempre apunta a un elemento existente.
- El plegado es estado local de cada tarjeta y no se persiste.
- El primer elemento del orden se abre por defecto; si no hay versiones, ese primer elemento es el primer hito del roadmap.

## Preguntas abiertas / bloqueos

- Ninguno.

## Siguiente paso

Sin trabajo pendiente. El plan está archivado en `docs/plans/completed/v0-6-project-state-versions/`.
