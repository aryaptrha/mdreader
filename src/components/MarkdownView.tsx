import { useState } from 'react';
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import rehypeSlug from 'rehype-slug';
import { Check, Copy } from 'lucide-react';
import { Mermaid } from './Mermaid';
import { ReaderThemeContext } from '../lib/reader-theme';
import type { Theme } from '../types';

interface HastNode {
  type?: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

function nodeToText(node?: HastNode): string {
  if (!node) return '';
  if (typeof node.value === 'string') return node.value;
  return (node.children ?? []).map(nodeToText).join('');
}

function codeLanguage(node?: HastNode): string {
  const code = node?.children?.find((child) => child.tagName === 'code');
  const className = code?.properties?.className;
  const classes = Array.isArray(className)
    ? className.map(String)
    : typeof className === 'string'
      ? className.split(/\s+/)
      : [];
  const language = classes.find((name) => name.startsWith('language-'));
  return language ? language.slice('language-'.length) : '';
}

function CodeBlock({
  node,
  children,
  ...rest
}: React.ComponentPropsWithoutRef<'pre'> & ExtraProps) {
  const [copied, setCopied] = useState(false);
  const hast = node as unknown as HastNode | undefined;
  const language = codeLanguage(hast);

  if (language === 'mermaid') {
    return <Mermaid chart={nodeToText(hast).replace(/\n$/, '')} />;
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(nodeToText(hast).replace(/\n$/, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable — ignore.
    }
  };

  return (
    <div className="code-block">
      <div className="code-block__bar">
        <span className="code-block__lang">{language || 'text'}</span>
        <button
          type="button"
          className="code-block__copy"
          onClick={copy}
          aria-label="Copy code"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre {...rest}>{children}</pre>
    </div>
  );
}

const components: Components = {
  pre: CodeBlock,
  a({ node, ...props }: React.ComponentPropsWithoutRef<'a'> & ExtraProps) {
    void node;
    return <a {...props} target="_blank" rel="noopener noreferrer" />;
  },
  img({ node, ...props }: React.ComponentPropsWithoutRef<'img'> & ExtraProps) {
    void node;
    return <img {...props} loading="lazy" alt={props.alt ?? ''} />;
  },
};

export function MarkdownView({
  content,
  theme,
}: {
  content: string;
  theme: Theme;
}) {
  return (
    <div className="prose md-prose max-w-none">
      <ReaderThemeContext.Provider value={theme}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[
            rehypeSlug,
            [rehypeHighlight, { detect: true, ignoreMissing: true }],
          ]}
          components={components}
        >
          {content}
        </ReactMarkdown>
      </ReaderThemeContext.Provider>
    </div>
  );
}
