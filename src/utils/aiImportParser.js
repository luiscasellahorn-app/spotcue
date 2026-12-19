import { generateId } from './storage.js';
import { formatIntensityValue } from './intensity.js';

const CMD_ALIASES = {
  fade_in: 'fade_in',
  'fade in': 'fade_in',
  fi: 'fade_in',
  in: 'fade_in',
  snap_in: 'snap_in',
  'snap in': 'snap_in',
  si: 'snap_in',
  adjust: 'adjust',
  adj: 'adjust',
  change: 'adjust',
  fade_out: 'fade_out',
  'fade out': 'fade_out',
  fo: 'fade_out',
  out: 'fade_out',
  snap_out: 'snap_out',
  'snap out': 'snap_out',
  so: 'snap_out',
  bo: 'snap_out',
  blackout: 'snap_out',
  iris_out: 'iris_out',
  'iris out': 'iris_out',
  io: 'iris_out',
  iris_in: 'iris_in',
  'iris in': 'iris_in',
  ii: 'iris_in',
  slide: 'slide',
  standby: 'standby',
  sb: 'standby',
};

function parseDurationNumber(rawTime) {
  if (rawTime === null || rawTime === undefined || rawTime === '') return null;
  if (typeof rawTime === 'number') return Number.isFinite(rawTime) ? Math.max(0, rawTime) : null;
  const cleaned = String(rawTime).trim().toLowerCase().replace(/s$/, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}

function normalizeTimeString(rawTime) {
  const num = parseDurationNumber(rawTime);
  if (num === null) return '';
  return `${num}s`;
}

function normalizeCommand(rawCmd, rawTime) {
  if (!rawCmd) return '';
  const key = String(rawCmd).trim().toLowerCase().replace(/[-_]+/g, ' ');
  const mapped = CMD_ALIASES[key] || CMD_ALIASES[String(rawCmd).trim().toLowerCase()] || '';
  if (!mapped) return '';
  const numDur = parseDurationNumber(rawTime);
  if (numDur !== null && numDur <= 0) {
    if (mapped === 'fade_in') return 'snap_in';
    if (mapped === 'fade_out') return 'snap_out';
  }
  return mapped;
}

export function buildExternalAiExtractionPrompt(project = null, extraNotes = '') {
  const spotsList = (project?.spots || []).map((s, idx) => ({
    key: `FS${idx + 1}`,
    name: s.name,
    location: s.location || '',
    frames: (s.frames || []).map((f) => `${f.slot}:${f.code}`).join(', '),
  }));

  const showContext = project
    ? `Target Show: "${project.title}" (${project.venue || 'Venue TBD'})\nFollowspots:\n${spotsList
        .map((s) => `- ${s.key}: ${s.name} (${s.location}) [${s.frames}]`)
        .join('\n')}`
    : 'Target Show: New SpotCue Project (create FS1, FS2, etc. as needed)';

  return `You are a theatrical lighting & followspot cue sheet parser.
Extract every section and cue from the attached Word table, PDF, or handwritten photo into STRICT JSON matching the SpotCue schema below.

${showContext}
${extraNotes ? `\nAdditional User Instructions:\n${extraNotes}\n` : ''}
Output ONLY a single valid JSON object (no commentary outside the JSON):
{
  "title": "Show Title",
  "venue": "Venue Name",
  "sections": [
    {
      "title": "01 - ACT I",
      "cues": [
        {
          "num": "1",
          "timecode": "00:05",
          "timeMode": "tc",
          "lxQ": "10",
          "isVisual": false,
          "trigger": "Conductor downbeat / Curtain rises",
          "flag": "none",
          "notes": "",
          "spots": {
            "FS1": {
              "cmd": "fade_in",
              "target": "Protagonist",
              "pos": "DSC",
              "intensity": "FULL",
              "time": "2s",
              "size": "Half Body",
              "color": "Open",
              "spotNotes": ""
            }
          }
        }
      ]
    }
  ]
}

Rules:
- Valid "cmd" values: "fade_in", "snap_in", "iris_in", "fade_out", "snap_out", "iris_out", "slide", "standby", "adjust" (or "" if no action).
- If a fade has 0s duration, use "snap_in" or "snap_out".
- "intensity" is "OFF", "FULL", or a percentage like "75%" (or "" if unchanged).
- "time" is fade duration like "2s", "0.5s", "0s".
- "flag" is "none", "attention", or "critical".
- Preserve cue order and omit crossed-out cues unless marked otherwise.`;
}

function extractJsonBlock(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function parseExternalImportPayload(rawText, targetProject = null) {
  const parsed = extractJsonBlock(rawText);
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'INVALID_JSON' };
  }

  // Handle direct .spotcue package format
  if (
    parsed.format === 'spotcue-project' ||
    (parsed.project && Array.isArray(parsed.project.sections) && Array.isArray(parsed.project.cues))
  ) {
    const proj = parsed.project || {};
    return {
      ok: true,
      isFullSpotcue: true,
      rawText: JSON.stringify(parsed),
      title: proj.title || 'Imported Show',
      venue: proj.venue || '',
      sections: proj.sections || [],
      cues: proj.cues || [],
      characters: proj.characters || [],
    };
  }

  const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
  if (rawSections.length === 0 && !Array.isArray(parsed.cues)) {
    return { ok: false, error: 'NO_SECTIONS_OR_CUES' };
  }

  const sectionsToProcess =
    rawSections.length > 0
      ? rawSections
      : [{ title: '01 - IMPORTED CUES', cues: parsed.cues || [] }];

  let targetSpots = targetProject?.spots;
  let generatedSpots = null;

  if (!Array.isArray(targetSpots) || targetSpots.length === 0) {
    const detectedSpotKeys = new Set();
    let maxSpotIdx = 0;
    sectionsToProcess.forEach((sec) => {
      (sec.cues || []).forEach((c) => {
        Object.keys(c?.spots || {}).forEach((k) => {
          detectedSpotKeys.add(k);
          const m = String(k).match(/(\d+)/);
          if (m) maxSpotIdx = Math.max(maxSpotIdx, parseInt(m[1], 10));
        });
      });
    });
    const spotCount = Math.max(1, Math.min(8, Math.max(detectedSpotKeys.size, maxSpotIdx, 4)));
    targetSpots = Array.from({ length: spotCount }, (_, i) => ({
      id: generateId(),
      name: `FS ${i + 1}`,
    }));
    generatedSpots = targetSpots;
  }

  const resolveSpotId = (rawKey) => {
    const k = String(rawKey || '').trim().toLowerCase();
    const byId = targetSpots.find((s) => s.id.toLowerCase() === k);
    if (byId) return byId.id;
    const byName = targetSpots.find((s) => s.name.toLowerCase().replace(/\s+/g, '') === k.replace(/\s+/g, ''));
    if (byName) return byName.id;
    const numMatch = k.match(/(\d+)/);
    if (numMatch) {
      const idx = parseInt(numMatch[1], 10) - 1;
      if (targetSpots[idx]) return targetSpots[idx].id;
    }
    return null;
  };

  const intensityFormat = targetProject?.intensityFormat || 'off_full';
  const castGroups = targetProject?.castGroups || ['Cast A', 'Cast B'];
  const sections = [];
  const cues = [];
  const characterNames = new Set();

  sectionsToProcess.forEach((rawSec, secIdx) => {
    const secId = generateId();
    sections.push({
      id: secId,
      title: String(rawSec.title || `SECTION ${secIdx + 1}`).trim(),
      collapsed: false,
    });

    const rawCues = Array.isArray(rawSec.cues) ? rawSec.cues : [];
    rawCues.forEach((rawCue) => {
      const spotsMap = {};
      const rawSpots = rawCue.spots && typeof rawCue.spots === 'object' ? rawCue.spots : {};
      Object.entries(rawSpots).forEach(([rawKey, val]) => {
        if (!val || typeof val !== 'object') return;
        const spotId = resolveSpotId(rawKey);
        if (!spotId) return;
        const rawTime = val.time ?? val.dur ?? val.duration ?? '';
        const cmd = normalizeCommand(val.cmd || val.command, rawTime);
        const target = String(val.target || '').trim();
        if (target) characterNames.add(target);

        let intensity = formatIntensityValue(val.intensity, intensityFormat);
        if (
          !intensity &&
          (cmd === 'fade_out' || cmd === 'snap_out' || cmd === 'iris_out')
        ) {
          intensity = intensityFormat === 'percent' ? '0%' : 'OFF';
        }

        spotsMap[spotId] = {
          cmd,
          target,
          pos: String(val.pos || val.position || '').trim(),
          intensity,
          size: String(val.size || '').trim(),
          color: String(val.color || '').trim(),
          time: normalizeTimeString(rawTime),
          spotNotes: String(val.spotNotes ?? val.note ?? '').trim(),
        };
      });

      cues.push({
        id: generateId(),
        sectionId: secId,
        num: String(rawCue.num || rawCue.qNumber || cues.length + 1),
        flag: ['attention', 'critical'].includes(rawCue.flag) ? rawCue.flag : 'none',
        timeMode: rawCue.timeMode === 'rel' ? 'rel' : 'tc',
        timecode: String(rawCue.timecode || '00:00'),
        isVisual: Boolean(rawCue.isVisual),
        trigger: String(rawCue.trigger || ''),
        lxQ: String(rawCue.lxQ || rawCue.lxCue || ''),
        notes: String(rawCue.notes || ''),
        spots: spotsMap,
      });
    });
  });

  if (cues.length === 0) {
    return { ok: false, error: 'EMPTY_CUES' };
  }

  const existingCharNames = new Set(
    (targetProject?.characters || []).map((c) => c.name.toLowerCase())
  );
  const newCharacters = [];
  characterNames.forEach((name) => {
    if (!existingCharNames.has(name.toLowerCase())) {
      newCharacters.push({
        id: generateId(),
        name,
        category: 'Principal',
        visualId: '',
        casts: Object.fromEntries(castGroups.map((cg) => [cg, ''])),
      });
    }
  });

  return {
    ok: true,
    isFullSpotcue: false,
    title: String(parsed.title || targetProject?.title || 'Imported Cue Sheet').trim(),
    venue: String(parsed.venue || targetProject?.venue || '').trim(),
    sections,
    cues,
    characters: newCharacters,
    generatedSpots,
  };
}
