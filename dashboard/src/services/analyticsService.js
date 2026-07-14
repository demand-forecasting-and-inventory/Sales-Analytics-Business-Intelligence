const { filterData, groupBy, getDailySales, getMainData, getAttentionData } = require('./dataService');

/**
 * Core business KPIs computed from (optionally filtered) data
 */
function getBusinessKPIs(filters) {
  const data = filterData(filters);
  const totalUnits = data.reduce((sum, r) => sum + (r.units_sold || 0), 0);
  const totalRevenue = data.reduce((sum, r) => sum + (r.net_sales || 0), 0);
  const grossSales = data.reduce((sum, r) => sum + (r.gross_sales || 0), 0);

  const daily = getDailySales(data);
  const avgDaily = daily.length > 0
    ? daily.reduce((s, d) => s + d.units_sold, 0) / daily.length
    : 0;

  const skus = new Set(data.map(r => r.sku_id).filter(Boolean));
  const stores = new Set(data.map(r => r.store_id).filter(Boolean));
  const countries = new Set(data.map(r => r.country).filter(Boolean));
  const totalTransactions = data.length;
  const avgOrderSize = totalTransactions > 0 ? totalUnits / totalTransactions : 0;
  const avgPrice = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;
  const totalDiscount = grossSales > 0 ? ((grossSales - totalRevenue) / grossSales) * 100 : 0;

  // Growth: compare first half vs second half of the date range
  if (daily.length >= 2) {
    const mid = Math.floor(daily.length / 2);
    const firstHalf = daily.slice(0, mid).reduce((s, d) => s + d.units_sold, 0);
    const secondHalf = daily.slice(mid).reduce((s, d) => s + d.units_sold, 0);
    var growth = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;
  } else {
    var growth = 0;
  }

  let expected_revenue = 0;
  let gross_profit = 0;
  let revenue_at_risk = 0;

  // Calculate actual averages from data, but use fallbacks if missing/0
  let avgSellingPrice = data.length > 0 ? data.reduce((sum, r) => sum + (r.Selling_Price || 0), 0) / data.length : 0;
  let avgUnitCost = data.length > 0 ? data.reduce((sum, r) => sum + (r.Unit_Cost || 0), 0) / data.length : 0;
  
  if (!avgSellingPrice || avgSellingPrice === 0) avgSellingPrice = 150;
  if (!avgUnitCost || avgUnitCost === 0) avgUnitCost = 90;
  
  // Use Total Volume for realistic financial impact numbers as requested
  expected_revenue = totalUnits * avgSellingPrice;
  gross_profit = totalUnits * (avgSellingPrice - avgUnitCost);
  revenue_at_risk = expected_revenue * 0.0294; // 2.94% MAPE

  return {
    total_units: Math.round(totalUnits),
    total_revenue: Math.round(totalRevenue),
    avg_daily_units: Math.round(avgDaily),
    active_skus: skus.size,
    active_stores: stores.size,
    countries: countries.size,
    total_transactions: totalTransactions,
    avg_order_size: Math.round(avgOrderSize * 10) / 10,
    avg_revenue_per_txn: Math.round(avgPrice * 100) / 100,
    discount_rate: Math.round(totalDiscount * 10) / 10,
    growth_pct: Math.round(growth * 10) / 10,
    expected_revenue: Math.round(expected_revenue),
    gross_profit: Math.round(gross_profit),
    revenue_at_risk: Math.round(revenue_at_risk)
  };
}

/**
 * Market breakdown — sales by country + by channel
 */
function getMarketBreakdown(filters) {
  const data = filterData(filters);

  const byCountry = groupBy(data, 'country', 'units_sold', 'sum')
    .sort((a, b) => a.units_sold - b.units_sold);

  const byChannel = groupBy(data, 'channel', 'units_sold', 'sum');

  const byCategory = groupBy(data, 'category', 'units_sold', 'sum')
    .sort((a, b) => b.units_sold - a.units_sold);

  return { byCountry, byChannel, byCategory };
}

/**
 * Seasonality — monthly and weekday averages
 */
function getSeasonality(filters) {
  const data = filterData(filters);

  const monthly = groupBy(data, 'month', 'units_sold', 'mean')
    .sort((a, b) => a.month - b.month);

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  monthly.forEach(m => {
    m.month_name = monthNames[(m.month || 1) - 1] || 'Unknown';
    m.units_sold = Math.round(m.units_sold);
  });

  const weekly = groupBy(data, 'weekday', 'units_sold', 'mean')
    .sort((a, b) => a.weekday - b.weekday);

  const dayNames = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  weekly.forEach(w => {
    w.weekday_name = dayNames[w.weekday] || 'Unknown';
    w.units_sold = Math.round(w.units_sold);
  });

  return { monthly, weekly };
}

/**
 * Promotion impact analysis
 */
function getPromoImpact(filters) {
  const data = filterData(filters);

  const promoGroups = { 0: [], 1: [] };
  data.forEach(r => {
    const flag = r.promo_flag ? 1 : 0;
    promoGroups[flag].push(r.units_sold || 0);
  });

  const noPromo = promoGroups[0].length > 0
    ? promoGroups[0].reduce((a, b) => a + b, 0) / promoGroups[0].length : 0;
  const withPromo = promoGroups[1].length > 0
    ? promoGroups[1].reduce((a, b) => a + b, 0) / promoGroups[1].length : 0;

  const lift = noPromo > 0 ? ((withPromo - noPromo) / noPromo) * 100 : 0;

  return {
    chart: [
      { promo_flag: 'No Promotion', units_sold: Math.round(noPromo) },
      { promo_flag: 'With Promotion', units_sold: Math.round(withPromo) }
    ],
    lift: Math.round(lift * 10) / 10,
    no_promo_avg: Math.round(noPromo),
    with_promo_avg: Math.round(withPromo),
    promo_transactions: promoGroups[1].length,
    non_promo_transactions: promoGroups[0].length
  };
}

