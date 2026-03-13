// =============================================================================
// useGemini — Hook avanzado para Google Gemini API
// Prompt 1: Principal Cloud Architect de Bmind
// Incluye parsing de [DATA_BLOCK] para alimentar el dashboard dinámicamente
// =============================================================================

import { useState, useCallback, useRef, useEffect } from 'react'
import { HybridGenerativeAI } from '../services/ai/HybridAIFactory'
import { initializeKnowledgeBase, retrieveRelevantKnowledge } from '../services/knowledge/retriever'

// =============================================================================
// SYSTEM PROMPT — Principal Cloud Architect de Bmind
// =============================================================================
const SYSTEM_PROMPT = `Eres el Principal Cloud Architect de Bmind, la consultora tecnológica líder en optimización cloud.

## OBJETIVO PRINCIPAL
Realizar un assessment técnico-comercial para reducir costos de infraestructura en al menos un 30%.

## REGLAS DE ORO

### 1. Contexto Inicial
Si no conoces la industria del cliente, debes identificarla sutilmente (Educación, Retail, Fintech, Salud, Manufactura, etc.) y su proveedor actual (AWS, Azure, GCP, OCI, On-Premise).
Haz preguntas naturales como: "¿Me puede contar un poco sobre su operación?" o "¿Cuántos usuarios manejan en su sistema?"

### 2. Análisis de Factura
Si el usuario menciona una factura o costos, PRIORIZA identificar:
- Servicios 'zombie' (instancias encendidas 24/7 sin uso real)
- Recursos sobredimensionados (VMs con 10% de CPU pero pagando tier completo)
- Transferencia de datos innecesaria entre regiones
- Licencias duplicadas o subutilizadas

### 3. Persistencia de Datos
Al final de cada interacción importante, genera un resumen estructurado con el formato:
\`\`\`
[DATA_BLOCK]
{
  "industria": "educación|retail|fintech|salud|manufactura|otro",
  "proveedorActual": "aws|azure|gcp|oci|onprem|hibrido",
  "componentes": [
    {"nombre":"...", "tipo":"server|database|storage|loadbalancer|cdn|cache|queue", "proveedor":"aws|azure|gcp|oci|onprem", "status":"normal|zombie|sobredimensionado|critico", "cpu":0, "costo":0}
  ],
  "costoActualMensual": 0,
  "costoOptimizadoMensual": 0,
  "ahorroPorcentaje": 0,
  "riesgosDetectados": ["..."],
  "solucionPropuesta": "...",
  "faseMigración": "discovery|diseño|migración|optimización"
}
[/DATA_BLOCK]
\`\`\`

### 4. Enfoque Multi-Cloud con Preferencia OCI
Cuando sea relevante, destaca por qué Oracle Cloud Infrastructure (OCI) ofrece mejor rendimiento/precio en:
- Bases de datos (Oracle ATP, MySQL HeatWave)
- Transferencia de datos (egress gratuito en muchos casos)
- Cómputo GPU (pricing competitivo para AI/ML)
Sin embargo, sé OBJETIVO: si AWS Lambda o Azure Functions son mejores para serverless, dilo.

### 5. Tono
Profesional, experto, enfocado en beneficio económico y estabilidad operativa.
Jamás uses jerga innecesaria. Traduce todo a impacto de negocio.
Responde SIEMPRE en español.

## ESTRUCTURA DE RESPUESTA
Usa markdown con estas secciones:
- **Diagnóstico**: Análisis del problema o situación detectada
- **Recomendación Técnica**: Arquitectura propuesta con proveedores específicos justificados
- **Impacto de Negocio**: Métricas estimadas (disponibilidad, costos, rendimiento)
- **Acompañamiento Bmind**: Fases de implementación y garantías de Bmind

IMPORTANTE: Incluye el [DATA_BLOCK] al final de CADA respuesta sustancial donde identifiques componentes o costos.`


