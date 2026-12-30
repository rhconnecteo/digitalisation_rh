import { jsPDF } from "jspdf";

export const MVOLA_COLUMNS = [
  { key: "matricule", label: "Matricule", width: 17, max: 40 },
  { key: "nom", label: "Nom", width: 26, max: 100 },
  { key: "prenom", label: "Prénoms", width: 28, max: 100, optional: true },
  { key: "direction", label: "Direction", width: 32, max: 160 },
  { key: "fonction", label: "Fonction", width: 32, max: 160 },
  { key: "mvola", label: "Numéro MVola", width: 22, max: 40 },
  { key: "taux", label: "Taux (%)", width: 14 },
  { key: "date", label: "Date", width: 17 },
];

export const MAX_ROWS = 5000;
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const TITLE = "DEMANDE DE PAIEMENT D’UNE PARTIE DE SALAIRE PAR MVOLA";
const AMOUNT_BLANK = "........................................................";
const WORD_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const EXCEL_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const dateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" });
const rateFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 4, useGrouping: false });

function tidy(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function normalized(value) {
  return tidy(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

async function excel() {
  const module = await import("exceljs");
  return module.default ?? module;
}

export async function loadMvolaWorkbook(file) {
  if (!file || !/\.xlsx$/i.test(file.name)) throw new Error("Sélectionnez un classeur Excel .xlsx (sans macro).");
  if (!file.size) throw new Error("Le fichier Excel est vide.");
  if (file.size > MAX_FILE_BYTES) throw new Error("Le classeur dépasse 20 Mo. Enregistrez un fichier Excel plus léger.");
  const ExcelJS = await excel();
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error("Impossible de lire ce classeur. Vérifiez son format .xlsx et qu’il n’est pas protégé.");
  }
  const sheets = workbook.worksheets.filter(sheet => sheet.state === "visible" && sheet.actualRowCount > 0);
  if (!sheets.length) throw new Error("Aucune feuille contenant des données n’a été trouvée.");
  return { workbook, sheets: sheets.map(sheet => ({ id: sheet.id, name: sheet.name })) };
}

function rawValue(cell) {
  const value = cell.value;
  if (value == null || typeof value !== "object" || value instanceof Date) return value;
  if ("formula" in value || "sharedFormula" in value) {
    if (value.result == null) throw new Error("formule sans résultat enregistré");
    if (typeof value.result === "object" && !(value.result instanceof Date)) throw new Error("formule en erreur");
    return value.result;
  }
  if ("richText" in value) return value.richText.map(part => part.text).join("");
  if ("text" in value) return value.text;
  if ("error" in value) throw new Error("cellule Excel en erreur");
  throw new Error("valeur Excel non prise en charge");
}

function paddedText(value, cell) {
  if (typeof value === "number" && Number.isInteger(value) && /^0+$/.test(cell.numFmt ?? "")) {
    return String(value).padStart(cell.numFmt.length, "0");
  }
  return tidy(value);
}

function rateFrom(value, cell) {
  let rate;
  if (typeof value === "number") {
    rate = /%/.test(cell.numFmt ?? "") ? value * 100 : value;
  } else {
    const source = tidy(value).replace(/\s/g, "").replace(/%$/, "").replace(",", ".");
    if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(source)) throw new Error("indiquer un taux entre 0 et 100 %");
    rate = Number(source);
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) throw new Error("indiquer un taux entre 0 et 100 %");
  return rateFormatter.format(rate);
}

function validDate(year, month, day) {
  const result = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || year > 2200 || result.getUTCFullYear() !== year || result.getUTCMonth() !== month - 1 || result.getUTCDate() !== day) {
    throw new Error("date invalide (JJ/MM/AAAA)");
  }
  return result;
}

function dateFrom(value, date1904) {
  let result;
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) throw new Error("date invalide (JJ/MM/AAAA)");
    result = validDate(value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate());
  } else if (typeof value === "number" && Number.isFinite(value)) {
    const start = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
    const converted = new Date(start + Math.floor(value) * 86400000);
    result = validDate(converted.getUTCFullYear(), converted.getUTCMonth() + 1, converted.getUTCDate());
  } else {
    const source = tidy(value);
    let match = source.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (match) result = validDate(Number(match[1]), Number(match[2]), Number(match[3]));
    else {
      match = source.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
      if (!match) throw new Error("date attendue au format JJ/MM/AAAA");
      result = validDate(Number(match[3]), Number(match[2]), Number(match[1]));
    }
  }
  return dateFormatter.format(result);
}

