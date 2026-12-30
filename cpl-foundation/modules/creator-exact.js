// creator.js — Pink Cloud custom character creator: pure logic module.
//
// No DOM, no Three.js, no network, no dependencies. Runs in the browser
// (in-game phone UI + 3D assembler) and in Node (tests, tooling).
//
// A RECIPE is the whole custom character:
//
//   {
//     version: 1,
//     name: "My Soul",
//     slots: {
//       hair:      { character: "Jester",  piece: "screaming-buns", tint: "#ff5fa2" },
//       head:      { character: "Listen",  piece: "afro-puffs-face" },
//       torso:     { character: "Drippy",  piece: "tentacle-hoodie", tint: null },
//       arms:      { character: "Tag",     piece: "graffiti-sleeves" },
//       legs:      { character: "Mendie",  piece: "doll-skirt-legs" },
//       shoes:     { character: "Blackbunny", piece: "bunny-boots" },
//       accessory: { character: "Spike Pink Poison", piece: "spray-can" }
//     }
//   }
//
// A CATALOG is what the pieces lane produces (pieces-catalog.json). The
// contract this module consumes — entries carrying character, slot, and a
// piece name — is accepted in several shapes so the two lanes don't have to
// land in lockstep (see normalizeCatalog). Canonical entry after
// normalization:
//
//   { character, slot, piece, price, tintable, tints, unlock, file, render }
//
// `unlock` is null (always available) or { type: "meet"|"beat"|"buy", character }.
// See CREATOR-SPEC.md for the full system design.

export const RECIPE_VERSION = 1;

/** The main eight. Order is display order in the creator UI. */
export const CHARACTERS = Object.freeze([
  "Mendie",
  "Honey Blossom",
  "Blackbunny",
  "Drippy",
  "Spike Pink Poison",
  "Jester",
  "Listen",
  "Tag",
]);

/**
 * Canonical slots. `required` slots must be filled for a character to be
 * playable (completeness check); hair and accessory are optional so a
 * hood/bald look or a no-prop look is legal. `attach` names the canonical
 * skeleton bone(s) the piece binds to — see CREATOR-SPEC.md §3.
 */
export const SLOTS = Object.freeze([
  Object.freeze({ id: "hair",      label: "Hair / Headwear",  required: false, attach: ["head"] }),
  Object.freeze({ id: "head",      label: "Head / Face",      required: true,  attach: ["head", "neck"] }),
  Object.freeze({ id: "torso",     label: "Torso / Outfit",   required: true,  attach: ["hips", "spine", "chest", "neck"] }),
  Object.freeze({ id: "arms",      label: "Arms / Hands",     required: true,  attach: ["upper_arm.L", "forearm.L", "hand.L", "upper_arm.R", "forearm.R", "hand.R"] }),
  Object.freeze({ id: "legs",      label: "Legs / Bottoms",   required: true,  attach: ["hips", "thigh.L", "shin.L", "thigh.R", "shin.R"] }),
  Object.freeze({ id: "shoes",     label: "Shoes",            required: true,  attach: ["foot.L", "foot.R"] }),
  Object.freeze({ id: "accessory", label: "Accessory / Prop", required: false, attach: ["hand.R"] }),
]);

export const SLOT_IDS = Object.freeze(SLOTS.map((s) => s.id));
export const REQUIRED_SLOTS = Object.freeze(SLOTS.filter((s) => s.required).map((s) => s.id));
export const OPTIONAL_SLOTS = Object.freeze(SLOTS.filter((s) => !s.required).map((s) => s.id));

/** Fallback game-cash price per slot when a catalog entry has no price. */
export const DEFAULT_PRICES = Object.freeze({
  hair: 150, head: 200, torso: 300, arms: 120, legs: 180, shoes: 100, accessory: 250,
});

