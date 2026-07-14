/**
 * Utility to export an array of JSON objects to a CSV file and trigger a download.
 * @param {Array} dataArray - The array of objects to export.
 * @param {string} filename - The name of the file to download.
 */
function exportToCSV(dataArray, filename = 'export.csv') {
  if (!dataArray || !dataArray.length) {
    console.warn('No data to export to CSV.');
    return;
  }

  // Get headers from the first object
  const headers = Object.keys(dataArray[0]);

  // Map each object to a CSV string row
  const csvRows = dataArray.map(row => {
    return headers.map(header => {
      let cell = row[header];
      // Handle null/undefined
      if (cell === null || cell === undefined) {
        cell = '';
      }
      // Escape quotes and wrap in quotes if it contains comma, newline or quotes
      let cellString = String(cell);
      if (cellString.includes(',') || cellString.includes('"') || cellString.includes('\n')) {
        cellString = '"' + cellString.replace(/"/g, '""') + '"';
      }
      return cellString;
    }).join(',');
  });

  // Combine headers and rows
  const csvString = [headers.join(','), ...csvRows].join('\n');

  // Create a Blob and trigger download
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
