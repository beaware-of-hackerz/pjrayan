// Static game database: types, species, moves, items, locations, gyms, league, quests.
export type Type =
  | "normal" | "fire" | "water" | "grass" | "electric" | "ice" | "fighting" | "poison" | "ground"
  | "flying" | "psychic" | "bug" | "rock" | "ghost" | "dragon" | "dark" | "steel" | "fairy";

export const TYPE_COLORS: Record<Type, string> = {
  normal: "#a8a878", fire: "#f08030", water: "#6890f0", grass: "#78c850", electric: "#f8d030",
  ice: "#98d8d8", fighting: "#c03028", poison: "#a040a0", ground: "#e0c068", flying: "#a890f0",
  psychic: "#f85888", bug: "#a8b820", rock: "#b8a038", ghost: "#705898", dragon: "#7038f8",
  dark: "#705848", steel: "#b8b8d0", fairy: "#ee99ac",
};

// attacker -> [super effective, not very effective, no effect]
const CHART: Partial<Record<Type, [Type[], Type[], Type[]]>> = {
  normal: [[], ["rock", "steel"], ["ghost"]],
  fire: [["grass", "ice", "bug", "steel"], ["fire", "water", "rock", "dragon"], []],
  water: [["fire", "ground", "rock"], ["water", "grass", "dragon"], []],
  grass: [["water", "ground", "rock"], ["fire", "grass", "poison", "flying", "bug", "dragon", "steel"], []],
  electric: [["water", "flying"], ["electric", "grass", "dragon"], ["ground"]],
  ice: [["grass", "ground", "flying", "dragon"], ["fire", "water", "ice", "steel"], []],
  fighting: [["normal", "ice", "rock", "dark", "steel"], ["poison", "flying", "psychic", "bug", "fairy"], ["ghost"]],
  poison: [["grass", "fairy"], ["poison", "ground", "rock", "ghost"], ["steel"]],
  ground: [["fire", "electric", "poison", "rock", "steel"], ["grass", "bug"], ["flying"]],
  flying: [["grass", "fighting", "bug"], ["electric", "rock", "steel"], []],
  psychic: [["fighting", "poison"], ["psychic", "steel"], ["dark"]],
  bug: [["grass", "psychic", "dark"], ["fire", "fighting", "poison", "flying", "ghost", "steel", "fairy"], []],
  rock: [["fire", "ice", "flying", "bug"], ["fighting", "ground", "steel"], []],
  ghost: [["psychic", "ghost"], ["dark"], ["normal"]],
  dragon: [["dragon"], ["steel"], ["fairy"]],
  dark: [["psychic", "ghost"], ["fighting", "dark", "fairy"], []],
  steel: [["ice", "rock", "fairy"], ["fire", "water", "electric", "steel"], []],
  fairy: [["fighting", "dragon", "dark"], ["fire", "poison", "steel"], []],
};

export function typeMultiplier(atk: Type, def: Type[]): number {
  const row = CHART[atk];
  if (!row) return 1;
  let m = 1;
  for (const d of def) {
    if (row[0].includes(d)) m *= 2;
    else if (row[1].includes(d)) m *= 0.5;
    else if (row[2].includes(d)) m *= 0;
  }
  return m;
}

export type Status = "brn" | "par" | "psn" | "slp" | "frz";
export interface Move {
  id: string; name: string; type: Type; power: number; acc: number; pp: number;
  effect?: { status: Status; chance: number }; priority?: number;
}

const M = (id: string, name: string, type: Type, power: number, acc: number, pp: number, effect?: Move["effect"], priority?: number): Move =>
  ({ id, name, type, power, acc, pp, ...(effect ? { effect } : {}), ...(priority ? { priority } : {}) });

export const MOVES: Record<string, Move> = Object.fromEntries([
  M("tackle", "Tackle", "normal", 40, 100, 35), M("scratch", "Scratch", "normal", 40, 100, 35), M("struggle", "Struggle", "normal", 50, 100, 1),
  M("quick-attack", "Quick Attack", "normal", 40, 100, 30, undefined, 1), M("headbutt", "Headbutt", "normal", 70, 100, 15),
  M("body-slam", "Body Slam", "normal", 85, 100, 15, { status: "par", chance: 30 }), M("swift", "Swift", "normal", 60, 100, 20),
  M("hyper-beam", "Hyper Beam", "normal", 150, 90, 5), M("splash", "Splash", "normal", 0, 100, 40),
  M("ember", "Ember", "fire", 40, 100, 25, { status: "brn", chance: 10 }), M("flamethrower", "Flamethrower", "fire", 90, 100, 15, { status: "brn", chance: 10 }),
  M("fire-blast", "Fire Blast", "fire", 110, 85, 5, { status: "brn", chance: 30 }), M("sacred-fire", "Sacred Fire", "fire", 100, 95, 5, { status: "brn", chance: 50 }),
  M("water-gun", "Water Gun", "water", 40, 100, 25), M("bubble-beam", "Bubble Beam", "water", 65, 100, 20),
  M("surf", "Surf", "water", 90, 100, 15), M("hydro-pump", "Hydro Pump", "water", 110, 80, 5),
  M("vine-whip", "Vine Whip", "grass", 45, 100, 25), M("razor-leaf", "Razor Leaf", "grass", 55, 95, 25),
  M("magical-leaf", "Magical Leaf", "grass", 60, 100, 20), M("solar-beam", "Solar Beam", "grass", 120, 100, 10),
  M("sleep-powder", "Sleep Powder", "grass", 0, 75, 15, { status: "slp", chance: 100 }),
  M("thunder-shock", "Thunder Shock", "electric", 40, 100, 30, { status: "par", chance: 10 }),
  M("thunderbolt", "Thunderbolt", "electric", 90, 100, 15, { status: "par", chance: 10 }),
  M("volt-tackle", "Volt Tackle", "electric", 120, 100, 15, { status: "par", chance: 10 }),
  M("thunder", "Thunder", "electric", 110, 70, 10, { status: "par", chance: 30 }),
  M("thunder-wave", "Thunder Wave", "electric", 0, 90, 20, { status: "par", chance: 100 }),
  M("iron-tail", "Iron Tail", "steel", 100, 75, 15),
  M("ice-beam", "Ice Beam", "ice", 90, 100, 10, { status: "frz", chance: 10 }), M("blizzard", "Blizzard", "ice", 110, 70, 5, { status: "frz", chance: 10 }),
  M("karate-chop", "Karate Chop", "fighting", 50, 100, 25), M("cross-chop", "Cross Chop", "fighting", 100, 80, 5),
  M("poison-sting", "Poison Sting", "poison", 15, 100, 35, { status: "psn", chance: 30 }), M("sludge", "Sludge", "poison", 65, 100, 20, { status: "psn", chance: 30 }),
  M("sludge-bomb", "Sludge Bomb", "poison", 90, 100, 10, { status: "psn", chance: 30 }), M("toxic", "Toxic", "poison", 0, 90, 10, { status: "psn", chance: 100 }),
  M("mud-slap", "Mud-Slap", "ground", 20, 100, 10), M("dig", "Dig", "ground", 80, 100, 10), M("earthquake", "Earthquake", "ground", 100, 100, 10),
  M("rock-throw", "Rock Throw", "rock", 50, 90, 15), M("rock-slide", "Rock Slide", "rock", 75, 90, 10),
  M("gust", "Gust", "flying", 40, 100, 35), M("wing-attack", "Wing Attack", "flying", 60, 100, 35),
  M("fly", "Fly", "flying", 90, 95, 15), M("aeroblast", "Aeroblast", "flying", 100, 95, 5),
  M("confusion", "Confusion", "psychic", 50, 100, 25), M("psybeam", "Psybeam", "psychic", 65, 100, 20),
  M("psychic", "Psychic", "psychic", 90, 100, 10), M("psystrike", "Psystrike", "psychic", 100, 100, 10),
  M("bug-bite", "Bug Bite", "bug", 60, 100, 20), M("x-scissor", "X-Scissor", "bug", 80, 100, 15),
  M("lick", "Lick", "ghost", 30, 100, 30, { status: "par", chance: 30 }), M("shadow-ball", "Shadow Ball", "ghost", 80, 100, 15),
  M("dragon-breath", "Dragon Breath", "dragon", 60, 100, 20, { status: "par", chance: 30 }), M("dragon-claw", "Dragon Claw", "dragon", 80, 100, 15),
  M("outrage", "Outrage", "dragon", 120, 100, 10), M("bite", "Bite", "dark", 60, 100, 25), M("crunch", "Crunch", "dark", 80, 100, 15),
  M("dark-pulse", "Dark Pulse", "dark", 80, 100, 15), M("fairy-wind", "Fairy Wind", "fairy", 40, 100, 30), M("moonblast", "Moonblast", "fairy", 95, 100, 15),
  M("judgment", "Judgment", "normal", 100, 100, 10),
].map((m) => [m.id, m]));

