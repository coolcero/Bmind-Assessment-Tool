# Documentación Técnica Integral — Bmind Assessment Tool

## 1. Misión y Propósito
El **Bmind Assessment Tool** es una plataforma de **Inteligencia Arquitectónica** propiedad de Bmind. Su objetivo es automatizar la fase de preventa y consultoría cloud, permitiendo a los arquitectos generar propuestas técnicas, financieras y visuales de alta fidelidad en minutos.

**Diferenciador Clave**: A diferencia de los asistentes de IA genéricos, esta herramienta utiliza un **Motor Híbrido Determinista** que garantiza que todos los cálculos de infraestructura (nodos, costos, RPS) sean reales y precisos, delegando a la IA únicamente la estructura narrativa y el diseño visual.

---

## 2. Stack Tecnológico

### Frontend (User Interface)
- **Framework**: React 18 (Vite)
- **Estado Global**: Zustand (Ubicado en `src/store/useAssessmentStore.js`)
- **Visualización de Datos**: Recharts (Gráficos) y React Flow (Diagramas de Nodos)
- **Estilos**: Vainilla CSS con un Design System personalizado (Futuristic/Consulting Dark Mode)
- **Renderizado Dinámico**: Motor propio basado en `react-live` simplificado para ejecutar artefactos generados por IA.

### Backend (Core Engines & APIs)
- **Servidor de Diagramas**: Node.js/Express (bmind-api) para renderizar D2 a SVG.
- **Motores Locales**: Módulos de JavaScript puro para simulación de carga y cálculo de precios.

### Capa de Inteligencia
- **Gateway**: OpenRouter API (conectividad con LLMs de última generación).
- **Modelo Principal**: Router automático `openrouter/free` con fallback inteligente.

---

## 3. Mapa Detallado del Proyecto (`bmind-platform/src`)

### `/services` — El Cerebro de la App
Esta es la carpeta más crítica, dividida por responsabilidades:

- **`agent/orchestrator.js`**: El director de orquesta. Ejecuta el pipeline de 8 pasos (Clasificación → Extracción → Simulación → Costos → IA).
- **`analysis/`**:
    - `intentClassifier.js`: Detecta por reglas qué quiere el usuario (SaaS, Migración, etc.).
    - `requirementExtractor.js`: Usa Regex para extraer variables técnicas (usuarios, regiones).
    - `solutionPlanner.js`: Define qué componentes UI necesita la respuesta.
- **`architecture/`**:
    - `patternSelector.js`: Selecciona arquitecturas de referencia desde JSONs de conocimiento.
    - `solutionSynthesizer.js`: Mapea requerimientos a servicios reales de OCI/RedHat.
- **`cost/` & `pricing/`**: Motores de cálculo de TCO multi-cloud (OCI vs AWS/Azure/GCP).
- **`simulation/workloadSimulator.js`**: Aplica fórmulas matemáticas para dimensionar infraestructuras según el tráfico.
- **`artifact/artifactValidator.js`**: Sistema de seguridad que valida el código React de la IA antes de ejecutarlo.
- **`solution/solutionGenerator.js`**: Une todas las piezas para crear el prompt final y gestionar la evolución del artefacto.

### `/components` — La Interfaz de Consultoría
- **`CanvasRenderer.jsx`**: Gestiona la visualización de la infraestructura en la columna derecha.
- **`DynamicReactCanvas.jsx`**: El contenedor "Safe Mode" para los dashboards que genera la IA.
- **`ChatPanel.jsx`**: Interfaz de conversación que limpia los bloques ocultos de la IA (tags `<BMIND_STATE>`).
- **`Sidebar.jsx` & `AIAvatar3D.jsx`**: Elementos de navegación e identidad visual.

### `/store` — La Fuente de la Verdad
- **`useAssessmentStore.js`**: Almacena TODO el estado de la sesión: mensajes, datos técnicos detectados, reportes generados y el estado actual de la infraestructura ( React Flow).

---

## 4. Arquitectura de Datos: El Pipeline de 8 Pasos (EPIC 22)

Para evitar errores y "alucinaciones" de la IA, el sistema sigue este flujo estrictamente determinista:

1.  **Input**: El usuario envía un mensaje.
2.  **Clasificación (Reglas)**: ¿Es un SaaS o una Migración?
3.  **Extracción (Regex)**: "Necesito 100k usuarios" → `current_users: 100000`.
4.  **Simulación (Math)**: 100k usuarios → 12 Nodos OKE Compute E4.
5.  **Mapeo (Rules)**: Necesita Load Balancer + WAF + Autonomous DB.
6.  **Costeo (Local DB)**: Calcula el ahorro vs AWS usando precios reales.
7.  **Sintetización**: Se crea un objeto JSON con toda la arquitectura técnica.
8.  **Llamada al LLM (Única)**: La IA recibe el JSON y genera el código del Dashboard React.

---

## 5. Seguridad y Artifact Safe Mode (EPIC 22.2)
El sistema implementa un entorno de ejecución altamente seguro:
- **Validación de Código**: Se prohíben `require()`, `import`, y acceso al sistema de archivos (`fs.`).
- **Scope Limitado**: La IA solo puede usar hooks estándar de React y componentes de `Recharts`.
- **Mecanismo de Reintento**: Si el código es inseguro, el sistema realiza un reintento automático.
- **Fallback**: Si falla el reintento, se muestra un componente de error amigable en lugar de romper la app.

---

## 6. Integraciones Especiales
- **Knowledge Base (`/src/knowledge`)**: Archivos JSON que contienen el "expertise" de Bmind sobre patrones SaaS, bases de datos y comparativas cloud.
- **D2 Diagram Engine**: Se comunica con `bmind-api` para convertir código D2 (tipo gráfico) en SVGs vectoriales de alta calidad que el usuario puede descargar.
- **Terraform Generator**: Traduce el diseño visual en archivos `.tf` reales para despliegue automático.

---

## 7. Propósito del Directorio de Conocimiento (`src/knowledge`)
- **`cloud/`**: Especificaciones de servicios OCI/AWS/Azure.
- **`patterns/`**: Diseños de referencia (SaaS Multi-tenant, HPC, etc.).
- **`pricing/`**: Tablas de referencia cruzada de costos.

---

### Resumen Final
La aplicación está diseñada como un **Sistema de Soporte a Decisiones (DSS)**. Su arquitectura separa los datos (deterministas) de la presentación (IA), permitiendo que un consultor de Bmind entregue una propuesta técnica validada matemáticamente en el tiempo que toma escribir un mensaje.
