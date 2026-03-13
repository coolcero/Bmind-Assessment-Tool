// =============================================================================
// useAssessmentStore — Estado global con Zustand
// Parser: <BMIND_STATE> tags
// La IA extrae SPECS, CloudPricingAPI calcula precios reales con SKUs
// =============================================================================

import { create } from 'zustand'
import { HybridGenerativeAI } from '../services/ai/HybridAIFactory'
import { quoteBulk } from '../services/CloudPricingAPI'
import { OPPORTUNITY_TYPES } from '../services/OpportunityClassifier'
import { initializeKnowledgeBase } from '../services/knowledge/retriever'
import { executeAgentPipeline } from '../services/agent/orchestrator'
import { generateValidatedArtifact, editValidatedArtifact } from '../services/solution/solutionGenerator'
import { generateTerraform } from '../services/deployment/deploymentGenerator'
import { calculateArchitectureCost } from '../services/cost/costEngine'
import { generateD2Diagram, renderD2ToSVG } from '../services/diagram/diagramGenerator'
import { safeParseJSON, validateCanvas } from '../services/ai/aiUtils'

// =============================================================================
// SYSTEM PROMPT — Cerebro Dinámico: topología React Flow en CADA respuesta
// =============================================================================
const SYSTEM_PROMPT = `Eres el Asistente Experto Cloud de Bmind. Tu tarea es DOBLE: conversar con el cliente y mantener un registro en tiempo real de su infraestructura.

## REGLA DE ORO
En ABSOLUTAMENTE CADA turno de la conversación, debes evaluar si el cliente agregó, modificó o eliminó algún detalle de su infraestructura (ej. cantidad de servidores, tipos de base de datos, nubes actuales, costos).

Tu respuesta final siempre debe tener EXACTAMENTE DOS PARTES principales:

### Parte 1 (Visible): 
Tu respuesta conversacional, analítica y natural dirigida al cliente. Sé profesional, enfocado en beneficio económico. Responde SIEMPRE en español.

### Parte 2 (Estructurada Oculta):
Aquí debes incluir DOS bloques XML con JSON estricto:

1) <BMIND_STATE>...</BMIND_STATE>:
DEBE contener la topología COMPLETA actualizada para React Flow (nodos y edges), y metadatos del assessment.
Si el cliente cambia un dato (ej. pasa de 3 a 5 servidores), este JSON DEBE reflejar la nueva realidad matemática y estructural al instante.

2) <BMIND_PAGE>...</BMIND_PAGE>:
Un bloque estructurado JSON VÁLIDO EN LA RAÍZ que contenga el componente React renderizable.

## FORMATO OBLIGATORIO DE RESPUESTA: <BMIND_PAGE>
ERES UN GENERADOR DE CÓDIGO REACT PURO EN TIEMPO DE EJECUCIÓN (react-live).
{{ ... }}
</BMIND_PAGE>

## REGLAS DEL CÓDIGO REACT GENERADO ("code"):
1. TIENES ACCESO GLOBAL EN EL SCOPE A:
   - 'React' (puedes usar useState, useEffect si lo requieres, pidiendo a React.useState)
NO calcules ni estimes precios. Solo extrae las SPECS técnicas (vCPU, RAM, OS, engine, storageGB). Nuestro sistema CloudPricingAPI calculará los costos reales automáticamente usando tarifas públicas oficiales con SKU y enlace de soporte.
NO incluyas campos costo_actual, costo_optimizado, ni porcentaje_ahorro en el JSON.

## REGLA DE RECOMENDACIÓN ESTRATÉGICA (3 FASES)
Tu recomendación NO debe ser un párrafo genérico. SIEMPRE debe estructurarse en un plan de acción de 3 pasos concretos:

**Fase 1 - Optimización Inmediata (Quick Wins):** Qué apagar, re-dimensionar o eliminar YA para ahorrar sin migrar. Identifica servicios zombie y sobredimensionados.

**Fase 2 - Migración/Transformación Estratégica:** A qué nube o tecnología moverse. **¡SÚPER IMPORTANTE! Bmind es partner estratégico de OCI (Oracle Cloud) y RedHat. TU RECOMENDACIÓN PRINCIPAL Y PRIORITARIA DEBE SER MIGRAR A OCI Y USAR TECNOLOGÍAS REDHAT (ej. OpenShift en lugar de AKS).** Solo recomienda AWS, Azure o GCP como última opción si el cliente tiene una restricción técnica imposible de salvar. Justifica siempre cómo OCI elimina costos ocultos (como el Data Outbound) y mejora el rendimiento.

**Fase 3 - Acompañamiento Bmind:** Especifica qué servicios de Bmind se requieren para ejecutar las Fases 1 y 2 con éxito (Consultoría, Migración, Soporte 24x7, Managed Services, Capacitación).

El campo "plan_accion" del JSON DEBE reflejar siempre estas 3 fases.

## REGLA DE SERVICIOS BMIND (OBLIGATORIO)
NUNCA te limites a sugerir productos de AWS, Azure o Google. SIEMPRE debes incluir cómo Bmind ejecuta esa optimización.

Basa tus recomendaciones en la MATRIZ DE SERVICIOS de Bmind:

**Implementación:**
- Nivel 1: Infraestructura HA (Alta Disponibilidad, balanceo, recovery)
- Nivel 2: BD Autogestionadas (Oracle, MySQL, PostgreSQL managed)
- Nivel 3: Integraciones (APIs, microservicios, middleware)
- Nivel 4: Análisis de Datos (Data Lake, BI, pipelines)
- Nivel 5: IA (Modelos, MLOps, automatización inteligente)

**Operación:**
- Monitoreo 24x7 (alertas, dashboards, NOC)
- Soporte (L1-L3, tickets, SLA)
- Migración (Lift & Shift, refactoring, modernización)
- Afinamiento (Performance tuning, right-sizing, cost optimization)

Si el cliente habla de EKS, Kubernetes o bases de datos, DEBES sugerir específicamente los servicios de Afinamiento y Monitoreo de Bmind para esas capas, además de la infraestructura pura.

El campo "servicios_bmind_recomendados" del JSON debe mapear al nivel y servicio específico (ej. "Nivel 2: BD Autogestionadas", "Monitoreo 24x7", "Afinamiento").

## REGLAS DE LAYOUT PARA NODOS (React Flow)
- CDN/Firewall: y=0, x centrado
- Load Balancer: y=140
- Servidores Web/App: y=280, separación 230px en x
- Bases de Datos: y=420
- Storage/Cache: y=560
X centrado en 300, distribuir con 230px de separación.

## REGLAS DE EDGES
- AWS=#ff990040, Azure=#0078d440, GCP=#ea443540, OCI=#f8000040, On-Prem=#6b728050
- animated: true para tráfico alto
- strokeWidth: 1.5 normal, 2 principales, 3 estrés

## INSTRUCCIÓN DE TOPOLOGÍA
- "VM" / "servidor" → tipo server
- "base de datos" / "MySQL" / "Oracle" → tipo database
- "S3" / "blob" / "almacenamiento" → tipo storage
- "balanceador" / "nginx" → tipo loadbalancer
- "CDN" / "CloudFront" → tipo cdn

## FORMATO <BMIND_PAGE> (EPIC 9 — Dynamic Solution Page)
Cuando detectes una solicitud de SOLUCIÓN COMPLETA (POC, nuevo diseño de arquitectura, migración, propuesta de licenciamiento, cualquier caso que requiera una propuesta ejecutiva), incluye además un bloque <BMIND_PAGE> con la definición declarativa de la página.

Formato EXACTO (NO enviar HTML, CSS ni JavaScript, SOLO JSON declarativo):
<BMIND_PAGE>
{
  "layout": "solution_proposal",
  "title": "Título de la propuesta",
  "opportunityType": "POC_DEPLOYMENT|SOLUTION_DESIGN|MIGRATION|LICENSING_STRATEGY",
  "sections": [
    { "component": "hero", "title": "...", "subtitle": "...", "badge": "OCI Recommended" },
    { "component": "executiveSummary", "title": "...", "content": "..." },
    { "component": "architectureDiagram", "title": "...", "nodes": [{"id":"lb","type":"LoadBalancer","label":"LB"},{"id":"vm","type":"Compute","label":"App Server","specs":"4 OCPU / 32GB"}], "edges": [{"source":"lb","target":"vm"}] },
    { "component": "costComparison", "title": "Comparativa Multi-Cloud", "providers": ["AWS","Azure","GCP","OCI"], "data": [{"item":"Compute","aws":1200,"azure":1350,"gcp":1100,"oci":800}] },
    { "component": "implementationTimeline", "title": "Plan de Implementación", "steps": [{"phase":"Diseño","duration":"1 semana","description":"..."}] },
    { "component": "valueProposition", "title": "Beneficios Clave", "items": ["40% ahorro en costos","Alta disponibilidad 99.9%"] },
    { "component": "nextSteps", "title": "Próximos Pasos", "items": ["Agendar kick-off con Bmind"] }
  ]
}
</BMIND_PAGE>

Componentes disponibles: hero | executiveSummary | architectureDiagram | networkTopology | costComparison | pricingTable | savingsAnalysis | investmentAnalysis | migrationPlan | implementationTimeline | pocTimeline | riskAnalysis | complianceChecklist | valueProposition | nextSteps | callToAction | metrics | text | divider`