export interface Species {
  id: number; name: string; types: Type[]; hp: number; atk: number; def: number; spe: number;
  ability: string; desc: string; learn: [number, string][]; rate: number;
  evo?: { level?: number; to: number }[]; stones?: Record<string, number>; legendary?: boolean;
}

// learnset encoded "level:move level:move"
const S = (id: number, name: string, types: Type[], st: [number, number, number, number], ability: string, rate: number, learn: string, desc: string, extra: Partial<Species> = {}): Species => ({
  id, name, types, hp: st[0], atk: st[1], def: st[2], spe: st[3], ability, rate, desc,
  learn: learn.split(" ").map((p) => { const [l, m] = p.split(":"); return [Number(l), m ?? "tackle"] as [number, string]; }),
  ...extra,
});

const ALL_SPECIES: Species[] = [
  S(1, "Bulbasaur", ["grass", "poison"], [45, 55, 55, 45], "Overgrow", 45, "1:tackle 3:vine-whip 9:sleep-powder 13:razor-leaf 20:sludge 27:solar-beam", "A strange seed was planted on its back at birth. It grows by soaking up sunlight.", { evo: [{ level: 16, to: 2 }] }),
  S(2, "Ivysaur", ["grass", "poison"], [60, 70, 70, 60], "Overgrow", 45, "1:tackle 1:vine-whip 9:sleep-powder 13:razor-leaf 22:sludge 30:solar-beam", "The bud on its back grows heavy; it gains strength in its legs.", { evo: [{ level: 32, to: 3 }] }),
  S(3, "Venusaur", ["grass", "poison"], [80, 90, 90, 80], "Overgrow", 45, "1:vine-whip 1:razor-leaf 32:sludge-bomb 36:solar-beam 44:earthquake", "Its flower blooms after absorbing sunlight, releasing a soothing scent."),
  S(4, "Charmander", ["fire"], [39, 60, 45, 65], "Blaze", 45, "1:scratch 4:ember 10:bite 17:dragon-breath 24:flamethrower 33:fire-blast", "The flame on its tail shows its life force. It burns brightly when it is healthy.", { evo: [{ level: 16, to: 5 }] }),
  S(5, "Charmeleon", ["fire"], [58, 75, 60, 80], "Blaze", 45, "1:scratch 1:ember 12:bite 19:dragon-breath 26:flamethrower 34:fire-blast", "It lashes out with its burning tail and has a fierce temper.", { evo: [{ level: 36, to: 6 }] }),
  S(6, "Charizard", ["fire", "flying"], [78, 95, 80, 100], "Blaze", 45, "1:ember 1:wing-attack 36:flamethrower 40:dragon-claw 46:fire-blast 52:fly", "It spits fire hot enough to melt boulders and soars high in the sky."),
  S(7, "Squirtle", ["water"], [44, 50, 65, 43], "Torrent", 45, "1:tackle 4:water-gun 10:bite 16:bubble-beam 24:surf 33:hydro-pump", "It shelters in its shell and sprays foam with great accuracy.", { evo: [{ level: 16, to: 8 }] }),
  S(8, "Wartortle", ["water"], [59, 65, 80, 58], "Torrent", 45, "1:tackle 1:water-gun 12:bite 18:bubble-beam 26:surf 34:hydro-pump", "Its furry tail is a symbol of long life.", { evo: [{ level: 36, to: 9 }] }),
  S(9, "Blastoise", ["water"], [79, 85, 100, 78], "Torrent", 45, "1:water-gun 1:bite 36:surf 40:ice-beam 46:hydro-pump 52:earthquake", "Water cannons on its shell blast with enough force to punch through steel."),
  S(10, "Caterpie", ["bug"], [45, 30, 35, 45], "Shield Dust", 255, "1:tackle 6:bug-bite", "It devours leaves greedily and protects itself with a foul smell.", { evo: [{ level: 7, to: 11 }] }),
  S(11, "Metapod", ["bug"], [50, 25, 55, 30], "Shed Skin", 120, "1:tackle 7:bug-bite", "Its hard shell protects the soft body inside while it prepares to evolve.", { evo: [{ level: 10, to: 12 }] }),
  S(12, "Butterfree", ["bug", "flying"], [60, 60, 55, 70], "Compound Eyes", 45, "1:confusion 10:gust 13:sleep-powder 20:psybeam 28:x-scissor 34:psychic", "It flutters gracefully, scattering toxic dust from its wings."),
  S(13, "Weedle", ["bug", "poison"], [40, 35, 30, 50], "Shield Dust", 255, "1:poison-sting 6:bug-bite", "A sharp stinger on its head is coated in venom.", { evo: [{ level: 7, to: 14 }] }),
  S(14, "Kakuna", ["bug", "poison"], [45, 25, 50, 35], "Shed Skin", 120, "1:poison-sting 7:bug-bite", "Almost unable to move, it waits patiently to evolve.", { evo: [{ level: 10, to: 15 }] }),
  S(15, "Beedrill", ["bug", "poison"], [65, 90, 40, 75], "Swarm", 45, "1:poison-sting 10:bug-bite 16:sludge 24:x-scissor 32:sludge-bomb", "It flies at high speed and strikes with the poisonous stingers on its arms."),
  S(16, "Pidgey", ["normal", "flying"], [40, 45, 40, 56], "Keen Eye", 255, "1:tackle 5:gust 11:quick-attack 21:wing-attack 31:fly", "A gentle bird that kicks up sand to blind its foes.", { evo: [{ level: 18, to: 17 }] }),
  S(17, "Pidgeotto", ["normal", "flying"], [63, 60, 55, 71], "Keen Eye", 120, "1:gust 1:quick-attack 22:wing-attack 32:fly", "It patrols a wide territory and tears at intruders with sharp claws.", { evo: [{ level: 36, to: 18 }] }),
  S(18, "Pidgeot", ["normal", "flying"], [83, 80, 75, 101], "Keen Eye", 45, "1:wing-attack 1:quick-attack 36:fly 44:hyper-beam", "Its beautiful glossy feathers fan out as it flies at Mach 2."),
  S(19, "Rattata", ["normal"], [30, 56, 35, 72], "Run Away", 255, "1:tackle 4:quick-attack 10:bite 18:headbutt 26:crunch", "It nibbles on anything with its long, sharp fangs.", { evo: [{ level: 20, to: 20 }] }),
  S(20, "Raticate", ["normal"], [55, 81, 60, 97], "Run Away", 127, "1:quick-attack 1:bite 20:headbutt 30:crunch 40:hyper-beam", "Its sturdy fangs grow continuously, so it gnaws to keep them short."),
  S(25, "Pikachu", ["electric"], [35, 55, 40, 90], "Static", 190, "1:thunder-shock 1:quick-attack 8:thunder-wave 14:swift 20:iron-tail 26:thunderbolt 34:volt-tackle 42:thunder", "When several gather, their electricity can build and cause lightning storms.", { stones: { "thunder-stone": 26 } }),
  S(26, "Raichu", ["electric"], [60, 90, 55, 110], "Static", 75, "1:thunderbolt 1:quick-attack 1:iron-tail 40:thunder 46:volt-tackle", "Its long tail serves as a ground to protect itself from its own high voltage."),
  S(35, "Clefairy", ["fairy"], [70, 45, 48, 35], "Cute Charm", 150, "1:tackle 6:fairy-wind 18:swift 28:moonblast 36:psychic", "On nights of a full moon, groups gather to dance under the moonlight."),
  S(41, "Zubat", ["poison", "flying"], [40, 45, 35, 55], "Inner Focus", 255, "1:bite 6:poison-sting 12:wing-attack 20:sludge 30:air-cutter", "It emits ultrasonic waves to sense obstacles in dark caves.", { evo: [{ level: 22, to: 42 }] }),
  S(42, "Golbat", ["poison", "flying"], [75, 80, 70, 90], "Inner Focus", 90, "1:bite 1:wing-attack 22:sludge 30:crunch 38:sludge-bomb", "It drains the life energy of its victims and is relentless."),
  S(44, "Gloom", ["grass", "poison"], [60, 65, 70, 40], "Chlorophyll", 120, "1:vine-whip 1:sleep-powder 18:razor-leaf 26:sludge 34:solar-beam", "The fluid that oozes from its mouth smells horrible.", { stones: { "leaf-stone": 45 } }),
  S(43, "Oddish", ["grass", "poison"], [45, 50, 55, 30], "Chlorophyll", 255, "1:vine-whip 5:poison-sting 9:sleep-powder 15:razor-leaf 24:sludge", "During the day it buries itself in soil; at night it wanders.", { evo: [{ level: 21, to: 44 }] }),
  S(45, "Vileplume", ["grass", "poison"], [75, 90, 85, 50], "Chlorophyll", 45, "1:razor-leaf 1:sludge 30:solar-beam 36:sludge-bomb 42:moonblast", "It has the world's largest petals, scattering allergenic pollen."),
  S(52, "Meowth", ["normal"], [40, 45, 35, 90], "Pickup", 255, "1:scratch 6:bite 14:swift 22:headbutt 30:dark-pulse", "It loves shiny round coins and wanders the streets at night."),
  S(54, "Psyduck", ["water"], [50, 52, 48, 55], "Damp", 190, "1:scratch 4:water-gun 10:confusion 20:bubble-beam 28:psybeam 36:surf", "It is constantly troubled by headaches that unleash odd powers.", { evo: [{ level: 33, to: 55 }] }),
  S(55, "Golduck", ["water"], [80, 82, 78, 85], "Damp", 75, "1:water-gun 1:confusion 33:surf 40:psychic 48:hydro-pump", "It swims gracefully in lakes using its webbed limbs."),
  S(58, "Growlithe", ["fire"], [55, 70, 45, 60], "Intimidate", 190, "1:bite 4:ember 14:headbutt 24:flamethrower 34:crunch", "A loyal Pokémon that bravely barks to protect its trainer.", { stones: { "fire-stone": 59 } }),
  S(59, "Arcanine", ["fire"], [90, 110, 80, 95], "Intimidate", 75, "1:bite 1:flamethrower 40:crunch 46:fire-blast 52:outrage", "An ancient legend praised its majestic speed across the land."),
  S(63, "Abra", ["psychic"], [25, 60, 30, 90], "Synchronize", 200, "1:confusion", "It sleeps 18 hours a day and teleports when sensing danger.", { evo: [{ level: 16, to: 64 }] }),
  S(64, "Kadabra", ["psychic"], [40, 85, 45, 105], "Synchronize", 100, "1:confusion 16:psybeam 26:psychic 34:shadow-ball", "It holds a silver spoon that amplifies its alpha waves.", { evo: [{ level: 36, to: 65 }] }),
  S(65, "Alakazam", ["psychic"], [55, 110, 65, 120], "Synchronize", 50, "1:psybeam 1:psychic 36:shadow-ball 44:dark-pulse", "Its brain grows continually, giving it an IQ of 5,000."),
  S(66, "Machop", ["fighting"], [70, 80, 50, 35], "Guts", 180, "1:karate-chop 7:headbutt 13:rock-throw 22:cross-chop 32:earthquake", "Its whole body is muscle; it trains by lifting Graveler.", { evo: [{ level: 28, to: 67 }] }),
  S(67, "Machoke", ["fighting"], [80, 100, 70, 45], "Guts", 90, "1:karate-chop 1:rock-throw 28:cross-chop 36:earthquake", "Its belt keeps its overflowing power in check.", { evo: [{ level: 40, to: 68 }] }),
  S(68, "Machamp", ["fighting"], [90, 130, 80, 55], "Guts", 45, "1:cross-chop 1:rock-slide 40:earthquake 48:hyper-beam", "With four arms it can throw 1,000 punches in two seconds."),
  S(74, "Geodude", ["rock", "ground"], [40, 80, 100, 20], "Sturdy", 255, "1:tackle 6:rock-throw 12:mud-slap 18:dig 26:rock-slide 34:earthquake", "Often mistaken for a boulder, it rests in mountain paths.", { evo: [{ level: 25, to: 75 }] }),
  S(75, "Graveler", ["rock", "ground"], [55, 95, 115, 35], "Sturdy", 120, "1:rock-throw 1:mud-slap 25:rock-slide 32:dig 40:earthquake", "It rolls down slopes, not caring what it runs over.", { evo: [{ level: 40, to: 76 }] }),
  S(76, "Golem", ["rock", "ground"], [80, 120, 130, 45], "Sturdy", 45, "1:rock-slide 1:dig 40:earthquake 48:hyper-beam", "Its boulder-like body is unaffected even by dynamite."),
  S(77, "Ponyta", ["fire"], [50, 85, 55, 90], "Flash Fire", 190, "1:tackle 5:ember 15:quick-attack 25:flamethrower 35:fire-blast", "Its hooves are ten times harder than diamonds."),
  S(81, "Magnemite", ["electric", "steel"], [25, 65, 70, 45], "Magnet Pull", 190, "1:tackle 6:thunder-shock 12:thunder-wave 22:swift 30:thunderbolt", "It floats using electromagnetic waves from its units."),
  S(87, "Dewgong", ["water", "ice"], [90, 70, 80, 70], "Thick Fat", 75, "1:headbutt 1:surf 34:ice-beam 44:blizzard", "Its streamlined body is perfect for swimming in icy seas."),
  S(92, "Gastly", ["ghost", "poison"], [30, 70, 35, 80], "Levitate", 190, "1:lick 8:confusion 16:sludge 24:shadow-ball", "Its body is made of gas that can topple an elephant.", { evo: [{ level: 25, to: 93 }] }),
  S(93, "Haunter", ["ghost", "poison"], [45, 90, 45, 95], "Levitate", 90, "1:lick 1:sludge 25:shadow-ball 34:dark-pulse", "It hides in the dark, waiting to lick its prey.", { evo: [{ level: 38, to: 94 }] }),
  S(94, "Gengar", ["ghost", "poison"], [60, 110, 65, 110], "Cursed Body", 45, "1:shadow-ball 1:sludge-bomb 38:dark-pulse 46:psychic", "It lurks in shadows and steals the heat of its surroundings."),
  S(95, "Onix", ["rock", "ground"], [35, 45, 160, 70], "Rock Head", 45, "1:tackle 4:rock-throw 12:dig 20:rock-slide 30:iron-tail 38:earthquake", "It burrows underground at 50 mph, leaving tunnels behind."),
  S(100, "Voltorb", ["electric"], [40, 50, 50, 100], "Soundproof", 190, "1:tackle 6:thunder-shock 15:swift 25:thunderbolt", "It looks like a Poké Ball and explodes at the slightest shock."),
  S(104, "Cubone", ["ground"], [50, 50, 95, 35], "Rock Head", 190, "1:headbutt 7:mud-slap 15:bite 24:dig 32:earthquake", "It wears the skull of its departed mother."),
  S(109, "Koffing", ["poison"], [40, 65, 95, 35], "Levitate", 190, "1:tackle 5:poison-sting 12:sludge 24:toxic 32:sludge-bomb", "Its thin balloon body is filled with toxic gases.", { evo: [{ level: 35, to: 110 }] }),
  S(110, "Weezing", ["poison"], [65, 90, 120, 60], "Levitate", 60, "1:sludge 1:toxic 35:sludge-bomb 42:shadow-ball", "It lives and grows by absorbing gases and germs."),
  S(111, "Rhyhorn", ["ground", "rock"], [80, 85, 95, 25], "Lightning Rod", 120, "1:tackle 10:rock-throw 20:dig 30:rock-slide 38:earthquake", "Its brain is tiny; it charges without thinking.", { evo: [{ level: 42, to: 112 }] }),
  S(112, "Rhydon", ["ground", "rock"], [105, 130, 120, 40], "Lightning Rod", 60, "1:rock-slide 1:dig 42:earthquake 50:hyper-beam", "Its armour-like hide protects it even from molten lava."),
  S(114, "Tangela", ["grass"], [65, 55, 115, 60], "Chlorophyll", 45, "1:vine-whip 10:sleep-powder 20:magical-leaf 32:solar-beam", "Blue vines shroud its body; its true face remains a mystery."),
  S(118, "Goldeen", ["water"], [45, 67, 60, 63], "Swift Swim", 225, "1:water-gun 10:headbutt 20:bubble-beam 30:surf", "Its dorsal, pectoral and tail fins wave elegantly in water."),
  S(120, "Staryu", ["water"], [30, 45, 55, 85], "Natural Cure", 225, "1:tackle 6:water-gun 14:swift 22:bubble-beam 30:psybeam", "Its red core glows at night like a star.", { stones: { "water-stone": 121 } }),
  S(121, "Starmie", ["water", "psychic"], [60, 100, 85, 115], "Natural Cure", 60, "1:water-gun 1:swift 30:surf 36:psychic 44:hydro-pump", "Its seven-sided core gives off radio signals into space."),
  S(123, "Scyther", ["bug", "flying"], [70, 110, 80, 105], "Swarm", 45, "1:quick-attack 10:wing-attack 20:bug-bite 30:x-scissor 40:air-slash", "Its scythes become sharper every time it cuts through hard objects."),
  S(129, "Magikarp", ["water"], [20, 10, 55, 80], "Swift Swim", 255, "1:splash 15:tackle", "An infamously weak Pokémon that can only splash around.", { evo: [{ level: 20, to: 130 }] }),
  S(130, "Gyarados", ["water", "flying"], [95, 125, 79, 81], "Intimidate", 45, "1:bite 1:water-gun 20:crunch 30:surf 40:hydro-pump 50:hyper-beam", "Once it begins to rampage, it won't stop until everything is destroyed."),
  S(131, "Lapras", ["water", "ice"], [130, 85, 80, 60], "Water Absorb", 45, "1:water-gun 1:body-slam 30:surf 38:ice-beam 46:blizzard", "A gentle soul that loves to ferry people across the sea."),
  S(133, "Eevee", ["normal"], [55, 55, 50, 55], "Adaptability", 45, "1:tackle 5:quick-attack 10:bite 17:swift 25:headbutt 33:body-slam", "Its irregular genes let it evolve into many different forms.", { stones: { "water-stone": 134, "thunder-stone": 135, "fire-stone": 136, "sun-shard": 196, "moon-shard": 197, "leaf-stone": 470, "ice-stone": 471, "fairy-ribbon": 700 } }),
  S(134, "Vaporeon", ["water"], [130, 65, 60, 65], "Water Absorb", 45, "1:water-gun 1:quick-attack 20:bubble-beam 30:surf 40:hydro-pump 46:ice-beam", "Its cell structure resembles water molecules; it can melt into water."),
  S(135, "Jolteon", ["electric"], [65, 110, 60, 130], "Volt Absorb", 45, "1:thunder-shock 1:quick-attack 20:thunder-wave 30:thunderbolt 40:thunder", "It bristles its fur into needles and fires them."),
  S(136, "Flareon", ["fire"], [65, 130, 60, 65], "Flash Fire", 45, "1:ember 1:quick-attack 20:bite 30:flamethrower 40:fire-blast", "Its flame sac can reach 1,650°F."),
  S(196, "Espeon", ["psychic"], [65, 130, 95, 110], "Synchronize", 45, "1:confusion 1:quick-attack 20:psybeam 30:psychic 40:shadow-ball", "Its fine fur senses air currents to predict its foe's moves."),
  S(197, "Umbreon", ["dark"], [95, 65, 130, 65], "Synchronize", 45, "1:bite 1:quick-attack 20:crunch 30:dark-pulse 40:shadow-ball", "Its rings glow when it is exposed to moonlight."),
  S(470, "Leafeon", ["grass"], [65, 110, 130, 95], "Leaf Guard", 45, "1:razor-leaf 1:quick-attack 20:magical-leaf 30:x-scissor 40:solar-beam", "It photosynthesizes like a plant and lives peacefully."),
  S(471, "Glaceon", ["ice"], [65, 130, 110, 65], "Snow Cloak", 45, "1:ice-beam 1:quick-attack 20:bite 30:blizzard 40:shadow-ball", "It freezes the air around it to create diamond dust."),
  S(700, "Sylveon", ["fairy"], [95, 110, 130, 60], "Cute Charm", 45, "1:fairy-wind 1:quick-attack 20:swift 30:moonblast 40:psychic", "It wraps its ribbons around its trainer's arm to walk together."),
  S(143, "Snorlax", ["normal"], [160, 110, 65, 30], "Thick Fat", 25, "1:tackle 10:headbutt 20:body-slam 34:crunch 44:hyper-beam", "It eats nearly 900 pounds of food a day, then sleeps."),
  S(147, "Dratini", ["dragon"], [41, 64, 45, 50], "Shed Skin", 45, "1:tackle 6:thunder-wave 15:dragon-breath 25:dragon-claw 35:outrage", "Long thought to be a myth, it sheds its skin as it grows.", { evo: [{ level: 30, to: 148 }] }),
  S(148, "Dragonair", ["dragon"], [61, 84, 65, 70], "Shed Skin", 45, "1:dragon-breath 1:thunder-wave 30:dragon-claw 40:outrage", "It can control the weather and is said to bring good fortune.", { evo: [{ level: 55, to: 149 }] }),
  S(149, "Dragonite", ["dragon", "flying"], [91, 134, 95, 80], "Inner Focus", 45, "1:dragon-claw 1:wing-attack 55:outrage 60:hyper-beam", "It circles the globe in 16 hours and rescues sailors at sea."),
  S(144, "Articuno", ["ice", "flying"], [90, 95, 100, 85], "Pressure", 3, "1:gust 1:ice-beam 50:blizzard 60:fly", "A legendary bird said to appear to doomed travellers lost in icy mountains.", { legendary: true }),
  S(145, "Zapdos", ["electric", "flying"], [90, 125, 90, 100], "Pressure", 3, "1:thunder-shock 1:thunderbolt 50:thunder 60:fly", "A legendary bird that appears from thunderclouds while dropping bolts.", { legendary: true }),
  S(146, "Moltres", ["fire", "flying"], [90, 125, 90, 90], "Pressure", 3, "1:ember 1:flamethrower 50:fire-blast 60:fly", "A legendary bird of flame. Its flapping wings make brilliant sparks.", { legendary: true }),
  S(150, "Mewtwo", ["psychic"], [106, 154, 90, 130], "Pressure", 3, "1:psychic 1:psystrike 1:shadow-ball 70:ice-beam", "Created by genetic manipulation; it is the most savage of all.", { legendary: true }),
  S(151, "Mew", ["psychic"], [100, 100, 100, 100], "Synchronize", 3, "1:psychic 1:swift 40:shadow-ball 50:flamethrower 60:surf", "Said to contain the DNA of every Pokémon, it can learn any move.", { legendary: true }),
  S(249, "Lugia", ["psychic", "flying"], [106, 90, 130, 110], "Pressure", 3, "1:aeroblast 1:psychic 50:surf 60:ice-beam", "Guardian of the seas; a flap of its wings can blow apart houses.", { legendary: true }),
  S(250, "Ho-Oh", ["fire", "flying"], [106, 130, 90, 90], "Pressure", 3, "1:sacred-fire 1:fly 50:solar-beam 60:earthquake", "Its feathers glow in seven colours; it brings happiness to those who see it.", { legendary: true }),
  S(251, "Celebi", ["psychic", "grass"], [100, 100, 100, 100], "Natural Cure", 3, "1:confusion 1:magical-leaf 40:psychic 50:solar-beam", "It wanders across time and appears only in peaceful forests.", { legendary: true }),
  S(384, "Rayquaza", ["dragon", "flying"], [105, 150, 90, 95], "Air Lock", 3, "1:dragon-claw 1:fly 60:outrage 70:hyper-beam", "It lives in the ozone layer and descends to calm warring titans.", { legendary: true }),
  S(493, "Arceus", ["normal"], [120, 120, 120, 120], "Multitype", 3, "1:judgment 1:earthquake 70:shadow-ball 80:hyper-beam", "Mythology says it shaped the universe with its thousand arms.", { legendary: true }),
];
// fix learnset references to moves that don't exist
for (const s of ALL_SPECIES) s.learn = s.learn.map(([l, m]) => [l, MOVES[m] ? m : m === "air-slash" || m === "air-cutter" ? "wing-attack" : "tackle"]);