/** Named tints offered in the phone UI. Any #rrggbb is also accepted. */
export const TINT_PALETTE = Object.freeze({
  "pink-poison": "#ff5fa2",
  "hot-pink": "#ff2e88",
  "bubblegum": "#ffb3d9",
  "teal": "#14c8c8",
  "mint": "#7dffcb",
  "grape": "#8b4dff",
  "plum": "#5b2a6e",
  "gold": "#f5c542",
  "cream": "#fff3e0",
  "black": "#17141a",
  "white": "#ffffff",
  "red": "#e5383b",
  "sky": "#4da3ff",
  "lime": "#a6e22e",
});

/** Slot spellings the catalog lane might use, mapped to canonical ids. */
const SLOT_ALIASES = {
  hair: "hair", headwear: "hair", "hair/headwear": "hair", hat: "hair",
  head: "head", face: "head", "head/face": "head",
  torso: "torso", outfit: "torso", body: "torso", top: "torso", "torso/outfit": "torso",
  arms: "arms", hands: "arms", arm: "arms", "arms/hands": "arms",
  legs: "legs", bottoms: "legs", leg: "legs", pants: "legs", "legs/bottoms": "legs",
  shoes: "shoes", shoe: "shoes", feet: "shoes", footwear: "shoes",
  accessory: "accessory", accessories: "accessory", prop: "accessory",
  "accessory/prop": "accessory", item: "accessory",
};

/** Normalize any slot spelling to a canonical id, or null if unknown. */
export function normalizeSlot(slot) {
  if (typeof slot !== "string") return null;
  const key = slot.trim().toLowerCase().replace(/[\s_]+/g, " ").replace(/ ?\/ ?/g, "/");
  return SLOT_ALIASES[key]
    ?? SLOT_ALIASES[key.replace(/ /g, "/")]
    ?? SLOT_ALIASES[key.replace(/ /g, "")]
    ?? SLOT_ALIASES[key.split(" ")[0]]
    ?? null;
}

/** Canonical character name (case/space-insensitive match to the main 8),
 *  otherwise the trimmed input unchanged so future characters still work. */
export function normalizeCharacter(name) {
  if (typeof name !== "string") return null;
  const trimmed = name.trim().replace(/\s+/g, " ");
  const hit = CHARACTERS.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  return hit ?? (trimmed || null);
}

/** Normalize a tint to lowercase #rrggbb, resolving palette names.
 *  Returns null for null/undefined/"none"; throws TypeError if malformed. */
export function normalizeTint(tint) {
  if (tint == null) return null;
  if (typeof tint !== "string") throw new TypeError(`tint must be a string, got ${typeof tint}`);
  const t = tint.trim().toLowerCase();
  if (t === "" || t === "none" || t === "default") return null;
  if (TINT_PALETTE[t]) return TINT_PALETTE[t];
  const hex = t.startsWith("#") ? t.slice(1) : t;
  if (/^[0-9a-f]{6}$/.test(hex)) return `#${hex}`;
  if (/^[0-9a-f]{3}$/.test(hex)) return `#${[...hex].map((c) => c + c).join("")}`;
  throw new TypeError(`invalid tint: ${JSON.stringify(tint)} (want #rrggbb or a palette name)`);
}

export function isValidTint(tint) {
  try { normalizeTint(tint); return true; } catch { return false; }
}

// ---------------------------------------------------------------- catalog

function normalizeEntry(raw, fallback = {}) {
  if (!raw || typeof raw !== "object") return null;
  const character = normalizeCharacter(raw.character ?? raw.owner ?? fallback.character);
  const slot = normalizeSlot(raw.slot ?? raw.category ?? fallback.slot);
  const pieceRaw = raw.piece ?? raw.name ?? raw.id ?? raw.pieceName;
  const piece = typeof pieceRaw === "string" ? pieceRaw.trim() : null;
  if (!character || !slot || !piece) return null;
  const price = Number.isFinite(raw.price) ? Math.max(0, Math.round(raw.price)) : DEFAULT_PRICES[slot];
  return {
    character,
    slot,
    piece,
    price,
    tintable: raw.tintable !== false,
    tints: Array.isArray(raw.tints) ? raw.tints.map((t) => { try { return normalizeTint(t); } catch { return null; } }).filter(Boolean) : null,
    unlock: normalizeUnlock(raw.unlock, character),
    file: typeof (raw.file ?? raw.glb ?? raw.model) === "string" ? (raw.file ?? raw.glb ?? raw.model) : null,
    render: typeof (raw.render ?? raw.image ?? raw.thumbnail) === "string" ? (raw.render ?? raw.image ?? raw.thumbnail) : null,
  };
}

