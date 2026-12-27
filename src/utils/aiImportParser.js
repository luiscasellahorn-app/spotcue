// Legacy compatibility wrapper — all new logic lives in importNormalizer.js.
export {
  buildExternalAiExtractionPrompt,
  extractJsonBlock,
  parseAiJsonToRawDraft,
  normalizeImportDraft,
  isNumericTargetName,
  normalizeCommand
} from './importNormalizer.js';