export const SPECIES: Record<number, Species> = Object.fromEntries(ALL_SPECIES.map((s) => [s.id, s]));
export const SPECIES_LIST = ALL_SPECIES;
export const STARTERS = [25, 1, 4, 7, 133];
export const art = (id: number) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

// ---------- Items ----------
export type ItemKind = "ball" | "heal" | "revive" | "status" | "stone" | "key" | "candy";
export interface Item { id: string; name: string; kind: ItemKind; price: number; desc: string; value?: number; icon: string }
export const ITEMS: Record<string, Item> = Object.fromEntries(([
  { id: "poke-ball", name: "Poké Ball", kind: "ball", price: 200, value: 1, icon: "🔴", desc: "A standard ball for catching wild Pokémon." },
  { id: "great-ball", name: "Great Ball", kind: "ball", price: 600, value: 1.5, icon: "🔵", desc: "A better ball with a higher catch rate." },
  { id: "ultra-ball", name: "Ultra Ball", kind: "ball", price: 1200, value: 2, icon: "🟡", desc: "A high-performance ball for tough catches." },
  { id: "luxury-ball", name: "Luxury Ball", kind: "ball", price: 1000, value: 1.25, icon: "⚫", desc: "A comfy ball; caught Pokémon start with full HP and PP." },
  { id: "master-ball", name: "Master Ball", kind: "ball", price: 0, value: 255, icon: "🟣", desc: "Catches any wild Pokémon without fail." },
  { id: "potion", name: "Potion", kind: "heal", price: 300, value: 20, icon: "🧪", desc: "Restores 20 HP." },
  { id: "super-potion", name: "Super Potion", kind: "heal", price: 700, value: 60, icon: "💜", desc: "Restores 60 HP." },
  { id: "hyper-potion", name: "Hyper Potion", kind: "heal", price: 1500, value: 200, icon: "💖", desc: "Restores 200 HP." },
  { id: "revive", name: "Revive", kind: "revive", price: 1500, icon: "💎", desc: "Revives a fainted Pokémon with half HP." },
  { id: "full-heal", name: "Full Heal", kind: "status", price: 600, icon: "✨", desc: "Cures all status problems." },
  { id: "rare-candy", name: "Rare Candy", kind: "candy", price: 4800, icon: "🍬", desc: "Raises a Pokémon's level by one." },
  { id: "fire-stone", name: "Fire Stone", kind: "stone", price: 2100, icon: "🔥", desc: "Evolves certain Fire-loving Pokémon." },
  { id: "water-stone", name: "Water Stone", kind: "stone", price: 2100, icon: "💧", desc: "Evolves certain Water-loving Pokémon." },
  { id: "thunder-stone", name: "Thunder Stone", kind: "stone", price: 2100, icon: "⚡", desc: "Evolves certain Electric-loving Pokémon." },
  { id: "leaf-stone", name: "Leaf Stone", kind: "stone", price: 2100, icon: "🍃", desc: "Evolves certain Grass-loving Pokémon." },
  { id: "ice-stone", name: "Ice Stone", kind: "stone", price: 2100, icon: "❄️", desc: "Evolves certain Ice-loving Pokémon." },
  { id: "sun-shard", name: "Sun Shard", kind: "stone", price: 3000, icon: "☀️", desc: "A warm shard. Eevee evolves into Espeon." },
  { id: "moon-shard", name: "Moon Shard", kind: "stone", price: 3000, icon: "🌙", desc: "A cold shard. Eevee evolves into Umbreon." },
  { id: "fairy-ribbon", name: "Fairy Ribbon", kind: "stone", price: 3000, icon: "🎀", desc: "A pretty ribbon. Eevee evolves into Sylveon." },
  { id: "silph-scope", name: "Silph Scope", kind: "key", price: 0, icon: "🔭", desc: "Reveals the ghosts in Pokémon Tower." },
] as Item[]).map((i) => [i.id, i]));
export const MART_STOCK = ["poke-ball", "great-ball", "ultra-ball", "luxury-ball", "potion", "super-potion", "hyper-potion", "revive", "full-heal", "rare-candy", "fire-stone", "water-stone", "thunder-stone", "leaf-stone", "ice-stone", "sun-shard", "moon-shard", "fairy-ribbon"];

