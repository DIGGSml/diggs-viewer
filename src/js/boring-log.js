/**
 * SVG Boring Log Renderer
 * Port of utils/boring_log.py — generates professional boring logs as SVG
 */

const USCS_PATTERNS = {
  // Gravels
  GW:  { color: '#C4A574', hatch: 'circles',    edge: '#8B7355', label: 'Well-graded Gravel' },
  GP:  { color: '#D2B48C', hatch: 'circles',    edge: '#A0885A', label: 'Poorly-graded Gravel' },
  GM:  { color: '#8B7355', hatch: 'circles-diag', edge: '#6B5335', label: 'Silty Gravel' },
  GC:  { color: '#6B4226', hatch: 'circles-dash', edge: '#4B2206', label: 'Clayey Gravel' },
  // Sands
  SW:  { color: '#FFD700', hatch: 'dots',       edge: '#DAA520', label: 'Well-graded Sand' },
  SP:  { color: '#FFEC8B', hatch: 'dots',       edge: '#FFD700', label: 'Poorly-graded Sand' },
  SM:  { color: '#F5DEB3', hatch: 'dots-diag',  edge: '#DEB887', label: 'Silty Sand' },
  SC:  { color: '#DAA520', hatch: 'dots-dash',  edge: '#B8860B', label: 'Clayey Sand' },
  // Silts
  ML:  { color: '#90EE90', hatch: 'diag',       edge: '#66CC66', label: 'Low Plasticity Silt' },
  MH:  { color: '#32CD32', hatch: 'diag-dense', edge: '#228B22', label: 'High Plasticity Silt' },
  // Clays
  CL:  { color: '#E9967A', hatch: 'horiz',      edge: '#CD5C5C', label: 'Low Plasticity Clay' },
  CH:  { color: '#CD5C5C', hatch: 'horiz-dense', edge: '#8B3A3A', label: 'High Plasticity Clay' },
  'CL-ML': { color: '#F4A460', hatch: 'horiz-diag', edge: '#D2691E', label: 'Silty Clay' },
  // Organic
  OL:  { color: '#6B8E23', hatch: 'cross',      edge: '#556B2F', label: 'Organic Silt' },
  OH:  { color: '#556B2F', hatch: 'cross-dense', edge: '#2F4F4F', label: 'Organic Clay' },
  PT:  { color: '#2F4F4F', hatch: 'cross-dense', edge: '#1C3C3C', label: 'Peat' },
  TOPSOIL: { color: '#6B5335', hatch: 'cross-dense', edge: '#3B2C18', label: 'Topsoil' },
  // Fill / surface materials (DOT-style codes)
  FILL: { color: '#A9A9A9', hatch: 'plus',     edge: '#808080', label: 'Fill' },
  FL:   { color: '#A9A9A9', hatch: 'plus',     edge: '#808080', label: 'Fill' },
  ASPH: { color: '#3B3B3B', hatch: 'solid',    edge: '#1A1A1A', label: 'Asphalt' },
  CRA:  { color: '#A0A0A0', hatch: 'triangle', edge: '#606060', label: 'Crushed Stone' },
  // Rock / bedrock
  ROCK: { color: '#9090A0', hatch: 'brick',       edge: '#444455', label: 'Rock' },
  BR:   { color: '#9090A0', hatch: 'brick',       edge: '#444455', label: 'Bedrock' },
  WR:   { color: '#A89888', hatch: 'brick-cross', edge: '#553344', label: 'Weathered Rock' },
  DBS:  { color: '#5C5C70', hatch: 'vee',         edge: '#2A2A40', label: 'Diabase' },
  SS:   { color: '#D9C49E', hatch: 'brick',       edge: '#8B7355', label: 'Sandstone' },
  LS:   { color: '#E0E0DC', hatch: 'brick',       edge: '#999988', label: 'Limestone' },
  SH:   { color: '#7A7560', hatch: 'horiz-dense', edge: '#3D3A30', label: 'Shale' },
  // Neutral fallback for any code we don't recognise
  DEFAULT: { color: '#DCDCDC', hatch: 'none', edge: '#888888', label: 'Unclassified' },
};

