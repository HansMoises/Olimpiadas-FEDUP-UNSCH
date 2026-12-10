import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  fechaHoraLima,
  INSTITUCION,
  LEYENDA,
  LEYENDA_DEMO,
  type Bloque,
  type Documento,
  type Emision,
} from './modelo';

export interface Logos {
  unsch: Uint8Array;
  fedup: Uint8Array;
}

const GUINDO = '800020';
const GRIS = 'F3F1EE';
const FUENTE = 'Calibri';
const texto = (
  t: string,
  o: { negrita?: boolean; tam?: number; color?: string; cursiva?: boolean } = {},
) =>
  new TextRun({
    text: t,
    bold: o.negrita ?? false,
    italics: o.cursiva ?? false,
    size: o.tam ?? 20,
    color: o.color ?? '222222',
    font: FUENTE,
  });
const sinBordes = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function encabezado(logos: Logos | null) {
  const celdaLogo = (img: Uint8Array | undefined, w: number, h: number) =>
    new TableCell({
      borders: sinBordes,
      width: { size: 18, type: WidthType.PERCENTAGE },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: img
            ? [new ImageRun({ type: 'png', data: img, transformation: { width: w, height: h } })]
            : [],
        }),
      ],
    });
  return new Header({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { ...sinBordes, insideHorizontal: sinBordes.top, insideVertical: sinBordes.top },
        rows: [
          new TableRow({
            children: [
              celdaLogo(logos?.unsch, 42, 56),
              new TableCell({
                borders: sinBordes,
                width: { size: 64, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      texto(INSTITUCION.universidad.toUpperCase(), {
                        negrita: true,
                        tam: 22,
                        color: GUINDO,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      texto(`${INSTITUCION.vicerrectorado} · ${INSTITUCION.direccion}`, {
                        tam: 16,
                      }),
                    ],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [texto(INSTITUCION.evento, { negrita: true, tam: 18 })],
                  }),
                ],
              }),
              celdaLogo(logos?.fedup, 92, 40),
            ],
          }),
        ],
      }),
      new Paragraph({
        border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: GUINDO, space: 2 } },
        children: [],
      }),
    ],
  });
}

function pie(d: Documento, e: Emision) {
  return new Footer({
    children: [
      new Paragraph({
        border: { top: { style: BorderStyle.SINGLE, size: 6, color: GUINDO, space: 2 } },
        children: [],
      }),
      new Paragraph({
        children: [
          texto(`${e.codigo} · ${LEYENDA[d.tipo]}${e.demostrativo ? ` · ${LEYENDA_DEMO}` : ''}`, {
            tam: 14,
            color: '555555',
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            children: ['Página ', PageNumber.CURRENT, ' de ', PageNumber.TOTAL_PAGES],
            size: 16,
            font: FUENTE,
            color: '555555',
          }),
        ],
      }),
    ],
  });
}

function tabla(columnas: string[], filas: (string | number)[][], numericas: number[] = []) {
  const celda = (t: string | number, i: number, cabecera: boolean, par: boolean) =>
    new TableCell({
      shading: {
        type: ShadingType.CLEAR,
        color: 'auto',
        fill: cabecera ? GUINDO : par ? GRIS : 'FFFFFF',
      },
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      children: [
        new Paragraph({
          alignment: numericas.includes(i) ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [
            texto(String(t), {
              negrita: cabecera,
              tam: cabecera ? 17 : 18,
              color: cabecera ? 'FFFFFF' : '222222',
            }),
          ],
        }),
      ],
    });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: columnas.map((c, i) => celda(c, i, true, false)),
      }),
      ...filas.map(
        (f, k) =>
          new TableRow({
            cantSplit: true,
            children: f.map((v, i) => celda(v, i, false, k % 2 === 1)),
          }),
      ),
    ],
  });
}

