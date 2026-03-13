// =============================================================================
// deploymentGenerator.js — Generador de Infraestructura como Código (IaC)
// =============================================================================

/**
 * Prompt del sistema específico para traducción a Terraform
 */
const TERRAFORM_PROMPT = `Eres un DevOps Engineer Experto de Bmind certificado en Terraform y OCI.
Tu única tarea es tomar el siguiente JSON de Topología de Arquitectura de un cliente
y generar el script HCL (HashiCorp Configuration Language) para Terraform válido para 
proveedor OCI (Oracle Cloud).

REGLAS ESTRICTAS:
1. Imprime ÚNICAMENTE el código Terraform dentro de un bloque \`\`\`hcl ... \`\`\`.
2. No agregues saludos, explicaciones, ni notas finales.
3. Define variables razonables (compartment_id, region, tenancy_ocid) al inicio.
4. Genera al menos la VCN, 1 Subred y los bloques de Compute y Database descritos en la topología.
`

/**
 * Solicita a Gemini que genere Terraform a partir del estado de assessment.
 * @param {object} chatRef - La referencia actual al chat Gemini
 * @param {object} assessmentData - El JSON BMIND_STATE parseado
 * @returns {Promise<string>} - Código HCL Terraform puro o null si falla.
 */
export async function generateTerraform(chatRef, assessmentData) {
    if (!chatRef || !assessmentData) {
        console.error('[Orchestrator] ❌ Faltan dependencias para generar Terraform.')
        return null
    }

    console.log('[Orchestrator] ⚙️ Iniciando generación de Terraform (IaC)...')

    const rawInput = JSON.stringify(assessmentData.nodos_infraestructura || [], null, 2)
    const payload = `${TERRAFORM_PROMPT}\n\nTOPOLOGÍA A IMPLEMENTAR:\n${rawInput}`

    try {
        const result = await chatRef.sendMessage(payload)
        const text = result.response.text()

        // Extraer solo la parte verde del HCL
        const match = text.match(/```(?:hcl|terraform)?\s*([\s\S]*?)```/)
        if (match && match[1]) {
            return match[1].trim()
        }

        return text.trim()

    } catch (error) {
        console.error('[Orchestrator] ❌ Error generando IaC:', error)
        return null
    }
}
