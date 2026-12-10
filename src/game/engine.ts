// Pure game rules: stats, damage, catching, experience, evolution. No React here.
import { ITEMS, MOVES, SPECIES, typeMultiplier, type Move, type Species, type Status } from "./data";
import { calculate, Generations, Pokemon as CalcPokemon, Move as CalcMove } from '@smogon/calc';

export interface MoveSlot { id: string; pp: number }
export interface Mon {
  uid: string; species: number; nick?: string; level: number; xp: number; hp: number;
  moves: MoveSlot[]; status?: Status; sleep?: number; ball: string; caughtAt: number;
}

export const sp = (m: { species: number }): Species => {
  const s = SPECIES[m.species];
  if (!s) throw new Error(`Unknown species ${m.species}`);
  return s;
};
export const monName = (m: Mon) => m.nick || sp(m).name;
export const maxHp = (m: { species: number; level: number }) => Math.floor((2 * sp(m).hp * m.level) / 100) + m.level + 10;
export const stat = (m: { species: number; level: number }, k: "atk" | "def" | "spe") => Math.floor((2 * sp(m)[k] * m.level) / 100) + 5;
export const xpForLevel = (l: number) => l * l * l;
export const moveOf = (id: string): Move => MOVES[id] ?? (MOVES["tackle"] as Move);

let uidCounter = 0;
export const newUid = () => `${Date.now().toString(36)}${(uidCounter++).toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

export function movesAtLevel(speciesId: number, level: number): MoveSlot[] {
  const s = SPECIES[speciesId];
  if (!s) return [];
  const learned: string[] = [];
  for (const [l, id] of s.learn) if (l <= level && !learned.includes(id)) learned.push(id);
  return learned.slice(-4).map((id) => ({ id, pp: moveOf(id).pp }));
}

export function makeMon(speciesId: number, level: number, ball = "poke-ball"): Mon {
  const base = { species: speciesId, level };
  return { uid: newUid(), species: speciesId, level, xp: xpForLevel(level), hp: maxHp(base), moves: movesAtLevel(speciesId, level), ball, caughtAt: Date.now() };
}

export function healMon(m: Mon) {
  m.hp = maxHp(m);
  delete m.status;
  delete m.sleep;
  m.moves = m.moves.map((s) => ({ ...s, pp: moveOf(s.id).pp }));
}

export interface DamageResult { damage: number; mult: number; crit: boolean; miss: boolean }
export function calcDamage(att: Mon, def: Mon, move: Move, rng: () => number = Math.random): DamageResult {
  if (rng() * 100 >= move.acc) return { damage: 0, mult: 1, crit: false, miss: true };
  const mult = typeMultiplier(move.type, sp(def).types);
  if (move.power === 0) return { damage: 0, mult, crit: false, miss: false };
  const crit = rng() < 1 / 16;
  const gen = Generations.get(9);
  const build = (m: Mon) => {
    const s = sp(m);
    return new CalcPokemon(gen, s.name, {
      level: m.level, curHP: m.hp, status: m.status ?? '',
      ivs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      overrides: { baseStats: { hp: s.hp, atk: s.atk, def: s.def, spa: s.atk, spd: s.def, spe: s.spe } },
    });
  };
  const result = calculate(gen, build(att), build(def), new CalcMove(gen, move.name, { isCrit: crit, overrides: { basePower: move.power } }));
  const [low, high] = result.range();
  const damage = mult === 0 ? 0 : Math.max(1, low + Math.floor(rng() * (high - low + 1)));
  return { damage, mult, crit, miss: false };
}

/** Probability (0–1) that a ball catches the target. */
export function catchChance(target: Mon, ballId: string): number {
  const ball = ITEMS[ballId];
  if (!ball || ball.kind !== "ball") return 0;
  if (ballId === "master-ball") return 1;
  const mh = maxHp(target);
  const statusBonus = target.status === "slp" || target.status === "frz" ? 2 : target.status ? 1.5 : 1;
  const a = (((3 * mh - 2 * target.hp) * sp(target).rate * (ball.value ?? 1)) / (3 * mh)) * statusBonus;
  return Math.max(0, Math.min(1, a / 255));
}

export const xpYield = (foe: Mon, trainer: boolean) => {
  const s = sp(foe);
  const base = (s.hp + s.atk + s.def + s.spe) / 2 * (s.legendary ? 1.5 : 1);
  return Math.max(1, Math.floor(((base * foe.level) / 7) * (trainer ? 1.5 : 1)));
};

/** Adds xp, raises levels; returns levels gained and newly learnable moves. */
export function gainXp(m: Mon, amount: number): { levels: number; newMoves: string[] } {
  let levels = 0;
  const newMoves: string[] = [];
  m.xp += amount;
  while (m.level < 100 && m.xp >= xpForLevel(m.level + 1)) {
    const oldMax = maxHp(m);
    m.level++;
    levels++;
    if (m.hp > 0) m.hp += maxHp(m) - oldMax;
    for (const [l, id] of sp(m).learn) if (l === m.level && !m.moves.some((s) => s.id === id) && !newMoves.includes(id)) newMoves.push(id);
  }
  return { levels, newMoves };
}

export function levelEvolution(m: Mon): number | null {
  const evo = sp(m).evo?.find((e) => e.level !== undefined && m.level >= e.level);
  return evo ? evo.to : null;
}
export function stoneEvolution(m: Mon, stone: string): number | null {
  return sp(m).stones?.[stone] ?? null;
}

export function evolve(m: Mon, to: number) {
  const ratio = m.hp / maxHp(m);
  m.species = to;
  m.hp = Math.max(m.hp > 0 ? 1 : 0, Math.round(maxHp(m) * ratio));
  for (const [l, id] of sp(m).learn) if (l <= m.level && m.moves.length < 4 && !m.moves.some((s) => s.id === id)) m.moves.push({ id, pp: moveOf(id).pp });
}

/** Evolution chain (all stages) for display. */
export function evolutionLine(id: number): number[][] {
  let root = id;
  for (;;) {
    const parent = Object.values(SPECIES).find((s) => s.evo?.some((e) => e.to === root) || Object.values(s.stones ?? {}).includes(root));
    if (!parent) break;
    root = parent.id;
  }
  const stages: number[][] = [[root]];
  for (;;) {
    const last = stages[stages.length - 1] ?? [];
    const next = last.flatMap((sid) => {
      const s = SPECIES[sid];
      return [...(s?.evo?.map((e) => e.to) ?? []), ...Object.values(s?.stones ?? {})];
    }).filter((x, i, a) => a.indexOf(x) === i && SPECIES[x]);
    if (!next.length) break;
    stages.push(next);
  }
  return stages;
}

export const trainerLevel = (xp: number) => Math.floor(Math.sqrt(xp / 50)) + 1;
export const trainerXpFor = (lvl: number) => (lvl - 1) * (lvl - 1) * 50;
