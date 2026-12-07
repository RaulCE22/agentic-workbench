# REQ-004: Historial de commits y comparación de ramas

- Estado: Aprobado
- Prioridad: Media
- Responsable: Propietario del proyecto
- ADR relacionados: ADR-0007

Estados del requisito: Borrador | Aprobado | Retirado. Este estado describe la aprobación del requisito, no el progreso de implementación.

## Propósito

Permitir al usuario revisar la evolución de un repositorio Git local —historial de commits, contenido de un commit y comparación entre referencias— sin modificar el repositorio. Esta entrega cubre la parte de solo lectura del hito V0.4; la gestión mutable de ramas y worktrees se aborda en una entrega posterior con su propia decisión de seguridad.

## Alcance

### Incluye

- Historial de commits de la rama actual, ordenado del más reciente al más antiguo, con hash, autor, fecha y mensaje, paginado.
- Detalle de un commit: archivos modificados y diff asociado.
- Listado de ramas locales con indicación de la rama actual.
- Comparación entre dos referencias locales (rama, etiqueta o SHA): commits divergentes y diff de archivos.
- Diff individual de un archivo modificado desde la vista de estado Git.

### No incluye

- Crear, renombrar, eliminar o cambiar de rama; crear o eliminar worktrees.
- Stage, commit, push, pull, merge, rebase o checkout.
- Vinculación automática de diffs o commits con tareas de los planes.
- Integración con Pull Requests o servicios remotos.
- Historial de ramas remotas más allá de las referencias locales disponibles.

## Actores y permisos

Un único usuario local. Todas las operaciones de este requisito son de solo lectura y no requieren confirmación; cualquier mutación queda fuera de su alcance.

## Requisitos funcionales

### RF-01 — Historial de commits

El usuario puede consultar los commits de la rama actual con hash, autor, fecha y mensaje, ordenados del más reciente al más antiguo y paginados.

### RF-02 — Detalle de un commit

El usuario puede abrir un commit del historial y ver los archivos modificados y su diff, sin alterar el árbol de trabajo.

### RF-03 — Listado de ramas

El usuario puede ver las ramas locales del repositorio e identificar cuál es la rama actual.

### RF-04 — Comparación de referencias

El usuario puede seleccionar dos referencias locales válidas y ver los commits que las separan y el diff de archivos entre ambas.

### RF-05 — Diff por archivo

Desde la vista de estado Git, el usuario puede seleccionar un archivo modificado y ver únicamente su diff. Los archivos no versionados se muestran como contenido nuevo.

### RF-06 — Sin mutación

Ninguna consulta de este requisito modifica rama, índice, commits ni archivos del repositorio.

## Reglas de negocio

- RN-01: El historial se entrega paginado, con un máximo por página conservador (50 por defecto, hasta 200).
- RN-02: Las referencias y SHAs introducidos por el usuario se validan antes de ejecutar Git; se rechazan valores con opciones (`-`), rangos (`..`) o caracteres fuera del formato admitido.
- RN-03: Los mensajes de commit, nombres de rama y contenido de archivos se tratan como datos no confiables y se muestran como texto plano.
- RN-04: Si el proyecto no es un repositorio Git, las vistas informan de ello sin ejecutar Git.

## Criterios de aceptación

### REQ-004-AC-01 — Historial de commits

Dado un repositorio con commits, cuando el usuario abre el historial, entonces ve los commits ordenados del más reciente al más antiguo con hash, autor, fecha y mensaje.

### REQ-004-AC-02 — Detalle de un commit

Dado un commit del historial, cuando el usuario lo abre, entonces ve sus archivos modificados y un diff coherente, sin que cambie el árbol de trabajo.

### REQ-004-AC-03 — Listar ramas

Dado un repositorio con varias ramas, cuando el usuario abre la vista de ramas, entonces ve las ramas locales y cuál es la actual.

### REQ-004-AC-04 — Comparar referencias

Dadas dos referencias locales válidas, cuando el usuario las compara, entonces ve los commits que las separan y el diff de archivos entre ambas.

### REQ-004-AC-05 — Diff por archivo

Dado un archivo modificado en el estado Git, cuando el usuario lo selecciona, entonces ve su diff individual; si el archivo no está versionado, se muestra como contenido nuevo.

### REQ-004-AC-06 — Sin mutación

Dada cualquier consulta de este requisito, cuando se ejecuta, entonces no cambia rama, índice, commits ni archivos del repositorio.

### REQ-004-AC-07 — Rechazar referencias no válidas

Dada una referencia con formato no permitido o una opción de Git, cuando el usuario intenta compararla o abrirla, entonces el backend rechaza la petición sin ejecutar Git.

## Impacto en datos y API

- Datos: sin persistencia nueva; la información se consulta a Git en cada petición.
- API/contratos: nuevos endpoints de solo lectura bajo `/api/projects/:id/git/*` y esquemas Zod compartidos para commits, ramas, comparación y diff de archivo.
- Migración: ninguna.

## Requisitos no funcionales

- Solo subcomandos Git de lectura, con argumentos separados y `shell: false`.
- Validación estricta de referencias y SHAs para evitar inyección de opciones.
- Límites de salida, timeout y cancelación heredados de ADR-0007.
- Los datos de Git se renderizan como texto plano, sin HTML ni recursos externos.
- La API mantiene las validaciones de Host y Origin existentes.

## Dependencias y preguntas abiertas

- Ninguna bloqueante. La gestión mutable de ramas y worktrees y la integración con Pull Requests se abordan en entregas posteriores del hito V0.4.

## Trazabilidad

- Pruebas: `apps/api/src/git.test.ts` ampliado con historial, comparación, diff por archivo, validación de referencias y no mutación; `apps/web/src/git.test.tsx` cubre el detalle, la comparación y el recorrido de las subvistas.
- Plan de implementación: [V0.4 — Historial de commits y comparación de ramas](../plans/completed/v0-4-git-history-branch-comparison/plan.md)