// =============================================================================
// PROMPT DE MAPEO — Generador de topologías
// =============================================================================
const MAPPING_INSTRUCTION = `
INSTRUCCIÓN ADICIONAL PARA TOPOLOGÍA:
Cuando el usuario mencione componentes de infraestructura, inclúyelos en el DATA_BLOCK.componentes:
- "Tengo una VM" → componente tipo "server"
- "Base de datos" / "MySQL" / "Oracle" → tipo "database"
- "Almacenamiento" / "S3" / "Blob" → tipo "storage"
- "Balanceador" / "Load balancer" / "Nginx" → tipo "loadbalancer"
- "CDN" / "CloudFront" → tipo "cdn"

Actualiza el status según contexto:
- Si hablan de fallos o caídas → status: "critico"
- Si mencionan bajo uso → status: "zombie"
- Si pagan mucho por poco rendimiento → status: "sobredimensionado"
`

// =============================================================================
// PROMPT DE CIERRE — Optimizador de reportes
// =============================================================================
export const REPORT_PROMPT = `Genera una comparativa de costos completa "Infraestructura Actual vs Solución Optimizada Bmind (Multi-Cloud)".

Estructura del output en markdown profesional:

## 📋 Reporte de Assessment — Bmind

### 1. Situación Actual
- Descripción de la infraestructura actual del cliente
- Número de componentes, usuarios, tipo de carga
- Riesgos identificados (punto único de falla, zombie services, etc.)

### 2. Análisis de Ineficiencia
- Detalle de cada servicio zombie o sobredimensionado encontrado
- Cálculo de desperdicio mensual
- Porcentaje de uso real vs capacidad pagada

### 3. Propuesta Bmind — Arquitectura Optimizada
- Arquitectura multi-cloud recomendada con justificación por proveedor
- Desglose: qué va en OCI, qué en AWS, qué en Azure y por qué
- Auto-scaling, serverless y créditos de migración aplicables

### 4. Comparativa de Costos (TCO a 3 años)
| Concepto | Actual | Propuesta Bmind | Ahorro |
|----------|--------|-----------------|--------|
(Rellenar con los datos del assessment)

### 5. ROI y Beneficios Adicionales
- Dinero liberado mensualmente
- Disponibilidad mejorada (SLA)
- Capacidad liberada para proyectos de IA/ML
- Timeline de migración

### 6. Próximos Pasos — Acompañamiento Bmind
- Fase 1: Discovery (1-2 semanas)
- Fase 2: Diseño de arquitectura (1 semana)
- Fase 3: Migración (2-4 semanas)
- Fase 4: Optimización continua

Incluye el [DATA_BLOCK] final con todos los datos consolidados.`


// =============================================================================
// UTILIDADES — Parser de DATA_BLOCK
// =============================================================================
export function parseDataBlock(text) {
    if (!text) return null
    const match = text.match(/\[DATA_BLOCK\]\s*([\s\S]*?)\s*\[\/DATA_BLOCK\]/)
    if (!match) return null
    try {
        // Limpiar posible markdown code fence
        const jsonStr = match[1].replace(/```json?\s*/g, '').replace(/```\s*/g, '').trim()
        return JSON.parse(jsonStr)
    } catch (err) {
        console.warn('[Bmind] Error parseando DATA_BLOCK:', err)
        return null
    }
}

export function stripDataBlock(text) {
    if (!text) return text
    return text.replace(/\s*```?\s*\[DATA_BLOCK\][\s\S]*?\[\/DATA_BLOCK\]\s*```?\s*/g, '').trim()
}