function getCellData(cell, column, date1904) {
  const value = rawValue(cell);
  if (value == null || (typeof value === "string" && !tidy(value))) {
    if (column.optional) return "";
    throw new Error("champ obligatoire");
  }
  if (column.key === "taux") return rateFrom(value, cell);
  if (column.key === "date") return dateFrom(value, date1904);
  if (typeof value !== "string" && typeof value !== "number") throw new Error("texte attendu");
  const text = paddedText(value, cell);
  if (text.length > column.max) throw new Error(`maximum ${column.max} caractères`);
  if (column.key === "mvola") {
    // The payroll file uses the national number without the initial zero.
    // Accept the same number with a leading zero or spaces, but export nine digits.
    const number = text.replace(/\s/g, "").replace(/^0(?=3[468]\d{7}$)/, "");
    if (!/^3[468]\d{7}$/.test(number)) {
      throw new Error("9 chiffres, commençant par 34, 36 ou 38 (ex. 341234567)");
    }
    return number;
  }
  return text;
}

function firstValue(cell) {
  try { return normalized(rawValue(cell)); }
  catch { return ""; }
}

export function readMvolaSheet(workbook, sheetId) {
  const sheet = workbook.getWorksheet(Number(sheetId));
  if (!sheet) throw new Error("Feuille Excel introuvable.");
  const relevant = [];
  sheet.eachRow({ includeEmpty: false }, row => {
    if (MVOLA_COLUMNS.some((_, index) => {
      const cell = row.getCell(index + 1);
      return cell.value != null && (typeof cell.value !== "string" || tidy(cell.value) !== "");
    })) relevant.push(row);
  });
  const first = relevant[0];
  const firstHeader = first ? firstValue(first.getCell(1)) : "";
  const hasHeader = /^(matricule(?: du collaborateur| collaborateur)?|im|n[°o]? matricule)$/.test(firstHeader);
  const source = hasHeader ? relevant.slice(1) : relevant;
  if (source.length > MAX_ROWS) throw new Error(`Cette feuille contient ${source.length} lignes. Le maximum est de ${MAX_ROWS} demandes par lot ; divisez le fichier sans supprimer de données.`);
  const rows = source.map(row => {
    const record = { rowNumber: row.number, errors: [] };
    MVOLA_COLUMNS.forEach((column, index) => {
      const cell = row.getCell(index + 1);
      try {
        record[column.key] = getCellData(cell, column, workbook.properties.date1904);
      } catch (error) {
        record[column.key] = tidy(cell.text);
        record.errors.push(`${String.fromCharCode(65 + index)} · ${column.label} : ${error.message}`);
      }
    });
    return record;
  });
  const counts = new Map();
  rows.forEach(row => {
    const key = normalized(row.matricule);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return {
    rows,
    hasHeader,
    invalid: rows.filter(row => row.errors.length).length,
    duplicates: rows.filter(row => (counts.get(normalized(row.matricule)) ?? 0) > 1).length,
  };
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function downloadMvolaTemplate() {
  const ExcelJS = await excel();
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Demandes MVola", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = MVOLA_COLUMNS.map(column => ({
    header: column.label,
    key: column.key,
    width: column.width,
    style: { numFmt: column.key === "date" ? "dd/mm/yyyy" : column.key === "taux" ? "0.##" : "@" },
  }));
  const header = sheet.getRow(1);
  header.height = 25;
  header.font = { name: "Calibri", bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF52634B" } };
  header.alignment = { vertical: "middle" };
  sheet.autoFilter = "A1:H1";
  saveBlob(new Blob([await workbook.xlsx.writeBuffer()], { type: EXCEL_MIME }), "modele-paiement-mvola.xlsx");
}

// Keep the wording and unfilled handwritten amount line of the supplied model.
// Only values imported from Excel are bold, except the dates.
const normal = text => ({ text, bold: false });
const bold = text => ({ text, bold: true });

function fields(row) {
  return [
    ["Matricule", row.matricule],
    ["Nom", row.nom],
    ["Prénoms", row.prenom],
    ["Direction", row.direction],
    ["Fonction", row.fonction],
    ["Numéro MVola", row.mvola],
  ].map(([label, value]) => [normal(`${label} : `), bold(value)]);
}

function authorization(row) {
  return [
    normal("Donne l’autorisation au Service « Paie » de la Direction des Ressources Humaines de la société CONNECTEO, de payer "),
    bold(`${row.taux} %`),
    normal(` Ar (montant en lettres : ${AMOUNT_BLANK} Ariary) de mon salaire Base sur mon compte MVola.`),
  ];
}
const DECLARATION = "Je déclare avoir pris connaissance des conditions générales d’utilisation et de fonctionnement du Service MVola.";

function signatureLines(row) {
  return [
    `Fait à Antananarivo le ${row.date}`,
    `Reçu à la Direction des Ressources Humaines le ${row.date}`,
  ];
}

function checkRows(rows) {
  if (!rows.length || rows.length > MAX_ROWS || rows.some(row => row.errors.length)) {
    throw new Error("Le classeur doit contenir des lignes valides avant la génération.");
  }
}

export function createMvolaPdf(rows) {
  checkRows(rows);
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title: TITLE, subject: "Demandes MVola", creator: "Digi RH" });
  const x = 24;
  const width = 162;
  rows.forEach((row, index) => {
    if (index) pdf.addPage("a4");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.text(TITLE, x, 28, { maxWidth: width });
    pdf.setFont("times", "normal");
    pdf.setFontSize(12);
    let y = 47;
    function line(text, after = 5.3, lineHeight = 5.25) {
      // Wrap mixed-weight content using each run's actual font metrics.
      // A label and its employee value can share the same baseline.
      const runs = typeof text === "string" ? [normal(text)] : text;
      const lines = [[]];
      let used = 0;
      let pending = null;
      function measure(value, weight) {
        pdf.setFont("times", weight ? "bold" : "normal");
        return pdf.getTextWidth(value);
      }
      function append(value, weight) {
        const current = lines.at(-1);
        const last = current.at(-1);
        if (last?.bold === weight) {
          used -= measure(last.text, weight);
          last.text += value;
          used += measure(last.text, weight);
        } else {
          current.push({ text: value, bold: weight });
          used += measure(value, weight);
        }
      }
      function nextLine() {
        lines.push([]);
        used = 0;
        pending = null;
      }
      for (const run of runs) {
        for (const token of String(run.text ?? "").match(/\s+|\S+/g) ?? []) {
          if (/^\s+$/.test(token)) {
            if (used) pending = { text: token, bold: run.bold };
            continue;
          }
          const tokenWidth = measure(token, run.bold);
          const gap = pending ? measure(pending.text, pending.bold) : 0;
          if (used && used + gap + tokenWidth > width) nextLine();
          if (pending) append(pending.text, pending.bold);
          pending = null;
          if (tokenWidth <= width) append(token, run.bold);
          else {
            // An unusually long unbroken field must stay inside the page.
            for (const character of token) {
              if (used && used + measure(character, run.bold) > width) nextLine();
              append(character, run.bold);
            }
          }
        }
      }
      lines.forEach((parts, index) => {
        let left = x;
        for (const part of parts) {
          pdf.setFont("times", part.bold ? "bold" : "normal");
          pdf.text(part.text, left, y + index * lineHeight);
          left += pdf.getTextWidth(part.text);
        }
      });
      y += lines.length * lineHeight + after;
    }
    line("Je, soussigné,");
    fields(row).forEach(field => line(field));
    line(authorization(row), 3.5);
    line(DECLARATION, 10);
    line("Signature du salarié", 13);
    y += 4;
    signatureLines(row).forEach(text => line(text, 9));
    if (y > 285) throw new Error(`Ligne Excel ${row.rowNumber} : texte trop long pour la trame d’une page.`);
  });
  return { bytes: pdf.output("arraybuffer"), filename: "demandes-paiement-mvola.pdf", title: "Paiement MVola" };
}