// ---------- Trainers ----------
export interface TrainerDef {
  id: string; name: string; title: string; avatar: string; team: [number, number][]; money: number;
  intro: string; outro: string; requires?: Req;
}
export interface Req { badges?: number; trainers?: string[]; champion?: boolean }

export const AVATARS = ["🧢", "👒", "🎩", "🪖", "👑", "🎀", "🧑‍🎤", "🥷"];

// ---------- Gyms ----------
export interface Gym { id: string; leader: string; badge: string; badgeIcon: string; type: Type; location: string; theme: string; trainers: TrainerDef[]; leaderDef: TrainerDef; requires: number }
const T = (id: string, name: string, title: string, avatar: string, team: [number, number][], money: number, intro: string, outro: string, requires?: Req): TrainerDef =>
  ({ id, name, title, avatar, team, money, intro, outro, ...(requires ? { requires } : {}) });

export const GYMS: Gym[] = [
  { id: "pewter", leader: "Brock", badge: "Boulder Badge", badgeIcon: "🪨", type: "rock", location: "pewter", theme: "rock", requires: 0,
    trainers: [T("g1t", "Camper Liam", "Gym Trainer", "🧗", [[74, 9], [19, 9]], 300, "Brock's rock-hard defence is unbeatable!", "Not bad... but Brock is tougher.")],
    leaderDef: T("brock", "Brock", "Gym Leader", "🪨", [[74, 12], [95, 14]], 1400, "I'm Brock! My rock-hard willpower shows in my Pokémon. Show me what you've got!", "I took you for granted. Take the Boulder Badge!") },
  { id: "cerulean", leader: "Misty", badge: "Cascade Badge", badgeIcon: "💧", type: "water", location: "cerulean", theme: "water", requires: 1,
    trainers: [T("g2t", "Swimmer Luis", "Gym Trainer", "🏊", [[118, 16], [54, 16]], 450, "Splash! Misty is the best!", "I got washed away...")],
    leaderDef: T("misty", "Misty", "Gym Leader", "💧", [[120, 18], [121, 21]], 2100, "My policy is an all-out offensive with water-type Pokémon!", "Wow, you're too much! Here's the Cascade Badge.") },
  { id: "vermilion", leader: "Lt. Surge", badge: "Thunder Badge", badgeIcon: "⚡", type: "electric", location: "vermilion", theme: "electric", requires: 2,
    trainers: [T("g3t", "Sailor Dwayne", "Gym Trainer", "⚓", [[81, 21], [100, 22]], 600, "The Lieutenant will shock you, kid!", "Zapped!")],
    leaderDef: T("surge", "Lt. Surge", "Gym Leader", "⚡", [[100, 21], [25, 23], [26, 26]], 2600, "Hey kid! Electric Pokémon saved me in the war. They'll zap you too!", "Now that's a shocker! Take the Thunder Badge!") },
  { id: "celadon", leader: "Erika", badge: "Rainbow Badge", badgeIcon: "🌈", type: "grass", location: "celadon", theme: "grass", requires: 3,
    trainers: [T("g4t", "Beauty Tamia", "Gym Trainer", "🌸", [[43, 27], [44, 28]], 800, "Erika's flowers are lovely and deadly.", "Oh, my petals...")],
    leaderDef: T("erika", "Erika", "Gym Leader", "🌸", [[114, 29], [44, 30], [45, 32]], 3200, "Welcome. I am Erika, a student of flower arranging. Shall we battle?", "Oh! I concede. You are remarkably strong. The Rainbow Badge is yours.") },
  { id: "fuchsia", leader: "Koga", badge: "Soul Badge", badgeIcon: "💜", type: "poison", location: "fuchsia", theme: "poison", requires: 4,
    trainers: [T("g5t", "Juggler Kirk", "Gym Trainer", "🤹", [[109, 33], [92, 34]], 900, "Ninjas are invisible! Can you find me?", "You saw through me!")],
    leaderDef: T("koga", "Koga", "Gym Leader", "🥷", [[109, 36], [93, 37], [110, 39]], 3900, "Fwahahaha! A mere child dares challenge me? Despair at the power of poison!", "Humph! You have proven your worth. Take the Soul Badge.") },
  { id: "saffron", leader: "Sabrina", badge: "Marsh Badge", badgeIcon: "🔮", type: "psychic", location: "saffron", theme: "psychic", requires: 5,
    trainers: [T("g6t", "Psychic Tyron", "Gym Trainer", "🔮", [[63, 38], [64, 39]], 1000, "Sabrina foresaw your arrival.", "My vision was wrong...")],
    leaderDef: T("sabrina", "Sabrina", "Gym Leader", "🔮", [[64, 40], [121, 41], [65, 43]], 4300, "I had a vision of your arrival. I dislike fighting, but you wish it, so...", "This loss shocks me! But a loss is a loss. Take the Marsh Badge.") },
  { id: "cinnabar", leader: "Blaine", badge: "Volcano Badge", badgeIcon: "🌋", type: "fire", location: "cinnabar", theme: "fire", requires: 6,
    trainers: [T("g7t", "Burglar Quinn", "Gym Trainer", "🔥", [[58, 42], [77, 43]], 1100, "Blaine's quiz is hot! So are my Pokémon!", "I'm burnt out...")],
    leaderDef: T("blaine", "Blaine", "Gym Leader", "🌋", [[77, 44], [136, 45], [59, 47]], 4700, "Hah! I am Blaine! The hotheaded quiz master! My fiery Pokémon will incinerate you!", "I have burnt out! You have earned the Volcano Badge!") },
  { id: "viridian", leader: "Giovanni", badge: "Earth Badge", badgeIcon: "🌍", type: "ground", location: "viridian-city", theme: "ground", requires: 7,
    trainers: [T("g8t", "Rocket Admin Archer", "Team Rocket", "🚀", [[42, 46], [110, 47]], 1500, "The boss is waiting. You won't get past me!", "Boss... forgive me...")],
    leaderDef: T("giovanni", "Giovanni", "Rocket Boss", "🕴️", [[111, 48], [104, 48], [112, 52]], 6000, "So, you've come this far. I am Giovanni, leader of Team Rocket and master of this gym!", "Ha! That was a truly intense fight. I'm disbanding Team Rocket. Take the Earth Badge.") },
];

