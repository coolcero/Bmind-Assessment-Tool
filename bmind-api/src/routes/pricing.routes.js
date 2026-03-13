const express = require('express')
const router = express.Router()
const pricingController = require('../controllers/pricing.controller')

// Main endpoint that compares all clouds for a given topology
router.post('/compare', pricingController.compareSpecs)

module.exports = router
