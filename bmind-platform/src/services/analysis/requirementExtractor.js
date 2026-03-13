// =============================================================================
// requirementExtractor.js — Rule-Based Requirement Extraction (Zero LLM)
// =============================================================================

/**
 * Extracts technical variables using regex patterns.
 * This is 100% deterministic to save tokens and latency.
 * 
 * @param {string} userMessage - The message original del cliente
 * @returns {object} - JSON con los requerimientos extraídos
 */
export async function extractRequirements(_chatRef, userMessage) {
    if (!userMessage) return null;

    console.log('[RequirementExtractor] 🔍 rule-based extraction...');
    const lowerQuery = userMessage.toLowerCase();

    // 1. Concurrent Users
    let concurrentUsers = "Desconocido";
    const userMatch = userMessage.match(/(\d+(?:[.,]\d+)?)\s*k?\s*(?:usuarios|users|concurrentes)/i);
    if (userMatch) {
        let val = parseFloat(userMatch[1].replace(',', ''));
        if (userMatch[0].toLowerCase().includes('k')) val *= 1000;
        concurrentUsers = Math.round(val);
    }

    // 2. Traffic Pattern
    let traffic = "Desconocido";
    if (/pico|estacional|temporada|matrícula|venta/i.test(lowerQuery)) traffic = "Picos";
    else if (/constante|estable|plano/i.test(lowerQuery)) traffic = "Estable";
    else if (/alto|mucho|masivo/i.test(lowerQuery)) traffic = "Alto";

    // 3. Region
    let region = "Desconocido";
    if (/colombia|bogota|medellin/i.test(lowerQuery)) region = "Colombia";
    else if (/chile|santiago/i.test(lowerQuery)) region = "Chile";
    else if (/us-ashburn|ashburn|virginia/i.test(lowerQuery)) region = "us-ashburn-1";
    else if (/us-phoenix|phoenix|arizona/i.test(lowerQuery)) region = "us-phoenix-1";
    else if (/brazil|sao paulo|saopaulo/i.test(lowerQuery)) region = "sa-saopaulo-1";

    // 4. Availability
    let availability = "Desconocido";
    if (/alta disponibilidad|ha|redundante|multi.?region/i.test(lowerQuery)) availability = "HA";
    else if (/single|instancia única|simple/i.test(lowerQuery)) availability = "Single";

    const extractedData = {
        traffic,
        concurrent_users: concurrentUsers,
        data_size: "Desconocido", // Basic regex doesn't handle size well, keeping default
        latency: "Desconocido",
        region,
        availability
    };

    console.log('[RequirementExtractor] ✅ regex extraction results:', extractedData);
    return extractedData;
}
