'use client';

import { useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { textPdf, type PdfLine } from '@/lib/participation/pdf';
import { Button } from '@/components/ui/button';

// «Copiar» the summary sentence and «Descargar PDF» (the app's own text PDF, written in the browser).
export function SummaryActions({ text, lines, fileName }: { text: string; lines: PdfLine[]; fileName: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setCopied(false);
          }
        }}
      >
        <Copy className="size-4" aria-hidden /> {copied ? 'Copiado' : 'Copiar'}
      </Button>
      <Button
        type="button"
        variant="secondary"
        onClick={() => {
          const bytes = textPdf(lines, { title: 'Resumen de actividades', createdAt: new Date() });
          const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}
      >
        <Download className="size-4" aria-hidden /> Descargar PDF
      </Button>
    </div>
  );
}
