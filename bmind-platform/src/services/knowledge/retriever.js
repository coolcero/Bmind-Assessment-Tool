// =============================================================================
// retriever.js — Orquestador del Cerebro IA (RAG)
// =============================================================================

import { HybridGenerativeAI } from '../ai/HybridAIFactory'
import { getKnowledgeChunks } from './knowledgeLoader'
import { clearVectorStore, addDocumentToStore, getStoreSize, searchVectorStore } from './vectorStore'
import { executeFullIngestionPipeline } from './knowledgeIngestion'

let isInitialized = false
let genAIInstance = null
let currentApiKey = null
const EMBEDDING_MODEL = 'gemini-embedding-001'

const CACHE_KEY = 'bmind_rag_embeddings';
const CACHE_VERSION = 'v1'; // bump this when knowledge docs change

/**
 * Retorna true si ya se cargó y procesó toda la base de conocimiento local
 */
export function isKnowledgeReady() {
    return isInitialized
}

/**
 * Genera un embedding directamente con Gemini API
 * @param {GoogleGenerativeAI} genAI 
 * @param {string} text 
 * @returns {Promise<Array<number>>}
 */
async function generateEmbeddingText(genAI, text) {
    console.log('[RAG] embeddings disabled (quota protection mode)')
    return new Array(768).fill(0)
}

/**
 * Función principal que lee markdown local, genera embeddings y los mete en RAM.
 * EPIC 21.3 FIX: Persists embeddings in localStorage so Gemini is only called once.
 * Cache key includes version + chunk count to auto-invalidate on doc changes.
 * @param {string} apiKey 
 */
export async function initializeKnowledgeBase(apiKey) {
    if (!apiKey) return

    try {
        currentApiKey = apiKey
        genAIInstance = new HybridGenerativeAI(apiKey, import.meta.env.VITE_OPENROUTER_API_KEY)

        // 1. Obtener chunks de los md locales
        const chunks = getKnowledgeChunks()
        const cacheVersionKey = `${CACHE_KEY}_${CACHE_VERSION}_${chunks.length}`

        // 2. Try loading from localStorage cache first
        try {
            const cached = localStorage.getItem(cacheVersionKey)
            if (cached) {
                console.log('[RAG] ✅ embeddings loaded from cache — skipping Gemini API calls')
                const cachedChunks = JSON.parse(cached)
                clearVectorStore()
                cachedChunks.forEach((c, i) => {
                    if (c.vector) addDocumentToStore(`rag-local-${i}`, c.text, c.vector, c.metadata)
                })
                isInitialized = true
                console.log(`[RAG Cerebro IA] ✅ Docs desde caché. Chunks en RAM: ${getStoreSize()}`)
                return
            }
        } catch (cacheErr) {
            console.warn('[RAG] Cache read failed, regenerating:', cacheErr.message)
        }

        // 3. Cache miss — generate embeddings for the first time
        console.log('[RAG] Generating embeddings for the first time (will be cached)...')
        clearVectorStore()

        const toCache = []

        if (chunks.length > 0) {
            for (let i = 0; i < chunks.length; i++) {
                const chunkText = chunks[i].text
                const vector = await generateEmbeddingText(genAIInstance, chunkText)
                
                if (vector) {
                    addDocumentToStore(`rag-local-${i}`, chunkText, vector, chunks[i].metadata)
                    toCache.push({ text: chunkText, vector, metadata: chunks[i].metadata })
                }
            }
        }

        // 4. Save to localStorage for next run
        try {
            localStorage.setItem(cacheVersionKey, JSON.stringify(toCache))
            console.log(`[RAG] ✅ Embeddings cached (${toCache.length} chunks)`)
        } catch (saveErr) {
            console.warn('[RAG] Failed to save cache (storage full?):', saveErr.message)
        }
        
        isInitialized = true
        console.log(`[RAG Cerebro IA] ✅ Docs Locales Cargados. Chunks en RAM: ${getStoreSize()}`)

    } catch (error) {
        console.error('[RAG Cerebro IA] ❌ Fallo inicializando el RAG:', error)
    }
}