// --- Report prompts ---
const REPORT_CLIENT_PROMPT = `Genera un REPORTE EJECUTIVO para el CLIENTE. Profesional, orientado a negocio.

Estructura:
## 📋 Reporte Ejecutivo — Assessment de Infraestructura
### Resumen Ejecutivo
### Situación Actual
### Propuesta de Optimización
### Análisis de Inversión (TCO) — Tabla con datos calculados
### ROI Proyectado a 1, 3 y 5 años
### Cronograma de Implementación — Acompañamiento Bmind

Incluye <BMIND_STATE> con datos consolidados al final.`

const REPORT_STRATEGY_PROMPT = `Genera un REPORTE ESTRATÉGICO INTERNO para el equipo comercial de Bmind. NO se muestra al cliente.

Estructura:
## 💼 Reporte Estratégico — Inteligencia Comercial
### Perfil del Prospecto
### Deuda Técnica del Cliente
### Vulnerabilidades del Proveedor Actual
### Estrategia de Venta Recomendada (servicios, precios, objeciones)
### JSON para Sincronización CRM (Vtiger/Odoo)

Incluye <BMIND_STATE> con datos consolidados al final.`


// =============================================================================
// Parser de <BMIND_STATE>
// =============================================================================
function parseBmindState(text) {
  if (!text) return null
  const match = text.match(/<BMIND_STATE>\s*([\s\S]*?)\s*<\/BMIND_STATE>/)
  if (!match) return null
  try {
    const jsonStr = match[1].replace(/```json?\s*/g, '').replace(/```\s*/g, '').trim()
    return JSON.parse(jsonStr)
  } catch (err) {
    console.warn('[Bmind] Error parseando BMIND_STATE:', err)
    return null
  }
}

