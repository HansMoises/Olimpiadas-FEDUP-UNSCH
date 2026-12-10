import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import {
  fechaHoraLima,
  INSTITUCION,
  LEYENDA,
  LEYENDA_DEMO,
  type Documento,
  type Emision,
} from './modelo';
import type { Logos } from './word';

const GUINDO: [number, number, number] = [128, 0, 32];
const GRIS: [number, number, number] = [243, 241, 238];
const ANCHO = 210;
const ALTO = 297;
const M = 15; // margen lateral (mm)
const ARRIBA = 36; // bajo el encabezado
const ABAJO = 280; // sobre el pie

/** Construye el PDF (A4, imprimible) del documento. */
export function renderPdf(d: Documento, e: Emision, logos: Logos | null): Blob | Uint8Array {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const util = ANCHO - 2 * M;
  let y = ARRIBA;

  const asegurar = (alto: number) => {
    if (y + alto > ABAJO) {
      pdf.addPage();
      y = ARRIBA;
    }
  };
  const escribir = (
    t: string,
    o: {
      tam?: number;
      negrita?: boolean;
      color?: [number, number, number];
      centrado?: boolean;
      cursiva?: boolean;
    } = {},
  ) => {
    const tam = o.tam ?? 10;
    pdf.setFont('helvetica', o.negrita ? 'bold' : o.cursiva ? 'italic' : 'normal');
    pdf.setFontSize(tam);
    pdf.setTextColor(...(o.color ?? [34, 34, 34]));
    const lineas = pdf.splitTextToSize(t, util) as string[];
    const alto = lineas.length * tam * 0.3528 * 1.3;
    asegurar(alto);
    pdf.text(lineas, o.centrado ? ANCHO / 2 : M, y + tam * 0.3528, {
      align: o.centrado ? 'center' : 'left',
      baseline: 'alphabetic',
    });
    y += alto + 1;
  };

  // Portada del contenido: título, leyendas y metadatos.
  escribir(d.titulo.toUpperCase(), { tam: 15, negrita: true, color: GUINDO, centrado: true });
  escribir(LEYENDA[d.tipo], { tam: 9, cursiva: true, color: [85, 85, 85], centrado: true });
  if (e.demostrativo) {
    pdf.setFillColor(253, 226, 228);
    pdf.rect(M, y, util, 7, 'F');
    y += 1.5;
    escribir(LEYENDA_DEMO, { tam: 9, negrita: true, color: GUINDO, centrado: true });
    y += 1;
  }
  const meta: [string, string][] = [
    ['Edición', e.edicion],
    ['Fecha de emisión', fechaHoraLima(e.emitidoEn)],
    ['Datos', `Instantánea v${e.versionDatos} publicada el ${fechaHoraLima(e.publicadoEn)}`],
    ['Responsable de emisión', e.emisor],
    ['Código', e.codigo],
    ...d.filtros,
  ];
  autoTable(pdf, {
    startY: y + 1,
    margin: { left: M, right: M, top: ARRIBA, bottom: ALTO - ABAJO },
    body: meta,
    theme: 'plain',
    styles: { fontSize: 8.5, cellPadding: 0.8, textColor: [34, 34, 34] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 42 } },
  });
  y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  for (const b of d.bloques) {
    if (b.tipo === 'titulo') {
      asegurar(14);
      y += 2;
      escribir(b.texto, { tam: 12, negrita: true, color: GUINDO });
    } else if (b.tipo === 'parrafo') {
      escribir(b.texto, { tam: 9.5 });
    } else if (b.tipo === 'aviso') {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      const lineas = pdf.splitTextToSize(b.texto, util - 6) as string[];
      const alto = lineas.length * 4.4 + 4;
      asegurar(alto);
      pdf.setFillColor(255, 244, 214);
      pdf.rect(M, y, util, alto, 'F');
      pdf.setFillColor(201, 162, 39);
      pdf.rect(M, y, 1.5, alto, 'F');
      pdf.setTextColor(34, 34, 34);
      pdf.text(lineas, M + 4, y + 5.5);
      y += alto + 3;
    } else if (b.tipo === 'tabla') {
      autoTable(pdf, {
        startY: y,
        margin: { left: M, right: M, top: ARRIBA, bottom: ALTO - ABAJO },
        head: [b.columnas],
        body: b.filas.map((f) => f.map(String)),
        theme: 'grid',
        styles: {
          fontSize: 8,
          cellPadding: 1.4,
          lineColor: [221, 215, 208],
          lineWidth: 0.1,
          textColor: [34, 34, 34],
        },
        headStyles: { fillColor: GUINDO, textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: GRIS },
        didParseCell: (h) => {
          if (h.section === 'head' && (b.numericas ?? []).includes(h.column.index))
            h.cell.styles.halign = 'right';
        },
        columnStyles: Object.fromEntries(
          (b.numericas ?? []).map((i) => [i, { halign: 'right' as const }]),
        ),
      });
      y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    } else if (b.tipo === 'barras') {
      const max = Math.max(1, ...b.datos.map((x) => x.valor));
      asegurar(10 + Math.min(b.datos.length, 3) * 6);
      escribir(b.titulo, { tam: 10, negrita: true });
      for (const x of b.datos) {
        asegurar(6);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(34, 34, 34);
        const etiqueta = (pdf.splitTextToSize(x.etiqueta, 62) as string[])[0] ?? '';
        pdf.text(etiqueta, M, y + 3.6);
        const largo = (x.valor / max) * (util - 80);
        pdf.setFillColor(...GUINDO);
        pdf.rect(M + 65, y + 0.8, Math.max(0.8, largo), 3.6, 'F');
        pdf.text(String(x.valor), M + 67 + largo, y + 3.6);
        y += 5.5;
      }
      y += 3;
    } else if (b.tipo === 'firmas') {
      asegurar(40);
      y += 22;
      const ancho = util / b.cargos.length;
      b.cargos.forEach((cargo, i) => {
        const cx = M + ancho * i + ancho / 2;
        pdf.setDrawColor(34, 34, 34);
        pdf.setLineWidth(0.3);
        pdf.line(cx - 30, y, cx + 30, y);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.5);
        pdf.setTextColor(34, 34, 34);
        pdf.text(cargo, cx, y + 4.5, { align: 'center' });
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(7.5);
        pdf.setTextColor(102, 102, 102);
        pdf.text('Espacio para firma', cx, y + 8.5, { align: 'center' });
      });
      y += 14;
    }
  }

  // Encabezado y pie institucionales en todas las páginas, con «Página X de Y».
  const total = pdf.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    pdf.setPage(p);
    if (logos) {
      pdf.addImage(logos.unsch, 'PNG', M, 7, 15, 20.1);
      pdf.addImage(logos.fedup, 'PNG', ANCHO - M - 34, 10, 34, 14.8);
    }
    pdf.setTextColor(...GUINDO);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text(INSTITUCION.universidad.toUpperCase(), ANCHO / 2, 13, { align: 'center' });
    pdf.setTextColor(34, 34, 34);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.text(`${INSTITUCION.vicerrectorado} · ${INSTITUCION.direccion}`, ANCHO / 2, 18, {
      align: 'center',
    });
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.text(INSTITUCION.evento, ANCHO / 2, 23, { align: 'center' });
    pdf.setDrawColor(...GUINDO);
    pdf.setLineWidth(0.8);
    pdf.line(M, 30, ANCHO - M, 30);

    pdf.setLineWidth(0.3);
    pdf.line(M, ABAJO + 4, ANCHO - M, ABAJO + 4);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(85, 85, 85);
    const izquierda = `${e.codigo} · ${LEYENDA[d.tipo]}${e.demostrativo ? ` · ${LEYENDA_DEMO}` : ''}`;
    pdf.text(pdf.splitTextToSize(izquierda, util - 30) as string[], M, ABAJO + 8.5);
    pdf.text(`Página ${p} de ${total}`, ANCHO - M, ABAJO + 8.5, { align: 'right' });
  }
  return typeof window === 'undefined'
    ? new Uint8Array(pdf.output('arraybuffer'))
    : pdf.output('blob');
}