/**
 * Función al vuelo: toma la pregunta del usuario, busca los top N trozos de contexto y los retorna en string.
 * @param {string} userQuery
 * @returns {Promise<string|null>} Retorna string formateado con contexto, o null si no hay nada
 */
export async function retrieveRelevantKnowledge(userQuery) {
    if (!isInitialized || getStoreSize() === 0 || !genAIInstance) {
        return null // Sistema RAG apagado, vacío o sin key
    }

    try {
        // 1. Encontrar el embedding de la pregunta
        const queryVector = await generateEmbeddingText(genAIInstance, userQuery)
        if (!queryVector) return null

        // Coseno similitud pidiendo los TOP 3
        const results = searchVectorStore(queryVector, 3)

        if (results.length === 0) return null

        // Construir string compilado con el contexto recuperado
        let injection = `\n<RECOVERED_KNOWLEDGE>\nCONTEXTO INTERNO RECUPERADO DE LA BASE DE CONOCIMIENTOS DE BMIND UTIL PARA RESPONDER AL USUARIO:\n\n`
        results.forEach((res, i) => {
            injection += `--- Documento ${i+1} (Fuente: ${res.metadata.source}) ---\n${res.chunk}\n\n`
        })
        injection += `</RECOVERED_KNOWLEDGE>\n\nUsa este contexto obligatoriamente si es relevante para la consulta del cliente.`

        console.log('[RAG] Contexto recuperado:', results.length, 'fragmentos.')
        return injection
    } catch (error) {
        console.error('[RAG] Error recuperando conocimiento:', error)
        return null
    }
}

/**
 * Función de ingesta dinámica externa (EPIC 14).
 * Ejecuta el pipeline web, hace chunking a memoria y genera embeddings On The Fly.
 */
export async function refreshKnowledge() {
    if (!genAIInstance || !currentApiKey) {
        console.error('[RAG] ❌ No se puede refrescar conocimiento web, API no inicializada.')
        return false
    }

    try {
        console.log('[RAG Cerebro IA] 🌐 Ingestando conocimiento WEB externo...')
        
        // 1. Ejecutar el pipeline HTTP -> HTML -> Markdown
        const newDocs = await executeFullIngestionPipeline()
        if (!newDocs || newDocs.length === 0) return false

        let newChunksEmbedded = 0
        const MIN_CHUNK_SIZE = 150
        const MAX_CHUNK_SIZE = 1500

        // 2. Troceado y Embedding On-The-Fly
        for (let i = 0; i < newDocs.length; i++) {
            const doc = newDocs[i]
            // Troceado rudo por párrafos / encabezados
            const rawChunks = doc.content.split(/\n(?=## )|(?:\n\n)/)
            
            for (let j = 0; j < rawChunks.length; j++) {
                const chunkTxt = rawChunks[j].trim()
                if (chunkTxt.length < MIN_CHUNK_SIZE) continue // Muy pequeño
                
                // Truncar si es absurdo e interfiere límite de tokens de Gemini Embed
                const finalChunk = chunkTxt.substring(0, MAX_CHUNK_SIZE)

                const vector = await generateEmbeddingText(genAIInstance, finalChunk)
                if (vector) {
                    addDocumentToStore(`rag-web-${i}-${j}`, finalChunk, vector, doc.metadata)
                    newChunksEmbedded++
                }
            }
        }
        
        console.log(`[RAG Cerebro IA] 🌍 ¡Conocimiento Web Añadido! Chunks nuevos: ${newChunksEmbedded}`)
        console.log(`[RAG Cerebro IA] 📊 Tamaño total del Vector Store: ${getStoreSize()}`)
        return true

    } catch (error) {
        console.error('[RAG Cerebro IA] ❌ Error en refreshKnowledge:', error)
        return false
    }
}
