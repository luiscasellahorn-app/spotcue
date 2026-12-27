// Pure offline readers for CSV, TSV, HTML clipboard tables, .xlsx, .docx, and public Google Sheets links.
// Works in both browser and Node 22 without third-party dependencies.

import { readZipEntries, getZipEntryText } from './ooxmlZip.js';

function decodeXmlEntities(str) {
  if (!str) return '';
  return String(str)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseAttributes(attrString) {
  const attrs = {};
  if (!attrString) return attrs;
  const re = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(attrString)) !== null) {
    attrs[m[1]] = decodeXmlEntities(m[2] !== undefined ? m[2] : m[3]);
  }
  return attrs;
}

function colRefToIndex(ref) {
  const match = String(ref || '').match(/^([A-Za-z]+)/);
  if (!match) return -1;
  const letters = match[1].toUpperCase();
  let idx = 0;
  for (let i = 0; i < letters.length; i += 1) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function detectDelimiter(text) {
  const sampleLines = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < text.length && sampleLines.length < 8; i += 1) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      cur += ch;
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (cur.trim()) sampleLines.push(cur);
      cur = '';
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
    } else {
      cur += ch;
    }
  }
  if (cur.trim() && sampleLines.length < 8) sampleLines.push(cur);

  const candidates = ['\t', ';', ','];
  let best = ',';
  let bestScore = -1;

  for (const sep of candidates) {
    let counts = [];
    for (const line of sampleLines) {
      let count = 0;
      let q = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
          if (q && line[i + 1] === '"') i += 1;
          else q = !q;
        } else if (ch === sep && !q) {
          count += 1;
        }
      }
      counts.push(count);
    }
    const total = counts.reduce((a, b) => a + b, 0);
    if (total === 0) continue;
    const avg = total / counts.length;
    const nonZero = counts.filter((c) => c > 0).length;
    const score = avg * nonZero + (sep === '\t' ? 0.5 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = sep;
    }
  }
  return best;
}

/**
 * Full RFC-4180 delimited text parser (BOM stripping, auto delimiter, multiline quotes, escaped "").
 */
export function parseDelimitedText(rawText) {
  const cleaned = String(rawText || '').replace(/^\uFEFF/, '');
  if (!cleaned.trim()) return [];
  const sep = detectDelimiter(cleaned);

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === sep) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      if (ch === '\r' && cleaned[i + 1] === '\n') i += 1;
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  // Drop fully trailing/empty blank lines
  return rows.filter((r) => r.some((cell) => String(cell || '').trim() !== ''));
}

/**
 * Extracts rows from an HTML table (e.g., copied from Excel, Google Sheets, Numbers or Word).
 */
export function parseHtmlTableToRows(html) {
  const raw = String(html || '');
  if (!raw || !/<table[\s>]/i.test(raw)) return [];

  if (typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(raw, 'text/html');
      const table = doc.querySelector('table');
      if (table) {
        const out = [];
        table.querySelectorAll('tr').forEach((tr) => {
          const cells = [];
          tr.querySelectorAll('th, td').forEach((td) => {
            cells.push(String(td.textContent || '').replace(/\s+/g, ' ').trim());
          });
          if (cells.some((c) => c !== '')) out.push(cells);
        });
        return out;
      }
    } catch {
      // Fallback below
    }
  }

  const out = [];
  const tableMatch = raw.match(/<table[^>]*>([\s\S]*?)<\/table>/i);
  if (!tableMatch) return [];
  const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let trM;
  while ((trM = trRe.exec(tableMatch[1])) !== null) {
    const cells = [];
    const cellRe = /<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
    let cM;
    while ((cM = cellRe.exec(trM[1])) !== null) {
      const stripped = decodeXmlEntities(
        cM[1]
          .replace(/<br\s*\/?>/gi, ' ')
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim()
      );
      cells.push(stripped);
    }
    if (cells.some((c) => c !== '')) out.push(cells);
  }
  return out;
}

function isLegacyXlsBuffer(bytes) {
  if (!bytes || bytes.byteLength < 8) return false;
  return (
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  );
}

