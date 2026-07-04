const { GoogleGenAI } = require('@google/genai');
const config = require('../config');

class LlmClient {
  constructor() {
    this.ai = new GoogleGenAI({ apiKey: config.aiProviderApiKey });
  }

  /**
   * Completes a prompt using the LLM and returns the text response.
   * @param {string} prompt
   * @returns {Promise<string>}
   */
  async complete(prompt) {
    if (!config.aiProviderApiKey) {
      throw new Error('AI Provider API Key is not configured');
    }

    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });

    return response.text;
  }
}

module.exports = new LlmClient();
