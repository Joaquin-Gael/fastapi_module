import { Index as FlexSearchIndex } from 'flexsearch';

export interface SearchResult {
  title: string;
  path: string;
  snippet: string;
}

interface StoredDoc {
  title: string;
  path: string;
  content: string;
}

export class FlexSearch {
  private index: FlexSearchIndex | null = null;
  private docs: StoredDoc[] = [];

  async build(docs: StoredDoc[]): Promise<void> {
    this.docs = docs;
    this.index = new FlexSearchIndex({
      tokenize: 'forward',
      resolution: 9,
    });
    for (const doc of docs) {
      this.index.add(doc.path, doc.title + ' ' + doc.content);
    }
  }

  search(query: string): SearchResult[] {
    if (!this.index) return [];
    const hits = this.index.search(query);
    const ids: string[] = hits.filter((id): id is string => typeof id === 'string');
    const results: SearchResult[] = [];
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) continue;
      seen.add(id);
      const doc = this.docs.find((d) => d.path === id);
      if (doc) {
        results.push({
          title: doc.title,
          path: doc.path,
          snippet: doc.content.slice(0, 120),
        });
      }
    }
    return results;
  }
}

export const flexSearch = new FlexSearch();
