require('dotenv').config();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

/**
 * Recibe un script en sintaxis D2, crea un archivo temporal, 
 * ejecuta la compilación mediante el CLI oficial de 'd2' 
 * y devuelve el SVG resultante crudo.
 * 
 * Requiere que `d2` esté instalado en la máquina (PATH).
 * @param {string} d2Code 
 * @returns {Promise<string>} - SVG Content
 */
async function renderD2ToSVG(d2Code) {
    if (!d2Code || typeof d2Code !== 'string') {
        throw new Error("D2 Code is missing or invalid");
    }

    return new Promise((resolve, reject) => {
        const uniqueId = crypto.randomBytes(8).toString('hex');
        const tmpDir = os.tmpdir();
        
        const inputFile = path.join(tmpDir, `bmind_d2_${uniqueId}.d2`);
        const outputFile = path.join(tmpDir, `bmind_d2_${uniqueId}.svg`);

        // 1. Write the declarative code to a file
        fs.writeFile(inputFile, d2Code, 'utf8', (err) => {
            if (err) return reject(`Failed to write temp D2 file: ${err.message}`);

            const cmd = `d2 --theme=200 --pad=20 "${inputFile}" "${outputFile}"`;

            // 2. Execute the d2 binary
            exec(cmd, (execError, stdout, stderr) => {
                if (execError) {
                    console.error('[D2 Compiler] Execution Error:', execError.message);
                    console.error('[D2 Compiler] Stderr:', stderr);
                    
                    // Cleanup input
                    fs.unlink(inputFile, () => {});
                    
                    return reject(`Failed to compile D2 diagram. Ensure 'd2' CLI is installed and in PATH.\nCLI Output: ${stderr}`);
                }

                // 3. Read the output SVG
                fs.readFile(outputFile, 'utf8', (readErr, svgData) => {
                    // 4. Cleanup temp files immediately
                    fs.unlink(inputFile, () => {});
                    fs.unlink(outputFile, () => {});

                    if (readErr) {
                        return reject(`Failed to read generated SVG file: ${readErr.message}`);
                    }

                    resolve(svgData);
                });
            });
        });
    });
}

module.exports = {
    renderD2ToSVG
};
