// Reads the same static content the app serves (public/content/<lang>/…), so the browser only sends ids and the
// answer: rubrics and code always come from the content files, never from the request.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BadRequest, type ContentSource } from '../shared/llm/content.ts';
import { isLanguage, type ContentPack, type Language, type Repo } from '../src/lib/types.ts';

export { BadRequest };

export class Content implements ContentSource {
  private packs = new Map<string, ContentPack>();
  private repos = new Map<string, Repo>();

  private dir: string;
  constructor(dir: string) {
    this.dir = dir;
  }

  pack(lang: Language): ContentPack {
    if (!isLanguage(lang)) throw new BadRequest(`unknown language ${String(lang)}`);
    let p = this.packs.get(lang);
    if (!p) {
      p = JSON.parse(readFileSync(join(this.dir, lang, 'pack.json'), 'utf8')) as ContentPack;
      this.packs.set(lang, p);
    }
    return p;
  }

  repo(lang: Language, id: string): Repo {
    if (!this.pack(lang).repoIds.includes(id)) throw new Error(`repo ${id} is not in the ${lang} pack`);
    const key = `${lang}/${id}`;
    let r = this.repos.get(key);
    if (!r) {
      r = JSON.parse(readFileSync(join(this.dir, lang, 'repos', `${id}.json`), 'utf8')) as Repo;
      this.repos.set(key, r);
    }
    return r;
  }
}