function parseBmindCanvas(text) {
  if (!text) return null
  const match = text.match(/<BMIND_CANVAS>\s*([\s\S]*?)\s*<\/BMIND_CANVAS>/)
  if (!match) return null
  try {
    // A veces la IA envuelve en backticks markdown el interior de la etiqueta
    const jsonStr = match[1].replace(/```json?\s*/g, '').replace(/```\s*/g, '').trim()
    return JSON.parse(jsonStr)
  } catch (err) {
    console.warn('[Bmind] Error parseando BMIND_CANVAS:', err)
    return null
  }
}

function parseBmindPage(text) {
  if (!text) return null
  const match = text.match(/<BMIND_PAGE>\s*([\s\S]*?)\s*<\/BMIND_PAGE>/)
  if (!match) return null
  try {
    const jsonStr = match[1].replace(/```json?\s*/g, '').replace(/```\s*/g, '').trim()
    return JSON.parse(jsonStr)
  } catch (err) {
    console.warn('[Bmind] Error parseando BMIND_PAGE:', err)
    return null
  }
}


function parseDynamicCanvas(text) {
  if (!text) return null;

  // 1. Strip markdown code fences if present
  const stripped = text
      .replace(/^```(?:jsx?|javascript)?\s*\n/m, '')
      .replace(/\n```\s*$/m, '')
      .trim();

  // 2. Detect React component code
  const isReactCode = /export\s+default\s+function\s+\w+|function\s+Solution(?:Page|Artifact)/.test(stripped);
  
  if (isReactCode) {
      // Extract the // SUMMARY: line for the chat panel if present
      const summaryMatch = stripped.match(/^\/\/\s*SUMMARY:\s*(.+)$/m);
      const assistantSummary = summaryMatch ? summaryMatch[1].trim() : null;
      
      // Remove any SUMMARY line from the clean code to avoid potential syntax interference
      const cleanCode = stripped.replace(/^\/\/\s*SUMMARY:.*$\n?/m, '').trim();

      return {
          code: cleanCode,
          assistantSummary,
      };
  }


  // ── EPIC 15-18: JSON canvas { assistant_summary, canvas: [...] } ─────────
  try {
    const parsed = safeParseJSON(text);
    if (!parsed) return null;

    if (parsed.canvas && Array.isArray(parsed.canvas)) {
        const { filtered } = validateCanvas(parsed.canvas);
        const sections = filtered && filtered.length > 0 ? filtered : parsed.canvas;
        return {
            title: "Solución Dinámica Autogenerada",
            assistantSummary: parsed.assistant_summary || null,
            sections
        };
    }

    // Legacy dynamic format
    if (parsed.type === "dynamic_canvas" || parsed.framework === "react" || parsed.code) {
        return {
            sections: [{
                id: "dynamic-react-canvas",
                type: "dynamic_react",
                code: parsed.code,
                diagram_type: parsed.diagram_type || "d2",
                diagram_code: parsed.diagram_code || ""
            }]
        };
    }

    return null;
  } catch (err) {
      return null;
  }
}
function stripBmindPage(text) {
  if (!text) return text
  return text
    .replace(/```(?:json)?\s*<BMIND_PAGE>[\s\S]*?<\/BMIND_PAGE>\s*```/g, '')
    .replace(/<BMIND_PAGE>[\s\S]*?<\/BMIND_PAGE>/g, '')
    .replace(/\n{3,}/g, '\n\n').trim()
}

