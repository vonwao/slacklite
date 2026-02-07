'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';

const MENTION_REGEX = /@([\w.-]+(?:\s[\w.-]+)?|channel|here)/g;

function MentionSpan({ name }: { name: string }) {
  const isSpecial = name === 'channel' || name === 'here';
  return (
    <span
      className={`inline-block rounded px-1 py-0.5 text-xs font-semibold ${
        isSpecial
          ? 'bg-yellow-200/60 text-yellow-900 dark:bg-yellow-500/20 dark:text-yellow-300'
          : 'bg-primary/15 text-primary'
      }`}
    >
      @{name}
    </span>
  );
}

function renderWithMentions(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const regex = new RegExp(MENTION_REGEX.source, 'g');

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(<MentionSpan key={match.index} name={match[1]} />);
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

const components: Components = {
  p: ({ children }) => {
    const processed = processChildren(children);
    return <p className="mb-1 last:mb-0">{processed}</p>;
  },
  strong: ({ children }) => <strong className="font-bold">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  del: ({ children }) => <del className="line-through">{children}</del>,
  code: ({ children, className }) => {
    const isBlock = className?.includes('language-');
    if (isBlock) {
      return (
        <code className={`block rounded bg-muted px-3 py-2 text-xs font-mono my-1 overflow-x-auto ${className ?? ''}`}>
          {children}
        </code>
      );
    }
    return (
      <code className="rounded bg-muted px-1 py-0.5 text-xs font-mono text-destructive">
        {children}
      </code>
    );
  },
  pre: ({ children }) => <pre className="my-1">{children}</pre>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary underline hover:no-underline"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="list-disc pl-5 my-1">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-5 my-1">{children}</ol>,
  li: ({ children }) => {
    const processed = processChildren(children);
    return <li className="mb-0.5">{processed}</li>;
  },
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-muted-foreground/30 pl-3 my-1 text-muted-foreground italic">
      {children}
    </blockquote>
  ),
  h1: ({ children }) => <p className="font-bold text-lg mb-1">{children}</p>,
  h2: ({ children }) => <p className="font-bold text-base mb-1">{children}</p>,
  h3: ({ children }) => <p className="font-semibold mb-1">{children}</p>,
  hr: () => <hr className="my-2 border-border" />,
  table: ({ children }) => (
    <table className="border-collapse my-1 text-xs">{children}</table>
  ),
  th: ({ children }) => (
    <th className="border border-border px-2 py-1 bg-muted font-semibold text-left">{children}</th>
  ),
  td: ({ children }) => (
    <td className="border border-border px-2 py-1">{children}</td>
  ),
};

function processChildren(children: React.ReactNode): React.ReactNode {
  if (!children) return children;
  if (typeof children === 'string') {
    return renderWithMentions(children);
  }
  if (Array.isArray(children)) {
    return children.map((child, i) => {
      if (typeof child === 'string') {
        const parts = renderWithMentions(child);
        return parts.length === 1 ? parts[0] : <span key={i}>{parts}</span>;
      }
      return child;
    });
  }
  return children;
}

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="text-sm text-foreground break-words min-w-0 [&>*:first-child]:mt-0">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
