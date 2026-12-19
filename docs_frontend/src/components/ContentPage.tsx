import { useEffect } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from './ui/code-block';

const pages = import.meta.glob('../content/*.md', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

function parseFrontmatter(md: string): {
  frontmatter: Record<string, string>;
  content: string;
} {
  const match = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return { frontmatter: {}, content: md };

  const frontmatter: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const [key, ...valueParts] = line.split(':');
    if (key && valueParts.length) {
      frontmatter[key.trim()] = valueParts.join(':').trim();
    }
  }
  return { frontmatter, content: md.substring(match[0].length) };
}

const markdownComponents: Components = {
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children }) => {
    const language = /language-(\w+)/.exec(className ?? '')?.[1];
    const text = String(children ?? '').replace(/\n$/, '');

    if (language || text.includes('\n')) {
      return <CodeBlock code={text} language={language ?? 'text'} />;
    }
    return <code>{children}</code>;
  },
};

export function ContentPage({ slug }: { slug: string }) {
  const raw = pages[`../content/${slug}.md`];
  const parsed = raw ? parseFrontmatter(raw) : null;
  const title = parsed?.frontmatter.title ?? slug;

  useEffect(() => {
    document.title = `${title} · fastapi-module`;
  }, [title]);

  if (!raw || !parsed) {
    return (
      <div className="p-8 text-text-muted">
        No se encontró la página: {slug}
      </div>
    );
  }

  return (
    <article>
      <nav className="mb-5 flex items-center gap-1.5 text-xs text-text-muted">
        <a href="#/" className="transition-colors hover:text-accent">
          Docs
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-text">{title}</span>
      </nav>

      <div className="markdown">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
          {parsed.content}
        </ReactMarkdown>
      </div>
    </article>
  );
}