function _svgPatternDefs() {
  const defs = [];
  const ps = 10; // pattern size

  const patternTypes = {
    circles:      `<circle cx="5" cy="5" r="2" fill="none" stroke="currentColor" stroke-width="0.8"/>`,
    'circles-diag': `<circle cx="3" cy="3" r="1.5" fill="none" stroke="currentColor" stroke-width="0.8"/><line x1="7" y1="0" x2="10" y2="3" stroke="currentColor" stroke-width="0.6"/>`,
    'circles-dash': `<circle cx="5" cy="3" r="1.5" fill="none" stroke="currentColor" stroke-width="0.8"/><line x1="0" y1="7" x2="10" y2="7" stroke="currentColor" stroke-width="0.6"/>`,
    dots:         `<circle cx="3" cy="3" r="1" fill="currentColor"/><circle cx="7" cy="7" r="1" fill="currentColor"/>`,
    'dots-diag':  `<circle cx="3" cy="3" r="1" fill="currentColor"/><line x1="7" y1="0" x2="10" y2="3" stroke="currentColor" stroke-width="0.6"/>`,
    'dots-dash':  `<circle cx="3" cy="3" r="1" fill="currentColor"/><line x1="0" y1="7" x2="10" y2="7" stroke="currentColor" stroke-width="0.6"/>`,
    diag:         `<line x1="0" y1="10" x2="10" y2="0" stroke="currentColor" stroke-width="0.8"/>`,
    'diag-dense': `<line x1="0" y1="10" x2="10" y2="0" stroke="currentColor" stroke-width="0.8"/><line x1="0" y1="5" x2="5" y2="0" stroke="currentColor" stroke-width="0.6"/>`,
    horiz:        `<line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" stroke-width="0.8"/>`,
    'horiz-dense':`<line x1="0" y1="3" x2="10" y2="3" stroke="currentColor" stroke-width="0.8"/><line x1="0" y1="7" x2="10" y2="7" stroke="currentColor" stroke-width="0.8"/>`,
    'horiz-diag': `<line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" stroke-width="0.8"/><line x1="0" y1="10" x2="10" y2="0" stroke="currentColor" stroke-width="0.5"/>`,
    cross:        `<line x1="0" y1="0" x2="10" y2="10" stroke="currentColor" stroke-width="0.8"/><line x1="10" y1="0" x2="0" y2="10" stroke="currentColor" stroke-width="0.8"/>`,
    'cross-dense':`<line x1="0" y1="0" x2="10" y2="10" stroke="currentColor" stroke-width="1"/><line x1="10" y1="0" x2="0" y2="10" stroke="currentColor" stroke-width="1"/>`,
    plus:         `<line x1="5" y1="0" x2="5" y2="10" stroke="currentColor" stroke-width="0.8"/><line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" stroke-width="0.8"/>`,
    // Brick — masonry pattern for rock / bedrock
    brick:        `<line x1="0" y1="0" x2="10" y2="0" stroke="currentColor" stroke-width="0.6"/><line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" stroke-width="0.6"/><line x1="0" y1="10" x2="10" y2="10" stroke="currentColor" stroke-width="0.6"/><line x1="5" y1="0" x2="5" y2="5" stroke="currentColor" stroke-width="0.5"/><line x1="0" y1="5" x2="0" y2="10" stroke="currentColor" stroke-width="0.5"/>`,
    'brick-cross':`<line x1="0" y1="0" x2="10" y2="0" stroke="currentColor" stroke-width="0.5"/><line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" stroke-width="0.5"/><line x1="5" y1="0" x2="5" y2="5" stroke="currentColor" stroke-width="0.5"/><line x1="0" y1="5" x2="0" y2="10" stroke="currentColor" stroke-width="0.5"/><line x1="0" y1="0" x2="10" y2="10" stroke="currentColor" stroke-width="0.4"/>`,
    // Triangle — angular crushed stone
    triangle:     `<path d="M0,10 L5,0 L10,10 Z" fill="none" stroke="currentColor" stroke-width="0.6"/>`,
    // Vee — chevrons for igneous / diabase
    vee:          `<path d="M0,8 L5,2 L10,8" fill="none" stroke="currentColor" stroke-width="0.7"/>`,
    // Solid — no hatch, just the fill color (asphalt)
    solid:        ``,
    // None — keep the pattern present but empty (for the DEFAULT neutral fallback)
    none:         ``,
  };

  for (const [code, style] of Object.entries(USCS_PATTERNS)) {
    const hatch = style.hatch;
    const content = patternTypes[hatch] || patternTypes.horiz;
    defs.push(
      `<pattern id="pat-${code}" patternUnits="userSpaceOnUse" width="${ps}" height="${ps}" style="color:${style.edge}">${content}</pattern>`
    );
  }
  return defs.join('\n');
}

/**
 * Resolve a soil-classification code to its display style. Returns the style
 * object PLUS a `key` field that callers use to build the SVG pattern URL
 * (`url(#pat-${style.key})`) — important when the input code differs in case
 * from the canonical key (e.g., XML has "topsoil", table has "TOPSOIL").
 * Unknown codes fall through to a neutral grey DEFAULT instead of being
 * mis-rendered as CL.
 */
// DIGGS schema canon: <legendCode> is the graphic-pattern field, and the
// official DocumentationExample.xml uses lowercase descriptive names —
// "shale", "claystone", "asphalt", "silt" — not USCS-style symbols. This
// alias map lets the viewer accept both conventions so a DIGGS-compliant
// exporter and a USCS-symbol exporter both render correctly.
const LEGEND_ALIASES = {
  // soils
  'gravel': 'GP', 'sand': 'SP', 'silt': 'ML', 'clay': 'CL',
  'organic': 'OL', 'organicsoil': 'OL', 'peat': 'PT',
  'topsoil': 'TOPSOIL', 'top_soil': 'TOPSOIL',
  // mixed lithology from the DIGGS doc example — no canonical pattern,
  // map to the unclassified fallback rather than picking arbitrarily
  'gravelsandsiltclay': 'DEFAULT',
  // surface / fill
  'fill': 'FILL', 'asphalt': 'ASPH', 'asph': 'ASPH',
  'crushedstone': 'CRA', 'aggregate': 'CRA',
  // rock
  'rock': 'ROCK', 'bedrock': 'BR',
  'weatheredrock': 'WR', 'weathered_rock': 'WR', 'weathered': 'WR',
  'shale': 'SH', 'claystone': 'SH', 'siltstone': 'SH',
  'sandstone': 'SS', 'limestone': 'LS',
  'diabase': 'DBS', 'basalt': 'DBS', 'granite': 'DBS',
};