function parseSharedStringsXml(xmlText) {
  if (!xmlText) return [];
  const strings = [];
  const siRe = /<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g;
  let siM;
  while ((siM = siRe.exec(xmlText)) !== null) {
    const body = siM[1];
    // Strip phonetic reading blocks (<rPh>...</rPh>) so Japanese/CJK metadata doesn't pollute cells
    const cleanBody = body.replace(/<rPh[\s\S]*?<\/rPh>/g, '');
    const parts = [];
    const tRe = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let tM;
    while ((tM = tRe.exec(cleanBody)) !== null) {
      parts.push(decodeXmlEntities(tM[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function parseWorkbookRelationships(xmlText) {
  const relMap = new Map();
  if (!xmlText) return relMap;
  const relRe = /<Relationship\b([^>]*?)\/?\s*>/g;
  let m;
  while ((m = relRe.exec(xmlText)) !== null) {
    const attrs = parseAttributes(m[1]);
    if (attrs.Id && attrs.Target) {
      let target = attrs.Target.replace(/\\/g, '/').replace(/^\/+/, '');
      if (!target.startsWith('xl/')) {
        target = `xl/${target.replace(/^\.\//, '')}`;
      }
      relMap.set(attrs.Id, target);
    }
  }
  return relMap;
}

function parseWorkbookSheetsMeta(workbookXml, relMap) {
  const sheets = [];
  const sheetRe = /<sheet\b([^>]*?)\/?\s*>/g;
  let m;
  let idx = 1;
  while ((m = sheetRe.exec(workbookXml)) !== null) {
    const attrs = parseAttributes(m[1]);
    const name = attrs.name || `Sheet ${idx}`;
    const rid = attrs['r:id'] || attrs.id || '';
    const target = relMap.get(rid) || `xl/worksheets/sheet${idx}.xml`;
    sheets.push({ name, target });
    idx += 1;
  }
  return sheets;
}

function parseWorksheetXml(xmlText, sharedStrings) {
  const rows = [];
  const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rowM;
  while ((rowM = rowRe.exec(xmlText)) !== null) {
    const rowBody = rowM[2];
    const rowArr = [];
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cM;
    let fallbackCol = 0;

    while ((cM = cellRe.exec(rowBody)) !== null) {
      const attrs = parseAttributes(cM[1]);
      const body = cM[2] || '';
      const colIdx = attrs.r ? colRefToIndex(attrs.r) : fallbackCol;
      const targetCol = colIdx >= 0 ? colIdx : fallbackCol;
      fallbackCol = targetCol + 1;

      while (rowArr.length < targetCol) rowArr.push('');

      const type = attrs.t || '';
      let val = '';
      if (type === 's') {
        const vMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
        const sIdx = vMatch ? parseInt(vMatch[1].trim(), 10) : -1;
        val = sIdx >= 0 && sIdx < sharedStrings.length ? sharedStrings[sIdx] : '';
      } else if (type === 'inlineStr') {
        const parts = [];
        const tRe = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
        let tM;
        while ((tM = tRe.exec(body)) !== null) {
          parts.push(decodeXmlEntities(tM[1]));
        }
        val = parts.join('');
      } else if (type === 'str') {
        const vMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
        val = vMatch ? decodeXmlEntities(vMatch[1]) : '';
      } else if (type === 'b') {
        const vMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
        val = vMatch && vMatch[1].trim() === '1' ? 'TRUE' : 'FALSE';
      } else {
        const vMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
        val = vMatch ? decodeXmlEntities(vMatch[1]).trim() : '';
      }
      rowArr[targetCol] = String(val ?? '').trim();
    }

    if (rowArr.some((cell) => cell !== '')) {
      rows.push(rowArr);
    }
  }

  // Pad rows to uniform width
  const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return rows.map((r) => {
    if (r.length >= maxCols) return r;
    const copy = [...r];
    while (copy.length < maxCols) copy.push('');
    return copy;
  });
}

/**
 * Pure offline Excel (.xlsx) reader.
 */
export async function parseXlsxBuffer(arrayBuffer) {
  const bytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  if (isLegacyXlsBuffer(bytes)) {
    return { ok: false, error: 'LEGACY_XLS_UNSUPPORTED' };
  }

  let entries;
  try {
    entries = await readZipEntries(bytes);
  } catch {
    return { ok: false, error: 'INVALID_XLSX' };
  }

  const workbookXml = getZipEntryText(entries, 'xl/workbook.xml');
  if (!workbookXml) {
    return { ok: false, error: 'INVALID_XLSX' };
  }

  const relsXml = getZipEntryText(entries, 'xl/_rels/workbook.xml.rels');
  const sharedStringsXml = getZipEntryText(entries, 'xl/sharedStrings.xml');
  const relMap = parseWorkbookRelationships(relsXml);
  const sharedStrings = parseSharedStringsXml(sharedStringsXml);
  const sheetMetas = parseWorkbookSheetsMeta(workbookXml, relMap);

  const sheets = [];
  for (const meta of sheetMetas) {
    const sheetXml = getZipEntryText(entries, meta.target);
    if (!sheetXml) continue;
    const rows = parseWorksheetXml(sheetXml, sharedStrings);
    if (rows.length > 0) {
      sheets.push({ name: meta.name, rows });
    }
  }

  if (sheets.length === 0) {
    return { ok: false, error: 'EMPTY_WORKBOOK' };
  }
  return { ok: true, kind: 'xlsx', sheets };
}

/**
 * Pure offline Word (.docx) table extractor.
 * Extracts structured <w:tbl> tables without uploading anything.
 */
export async function parseDocxBuffer(arrayBuffer) {
  const bytes = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  let entries;
  try {
    entries = await readZipEntries(bytes);
  } catch {
    return { ok: false, error: 'INVALID_DOCX' };
  }

  const docXml = getZipEntryText(entries, 'word/document.xml');
  if (!docXml) {
    return { ok: false, error: 'INVALID_DOCX' };
  }

  const tables = [];
  const tblRe = /<w:tbl\b[^>]*>([\s\S]*?)<\/w:tbl>/g;
  let tblM;
  let tblIdx = 1;
  while ((tblM = tblRe.exec(docXml)) !== null) {
    const rows = [];
    const trRe = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g;
    let trM;
    while ((trM = trRe.exec(tblM[1])) !== null) {
      const cells = [];
      const tcRe = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g;
      let tcM;
      while ((tcM = tcRe.exec(trM[1])) !== null) {
        const paraTexts = [];
        const pRe = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
        let pM;
        while ((pM = pRe.exec(tcM[1])) !== null) {
          const tParts = [];
          const tRe = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
          let tM;
          while ((tM = tRe.exec(pM[1])) !== null) {
            tParts.push(decodeXmlEntities(tM[1]));
          }
          const line = tParts.join('').trim();
          if (line) paraTexts.push(line);
        }
        cells.push(paraTexts.join(' ').trim());
      }
      if (cells.some((c) => c !== '')) rows.push(cells);
    }

    if (rows.length >= 2) {
      const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
      const padded = rows.map((r) => {
        const copy = [...r];
        while (copy.length < maxCols) copy.push('');
        return copy;
      });
      tables.push({ name: `Table ${tblIdx}`, rows: padded });
      tblIdx += 1;
    }
  }

  if (tables.length === 0) {
    return { ok: false, error: 'NO_DOCX_TABLES' };
  }
  return { ok: true, kind: 'docx', sheets: tables };
}

/**
 * Extracts spreadsheetId and optional gid from a Google Sheets URL.
 */
export function parseGoogleSheetsUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  const idMatch = trimmed.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/i);
  if (!idMatch) return null;
  const gidMatch = trimmed.match(/[?&#]gid=(\d+)/i);
  return {
    spreadsheetId: idMatch[1],
    gid: gidMatch ? gidMatch[1] : '0'
  };
}

/**
 * Attempts to read a publicly shared Google Sheet as CSV (client-side, no backend).
 * Fails honestly when private / blocked by CORS or returning Google's HTML login page.
 */
export async function fetchGoogleSheetsCsv(rawUrl) {
  const parsed = parseGoogleSheetsUrl(rawUrl);
  if (!parsed) {
    return { ok: false, error: 'GOOGLE_SHEET_INVALID_URL' };
  }

  const csvUrl = `https://docs.google.com/spreadsheets/d/${parsed.spreadsheetId}/gviz/tq?tqx=out:csv&gid=${parsed.gid}`;
  try {
    const res = await fetch(csvUrl, { cache: 'no-store' });
    if (!res.ok) {
      return { ok: false, error: 'GOOGLE_SHEET_PRIVATE' };
    }
    const text = await res.text();
    const head = text.trim().slice(0, 200).toLowerCase();
    if (!text.trim() || head.startsWith('<!doctype html') || head.startsWith('<html')) {
      return { ok: false, error: 'GOOGLE_SHEET_PRIVATE' };
    }
    const rows = parseDelimitedText(text);
    if (rows.length < 2) {
      return { ok: false, error: 'EMPTY_SHEET' };
    }
    return {
      ok: true,
      kind: 'sheets',
      sheets: [{ name: 'Google Sheets', rows }]
    };
  } catch {
    return { ok: false, error: 'GOOGLE_SHEET_PRIVATE' };
  }
}

/**
 * Generates a UTF-8 BOM CSV template ready for Excel / Google Sheets.
 */
export function buildSpotcueCsvTemplate(lang = 'es') {
  const isEs = lang === 'es';
  const headers = isEs
    ? [
        'Sección',
        'Cue',
        'Tiempo',
        'LX',
        'Visual',
        'Pie de entrada',
        'Nota general del cue',
        'FS 1 Acción',
        'FS 1 Personaje',
        'FS 1 Posición',
        'FS 1 Intensidad',
        'FS 1 Duración',
        'FS 1 Tamaño',
        'FS 1 Color',
        'FS 1 Nota del seguidor',
        'FS 2 Acción',
        'FS 2 Personaje',
        'FS 2 Posición',
        'FS 2 Intensidad',
        'FS 2 Duración',
        'FS 2 Tamaño',
        'FS 2 Color',
        'FS 2 Nota del seguidor'
      ]
    : [
        'Section',
        'Q#',
        'Time',
        'LX',
        'Visual',
        'Trigger',
        'General cue note',
        'FS 1 Action',
        'FS 1 Target',
        'FS 1 Position',
        'FS 1 Intensity',
        'FS 1 Duration',
        'FS 1 Size',
        'FS 1 Color',
        'FS 1 Followspot note',
        'FS 2 Action',
        'FS 2 Target',
        'FS 2 Position',
        'FS 2 Intensity',
        'FS 2 Duration',
        'FS 2 Size',
        'FS 2 Color',
        'FS 2 Followspot note'
      ];

  const rows = isEs
    ? [
        [
          '01 - Obertura',
          '1',
          '00:45',
          '10',
          '',
          'Sube presentador por centro',
          'Entrada suave con orquesta',
          'FADE IN',
          'Presentador',
          'DSC',
          '75%',
          '2s',
          'Cintura',
          'L201 + FROST',
          'Borde suave en podio',
          'STANDBY',
          'Solista',
          'CS',
          '',
          '',
          'Cuerpo entero',
          'L205',
          ''
        ],
        [
          '01 - Obertura',
          '2',
          '01:30',
          '14',
          '',
          'Corte seco transición',
          '',
          'SNAP OUT',
          '',
          '',
          'OFF',
          '0s',
          '',
          '',
          '',
          'FADE IN',
          'Solista',
          'CS',
          'FULL',
          '2s',
          'Cuerpo entero',
          'L205 + CTO',
          ''
        ]
      ]
    : [
        [
          '01 - Overture',
          '1',
          '00:45',
          '10',
          '',
          'Host enters center stage',
          'Warm orchestral hit',
          'FADE IN',
          'Host',
          'DSC',
          '75%',
          '2s',
          'Waist',
          'L201 + FROST',
          'Soft edge on podium',
          'STANDBY',
          'Soloist',
          'CS',
          '',
          '',
          'Full Body',
          'L205',
          ''
        ],
        [
          '01 - Overture',
          '2',
          '01:30',
          '14',
          '',
          'Hard cut transition',
          '',
          'SNAP OUT',
          '',
          '',
          'OFF',
          '0s',
          '',
          '',
          '',
          'FADE IN',
          'Soloist',
          'CS',
          'FULL',
          '2s',
          'Full Body',
          'L205 + CTO',
          ''
        ]
      ];

  const escapeCell = (v) => {
    const s = String(v ?? '');
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  return '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCell).join(',')).join('\r\n');
}
