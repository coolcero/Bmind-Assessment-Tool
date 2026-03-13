require('dotenv').config()
const express = require('express')
const cors = require('cors')

const app = express()
app.use(cors())
app.use(express.json())

const PORT = process.env.PORT || 3001

const pricingRoutes = require('./src/routes/pricing.routes')
const diagramsRoutes = require('./src/routes/diagrams.routes')

app.use('/api/pricing', pricingRoutes)
app.use('/api/diagrams', diagramsRoutes)

app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Bmind Pricing API running.' })
})

app.listen(PORT, () => {
    console.log(`[Bmind API] Server listening on port ${PORT}`)
})
