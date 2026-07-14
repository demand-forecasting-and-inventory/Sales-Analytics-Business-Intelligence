/**
 * 🔍 Data Explorer Page — paginated, sortable raw data table with CSV export
 */
const ExplorerPage = {
  currentPage: 1,
  pageSize: 50,
  sortField: 'date',
  sortDir: 'desc',

  async render() {
    const container = document.getElementById('page-container');
    container.innerHTML = '<div class="page-enter"><div class="flex items-center justify-center h-64"><div class="loading-spinner"></div></div></div>';

    await this._loadData(container);
  },

  async _loadData(container) {
    if (!container) container = document.getElementById('page-container');
    const q = Sidebar.getFilterQuery();
    const data = await API.get(`/api/data?${q}&page=${this.currentPage}&pageSize=${this.pageSize}&sortField=${this.sortField}&sortDir=${this.sortDir}`);

    container.innerHTML = '<div class="page-enter">' + this._build(data) + '</div>';
  },

  _build(data) {
    const d = data || { rows: [], total: 0, page: 1, totalPages: 0 };
    const sortIcon = (field) => {
      if (this.sortField !== field) return '<span class="text-gray-600 ml-1">↕</span>';
      return this.sortDir === 'asc'
        ? '<span class="text-accent-blue ml-1">↑</span>'
        : '<span class="text-accent-blue ml-1">↓</span>';
    };

    const headers = [
      { key: 'date', label: 'Date' },
      { key: 'store_id', label: 'Store' },
      { key: 'country', label: 'Country' },
      { key: 'channel', label: 'Channel' },
      { key: 'sku_id', label: 'SKU' },
      { key: 'sku_name', label: 'Product' },
      { key: 'category', label: 'Category' },
      { key: 'units_sold', label: 'Units' },
      { key: 'list_price', label: 'Price' },
      { key: 'discount_pct', label: 'Disc %' },
      { key: 'net_sales', label: 'Net Sales' },
      { key: 'stock_on_hand', label: 'Stock' }
    ];

    const thHtml = headers.map(h =>
      `<th class="cursor-pointer hover:text-accent-blue transition" onclick="ExplorerPage.sort('${h.key}')">${h.label}${sortIcon(h.key)}</th>`
    ).join('');

    const rowsHtml = d.rows.length > 0 ? d.rows.map(r => `
      <tr>
        <td class="font-mono text-xs">${r.date || ''}</td>
        <td class="font-mono text-xs">${r.store_id || ''}</td>
        <td>${r.country || ''}</td>
        <td><span class="text-xs px-2 py-0.5 rounded-full bg-surface-600">${r.channel || ''}</span></td>
        <td class="font-mono text-xs">${r.sku_id || ''}</td>
        <td class="text-xs">${r.sku_name || ''}</td>
        <td><span class="text-xs px-2 py-0.5 rounded-full bg-surface-600 text-gray-300">${r.category || ''}</span></td>
        <td class="font-mono">${r.units_sold != null ? r.units_sold : ''}</td>
        <td class="font-mono">$${r.list_price != null ? r.list_price.toFixed(2) : ''}</td>
        <td class="font-mono">${r.discount_pct != null ? (r.discount_pct * 100).toFixed(0) + '%' : '0%'}</td>
        <td class="font-mono">$${r.net_sales != null ? r.net_sales.toFixed(2) : ''}</td>
        <td class="font-mono">${r.stock_on_hand != null ? r.stock_on_hand : ''}</td>
      </tr>
    `).join('') : '<tr><td colspan="12" class="text-center text-gray-500 py-8">No data matching current filters</td></tr>';

    // Pagination controls
    const prevDisabled = d.page <= 1 ? 'disabled' : '';
    const nextDisabled = d.page >= d.totalPages ? 'disabled' : '';

    return `
      <div class="mb-6">
        <h1 class="text-3xl font-extrabold text-white mb-1">Data Explorer</h1>
        <p class="text-gray-400 text-sm">Browse, sort, and export the underlying dataset — ${d.total.toLocaleString()} records match current filters</p>
      </div>

      <!-- Controls -->
      <div class="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div class="flex items-center gap-3">
          <span class="text-xs text-gray-500">Rows per page:</span>
          <select onchange="ExplorerPage.changePageSize(this.value)" class="select-custom text-xs w-20">
            <option value="25" ${this.pageSize === 25 ? 'selected' : ''}>25</option>
            <option value="50" ${this.pageSize === 50 ? 'selected' : ''}>50</option>
            <option value="100" ${this.pageSize === 100 ? 'selected' : ''}>100</option>
          </select>
        </div>
        <button onclick="ExplorerPage.exportCSV()" class="btn-secondary text-xs py-2">
          📥 Export Filtered Data (CSV)
        </button>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="data-table text-xs">
          <thead><tr>${thHtml}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="flex items-center justify-between mt-4">
        <div class="text-xs text-gray-500">
          Showing ${((d.page - 1) * d.pageSize) + 1}–${Math.min(d.page * d.pageSize, d.total)} of ${d.total.toLocaleString()}
        </div>
        <div class="pagination">
          <button ${prevDisabled} onclick="ExplorerPage.goToPage(1)">«</button>
          <button ${prevDisabled} onclick="ExplorerPage.goToPage(${d.page - 1})">‹</button>
          <span class="page-info">Page ${d.page} of ${d.totalPages}</span>
          <button ${nextDisabled} onclick="ExplorerPage.goToPage(${d.page + 1})">›</button>
          <button ${nextDisabled} onclick="ExplorerPage.goToPage(${d.totalPages})">»</button>
        </div>
      </div>
    `;
  },

  sort(field) {
    if (this.sortField === field) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortField = field;
      this.sortDir = 'desc';
    }
    this.currentPage = 1;
    this._loadData();
  },

  goToPage(page) {
    this.currentPage = Math.max(1, page);
    this._loadData();
  },

  changePageSize(size) {
    this.pageSize = parseInt(size);
    this.currentPage = 1;
    this._loadData();
  },

  exportCSV() {
    const q = Sidebar.getFilterQuery();
    API.download(`/api/export/csv?${q}`, 'sales_data_export.csv');
  }
};