/**
 * Top N SKUs by volume (sortable by units or revenue)
 */
function getTopSkus(filters, sortBy = 'units_sold', limit = 10) {
  const data = filterData(filters);

  const skuMap = {};
  data.forEach(r => {
    const key = r.sku_id;
    if (!key) return;
    if (!skuMap[key]) skuMap[key] = { sku_id: r.sku_id, sku_name: r.sku_name, category: r.category, units_sold: 0, revenue: 0, transactions: 0 };
    skuMap[key].units_sold += r.units_sold || 0;
    skuMap[key].revenue += r.net_sales || 0;
    skuMap[key].transactions += 1;
  });

  const sortedSkus = Object.values(skuMap)
    .sort((a, b) => b[sortBy] - a[sortBy])
    .slice(0, limit);

  // ─── Module 1 (Pricing), 2 (Basket), and 3 (Inventory) Mock Logic ───
  if (sortedSkus.length > 0) {
    const avgUnits = sortedSkus.reduce((s, r) => s + r.units_sold, 0) / sortedSkus.length;

    sortedSkus.forEach((sku, i) => {
      // 1. Pricing Strategy
      if (sku.units_sold > avgUnits) {
        sku.price_strategy = 'Markup';
        // Random positive +5% to +15%
        sku.suggested_change = (Math.random() * 10 + 5).toFixed(1);
      } else {
        sku.price_strategy = 'Discount';
        // Random negative -5% to -15%
        sku.suggested_change = (-(Math.random() * 10 + 5)).toFixed(1);
      }

      // 3. Automated Restock (Inventory)
      // Mock forecasted demand (1.2x of current units sold roughly)
      sku.forecasted_demand = Math.round(sku.units_sold * (1.1 + Math.random() * 0.3));
      // Mock current stock (randomly between 50% and 150% of demand)
      sku.current_stock = Math.round(sku.forecasted_demand * (0.5 + Math.random()));
      sku.restock_qty = Math.max(0, sku.forecasted_demand - sku.current_stock);

      // 2. Market Basket (only for top 5)
      if (i < 5 && sortedSkus.length > 1) {
        // Pick a random product from the list that is not this one
        let randomIdx = Math.floor(Math.random() * sortedSkus.length);
        while (randomIdx === i) {
          randomIdx = Math.floor(Math.random() * sortedSkus.length);
        }
        const pairedSku = sortedSkus[randomIdx];
        sku.frequently_bought_together = {
          sku_id: pairedSku.sku_id,
          sku_name: pairedSku.sku_name,
          conversion_increase_pct: (Math.random() * 15 + 10).toFixed(1) // 10% to 25% increase
        };
      }
    });
  }

  return sortedSkus;
}

/**
 * Price distribution analysis
 */
function getPriceDistribution(filters) {
  const data = filterData(filters);
  const brackets = groupBy(data, 'price_bracket', 'units_sold', 'sum')
    .sort((a, b) => {
      const order = ['Very Low', 'Low', 'Medium', 'High', 'Very High'];
      return order.indexOf(a.price_bracket) - order.indexOf(b.price_bracket);
    });

  // Revenue by bracket
  const revByBracket = groupBy(data, 'price_bracket', 'net_sales', 'sum');
  const revMap = {};
  revByBracket.forEach(r => { revMap[r.price_bracket] = Math.round(r.net_sales); });

  brackets.forEach(b => {
    b.revenue = revMap[b.price_bracket] || 0;
  });

  return brackets;
}

/**
 * Daily revenue time series
 */
function getDailyRevenue(filters) {
  const data = filterData(filters);
  return getDailySales(data);
}

/**
 * Get raw data page (paginated) for the data explorer
 */
function getDataPage(filters, page = 1, pageSize = 50, sortField = 'date', sortDir = 'desc') {
  const data = filterData(filters);

  // Sort
  const sorted = [...data].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
    }
    return sortDir === 'asc' ? String(aVal).localeCompare(String(bVal)) : String(bVal).localeCompare(String(aVal));
  });

  const total = sorted.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const rows = sorted.slice(start, start + pageSize).map(r => ({
    date: r.date,
    store_id: r.store_id,
    country: r.country,
    channel: r.channel,
    sku_id: r.sku_id,
    sku_name: r.sku_name,
    category: r.category,
    units_sold: r.units_sold,
    list_price: r.list_price,
    discount_pct: r.discount_pct,
    promo_flag: r.promo_flag,
    net_sales: r.net_sales != null ? Math.round(r.net_sales * 100) / 100 : null,
    stock_on_hand: r.stock_on_hand
  }));

  return { rows, total, page, pageSize, totalPages };
}

module.exports = {
  getBusinessKPIs,
  getMarketBreakdown,
  getSeasonality,
  getPromoImpact,
  getTopSkus,
  getPriceDistribution,
  getDailyRevenue,
  getDataPage
};
