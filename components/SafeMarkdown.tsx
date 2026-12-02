import { Fragment, type ReactNode } from 'react';
import { isSafeUrl } from '@/lib/utils';

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={keyIdx++} className="font-semibold text-[#F8FAFC]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={keyIdx++}
          className="rounded bg-[#14141B] px-1.5 py-0.5 text-[0.875em] text-[#C4B5FD] border border-white/10"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        if (isSafeUrl(href)) {
          const isExternal = href.startsWith('http');
          nodes.push(
            <a
              key={keyIdx++}
              href={href}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              className="text-[#93C5FD] underline underline-offset-4 hover:text-[#F8FAFC]"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(label);
        }
      }
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes.map((node, i) => <Fragment key={i}>{node}</Fragment>);
}

export function SafeMarkdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];
  let keyCounter = 0;

  const flushUnordered = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={keyCounter++} className="my-3 list-disc space-y-1.5 pl-5 text-[#A1A1AA]">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const flushOrdered = () => {
    if (orderedItems.length > 0) {
      blocks.push(
        <ol key={keyCounter++} className="my-3 list-decimal space-y-1.5 pl-5 text-[#A1A1AA]">
          {orderedItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushUnordered();
      flushOrdered();
      continue;
    }

    if (line.startsWith('### ')) {
      flushUnordered();
      flushOrdered();
      blocks.push(
        <h3 key={keyCounter++} className="mt-6 mb-2 font-display text-lg font-semibold text-[#F8FAFC]">
          {renderInline(line.slice(4))}
        </h3>
      );
    } else if (line.startsWith('## ')) {
      flushUnordered();
      flushOrdered();
      blocks.push(
        <h2 key={keyCounter++} className="mt-7 mb-3 font-display text-2xl font-semibold text-[#F8FAFC]">
          {renderInline(line.slice(3))}
        </h2>
      );
    } else if (line.startsWith('# ')) {
      flushUnordered();
      flushOrdered();
      blocks.push(
        <h2 key={keyCounter++} className="mt-7 mb-3 font-display text-2xl font-bold text-[#F8FAFC]">
          {renderInline(line.slice(2))}
        </h2>
      );
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      flushOrdered();
      listItems.push(line.slice(2));
    } else if (/^\d+\.\s+/.test(line)) {
      flushUnordered();
      orderedItems.push(line.replace(/^\d+\.\s+/, ''));
    } else if (line.startsWith('> ')) {
      flushUnordered();
      flushOrdered();
      blocks.push(
        <blockquote
          key={keyCounter++}
          className="my-4 border-l-2 border-[#7C3AED] bg-[#14141B] px-4 py-3 text-sm text-[#A1A1AA] rounded-r-lg"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
    } else {
      flushUnordered();
      flushOrdered();
      blocks.push(
        <p key={keyCounter++} className="my-3 text-[15px] leading-[1.65] text-[#A1A1AA]">
          {renderInline(line)}
        </p>
      );
    }
  }

  flushUnordered();
  flushOrdered();

  return <div className="max-w-prose">{blocks}</div>;
}
