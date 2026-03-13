const express = require('express');
const router = express.Router();
const { renderD2ToSVG } = require('../services/d2.service');

// POST /api/diagrams/render
router.post('/render', async (req, res) => {
    try {
        const { code } = req.body;
        
        if (!code) {
           return res.status(400).json({ error: "Missing 'code' parameter." });
        }

        const svgContent = await renderD2ToSVG(code);
        
        res.setHeader('Content-Type', 'image/svg+xml');
        res.send(svgContent);

    } catch (error) {
        console.error("[D2 Route Error]", error);
        res.status(500).json({ 
            error: "Failed to render diagram", 
            details: typeof error === 'string' ? error : error.message 
        });
    }
});

module.exports = router;