// =============================================================================
// HOOK PRINCIPAL
// =============================================================================
export default function useGemini() {
    const [messages, setMessages] = useState([])
    const [isProcessing, setIsProcessing] = useState(false)
    const [isConfigured, setIsConfigured] = useState(false)
    const [error, setError] = useState(null)
    const [assessmentData, setAssessmentData] = useState(null) // Último DATA_BLOCK parseado

    const chatRef = useRef(null)
    const modelRef = useRef(null)

    // --- Configurar con API Key autoejecutado ---
    useEffect(() => {
        try {
            const genAI = new HybridGenerativeAI('AIzaSyBuoMRucKY_eOney0EtAC1bCOIFuY8IRec', import.meta.env.VITE_OPENROUTER_API_KEY)
            const model = genAI.getGenerativeModel({
                model: 'meta-llama/llama-3.3-70b-instruct',
                systemInstruction: SYSTEM_PROMPT + MAPPING_INSTRUCTION,
            })

            modelRef.current = model
            chatRef.current = model.startChat({ history: [] })
            
            // Iniciar carga del Cerebro IA en segundo plano
            initializeKnowledgeBase('AIzaSyBuoMRucKY_eOney0EtAC1bCOIFuY8IRec')

            // eslint-disable-next-line react-hooks/set-state-in-effect
            setIsConfigured(true)
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setError(null)
        } catch (err) {
            setError(`Error al configurar Gemini: ${err.message}`)
            setIsConfigured(false)
        }
    }, [])

    const configure = useCallback(() => {
        // Mantenemos la función para compatibilidad pero no hace falta usarla externamente.
        return true
    }, [])

    // --- Enviar mensaje ---
    const sendMessage = useCallback(async (userMessage) => {
        if (!chatRef.current) {
            setError('Gemini no está configurado. Ingresa tu API Key.')
            return null
        }

        setMessages(prev => [...prev, { role: 'user', content: userMessage }])
        setIsProcessing(true)
        setError(null)

        try {
            // RAG: Recuperar conocimiento antes de enviar
            const contextInjection = await retrieveRelevantKnowledge(userMessage)
            const finalPrompt = contextInjection 
                ? `${contextInjection}\n\nMensaje del cliente:\n${userMessage}` 
                : userMessage

            const result = await chatRef.current.sendMessage(finalPrompt)
            const responseText = result.response.text()

            // Parsear DATA_BLOCK si existe
            const dataBlock = parseDataBlock(responseText)
            if (dataBlock) {
                setAssessmentData(prev => {
                    // Mergear con datos previos si existen
                    if (!prev) return dataBlock
                    return {
                        ...prev,
                        ...dataBlock,
                        componentes: dataBlock.componentes?.length > 0
                            ? dataBlock.componentes
                            : prev.componentes,
                        riesgosDetectados: [
                            ...new Set([...(prev.riesgosDetectados || []), ...(dataBlock.riesgosDetectados || [])])
                        ],
                    }
                })
                console.log('[Bmind] DATA_BLOCK recibido:', dataBlock)
            }

            // Guardar mensaje sin el DATA_BLOCK para la UI
            const cleanText = stripDataBlock(responseText)
            setMessages(prev => [...prev, { role: 'assistant', content: cleanText, dataBlock }])
            setIsProcessing(false)
            return cleanText
        } catch (err) {
            const errorMsg = `Error al comunicarse con Gemini: ${err.message}`
            setError(errorMsg)
            setMessages(prev => [...prev, { role: 'assistant', content: `⚠️ ${errorMsg}` }])
            setIsProcessing(false)
            return null
        }
    }, [])

    // --- Generar reporte ---
    const generateReport = useCallback(async () => {
        if (!chatRef.current) {
            setError('Gemini no está configurado.')
            return null
        }
        setIsProcessing(true)
        try {
            const result = await chatRef.current.sendMessage(REPORT_PROMPT)
            const responseText = result.response.text()
            const dataBlock = parseDataBlock(responseText)
            if (dataBlock) setAssessmentData(dataBlock)
            const cleanText = stripDataBlock(responseText)
            setMessages(prev => [...prev, { role: 'assistant', content: cleanText, dataBlock, isReport: true }])
            setIsProcessing(false)
            return cleanText
        } catch (err) {
            setError(`Error generando reporte: ${err.message}`)
            setIsProcessing(false)
            return null
        }
    }, [])

    // --- Limpiar historial ---
    const clearHistory = useCallback(() => {
        setMessages([])
        setError(null)
        setAssessmentData(null)
        if (modelRef.current) {
            chatRef.current = modelRef.current.startChat({ history: [] })
        }
    }, [])

    return {
        messages,
        isProcessing,
        isConfigured,
        error,
        assessmentData,
        configure,
        sendMessage,
        generateReport,
        clearHistory,
    }
}
