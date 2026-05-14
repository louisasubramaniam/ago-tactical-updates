import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  AlignmentType,
  BorderStyle,
  ImageRun,
  HeadingLevel,
  TableLayoutType,
  CheckBox,
} from 'docx';
import { saveAs } from 'file-saver';
import type { BriefingUpdate } from '../types';
import { stripHtmlTags } from './richTextUtils';

const LABEL_WIDTH = 1800;
const CONTENT_WIDTH = 8200;

const CELL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  bottom: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  left: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  right: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
} as const;

function labelCell(lines: string[]): TableCell {
  return new TableCell({
    width: { size: LABEL_WIDTH, type: WidthType.DXA },
    borders: CELL_BORDERS,
    children: lines.map(
      (line) =>
        new Paragraph({
          children: [new TextRun({ text: line, bold: true, size: 20, font: 'Arial' })],
        }),
    ),
  });
}

function contentCell(children: Paragraph[]): TableCell {
  return new TableCell({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    borders: CELL_BORDERS,
    children: children.length > 0 ? children : [new Paragraph({})],
  });
}

function buildUpdateBlock(item: BriefingUpdate): Table {
  const titleDate = new Date(item.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const titleMeta = [
    titleDate,
    `Lead Official – ${item.submittedBy}`,
    item.leadPS ? `Lead PS – ${item.leadPS}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const bodyText = stripHtmlTags(item.body).slice(0, 1500);

  const question = item.questionToAG || 'Are you content to note this update?';

  const updateContentParagraphs: Paragraph[] = [
    new Paragraph({
      children: [
        new TextRun({ text: item.title, bold: true, size: 22, font: 'Arial' }),
        new TextRun({ text: ` [${titleMeta}]`, bold: true, size: 22, font: 'Arial' }),
      ],
    }),
    new Paragraph({
      spacing: { before: 120 },
      children: [new TextRun({ text: bodyText, size: 22, font: 'Arial' })],
    }),
    new Paragraph({
      spacing: { before: 120 },
      children: [
        new TextRun({ text: question, bold: true, size: 22, font: 'Arial', color: 'CC0000' }),
      ],
    }),
  ];

  const checkboxOptions = ['Agree', 'Noted', 'To discuss', 'Other'];
  const agCommentParagraphs: Paragraph[] = [
    ...checkboxOptions.map(
      (opt) =>
        new Paragraph({
          children: [
            new CheckBox({ checked: false, alias: opt }),
            new TextRun({ text: ` ${opt}`, size: 20, font: 'Arial' }),
          ],
        }),
    ),
    new Paragraph({ spacing: { before: 200 } }),
    new Paragraph({ spacing: { before: 200 } }),
    new Paragraph({ spacing: { before: 200 } }),
  ];

  const actioned = item.status === 'ps_approved' ? 'X' : '';

  return new Table({
    width: { size: 10000, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        children: [labelCell(['UPDATE']), contentCell(updateContentParagraphs)],
      }),
      new TableRow({
        children: [
          labelCell(['AG / SG', 'COMMENTS']),
          contentCell(agCommentParagraphs),
        ],
      }),
      new TableRow({
        children: [
          labelCell(['ACTIONED', 'BY PS?', '[Mark X if', 'actioned]']),
          contentCell([
            new Paragraph({
              children: [new TextRun({ text: actioned, size: 22, font: 'Arial' })],
            }),
          ]),
        ],
      }),
    ],
  });
}

export async function printBriefingGrid(
  items: BriefingUpdate[],
  date: string,
  coatOfArmsBase64: string,
) {
  const formattedDate = new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const crestImageData = Uint8Array.from(atob(coatOfArmsBase64), (c) => c.charCodeAt(0));

  const headerChildren: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: 'OFFICIAL-SENSITIVE',
          bold: true,
          size: 20,
          font: 'Arial',
          color: 'DC2626',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new ImageRun({
          data: crestImageData,
          transformation: { width: 100, height: 130 },
          type: 'png',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80 },
      children: [
        new TextRun({
          text: 'Attorney General’s Office',
          bold: true,
          size: 28,
          font: 'Arial',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 120, after: 40 },
      children: [
        new TextRun({
          text: 'AGO Tactical Updates',
          bold: true,
          size: 32,
          font: 'Arial',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
      children: [
        new TextRun({
          text: `Briefing for ${formattedDate}`,
          size: 24,
          font: 'Arial',
          color: '555555',
        }),
      ],
    }),
  ];

  const bodyChildren: (Paragraph | Table)[] = [];
  for (const item of items) {
    bodyChildren.push(buildUpdateBlock(item));
    bodyChildren.push(new Paragraph({ spacing: { after: 200 } }));
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 },
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
          },
        },
        children: [...headerChildren, ...bodyChildren],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = `AGO_Tactical_Updates_${date}.docx`;
  saveAs(blob, filename);
}
