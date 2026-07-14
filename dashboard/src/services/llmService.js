const { getBusinessKPIs, getTopSkus } = require('./analyticsService');
const { getModelComparison } = require('./forecastService');
const sqlite3 = require('sqlite3').verbose();
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class GroqService {
  constructor() {
    this.apiKey = process.env.GROQ_API_KEY;
    this.apiUrl = 'https://api.groq.com/openai/v1/chat/completions';
    this.customContext = null; // Holds the uploaded CSV schema
    this.db = new sqlite3.Database(':memory:');
  }

  /**
   * Helper to execute SQL queries as a Promise
   */
  _query(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  /**
   * Helper to execute SQL commands without returning rows
   */
  _run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(this);
      });
    });
  }

  async analyzeCSV(csvText) {
    try {
      const lines = csvText.split('\n').filter(l => l.trim().length > 0);
      if (lines.length === 0) throw new Error('Empty CSV');

      const headers = lines[0].split(',').map(h => h.trim().replace(/[^a-zA-Z0-9_]/g, '_'));
      
      // Infer types from the first data row
      const firstRow = lines[1] ? lines[1].split(',').map(v => v.trim()) : [];
      const types = headers.map((_, i) => {
        const val = firstRow[i];
        if (!val) return 'TEXT';
        if (!isNaN(val) && val.includes('.')) return 'REAL';
        if (!isNaN(val)) return 'INTEGER';
        return 'TEXT';
      });

      // Drop existing and create new table
      await this._run(`DROP TABLE IF EXISTS dataset`);
      const createCols = headers.map((h, i) => `${h} ${types[i]}`).join(', ');
      await this._run(`CREATE TABLE dataset (${createCols})`);

      // Bulk Insert
      await this._run('BEGIN TRANSACTION');
      const stmt = this.db.prepare(`INSERT INTO dataset VALUES (${headers.map(() => '?').join(',')})`);
      
      let inserted = 0;
      for (let i = 1; i < lines.length; i++) {
        const row = lines[i].split(',').map(v => v.trim());
        if (row.length === headers.length) {
          stmt.run(row);
          inserted++;
        }
      }
      
      stmt.finalize();
      await this._run('COMMIT');

      // Store schema for the LLM
      this.customContext = `
Table Name: dataset
Columns: 
${headers.map((h, i) => `- ${h} (${types[i]})`).join('\n')}
Total Rows: ${inserted}
      `;

      return { success: true, columns: headers.length, rows: inserted };
    } catch (err) {
      console.error('CSV Parse/SQL Error:', err);
      // Ensure transaction is rolled back if failed
      try { await this._run('ROLLBACK'); } catch(e){}
      return { success: false, error: err.message };
    }
  }

  async generateProactiveBriefing() {
    const kpis = getBusinessKPIs({});
    const context = `
SYSTEM CONTEXT:
You are an advanced AI Data Analyst for a retail company.
Current Business KPIs:
Total Revenue: $${kpis.total_revenue}
Total Units Sold: ${kpis.total_units}
Avg Daily Units: ${kpis.avg_daily_units}
Growth: ${kpis.growth_pct}%
Expected Revenue: $${kpis.expected_revenue}
Revenue at Risk: $${kpis.revenue_at_risk}

Please provide a short, 2-sentence business briefing summarizing these live KPIs. Include a financial insight mentioning the projected revenue and the revenue at risk due to market volatility. Keep it professional, proactive, and action-oriented. Do not include any formatting, just plain text.
    `;

    const messages = [{ role: 'system', content: context }];

    if (!this.apiKey || this.apiKey === 'your_groq_api_key_here') {
      return `Proactive Briefing: Projected revenue is $${(kpis.expected_revenue||0).toLocaleString()}, but keep an eye on the $${(kpis.revenue_at_risk||0).toLocaleString()} revenue at risk due to market volatility.`;
    }

    return this._callGroq(messages);
  }

  async generateResponse(message, history = []) {
    // Check if we have custom CSV data uploaded for Text-to-SQL
    if (this.customContext) {
      return this._handleTextToSql(message, history);
    }

    // Standard BI Context (Fallback)
    const kpis = getBusinessKPIs({});
    const models = getModelComparison();
    const topSkus = getTopSkus({}, 'revenue', 5);

    const context = `
SYSTEM CONTEXT:
You are an advanced AI Data Analyst for a retail company. You have access to real-time sales data and machine learning predictions.
Use the following context to answer the user's questions:

--- BI KPIs ---
Total Revenue: $${kpis.total_revenue}
Expected Revenue: $${kpis.expected_revenue}
Gross Profit: $${kpis.gross_profit}
Revenue at Risk (RaR): $${kpis.revenue_at_risk}
Total Units Sold: ${kpis.total_units}
Avg Daily Units: ${kpis.avg_daily_units}
Active SKUs: ${kpis.active_skus}
Growth: ${kpis.growth_pct}%

--- FINANCIAL METRICS CONTEXT ---
The dataset includes 'Selling_Price' and 'Unit_Cost' columns.
Revenue is calculated as (Units * Selling_Price).
Profit is calculated as (Units * (Selling_Price - Unit_Cost)).

--- Machine Learning Models ---
LSTM Model (Attention):
- MAPE: ${models.metrics.lstm.mape}%
- Accuracy: ${models.metrics.lstm.accuracy}%

XGBoost Baseline:
- MAPE: ${models.metrics.xgboost.mape}%
- Accuracy: ${models.metrics.xgboost.accuracy}%
    `;

    const messages = [{ role: 'system', content: context }, ...history, { role: 'user', content: message }];

    if (!this.apiKey || this.apiKey === 'your_groq_api_key_here') {
      return this._mockResponse(message);
    }

    const tools = [
      {
        type: 'function',
        function: {
          name: 'draft_restock_email',
          description: 'Drafts an HTML email to suppliers for restocking a product.',
          parameters: {
            type: 'object',
            properties: {
              sku_name: { type: 'string', description: 'Name of the SKU to restock' },
              current_stock: { type: 'integer', description: 'Current stock amount' },
              predicted_stockout_days: { type: 'integer', description: 'Days until stockout' }
            },
            required: ['sku_name', 'current_stock', 'predicted_stockout_days']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'generate_action_report',
          description: 'Generates an action report for management based on an insight.',
          parameters: {
            type: 'object',
            properties: {
              insight_summary: { type: 'string', description: 'Summary of the insight' },
              priority_level: { type: 'string', enum: ['Low', 'Medium', 'High', 'Critical'], description: 'Priority level of the report' }
            },
            required: ['insight_summary', 'priority_level']
          }
        }
      },
      {
        type: 'function',
        function: {
          name: 'export_pdf_report',
          description: 'Generates and exports a styled PDF report for management.',
          parameters: {
            type: 'object',
            properties: {
              report_title: { type: 'string', description: 'Title of the report' },
              data_summary: { type: 'string', description: 'Summary of the data and insights to include in the report' }
            },
            required: ['report_title', 'data_summary']
          }
        }
      }
    ];

    return this._callGroq(messages, tools);
  }

  async _handleTextToSql(message, history) {
    if (!this.apiKey || this.apiKey === 'your_groq_api_key_here') {
      return "I have received your custom dataset and built the SQLite database in memory. Please provide a valid Groq API key in the `.env` file to enable the full Text-to-SQL pipeline.";
    }

    // Step A: SQL Generation
    const sqlPrompt = `
You are a SQL expert. Given the following SQLite table schema, write a valid SQL SELECT query to answer the user's question.
Return ONLY the raw SQL query. Do not wrap it in markdown code blocks (\`\`\`). Do not include any explanations.

SCHEMA:
${this.customContext}

USER QUESTION: ${message}
`;
    
    let generatedSql = await this._callGroq([{ role: 'system', content: sqlPrompt }]);
    // Clean up any markdown if the LLM accidentally includes it
    generatedSql = generatedSql.replace(/```sql/g, '').replace(/```/g, '').trim();

    // Step B: Execution
    let queryResults;
    let sqlError = null;
    try {
      queryResults = await this._query(generatedSql);
    } catch (err) {
      sqlError = err.message;
    }

    // Step C: NLP Answer Formulation
    const nlpPrompt = `
You are an AI Data Analyst answering a user's question.
I have executed a SQL query on their behalf based on their question.

USER QUESTION: ${message}
SQL EXECUTED: ${generatedSql}

${sqlError 
  ? `The SQL query failed with this error: ${sqlError}. Briefly inform the user that the query failed and explain why it might have failed.`
  : `SQL RESULTS (JSON): ${JSON.stringify(queryResults).substring(0, 2000)}\n\nProvide a clear, natural language answer to the user's question based strictly on the SQL results. Do not show the raw JSON or the SQL unless asked.`
}
`;

    return this._callGroq([{ role: 'system', content: nlpPrompt }]);
  }

  async _callGroq(messages, tools = null) {
    try {
      const payload = {
        model: 'llama-3.3-70b-versatile',
        messages: messages,
        temperature: 0.1, // low temp for SQL generation accuracy
        max_tokens: 1000
      };
      if (tools) payload.tools = tools;

      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errData = await response.text();
        console.error('Groq API Error:', errData);
        return `API Error: ${response.statusText}`;
      }

      const data = await response.json();
      const responseMessage = data.choices[0].message;

      // Handle tool calls
      if (responseMessage.tool_calls) {
        messages.push(responseMessage); // Add assistant's tool call message
        
        for (const toolCall of responseMessage.tool_calls) {
          const fnName = toolCall.function.name;
          const fnArgs = JSON.parse(toolCall.function.arguments);
          let toolResult = "";

          if (fnName === 'draft_restock_email') {
            toolResult = this._draftRestockEmail(fnArgs);
          } else if (fnName === 'generate_action_report') {
            toolResult = this._generateActionReport(fnArgs);
          } else if (fnName === 'export_pdf_report') {
            toolResult = await this._exportPdfReport(fnArgs);
          } else {
            toolResult = "Error: Unknown tool";
          }

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            name: fnName,
            content: toolResult
          });
        }

        // Recursively call Groq API to get natural language confirmation
        return this._callGroq(messages, tools);
      }

      return responseMessage.content;
    } catch (err) {
      console.error('Groq fetch error:', err);
      return `Connection Error: Could not reach the LLM service.`;
    }
  }

  _mockResponse(msg) {
    return "I am running in mock mode. I can see the data context: Total Revenue is over $111k, and the LSTM model is performing at 87.6% accuracy.";
  }

  // --- Mock Tool Functions ---
  _draftRestockEmail(args) {
    return `<div style="padding:10px; border-left:3px solid #3B82F6; margin:10px 0;">
      <strong>📧 DRAFT EMAIL</strong><br>
      <strong>Subject:</strong> URGENT: Restock required for ${args.sku_name}<br>
      <p>Hello Supplier,</p>
      <p>We are currently at <strong>${args.current_stock} units</strong> for ${args.sku_name} and predict a stockout in <strong>${args.predicted_stockout_days} days</strong>.</p>
      <p>Please expedite the next shipment.</p>
    </div>`;
  }

  _generateActionReport(args) {
    const color = args.priority_level === 'Critical' ? '#EF4444' : 
                  args.priority_level === 'High' ? '#F59E0B' : 
                  args.priority_level === 'Medium' ? '#3B82F6' : '#22C55E';
    return `<div style="padding:10px; border-left:3px solid ${color}; margin:10px 0;">
      <strong>📝 ACTION REPORT GENERATED</strong><br>
      <strong>Priority:</strong> ${args.priority_level}<br>
      <strong>Insight:</strong> ${args.insight_summary}<br>
      <em>(Forwarded to management)</em>
    </div>`;
  }

  async _exportPdfReport(args) {
    return new Promise((resolve) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const fileName = `Report_${Date.now()}.pdf`;
        const reportsDir = path.join(__dirname, '../../public/reports');
        if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
        
        const filePath = path.join(reportsDir, fileName);
        const writeStream = fs.createWriteStream(filePath);
        
        doc.pipe(writeStream);
        
        doc.fontSize(20).fillColor('#3B82F6').text(args.report_title, { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).fillColor('#333333').text(args.data_summary, { align: 'left' });
        doc.moveDown(2);
        doc.fontSize(10).fillColor('#888888').text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });
        
        doc.end();
        
        writeStream.on('finish', () => {
          resolve(`I have successfully generated the PDF report. You can download it here: [Download Report](/reports/${fileName})`);
        });
        
        writeStream.on('error', (err) => {
          console.error("PDF generation error", err);
          resolve("Failed to generate PDF report due to a file system error.");
        });
      } catch (err) {
        console.error("PDF generation error", err);
        resolve("Failed to generate PDF report.");
      }
    });
  }
}

module.exports = new GroqService();