export const LEAGUE: TrainerDef[] = [
  T("lorelei", "Lorelei", "Elite Four", "❄️", [[87, 54], [131, 56]], 5000, "Welcome to the Pokémon League. I am Lorelei of the Elite Four. No one can best me in icy battle!", "How dare you!"),
  T("bruno", "Bruno", "Elite Four", "🥋", [[95, 55], [68, 58]], 5200, "I am Bruno of the Elite Four! Through rigorous training, my Pokémon are unstoppable!", "Why? How could I lose?"),
  T("agatha", "Agatha", "Elite Four", "👻", [[93, 56], [94, 60]], 5400, "I'm Agatha of the Elite Four. Oak's taken a lot of interest in you, child!", "Oh my! You're something special, child!"),
  T("lance", "Lance", "Elite Four", "🐉", [[130, 58], [148, 58], [149, 62]], 5600, "I lead the Elite Four. You can call me Lance the dragon trainer!", "That's it! I hate to admit it, but you are a Pokémon master!"),
  T("blue", "Blue", "Champion", "😎", [[18, 61], [65, 61], [59, 62], [130, 63], [9, 65]], 10000, "Hey! I was looking forward to seeing you! My rival should be strong to keep me sharp. I'm the most powerful trainer in the world!", "NO! That can't be! You beat my best! After all that work... my reign is over."),
];