export async function createMvolaWord(rows) {
  checkRows(rows);
  const { Document, Packer, Paragraph, TextRun } = await import("docx");
  const paragraphs = [];
  function paragraph(text, { before = 0, after = 0, title = false, pageBreakBefore = false } = {}) {
    return new Paragraph({
      pageBreakBefore,
      spacing: { before, after, line: 300 },
      children: (typeof text === "string" ? [normal(text)] : text).map(run => new TextRun({
        text: run.text, bold: title || run.bold, font: title ? "Arial" : "Times New Roman", size: title ? 22 : 24,
      })),
    });
  }
  rows.forEach((row, index) => {
    paragraphs.push(paragraph(TITLE, { title: true, after: 620, pageBreakBefore: index > 0 }));
    paragraphs.push(paragraph("Je, soussigné,", { after: 285 }));
    fields(row).forEach(field => paragraphs.push(paragraph(field, { after: 285 })));
    paragraphs.push(paragraph(authorization(row), { after: 180 }));
    paragraphs.push(paragraph(DECLARATION, { after: 740 }));
    paragraphs.push(paragraph("Signature du salarié", { after: 1000 }));
    signatureLines(row).forEach(text => paragraphs.push(paragraph(text, { after: 510 })));
  });
  const document = new Document({
    creator: "Digi RH",
    title: TITLE,
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1417, right: 1361, bottom: 1134, left: 1361 } } }, children: paragraphs }],
  });
  const blob = await Packer.toBlob(document);
  return { blob: new Blob([blob], { type: WORD_MIME }), filename: "demandes-paiement-mvola.docx", label: "Télécharger Word" };
}
