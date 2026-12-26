import pdfMake from "pdfmake/build/pdfmake";
import fonts from "pdfmake/build/vfs_fonts";
import type { Content } from "pdfmake/interfaces";
import { capitalize, type ExportData, type ExportTask, NO_TASKS } from "./export-text";
import { groupByPerson } from "./people";

// Шрифт Roboto встраивается в файл: в стандартных шрифтах PDF нет кириллицы.
pdfMake.addVirtualFileSystem(fonts);

export function toPdf({ summary, tasks }: ExportData): Promise<Blob> {
  const content: Content[] = [];
  if (summary !== undefined) {
    content.push({ text: "Резюме встречи", style: "heading" });
    content.push({ text: summary, margin: [0, 0, 0, 24] });
  }
  if (tasks) {
    content.push({ text: "Задачи", style: "heading" });
    if (tasks.length === 0) content.push({ text: NO_TASKS });
    for (const { name, items } of groupByPerson(tasks)) {
      // Имя не должно остаться внизу страницы без задач.
      content.push({ text: name, style: "person", headlineLevel: 1 });
      content.push({ ul: items.map(taskContent), margin: [0, 0, 0, 12] });
    }
  }

  return pdfMake
    .createPdf({
      info: { title: "Итоги встречи" },
      pageMargins: [56, 56, 56, 56],
      defaultStyle: { fontSize: 11, lineHeight: 1.3 },
      styles: {
        heading: { fontSize: 18, bold: true, margin: [0, 0, 0, 8] },
        person: { fontSize: 13, bold: true, margin: [0, 0, 0, 4] },
      },
      pageBreakBefore: (node, nodes) =>
        node.headlineLevel === 1 && nodes.getFollowingNodesOnPage().length === 0,
      content,
    })
    .getBlob();
}

function taskContent({ title, deadline }: ExportTask): Content {
  return {
    margin: [0, 0, 0, 6],
    unbreakable: true,
    stack: [
      { text: capitalize(title) },
      { text: `Срок: ${deadline ?? "не назван"}`, color: "#5c5d60" },
    ],
  };
}
