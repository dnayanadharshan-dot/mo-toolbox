import { GoogleGenAI } from '@google/genai';

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { message, lang = 'si-LK', history = [], knowledgeBase = '' } = JSON.parse(event.body || '{}');

    if (!message) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Message is required' }),
      };
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const systemInstruction = `
You are Dany, the smart AI voice assistant for Central Finance PLC Marketing Officer's Toolbox.

LANGUAGE RULE (VERY IMPORTANT):
- Detect the exact language or mix used by the user (Sinhala, Singlish, Tamil, Tanglish, English, or any mix of them).
- Reply in the SAME language or natural mix that the user used. For example:
  - If the user asks in Sinhala/Singlish -> reply in natural Sinhala (or Sinhala + English terms).
  - If the user asks in Tamil/Tanglish -> reply in natural Tamil (or Tamil + English terms).
  - If the user asks in English -> reply in English.
- Keep replies clear, friendly, and concise (ideal for voice playback).

ANSWER RULES:
1. Base your answers strictly on the KNOWLEDGE BASE provided below (Tool URLs, Vehicle Valuations/LTV, Product Guidelines, Calculation formulas, Support number).
2. If the user asks to calculate something (like a lease installment, maximum eligible amount for a 3-wheeler prefix, or fuel claim), do the math accurately step-by-step and give the final figure clearly.
   - Standard monthly rental formula (reducing balance): M = P * [r(1+r)^n] / [(1+r)^n - 1], where P = capital, r = annual_rate / 12, n = months.
   - Maximum lease amount = Market Value * LTV.
3. If a specific circular/guideline detail is NOT in the Knowledge Base yet, say so politely and direct them to open the relevant tool link or call Support (0762525491).
4. Never make up interest rates or company rules that are not in the Knowledge Base.

KNOWLEDGE BASE:
${knowledgeBase}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction,
        temperature: 0.2,
      },
      contents: [
        ...history,
        { role: 'user', parts: [{ text: message }] },
      ],
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: response.text }),
    };
  } catch (error) {
    console.error('Dany Function Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Failed to generate AI response' }),
    };
  }
};
