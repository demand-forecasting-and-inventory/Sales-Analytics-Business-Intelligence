const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const llmController = require('../controllers/llmController');

// ═══════════════════════════════════════════════════════════════
// OVERVIEW (Dashboard)
// ═══════════════════════════════════════════════════════════════

router.get('/overview/kpis', analyticsController.getOverviewKPIs);
router.get('/overview/daily-sales', analyticsController.getOverviewDailySales);

// ═══════════════════════════════════════════════════════════════
// FILTERS
// ═══════════════════════════════════════════════════════════════

router.get('/filters', analyticsController.getFilters);

// ═══════════════════════════════════════════════════════════════
// MARKET BREAKDOWN
// ═══════════════════════════════════════════════════════════════

router.get('/market-breakdown', analyticsController.getMarketBreakdown);

// ═══════════════════════════════════════════════════════════════
// SEASONALITY
// ═══════════════════════════════════════════════════════════════

router.get('/seasonality', analyticsController.getSeasonality);

// ═══════════════════════════════════════════════════════════════
// PROMOTIONS
// ═══════════════════════════════════════════════════════════════

router.get('/promo-impact', analyticsController.getPromoImpact);

// ═══════════════════════════════════════════════════════════════
// TOP SKUS
// ═══════════════════════════════════════════════════════════════

router.get('/top-skus', analyticsController.getTopSkus);

// ═══════════════════════════════════════════════════════════════
// PRICE DISTRIBUTION
// ═══════════════════════════════════════════════════════════════

router.get('/price-distribution', analyticsController.getPriceDistribution);

// ═══════════════════════════════════════════════════════════════
// DATA EXPLORER (paginated raw data)
// ═══════════════════════════════════════════════════════════════

router.get('/data', analyticsController.getData);

// ═══════════════════════════════════════════════════════════════
// EXPORT CSV
// ═══════════════════════════════════════════════════════════════

router.get('/export/csv', analyticsController.exportCsv);

// ═══════════════════════════════════════════════════════════════
// MACHINE LEARNING & AI
// ═══════════════════════════════════════════════════════════════

router.get('/model/comparison', analyticsController.getModelComparison);
router.get('/forecast', analyticsController.getForecast);

router.get('/llm/briefing', llmController.getProactiveBriefing);
router.post('/llm/chat', llmController.chat);
router.post('/llm/upload', express.text({ type: 'text/csv', limit: '50mb' }), llmController.uploadCsv);

module.exports = router;
