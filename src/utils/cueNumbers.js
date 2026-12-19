// Smart theatre-grade cue & section point-numbering utilities (Stage 1+)

/**
 * Parses a pure numeric dot-separated cue number like "1", "1.2", or "1.1.3"
 * into an array of integer segments. Returns null for non-numeric/custom labels.
 */
export function parsePointSegments(raw) {
  const clean = String(raw ?? '').trim();
  if (!/^\d+(\.\d+)*$/.test(clean)) return null;
  return clean.split('.').map((n) => parseInt(n, 10));
}

/**
 * Compares two parsed point-segment arrays lexicographically by integer value.
 * Returns < 0 if a < b, 0 if equal, > 0 if a > b.
 */
export function comparePointSegments(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    if (i >= a.length) return -1;
    if (i >= b.length) return 1;
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

/**
 * Generates the next unique hierarchical point-numbered cue when duplicating a cue.
 * Examples:
 * - Duplicate "1" -> "1.1"; duplicate "1" again -> "1.2" ...
 * - Duplicate "1.1" (when "1.2" does NOT exist) -> "1.2"
 * - Duplicate "1.1" (when "1.1..1.5" already exist) -> "1.1.1" (branches under "1.1")
 * - Duplicate "1.1" again (when "1.1.1" and "1.2" exist) -> "1.1.2"
 * - Duplicate "1.1.1" (when "1.1.2" exists) -> "1.1.1.1"
 */
export function getNextDuplicateCueNum(sourceNum, existingCues = []) {
  const existingSet = new Set(
    (existingCues || []).map((c) => String(c.num ?? '').trim()).filter(Boolean)
  );
  const raw = String(sourceNum ?? '').trim();
  const segs = parsePointSegments(raw);

  if (segs && segs.length === 1) {
    let dec = 1;
    while (existingSet.has(`${segs[0]}.${dec}`)) {
      dec += 1;
    }
    return `${segs[0]}.${dec}`;
  }

  if (segs && segs.length >= 2) {
    const nextSibling = [...segs.slice(0, -1), segs[segs.length - 1] + 1].join('.');
    if (!existingSet.has(nextSibling)) {
      return nextSibling;
    }
    let k = 1;
    while (existingSet.has(`${raw}.${k}`)) {
      k += 1;
    }
    return `${raw}.${k}`;
  }

  // Fallback for custom non-numeric cue labels (e.g. "A", "A.1")
  const trailingDotMatch = /^(.*)\.(\d+)$/.exec(raw);
  if (trailingDotMatch) {
    const prefix = trailingDotMatch[1];
    const nextSibling = `${prefix}.${parseInt(trailingDotMatch[2], 10) + 1}`;
    if (!existingSet.has(nextSibling)) {
      return nextSibling;
    }
    let k = 1;
    while (existingSet.has(`${raw}.${k}`)) {
      k += 1;
    }
    return `${raw}.${k}`;
  }

  const safeBase = raw || '1';
  let k = 1;
  while (existingSet.has(`${safeBase}.${k}`)) {
    k += 1;
  }
  return `${safeBase}.${k}`;
}

/**
 * Computes the insertion index inside `cues` for a duplicated cue so hierarchical
 * point-numbered cues stay in natural ascending order (e.g. 1, 1.1, 1.1.1, 1.1.2, 1.2).
 */
export function findDuplicateInsertIndex(cues, sourceIdx, nextNum) {
  const src = cues[sourceIdx];
  const nextSegs = parsePointSegments(nextNum);
  const srcSegs = parsePointSegments(src?.num);
  if (!src || !nextSegs || !srcSegs) return sourceIdx + 1;

  // Determine grouping prefix:
  // If branched child of source (e.g. 1 -> 1.2 or 1.1 -> 1.1.1), group under srcSegs.
  // Else sibling of source (e.g. 1.1 -> 1.2), group under srcSegs parent.
  const rootSegs = nextSegs.length > srcSegs.length ? srcSegs : srcSegs.slice(0, -1);
  let insertIdx = sourceIdx + 1;

  while (insertIdx < cues.length) {
    const candidate = cues[insertIdx];
    if (candidate.sectionId !== src.sectionId) break;
    const candSegs = parsePointSegments(candidate.num);
    if (!candSegs || candSegs.length <= rootSegs.length) break;
    const sharesPrefix = rootSegs.every((seg, i) => candSegs[i] === seg);
    if (!sharesPrefix) break;
    if (comparePointSegments(candSegs, nextSegs) < 0) {
      insertIdx += 1;
    } else {
      break;
    }
  }
  return insertIdx;
}

/**
 * Inserts a new cue at the end of `targetSectionId` and ALWAYS assigns a whole integer cue number.
 * If inserting in an earlier section would collide with later cues, shifts subsequent integer bases +1
 * (e.g. inserting after 2 before 3..6 assigns "3" and shifts 3..6 -> 4..7, 3.1 -> 4.1).
 */
export function computeAddedCueList(orderedCues = [], targetSectionId, sections = [], newCueTemplate) {
  const secOrder = new Map((sections || []).map((s, idx) => [s.id, idx]));
  const targetSecIdx = secOrder.get(targetSectionId) ?? (sections?.length || 0);

  let insertIdx = orderedCues.length;
  let lastInTargetIdx = -1;
  for (let i = orderedCues.length - 1; i >= 0; i -= 1) {
    if (orderedCues[i].sectionId === targetSectionId) {
      lastInTargetIdx = i;
      break;
    }
  }

  if (lastInTargetIdx !== -1) {
    insertIdx = lastInTargetIdx + 1;
  } else {
    insertIdx = orderedCues.findIndex((c) => (secOrder.get(c.sectionId) ?? 9999) > targetSecIdx);
    if (insertIdx === -1) insertIdx = orderedCues.length;
  }

  const prevMaxInt = orderedCues.slice(0, insertIdx).reduce((acc, c) => {
    const segs = parsePointSegments(c.num);
    if (!segs) return acc;
    return Math.max(acc, segs[0]);
  }, 0);

  const assignedInt = prevMaxInt + 1;
  const hasCollision = orderedCues.slice(insertIdx).some((c) => {
    const segs = parsePointSegments(c.num);
    return segs && segs[0] >= assignedInt;
  });

  const newCue = {
    ...newCueTemplate,
    sectionId: targetSectionId,
    num: String(assignedInt)
  };

  const result = [];
  for (let i = 0; i < orderedCues.length; i += 1) {
    if (i === insertIdx) {
      result.push(newCue);
    }
    const c = orderedCues[i];
    if (hasCollision && i >= insertIdx) {
      const segs = parsePointSegments(c.num);
      if (segs && segs[0] >= assignedInt) {
        const shifted = [segs[0] + 1, ...segs.slice(1)].join('.');
        result.push({ ...c, num: shifted });
        continue;
      }
    }
    result.push(c);
  }
  if (insertIdx === orderedCues.length) {
    result.push(newCue);
  }

  return { cues: result, newCue };
}

/**
 * Generates a numbered title when adding a section at the end OR inserting between two sections.
 * - Appending at the end -> next padded integer (e.g. "03 - New Section")
 * - Inserting between Section "01 - Overture" and "02 - Act I" -> "01.1 - New Section"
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

  const prevTitle = String(list[afterIdx]?.title || '').trim();
  const prevMatch = /^(\d+)(?:\.(\d+))?/.exec(prevTitle);
  if (!prevMatch) {
    return baseLabel;
  }

  const basePrefix = prevMatch[1];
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
