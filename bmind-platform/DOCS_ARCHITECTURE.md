# Bmind Assessment Tool — Arquitectura y Propósito

## 1. Propósito de la Aplicación
El **Bmind Assessment Tool** es una plataforma de consultoría estratégica impulsada por IA diseñada para arquitectura de soluciones. Su objetivo es transformar requerimientos técnicos en propuestas arquitectónicas de grado ejecutivo, priorizando **Oracle Cloud Infrastructure (OCI)** y tecnologías **Red Hat**.

---

## 2. Puntos Clave del Sistema

### A. IA Híbrida Determinista (EPIC 22)
A diferencia de un chat tradicional, esta app separa el **razonamiento matemático** de la **narrativa**:
- **Razonamiento (Local)**: Los cálculos de nodos, usuarios sostenidos por segundo (RPS) y costos comparativos se realizan en el código (JavaScript/Local Engines).
- **Narrativa (IA)**: El LLM solo recibe los resultados finales y se encarga de darles un formato visual atractivo y una explicación profesional.

### B. Arquitectura de Llamada Única
Se ha optimizado para realizar **exactamente una llamada al LLM** por cada mensaje del usuario. Esto reduce drásticamente el costo de tokens y la latencia, moviendo toda la lógica de clasificación y extracción de requisitos a módulos deterministas (Regex y Reglas).

---

## 3. Componentes Principales

### Frontend (React + Vite)
- **`useAssessmentStore.js`**: El corazón del estado global. Sincroniza la conversación con la infraestructura detectada.
- **`DynamicReactCanvas.jsx`**: Renderizador seguro que ejecuta el código React generado por la IA en un sandbox.
- **`React Flow`**: Visualización de la topología de red en tiempo real.

### Servicios de Inteligencia (`/src/services`)
1. **`orchestrator.js`**: Dirige el tráfico de datos por el pipeline determinista antes de llamar a la IA.
2. **`requirementExtractor.js`**: Extrae datos técnicos (usuarios, regiones) sin usar IA.
3. **`costEngine.js`**: Motor de costos multi-cloud basado en tablas de precios reales.
4. **`solutionGenerator.js`**: Construye el prompt final y valida que el código generado por la IA sea seguro.

### Capa de AI
- **`OpenRouterAdapter.js`**: Conexión con modelos como Gemini, Llama 3 y DeepSeek. Utiliza un router automático hacia modelos gratuitos para máxima eficiencia.

---

## 4. Flujo de una Consulta
1. **Usuario escribe**: "Necesito una arquitectura SaaS para 50k usuarios".
2. **Pipeline Local**: Detecta "SaaS", extrae "50,000", calcula que necesita ~6 nodos y estima un ahorro del 40% en OCI.
3. **Prompt Builder**: Envía estos datos estructurados a la IA.
4. **IA Genera**: Un dashboard interactivo con gráficos de Recharts y tablas comparativas.
5. **Validación**: El sistema verifica que el código sea seguro antes de renderizarlo.

---

## 5. Próximos Pasos (Capacidades de Implementación)
La herramienta no se detiene en la consultoría. Incluye generadores de **Terraform** para que la arquitectura diseñada pueda ser desplegada inmediatamente en la nube de Oracle.
