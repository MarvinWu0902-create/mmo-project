import { BASE, PACKS } from '@hengmu/content';
import { daily } from '@hengmu/core';

/** 九項內容測試共用：所有分冊攤平成一列，每一件都知道自己在哪個檔。 */
export interface Item { file: string; prefix: string; ref: daily.Ref; kind: daily.Kind; e: daily.Entry }
export const book = daily.makeBook([BASE, ...Object.values(PACKS)]);
export const items: Item[] = Object.entries(PACKS).flatMap(([file, pack]) => Object.entries(daily.FIELDS).flatMap(([f, kind]) => ((pack[f as keyof daily.Pack] ?? []) as daily.Entry[]).map((e): Item => ({ file, prefix: file.split('/').pop()!, ref: `${kind}:${e.id}`, kind, e }))));
export const threads = (['quest', 'legend', 'story'] as const).flatMap((k): daily.Thread[] => [...book.all(k)]);
