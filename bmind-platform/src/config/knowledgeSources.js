// =============================================================================
// knowledgeSources.js — Fuentes configurables para el AI Brain
// =============================================================================

export const KNOWLEDGE_SOURCES = [
    {
        name: "OCI Reference Architecture - Web App",
        type: "docs",
        // Usamos URLs específicas para procesar correctamente el contenido HTML.
        // Nota: En un entorno real se harían fetch a índices o sitemaps.
        url: "https://docs.oracle.com/en/solutions/web-application-oci/index.html",
        category: "architectures",
        tags: ["oci", "web", "ha"]
    },
    {
        name: "Oracle Cloud Infrastructure Documentation Summary",
        type: "docs",
        // URL genérica de pruebas para extraer contenido principal
        url: "https://docs.oracle.com/en-us/iaas/Content/home.htm",
        category: "general_docs",
        tags: ["oci", "cloud", "services"]
    },
    {
        name: "Wikipedia Cloud Computing (Fallback example)",
        type: "docs",
        url: "https://en.wikipedia.org/wiki/Cloud_computing",
        category: "generic",
        tags: ["cloud", "concept"]
    }
]
