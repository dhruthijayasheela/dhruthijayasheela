import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { db } from '../services/database.ts';
import { generateAgriAssistantReply } from '../services/geminiService.ts';
import type { StoredChatMessage, SupportedLanguage } from '../types/models.ts';
import { generateId } from '../utils/crypto.ts';

const VALID_LANGUAGES: SupportedLanguage[] = ['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu'];

export function getChatHistory(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Sign in to view your saved chat history.' });
    return;
  }

  const messages = db
    .getState()
    .chatHistory.filter((m) => m.userId === req.user!.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  res.json({ messages });
}

export function clearChatHistory(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  db.mutate((draft) => {
    draft.chatHistory = draft.chatHistory.filter((m) => m.userId !== req.user!.id);
  });

  res.json({ cleared: true });
}

export async function chatWithAssistant(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { message, language } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Please enter a farming question.' });
    return;
  }
  if (message.trim().length > 2000) {
    res.status(400).json({ error: 'Message must be 2000 characters or fewer.' });
    return;
  }

  const selectedLanguage: SupportedLanguage = VALID_LANGUAGES.includes(language)
    ? language
    : 'English';

  const userId = req.user?.id || 'guest';
  const existingHistory = req.user
    ? db
        .getState()
        .chatHistory.filter((m) => m.userId === req.user!.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    : [];

  try {
    const reply = await generateAgriAssistantReply({
      message: message.trim(),
      language: selectedLanguage,
      history: existingHistory,
    });

    const now = new Date().toISOString();
    const userMsg: StoredChatMessage = {
      id: generateId('msg'),
      userId,
      role: 'user',
      content: message.trim(),
      language: selectedLanguage,
      createdAt: now,
    };
    const assistantMsg: StoredChatMessage = {
      id: generateId('msg'),
      userId,
      role: 'assistant',
      content: reply,
      language: selectedLanguage,
      createdAt: new Date(Date.now() + 1).toISOString(),
    };

    if (req.user) {
      db.mutate((draft) => {
        draft.chatHistory.push(userMsg, assistantMsg);
      });
    }

    res.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    });
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : 'Unable to reach Gemini agricultural assistant.';
    const status = errorMessage.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: errorMessage });
  }
}
