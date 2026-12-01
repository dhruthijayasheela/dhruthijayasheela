import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  sessionSecret: process.env.SESSION_SECRET || ephemeralSecret,
  clientOrigins: (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
