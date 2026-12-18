// Smart theatre-grade cue & section point-numbering utilities (Stage 1+)

/**
 * Generates the next unique point-numbered cue when duplicating a cue.
 * Examples:
 * - Duplicate "1" -> "1.1"
 * - Duplicate "1" again (when "1.1" exists) -> "1.2" ... up to "1.99"+
 * - Duplicate "1.1" -> "1.2"
 * - Duplicate "1.5" -> "1.6" (never "1.5.5", never collides with existing cue numbers)
 */
export function getNextDuplicateCueNum(sourceNum, existingCues = []) {
  const existingSet = new Set(
    (existingCues || []).map((c) => String(c.num ?? '').trim()).filter(Boolean)
  );
  const raw = String(sourceNum ?? '').trim();

  // Case 1: Integer cue number (e.g. "1", "12")
  const intMatch = /^(\d+)$/.exec(raw);
  if (intMatch) {
    const base = intMatch[1];
    let dec = 1;
    while (existingSet.has(`${base}.${dec}`)) {
      dec += 1;
    }
    return `${base}.${dec}`;
  }

  // Case 2: Point-numbered cue (e.g. "1.1", "1.5", "12.3")
  const pointMatch = /^(\d+)\.(\d+)$/.exec(raw);
  if (pointMatch) {
    const base = pointMatch[1];
    let dec = parseInt(pointMatch[2], 10) + 1;
    while (existingSet.has(`${base}.${dec}`)) {
      dec += 1;
    }
    return `${base}.${dec}`;
  }

  // Case 3: Custom prefix ending with .<digits> (e.g. "A.1")
  const trailingDotMatch = /^(.*)\.(\d+)$/.exec(raw);
  if (trailingDotMatch) {
    const prefix = trailingDotMatch[1];
    let dec = parseInt(trailingDotMatch[2], 10) + 1;
    while (existingSet.has(`${prefix}.${dec}`)) {
      dec += 1;
    }
    return `${prefix}.${dec}`;
  }

  // Case 4: Any other custom string (e.g. "Pre-1", "A")
  const safeBase = raw || '1';
  let dec = 1;
  while (existingSet.has(`${safeBase}.${dec}`)) {
    dec += 1;
  }
  return `${safeBase}.${dec}`;
}

/**
 * Computes the insertion index inside `cues` for a duplicated cue so consecutive
 * point-numbered duplicates stay in natural ascending order (1, 1.1, 1.2, 1.3).
 */
export function findDuplicateInsertIndex(cues, sourceIdx, nextNum) {
  const src = cues[sourceIdx];
  const pointMatch = /^(\d+)\.(\d+)$/.exec(String(nextNum).trim());
  if (!src || !pointMatch) return sourceIdx + 1;

  const targetBase = pointMatch[1];
  const targetDec = parseInt(pointMatch[2], 10);
  let insertIdx = sourceIdx + 1;

  while (insertIdx < cues.length) {
    const candidate = cues[insertIdx];
    if (candidate.sectionId !== src.sectionId) break;
    const candMatch = /^(\d+)\.(\d+)$/.exec(String(candidate.num ?? '').trim());
    if (!candMatch || candMatch[1] !== targetBase) break;
    const candDec = parseInt(candMatch[2], 10);
    if (candDec < targetDec) {
      insertIdx += 1;
    } else {
      break;
    }
  }
  return insertIdx;
}

/**
 * Generates the cue number when adding a new cue to a section.
 * - If no cues follow the insertion point (last section / end of show): next whole integer (max + 1).
 * - If cues exist in later sections (inserting in the middle of the show): point number after
 *   the immediately preceding cue (e.g. "2.1", "2.2") so cue order stays monotonic until Renumber.
 */
export function getNextAddedCueNum(orderedCues = [], targetSectionId, sections = []) {
  const secOrder = new Map((sections || []).map((s, idx) => [s.id, idx]));
  const targetSecIdx = secOrder.get(targetSectionId) ?? (sections?.length || 0);

  const hasLaterCues = orderedCues.some(
    (c) => (secOrder.get(c.sectionId) ?? -1) > targetSecIdx
  );

  if (!hasLaterCues) {
    const maxInt = orderedCues.reduce((acc, c) => {
      const m = /^(\d+)/.exec(String(c.num ?? '').trim());
      if (!m) return acc;
      const n = parseInt(m[1], 10);
      return Number.isFinite(n) ? Math.max(acc, n) : acc;
    }, 0);
    return String(maxInt + 1);
  }

  // Inserting before later sections: find last cue at or before targetSectionId
  let prevCue = null;
  for (let i = 0; i < orderedCues.length; i += 1) {
    const c = orderedCues[i];
    const cSecIdx = secOrder.get(c.sectionId) ?? -1;
    if (cSecIdx <= targetSecIdx) {
      prevCue = c;
    }
  }

  if (prevCue) {
    return getNextDuplicateCueNum(prevCue.num, orderedCues);
  }

  // Empty first section with cues only in later sections
  const existingSet = new Set(orderedCues.map((c) => String(c.num ?? '').trim()));
  let dec = 1;
  while (existingSet.has(`0.${dec}`)) dec += 1;
  return `0.${dec}`;
}

/**
 * Generates a numbered title when adding a section at the end OR inserting between two sections.
 * - Appending at the end -> next padded integer (e.g. "03 - New Section")
 * - Inserting between Section "01 - Overture" and "02 - Act I" -> "01.1 - New Section"
 *   (or "01.2", etc., preserving existing section numbers until user edits or renumbers).
 */
export function getNextInsertedSectionTitle(sections = [], afterSectionId = null, baseLabel = 'New Section') {
  const list = sections || [];
  const afterIdx =
    afterSectionId !== null && afterSectionId !== undefined
      ? list.findIndex((s) => s.id === afterSectionId)
      : -1;

  const isInsertingBetween = afterIdx >= 0 && afterIdx < list.length - 1;

  if (!isInsertingBetween) {
    const maxNum = list.reduce((acc, s) => {
      const m = /^(\d+)/.exec(String(s.title || '').trim());
      if (!m) return acc;
      const n = parseInt(m[1], 10);
      return Number.isFinite(n) ? Math.max(acc, n) : acc;
    }, list.length);
    const nextNum = String(maxNum + 1).padStart(2, '0');
    return `${nextNum} - ${baseLabel}`;
  }

  // Inserting between sections[afterIdx] and sections[afterIdx + 1]
  const prevTitle = String(list[afterIdx]?.title || '').trim();
  const prevMatch = /^(\d+)(?:\.(\d+))?/.exec(prevTitle);
  if (!prevMatch) {
    return baseLabel;
  }

  const basePrefix = prevMatch[1]; // preserves zero padding like "01"
  const startDec = prevMatch[2] ? parseInt(prevMatch[2], 10) + 1 : 1;

  const existingPrefixes = new Set(
    list
      .map((s) => {
        const m = /^(\d+(?:\.\d+)?)/.exec(String(s.title || '').trim());
        return m ? m[1] : '';
      })
      .filter(Boolean)
  );

  let dec = startDec;
  while (existingPrefixes.has(`${basePrefix}.${dec}`)) {
    dec += 1;
  }
  return `${basePrefix}.${dec} - ${baseLabel}`;
}
