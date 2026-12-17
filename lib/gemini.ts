import { GoogleGenAI } from "@google/genai";

export const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Free tier via Google AI Studio (aistudio.google.com). gemini-2.5-flash is
// being retired (shutdown announced for 1 Dec 2026), so the app uses the
// 3.5 Flash-Lite model. Set GEMINI_MODEL in .env to override without a code
// change when Google retires this one too.
export const LESSON_PLAN_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