function normalizeUnlock(unlock, character) {
  if (!unlock) return null;
  if (typeof unlock === "string") {
    const m = unlock.trim().toLowerCase().match(/^(meet|beat|buy)(?::(.+))?$/);
    if (!m) return null;
    return { type: m[1], character: normalizeCharacter(m[2] ?? character) };
  }
  if (typeof unlock === "object" && ["meet", "beat", "buy"].includes(unlock.type)) {
    return { type: unlock.type, character: normalizeCharacter(unlock.character ?? character) };
  }
  return null;
}

/**
 * Accept the pieces catalog in any of the shapes the pieces lane may ship:
 *   [ entry, ... ]
 *   { pieces: [...] } | { entries: [...] } | { catalog: [...] }
 *   { characters: { Mendie: { hair: [entry|string, ...], ... }, ... } }
 *   { slots: { hair: [entry, ...], ... } }
 * Entries need character + slot + piece (aliases: owner/category/name/id).
 * Unusable entries are dropped and counted in `dropped`, never thrown on —
 * a half-finished catalog should still drive a working creator.
 * Returns { pieces, bySlot, byCharacter, dropped } with lookup helpers
 * attached via findPiece()/piecesFor() below (kept pure-data here so the
 * normalized catalog stays JSON-serializable).
 */
export function normalizeCatalog(raw) {
  const entries = [];
  const push = (item, fallback) => {
    if (typeof item === "string") item = { piece: item };
    const e = normalizeEntry(item, fallback);
    if (e) entries.push(e); else dropped.count += 1;
  };
  const dropped = { count: 0 };

  if (Array.isArray(raw)) {
    raw.forEach((e) => push(e));
  } else if (raw && typeof raw === "object") {
    const list = raw.pieces ?? raw.entries ?? raw.catalog;
    if (Array.isArray(list)) list.forEach((e) => push(e));
    if (raw.characters && typeof raw.characters === "object") {
      for (const [character, bySlot] of Object.entries(raw.characters)) {
        if (Array.isArray(bySlot)) { bySlot.forEach((e) => push(e, { character })); continue; }
        if (!bySlot || typeof bySlot !== "object") continue;
        for (const [slot, items] of Object.entries(bySlot)) {
          (Array.isArray(items) ? items : [items]).forEach((e) => push(e, { character, slot }));
        }
      }
    }
    if (raw.slots && typeof raw.slots === "object") {
      for (const [slot, items] of Object.entries(raw.slots)) {
        (Array.isArray(items) ? items : [items]).forEach((e) => push(e, { slot }));
      }
    }
  }

  // De-duplicate on (slot, character, piece); first occurrence wins.
  const seen = new Set();
  const pieces = entries.filter((e) => {
    const key = pieceKey(e.slot, e.character, e.piece);
    if (seen.has(key)) { dropped.count += 1; return false; }
    seen.add(key);
    return true;
  });

  const bySlot = Object.fromEntries(SLOT_IDS.map((id) => [id, []]));
  const byCharacter = {};
  for (const e of pieces) {
    bySlot[e.slot].push(e);
    (byCharacter[e.character] ??= []).push(e);
  }
  return { pieces, bySlot, byCharacter, dropped: dropped.count };
}

/** Stable identity of a piece, used for ownership sets and de-dup. */
export function pieceKey(slot, character, piece) {
  return `${normalizeSlot(slot) ?? slot}|${normalizeCharacter(character) ?? character}|${String(piece).trim().toLowerCase()}`;
}

