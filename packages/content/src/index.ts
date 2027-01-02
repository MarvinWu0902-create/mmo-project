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

export { REACTIONS, react, remind, REFUSE, UPSTAIRS, MANNER_NOTES } from './folk/react.ts';
export * from './folk/doors.ts';
export { GIFT_LINES, gratitude, sortOf, thanks, type Gift } from './folk/gifts.ts';
export { CALLING_TALK, JOB_TALK } from './folk/jobs.ts';
export * as FOLK from './folk/common.ts';
export * as CHATTER from './folk/chatter.ts';
export { BASE, PACKS } from './packs/index.ts';
