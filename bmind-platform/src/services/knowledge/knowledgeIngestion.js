// =============================================================================
// knowledgeIngestion.js — Pipeline de ingesta HTML a Markdown
// =============================================================================

import TurndownService from 'turndown'
import { normalizeHtmlForRag } from './documentNormalizer'
import { KNOWLEDGE_SOURCES } from '../../config/knowledgeSources'

/**
 * Descarga una URL usando un proxy CORS público para evadir bloqueos de navegador.
 * En producción, esto debería pasar por un Backend propio.
 * @param {string} url 
 * @returns {Promise<string>} HTML text
 */
async function fetchHtmlWithCorsProxy(url) {
    // Usamos corsproxy.io como fallback (libre de configuración para POCs FrontEnd)
    const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`
    
    try {
        const response = await fetch(proxyUrl)
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`)
        }
        return await response.text()
    } catch (err) {
        console.warn(`[RAG Ingestion] Error descargando ${url}:`, err)
        return null
    }
}

/**
 * Convierte un HTML limpio a formato Markdown
 * @param {string} html 
 * @returns {string} 
 */
function convertHtmlToMarkdown(html) {
    if (!html) return ""
    // Configurar Turndown
    const turndownService = new TurndownService({
        headingStyle: 'atx',
        codeBlockStyle: 'fenced'
    })
    
    // Podemos agregar reglas personalizadas aquí (e.g. tablas)
    return turndownService.turndown(html)
}

/**
 * Procesa una fuente de conocimiento individual
 * @param {object} sourceData 
 * @returns {Promise<{content: string, metadata: object}|null>}
 */
export async function ingestSource(sourceData) {
    console.log(`[RAG Ingestion] 📥 Descargando: ${sourceData.name}...`)
    
    // 1. Fetch HTML
    const rawHtml = await fetchHtmlWithCorsProxy(sourceData.url)
    if (!rawHtml) return null
    
    // 2. Normalize and clean the DOM
    const cleanHtml = normalizeHtmlForRag(rawHtml)
    
    // 3. Convert to Markdown
    let markdown = convertHtmlToMarkdown(cleanHtml)
    
    // Validación mínima para ignorar páginas vacías o con error de proxy
    if (!markdown || markdown.length < 50) {
        console.warn(`[RAG Ingestion] ⚠️ Documento demasiado corto tras procesar: ${sourceData.name}`)
        return null
    }

    // 4. Inyectar Metadata Frontmatter
    const frontmatter = `---
source: external_docs
name: ${sourceData.name}
category: ${sourceData.category || 'generic'}
url: ${sourceData.url}
tags: [${(sourceData.tags || []).join(', ')}]
---\n\n`
    
    markdown = frontmatter + markdown
    console.log(`[RAG Ingestion] ✅ Ingestado con éxito: ${sourceData.name} (${markdown.length} chars)`)
    
    return {
        content: markdown,
        metadata: {
            source: sourceData.name,
            type: sourceData.type,
            category: sourceData.category,
            url: sourceData.url,
            isExternal: true
        }
    }
}

/**
 * Ejecuta la ingesta masiva de todas las fuentes configuradas
 * @returns {Promise<Array<{content: string, metadata: object}>>}
 */
export async function executeFullIngestionPipeline() {
    console.log('[RAG Ingestion] 🚀 Iniciando pipeline de ingesta externa...')
    const ingestedDocs = []
    
    for (const source of KNOWLEDGE_SOURCES) {
        const doc = await ingestSource(source)
        if (doc) {
            ingestedDocs.push(doc)
        }
    }
    
    console.log(`[RAG Ingestion] 🏁 Pipeline completado. ${ingestedDocs.length} documentos listos para embeddings.`)
    return ingestedDocs
}