/** Find one catalog entry, or null. Accepts raw or normalized catalog. */
export function findPiece(catalog, slot, character, piece) {
  const cat = ensureNormalized(catalog);
  const s = normalizeSlot(slot);
  if (!s || !character || !piece) return null;
  const key = pieceKey(s, character, piece);
  return cat.pieces.find((e) => pieceKey(e.slot, e.character, e.piece) === key) ?? null;
}

/** All pieces for a slot (optionally only one character's). */
export function piecesFor(catalog, slot, character = null) {
  const cat = ensureNormalized(catalog);
  const s = normalizeSlot(slot);
  if (!s) return [];
  const list = cat.bySlot[s] ?? [];
  if (!character) return [...list];
  const c = normalizeCharacter(character);
  return list.filter((e) => e.character === c);
}

function ensureNormalized(catalog) {
  if (catalog && Array.isArray(catalog.pieces) && catalog.bySlot) return catalog;
  return normalizeCatalog(catalog);
}

// ----------------------------------------------------------------- recipe

/** A blank recipe: every slot empty. */
export function createRecipe(name = "My Soul") {
  return {
    version: RECIPE_VERSION,
    name: typeof name === "string" && name.trim() ? name.trim() : "My Soul",
    slots: Object.fromEntries(SLOT_IDS.map((id) => [id, null])),
  };
}

function normalizeSelection(sel) {
  if (sel == null) return null;
  if (typeof sel !== "object") throw new TypeError("slot selection must be an object or null");
  const character = normalizeCharacter(sel.character);
  const piece = typeof sel.piece === "string" ? sel.piece.trim() : null;
  if (!character || !piece) throw new TypeError("slot selection needs { character, piece }");
  return { character, piece, tint: normalizeTint(sel.tint ?? null) };
}

/** Return a NEW recipe with one slot set (or cleared with null). Pure. */
export function setPiece(recipe, slot, selection) {
  const s = normalizeSlot(slot);
  if (!s) throw new TypeError(`unknown slot: ${JSON.stringify(slot)}`);
  const next = deserializeRecipe(recipe);
  next.slots[s] = normalizeSelection(selection);
  return next;
}

export function clearSlot(recipe, slot) {
  return setPiece(recipe, slot, null);
}

/** Full matching set from one character (slots she has no piece for stay empty). */
export function recipeFromCharacter(catalog, character, name = null) {
  const cat = ensureNormalized(catalog);
  const c = normalizeCharacter(character);
  let recipe = createRecipe(name ?? c ?? "My Soul");
  for (const slot of SLOT_IDS) {
    const entry = piecesFor(cat, slot, c)[0];
    if (entry) recipe = setPiece(recipe, slot, { character: entry.character, piece: entry.piece });
  }
  return recipe;
}

/** How filled-in a recipe is. Required slots decide `complete`. */
export function completeness(recipe) {
  const r = deserializeRecipe(recipe);
  const filled = SLOT_IDS.filter((id) => r.slots[id]);
  const missing = REQUIRED_SLOTS.filter((id) => !r.slots[id]);
  return {
    filled,
    missing,
    filledCount: filled.length,
    totalSlots: SLOT_IDS.length,
    requiredFilled: REQUIRED_SLOTS.length - missing.length,
    requiredTotal: REQUIRED_SLOTS.length,
    percent: Math.round((filled.length / SLOT_IDS.length) * 100),
    complete: missing.length === 0,
  };
}

// ------------------------------------------------------- unlocks / owning

/**
 * Player progress shape (all optional):
 *   { met: ["Jester"], beaten: ["Drippy"], owned: ["hair|Jester|buns", ...] }
 * `owned` entries are pieceKey() strings. Beating implies meeting.
 */
