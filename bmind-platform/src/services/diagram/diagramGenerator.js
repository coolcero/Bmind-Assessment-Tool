// =============================================================================
// diagramGenerator.js — Generador de Diagramas D2 (IA)
// =============================================================================

/**
 * System Prompt para instruir a Gemini sobre cómo generar la sintaxis D2
 */
const D2_PROMPT = `Eres un Arquitecto Cloud Experto y Diseñador de Diagramas.
Tu objetivo es traducir el JSON de la arquitectura de Bmind a sintaxis pura de D2 (Declarative Diagramming).

REGLAS ESTRICTAS DE D2 SINTAXIS:
1. Agrupa los recursos de forma lógica: OCI Region -> VCN -> Subnets -> Resources (Compute, OKE, DB).
2. Usa la sintaxis de contención:
   OCI Region: {
     VCN: {
       Public Subnet: {
         Load Balancer
       }
       Private Subnet: {
         OKE Cluster
         Database
       }
     }
   }
3. DEBES especificar direcciones de conexión (flujos de red):
   OCI Region.VCN.Public Subnet.Load Balancer -> OCI Region.VCN.Private Subnet.OKE Cluster: HTTPS
4. Los nombres de los nodos deben ser amigables.
5. Puedes aplicar estilos y formas. Usa iconos representativos si conoces la URL, o simplemente usa \`shape: cylinder\` para bases de datos, \`shape: rectangle\` para VMs, etc.
6. La VCN debería tener un estilo diferente: \`style.fill: transparent\`, \`style.stroke-dash: 5\`.
7. NO uses explicaciones fuera del bloque de código. DEVUELVE ÚNICAMENTE CÓDIGO D2 en texto plano, sin el bloque \`\`\`d2.

Aquí tienes la topología JSON que debes convertir:

`

/**
 * Llama a Gemini para transformar los nodos de infraestructura en sintaxis D2.
 * @param {object} chatRef - Instancia del CHAT (Gemini)
 * @param {Array<object>} infraNodes - JSON de la arquitectura validada
 * @returns {Promise<string|null>} - El código D2 crudo
 */
export async function generateD2Diagram(chatRef, infraNodes) {
    if (!chatRef || !infraNodes || infraNodes.length === 0) return null;

    console.log('[DiagramGenerator] 🎨 Generando código D2 a partir de la arquitectura...');
    
    const payload = `${D2_PROMPT}\n${JSON.stringify(infraNodes, null, 2)}`;

    try {
        const result = await chatRef.sendMessage(payload);
        let d2Code = result.response.text();
        
        // Cleanup: remove markdown blocks if Gemini stubbornly included them
        d2Code = d2Code.replace(/```(?:d2)?\s*/gi, '').replace(/```\s*$/g, '').trim();

        console.log('[DiagramGenerator] ✅ Código D2 generado exitosamente.');
        return d2Code;
        
    } catch (error) {
        console.error('[DiagramGenerator] ❌ Fallo al generar D2 con Gemini:', error);
        return null;
    }
}

/**
 * Llama al backend (bmind-api) para compilar la sintaxis D2 en un SVG crudo.
 * @param {string} d2Code 
 * @returns {Promise<string|null>} - Código SVG generado
 */
export async function renderD2ToSVG(d2Code) {
    if (!d2Code) return null;
    
    console.log('[DiagramGenerator] 🖼️ Compilando D2 Code a SVG vía Backend API...');
    try {
        const response = await fetch('http://localhost:3001/api/diagrams/render', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: d2Code })
        });

        if (!response.ok) {
            console.error('[DiagramGenerator] Error API D2:', await response.text());
            return null;
        }

        const svgContent = await response.text();
        console.log('[DiagramGenerator] ✅ SVG compilado correctamente.');
        return svgContent;
    } catch (error) {
        console.error('[DiagramGenerator] ❌ Fallo de RED al compilar D2:', error);
        return null;
    }
}