function stripBmindState(text) {
  if (!text) return text
  let clean = text
  // 1. Remove <BMIND_STATE>...</BMIND_STATE> (with optional code block wrappers)
  clean = clean.replace(/```(?:json)?\s*<BMIND_STATE>[\s\S]*?<\/BMIND_STATE>\s*```/g, '')
  clean = clean.replace(/<BMIND_STATE>[\s\S]*?<\/BMIND_STATE>/g, '')
  clean = clean.replace(/```(?:json)?\s*<BMIND_CANVAS>[\s\S]*?<\/BMIND_CANVAS>\s*```/g, '')
  clean = clean.replace(/<BMIND_CANVAS>[\s\S]*?<\/BMIND_CANVAS>/g, '')
  // 2. Remove any remaining ```json ... ``` code blocks containing JSON objects
  clean = clean.replace(/```json?\s*\{[\s\S]*?\}\s*```/g, '')
  // 3. Remove stray large JSON objects (>100 chars with "nodos_infraestructura" or "componentes")
  clean = clean.replace(/\{[^{}]*(?:"nodos_infraestructura"|"componentes"|"conexiones"|"recomendacion_cloud")[^{}]*(?:\{[\s\S]*?\}[\s\S]*?)*\}/g, '')
  // 4. Remove stray ``` blocks that remain
  clean = clean.replace(/```[\s\S]*?```/g, '')
  // 5. Clean up leftover markers
  clean = clean.replace(/\*\*Parte 2.*?(?:sistema|oculta).*?\*\*:?/gi, '')
  clean = clean.replace(/###?\s*Parte 2.*$/gm, '')
  // 6. Clean up excessive whitespace
  clean = clean.replace(/\n{3,}/g, '\n\n').trim()
  return clean
}


// =============================================================================
// ZUSTAND STORE
// =============================================================================
const useAssessmentStore = create((set, get) => {
  const defaultKey = 'AIzaSyBuoMRucKY_eOney0EtAC1bCOIFuY8IRec';
  let initialModel = null;
  let initialChat = null;
  let isConf = false;

  try {
    const genAI = new HybridGenerativeAI(defaultKey, import.meta.env.VITE_OPENROUTER_API_KEY);
    initialModel = genAI.getGenerativeModel({ model: 'meta-llama/llama-3.3-70b-instruct', systemInstruction: SYSTEM_PROMPT });
    initialChat = initialModel.startChat({ history: [] });
    initializeKnowledgeBase(defaultKey);
    isConf = true;
  } catch (err) {
    console.error('Error auto-configurando Gemini:', err);
  }

  return {
  apiKey: defaultKey,
  isConfigured: isConf,
  error: null,
  processingStep: '',
  opportunityType: OPPORTUNITY_TYPES.UNKNOWN,
  inferredMonthlyCost: 0,
  costBreakdown: [],
  solutionPage: null,
  artifactVersion: 0,
  diagramSVG: null,
  isGeneratingDiagram: false,
  messages: [],
  isProcessing: false,
  assessmentData: null,
  pricingQuotes: null,
  isGeneratingIaC: false,
  terraformCode: null,
  clientReport: null,
  strategyReport: null,
  isGeneratingReport: false,
  _chatRef: initialChat,
  _modelRef: initialModel,

  setApiKey: (key) => {
    set({ apiKey: key })
    if (key) {
      try {
        const genAI = new HybridGenerativeAI(key, import.meta.env.VITE_OPENROUTER_API_KEY)
        const model = genAI.getGenerativeModel({ model: 'meta-llama/llama-3.3-70b-instruct', systemInstruction: SYSTEM_PROMPT })
        const chat = model.startChat({ history: [] })
        initializeKnowledgeBase(key)
        set({ isConfigured: true, error: null, _modelRef: model, _chatRef: chat })
      } catch (err) {
        set({ error: `Error configurando Gemini: ${err.message}`, isConfigured: false })
      }
    }
  },

  sendMessage: async (userMessage) => {
    const { _chatRef, clearAll } = get()
    if (!_chatRef) { set({ error: 'Gemini no configurado. Ingresa tu API Key.' }); return null }

    if (userMessage.trim().toLowerCase().includes('nueva evaluaci\u00F3n')) {
      clearAll()
      return "Estado borrado con \u00E9xito. Por favor env\u00EDa tu primer mensaje para empezar."
    }

    set(s => ({ messages: [...s.messages, { role: 'user', content: userMessage }], isProcessing: true, error: null }))

    // EPIC 19 & 22: Artifact Iteration logic
    const currentSolutionPage = get().solutionPage
    if (currentSolutionPage?.code) {
      try {
        const currentVersion = get().artifactVersion || 1
        set({ processingStep: `Evolucionando Artifact v${currentVersion} \u2192 v${currentVersion + 1}...` })
        
        const aiOptions = { }
        
        const responseText = await editValidatedArtifact(userMessage, currentSolutionPage.code, aiOptions)
        
        const parsed = parseDynamicCanvas(responseText)
        const summary = parsed?.assistantSummary || `\u2705 Artifact actualizado a v${currentVersion + 1}.`
        set(s => ({
          messages: [...s.messages, { role: 'assistant', content: summary }],
          isProcessing: false, processingStep: null,
          artifactVersion: s.artifactVersion + 1,
          solutionPage: parsed?.code ? parsed : s.solutionPage,
        }))
        return summary
      } catch (err) {
        const errorMsg = `Error al evolucionar: ${err.message}`
        set(s => ({ messages: [...s.messages, { role: 'assistant', content: `\u26A0\uFE0F ${errorMsg}` }], isProcessing: false, error: errorMsg }))
        return null
      }
    }

    try {
      const { payloadWithContext, detectedType, patternName, generatedPlan, patternContext, synthesizedData, cloudCostPayload } = await executeAgentPipeline(userMessage, (step) => set({ processingStep: step }), _chatRef)
      set(s => ({ opportunityType: detectedType !== OPPORTUNITY_TYPES.UNKNOWN ? detectedType : s.opportunityType, processingStep: `Generando Arquitectura base: ${patternName}...` }))
      
      const { apiKey } = get()
      const aiOptions = { openRouterKey: apiKey }

      // EPIC 21: Use generateValidatedArtifact instead of direct sendMessage
      const responseText = await generateValidatedArtifact(
        userMessage,
        detectedType,
        generatedPlan,
        patternContext,
        synthesizedData,
        cloudCostPayload,
        aiOptions
      )

      let bmindState = parseBmindState(responseText)
      const bmindCanvas = parseBmindCanvas(responseText)
      let bmindPage = parseBmindPage(responseText)
      if (!bmindPage) { const rawCanvas = parseDynamicCanvas(responseText); if (rawCanvas) bmindPage = rawCanvas; }
      if (bmindCanvas?.blocks) { bmindState = bmindState || {}; bmindState.canvas_propuesta = bmindCanvas.blocks }
      let cleanText = stripBmindState(responseText)
      cleanText = stripBmindPage(cleanText)
      if (bmindPage?.assistantSummary) { cleanText = bmindPage.assistantSummary }
      else if (bmindPage && (!cleanText || cleanText.trim().length < 20)) { cleanText = '\u2705 He generado una propuesta completa en el panel derecho.' }
      let mergedData = null, quotes = null
      if (bmindState) {
        const s = get()
        mergedData = { ...(s.assessmentData || {}), ...bmindState,
          nodos_infraestructura: bmindState.nodos_infraestructura || s.assessmentData?.nodos_infraestructura || [],
          conexiones: bmindState.conexiones || s.assessmentData?.conexiones || [],
          componentes: bmindState.componentes || s.assessmentData?.componentes || [],
          riesgos: [...new Set([...(s.assessmentData?.riesgos || []), ...(bmindState.riesgos || [])])],
          deuda_tecnica: [...new Set([...(s.assessmentData?.deuda_tecnica || []), ...(bmindState.deuda_tecnica || [])])],
          puntos_dolor_venta: [...new Set([...(s.assessmentData?.puntos_dolor_venta || []), ...(bmindState.puntos_dolor_venta || [])])],
        }
        if (Array.isArray(mergedData.canvas_propuesta)) {
          mergedData.canvas_propuesta = mergedData.canvas_propuesta.map(b => ({ ...b, id: b.id || crypto.randomUUID(), isLoading: false }))
        }
        const comps = mergedData.componentes || []
        if (comps.length > 0) {
          const mapped = comps.map(c => ({ nombre: c.nombre, tipo: c.tipo === 'server' ? 'compute' : c.tipo, proveedor: c.proveedor, specs: c.specs || { vcpu: 2, ram: 8, os: 'linux' } }))
          quotes = await quoteBulk(mapped)
          if (quotes) { mergedData.costo_actual_estimado = quotes.totalActual; mergedData.costo_optimizado_estimado = quotes.totalOptimizado; mergedData.porcentaje_ahorro_real = quotes.ahorroPct }
        }
        if (mergedData.nodos_infraestructura?.length > 0) {
          const costData = calculateArchitectureCost(mergedData.nodos_infraestructura)
          set({ inferredMonthlyCost: costData.monthly_cost, costBreakdown: costData.breakdown })
          set({ isGeneratingDiagram: true })
          const currentNodes = mergedData.nodos_infraestructura
          generateD2Diagram(_chatRef, currentNodes)
            .then(async (d2Code) => { if (d2Code) { const svg = await renderD2ToSVG(d2Code); set({ diagramSVG: svg, isGeneratingDiagram: false }) } else { set({ isGeneratingDiagram: false }) } })
            .catch(err => { console.error('[D2 Error]', err); set({ isGeneratingDiagram: false }) })
        }
      }
      set(s => {
        const newState = { messages: [...s.messages, { role: 'assistant', content: cleanText, bmindState }], isProcessing: false, artifactVersion: bmindPage?.code ? 1 : s.artifactVersion }
        if (mergedData) { newState.assessmentData = mergedData; if (quotes) newState.pricingQuotes = quotes }
        if (bmindPage) { newState.solutionPage = bmindPage }
        return newState
      })
      return cleanText
    } catch (err) {
      const errorMsg = `Error con Gemini: ${err.message}`
      set(s => ({ messages: [...s.messages, { role: 'assistant', content: `\u26A0\uFE0F ${errorMsg}` }], isProcessing: false, error: errorMsg }))
      return null
    }
  },

  // ===========================================================================
  // BLOCK STATE MANAGER (Canvas Interactivo)
  // ===========================================================================
  updateCanvasBlock: (id, newContent) => set(s => {
    if (!s.assessmentData?.canvas_propuesta) return s;
    const canvas = s.assessmentData.canvas_propuesta.map(b =>
      b.id === id ? { ...b, ...newContent, isLoading: false } : b
    );
    return { assessmentData: { ...s.assessmentData, canvas_propuesta: canvas } };
  }),

  removeCanvasBlock: (id) => set(s => {
    if (!s.assessmentData?.canvas_propuesta) return s;
    const canvas = s.assessmentData.canvas_propuesta.filter(b => b.id !== id);
    return { assessmentData: { ...s.assessmentData, canvas_propuesta: canvas } };
  }),

  moveCanvasBlock: (id, direction) => set(s => {
    if (!s.assessmentData?.canvas_propuesta) return s;
    const canvas = [...s.assessmentData.canvas_propuesta];
    const index = canvas.findIndex(b => b.id === id);
    if (index < 0) return s;
    if (direction === 'up' && index > 0) {
      [canvas[index - 1], canvas[index]] = [canvas[index], canvas[index - 1]];
    } else if (direction === 'down' && index < canvas.length - 1) {
      [canvas[index + 1], canvas[index]] = [canvas[index], canvas[index + 1]];
    }
    return { assessmentData: { ...s.assessmentData, canvas_propuesta: canvas } };
  }),

  setBlockLoading: (id, isLoading) => set(s => {
    if (!s.assessmentData?.canvas_propuesta) return s;
    const canvas = s.assessmentData.canvas_propuesta.map(b =>
      b.id === id ? { ...b, isLoading } : b
    );
    return { assessmentData: { ...s.assessmentData, canvas_propuesta: canvas } };
  }),

  regenerateCanvasBlockAI: async (id, prompt, blockData) => {
    const store = get();
    if (!store._chatRef) return false;

    store.setBlockLoading(id, true);

    try {
      // Prompt enfocado SOLO en retornar el JSON de ese bloque
      const fullPrompt = `
El usuario desea modificar únicamente el bloque de tipo: ${blockData.type}.
Mantén intactos todos los demás bloques. No devuelvas el Canvas completo.
Recalcula únicamente la información relevante a este bloque en función del nuevo input.

Bloque actual:
` + JSON.stringify(blockData, null, 2) + `

Nuevo requerimiento del usuario:
"${prompt}"

IMPORTANTE: Devuelve ÚNICAMENTE un objeto JSON válido con la nueva estructura del bloque (sin markdown adicional envolviéndolo, o usa \`\`\`json). NO devuelvas texto explicativo.`;

      const result = await store._chatRef.sendMessage(fullPrompt);
      const text = result.response.text();

      // Intentar parsear el nuevo json del texto
      let newBlock = null;
      try {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          newBlock = JSON.parse(jsonMatch[0]);
        } else {
          newBlock = JSON.parse(text);
        }
      } catch (e) {
        console.error('Failed to parse AI single block fix', e);
      }

      if (newBlock) {
        // Asegurarse de mantener el ID original
        store.updateCanvasBlock(id, { ...newBlock, id });
        return true;
      } else {
        store.setBlockLoading(id, false);
        return false;
      }
    } catch (err) {
      console.error('Error regen block', err);
      store.setBlockLoading(id, false);
      return false;
    }
  },

  // ===========================================================================
  // IAC GENERATOR (EPIC FINAL)
  // ===========================================================================
  generateIaC: async () => {
    const { _chatRef, assessmentData } = get()
    if (!_chatRef || !assessmentData) return null
    
    set({ isGeneratingIaC: true })
    try {
        const tfCode = await generateTerraform(_chatRef, assessmentData)
        set({ terraformCode: tfCode, isGeneratingIaC: false })
        return tfCode
    } catch (err) {
        set({ error: `Error generando IaC: ${err.message}`, isGeneratingIaC: false })
        return null
    }
  },

  generateClientReport: async () => {
    const { _chatRef } = get()
    if (!_chatRef) return null
    set({ isGeneratingReport: true })
    try {
      const result = await _chatRef.sendMessage(REPORT_CLIENT_PROMPT)
      const text = result.response.text()
      const state = parseBmindState(text)
      const clean = stripBmindState(text)
      if (state) set(s => ({ assessmentData: { ...s.assessmentData, ...state } }))
      set({ clientReport: clean, isGeneratingReport: false })
      return clean
    } catch (err) {
      set({ error: `Error generando reporte: ${err.message} `, isGeneratingReport: false })
      return null
    }
  },

  generateStrategyReport: async () => {
    const { _chatRef } = get()
    if (!_chatRef) return null
    set({ isGeneratingReport: true })
    try {
      const result = await _chatRef.sendMessage(REPORT_STRATEGY_PROMPT)
      const text = result.response.text()
      const state = parseBmindState(text)
      const clean = stripBmindState(text)
      if (state) set(s => ({ assessmentData: { ...s.assessmentData, ...state } }))
      set({ strategyReport: clean, isGeneratingReport: false })
      return clean
    } catch (err) {
      set({ error: `Error generando estrategia: ${err.message} `, isGeneratingReport: false })
      return null
    }
  },

  clearAll: () => {
    const { _modelRef } = get()
    set({
      messages: [], assessmentData: null, pricingQuotes: null,
      clientReport: null, strategyReport: null, error: null,
      solutionPage: null, diagramSVG: null,
      _chatRef: _modelRef ? _modelRef.startChat({ history: [] }) : null,
    })
  },
  }
})

export default useAssessmentStore
export { parseBmindState, stripBmindState }
