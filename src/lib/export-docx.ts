import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { capitalize, type ExportData, type ExportTask, NO_TASKS } from "./export-text";
import { groupByPerson } from "./people";

export function toDocx({ summary, tasks }: ExportData): Promise<Blob> {
  const document = new Document({
    title: "Итоги встречи",
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 24 } },
        heading1: { run: { size: 36, bold: true, color: "17181A" } },
        heading2: { run: { size: 28, bold: true, color: "17181A" } },
      },
    },
    sections: [
      {
        children: [
          ...(summary === undefined
            ? []
            : [
                heading("Резюме встречи"),
                ...summary.split("\n").map((line) => new Paragraph({ text: line })),
              ]),
          ...(tasks ? [heading("Задачи"), ...groupByPerson(tasks).flatMap(personParagraphs)] : []),
          ...(tasks?.length === 0 ? [new Paragraph({ text: NO_TASKS })] : []),
        ],
      },
    ],
  });

  return Packer.toBlob(document);
}

function heading(text: string): Paragraph {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { before: 320, after: 160 } });
}

function personParagraphs({ name, items }: { name: string; items: ExportTask[] }): Paragraph[] {
  return [
    new Paragraph({
      text: name,
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 80 },
      keepNext: true,
    }),
    ...items.map(
      ({ title, deadline }) =>
        new Paragraph({
          children: [
            new TextRun(capitalize(title)),
            new TextRun({ text: `Срок: ${deadline ?? "не назван"}`, break: 1, color: "5C5D60" }),
          ],
          bullet: { level: 0 },
          spacing: { after: 80 },
          keepLines: true,
        }),
    ),
  ];
}
