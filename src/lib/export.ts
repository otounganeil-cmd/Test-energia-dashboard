'use client';

export type Row = Record<string, string | number | null | undefined>;

/** CSV with ';' separator and UTF-8 BOM so it opens cleanly in French Excel. */
export function toCsv(rows: Row[]): string {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    if (v === null || v === undefined) return '';
    const s = typeof v === 'number' ? String(Math.round(v * 1000) / 1000).replace('.', ',') : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(';'), ...rows.map((r) => cols.map((c) => esc(r[c])).join(';'))].join('\n');
}

export function downloadText(content: string, filename: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([mime.startsWith('text/csv') ? '﻿' + content : content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Render the first chart SVG inside `container` to a PNG data URL. */
export async function chartToPng(container: HTMLElement, title: string, background: string, ink: string): Promise<string> {
  const svg = container.querySelector('svg.recharts-surface') as SVGSVGElement | null;
  if (!svg) throw new Error('Aucun graphique à exporter.');
  const { width, height } = svg.getBoundingClientRect();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  // Inline computed text/grid colours so the export matches the screen
  const srcNodes = svg.querySelectorAll('*');
  clone.querySelectorAll('*').forEach((node, i) => {
    const cs = getComputedStyle(srcNodes[i] as Element);
    const el = node as SVGElement;
    if (el.tagName === 'text' || el.tagName === 'tspan') {
      el.setAttribute('fill', cs.fill);
      el.setAttribute('font-family', cs.fontFamily);
      el.setAttribute('font-size', cs.fontSize);
    }
    if (el.tagName === 'line' && cs.stroke && cs.stroke !== 'none') el.setAttribute('stroke', cs.stroke);
  });
  const xml = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  const scale = 2;
  const pad = 20;
  const titleH = 34;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Conversion du graphique impossible.'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  });
  const canvas = document.createElement('canvas');
  canvas.width = (width + pad * 2) * scale;
  canvas.height = (height + pad * 2 + titleH) * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width + pad * 2, height + pad * 2 + titleH);
  ctx.fillStyle = ink;
  ctx.font = '600 15px Archivo, system-ui, sans-serif';
  ctx.fillText(title, pad, pad + 14);
  ctx.drawImage(img, pad, pad + titleH, width, height);
  return canvas.toDataURL('image/png');
}

export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
