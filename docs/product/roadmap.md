# Hoja de ruta del producto

La hoja de ruta de cada repositorio describe ese proyecto. En este archivo, el repositorio de Agentic Workbench describe su propia hoja de ruta. Las versiones no implican fechas ni una promesa de implementación automática.

Cada hito enlaza sus requisitos y planes. No se almacena un estado manual del hito: Workbench lo deriva de los estados de los planes enlazados. Las tareas se consultan dentro de cada plan y permiten señalar inconsistencias con su resumen.

## V0.1 — Project Workspace

**Objetivo:** convertir el repositorio local en un espacio de trabajo navegable.

Incluye:
- Registro y selección de varios proyectos locales.
- Explorador de estructura de carpetas y archivos.
- Lectura segura de archivos de texto y código.
- Visor de Markdown, enlaces internos y diagramas Mermaid.
- Catálogo de requisitos y planes siguiendo las convenciones documentales del repositorio.
- Vista Git de solo lectura: rama, estado, ficheros modificados y diff.
- Persistencia local de proyectos registrados y preferencias.

Requisitos: [REQ-001](../requirements/REQ-001-local-project-workspace.md).
Planes: [Plan V0.1](../plans/completed/v0-1-project-workspace/plan.md), [Árbol y búsqueda de documentación](../plans/completed/documentation-tree-search/plan.md).

## V0.2 — Estado del repositorio

**Objetivo:** ofrecer una vista resumida del estado declarado por cada repositorio.

Alcance entregado:
- Mostrar el roadmap del repositorio seleccionado.
- Resumir planes y tareas en curso y elementos completados.
- Mostrar hitos y enlazar cada elemento con su documento fuente.
- Leer una estructura común que todos los repositorios incorporados acuerden seguir.
- No mantener en Workbench una copia de los estados del repositorio.

La convención documental, los estados reconocidos y el tratamiento de datos incompletos están implementados según REQ-002 y ADR-0008. El resumen se actualiza al solicitarlo; no hay actualización automática.

Requisitos: [REQ-002](../requirements/REQ-002-repository-project-state.md).
Planes: [Visor del estado del repositorio](../plans/completed/repository-project-state-viewer/plan.md).

## V0.3 — Estándares de ingeniería Frontend y Backend

**Objetivo:** establecer dos arquitecturas oficiales, documentadas, reutilizables y verificables para proyectos personales nuevos.

Alcance entregado:
- Definir FSD para frontend y monolito modular para backend, adaptados a los stacks decididos.
- Documentar responsabilidades, estructuras, dependencias, pruebas, contratos y validación.
- Crear skills compartidas para los agentes y estructuras iniciales reutilizables.
- Documentar cómo incorporar los estándares en repositorios nuevos; un proyecto full-stack combina ambos.
- Evaluar y configurar validadores automáticos frontend y backend.

Requisitos: [REQ-003](../requirements/REQ-003-engineering-standards-frontend-backend.md).
Planes: [Estándares de ingeniería V0.3](../plans/completed/engineering-standards-v03/plan.md).

Los estándares, skills, esqueletos y validadores están publicados según REQ-003 y ADR-0009..0011. Los pilotos frontend y backend confirmaron las reglas cubiertas y el modo de fallo determinista de cada validador. La propuesta anterior de trazabilidad de funcionalidades queda aplazada, sin compromiso ni hito asignado.

## V0.4 — Git y aislamiento de tareas

**Objetivo:** facilitar la revisión de cambios y el aislamiento del trabajo.

Alcance de la entrega actual (solo lectura):
- Historial de commits y detalle de un commit.
- Listado de ramas y comparación entre referencias locales.
- Diff por archivo en la vista Git.
- Sin operaciones mutables: no se crean, cambian ni eliminan ramas o worktrees.

Pendiente para entregas posteriores:
- Gestión controlada de ramas y worktrees, con confirmación humana y una decisión de seguridad específica.
- Integración opcional con Pull Requests si aporta valor al flujo local.
- Vinculación de diffs o commits con las tareas de los planes.

Requisitos: [REQ-004](../requirements/REQ-004-git-history-and-branch-comparison.md).
Planes: [Historial de commits y comparación de ramas](../plans/completed/v0-4-git-history-branch-comparison/plan.md).

La entrega de solo lectura está implementada y verificada según REQ-004. La gestión mutable de ramas y worktrees y la integración con Pull Requests siguen pendientes.

## V0.5 — Diff visual en la vista Git

**Objetivo:** entender de un vistazo qué ha cambiado en cada archivo.

Alcance:
- Vista dividida (antes/después) con eliminaciones en rojo y adiciones en verde.
- Números de línea, marcas `+`/`-` y aviso para binarios o diffs no reconocidos.
- Selección de archivo en la comparación sin botón «Ver todo».
- Solo lectura; sin operaciones mutables ni dependencias nuevas.

Requisitos: [REQ-005](../requirements/REQ-005-diff-visual-dividido.md).
Planes: [Diff visual dividido](../plans/completed/v0-5-git-diff-visual/plan.md).

## V0.6 — Versiones plegables en el estado del proyecto

**Objetivo:** priorizar la versión más reciente y reducir el ruido visual del resumen.

Alcance:
- Ordenar las versiones del roadmap de más nueva a más antigua.
- Plegar y desplegar cada versión conservando visibles su título y estado.
- Abrir por defecto la versión más nueva.
- Mostrar los hitos sin número de versión después de las versiones, conservando su orden del roadmap.
- Mantener la mejora en la interfaz, sin cambios de API, contratos ni persistencia.

Requisitos: [REQ-006](../requirements/REQ-006-versiones-plegables-estado-proyecto.md).
Planes: [Versiones plegables en el estado del proyecto](../plans/completed/v0-6-project-state-versions/plan.md).

## V0.7 — Versión de entrega en el catálogo de requisitos

**Objetivo:** mostrar de un vistazo a qué versión del roadmap pertenece cada requisito.

Alcance:
- Derivar la versión desde la línea `Requisitos:` del roadmap.
- Sustituir los botones «Plan» por etiquetas de versión.
- Mostrar todas las versiones distintas, de más nueva a más antigua.
- Señalar «Sin versión» cuando el roadmap no declare el requisito.
- Abrir el roadmap al pulsar la versión.
- Sin cambios de API, contratos ni persistencia.

Requisitos: [REQ-007](../requirements/REQ-007-version-entrega-catalogo-requisitos.md).
Planes: [Versión de entrega en el catálogo de requisitos](../plans/active/v0-7-requirement-versions/plan.md).

## Fuera del alcance actual

- Ejecutar o controlar agentes CLI desde Workbench.
- Integraciones por proveedor, normalización de eventos de agentes y orquestación multiagente.
- Mantener tareas o estados en una base de datos separada de los archivos del repositorio.
- Inferir actividad de agentes a partir de cambios de archivos.

Las integraciones de agentes podrán reconsiderarse mediante una nueva decisión si aparece una necesidad concreta.

## Condiciones para avanzar entre fases

- La fase anterior debe aportar valor y pasar sus controles de calidad.
- La estructura común debe probarse con el repositorio de Workbench y otro repositorio antes de ampliar el soporte.
- Las reglas de lectura deben tratar el contenido del repositorio como datos no confiables.
- Las operaciones de escritura o Git mutables requieren decisiones de seguridad y confirmación humana.
- Se prefiere completar un flujo vertical pequeño frente a crear pantallas vacías para todas las áreas.
