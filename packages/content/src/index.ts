import data from './palettes.json' with { type: 'json' };

export type Tone = 'sky' | 'far' | 'main' | 'support' | 'shadow' | 'accent';
export type Zone = keyof typeof data;
export const palettes: Record<Zone, Record<Tone, string>> = data;
export * from './town.ts';
export * from './citizens.ts';
export * from './gossip.ts';
export * from './news.ts';
export * from './road.ts';
export * from './wild.ts';
export * from './sights.ts';
