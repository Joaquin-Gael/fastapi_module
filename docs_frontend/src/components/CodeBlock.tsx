import { useEffect, useState, type ReactNode } from 'react';
import { getHighlighter, type Highlighter } from 'shiki';

interface CodeBlockProps {
  code?: string;
  lang?: string;
  children?: ReactNode;
}

export function CodeBlock({ code, lang = 'text', children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [highlighter, setHighlighter] = useState<Highlighter | null>(null);

  useEffect(() => {
    getHighlighter({
      themes: ['vitesse-dark'],
      langs: ['ts', 'tsx', 'js', 'jsx', 'py', 'json', 'bash', 'sh', 'md', 'mdx', 'yaml', 'yml'],
    }).then(setHighlighter);
  }, []);

  const codeText = code ?? String(children ?? '');

  const renderPlain = () => (
    <div className="bg-code-bg border border-border rounded-sm p-4 overflow-x-auto font-mono text-sm">
      <pre>{codeText}</pre>
    </div>
  );

  if (!highlighter) {
    return renderPlain();
  }

  let html: string;
  try {
    html = highlighter.codeToHtml(codeText, { lang, theme: 'vitesse-dark' });
  } catch {
    return renderPlain();
  }

  return (
    <div className="bg-code-bg border border-border rounded-sm overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-card border-b border-border text-xs">
        <span className="text-text-muted">{lang}</span>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(codeText);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="px-2 py-1 rounded-sm text-text-muted hover:text-accent transition"
        >
          {copied ? '✓' : 'copiar'}
        </button>
      </div>
      <div className="p-4 overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
