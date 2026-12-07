# Plan de implementación: Versiones plegables en el estado del proyecto

- Estado: Completado
- Requisitos: REQ-006
- ADR relacionados: ADR-0008
- Riesgo: Bajo
- Aprobación: Aprobado

Estados del plan: Pendiente | En curso | Bloqueado | Listo para revisión | Completado. La aprobación es un campo separado.

## Objetivo

Ordenar las versiones del estado del proyecto de más nueva a más antigua y permitir plegar cada una, manteniendo visible su título y estado y sin cambiar el backend ni los contratos.

## Alcance

### Incluye

- Función pura que extrae y compara números de versión del título.
- Orden descendente estable de versiones y conservación del orden del roadmap para hitos sin versión.
- Estado de plegado por versión, con la más nueva desplegada inicialmente.
- Cabecera accesible con `aria-expanded`, `aria-controls` y operación por teclado.
- Etiqueta visible «VERSIÓN».
- Pruebas de orden, estado inicial, plegado y conservación de enlaces.

### No incluye

- Cambios en `apps/api`, `packages/contracts` o endpoints.
- Persistencia del plegado en almacenamiento local, base de datos o URL.
- Búsqueda, filtros o reordenación manual.
- Cambios de dependencias o del stack.
- Edición de documentos del repositorio.

## Situación actual

- `apps/api/src/project-state.ts` recorre las secciones `##` de `docs/product/roadmap.md` y devuelve `milestones` en el orden del documento.
- `packages/contracts/src/index.ts` define `ProjectMilestone` sin campos de versión, orden o plegado.
- `apps/web/src/App.tsx` renderiza `ProjectStateSummary` con todas las tarjetas abiertas y la etiqueta «HITO».
- `apps/web/src/styles.css` contiene los estilos `.milestone-card`, `.milestone-heading` y relacionados.
- `apps/web/src/project-state.test.tsx` cubre la vista con un único hito y la navegación a fuentes.

## Diseño propuesto

- `apps/web/src/project-state-view.ts`: módulo puro con la extracción y comparación de versiones.
  - Reconocer títulos que empiezan por `V`/`v` y componentes numéricos separados por puntos.
  - Comparar componentes numéricamente, no como texto.
  - Ordenar de forma estable: versiones descendentes primero; hitos sin versión después, conservando su índice original.
- `apps/web/src/App.tsx`: ordenar la lista recibida antes de renderizar y extraer una tarjeta de versión con estado de plegado local.
  - La primera tarjeta del orden (versión más nueva) nace desplegada; el resto, plegadas.
  - La cabecera actúa como control accesible y mantiene visibles título y `state-chip`.
  - El cuerpo plegable contiene objetivo, incidencias, enlaces, planes y tareas.
  - Cambiar la etiqueta «HITO» por «VERSIÓN».
- `apps/web/src/styles.css`: estilos del control de cabecera, indicador de plegado, foco visible y separación del cuerpo.
- Pruebas:
  - `apps/web/src/project-state-view.test.ts`: orden semántico, `V0.10` frente a `V0.9`, estabilidad y hitos sin versión.
  - `apps/web/src/project-state.test.tsx`: estado inicial, plegado/desplegado, etiqueta y enlaces tras la interacción.

## Archivos y áreas que se prevé modificar

- `apps/web/src/project-state-view.ts` — nuevo módulo de orden y reconocimiento de versiones.
- `apps/web/src/App.tsx` — orden, tarjeta plegable y etiqueta.
- `apps/web/src/styles.css` — estilos del control y del cuerpo plegable.
- `apps/web/src/project-state-view.test.ts` — pruebas puras del orden.
- `apps/web/src/project-state.test.tsx` — pruebas de interacción y accesibilidad básica.
- `docs/product/roadmap.md` — hito V0.6 y enlace a REQ-006 y al plan.
- `docs/requirements/README.md` — alta de REQ-006.

## Tareas

| Tarea | Estado | Criterios relacionados |
|---|---|---|
| Crear funciones puras de reconocimiento y orden de versiones | Completada | REQ-006-AC-01, REQ-006-AC-04 |
| Convertir cada versión en una tarjeta plegable accesible | Completada | REQ-006-AC-02, REQ-006-AC-03, REQ-006-AC-06 |
| Aplicar el orden, el estado inicial y la etiqueta «VERSIÓN» | Completada | REQ-006-AC-01, REQ-006-AC-03 |
| Añadir pruebas de orden, plegado y enlaces | Completada | REQ-006-AC-01, REQ-006-AC-02, REQ-006-AC-04, REQ-006-AC-05, REQ-006-AC-06 |
| Ejecutar verificación completa y revisar el diff | Completada | Todos |

## Criterios de aceptación y relación con pruebas

| Criterio de aceptación | Verificación |
|---|---|
| REQ-006-AC-01 | Test puro con `V0.2`, `V0.10`, `V0.9`, `V0.1` y test de componente con varias versiones. |
| REQ-006-AC-02 | Test de componente: pulsar el control, comprobar `aria-expanded` y contenido oculto/visible. |
| REQ-006-AC-03 | Test de componente: la versión más nueva aparece desplegada y las demás plegadas. |
| REQ-006-AC-04 | Test puro con versiones y hitos sin número, comprobando estabilidad. |
| REQ-006-AC-05 | Test de componente: abrir un enlace tras desplegar, plegar y volver a desplegar. |
| REQ-006-AC-06 | Test de componente sin títulos de versión: primer hito desplegado y resto plegados. |

## Riesgos y reversión

- Títulos de versión irregulares: los que no empiecen por `V`/`v` seguida de números se tratan como hitos sin versión y conservan su orden.
- Estado de plegado con datos que cambian al refrescar: las tarjetas usan claves estables; las ya montadas conservan su estado y las nuevas aplican el estado inicial.
- Accesibilidad: se usa un botón nativo con `aria-expanded` y `aria-controls`; el chevron no es la única señal.
- Reversión localizada: retirar el módulo de orden y el estado de plegado y volver al render actual; no hay cambios de API ni de datos.

## Decisiones que requieren aprobación

- La versión más nueva se abre por defecto y el resto permanece plegado.
- Los hitos sin número de versión se muestran después de las versiones, en su orden del roadmap.
- El plegado no se persiste; se reinicia al volver a abrir la vista.
- La etiqueta visible cambia de «HITO» a «VERSIÓN».

## Comandos de verificación

- `pnpm run typecheck`
- `pnpm run test`
- `pnpm run lint`
- `pnpm run build`
- `pnpm run verify`

## Condiciones de entrega

REQ-006 se cumple; las pruebas nuevas y existentes pasan; `typecheck`, `test`, `lint`, `build` y `verify` quedan registrados en `progress.md`; el diff final no incluye cambios de backend, contratos, dependencias ni persistencia.
