// Shared content interface between Node (proxy/content.ts) and the browser (src/lib/content/loader.ts).
import type { ContentPack, Language, Repo } from '../../src/lib/types.ts';

export class BadRequest extends Error {}

export interface ContentSource {
  pack(lang: Language): ContentPack;
  repo(lang: Language, id: string): Repo;
}
