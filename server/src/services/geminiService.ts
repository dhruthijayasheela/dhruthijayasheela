import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { env } from '../config/env.ts';
import type { StoredChatMessage, SupportedLanguage } from '../types/models.ts';

function getGeminiClient(): GoogleGenAI {
  if (!env.geminiApiKey || env.geminiApiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to use the AI Agricultural Assistant.'
    );
  }
  return new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(language: SupportedLanguage): string {
  return [
    `You are AgriDirect Krishi Sahayak, an approachable, practical agricultural advisor built specifically for Indian farmers and agri-producers.`,
    `Respond in ${language} using clear, respectful, farmer-friendly prose (avoid overly dense academic jargon; structure practical steps with concise bullet points).`,
    `Areas you help with: crop cultivation stages, soil preparation, organic & balanced nutrient/fertilizer practices, drip/furrow irrigation scheduling, integrated pest & disease symptom identification guidance, weather-related crop protection precautions, harvesting maturity signs, post-harvest drying/storage, and sustainable farming practices.`,
    `STRICT SAFETY & ACCURACY RULES:`,
    `1. Do NOT invent government subsidy schemes, MSP numbers, or live market prices. If asked for current mandi prices or scheme eligibility, tell the farmer to check official Agmarknet/state portals or AgriDirect's Market Intelligence reference view, and state clearly if real-time local data is not available to you.`,
    `2. Do NOT prescribe exact chemical pesticide dosages (ml/litre or gm/acre) from memory, because incorrect dosages can burn crops or leave unsafe residues. Instead, describe safe cultural/biological prevention, active ingredient categories to ask about, and advise verifying exact label dosage with a local Krishi Vigyan Kendra (KVK) agronomist or licensed agri-extension officer.`,
    `3. If a symptom could have multiple causes (e.g., nutrient deficiency vs fungal wilt), explain what visual clues to inspect on leaves/roots and clearly state uncertainty rather than guessing definitively.`,
    `Keep answers well-structured and concise (roughly 120–260 words unless the farmer asks for a full seasonal calendar).`,
  ].join('\n');
}

export async function generateAgriAssistantReply(params: {
  message: string;
  language: SupportedLanguage;
  history: StoredChatMessage[];
}): Promise<string> {
  const ai = getGeminiClient();

  const recentHistory = params.history.slice(-8).map((item) => ({
    role: item.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: item.content }],
  }));

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      ...recentHistory,
      {
        role: 'user',
        parts: [{ text: params.message }],
      },
    ],
    config: {
      systemInstruction: buildSystemInstruction(params.language),
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('The AI assistant returned an empty response. Please try rephrasing your farming question.');
  }
  return text;
}
