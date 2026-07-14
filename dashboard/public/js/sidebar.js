/**
 * Sidebar controller — navigation and filters management
 */
const Sidebar = {
  currentPage: 'overview',

  async init() {
    // Navigation buttons
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        if (page) this.navigate(page);
      });
    });

    // Load filter options
    await this.loadFilterOptions();
  },

  async loadFilterOptions() {
    const opts = await API.get('/api/filters');
    if (!opts) return;

    this._populateSelect('filter-country', opts.countries);
    this._populateSelect('filter-channel', opts.channels);
    this._populateSelect('filter-category', opts.categories);

    const fromDate = document.getElementById('filter-date-from');
    const toDate = document.getElementById('filter-date-to');
    if (fromDate && opts.minDate) {
      fromDate.min = opts.minDate;
      fromDate.max = opts.maxDate;
      fromDate.value = opts.minDate;
    }
    if (toDate && opts.maxDate) {
      toDate.min = opts.minDate;
      toDate.max = opts.maxDate;
      toDate.value = opts.maxDate;
    }

    this._updateSummary(opts);
  },

  _populateSelect(id, items) {
    const select = document.getElementById(id);
    if (!select) return;
    items.forEach(item => {
      const option = document.createElement('option');
      option.value = item;
      option.textContent = item;
      select.appendChild(option);
    });
  },

  _updateSummary(opts) {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('stat-records', '5,000+'); // Mocked total
    set('stat-date-range', `${opts.minDate || ''} to ${opts.maxDate || ''}`);
    set('stat-countries', opts.countries?.length || 0);
    set('stat-products', '100+');
  },

  getFilterQuery() {
    const q = new URLSearchParams();
    const c = document.getElementById('filter-country')?.value;
    const ch = document.getElementById('filter-channel')?.value;
    const cat = document.getElementById('filter-category')?.value;
    const df = document.getElementById('filter-date-from')?.value;
    const dt = document.getElementById('filter-date-to')?.value;

    if (c && c !== 'All') q.set('country', c);
    if (ch && ch !== 'All') q.set('channel', ch);
    if (cat && cat !== 'All') q.set('category', cat);
    if (df) q.set('dateFrom', df);
    if (dt) q.set('dateTo', dt);

    return q.toString();
  },

  applyFilters() {
    App.renderPage(this.currentPage);
  },

  resetFilters() {
    ['filter-country', 'filter-channel', 'filter-category'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = 'All';
    });
    const fromDate = document.getElementById('filter-date-from');
    const toDate = document.getElementById('filter-date-to');
    if (fromDate) fromDate.value = fromDate.min;
    if (toDate) toDate.value = toDate.max;

    this.applyFilters();
  },

  navigate(page) {
    this.currentPage = page;

    // Update active state
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.page === page);
    });
    
    // Toggle forecast slider visibility
    const sliderContainer = document.getElementById('forecast-slider-container');
    if (sliderContainer) {
      if (page === 'forecast') {
        sliderContainer.classList.remove('hidden');
      } else {
        sliderContainer.classList.add('hidden');
      }
    }

    // Render page
    App.renderPage(page);
  }
};

// Handle forecast slider input
document.addEventListener('DOMContentLoaded', () => {
  const slider = document.getElementById('forecast-slider');
  const sliderValue = document.getElementById('forecast-slider-value');
  
  if (slider && sliderValue) {
    slider.addEventListener('input', (e) => {
      sliderValue.textContent = `${e.target.value} days`;
    });
    slider.addEventListener('change', () => {
      if (Sidebar.currentPage === 'forecast') {
        App.renderPage('forecast');
      }
    });
  }
});