// Specific descriptors — first match wins. Order specific-to-general so
// "weathered rock" beats "rock", "sandstone" beats "sand", etc.
const SPECIFIC_KEYWORDS = [
  // fill describes how a layer was placed, not what it is made of, so it
  // wins over everything: "FILL: silty sand, trace rock fragments" is fill.
  // Whole word only, so "joints infilled with clay" stays rock.
  [/\b(?:back)?fill\b/i, 'FILL'],
  // rock-state and rock-type modifiers — must win over generic "rock"
  ['weathered rock', 'WR'], ['weathered', 'WR'],
  ['sandstone', 'SS'], ['limestone', 'LS'],
  ['claystone', 'SH'], ['siltstone', 'SH'], ['shale', 'SH'],
  ['diabase', 'DBS'], ['basalt', 'DBS'], ['granite', 'DBS'],
  ['bedrock', 'BR'], ['rock', 'ROCK'],
  // surface materials
  ['asphalt', 'ASPH'], ['topsoil', 'TOPSOIL'], ['top soil', 'TOPSOIL'],
  ['crushed stone', 'CRA'], ['aggregate', 'CRA'],
  // distinctive soils
  ['peat', 'PT'], ['organic', 'OL'],
];

// Generic soil nouns. Standard adjective-noun pattern: "silty CLAY" → clay
// is the classification. Use "last occurrence wins" so the head noun (which
// comes last in english) wins over modifiers.
const SOIL_NOUNS = [
  ['clay', 'CL'], ['silt', 'ML'], ['sand', 'SP'], ['gravel', 'GP'],
];

// A needle is a plain substring or, for whole-word terms, a RegExp. The caps
// phase matches a RegExp case-insensitively and then requires the matched
// text itself to be uppercase.
function _scanForCapsKeyword(d, list) {
  for (const [needle, key] of list) {
    if (needle instanceof RegExp) {
      const m = d.match(new RegExp(needle.source, 'gi')) || [];
      if (m.some(t => t === t.toUpperCase())) return key;
    } else if (d.includes(needle.toUpperCase())) return key;
  }
  return null;
}

function _scanForLastCapsNoun(d) {
  let bestPos = -1, bestKey = null;
  for (const [needle, key] of SOIL_NOUNS) {
    const p = d.lastIndexOf(needle.toUpperCase());
    if (p > bestPos) { bestPos = p; bestKey = key; }
  }
  return bestKey;
}

function _scanForLowercaseKeyword(dl, list) {
  for (const [needle, key] of list) {
    if (needle instanceof RegExp ? needle.test(dl) : dl.includes(needle)) return key;
  }
  return null;
}

function _scanForLastLowercaseNoun(dl) {
  let bestPos = -1, bestKey = null;
  for (const [needle, key] of SOIL_NOUNS) {
    const p = dl.lastIndexOf(needle);
    if (p > bestPos) { bestPos = p; bestKey = key; }
  }
  return bestKey;
}

// Real USCS group symbols. A code in this set is a classification and is
// trusted outright; anything else (BR, FL, ROCK, ...) is a shorthand whose
// meaning varies by source — "BR" is bedrock to some DOTs and "brown" to
// others — so the description gets a say before it is used.
const USCS_SYMBOLS = new Set([
  'GW', 'GP', 'GM', 'GC', 'SW', 'SP', 'SM', 'SC',
  'ML', 'MH', 'CL', 'CH', 'CL-ML', 'OL', 'OH', 'PT',
]);
const ROCK_KEYS = new Set(['ROCK', 'BR', 'WR', 'DBS', 'SS', 'LS', 'SH']);

// Rock named as a constituent ("trace rock fragments", "with rock") says
// nothing about what the layer is. Blank those phrases out before scanning
// so only rock as the head material selects a rock pattern.
const ROCK_CONSTITUENT_RE =
  /\b(?:(?:trace|little|some|few|with|and|occasional)\s+(?:[\w-]+\s+){0,4}?rock\b(?:\s+(?:fragments?|pieces?|chips?|debris|cobbles?))?|rock\s+(?:fragments?|pieces?|chips?|debris|cobbles?))/gi;

