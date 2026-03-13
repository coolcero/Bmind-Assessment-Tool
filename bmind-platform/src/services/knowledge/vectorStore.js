// =============================================================================
// vectorStore.js — RAG In-Memory Vector Store 
// =============================================================================

// La store es un simple array de objetos { id, chunk, embedding, metadata }
let vectorStore = []

/**
 * Limpia la store (útil para reiniciar)
 */
export function clearVectorStore() {
    vectorStore = []
}

/**
 * Añade un documento embeddido a la store
 * @param {string} id 
 * @param {string} chunk 
 * @param {Array<number>} embedding 
 * @param {object} metadata 
 */
export function addDocumentToStore(id, chunk, embedding, metadata) {
    vectorStore.push({ id, chunk, embedding, metadata })
}

/**
 * Devuelve el tamaño actual
 */
export function getStoreSize() {
    return vectorStore.length
}

/**
 * Calcula la similitud coseniana (Cosine Similarity) entre dos vectores.
 * @param {Array<number>} vecA 
 * @param {Array<number>} vecB 
 * @returns {number}
 */
function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0
    let normA = 0
    let normB = 0
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i]
        normA += vecA[i] * vecA[i]
        normB += vecB[i] * vecB[i]
    }
    if (normA === 0 || normB === 0) return 0
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}

/**
 * Busca los vectores más similares al queryEmbedding, aplicando un multiplicador de prioridad.
 * @param {Array<number>} queryEmbedding 
 * @param {number} topK 
 * @returns {Array<{score: number, chunk: string, metadata: object}>}
 */
export function searchVectorStore(queryEmbedding, topK = 5) {
    if (vectorStore.length === 0) return []

    // Map para calcular score coseniano de cada doc con pesos de prioridad (EPIC 14)
    const scoredDocs = vectorStore.map(doc => {
        let rawScore = cosineSimilarity(queryEmbedding, doc.embedding)
        
        // Aplicar pesos según el origen del conocimiento
        let weight = 1.0;
        if (doc.metadata?.source === 'bmind_curated' || !doc.metadata?.isExternal) {
            weight = 1.2; // Conocimiento interno/curado tiene máxima prioridad
        } else if (doc.metadata?.type === 'docs') {
            weight = 1.1; // Documentación oficial secundaria
        } else {
            weight = 0.9; // Conocimiento genérico/Wikipedia penalizado ligeramente
        }
        
        const finalScore = rawScore * weight;

        return {
            score: finalScore,
            rawScore,
            chunk: doc.chunk,
            metadata: doc.metadata
        }
    })

    // Ordenar de mayor a menor score ponderado
    scoredDocs.sort((a, b) => b.score - a.score)

    // Solo devolver los Top K si pasan un umbral de relevancia mínimo
    const THRESHOLD = 0.50 // Bajado ligeramente por la ponderación
    const filtered = scoredDocs.filter(d => d.score >= THRESHOLD)

    return filtered.slice(0, topK)
}
