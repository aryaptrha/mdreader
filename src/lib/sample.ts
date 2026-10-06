export const SAMPLE_MARKDOWN = `# MD Reader

A **read-only** Markdown viewer. Paste markdown, drop a \`.md\` file, or read this
sample. It never edits your files — it just renders them.

## Why another reader?

Because reading \`.md\` files shouldn't mean squinting at raw text. This one is
_customizable_:

- Adjustable **theme** (light, dark, sepia)
- Adjustable **font size**, **content width**, and **font family**
- Settings and your last document are remembered locally

> Everything runs in your browser. Nothing is uploaded anywhere.

## Features

1. Paste markdown text into the box
2. Upload or drag-and-drop a \`.md\` file
3. Use the table of contents to jump around

### GitHub-Flavored Markdown

| Feature    | Supported |
| ---------- | :-------: |
| Tables     |    Yes    |
| Task lists |    Yes    |
| Strikethrough | ~~no~~ yes |
| Autolinks  | https://commonmark.org |

- [x] Render headings
- [x] Highlight code
- [ ] Take over your computer

### Code blocks

\`\`\`ts
interface Doc {
  name: string;
  content: string;
}

function wordCount(doc: Doc): number {
  return doc.content.split(/\\s+/).filter(Boolean).length;
}
\`\`\`

\`\`\`python
def slugify(title: str) -> str:
    """Turn a heading into a URL-friendly id."""
    return "-".join(title.lower().split())
\`\`\`

### Diagrams

Fenced blocks tagged \`mermaid\` render as live diagrams:

\`\`\`mermaid
graph TD
  A[Markdown file] --> B{Fenced code?}
  B -->|mermaid| C[Draw diagram]
  B -->|other| D[Highlight syntax]
  C --> E[Read it]
  D --> E
\`\`\`

\`\`\`mermaid
sequenceDiagram
  Reader->>MD Reader: drop file.md
  MD Reader-->>Reader: rendered document
\`\`\`

### Keyboard shortcuts

| Shortcut      | Action          |
| ------------- | --------------- |
| \`Ctrl/Cmd+O\`  | Open a file     |
| \`Esc\`        | Close settings  |

---

That's it. Enjoy your reading.
`;
