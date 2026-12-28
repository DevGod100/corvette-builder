// The whole build is one plain object, so it can be saved, shared, randomised and edited by Claude.
import { DEFAULT_DONOR } from './data/donors.js';
export const DEFAULT = {
  v: 1, name: 'My Corvette', car: { id: 'c8', year: 2026, version: 'Stingray 2LT', body: 'coupe' },
  paint: { color: '#b8101a', finish: 'metallic', pattern: 'none', color2: '#111111', color3: '#8a8d92', scale: 1, shiftA: '#00c8ff', shiftB: '#b400ff', two: 'none', split: .42 },
  stripe: { type: 'none', color: '#111111', color2: '#c9ccd1', width: 1 }, roof: { on: false, color: '#0a0a0b', finish: 'gloss', pattern: 'none' }, hoodPaint: { on: false, color: '#0a0a0b', finish: 'gloss', pattern: 'none' }, kitPaint: { color: '#17181a', finish: 'gloss', pattern: 'carbon', color2: '#050505' },
  chrome: { color: '#e6e6e6', finish: 'chrome' }, sideTrim: { mode: 'auto', color: '#08080a', finish: 'gloss' }, badges: 'stock',
  wheels: { style: 'factory', stockFinish: true, paint: { color: '#8d9094', finish: 'metallic' }, lipOn: false, lip: '#d9dadd', lipFinish: 'chrome', caliper: '#c8102e', caliperFinish: 'gloss', lug: '#9a9a9a', spokes: 0, size: 1, width: 1, dish: 0, tireText: '', tireColor: '#ffffff', sidewall: 'black', disc: 'iron' },
  interior: { stock: true, seat: { mat: 'nappa', color: '#1a1a1c', quilt: false }, panel: { mat: 'leather', color: '#1a1a1c' }, carpet: { color: '#17171a' }, stitch: '#c8102e', belt: '#111111', trim: { color: '#202226', finish: 'gloss', pattern: 'carbon', color2: '#050505' } },
  glass: { color: '#0b0f12', tint: .35, mirror: false, lens: 0, lensColor: '#ffffff' }, engine: { cover: { color: '#b8101a', finish: 'gloss', pattern: 'none' } }, exhaustSound: 'stock',
  kit: { splitter: 'none', canards: 'none', skirts: 'none', arches: 'none', archBody: true, diffuser: 'none', wing: 'none', wingBody: false, fin: 'none', scoop: 'none', hood: 'none', louvre: 'none', front: 'none', rear: 'none', mouth: 'none', exhaust: 'factory', tipColor: '#c9c9c9', tipFinish: 'chrome', flames: false, extra: [] },
  shape: { wide: 0, hips: 0, shoulders: 0, taper: 0, roof: 0, cab: 0, nose: 0, tail: 0, droop: 0, kick: 0, wedge: 0, point: 0, bulge: 0 }, stance: { ride: 0, rake: 0, pokeF: 0, pokeR: 0, camberF: 0, camberR: 0, steer: 0 }, doors: 'normal',
  lights: { head: false, power: 1, color: '#ffffff', tail: '#ff1408', hazard: false }, rgb: { mode: 'static', speed: 1, brightness: 1, under: { on: false, color: '#ff2bd6', color2: '#00c8ff' }, foot: { on: false, color: '#ff2bd6', color2: '#00c8ff' }, engine: { on: false, color: '#ff2020', color2: '#ff8a00' }, wheel: { on: false, color: '#00c8ff', color2: '#ff2bd6' }, grille: { on: false, color: '#ffffff', color2: '#ffffff' } },
  plate: 'C8 26 770', scene: { loc: 'jerusalem_day', rot: 0, light: 1, exposure: 1, sat: 1, contrast: 1, vignette: .14, bloom: .2, tint: '#ffffff', bars: false }, options: [], custom: [], donor: DEFAULT_DONOR,
};
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
// Merge that only accepts known keys of the same type, so a bad share code or a bad AI edit can never break the build.
export function merge(base, patch, problems = [], path = '') { const out = structuredClone(base); if (!isObj(patch)) return out;
  for (const [k, v] of Object.entries(patch)) { const p = path ? path + '.' + k : k; if (!(k in base)) { problems.push(`unknown: ${p}`); continue; } const b = base[k];
    if (isObj(b)) { if (isObj(v)) out[k] = merge(b, v, problems, p); else problems.push(`${p} must be an object`); } else if (Array.isArray(b)) { if (Array.isArray(v)) out[k] = v.slice(0, 80); else problems.push(`${p} must be a list`); } else if (typeof v !== typeof b) problems.push(`${p} must be a ${typeof b}`); else if (typeof v === 'number') { if (Number.isFinite(v)) out[k] = Math.max(-1000, Math.min(3000, v)); } else if (typeof v === 'string') { if (/^#/.test(b) && !/^#[0-9a-f]{6}$/i.test(v)) problems.push(`${p} must be a #rrggbb colour`); else out[k] = v.slice(0, 80); } else out[k] = v; } return out; }
export class Store { constructor() { this.s = structuredClone(DEFAULT); this.subs = new Set(); this.past = []; this.future = []; }
  on(f) { this.subs.add(f); return () => this.subs.delete(f); }
  commit(next, tag = '') { const now = performance.now(); if (!(tag && tag === this.tag && now - this.at < 900)) { this.past.push(this.s); if (this.past.length > 120) this.past.shift(); } this.tag = tag; this.at = now; this.future = []; this.s = next; this.emit(); }
  patch(p, tag) { const problems = []; this.commit(merge(this.s, p, problems), tag); return problems; }
  set(path, v) { const keys = path.split('.'), n = structuredClone(this.s); let o = n; for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = v; this.commit(n, path); }
  get(path) { return path.split('.').reduce((o, k) => o?.[k], this.s); }
  undo() { if (this.past.length) { this.future.push(this.s); this.s = this.past.pop(); this.tag = ''; this.emit(); } } redo() { if (this.future.length) { this.past.push(this.s); this.s = this.future.pop(); this.tag = ''; this.emit(); } }
  emit() { for (const f of this.subs) f(this.s); } }
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const diff = (a, b) => { const o = {}; for (const k of Object.keys(b)) { if (isObj(b[k])) { const d = diff(a[k] || {}, b[k]); if (Object.keys(d).length) o[k] = d; } else if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) o[k] = b[k]; } return o; };
export const encode = s => 'CB1.' + b64(JSON.stringify(diff(DEFAULT, s)));
export function decode(code) { const m = /CB1\.([\w-]+)/.exec(code || ''); if (!m) throw new Error('That is not a Corvette Builder code.'); return merge(DEFAULT, JSON.parse(un64(m[1]))); }