function _codeKey(uscsCode) {
  if (!uscsCode) return null;
  // 1. Exact match (handles case-sensitive forms like "CL-ML")
  if (USCS_PATTERNS[uscsCode]) return uscsCode;
  // 2. Case-insensitive code match
  const upper = String(uscsCode).trim().toUpperCase();
  if (USCS_PATTERNS[upper]) return upper;
  // 2b. Dual / borderline symbols ('SP-SM', 'SW/SM', 'SP/SP-SM'): use the
  // first component that has a pattern, so a borderline sand still renders
  // as sand instead of falling through to the description scan.
  for (const part of upper.split(/[\/,]/)) {
    const p = part.trim();
    if (!p) continue;
    if (USCS_PATTERNS[p]) return p;
    const head = p.split('-')[0].trim();
    if (head && USCS_PATTERNS[head]) return head;
  }
  // 3. DIGGS-canonical legend-code alias (lowercase, stripped of spaces/dashes)
  const norm = String(uscsCode).trim().toLowerCase().replace(/[\s_-]+/g, '');
  return LEGEND_ALIASES[norm] || null;
}

// Description scan — two-phase. Caps-first because the head noun is
// typically uppercased in geotechnical descriptions ("silty CLAY").
// Returns { key, specific } where specific means a SPECIFIC_KEYWORDS hit
// (fill, rock, peat, ...) rather than a generic soil noun.
function _descriptionKey(description) {
  if (!description) return null;
  const d = String(description).replace(ROCK_CONSTITUENT_RE, ' ');
  // a. Caps specifics (fill, rock, peat, asphalt, etc.) — first match wins
  let key = _scanForCapsKeyword(d, SPECIFIC_KEYWORDS);
  if (key) return { key, specific: true };
  // b. Caps soil nouns — last occurrence wins (head-noun convention)
  key = _scanForLastCapsNoun(d);
  if (key) return { key, specific: false };
  // c. No caps in the description — fall back to lowercase scans
  const dl = d.toLowerCase();
  key = _scanForLowercaseKeyword(dl, SPECIFIC_KEYWORDS);
  if (key) return { key, specific: true };
  key = _scanForLastLowercaseNoun(dl);
  if (key) return { key, specific: false };
  return null;
}

function _getSoilStyle(uscsCode, description) {
  const codeKey = _codeKey(uscsCode);
  const style = key => ({ ...USCS_PATTERNS[key], key });
  // A real USCS symbol is a classification: trust it.
  if (codeKey && USCS_SYMBOLS.has(codeKey)) return style(codeKey);

  const desc = _descriptionKey(description);
  if (codeKey) {
    // A shorthand code yields to a specific description word ("FILL: ..."
    // under code BR), and a rock code yields to a description that names a
    // soil ("brown silty SAND" under BR, where BR meant brown).
    if (desc && (desc.specific || ROCK_KEYS.has(codeKey))) return style(desc.key);
    return style(codeKey);
  }
  if (desc) return style(desc.key);
  return style('DEFAULT');
}

