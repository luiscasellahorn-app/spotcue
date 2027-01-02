// Minimal zero-dependency ZIP reader for OOXML (.xlsx / .docx) files.
// Uses native Web Streams DecompressionStream('deflate-raw') — works offline in browsers & Node 22.

const EOCD_SIG = 0x06054b50;
const CDH_SIG = 0x02014b50;
const LFH_SIG = 0x04034b50;

export const MAX_ZIP_BYTES = 15 * 1024 * 1024;
export const MAX_ZIP_ENTRIES = 500;
export const MAX_ENTRY_UNCOMPRESSED_BYTES = 25 * 1024 * 1024;
export const MAX_TOTAL_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;

const utf8Decoder = new TextDecoder('utf-8');

function createLimitError(message) {
  const err = new Error(message);
  err.code = 'ZIP_LIMIT_EXCEEDED';
  return err;
}

export function decodeUtf8(bytes) {
  if (!bytes) return '';
  return utf8Decoder.decode(bytes);
}

async function inflateRaw(compressedBytes, maxBytes = MAX_ENTRY_UNCOMPRESSED_BYTES) {
  if (typeof DecompressionStream === 'undefined') {
    const err = new Error('DecompressionStream is unavailable in this environment');
    err.code = 'ZIP_DEFLATE_UNSUPPORTED';
    throw err;
  }
  if (maxBytes < 0) {
    throw createLimitError('ZIP uncompressed size exceeds allowed limit');
  }

  const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        throw createLimitError(`ZIP entry exceeds uncompressed size limit (${maxBytes} bytes)`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const result = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

function findEocdOffset(view) {
  const minOffset = Math.max(0, view.byteLength - 65557);
  for (let i = view.byteLength - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === EOCD_SIG) {
      return i;
    }
  }
  return -1;
}

/**
 * Reads all non-directory entries of a ZIP archive into a Map keyed by entry path.
 * Also supports case-insensitive lookups via getZipEntry().
 * Enforces strict size and entry count limits to prevent Zip Bombs.
 */
export async function readZipEntries(input) {
  const bytes =
    input instanceof Uint8Array
      ? input
      : input instanceof ArrayBuffer
        ? new Uint8Array(input)
        : null;

  if (!bytes || bytes.byteLength < 22) {
    const err = new Error('Invalid ZIP archive');
    err.code = 'INVALID_ZIP';
    throw err;
  }

  if (bytes.byteLength > MAX_ZIP_BYTES) {
    throw createLimitError(`ZIP archive exceeds maximum size (${MAX_ZIP_BYTES} bytes)`);
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocdOffset = findEocdOffset(view);
  if (eocdOffset === -1) {
    const err = new Error('ZIP end-of-central-directory record not found');
    err.code = 'INVALID_ZIP';
    throw err;
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw createLimitError(`ZIP archive exceeds maximum entry count (${MAX_ZIP_ENTRIES})`);
  }

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const entries = new Map();
  let totalUncompressedBytes = 0;

  let cursor = cdOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > bytes.byteLength || view.getUint32(cursor, true) !== CDH_SIG) {
      break;
    }
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const nameStart = cursor + 46;
    const rawName = decodeUtf8(bytes.subarray(nameStart, nameStart + nameLen));
    cursor = nameStart + nameLen + extraLen + commentLen;

    if (!rawName || rawName.endsWith('/')) continue;

    if (
      localHeaderOffset + 30 > bytes.byteLength ||
      view.getUint32(localHeaderOffset, true) !== LFH_SIG
    ) {
      continue;
    }

    const lfhNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lfhExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.byteLength) continue;

    const remainingTotal = MAX_TOTAL_UNCOMPRESSED_BYTES - totalUncompressedBytes;
    const allowedEntryBytes = Math.min(MAX_ENTRY_UNCOMPRESSED_BYTES, remainingTotal);

    const slice = bytes.subarray(dataStart, dataEnd);
    let content;
    if (method === 0) {
      if (slice.byteLength > allowedEntryBytes) {
        throw createLimitError(
          `ZIP entry exceeds uncompressed size limit (${allowedEntryBytes} bytes)`
        );
      }
      content = new Uint8Array(slice);
    } else if (method === 8) {
      content = await inflateRaw(slice, allowedEntryBytes);
    } else {
      const err = new Error(`Unsupported ZIP compression method: ${method}`);
      err.code = 'ZIP_UNSUPPORTED_METHOD';
      throw err;
    }

    totalUncompressedBytes += content.byteLength;
    if (totalUncompressedBytes > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw createLimitError(
        `ZIP archive exceeds total uncompressed limit (${MAX_TOTAL_UNCOMPRESSED_BYTES} bytes)`
      );
    }

    const normalizedPath = rawName.replace(/\\/g, '/').replace(/^\/+/, '');
    entries.set(normalizedPath, content);
    entries.set(normalizedPath.toLowerCase(), content);
  }

  return entries;
}

export function getZipEntry(entries, path) {
  if (!entries || !path) return null;
  const clean = String(path).replace(/\\/g, '/').replace(/^\/+/, '');
  return entries.get(clean) || entries.get(clean.toLowerCase()) || null;
}

export function getZipEntryText(entries, path) {
  const raw = getZipEntry(entries, path);
  return raw ? decodeUtf8(raw) : '';
}