function bloque(b: Bloque): (Paragraph | Table)[] {
  switch (b.tipo) {
    case 'titulo':
      return [
        new Paragraph({
          spacing: { before: 240, after: 100 },
          children: [texto(b.texto, { negrita: true, tam: 24, color: GUINDO })],
        }),
      ];
    case 'parrafo':
      return [new Paragraph({ spacing: { after: 120 }, children: [texto(b.texto)] })];
    case 'aviso':
      return [
        new Paragraph({
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFF4D6' },
          border: { left: { style: BorderStyle.SINGLE, size: 18, color: 'C9A227', space: 6 } },
          spacing: { before: 80, after: 120 },
          children: [texto(b.texto, { negrita: true })],
        }),
      ];
    case 'tabla':
      return [tabla(b.columnas, b.filas, b.numericas), new Paragraph({ children: [] })];
    case 'barras': {
      const max = Math.max(1, ...b.datos.map((x) => x.valor));
      return [
        new Paragraph({ spacing: { before: 120 }, children: [texto(b.titulo, { negrita: true })] }),
        tabla(
          ['Escuela', 'Valor', 'Gráfico'],
          b.datos.map((x) => [
            x.etiqueta,
            x.valor,
            '■'.repeat(Math.max(1, Math.round((x.valor / max) * 20))),
          ]),
          [1],
        ),
        new Paragraph({ children: [] }),
      ];
    }
    case 'firmas':
      return [
        new Paragraph({ spacing: { before: 600 }, children: [] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: { ...sinBordes, insideHorizontal: sinBordes.top, insideVertical: sinBordes.top },
          rows: [
            new TableRow({
              children: b.cargos.map(
                (cargo) =>
                  new TableCell({
                    borders: sinBordes,
                    children: [
                      new Paragraph({
                        spacing: { before: 600 },
                        alignment: AlignmentType.CENTER,
                        children: [texto('______________________________')],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [texto(cargo, { negrita: true, tam: 18 })],
                      }),
                      new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [
                          texto('Espacio para firma', { cursiva: true, tam: 16, color: '666666' }),
                        ],
                      }),
                    ],
                  }),
              ),
            }),
          ],
        }),
      ];
  }
}

/** Construye el `.docx` editable (A4) del documento. */
export async function renderWord(
  d: Documento,
  e: Emision,
  logos: Logos | null,
): Promise<Blob | Uint8Array> {
  const meta: [string, string][] = [
    ['Edición', e.edicion],
    ['Fecha de emisión', fechaHoraLima(e.emitidoEn)],
    ['Datos', `Instantánea v${e.versionDatos} publicada el ${fechaHoraLima(e.publicadoEn)}`],
    ['Responsable de emisión', e.emisor],
    ['Código', e.codigo],
    ...d.filtros,
  ];
  const documento = new Document({
    creator: INSTITUCION.evento,
    title: d.titulo,
    styles: { default: { document: { run: { font: FUENTE, size: 20 } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1300, bottom: 1100, left: 1000, right: 1000, header: 400, footer: 400 },
          },
        },
        headers: { default: encabezado(logos) },
        footers: { default: pie(d, e) },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 60 },
            children: [texto(d.titulo.toUpperCase(), { negrita: true, tam: 30, color: GUINDO })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: [texto(LEYENDA[d.tipo], { cursiva: true, tam: 18, color: '555555' })],
          }),
          ...(e.demostrativo
            ? [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FDE2E4' },
                  spacing: { after: 160 },
                  children: [texto(LEYENDA_DEMO, { negrita: true, color: GUINDO })],
                }),
              ]
            : []),
          ...meta.map(
            ([k, v]) =>
              new Paragraph({
                spacing: { after: 20 },
                children: [texto(`${k}: `, { negrita: true, tam: 18 }), texto(v, { tam: 18 })],
              }),
          ),
          new Paragraph({ spacing: { after: 120 }, children: [] }),
          ...d.bloques.flatMap(bloque),
        ],
      },
    ],
  });
  return typeof window === 'undefined'
    ? new Uint8Array(await Packer.toBuffer(documento))
    : Packer.toBlob(documento);
}