export function isUnlocked(entry, progress = {}) {
  if (!entry?.unlock) return true;
  const { type, character } = entry.unlock;
  if (type === "buy") return true; // buying IS the unlock; price handles it
  const beaten = new Set((progress.beaten ?? []).map(normalizeCharacter));
  const met = new Set((progress.met ?? []).map(normalizeCharacter));
  if (type === "beat") return beaten.has(character);
  if (type === "meet") return met.has(character) || beaten.has(character);
  return true;
}

export function isOwned(entry, progress = {}) {
  if (!entry) return false;
  const owned = progress.owned instanceof Set ? progress.owned : new Set(progress.owned ?? []);
  return owned.has(pieceKey(entry.slot, entry.character, entry.piece));
}

// -------------------------------------------------------------- validation

/**
 * Validate a recipe against a catalog.
 * opts: { requireComplete=false, progress=null }
 *   progress, when given, adds locked-piece errors.
 * Returns { ok, errors: [{slot, code, message}], warnings: [...], missing }.
 * Codes: unknown-slot, unknown-piece, bad-tint, tint-not-allowed,
 *        tint-not-in-palette, locked, incomplete.
 */
export function validateRecipe(recipe, catalog, opts = {}) {
  const cat = ensureNormalized(catalog);
  const errors = [];
  const warnings = [];
  let r;
  try {
    r = deserializeRecipe(recipe);
  } catch (err) {
    return { ok: false, errors: [{ slot: null, code: "bad-recipe", message: err.message }], warnings, missing: [...REQUIRED_SLOTS] };
  }
  // Unknown slot keys in the raw input (deserialize drops them silently).
  const rawSlots = recipe?.slots ?? recipe ?? {};
  if (rawSlots && typeof rawSlots === "object") {
    for (const key of Object.keys(rawSlots)) {
      if (!normalizeSlot(key)) errors.push({ slot: key, code: "unknown-slot", message: `unknown slot "${key}"` });
    }
  }
  for (const slot of SLOT_IDS) {
    const sel = r.slots[slot];
    if (!sel) continue;
    const entry = findPiece(cat, slot, sel.character, sel.piece);
    if (!entry) {
      errors.push({ slot, code: "unknown-piece", message: `no ${slot} piece "${sel.piece}" from ${sel.character} in catalog` });
      continue;
    }
    if (sel.tint) {
      if (!entry.tintable) {
        errors.push({ slot, code: "tint-not-allowed", message: `${sel.piece} cannot be tinted` });
      } else if (entry.tints && !entry.tints.includes(sel.tint)) {
        errors.push({ slot, code: "tint-not-in-palette", message: `tint ${sel.tint} not offered for ${sel.piece}` });
      }
    }
    if (opts.progress && !isUnlocked(entry, opts.progress) && !isOwned(entry, opts.progress)) {
      errors.push({ slot, code: "locked", message: `${sel.piece} unlocks by ${entry.unlock.type === "beat" ? "beating" : "meeting"} ${entry.unlock.character}` });
    }
  }
  const { missing, complete } = completeness(r);
  if (opts.requireComplete && !complete) {
    errors.push({ slot: null, code: "incomplete", message: `missing required slots: ${missing.join(", ")}` });
  } else if (!complete) {
    warnings.push({ slot: null, code: "incomplete", message: `missing required slots: ${missing.join(", ")}` });
  }
  return { ok: errors.length === 0, errors, warnings, missing };
}

// ------------------------------------------------------------------ money

/**
 * Price a recipe in game cash.
 * opts: { progress } — owned pieces cost 0 due (still listed at value).
 * Returns { total, value, lines: [{slot, character, piece, price, owned, due}], unknown: [slot] }
 * `total` = cash still to pay; `value` = full sticker price of the look.
 */
