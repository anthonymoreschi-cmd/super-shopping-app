import { useEffect, useState } from 'react';
import { SECTIONS } from './constants';
import { samplePromise, type Sample } from './platform';
import type { ParsedItem } from './types';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;

// Inside a claude.ai artifact, Claude answers instead of Gemini.
let sample: Sample | null = null;
let sampleImages = false;
const sampleReady = samplePromise.then(async (s) => {
  sample = s;
  if (s) sampleImages = Boolean(await s.limits().then((l) => l.images).catch(() => false));
});

/** Which AI features are available: typed/recipe parsing, and photo recognition. */
export function useAi() {
  const [state, setState] = useState({ text: Boolean(API_KEY || sample), images: Boolean(API_KEY || sampleImages) });
  useEffect(() => {
    sampleReady.then(() => setState({ text: Boolean(API_KEY || sample), images: Boolean(API_KEY || sampleImages) }));
  }, []);
  return state;
}

const toBlob = (base64: string, mimeType: string) =>
  new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: mimeType });

const MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.0-flash-001'];

type Part = { text: string } | { inlineData: { data: string; mimeType: string } };

async function generate(prompt: string, image?: Part): Promise<string> {
  if (sample) {
    const img = image && 'inlineData' in image ? [toBlob(image.inlineData.data, image.inlineData.mimeType)] : undefined;
    try {
      const res = await sample(prompt, { modelTier: 'quick', ...(img ? { images: img } : {}) });
      return res.text;
    } catch (e) {
      const err = e as { code?: string; message?: string };
      if (err.code === 'rate_limited') throw new Error('Claude is busy right now. Try again in a minute.');
      if (err.code === 'not_granted') throw new Error('AI help was not allowed for this page.');
      throw new Error(err.message || 'The AI request failed.');
    }
  }
  if (!API_KEY) throw new Error('AI features need a Gemini API key (VITE_GEMINI_API_KEY).');
  let lastError: unknown;
  for (const model of MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: image ? [{ text: prompt }, image] : [{ text: prompt }] }] }),
      });
      if (!res.ok) {
        lastError = new Error(`${model} failed: ${res.status} ${await res.text()}`);
        continue;
      }
      const json = await res.json();
      const text: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('No text in AI response');
      return text;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All AI models failed.');
}

/** Pull the JSON array out of a model reply, ignoring any prose or code fences around it. */
const stripFences = (s: string) => {
  const t = s.trim();
  const a = t.indexOf('[');
  const b = t.lastIndexOf(']');
  return a >= 0 && b > a ? t.slice(a, b + 1) : t;
};

const clean = (raw: unknown): ParsedItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((i) => i && typeof i.name === 'string' && i.name.trim())
    .map((i) => ({
      name: String(i.name).trim(),
      section: SECTIONS.includes(i.section) ? i.section : 'Other',
      quantity: i.quantity ? String(i.quantity) : '1',
      aisle: i.aisle ? String(i.aisle) : undefined,
    }));
};

const SCHEMA = `Return ONLY a JSON array of objects.
Each object must have: name (string), section (string, one of: ${SECTIONS.join(', ')}), quantity (string), aisle (string, a typical aisle number).`;

export async function parseRequest(text: string): Promise<ParsedItem[]> {
  const prompt = `You are a grocery list assistant. The user may name a single item, several items, or a dish (in which case list its ingredients).
${SCHEMA}
User Request: "${text}"`;
  return clean(JSON.parse(stripFences(await generate(prompt))));
}

export async function parseImage(base64: string, mimeType: string): Promise<ParsedItem[]> {
  const prompt = `Identify the grocery item(s) in this image.\n${SCHEMA}`;
  return clean(JSON.parse(stripFences(await generate(prompt, { inlineData: { data: base64, mimeType } }))));
}

export async function parseRecipe(recipe: string): Promise<ParsedItem[]> {
  const prompt = `Extract the ingredients to buy from this recipe.\n${SCHEMA}\nRecipe Text: "${recipe}"`;
  return clean(JSON.parse(stripFences(await generate(prompt))));
}

/** Keyword-based section guess, used when no AI key is configured. */
const KEYWORDS: Record<string, string[]> = {
  Produce: ['apple', 'banana', 'lettuce', 'spinach', 'onion', 'garlic', 'tomato', 'potato', 'carrot', 'pepper', 'lemon', 'lime', 'berr', 'grape', 'avocado', 'broccoli', 'cucumber', 'herb', 'cilantro', 'parsley', 'fruit', 'orange', 'mushroom', 'celery', 'kale'],
  'Dairy & Eggs': ['milk', 'egg', 'cheese', 'yogurt', 'butter', 'cream'],
  'Meat & Seafood': ['chicken', 'beef', 'pork', 'salmon', 'fish', 'shrimp', 'turkey', 'bacon', 'sausage', 'steak', 'ham'],
  'Bakery & Bread': ['bread', 'bagel', 'bun', 'roll', 'tortilla', 'muffin', 'croissant'],
  Pantry: ['pasta', 'rice', 'flour', 'sugar', 'oil', 'sauce', 'can', 'bean', 'cereal', 'spice', 'salt', 'vinegar', 'soup', 'peanut', 'honey', 'oat'],
  'Frozen Foods': ['frozen', 'ice cream', 'pizza'],
  Beverages: ['coffee', 'tea', 'juice', 'soda', 'water', 'wine', 'beer'],
  Household: ['paper', 'towel', 'detergent', 'soap', 'trash', 'foil', 'sponge', 'cleaner', 'tissue'],
  'Personal Care': ['shampoo', 'toothpaste', 'deodorant', 'lotion', 'razor'],
  Pets: ['dog', 'cat', 'pet', 'litter'],
};

export function guessSection(name: string): string {
  const n = name.toLowerCase();
  for (const [section, words] of Object.entries(KEYWORDS)) {
    if (words.some((w) => new RegExp(`\\b${w}`).test(n))) return section;
  }
  return 'Other';
}