// ---------- Locations ----------
export interface Encounter { id: number; min: number; max: number; w: number }
export interface DialogNode { text: string; options?: { label: string; next?: string; action?: string }[] }
export interface NPC { id: string; name: string; avatar: string; dialog: Record<string, DialogNode> }
export interface Legend { id: number; level: number; requires: Req; hint: string; site: string }
export interface Location {
  id: string; name: string; tagline: string; x: number; y: number; biome: string; scene: string;
  requires: Req; encounters: Encounter[]; npcs: NPC[]; trainers: TrainerDef[]; hidden: { item: string; qty: number; spot: string };
  center?: boolean; mart?: boolean; gym?: string; league?: boolean; legend?: Legend; area: string;
}
const E = (id: number, min: number, max: number, w: number): Encounter => ({ id, min, max, w });
const simple = (id: string, name: string, avatar: string, text: string, reply?: string): NPC => ({
  id, name, avatar, dialog: { start: { text, options: [{ label: "Tell me more", next: "more" }, { label: "Bye!" }] }, more: { text: reply ?? "Good luck on your journey, trainer!" } },
});

export const LOCATIONS: Location[] = [
  { id: "pallet", name: "Pallet Town", tagline: "Shades of your journey await", x: 18, y: 82, biome: "town", scene: "🏡🌳🏠🌼", requires: {}, area: "Professor Oak's Lab", center: true,
    encounters: [E(16, 2, 4, 5), E(19, 2, 4, 5)],
    npcs: [
      { id: "oak", name: "Professor Oak", avatar: "👴", dialog: {
        start: { text: "Ah, there you are! The world of Pokémon is vast. Team Rocket has been spotted near Mt. Moon stealing Pokémon. Will you help?", options: [{ label: "I'll stop them!", next: "brave" }, { label: "What should I do first?", next: "tips" }, { label: "Can I have some Poké Balls?", next: "balls" }] },
        brave: { text: "That's the spirit! Collect Gym badges to grow stronger. With eight, the Pokémon League will open its doors." },
        tips: { text: "Walk in the tall grass to find wild Pokémon. Weaken them before throwing a ball. Heal at a Pokémon Centre!" },
        balls: { text: "Of course! Take these — once. Use them wisely.", options: [{ label: "Thank you!", action: "gift:poke-ball:5:oak-balls" }] } } },
      simple("mom", "Mom", "👩", "Remember to rest at the Pokémon Centre when your Pokémon are tired!", "I'm so proud of you. Call home sometimes!"),
    ],
    trainers: [], hidden: { item: "potion", qty: 2, spot: "behind the lab's fence" } },
  { id: "viridian-city", name: "Viridian City", tagline: "The eternally green paradise", x: 22, y: 60, biome: "town", scene: "🌲🏪🏥🌲", requires: {}, area: "City streets", center: true, mart: true, gym: "viridian",
    encounters: [E(16, 3, 5, 4), E(19, 3, 5, 4), E(52, 4, 6, 2)],
    npcs: [simple("old-man", "Old Man", "👨‍🦳", "The gym leader here is never around... strange folk in black visit at night.", "They wore a red 'R' on their shirts. Be careful!")],
    trainers: [T("rival1", "Blue", "Rival", "😎", [[16, 6], [19, 6]], 400, "Hey! Gramps gave you a Pokémon too? Let's see whose is stronger!", "What? I picked the wrong Pokémon! Smell ya later!")],
    hidden: { item: "great-ball", qty: 1, spot: "under a bench" } },
  { id: "viridian-forest", name: "Viridian Forest", tagline: "A natural maze of trees", x: 26, y: 40, biome: "forest", scene: "🌲🌳🍄🌲🐛", requires: {}, area: "Deep woods",
    encounters: [E(10, 3, 6, 6), E(13, 3, 6, 6), E(25, 4, 6, 2), E(1, 4, 6, 1), E(16, 4, 6, 3)],
    npcs: [simple("bug-kid", "Bug Catcher", "🧒", "Did you know Caterpie evolve really quickly? Level 7!", "Butterfree learns Psychic moves later on.")],
    trainers: [T("bug1", "Bug Catcher Rick", "Trainer", "🧒", [[10, 6], [13, 6]], 120, "Bugs are the best! Let's battle!", "No! Caterpie!")],
    hidden: { item: "potion", qty: 3, spot: "in a hollow tree" },
    legend: { id: 251, level: 40, requires: { badges: 4 }, hint: "A shimmering shrine hums with time itself...", site: "Ilex Shrine" } },
  { id: "pewter", name: "Pewter City", tagline: "A stone-gray city", x: 30, y: 22, biome: "rock", scene: "🪨🏛️🦴🪨", requires: {}, area: "Pewter Museum", center: true, mart: true, gym: "pewter",
    encounters: [E(74, 6, 9, 4), E(19, 6, 8, 3)],
    npcs: [simple("scientist", "Museum Researcher", "🧑‍🔬", "Fossils of ancient Pokémon have been found in Mt. Moon. Team Rocket wants them!", "Researchers think some Pokémon are thousands of years old.")],
    trainers: [], hidden: { item: "super-potion", qty: 1, spot: "near the museum's fossil" } },
  { id: "mt-moon", name: "Mt. Moon", tagline: "A mysterious cave of meteorites", x: 48, y: 14, biome: "cave", scene: "⛰️🌑🦇💎", requires: { badges: 1 }, area: "Crater chamber",
    encounters: [E(41, 8, 12, 6), E(74, 8, 12, 5), E(35, 9, 12, 1), E(95, 10, 12, 1), E(66, 9, 12, 2)],
    npcs: [simple("hiker", "Hiker", "🧔", "Rocket Grunts are digging for Moon Stones deep inside!", "Clefairy dance here under the moonlight.")],
    trainers: [T("rocket1", "Rocket Grunt", "Team Rocket", "🚀", [[19, 12], [41, 12], [109, 13]], 650, "We, Team Rocket, are taking these fossils! Get lost, kid!", "Blast it! Team Rocket is blasting off!")],
    hidden: { item: "moon-shard", qty: 1, spot: "in a moonlit crater" } },
  { id: "cerulean", name: "Cerulean City", tagline: "A mysterious, blue aura surrounds it", x: 66, y: 22, biome: "water", scene: "🌊🏙️🌉💧", requires: { badges: 1 }, area: "Nugget Bridge", center: true, mart: true, gym: "cerulean",
    encounters: [E(54, 12, 15, 4), E(129, 10, 15, 5), E(118, 12, 15, 3), E(7, 12, 14, 1)],
    npcs: [simple("bill", "Bill the Researcher", "🧑‍💻", "I'm Bill, a Pokémon researcher! I store Pokémon data. The cave nearby holds something terrifying...", "Only a Champion should enter Cerulean Cave.")],
    trainers: [T("rival2", "Blue", "Rival", "😎", [[17, 17], [63, 16], [19, 16], [133, 18]], 1000, "Yo! Still on the road? Let me show you how far I've come!", "Hmph. You're lucky. I'll be the champion first!")],
    hidden: { item: "water-stone", qty: 1, spot: "beneath Nugget Bridge" },
    legend: { id: 150, level: 70, requires: { champion: true }, hint: "Cerulean Cave pulses with psychic rage...", site: "Cerulean Cave" } },
  { id: "vermilion", name: "Vermilion City", tagline: "The port of exquisite sunsets", x: 72, y: 50, biome: "electric", scene: "⚓🚢⚡🌅", requires: { badges: 2 }, area: "S.S. Anne dock", center: true, mart: true, gym: "vermilion",
    encounters: [E(81, 18, 22, 4), E(100, 18, 22, 4), E(25, 18, 21, 2), E(129, 15, 20, 3)],
    npcs: [simple("captain", "Ship Captain", "👨‍✈️", "The Power Plant nearby crackles at night. Some say a great bird nests there.", "It strikes only when the trainer is ready.")],
    trainers: [], hidden: { item: "thunder-stone", qty: 1, spot: "in a dockside crate" },
    legend: { id: 145, level: 50, requires: { badges: 5 }, hint: "Thunder echoes across the abandoned Power Plant...", site: "Power Plant" } },
  { id: "lavender", name: "Lavender Town", tagline: "The noble purple town", x: 88, y: 32, biome: "ghost", scene: "🏚️🕯️👻🗼", requires: { badges: 3 }, area: "Pokémon Tower", center: true,
    encounters: [E(92, 22, 26, 6), E(104, 22, 25, 3), E(93, 25, 27, 1)],
    npcs: [
      { id: "fuji", name: "Mr. Fuji", avatar: "🧓", dialog: {
        start: { text: "Team Rocket took over the Tower and harmed the Pokémon here. Thank you for coming...", options: [{ label: "I'll drive them out!", next: "help" }, { label: "Tell me about the Tower", next: "tower" }] },
        help: { text: "Bless you. Their admin hides in Saffron's Silph Co. building. Stop them there!" },
        tower: { text: "Long ago a rainbow bird was seen above the Tower. They say it returns to those with seven badges." } } },
    ],
    trainers: [T("rocket2", "Rocket Grunt", "Team Rocket", "🚀", [[92, 25], [109, 26], [20, 26]], 1100, "This Tower belongs to Team Rocket now!", "Ugh... retreat to Silph Co!")],
    hidden: { item: "revive", qty: 1, spot: "at a forgotten grave" },
    legend: { id: 250, level: 60, requires: { badges: 7 }, hint: "A rainbow glimmers above the Tower...", site: "Tower Summit" } },
  { id: "celadon", name: "Celadon City", tagline: "The city of rainbow dreams", x: 56, y: 44, biome: "grass", scene: "🌈🏬🎰🌸", requires: { badges: 3 }, area: "Celadon Dept. Store", center: true, mart: true, gym: "celadon",
    encounters: [E(43, 24, 28, 5), E(52, 24, 27, 3), E(58, 24, 27, 2), E(143, 30, 30, 1)],
    npcs: [simple("granny", "Tea Lady", "👵", "The Game Corner is a Rocket hideout, dearie. Erika has been watching them.", "Have some tea and rest a while.")],
    trainers: [T("rocket3", "Rocket Grunt", "Team Rocket", "🚀", [[109, 28], [52, 29], [41, 29]], 1200, "You found our hideout! Now you'll pay!", "The boss won't be happy...")],
    hidden: { item: "leaf-stone", qty: 1, spot: "in the rooftop garden" } },
  { id: "fuchsia", name: "Fuchsia City", tagline: "Behold! It's passion pink!", x: 44, y: 74, biome: "poison", scene: "🦩🌴🏯🍇", requires: { badges: 4 }, area: "Safari Zone", center: true, mart: true, gym: "fuchsia",
    encounters: [E(123, 30, 34, 2), E(111, 30, 34, 3), E(109, 30, 33, 4), E(147, 30, 32, 1), E(77, 30, 33, 3)],
    npcs: [simple("warden", "Safari Warden", "🧑‍🌾", "Rare Pokémon like Dratini and Scyther roam the Safari Zone!", "On frosty nights, the Seafoam Islands glitter with ice.")],
    trainers: [], hidden: { item: "ice-stone", qty: 1, spot: "in the Safari grass" },
    legend: { id: 144, level: 50, requires: { badges: 5 }, hint: "Freezing winds blow from Seafoam Islands...", site: "Seafoam Islands" } },
  { id: "saffron", name: "Saffron City", tagline: "Shining, golden land of commerce", x: 64, y: 34, biome: "psychic", scene: "🏢🔮🌆✨", requires: { badges: 5 }, area: "Silph Co.", center: true, mart: true, gym: "saffron",
    encounters: [E(63, 35, 38, 4), E(52, 35, 38, 3), E(64, 36, 38, 1), E(81, 35, 38, 3)],
    npcs: [simple("silph", "Silph President", "🤵", "Team Rocket seized our Master Ball research! Please defeat their admin upstairs!", "Without you, Silph Co. would be lost.")],
    trainers: [T("rocket4", "Rocket Admin Proton", "Team Rocket", "🚀", [[42, 38], [110, 39], [20, 39]], 2500, "You again? This time Team Rocket won't lose!", "Fine! Take your Master Ball... the boss awaits at Viridian.")],
    hidden: { item: "sun-shard", qty: 1, spot: "on the Silph rooftop" },
    legend: { id: 151, level: 50, requires: { badges: 6 }, hint: "A pink shimmer floats across the Silph labs...", site: "Silph Lab 7F" } },
  { id: "cinnabar", name: "Cinnabar Island", tagline: "The fiery town of burning desire", x: 30, y: 90, biome: "fire", scene: "🌋🏝️🔥🧪", requires: { badges: 6 }, area: "Pokémon Mansion", center: true, mart: true, gym: "cinnabar",
    encounters: [E(58, 38, 42, 4), E(77, 38, 42, 4), E(109, 38, 42, 2), E(131, 38, 40, 1), E(129, 30, 40, 2)],
    npcs: [simple("diary", "Mansion Scientist", "🧪", "Our journal... 'Mewtwo was born. It was too strong. We failed to curb its vicious tendencies...'", "It fled to a cave near Cerulean.")],
    trainers: [], hidden: { item: "fire-stone", qty: 1, spot: "in the burnt mansion" },
    legend: { id: 146, level: 50, requires: { badges: 7 }, hint: "Flames swirl at the volcano's peak...", site: "Volcano Peak" } },
  { id: "indigo", name: "Indigo Plateau", tagline: "The ultimate goal of every trainer", x: 10, y: 30, biome: "league", scene: "🏟️🏆👑🏔️", requires: { badges: 8 }, area: "Pokémon League", center: true, mart: true, league: true,
    encounters: [E(66, 45, 50, 3), E(75, 45, 50, 3), E(42, 45, 50, 3), E(148, 45, 50, 1)],
    npcs: [simple("guard", "League Guard", "💂", "Only those with eight badges may challenge the Elite Four!", "Five battles in a row. No retreat!")],
    trainers: [], hidden: { item: "rare-candy", qty: 3, spot: "under the victory statue" },
    legend: { id: 384, level: 70, requires: { champion: true }, hint: "Something stirs in the sky above Victory Road...", site: "Sky Pillar" } },
];
// Lugia & Arceus special events
export const EXTRA_LEGENDS: (Legend & { location: string })[] = [
  { id: 249, level: 60, requires: { badges: 8 }, hint: "A silver feather drifts on the sea breeze...", site: "Whirl Islands", location: "cinnabar" },
  { id: 493, level: 80, requires: { champion: true }, hint: "The Hall of Origin opens to the true Champion...", site: "Hall of Origin", location: "indigo" },
];