function _wrapText(text, maxChars) {
  if (!text) return [];
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (line.length + w.length + 1 > maxChars) {
      if (line) lines.push(line);
      line = w;
    } else {
      line = line ? line + ' ' + w : w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Create a professional boring log SVG
 * @param {Object} opts - { boreholeData, sptData, lithology, waterTable, labTests, coreRuns }
 * @returns {string} SVG markup
 */
function createBoringLogSVG(opts) {
  const { boreholeData, sptData, lithology, waterTable, labTests } = opts;
  // Rock core runs (parser.extractCoreRuns): interval + RQD per run.
  const coreRuns = (opts.coreRuns || []).filter(r => r.Top_Depth_ft != null);
  // Core box photos (parser.extractPhotos) for this borehole. A run that
  // references photos gets a camera marker; a photo no run references is
  // marked at its recorded box depths, when it has them.
  const photos = opts.photos || [];
  const photoById = new Map(photos.map(p => [p.ID, p]));
  const runPhotos = run => (run.Photo_IDs || []).filter(id => photoById.has(id));
  const referenced = new Set(coreRuns.flatMap(runPhotos));
  const loosePhotoGroups = [];   // [{ top, bottom, ids }] — same recorded range, one marker
  for (const p of photos) {
    if (referenced.has(p.ID) || p.Recorded_Top == null || p.Recorded_Bottom == null) continue;
    const g = loosePhotoGroups.find(g => g.top === p.Recorded_Top && g.bottom === p.Recorded_Bottom);
    if (g) g.ids.push(p.ID);
    else loosePhotoGroups.push({ top: p.Recorded_Top, bottom: p.Recorded_Bottom, ids: [p.ID] });
  }
  const _du = typeof du === 'function' ? du() : 'ft';
  if (!lithology || lithology.length === 0) return '<p class="no-data">No lithology data for boring log</p>';

  const maxDepth = Math.max(
    ...lithology.map(l => l.Bottom_Depth_ft || l.Top_Depth_ft),
    ...sptData.map(s => s.Top_Depth_ft || 0),
    ...coreRuns.map(r => r.Bottom_Depth_ft || r.Top_Depth_ft || 0),
    ...loosePhotoGroups.map(g => g.bottom)
  );

  // Layout constants
  const headerH = 80;
  const colHeaderH = 30;
  const pxPerFt = maxDepth > 0 ? Math.max(6, Math.min(20, 500 / maxDepth)) : 6;
  const bodyH = maxDepth * pxPerFt;
  const totalH = headerH + colHeaderH + bodyH + 40;
  const bodyTop = headerH + colHeaderH;

  // --- Detect which optional columns have data ---
  const hasBlows = sptData.some(s => s.Blow_1 != null || s.Blow_2 != null || s.Blow_3 != null);
  // Texas Cone Penetrometer logs print each drive as "blows (inches)" and
  // report N as blows per 12 in; label the columns that way when the boring
  // is TCP so a reader does not take the numbers for SPT.
  const isTCP = sptData.length > 0 && sptData.every(s => s.Test_Type === 'TCP');
  const hasB3 = sptData.some(s => s.Blow_3 != null);
  const _cell = (s, i) => {
    const b = s['Blow_' + i], pen = s['Pen_' + i + '_in'];
    if (b == null) return null;
    return isTCP && pen != null ? `${b} (${pen})` : `${b}`;
  };
  const wcRows = (labTests && labTests['Water Content']) || [];
  const attRows = (labTests && labTests['Atterberg Limits']) || [];
  const hasWc = wcRows.some(r => Object.entries(r).some(([k, v]) =>
      k !== 'Borehole' && k !== 'Depth_ft' && typeof v === 'number'));
  const _attHasKey = (att, needles) => Object.entries(att).some(([k, v]) => {
    if (typeof v !== 'number') return false;
    const kl = k.toLowerCase();
    return needles.some(n => kl.includes(n));
  });
  const hasLL = attRows.some(r => _attHasKey(r, ['liquid', 'll']));
  const hasPL = attRows.some(r => _attHasKey(r, ['plastic', 'pl']));
  const hasRQD = coreRuns.some(r => r.RQD_pct != null);
  const hasRec = coreRuns.some(r => r.Recovery_pct != null);
  const hasPhotoCol = coreRuns.some(r => runPhotos(r).length > 0) || loosePhotoGroups.length > 0;

  // Column spec: (name, baseWidth, present). Lithology is always present here
  // because of the early-return above; depth/desc/nTotal/nPlot are always shown.
  const colSpec = [
    { name: 'depth',  width: 50,  present: true },
    { name: 'thick',  width: 50,  present: true },
    { name: 'desc',   width: 220, present: true },
    { name: 'legend', width: 60,  present: true },
    { name: 'b1',     width: isTCP ? 52 : 40,  present: hasBlows },
    { name: 'b2',     width: isTCP ? 52 : 40,  present: hasBlows },
    { name: 'b3',     width: 40,  present: hasBlows && (!isTCP || hasB3) },
    { name: 'nTotal', width: 50,  present: true },
    { name: 'nPlot',  width: 180, present: true },
    { name: 'rec',    width: 60,  present: hasRec, addOn: true },
    { name: 'rqd',    width: 70,  present: hasRQD },
    { name: 'photo',  width: 40,  present: hasPhotoCol, addOn: true },
    { name: 'wc',     width: 55,  present: hasWc },
    { name: 'll',     width: 55,  present: hasLL },
    { name: 'pl',     width: 60,  present: hasPL },
  ];

  // Redistribute width freed by absent columns: 70% to description, 30% to N-value plot.
  // Add-on columns (core recovery, photos) widen the log when present and
  // free nothing when absent, so logs without them keep their old layout.
  const freed = colSpec.filter(c => !c.present && !c.addOn).reduce((s, c) => s + c.width, 0);
  const bonus = { desc: freed * 0.7, nPlot: freed * 0.3 };

  const cols = {};
  let _cx = 0;
  for (const c of colSpec) {
    if (!c.present) continue;
    const w = c.width + (bonus[c.name] || 0);
    cols[c.name] = { x: _cx, w };
    _cx += w;
  }
  const W = _cx;

  const maxN = Math.max(50, ...sptData.map(s => s.N_Value || 0));
  const nScale = cols.nPlot.w / maxN;

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${totalH}" preserveAspectRatio="xMidYMin meet" style="display:block; width:100%; height:auto; font-family: Arial, sans-serif; font-size: 10px; background: white;">`;
  svg += `<defs>${_svgPatternDefs()}</defs>`;

  // --- Header ---
  const bhName = boreholeData ? boreholeData.Name : '';
  const bhDepth = boreholeData ? boreholeData.Total_Depth : maxDepth;
  const bhElev = boreholeData ? boreholeData.Elevation : '';
  const waterDepth = waterTable ? waterTable.Water_Depth_ft : null;

  svg += `<rect x="0" y="0" width="${W}" height="${headerH}" fill="#f8f9fa" stroke="#dee2e6"/>`;
  svg += `<text x="10" y="20" font-weight="bold" font-size="14">BORING LOG</text>`;
  svg += `<text x="10" y="38" font-size="11">Borehole: ${bhName}</text>`;
  svg += `<text x="250" y="38" font-size="11">Total Depth: ${bhDepth != null ? bhDepth.toFixed(1) : '—'} ${_du}</text>`;
  svg += `<text x="500" y="38" font-size="11">Elevation: ${bhElev != null ? parseFloat(bhElev).toFixed(1) : '—'} ${_du}</text>`;
  if (waterDepth != null) {
    svg += `<text x="10" y="56" font-size="11" fill="#c8a84b">Water Table: ${waterDepth.toFixed(1)} ${_du}</text>`;
  }
  svg += `<text x="250" y="56" font-size="11">${isTCP ? 'Test: Texas Cone Penetrometer (170 lb / 24 in), ' : ''}Hammer: ${sptData.length > 0 && sptData[0].Hammer_Efficiency_pct ? sptData[0].Hammer_Efficiency_pct + '% efficiency' : '—'}</text>`;

  // Logo at top-right of header — same image as the viewer header so it shows
  // up in the print/PDF output. Read the data URI from the already-injected
  // .app-logo element so this works for both the default DIGGS logo and any
  // custom logo uploaded via /api/viewer/wrap.
  const _logoImg = typeof document !== 'undefined' ? document.querySelector('.app-logo') : null;
  const _logoSrc = _logoImg && _logoImg.src ? _logoImg.src : '';
  if (_logoSrc) {
    const _lw = 160, _lh = 60;
    const _lx = W - _lw - 10, _ly = (headerH - _lh) / 2;
    svg += `<image href="${_logoSrc}" x="${_lx}" y="${_ly}" width="${_lw}" height="${_lh}" preserveAspectRatio="xMaxYMid meet"/>`;
  }

  // --- Column headers ---
  const headers = [
    { col: 'depth', text: `Depth\n(${_du})` },
    { col: 'thick', text: `Thick\n(${_du})` },
    { col: 'desc',  text: 'Material Description' },
    { col: 'legend', text: 'Graphic' },
    { col: 'b1', text: isTCP ? 'TCP 1 (in)' : 'B1' },
    { col: 'b2', text: isTCP ? 'TCP 2 (in)' : 'B2' },
    { col: 'b3', text: 'B3' },
    { col: 'nTotal', text: isTCP ? 'N TCP' : 'N' },
    { col: 'nPlot',  text: isTCP ? `TCP blows/ft (0–${maxN})` : `N-Value (0–${maxN})` },
    { col: 'rec', text: 'Rec %' },
    { col: 'rqd', text: 'RQD %' },
    { col: 'photo', text: 'Photo' },
    { col: 'wc', text: 'WC%' },
    { col: 'll', text: 'LL%' },
    { col: 'pl', text: 'PL%' },
  ].filter(h => cols[h.col]);

  svg += `<rect x="0" y="${headerH}" width="${W}" height="${colHeaderH}" fill="#1c3d28" stroke="#dee2e6"/>`;
  for (const h of headers) {
    const c = cols[h.col];
    svg += `<text x="${c.x + c.w/2}" y="${headerH + 18}" text-anchor="middle" fill="white" font-size="9" font-weight="bold">${h.text}</text>`;
  }

  // --- Grid lines ---
  for (let d = 0; d <= maxDepth; d += 5) {
    const y = bodyTop + d * pxPerFt;
    const isLabel = d % 10 === 0;
    svg += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${isLabel ? '#ccc' : '#eee'}" stroke-width="${isLabel ? 0.8 : 0.4}"/>`;
    if (isLabel) {
      svg += `<text x="${cols.depth.x + cols.depth.w/2}" y="${y + 4}" text-anchor="middle" font-size="9" fill="#666">${d}</text>`;
    }
  }

  // Column borders
  for (const c of Object.values(cols)) {
    svg += `<line x1="${c.x}" y1="${headerH}" x2="${c.x}" y2="${totalH - 40}" stroke="#dee2e6" stroke-width="0.5"/>`;
  }
  svg += `<line x1="${W}" y1="${headerH}" x2="${W}" y2="${totalH - 40}" stroke="#dee2e6" stroke-width="0.5"/>`;

  // --- Lithology layers ---
  for (const layer of lithology) {
    const y1 = bodyTop + layer.Top_Depth_ft * pxPerFt;
    const y2 = bodyTop + (layer.Bottom_Depth_ft || layer.Top_Depth_ft) * pxPerFt;
    const h = y2 - y1;
    if (h <= 0) continue;

    const style = _getSoilStyle(layer.USCS_Code, layer.Description);
    const lc = cols.legend;

    // Legend column: fill + pattern
    svg += `<rect x="${lc.x}" y="${y1}" width="${lc.w}" height="${h}" fill="${style.color}" opacity="0.6"/>`;
    svg += `<rect x="${lc.x}" y="${y1}" width="${lc.w}" height="${h}" fill="url(#pat-${style.key})" opacity="0.8"/>`;
    svg += `<rect x="${lc.x}" y="${y1}" width="${lc.w}" height="${h}" fill="none" stroke="${style.edge}" stroke-width="0.5"/>`;

    // USCS code label
    svg += `<text x="${lc.x + lc.w/2}" y="${y1 + h/2 + 4}" text-anchor="middle" font-size="8" font-weight="bold">${layer.USCS_Code || ''}</text>`;

    // Thickness
    const thick = (layer.Bottom_Depth_ft || layer.Top_Depth_ft) - layer.Top_Depth_ft;
    svg += `<text x="${cols.thick.x + cols.thick.w/2}" y="${y1 + h/2 + 4}" text-anchor="middle" font-size="9">${thick.toFixed(1)}</text>`;

    // Description (wrapped text)
    const descLines = _wrapText(layer.Description, 30);
    const lineH = 12;
    const startY = y1 + Math.max(4, (h - descLines.length * lineH) / 2) + 10;
    for (let i = 0; i < descLines.length && startY + i * lineH < y2 - 2; i++) {
      svg += `<text x="${cols.desc.x + 5}" y="${startY + i * lineH}" font-size="8.5" fill="#333">${escapeXml(descLines[i])}</text>`;
    }
  }

  // --- SPT data ---
  const nPoints = [];
  for (const s of sptData) {
    const y = bodyTop + s.Top_Depth_ft * pxPerFt;

    // Blow counts (only if the columns exist)
    if (cols.b1 && _cell(s, 1) != null) svg += `<text x="${cols.b1.x + cols.b1.w/2}" y="${y + 4}" text-anchor="middle" font-size="9">${_cell(s, 1)}</text>`;
    if (cols.b2 && _cell(s, 2) != null) svg += `<text x="${cols.b2.x + cols.b2.w/2}" y="${y + 4}" text-anchor="middle" font-size="9">${_cell(s, 2)}</text>`;
    if (cols.b3 && _cell(s, 3) != null) svg += `<text x="${cols.b3.x + cols.b3.w/2}" y="${y + 4}" text-anchor="middle" font-size="9">${_cell(s, 3)}</text>`;

    // N-value text
    if (s.N_Value != null) {
      svg += `<text x="${cols.nTotal.x + cols.nTotal.w/2}" y="${y + 4}" text-anchor="middle" font-size="9" font-weight="bold">${s.N_Value}</text>`;
      nPoints.push({ x: cols.nPlot.x + Math.min(s.N_Value, maxN) * nScale, y });
    }
  }

  // N-value line plot
  if (nPoints.length > 1) {
    const pathD = nPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    svg += `<path d="${pathD}" fill="none" stroke="#1c3d28" stroke-width="1.5"/>`;
  }
  for (const p of nPoints) {
    svg += `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#1c3d28"/>`;
  }

  // N-value axis ticks
  for (let n = 0; n <= maxN; n += 10) {
    const x = cols.nPlot.x + n * nScale;
    svg += `<line x1="${x}" y1="${bodyTop}" x2="${x}" y2="${bodyTop + bodyH}" stroke="#eee" stroke-width="0.3"/>`;
    svg += `<text x="${x}" y="${bodyTop - 3}" text-anchor="middle" font-size="7" fill="#999">${n}</text>`;
  }

  // --- Rock core runs: RQD bar per run interval ---
  // Bar length is RQD as a fraction of the column; colour follows the Deere
  // (1964) quality bands so a reader can spot poor rock at a glance.
  if (cols.rqd) {
    const rc = cols.rqd;
    const _rqdColor = (v) => v < 25 ? '#c0392b' : v < 50 ? '#e67e22' : v < 75 ? '#d4ac0d' : v < 90 ? '#7dbb5e' : '#2e8b57';
    for (const run of coreRuns) {
      const y1 = bodyTop + run.Top_Depth_ft * pxPerFt;
      const y2 = bodyTop + (run.Bottom_Depth_ft != null ? run.Bottom_Depth_ft : run.Top_Depth_ft) * pxPerFt;
      const h = Math.max(y2 - y1, 2);
      // Run interval outline (drawn even when the run has no RQD)
      svg += `<rect x="${rc.x + 2}" y="${y1}" width="${rc.w - 4}" height="${h}" fill="#f4f4f4" stroke="#bbb" stroke-width="0.5"/>`;
      if (run.RQD_pct == null) continue;
      const frac = Math.max(0, Math.min(100, run.RQD_pct)) / 100;
      svg += `<rect x="${rc.x + 2}" y="${y1}" width="${(rc.w - 4) * frac}" height="${h}" fill="${_rqdColor(run.RQD_pct)}" opacity="0.55"/>`;
      if (h >= 9) {
        svg += `<text x="${rc.x + rc.w/2}" y="${y1 + h/2 + 3.5}" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#222">${Math.round(run.RQD_pct)}</text>`;
      }
    }
  }

  // --- Rock core runs: recovery bar per run interval ---
  if (cols.rec) {
    const rc = cols.rec;
    for (const run of coreRuns) {
      const y1 = bodyTop + run.Top_Depth_ft * pxPerFt;
      const y2 = bodyTop + (run.Bottom_Depth_ft != null ? run.Bottom_Depth_ft : run.Top_Depth_ft) * pxPerFt;
      const h = Math.max(y2 - y1, 2);
      svg += `<rect x="${rc.x + 2}" y="${y1}" width="${rc.w - 4}" height="${h}" fill="#f4f4f4" stroke="#bbb" stroke-width="0.5"/>`;
      if (run.Recovery_pct == null) continue;
      const frac = Math.max(0, Math.min(100, run.Recovery_pct)) / 100;
      svg += `<rect x="${rc.x + 2}" y="${y1}" width="${(rc.w - 4) * frac}" height="${h}" fill="#5b8db8" opacity="0.5"/>`;
      if (h >= 9) {
        svg += `<text x="${rc.x + rc.w/2}" y="${y1 + h/2 + 3.5}" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#222">${Math.round(run.Recovery_pct)}</text>`;
      }
    }
  }

  // --- Core box photo markers ---
  // A camera per run with photos (opens the run's first photo), and for
  // photos no run references, a bracket over the recorded box depths.
  if (cols.photo) {
    const pc = cols.photo;
    const cx = pc.x + pc.w / 2;
    const camera = (y, id, title) =>
      `<g class="bl-photo" data-open-photo="${escapeXml(id)}" tabindex="0" role="button" style="cursor:pointer">`
      + `<title>${escapeXml(title)}</title>`
      + `<rect x="${cx - 9}" y="${y - 7}" width="18" height="14" fill="transparent"/>`
      + `<rect x="${cx - 7}" y="${y - 4}" width="14" height="9.5" rx="1.5" fill="#1c3d28"/>`
      + `<rect x="${cx - 3}" y="${y - 6}" width="6" height="2.5" rx="0.8" fill="#1c3d28"/>`
      + `<circle cx="${cx}" cy="${y + 0.75}" r="2.8" fill="#fff"/>`
      + `<circle cx="${cx}" cy="${y + 0.75}" r="1.5" fill="#1c3d28"/>`
      + `</g>`;
    const captions = ids => ids.map(id => photoById.get(id).Caption).join('\n');
    for (const run of coreRuns) {
      const ids = runPhotos(run);
      if (!ids.length) continue;
      const y1 = bodyTop + run.Top_Depth_ft * pxPerFt;
      const y2 = bodyTop + (run.Bottom_Depth_ft != null ? run.Bottom_Depth_ft : run.Top_Depth_ft) * pxPerFt;
      const title = `${run.Run || 'Core run'}: ${ids.length} photo${ids.length > 1 ? 's' : ''}\n${captions(ids)}`;
      svg += camera((y1 + y2) / 2, ids[0], title);
    }
    for (const g of loosePhotoGroups) {
      const y1 = bodyTop + g.top * pxPerFt;
      const y2 = bodyTop + g.bottom * pxPerFt;
      const bx = pc.x + pc.w - 6;
      svg += `<path d="M ${bx - 3} ${y1} H ${bx} V ${y2} H ${bx - 3}" fill="none" stroke="#7a8b80" stroke-width="1"/>`;
      svg += camera(y1 + Math.min(10, Math.max(7, (y2 - y1) / 2)), g.ids[0], `Recorded box depths\n${captions(g.ids)}`);
    }
  }

  // --- Water table indicator ---
  if (waterDepth != null) {
    const wy = bodyTop + waterDepth * pxPerFt;
    svg += `<line x1="0" y1="${wy}" x2="${W}" y2="${wy}" stroke="#c8a84b" stroke-width="1" stroke-dasharray="6,3"/>`;
    svg += `<polygon points="${cols.depth.x + 5},${wy} ${cols.depth.x + 15},${wy - 8} ${cols.depth.x + 15},${wy + 8}" fill="#c8a84b"/>`;
    svg += `<text x="${cols.depth.x + 20}" y="${wy + 4}" font-size="8" fill="#c8a84b" font-weight="bold">WT ${waterDepth.toFixed(1)} ${_du}</text>`;
  }

  // --- Lab data columns ---
  if (labTests) {
    const wcData = labTests['Water Content'] || [];
    const attData = labTests['Atterberg Limits'] || [];

    if (cols.wc) {
      for (const wc of wcData) {
        if (wc.Depth_ft == null) continue;
        const y = bodyTop + wc.Depth_ft * pxPerFt;
        for (const [k, v] of Object.entries(wc)) {
          if (k === 'Borehole' || k === 'Depth_ft') continue;
          if (typeof v === 'number') {
            svg += `<text x="${cols.wc.x + cols.wc.w/2}" y="${y + 4}" text-anchor="middle" font-size="8">${v.toFixed(1)}</text>`;
            break;
          }
        }
      }
    }

    for (const att of attData) {
      if (att.Depth_ft == null) continue;
      const y = bodyTop + att.Depth_ft * pxPerFt;
      for (const [k, v] of Object.entries(att)) {
        if (typeof v !== 'number') continue;
        const kl = k.toLowerCase();
        if (cols.ll && (kl.includes('liquid') || kl.includes('ll'))) {
          svg += `<text x="${cols.ll.x + cols.ll.w/2}" y="${y + 4}" text-anchor="middle" font-size="8">${v.toFixed(1)}</text>`;
        } else if (cols.pl && (kl.includes('plastic') || kl.includes('pl'))) {
          svg += `<text x="${cols.pl.x + cols.pl.w/2}" y="${y + 4}" text-anchor="middle" font-size="8">${v.toFixed(1)}</text>`;
        }
      }
    }
  }

  svg += '</svg>';
  return svg;
}

function escapeXml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
