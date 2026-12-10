import { describe, expect, it } from 'vitest';
import { EXTRA_LEGENDS, GYMS, LEAGUE, LOCATIONS, MOVES, SPECIES, STARTERS, type Move } from './data';
import { calcDamage, catchChance, levelEvolution, makeMon, maxHp, moveOf, stoneEvolution } from './engine';
import { blankGame, meets, updateGame, type Game } from './state';
import { walkPosition } from './exploration';
function started(species=7){let g=updateGame(blankGame(),{type:'trainer',name:'Test Trainer',avatar:'🧢'});return updateGame(g,{type:'starter',species});}
function encounter(g:Game){return updateGame(g,{type:'explore'},()=>.1);}
function player(g:Game){const m=g.collection[0];if(!m)throw new Error('Player required');return m;}
describe('Player choice and collection rules',()=>{
 it('never automatically selects a starter',()=>{const g=updateGame(blankGame(),{type:'trainer',name:'Test',avatar:'🧢'});expect(g.started).toBe(false);expect(g.collection).toHaveLength(0);expect(g.team).toHaveLength(0);});
 it.each([25,1,4,7,133])('lets the player choose starter %s',id=>{const g=started(id);expect(player(g).species).toBe(id);expect(g.team).toEqual([player(g).uid]);});
 it('rejects an unavailable starter',()=>{const g=updateGame(blankGame(),{type:'trainer',name:'Test',avatar:'🧢'});expect(updateGame(g,{type:'starter',species:150}).collection).toHaveLength(0);});
 it('does not add an escaped wild Pokémon to the collection',()=>{const g=encounter(started());const result=updateGame(g,{type:'item',item:'poke-ball'},()=>.99);expect(result.collection).toHaveLength(1);expect(result.inventory['poke-ball']).toBe(9);expect(result.battle?.messages.join(' ')).toContain('broke free');});
 it('adds only a successfully caught wild Pokémon',()=>{const g=encounter(started());const result=updateGame(g,{type:'item',item:'poke-ball'},()=>0);expect(result.collection).toHaveLength(2);expect(result.battle?.phase).toBe('caught');expect(result.stats.caught).toBe(1);});
 it('never changes the team automatically on capture',()=>{const g=encounter(started());const result=updateGame(g,{type:'item',item:'poke-ball'},()=>0);expect(result.team).toEqual(g.team);});
 it('caps the active team at six Pokémon',()=>{let g=started();for(let i=0;i<6;i++){const m=makeMon(16,5);g.collection.push(m);g=updateGame(g,{type:'team',uid:m.uid,add:true});}expect(g.team).toHaveLength(6);expect(g.notice).toContain('maximum of six');expect(g.collection).toHaveLength(7);});
 it('does not release a Pokémon in the active team',()=>{const g=started();expect(updateGame(g,{type:'release',uid:player(g).uid}).collection).toHaveLength(1);});
 it('keeps at least one active Pokémon',()=>{const g=started();expect(updateGame(g,{type:'team',uid:player(g).uid,add:false}).team).toHaveLength(1);});
});
describe('Combat and catch rules',()=>{
 it('makes Master Ball captures guaranteed',()=>{const m=makeMon(150,70);expect(catchChance(m,'master-ball')).toBe(1);});
 it('improves capture odds for reduced HP',()=>{const m=makeMon(25,10),full=catchChance(m,'poke-ball');m.hp=1;expect(catchChance(m,'poke-ball')).toBeGreaterThan(full);});
 it('improves capture odds for sleep',()=>{const m=makeMon(150,70),normal=catchChance(m,'poke-ball');m.status='slp';expect(catchChance(m,'poke-ball')).toBeGreaterThan(normal);});
 it('orders ball performance correctly',()=>{const m=makeMon(150,70);expect(catchChance(m,'ultra-ball')).toBeGreaterThan(catchChance(m,'great-ball'));expect(catchChance(m,'great-ball')).toBeGreaterThan(catchChance(m,'poke-ball'));});
 it('resolves type advantage using the established damage engine',()=>{const a=makeMon(4,20),d=makeMon(1,20);const result=calcDamage(a,d,moveOf('flamethrower'),()=>.5);expect(result.mult).toBe(2);expect(result.damage).toBeGreaterThan(0);});
 it('respects Electric immunity against Ground Pokémon',()=>{const r=calcDamage(makeMon(25,20),makeMon(74,20),moveOf('thunderbolt'),()=>.5);expect(r.mult).toBe(0);expect(r.damage).toBe(0);});
 it('decrements move PP once per action',()=>{const g=encounter(started()),m=player(g),slot=m.moves.find(s=>s.id==='tackle');if(!slot)throw new Error('Tackle required');const result=updateGame(g,{type:'fight',move:'tackle'},()=>.5);expect(player(result).moves.find(s=>s.id==='tackle')?.pp).toBe(slot.pp-1);expect(result.battle?.turn).toBe(1);});
 it('prevents catching trainer Pokémon',()=>{let g=started();g.location='viridian-city';g=updateGame(g,{type:'challenge',trainer:'rival1'});const result=updateGame(g,{type:'item',item:'poke-ball'},()=>0);expect(result.collection).toHaveLength(1);expect(result.inventory['poke-ball']).toBe(10);});
 it('prevents running from trainer battles',()=>{let g=started();g.location='viridian-city';g=updateGame(g,{type:'challenge',trainer:'rival1'});expect(updateGame(g,{type:'run'},()=>0).battle?.phase).toBe('turn');});
 it('does not alter the previous state when resolving a turn',()=>{const g=encounter(started());const original=JSON.stringify(g);updateGame(g,{type:'fight',move:'tackle'},()=>.5);expect(JSON.stringify(g)).toBe(original);});
});
describe('Evolution rules',()=>{
 it.each([[1,2,16],[4,5,16],[7,8,16],[2,3,32],[5,6,36],[8,9,36]])('requires the correct level for %s -> %s', (id,to,level)=>{expect(levelEvolution(makeMon(id,level-1))).toBeNull();expect(levelEvolution(makeMon(id,level))).toBe(to);});
 it('never evolves automatically on leveling',()=>{let g=started(1);const m=player(g);m.level=15;m.xp=15**3;g.inventory['rare-candy']=1;g=updateGame(g,{type:'item',item:'rare-candy',uid:m.uid});expect(player(g).level).toBe(16);expect(player(g).species).toBe(1);});
 it('requires and consumes the correct evolution stone',()=>{let g=started(133);const uid=player(g).uid;expect(updateGame(g,{type:'evolve',uid,to:134,stone:'water-stone'}).collection[0]?.species).toBe(133);g.inventory['water-stone']=1;g=updateGame(g,{type:'evolve',uid,to:134,stone:'water-stone'});expect(player(g).species).toBe(134);expect(g.inventory['water-stone']).toBe(0);});
 it.each([['water-stone',134],['thunder-stone',135],['fire-stone',136],['sun-shard',196],['moon-shard',197]])('supports Eevee evolution %s',(item,to)=>{expect(stoneEvolution(makeMon(133,5),String(item))).toBe(to);});
});
describe('Progression, world and inventory',()=>{
 it('blocks walking into trees',()=>{const p={x:1,y:3};expect(walkPosition(p,-1,0,'forest')).toBe(p);});
 it('moves exactly one tile on a clear route',()=>{expect(walkPosition({x:5,y:6},0,-1,'town')).toEqual({x:5,y:5});});
 it('walking in grass can trigger a real wild encounter',()=>{const g=updateGame(started(),{type:'walk',grass:true},()=>.1);expect(g.stats.steps).toBe(1);expect(g.battle?.kind).toBe('wild');});
 it('walking on a path does not trigger a wild encounter',()=>{const g=updateGame(started(),{type:'walk',grass:false},()=>.1);expect(g.stats.steps).toBe(1);expect(g.battle).toBeNull();});
 it('allows Struggle after all move PP are exhausted',()=>{let g=encounter(started());player(g).moves.forEach(s=>s.pp=0);g=updateGame(g,{type:'fight',move:'struggle'},()=>.5);expect(g.battle?.turn).toBe(1);expect(g.battle?.messages.join(' ')).toContain('used Struggle');});
 it('contains every requested Kanto destination',()=>{expect(LOCATIONS.map(l=>l.name)).toEqual(['Pallet Town','Viridian City','Viridian Forest','Pewter City','Mt. Moon','Cerulean City','Vermilion City','Lavender Town','Celadon City','Fuchsia City','Saffron City','Cinnabar Island','Indigo Plateau']);});
 it('has all eight Gym Leaders',()=>{expect(GYMS.map(g=>g.leader)).toEqual(['Brock','Misty','Lt. Surge','Erika','Koga','Sabrina','Blaine','Giovanni']);});
 it('unlocks the League only with eight badges',()=>{const g=started();g.badges=GYMS.slice(0,7).map(g=>g.id);expect(meets(g,{badges:8})).toBe(false);g.badges=GYMS.map(g=>g.id);expect(meets(g,{badges:8})).toBe(true);});
 it('has four Elite Four members followed by the Champion',()=>{expect(LEAGUE.map(t=>t.name)).toEqual(['Lorelei','Bruno','Agatha','Lance','Blue']);});
 it('includes all ten requested legendary encounters',()=>{const ids=[...LOCATIONS.flatMap(l=>l.legend?[l.legend.id]:[]),...EXTRA_LEGENDS.map(l=>l.id)];expect(ids.map(id=>SPECIES[id]?.name).sort()).toEqual(['Mew','Mewtwo','Articuno','Zapdos','Moltres','Lugia','Ho-Oh','Celebi','Rayquaza','Arceus'].sort());});
 it('earns the Boulder Badge for winning Brock’s final battle',()=>{let g=started();g.location='pewter';g.defeated=['g1t'];const m=player(g);Object.assign(m,makeMon(7,100),{uid:m.uid});g=updateGame(g,{type:'challenge',trainer:'brock',gym:'pewter'});if(!g.battle)throw new Error('Gym battle required');g.battle.enemyIndex=g.battle.foe.length-1;const foe=g.battle.foe.at(-1);if(!foe)throw new Error('Onix required');foe.hp=1;g=updateGame(g,{type:'fight',move:'surf'},()=>.5);expect(g.badges).toEqual(['pewter']);expect(g.battle?.phase).toBe('victory');});
 it('heals HP, status and PP at a Pokémon Centre',()=>{let g=started();const m=player(g);m.hp=1;m.status='psn';for(const slot of m.moves)slot.pp=0;g=updateGame(g,{type:'heal'});expect(player(g).hp).toBe(maxHp(player(g)));expect(player(g).status).toBeUndefined();expect(player(g).moves.every(s=>s.pp===moveOf(s.id).pp)).toBe(true);});
 it('purchases real inventory using real currency',()=>{let g=started();g.location='viridian-city';g=updateGame(g,{type:'buy',item:'potion',qty:2});expect(g.money).toBe(2400);expect(g.inventory['potion']).toBe(7);});
 it('cannot spend currency it does not have',()=>{let g=started();g.location='viridian-city';g.money=100;g=updateGame(g,{type:'buy',item:'potion',qty:1});expect(g.money).toBe(100);expect(g.inventory['potion']).toBe(5);});
 it('allows a quest reward to be claimed only once',()=>{let g=started();g=updateGame(g,{type:'claim',id:'m1'});expect(g.money).toBe(3500);expect(g.inventory['poke-ball']).toBe(15);const again=updateGame(g,{type:'claim',id:'m1'});expect(again.money).toBe(3500);expect(again.inventory['poke-ball']).toBe(15);});
 it('serializes a full battle and inventory for saving without data loss',()=>{const g=encounter(started());const restored=JSON.parse(JSON.stringify(g)) as Game;expect(restored.team).toEqual(g.team);expect(restored.collection[0]?.uid).toBe(g.collection[0]?.uid);expect(restored.battle?.foe[0]?.species).toBe(g.battle?.foe[0]?.species);expect(restored.inventory['poke-ball']).toBe(10);});
 it('plays all eight gyms and the five consecutive League battles to Champion',()=>{
  let g=started();const original=player(g);const strong=makeMon(150,100);strong.moves=[{id:'psychic',pp:100},{id:'surf',pp:100},{id:'earthquake',pp:100},{id:'shadow-ball',pp:100}];strong.uid=original.uid;g.collection=[strong];
  const win=()=>{let turns=0;while(g.battle?.phase==='turn'&&turns++<100){const foe=g.battle.foe[g.battle.enemyIndex];if(!foe)throw new Error('Opponent missing');const types=SPECIES[foe.species]?.types??[];const move=types.includes('rock')||types.includes('ground')||types.includes('fire')?'surf':types.includes('psychic')?'shadow-ball':types.includes('electric')?'earthquake':'psychic';g=updateGame(g,{type:'fight',move},()=>.1);}expect(g.battle?.phase).toBe('victory');};
  for(const gym of GYMS){g.location=gym.location;for(const trainer of [...gym.trainers,gym.leaderDef]){g=updateGame(g,{type:'heal'});g=updateGame(g,{type:'challenge',trainer:trainer.id,gym:gym.id});win();g=updateGame(g,{type:'close-battle'});}}
  expect(g.badges).toHaveLength(8);g.location='indigo';g=updateGame(g,{type:'heal'});const first=LEAGUE[0];if(!first)throw new Error('League missing');g=updateGame(g,{type:'challenge',trainer:first.id,league:0});
  for(let i=0;i<LEAGUE.length;i++){win();if(i<LEAGUE.length-1)g=updateGame(g,{type:'league-next'});}
  expect(g.champion).toBe(true);expect(g.battle?.leagueIndex).toBe(4);
 });
});
