// =============================================================================
// documentNormalizer.js — Limpieza de DOM para Ingestión RAG
// =============================================================================

/**
 * Recibe un string HTML y devuelve la parte relevante limpia de ruido.
 * @param {string} htmlString 
 * @returns {string} Clean HTML string
 */
export function normalizeHtmlForRag(htmlString) {
    // Usamos el DOMParser nativo del navegador para manipular el HTML
    const parser = new DOMParser()
    const doc = parser.parseFromString(htmlString, 'text/html')

    // Eliminar etiquetas ruidosas y de navegación
    const selectorsToRemove = [
        'nav', 'header', 'footer', 'script', 'noscript', 'style', 'iframe',
        '.sidebar', '.menu', '#navigation', '.ads', '.cookie-banner',
        'aside', '.toc', '.left-nav'
    ]

    selectorsToRemove.forEach(selector => {
        const elements = doc.querySelectorAll(selector)
        elements.forEach(el => el.remove())
    })

    // Intentar extraer solo el contenedor principal si existe
    // (A menudo es <main>, <article>, o un div con id "content" o "main")
    let mainContent = doc.querySelector('main') || doc.querySelector('article') || doc.querySelector('#content') || doc.querySelector('.content')
    
    // Si no encontramos un contenedor semántico, usamos el body completo editado
    if (!mainContent) {
        mainContent = doc.body
    }

    return mainContent.innerHTML || ""
}