// ---------- Quests & achievements ----------
export type Goal = { kind: "starter" | "caught" | "wins" | "badges" | "visited" | "dex" | "trainer" | "champion" | "evolved" | "legend" | "talked"; n: number; target?: string };
export interface Quest { id: string; title: string; desc: string; kind: "main" | "side" | "daily"; goal: Goal; reward: { money: number; xp: number; items?: Record<string, number> } }
export const QUESTS: Quest[] = [
  { id: "m1", kind: "main", title: "A New Partner", desc: "Choose your first Pokémon.", goal: { kind: "starter", n: 1 }, reward: { money: 500, xp: 50, items: { "poke-ball": 5 } } },
  { id: "m2", kind: "main", title: "Rival Showdown", desc: "Defeat your rival Blue in Viridian City.", goal: { kind: "trainer", n: 1, target: "rival1" }, reward: { money: 600, xp: 80, items: { potion: 3 } } },
  { id: "m3", kind: "main", title: "The Boulder Badge", desc: "Defeat Brock in Pewter City.", goal: { kind: "badges", n: 1 }, reward: { money: 800, xp: 120 } },
  { id: "m4", kind: "main", title: "Rocket at Mt. Moon", desc: "Stop the Team Rocket grunt stealing fossils.", goal: { kind: "trainer", n: 1, target: "rocket1" }, reward: { money: 1000, xp: 150, items: { "great-ball": 5 } } },
  { id: "m5", kind: "main", title: "Free Pokémon Tower", desc: "Drive Team Rocket out of Lavender Town.", goal: { kind: "trainer", n: 1, target: "rocket2" }, reward: { money: 1500, xp: 200, items: { revive: 2 } } },
  { id: "m6", kind: "main", title: "Silph Co. Liberation", desc: "Defeat Admin Proton in Saffron City.", goal: { kind: "trainer", n: 1, target: "rocket4" }, reward: { money: 3000, xp: 300, items: { "master-ball": 1 } } },
  { id: "m7", kind: "main", title: "The Rocket Boss", desc: "Defeat Giovanni at the Viridian Gym.", goal: { kind: "badges", n: 8 }, reward: { money: 5000, xp: 500, items: { "ultra-ball": 10 } } },
  { id: "m8", kind: "main", title: "Pokémon Champion", desc: "Conquer the Elite Four and the Champion.", goal: { kind: "champion", n: 1 }, reward: { money: 20000, xp: 1500, items: { "rare-candy": 5 } } },
  { id: "s1", kind: "side", title: "Bug Collector", desc: "Defeat Bug Catcher Rick in Viridian Forest.", goal: { kind: "trainer", n: 1, target: "bug1" }, reward: { money: 300, xp: 40 } },
  { id: "s2", kind: "side", title: "Gotta Catch 'Em", desc: "Catch 10 Pokémon.", goal: { kind: "caught", n: 10 }, reward: { money: 1500, xp: 150, items: { "great-ball": 5 } } },
  { id: "s3", kind: "side", title: "World Traveller", desc: "Visit 8 different locations.", goal: { kind: "visited", n: 8 }, reward: { money: 1200, xp: 120, items: { "super-potion": 3 } } },
  { id: "s4", kind: "side", title: "Evolution Researcher", desc: "Evolve 3 Pokémon.", goal: { kind: "evolved", n: 3 }, reward: { money: 2000, xp: 200, items: { "sun-shard": 1 } } },
  { id: "s5", kind: "side", title: "Celadon Cleanup", desc: "Defeat the Rocket Grunt in the Celadon hideout.", goal: { kind: "trainer", n: 1, target: "rocket3" }, reward: { money: 1500, xp: 180, items: { "fairy-ribbon": 1 } } },
  { id: "s6", kind: "side", title: "Friendly Face", desc: "Talk to 6 different people.", goal: { kind: "talked", n: 6 }, reward: { money: 800, xp: 60, items: { "luxury-ball": 3 } } },
  { id: "s7", kind: "side", title: "Myth Hunter", desc: "Catch a legendary Pokémon.", goal: { kind: "legend", n: 1 }, reward: { money: 5000, xp: 500, items: { "ultra-ball": 5 } } },
];
export const DAILY: Quest[] = [
  { id: "d-catch", kind: "daily", title: "Daily Catch", desc: "Catch 3 Pokémon today.", goal: { kind: "caught", n: 3 }, reward: { money: 600, xp: 60, items: { "poke-ball": 5 } } },
  { id: "d-win", kind: "daily", title: "Daily Battler", desc: "Win 5 battles today.", goal: { kind: "wins", n: 5 }, reward: { money: 800, xp: 80, items: { "super-potion": 2 } } },
];
export interface Achievement { id: string; title: string; desc: string; hidden?: boolean; goal: Goal; icon: string }
export const ACHIEVEMENTS: Achievement[] = [
  { id: "a-catch1", icon: "🎯", title: "First Catch", desc: "Catch your first Pokémon.", goal: { kind: "caught", n: 1 } },
  { id: "a-catch25", icon: "📦", title: "Collector", desc: "Catch 25 Pokémon.", goal: { kind: "caught", n: 25 } },
  { id: "a-dex20", icon: "📘", title: "Pokédex Scholar", desc: "Register 20 species.", goal: { kind: "dex", n: 20 } },
  { id: "a-dex50", icon: "📚", title: "Pokédex Master", desc: "Register 50 species.", goal: { kind: "dex", n: 50 } },
  { id: "a-win10", icon: "⚔️", title: "Battler", desc: "Win 10 battles.", goal: { kind: "wins", n: 10 } },
  { id: "a-win100", icon: "🗡️", title: "Veteran", desc: "Win 100 battles.", goal: { kind: "wins", n: 100 } },
  { id: "a-badge1", icon: "🥉", title: "First Badge", desc: "Earn a Gym badge.", goal: { kind: "badges", n: 1 } },
  { id: "a-badge4", icon: "🥈", title: "Halfway There", desc: "Earn 4 Gym badges.", goal: { kind: "badges", n: 4 } },
  { id: "a-badge8", icon: "🥇", title: "Badge Master", desc: "Earn all 8 badges.", goal: { kind: "badges", n: 8 } },
  { id: "a-champ", icon: "👑", title: "Champion", desc: "Become the Pokémon Champion.", goal: { kind: "champion", n: 1 } },
  { id: "a-legend", icon: "🌟", title: "Legend Tamer", desc: "???", hidden: true, goal: { kind: "legend", n: 1 } },
  { id: "a-legend5", icon: "🌌", title: "Mythic Keeper", desc: "???", hidden: true, goal: { kind: "legend", n: 5 } },
  { id: "a-evolve", icon: "🦋", title: "Metamorphosis", desc: "???", hidden: true, goal: { kind: "evolved", n: 1 } },
];
