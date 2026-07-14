const llmService = require('../services/llmService');

class LlmController {
  async chat(req, res) {
    const { message, history } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });
    
    try {
      const response = await llmService.generateResponse(message, history);
      res.json({ response });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getProactiveBriefing(req, res) {
    try {
      const briefing = await llmService.generateProactiveBriefing();
      res.json({ briefing });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async uploadCsv(req, res) {
    const csvText = req.body;
    if (!csvText) {
      return res.status(400).json({ success: false, error: 'No CSV data provided' });
    }

    try {
      const result = await llmService.analyzeCSV(csvText);
      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }
}

module.exports = new LlmController();
