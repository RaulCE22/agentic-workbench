# REQ-005: Diff visual dividido en la vista Git

- Estado: Aprobado
- Prioridad: Media
- Responsable: Propietario del proyecto
- ADR relacionados: ninguno (solo lectura; sin nuevas decisiones de seguridad)

Estados del requisito: Borrador | Aprobado | Retirado. Este estado describe la aprobación del requisito, no el progreso de implementación.

## Propósito

Permitir entender de un vistazo qué ha cambiado en un archivo Git. El diff actual es texto unificado sin color; este requisito lo sustituye por una vista dividida en dos columnas, con eliminaciones en rojo a la izquierda y adiciones en verde a la derecha, al estilo de GitKraken.

## Alcance

### Incluye

- Renderizado dividido de los diffs de Git en la vista Estado, en el detalle de commit y en la comparación.
- Números de línea para el estado anterior y el nuevo, y marcas `+`/`-` además del color.
- Selección de archivo en la comparación para ver su diff individual; volver a pulsar el archivo seleccionado muestra de nuevo el diff completo.
- Aviso y texto plano para archivos binarios o diffs no reconocidos.
- Límite de líneas renderizadas por archivo con aviso cuando se recorta.

### No incluye

- Operaciones mutables de Git (ramas, worktrees, checkout, commit, etc.).
- Pull Requests o servicios remotos.
- Vinculación de diffs o commits con tareas de los planes.
- Resaltado intra-línea (solo la parte cambiada dentro de una línea).
- Nuevas dependencias de terceros.

## Actores y permisos

Un único usuario local. Todas las operaciones siguen siendo de solo lectura y no requieren confirmación.

## Requisitos funcionales

### RF-01 — Vista dividida

El usuario ve cada hunk en dos columnas: izquierda para el contenido anterior y derecha para el nuevo.

### RF-02 — Colores y marcas

Las líneas eliminadas se muestran en rojo a la izquierda y las añadidas en verde a la derecha; las líneas de contexto se muestran sin color de cambio. Cada línea incluye su número y una marca `+` o `-`.

### RF-03 — Aplicación en las tres vistas

El mismo renderizado se usa en Estado (diff por archivo y diff completo), en el detalle de commit y en la comparación.

### RF-04 — Selección de archivo en la comparación

El usuario puede seleccionar un archivo de la comparación para ver únicamente su diff. No existe un botón «Ver todo»: al volver a pulsar el archivo seleccionado se recupera el diff completo.

### RF-05 — Fallback seguro

Los archivos binarios y los diffs que el parser no reconozca se muestran con un aviso y como texto plano.

### RF-06 — Sin mutación

La representación visual no modifica el repositorio ni el contenido devuelto por la API.

## Reglas de negocio

- RN-01: el contenido del diff se trata como dato no confiable y se renderiza como texto, sin HTML ni recursos externos.
- RN-02: el número de filas renderizadas por archivo se limita a 2000; si se supera, se muestra un aviso indicando cuántas filas se omiten.
- RN-03: el parser no añade dependencias; se implementa con TypeScript puro y se prueba con diffs reales.

## Criterios de aceptación

### REQ-005-AC-01 — Vista dividida con colores

Dado un diff con líneas eliminadas y añadidas, cuando se muestra, entonces aparecen dos columnas con números de línea, eliminaciones en rojo a la izquierda y adiciones en verde a la derecha.

### REQ-005-AC-02 — Mismo renderizado en las tres vistas

Dado un diff en Estado, un detalle de commit y una comparación, cuando se muestran, entonces los tres usan la misma vista dividida.

### REQ-005-AC-03 — Selección de archivo en comparación

Dada una comparación con varios archivos, cuando el usuario selecciona uno, entonces ve solo su diff; al volver a pulsarlo, recupera el diff completo sin botón «Ver todo».

### REQ-005-AC-04 — Fallback para binarios y diffs desconocidos

Dado un archivo binario o una salida no reconocida, cuando se muestra, entonces aparece un aviso y el contenido en texto plano.

### REQ-005-AC-05 — Sin mutación

Dada cualquier visualización de diff, cuando se ejecuta, entonces no cambia rama, índice, commits ni archivos del repositorio.

### REQ-005-AC-06 — Límite de filas

Dado un diff con más de 2000 filas, cuando se muestra, entonces se renderizan como máximo 2000 y se informa de las filas omitidas.

## Impacto en datos y API

- Datos: sin persistencia nueva.
- API/contratos: sin cambios; los diffs siguen llegando como texto unificado.
- Migración: ninguna.

## Requisitos no funcionales

- Seguridad: sin `dangerouslySetInnerHTML`; el contenido se escapa como texto.
- Accesibilidad: el color no es la única señal; cada fila incluye marca `+`/`-` y la tabla tiene cabeceras semánticas.
- Rendimiento: el parseo se memoiza por diff y se limita el número de filas por archivo.
- Compatibilidad: sin dependencias nuevas.

## Dependencias y preguntas abiertas

- Ninguna bloqueante. El resaltado intra-línea se valora en una entrega posterior.

## Trazabilidad

- Pruebas: `apps/web/src/diff.test.ts` (parser y filas), `apps/web/src/diff-view.test.tsx` (renderizado y fallback) y `apps/web/src/git.test.tsx` (integración en las subvistas).
- Plan de implementación: [V0.5 — Diff visual dividido](../plans/completed/v0-5-git-diff-visual/plan.md)