export function priceTotal(recipe, catalog, opts = {}) {
  const cat = ensureNormalized(catalog);
  const r = deserializeRecipe(recipe);
  const lines = [];
  const unknown = [];
  let total = 0;
  let value = 0;
  for (const slot of SLOT_IDS) {
    const sel = r.slots[slot];
    if (!sel) continue;
    const entry = findPiece(cat, slot, sel.character, sel.piece);
    if (!entry) { unknown.push(slot); continue; }
    const owned = isOwned(entry, opts.progress ?? {});
    const due = owned ? 0 : entry.price;
    lines.push({ slot, character: entry.character, piece: entry.piece, price: entry.price, owned, due });
    total += due;
    value += entry.price;
  }
  return { total, value, lines, unknown };
}

/**
 * Can the player actually equip/buy this recipe right now? Pure check —
 * the game applies the purchase (deduct cash, add owned keys) itself.
 * Returns { ok, totalDue, cashAfter, shortBy, locked: [...], unknown: [...] }.
 */
export function purchasePlan(recipe, catalog, { cash = 0, progress = {} } = {}) {
  const cat = ensureNormalized(catalog);
  const r = deserializeRecipe(recipe);
  const { total, unknown } = priceTotal(r, cat, { progress });
  const locked = [];
  for (const slot of SLOT_IDS) {
    const sel = r.slots[slot];
    if (!sel) continue;
    const entry = findPiece(cat, slot, sel.character, sel.piece);
    if (entry && !isUnlocked(entry, progress) && !isOwned(entry, progress)) {
      locked.push({ slot, character: entry.character, piece: entry.piece, unlock: entry.unlock });
    }
  }
  const shortBy = Math.max(0, total - cash);
  return {
    ok: unknown.length === 0 && locked.length === 0 && shortBy === 0,
    totalDue: total,
    cashAfter: cash - total,
    shortBy,
    locked,
    unknown,
  };
}

// -------------------------------------------------------------- randomize

/** Small deterministic PRNG (mulberry32) so a seed = a shareable look. */
export function seededRng(seed) {
  let a = (typeof seed === "string" ? hashString(seed) : Math.trunc(seed ?? 0)) >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Random mix. opts:
 *   rng           () => [0,1)   (default Math.random; pass seededRng(seed) to reproduce)
 *   seed          number|string (shorthand when rng not given)
 *   slots         slot ids to fill (default: all)
 *   characters    restrict pieces to these characters
 *   progress      when given with ownedOnly/unlockedOnly, filter by it
 *   ownedOnly     only pieces the player owns
 *   unlockedOnly  only pieces unlocked for the player
 *   tintChance    0..1 chance a tintable piece gets a random palette tint
 *   keep          existing recipe whose filled slots are kept (dice re-roll rest)
 * Slots with no eligible piece are left empty rather than throwing.
 */
export function randomize(catalog, opts = {}) {
  const cat = ensureNormalized(catalog);
  const rng = opts.rng ?? (opts.seed != null ? seededRng(opts.seed) : Math.random);
  const slots = (opts.slots ?? SLOT_IDS).map(normalizeSlot).filter(Boolean);
  const characters = opts.characters ? new Set(opts.characters.map(normalizeCharacter)) : null;
  const tintChance = opts.tintChance ?? 0.35;
  let recipe = opts.keep ? deserializeRecipe(opts.keep) : createRecipe(opts.name ?? "Random Soul");
  const palette = Object.values(TINT_PALETTE);

  for (const slot of slots) {
    if (opts.keep && recipe.slots[slot]) continue;
    let pool = piecesFor(cat, slot);
    if (characters) pool = pool.filter((e) => characters.has(e.character));
    if (opts.progress && opts.ownedOnly) pool = pool.filter((e) => isOwned(e, opts.progress));
    if (opts.progress && opts.unlockedOnly) pool = pool.filter((e) => isUnlocked(e, opts.progress) || isOwned(e, opts.progress));
    if (!pool.length) { recipe = setPiece(recipe, slot, null); continue; }
    const entry = pool[Math.floor(rng() * pool.length)];
    let tint = null;
    if (entry.tintable && rng() < tintChance) {
      const choices = entry.tints?.length ? entry.tints : palette;
      tint = choices[Math.floor(rng() * choices.length)];
    }
    recipe = setPiece(recipe, slot, { character: entry.character, piece: entry.piece, tint });
  }
  return recipe;
}

// ---------------------------------------------------------- serialization

/** Recipe -> compact JSON string (the save-file / cloud-save form). */
export function serializeRecipe(recipe) {
  return JSON.stringify(deserializeRecipe(recipe));
}

/**
 * Anything recipe-shaped -> canonical recipe. Accepts a JSON string, a
 * recipe object, or a bare { slot: selection } map. Unknown slots are
 * dropped (validateRecipe reports them); malformed selections throw.
 */
export function deserializeRecipe(input) {
  let obj = input;
  if (typeof input === "string") {
    try { obj = JSON.parse(input); } catch { throw new TypeError("recipe string is not valid JSON"); }
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new TypeError("recipe must be an object or JSON string");
  }
  const recipe = createRecipe(typeof obj.name === "string" ? obj.name : "My Soul");
  if (Number.isFinite(obj.version) && obj.version > RECIPE_VERSION) {
    throw new TypeError(`recipe version ${obj.version} is newer than supported ${RECIPE_VERSION}`);
  }
  const rawSlots = obj.slots && typeof obj.slots === "object" ? obj.slots : obj;
  for (const [key, sel] of Object.entries(rawSlots)) {
    const slot = normalizeSlot(key);
    if (!slot || sel == null) continue;
    recipe.slots[slot] = normalizeSelection(sel);
  }
  return recipe;
}

// Share codes: "PC1." + base64url(utf8(JSON)). Short enough to text,
// paste into the in-game phone, or print under a screenshot. Implemented
// by hand so it works identically in browser and Node (no Buffer/btoa).

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function bytesToBase64Url(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b, c] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | ((b ?? 0) >> 4)];
    if (b !== undefined) out += B64[((b & 15) << 2) | ((c ?? 0) >> 6)];
    if (c !== undefined) out += B64[c & 63];
  }
  return out;
}

