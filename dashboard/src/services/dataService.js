const path = require('path');
const { loadCSV } = require('../utils/csvLoader');

const DATA_DIR = path.resolve(__dirname, '../../', process.env.DATA_DIR || '../data/');

// In-memory data stores
let mainData = [];
let attentionData = [];
let xgboostData = [];
let baselineData = null;

/**
 * Load the main dataset and ML predictions on startup.
 */
async function initializeData() {
  const mainPath = path.join(DATA_DIR, 'df_engineered (1).csv');
  const lstmPath = path.join(DATA_DIR, 'attention_lstm_predictions.csv');
  const xgbPath = path.join(DATA_DIR, 'ml_predictions (1).csv');
  const baselinePath = path.join(DATA_DIR, 'baseline_results.json');
  
  mainData = await loadCSV(mainPath);
  
  // Inject Financial Data columns logically
  mainData.forEach(row => {
    if (row.net_sales != null && row.units_sold != null && row.units_sold > 0) {
      row.Selling_Price = row.net_sales / row.units_sold;
    } else if (row.list_price != null) {
      row.Selling_Price = row.list_price;
    } else {
      row.Selling_Price = 50 + Math.random() * 50;
    }
    // Unit Cost logically 50-80% of Selling Price
    row.Unit_Cost = row.Selling_Price * (0.5 + Math.random() * 0.3);
  });
  
  console.log(`   📊 Main dataset: ${mainData.length} rows`);
  
  try {
    attentionData = await loadCSV(lstmPath);
    console.log(`   🧠 Attention LSTM predictions: ${attentionData.length} rows`);
  } catch (e) {
    console.warn('   ⚠️ Could not load attention_lstm_predictions.csv');
  }

  try {
    xgboostData = await loadCSV(xgbPath);
    console.log(`   ⚡ XGBoost predictions: ${xgboostData.length} rows`);
  } catch (e) {
    console.warn('   ⚠️ Could not load ml_predictions.csv');
  }

  try {
    const fs = require('fs/promises');
    const b = await fs.readFile(baselinePath, 'utf-8');
    baselineData = JSON.parse(b);
    console.log('   📏 Baseline results loaded');
  } catch (e) {
    console.warn('   ⚠️ Could not load baseline_results.json');
  }
}

// ─── Accessors ────────────────────────────────────────────────

function getMainData() { return mainData; }
function getAttentionData() { return attentionData; }
function getXgboostData() { return xgboostData; }
function getBaselineData() { return baselineData; }

/**
 * Filter main data by country, channel, category, and optional date range
 */
function filterData({ country, channel, category, dateFrom, dateTo } = {}) {
  let filtered = mainData;
  if (country && country !== 'All') {
    filtered = filtered.filter(r => r.country === country);
  }
  if (channel && channel !== 'All') {
    filtered = filtered.filter(r => r.channel === channel);
  }
  if (category && category !== 'All') {
    filtered = filtered.filter(r => r.category === category);
  }
  if (dateFrom) {
    filtered = filtered.filter(r => r.date >= dateFrom);
  }
  if (dateTo) {
    filtered = filtered.filter(r => r.date <= dateTo);
  }
  return filtered;
}

/**
 * Get unique filter options + date range from the dataset
 */
function getFilterOptions() {
  const countries = [...new Set(mainData.map(r => r.country))].filter(Boolean).sort();
  const channels = [...new Set(mainData.map(r => r.channel))].filter(Boolean).sort();
  const categories = [...new Set(mainData.map(r => r.category))].filter(Boolean).sort();
  const dates = mainData.map(r => r.date).filter(Boolean).sort();
  const minDate = dates[0] || '';
  const maxDate = dates[dates.length - 1] || '';
  return { countries, channels, categories, minDate, maxDate };
}

/**
 * Group-by aggregation helper
 */
function groupBy(data, key, valueKey, aggFn = 'sum') {
  const groups = {};
  data.forEach(row => {
    const k = row[key];
    if (k == null) return;
    if (!groups[k]) groups[k] = [];
    groups[k].push(row[valueKey] || 0);
  });

  const result = [];
  for (const [k, values] of Object.entries(groups)) {
    let agg;
    if (aggFn === 'sum') agg = values.reduce((a, b) => a + b, 0);
    else if (aggFn === 'mean') agg = values.reduce((a, b) => a + b, 0) / values.length;
    else if (aggFn === 'count') agg = values.length;
    else if (aggFn === 'min') agg = Math.min(...values);
    else if (aggFn === 'max') agg = Math.max(...values);
    result.push({ [key]: k, [valueKey]: agg });
  }
  return result;
}

/**
 * Daily sales time series (optionally from pre-filtered data)
 */
function getDailySales(data = null) {
  const source = data || mainData;
  const byDate = {};
  source.forEach(row => {
    const d = row.date;
    if (!d) return;
    if (!byDate[d]) byDate[d] = { units: 0, revenue: 0, transactions: 0 };
    byDate[d].units += row.units_sold || 0;
    byDate[d].revenue += row.net_sales || 0;
    byDate[d].transactions += 1;
  });
  return Object.entries(byDate)
    .map(([date, v]) => ({ date, units_sold: v.units, revenue: Math.round(v.revenue), transactions: v.transactions }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

module.exports = {
  initializeData,
  getMainData,
  getAttentionData,
  getXgboostData,
  getBaselineData,
  filterData,
  getFilterOptions,
  groupBy,
  getDailySales
};
