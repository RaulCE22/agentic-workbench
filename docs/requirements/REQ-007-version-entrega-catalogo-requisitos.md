# REQ-007: Versión de entrega en el catálogo de requisitos

- Estado: Aprobado
- Prioridad: Media
- Responsable: Propietario del proyecto
- ADR relacionados: ADR-0008

## Propósito

Sustituir los botones ambiguos de plan del catálogo de requisitos por la versión del roadmap que declara cada requisito, de modo que el usuario vea de un vistazo a qué entrega pertenece sin interpretar backlinks históricos a `plan.md` o `progress.md`.

## Alcance

### Incluye

- Mostrar junto a cada requisito la versión o versiones que lo declaran en la línea `Requisitos:` del roadmap.
- Usar una etiqueta corta de versión, como `V0.1`, y conservar el título completo como información de apoyo.
- Mostrar todas las versiones distintas, ordenadas de más nueva a más antigua.
- Mostrar «Sin versión» cuando el roadmap no declare ninguna versión para el requisito.
- Abrir el roadmap al pulsar la versión.
- Mantener la apertura del requisito al pulsar su título.
- Retirar de la fila los botones «Plan» derivados de archivos de planes y progreso.

### No incluye

- Cambiar el parser del roadmap ni el contrato de requisitos.
- Eliminar de la API el campo de planes relacionados; queda disponible aunque la interfaz deje de mostrarlo.
- Deducir la versión desde la ruta del plan o desde backlinks.
- Modificar el estado de aprobación o la prioridad del requisito.
- Mostrar tareas o estados de planes dentro del catálogo de requisitos.
- Cambiar la vista de Estado del proyecto.

## Actores y permisos

El usuario local consulta en modo de solo lectura proyectos registrados. Mostrar la versión no requiere permisos adicionales y no modifica documentos ni Git.

## Requisitos funcionales

### RF-01 — Derivar la versión desde el roadmap

La versión de cada requisito procede de los hitos que lo enlazan en la línea `Requisitos:` del roadmap.

### RF-02 — Mostrar la versión en el catálogo

Cada fila de requisito muestra su versión mediante una etiqueta corta, sin sustituir el identificador, el título, la prioridad ni el estado de aprobación.

### RF-03 — Varias versiones

Si un requisito aparece en varias versiones, se muestran todas las versiones distintas, sin duplicados y de más nueva a más antigua.

### RF-04 — Requisito sin versión

Si ningún hito del roadmap declara el requisito, la fila muestra «Sin versión» sin inventar una relación.

### RF-05 — Navegación

Al pulsar una versión se abre el roadmap del proyecto. Al pulsar el título del requisito se sigue abriendo el documento del requisito.

### RF-06 — Sin botones de plan

La fila deja de mostrar botones genéricos «Plan» procedentes de backlinks a `plan.md` o `progress.md`.

## Reglas de negocio

- RN-01: La única fuente de la relación requisito-versión es el roadmap, a través de la respuesta existente de estado del proyecto.
- RN-02: Las versiones se deduplican por hito; un requisito enlazado dos veces en el mismo hito aparece una sola vez.
- RN-03: Las versiones se ordenan de más nueva a más antigua, igual que en la vista de Estado del proyecto.
- RN-04: Si el título del hito empieza por `V` o `v` seguida de componentes numéricos, la etiqueta muestra solo esa parte: `V0.1`. En otro caso se muestra el título completo.
- RN-05: «Sin versión» significa que el requisito existe pero el roadmap no lo declara en ningún hito; no implica un estado de implementación.
- RN-06: La aprobación del requisito y su prioridad siguen leyéndose de su documento y no se derivan de la versión.

## Criterios de aceptación

### REQ-007-AC-01 — Requisito con versión

Dado un roadmap donde el hito `V0.1` declara REQ-001, cuando el usuario abre el catálogo de requisitos, entonces la fila de REQ-001 muestra `V0.1` y no muestra botones «Plan».

### REQ-007-AC-02 — Requisito en varias versiones

Dado un roadmap donde REQ-001 aparece en `V0.3` y `V0.1`, cuando se presenta el catálogo, entonces la fila muestra `V0.3` antes que `V0.1`, sin duplicados.

### REQ-007-AC-03 — Requisito sin versión

Dado un requisito que no aparece en ningún hito del roadmap, cuando se presenta el catálogo, entonces su fila muestra «Sin versión».

### REQ-007-AC-04 — Navegación desde la versión

Dada una fila con la versión `V0.1`, cuando el usuario pulsa `V0.1`, entonces Workbench abre el roadmap; cuando pulsa el título del requisito, entonces abre el documento del requisito.

### REQ-007-AC-05 — Sin backlinks de planes

Dado un requisito mencionado por varios `plan.md` y `progress.md`, cuando se presenta el catálogo, entonces esas rutas no generan botones ni duplican la fila.

### REQ-007-AC-06 — Metadatos intactos

Dada una fila de requisito, cuando se muestran sus metadatos, entonces la prioridad y el estado de aprobación siguen siendo los declarados en su documento.

## Impacto en datos y API

- Datos: ninguno; la relación se deriva en la interfaz a partir de la respuesta de estado ya existente.
- API/contratos: sin cambios. El campo de planes relacionados permanece en la respuesta de requisitos aunque deje de mostrarse.
- Migración: ninguna.

## Requisitos no funcionales

- La lista de requisitos debe seguir visible aunque la consulta de estado tarde o falle; en ese caso se muestra «Sin versión» o se omite la etiqueta sin bloquear la página.
- El cambio no añade dependencias ni lecturas de archivos adicionales en el backend.
- Las etiquetas de versión deben ser botones accesibles con nombre completo mediante `title`.
- No se altera el tratamiento de contenido del repositorio como dato no confiable.

## Dependencias y preguntas abiertas

- Depende de REQ-002 para el estado derivado del roadmap.
- Reutiliza el orden de versiones introducido en REQ-006.
- Sin preguntas abiertas: el origen, la acción de pulsar y la retirada de botones de plan quedaron decididos.

## Trazabilidad

- Pruebas: `apps/web/src/project-state-view.test.ts`, `apps/web/src/features-page.test.tsx`.
- Plan de implementación: `../plans/active/v0-7-requirement-versions/plan.md`.