function base64UrlToBytes(str) {
  const clean = str.replace(/[^A-Za-z0-9\-_]/g, "");
  const bytes = [];
  let acc = 0;
  let bits = 0;
  for (const ch of clean) {
    acc = (acc << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) { bits -= 8; bytes.push((acc >> bits) & 0xff); }
  }
  return new Uint8Array(bytes);
}

export function encodeShareCode(recipe) {
  const json = serializeRecipe(recipe);
  return `PC${RECIPE_VERSION}.${bytesToBase64Url(new TextEncoder().encode(json))}`;
}

export function decodeShareCode(code) {
  if (typeof code !== "string") throw new TypeError("share code must be a string");
  const m = code.trim().match(/^PC(\d+)\.([A-Za-z0-9\-_]+)$/);
  if (!m) throw new TypeError("not a Pink Cloud share code (want PC1.…)");
  if (Number(m[1]) > RECIPE_VERSION) throw new TypeError(`share code version ${m[1]} is newer than supported ${RECIPE_VERSION}`);
  const json = new TextDecoder().decode(base64UrlToBytes(m[2]));
  return deserializeRecipe(json);
}

// ---------------------------------------------------------------- summary

/** One-line human summary, e.g. for save slots / share messages. */
export function summarizeRecipe(recipe) {
  const r = deserializeRecipe(recipe);
  const parts = SLOT_IDS.filter((id) => r.slots[id])
    .map((id) => `${id}: ${r.slots[id].character}'s ${r.slots[id].piece}${r.slots[id].tint ? ` (${r.slots[id].tint})` : ""}`);
  return `${r.name} — ${parts.length ? parts.join(" · ") : "nothing equipped yet"}`;
}

/** Which slots differ between two recipes (for "unsaved changes" UI). */
export function diffRecipes(a, b) {
  const ra = deserializeRecipe(a);
  const rb = deserializeRecipe(b);
  return SLOT_IDS.filter((id) => JSON.stringify(ra.slots[id]) !== JSON.stringify(rb.slots[id]));
}
