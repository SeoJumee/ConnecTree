const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const parseImageMeta = (meta: string) => {
  const [altText, ...tokens] = meta.split('|').map((part) => part.trim());
  let width: string | null = null;
  let height: string | null = null;

  tokens.forEach((token) => {
    const sizeToken = token.toLowerCase();
    const pairMatch = sizeToken.match(/^(\d+)\s*x\s*(\d+)$/);

    if (pairMatch) {
      width = pairMatch[1];
      height = pairMatch[2];
      return;
    }

    const widthMatch = sizeToken.match(/^w(?:idth)?=(\d+)$/);
    if (widthMatch) {
      width = widthMatch[1];
      return;
    }

    const heightMatch = sizeToken.match(/^h(?:eight)?=(\d+)$/);
    if (heightMatch) {
      height = heightMatch[1];
    }
  });

  return {
    altText,
    width,
    height,
  };
};

const renderImageTag = (meta: string, src: string) => {
  const { altText, width, height } = parseImageMeta(meta);
  const attributes = [`src="${src}"`, `alt="${altText}"`, 'loading="lazy"'];
  const styleRules: string[] = [];
  const maxSide = Math.max(
    width ? Number(width) : 0,
    height ? Number(height) : 0,
  );

  if (maxSide > 0) {
    styleRules.push(`max-width:${maxSide}px`);
    styleRules.push(`max-height:${maxSide}px`);
    styleRules.push('width:auto');
    styleRules.push('height:auto');
  }

  if (styleRules.length > 0) {
    attributes.push(`style="${styleRules.join(';')};"`);
  }

  return `<img ${attributes.join(' ')} />`;
};

export const renderMarkdown = (value: string) => {
  const escaped = escapeHtml(value);
  const lines = escaped.split('\n');
  const html: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      html.push('</ul>');
      inList = false;
    }
  };

  const inline = (line: string) =>
    line
      .replace(
        /!\[([^\]]*)\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)/g,
        (_match, meta, src) => renderImageTag(meta, src),
      )
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/_([^_]+)_/g, '<em>$1</em>')
      .replace(
        /\[([^\]]+)\]\(([^)]+)\)/g,
        '<a href="$2" target="_blank" rel="noreferrer">$1</a>',
      )
      .replace(/~~([^~]+)~~/g, '<del>$1</del>');

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line) {
      closeList();
      return;
    }

    if (line.startsWith('- ')) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${inline(line.slice(2))}</li>`);
      return;
    }

    closeList();

    if (line.startsWith('#### ')) {
      html.push(`<h4>${inline(line.slice(5))}</h4>`);
      return;
    }

    if (line.startsWith('### ')) {
      html.push(`<h3>${inline(line.slice(4))}</h3>`);
      return;
    }

    if (line.startsWith('## ')) {
      html.push(`<h2>${inline(line.slice(3))}</h2>`);
      return;
    }

    if (line.startsWith('# ')) {
      html.push(`<h1>${inline(line.slice(2))}</h1>`);
      return;
    }

    if (line.startsWith('> ')) {
      html.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
      return;
    }

    if (line === '---') {
      html.push('<hr />');
      return;
    }

    html.push(`<p>${inline(line)}</p>`);
  });

  closeList();
  return html.join('');
};
