const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

/**
 * Parse a CSV file into an array of objects.
 * Numeric-looking values are automatically converted to numbers.
 */
function loadCSV(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    const fullPath = path.resolve(filePath);

    if (!fs.existsSync(fullPath)) {
      return reject(new Error(`CSV not found: ${fullPath}`));
    }

    fs.createReadStream(fullPath)
      .pipe(csv())
      .on('data', (row) => {
        // Auto-convert numeric strings
        const parsed = {};
        for (const [key, value] of Object.entries(row)) {
          const trimmed = value.trim();
          if (trimmed === '') {
            parsed[key] = null;
          } else if (!isNaN(trimmed) && trimmed !== '') {
            parsed[key] = parseFloat(trimmed);
          } else {
            parsed[key] = trimmed;
          }
        }
        rows.push(parsed);
      })
      .on('end', () => resolve(rows))
      .on('error', reject);
  });
}

module.exports = { loadCSV };
