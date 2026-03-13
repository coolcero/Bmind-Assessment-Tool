// =============================================================================
// knowledgeLoader.js — Cargador y Chunking de Markdown Vite
// =============================================================================

/**
 * Lee todos los archivos .md dentro de la carpeta /knowledge
 * @returns {Array<{ path: string, content: string }>}
 */
export function loadAllMarkdownFiles() {
    // Usamos el glob estático de Vite para importar los archivos en crudo como texto
    const modules = import.meta.glob('../../knowledge/**/*.md', { query: '?raw', import: 'default', eager: true })

    const files = []
    for (const path in modules) {
        files.push({
            path,
            content: modules[path]
        })
    }
    
    console.log(`[RAG Loader] Cargados ${files.length} archivos markdown de conocimiento.`)
    return files
}

/**
 * Divide un texto markdown en trozos (chunks) más pequeños basados en encabezados
 * o saltos de párrafo para que el embedding sea preciso.
 * @param {string} content 
 * @param {string} sourcePath
 * @returns {Array<{text: string, metadata: {source: string}}>}
 */
export function chunkMarkdown(content, sourcePath) {
    const minChunkLength = 100
    // Separamos por encabezados (##) o bloques grandes. 
    // Por simplicidad, un split básico por "\n## ":
    const regex = /\n(?=## )/g
    const rawChunks = content.split(regex)
    
    const chunks = []
    
    for (const rc of rawChunks) {
        let text = rc.trim()
        if (text.length < minChunkLength) {
            // Si es muy corto, tal vez valga la pena acumularlo con el anterior
            // pero para esta POC lo guardamos si tiene algo de texto útil.
            if (text.length > 20) {
                chunks.push({ text, metadata: { source: sourcePath } })
            }
        } else {
            chunks.push({ text, metadata: { source: sourcePath } })
        }
    }
    
    return chunks
}

/**
 * Carga todo el RAG local y lo fragmenta.
 * @returns {Array<{text: string, metadata: {source: string}}>}
 */
export function getKnowledgeChunks() {
    const files = loadAllMarkdownFiles()
    const allChunks = []
    
    for (const f of files) {
        const fileChunks = chunkMarkdown(f.content, f.path)
        allChunks.push(...fileChunks)
    }
    
    return allChunks
}
