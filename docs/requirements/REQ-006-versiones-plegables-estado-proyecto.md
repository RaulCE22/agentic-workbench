# REQ-006: Versiones plegables y ordenadas en el estado del proyecto

- Estado: Aprobado
- Prioridad: Media
- Responsable: Propietario del proyecto
- ADR relacionados: ADR-0008

## Propósito

Facilitar la lectura del estado de un proyecto priorizando la versión más reciente y reduciendo el ruido visual cuando el roadmap acumula muchos hitos, planes y tareas.

## Alcance

### Incluye

- Ordenar las versiones presentadas de la más nueva a la más antigua.
- Permitir plegar y desplegar cada versión de forma individual.
- Mantener visibles el título y el estado derivado cuando la versión está plegada.
- Abrir por defecto la versión más nueva y mantener plegadas las demás.
- Conservar los enlaces a documentos fuente y los datos derivados sin modificarlos.
- Mostrar tras las versiones los hitos cuyo título no declara un número de versión.

### No incluye

- Cambiar el parser, el contrato o los endpoints del backend.
- Persistir el estado de plegado en almacenamiento local, base de datos o URL.
- Filtrar, buscar o reordenar manualmente versiones.
- Modificar el orden de los documentos del repositorio.
- Editar roadmap, planes o tareas desde Workbench.
- Añadir dependencias nuevas.

## Actores y permisos

El usuario local consulta en modo de solo lectura proyectos que registró explícitamente. Plegar o desplegar una versión no requiere permisos adicionales y no altera archivos ni Git.

## Requisitos funcionales

### RF-01 — Ordenar versiones de más nueva a más antigua

Al presentar el resumen, las versiones reconocidas se ordenan por su número de versión de mayor a menor, comparando cada componente numérico.

### RF-02 — Plegar y desplegar una versión

Cada versión se puede plegar y desplegar individualmente. Al plegarla se ocultan el objetivo, las incidencias, los enlaces, los planes y las tareas, pero permanecen visibles su título y su estado derivado.

### RF-03 — Estado inicial

Al entrar en la vista, la versión de número más alto aparece desplegada y el resto plegadas. Si no hay ninguna versión reconocida, se despliega el primer hito en el orden del roadmap.

### RF-04 — Conservar datos y fuentes

Plegar o desplegar no altera los datos derivados ni los enlaces. Cada elemento mantiene su documento fuente y sigue siendo navegable cuando la versión está desplegada.

### RF-05 — Hitos sin número de versión

Los hitos cuyo título no declara una versión se muestran después de las versiones reconocidas, conservando el orden en que aparecen en el roadmap.

## Reglas de negocio

- RN-01: Se reconoce una versión cuando el título comienza por `V` o `v`, seguida de componentes numéricos separados por puntos, por ejemplo `V0.5` o `V1.2.3`.
- RN-02: La comparación es numérica: `V0.10` es más nueva que `V0.9`.
- RN-03: Las versiones con el mismo número conservan el orden del roadmap.
- RN-04: La versión no se infiere del cuerpo, la ruta ni los planes; solo del título del hito.
- RN-05: La etiqueta visible de cada tarjeta es «VERSIÓN».
- RN-06: El estado de plegado es estado de interfaz y no se persiste; al volver a abrir la vista se aplica de nuevo el estado inicial.
- RN-07: La mejora es solo de presentación: no reordena la fuente ni cambia los estados derivados.
- RN-08: Si el roadmap no contiene versiones reconocidas, se despliega el primer hito en el orden del roadmap y el resto permanece plegado.

## Criterios de aceptación

### REQ-006-AC-01 — Orden descendente por versión

Dado un roadmap con las versiones `V0.2`, `V0.10`, `V0.9` y `V0.1`, cuando el usuario abre el estado del proyecto, entonces se muestran en el orden `V0.10`, `V0.9`, `V0.2`, `V0.1`.

### REQ-006-AC-02 — Plegar y desplegar

Dada una versión desplegada, cuando el usuario activa su control de plegado, entonces se ocultan sus detalles y el control indica que está plegada; cuando lo activa de nuevo, entonces los detalles vuelven a mostrarse.

### REQ-006-AC-03 — Estado inicial

Dado un estado con varias versiones, cuando el usuario entra en la vista, entonces la versión de número más alto está desplegada y las demás están plegadas.

### REQ-006-AC-04 — Hitos sin versión

Dado un roadmap con `V0.2`, un hito sin número y `V0.1`, cuando se presenta el resumen, entonces el orden es `V0.2`, `V0.1` y el hito sin número, conservando este último su posición relativa del roadmap respecto a otros hitos no versionados.

### REQ-006-AC-05 — Datos y fuentes intactos

Dada una versión desplegada, cuando el usuario abre uno de sus enlaces, entonces se abre el documento fuente correspondiente; tras plegar y desplegar, los datos y enlaces siguen siendo los mismos.

### REQ-006-AC-06 — Roadmap sin versiones

Dado un roadmap sin títulos de versión reconocidos, cuando el usuario entra en la vista, entonces el primer hito del roadmap aparece desplegado y el resto plegados.

## Impacto en datos y API

- Datos: ninguno; el orden y el plegado son presentación derivada de la respuesta existente.
- API/contratos: sin cambios. El backend sigue devolviendo los hitos en el orden del roadmap.
- Migración: ninguna.

## Requisitos no funcionales

- Accesibilidad: el control de plegado debe ser operable por teclado, exponer `aria-expanded` y asociarse con la región que controla; el estado no dependerá solo del color.
- Compatibilidad: sin dependencias nuevas ni cambios de runtime.
- Rendimiento: el orden se calcula una vez por respuesta y no introduce lecturas adicionales.
- Seguridad: se mantiene el tratamiento del contenido del repositorio como dato no confiable y no se añaden escrituras.
- Mantenibilidad: la lógica de orden se aislará en funciones puras con pruebas propias.

## Dependencias y preguntas abiertas

- Depende de REQ-002 para el resumen y los estados derivados.
- Sin preguntas abiertas: el estado inicial, el criterio de orden y la etiqueta «VERSIÓN» quedaron decididos.

## Trazabilidad

- Pruebas: `apps/web/src/project-state-view.test.ts`, `apps/web/src/project-state.test.tsx`.
- Plan de implementación: `../plans/completed/v0-6-project-state-versions/plan.md`.
