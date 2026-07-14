const { getFilterOptions, getDailySales, getMainData, filterData } = require('../services/dataService');
const {
  getBusinessKPIs, getMarketBreakdown, getSeasonality,
  getPromoImpact, getTopSkus, getPriceDistribution,
  getDailyRevenue, getDataPage
} = require('../services/analyticsService');
const { getModelComparison, getForecast } = require('../services/forecastService');

// ─── Helper: extract standard filters from query params ──────
function extractFilters(query) {
  return {
    country: query.country,
    channel: query.channel,
    category: query.category,
    dateFrom: query.dateFrom,
    dateTo: query.dateTo
  };
}

class AnalyticsController {
  getOverviewKPIs(req, res) {
    res.json(getBusinessKPIs(extractFilters(req.query)));
  }

  getOverviewDailySales(req, res) {
    const data = filterData(extractFilters(req.query));
    res.json(getDailySales(data));
  }

  getFilters(req, res) {
    res.json(getFilterOptions());
  }

  getMarketBreakdown(req, res) {
    res.json(getMarketBreakdown(extractFilters(req.query)));
  }

  getSeasonality(req, res) {
    res.json(getSeasonality(extractFilters(req.query)));
  }

  getPromoImpact(req, res) {
    res.json(getPromoImpact(extractFilters(req.query)));
  }

  getTopSkus(req, res) {
    const sortBy = req.query.sortBy || 'units_sold';
    const limit = parseInt(req.query.limit) || 10;
    res.json(getTopSkus(extractFilters(req.query), sortBy, limit));
  }

  getPriceDistribution(req, res) {
    res.json(getPriceDistribution(extractFilters(req.query)));
  }

  getData(req, res) {
    const page = parseInt(req.query.page) || 1;
    const pageSize = Math.min(parseInt(req.query.pageSize) || 50, 200);
    const sortField = req.query.sortField || 'date';
    const sortDir = req.query.sortDir || 'desc';
    res.json(getDataPage(extractFilters(req.query), page, pageSize, sortField, sortDir));
  }

  exportCsv(req, res) {
    const data = filterData(extractFilters(req.query));
    const dailyMap = {};
    data.forEach(r => {
      const d = r.date;
      if (!d) return;
      if (!dailyMap[d]) dailyMap[d] = { units: 0, revenue: 0 };
      dailyMap[d].units += r.units_sold || 0;
      dailyMap[d].revenue += r.net_sales || 0;
    });

    let csv = 'date,units_sold,revenue\n';
    Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([date, v]) => {
        csv += `${date},${v.units},${Math.round(v.revenue)}\n`;
      });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=sales_data_export.csv');
    res.send(csv);
  }

  getModelComparison(req, res) {
    res.json(getModelComparison());
  }

  getForecast(req, res) {
    const days = parseInt(req.query.days) || 7;
    res.json(getForecast(days));
  }
}

module.exports = new AnalyticsController();
