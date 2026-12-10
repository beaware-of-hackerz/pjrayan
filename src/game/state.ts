import { ACHIEVEMENTS, DAILY, EXTRA_LEGENDS, GYMS, ITEMS, LEAGUE, LOCATIONS, QUESTS, SPECIES, STARTERS, type Goal, type Req, type TrainerDef } from './data';
import { calcDamage, catchChance, evolve, gainXp, healMon, levelEvolution, makeMon, maxHp, monName, moveOf, sp, stat, stoneEvolution, xpYield, type Mon } from './engine';

export interface Battle {
  kind: 'wild' | 'trainer' | 'gym' | 'league'; foe: Mon[]; enemyIndex: number; active: string;
  trainer: string; gym: string; leagueIndex: number; phase: 'turn' | 'switch' | 'victory' | 'defeat' | 'caught' | 'escaped';
  messages: string[]; turn: number; caught: string;
}
export interface Game {
  version: 1; name: string; avatar: string; started: boolean; location: string; money: number; xp: number;
  collection: Mon[]; team: string[]; dex: number[]; seen: number[]; badges: string[]; visited: string[];
  inventory: Record<string, number>; defeated: string[]; discoveries: string[]; talked: string[]; claimed: string[];
  champion: boolean; stats: { caught: number; wins: number; losses: number; evolved: number; steps: number };
  daily: { date: string; caught: number; wins: number; claimed: string[] };
  settings: { sound: boolean; music: boolean; animations: boolean; display: 'comfortable' | 'compact' };
  pendingMoves: { uid: string; move: string }[]; battle: Battle | null; notice: string;
}
export const blankGame = (): Game => ({
  version: 1, name: '', avatar: '🧢', started: false, location: 'pallet', money: 3000, xp: 0,
  collection: [], team: [], dex: [], seen: [], badges: [], visited: ['pallet'], inventory: { 'poke-ball': 10, potion: 5 },
  defeated: [], discoveries: [], talked: [], claimed: [], champion: false, stats: { caught: 0, wins: 0, losses: 0, evolved: 0, steps: 0 },
  daily: { date: new Date().toISOString().slice(0, 10), caught: 0, wins: 0, claimed: [] },
  settings: { sound: false, music: false, animations: true, display: 'comfortable' }, pendingMoves: [], battle: null, notice: '',
});
export function meets(g: Game, r: Req): boolean {
  return g.badges.length >= (r.badges ?? 0) && (!r.champion || g.champion) && (r.trainers ?? []).every(t => g.defeated.includes(t));
}
export function goalValue(g: Game, goal: Goal, daily = false): number {
  switch (goal.kind) {
    case 'starter': return Number(g.started);
    case 'caught': return daily ? g.daily.caught : g.stats.caught;
    case 'wins': return daily ? g.daily.wins : g.stats.wins;
    case 'badges': return g.badges.length;
    case 'visited': return g.visited.length;
    case 'dex': return g.dex.length;
    case 'trainer': return Number(g.defeated.includes(goal.target ?? ''));
    case 'champion': return Number(g.champion);
    case 'evolved': return g.stats.evolved;
    case 'legend': return g.dex.filter(id => SPECIES[id]?.legendary).length;
    case 'talked': return g.talked.length;
  }
}
export function trainerDefinition(id: string): TrainerDef | undefined {
  return [...LOCATIONS.flatMap(l => l.trainers), ...GYMS.flatMap(g => [...g.trainers, g.leaderDef]), ...LEAGUE].find(t => t.id === id);
}
export type Command =
  | { type: 'trainer'; name: string; avatar: string }
  | { type: 'starter'; species: number }
  | { type: 'travel'; location: string }
  | { type: 'explore' }
  | { type: 'walk'; grass: boolean }
  | { type: 'legend'; species: number }
  | { type: 'challenge'; trainer: string; gym?: string; league?: number }
  | { type: 'fight'; move: string }
  | { type: 'switch'; uid: string }
  | { type: 'item'; item: string; uid?: string }
  | { type: 'run' }
  | { type: 'close-battle' }
  | { type: 'league-next' }
  | { type: 'heal' }
  | { type: 'buy'; item: string; qty: number }
  | { type: 'team'; uid: string; add: boolean }
  | { type: 'reorder'; uid: string; direction: number }
  | { type: 'rename'; uid: string; name: string }
  | { type: 'release'; uid: string }
  | { type: 'evolve'; uid: string; to: number; stone?: string }
  | { type: 'learn'; uid: string; move: string; replace: string | null }
  | { type: 'discover' }
  | { type: 'talk'; id: string }
  | { type: 'gift'; item: string; qty: number; id: string }
  | { type: 'claim'; id: string }
  | { type: 'settings'; value: Partial<Game['settings']> };
function addItem(g: Game, id: string, n: number) { g.inventory[id] = (g.inventory[id] ?? 0) + n; }
function useItem(g: Game, id: string) { g.inventory[id] = Math.max(0, (g.inventory[id] ?? 0) - 1); }
function register(g: Game, m: Mon) { if (!g.seen.includes(m.species)) g.seen.push(m.species); }
function capture(g: Game, m: Mon) {
  g.collection.push(m); if (!g.dex.includes(m.species)) g.dex.push(m.species); register(g, m);
}
function startBattle(g: Game, kind: Battle['kind'], foe: Mon[], trainer = '', gym = '', leagueIndex = 0): void {
  const active = g.team.map(uid => g.collection.find(m => m.uid === uid)).find(m => m && m.hp > 0);
  if (!active) { g.notice = 'Your team needs healing at a Pokémon Centre.'; return; }
  foe.forEach(m => register(g, m));
  g.battle = { kind, foe, enemyIndex: 0, active: active.uid, trainer, gym, leagueIndex, phase: 'turn', messages: [trainer ? trainerDefinition(trainer)?.intro ?? 'Let’s battle!' : `A wild ${monName(foe[0] ?? active)} appeared!`], turn: 0, caught: '' };
}
function awardXp(g: Game, foe: Mon, b: Battle) {
  const alive = g.collection.filter(m => g.team.includes(m.uid) && m.hp > 0);
  const total = xpYield(foe, b.kind !== 'wild');
  for (const m of alive) {
    const reward = m.uid === b.active ? total : Math.floor(total / 2);
    const result = gainXp(m, reward);
    b.messages.push(`${monName(m)} gained ${reward} EXP!`);
    if (result.levels) b.messages.push(`${monName(m)} grew to level ${m.level}!`);
    for (const move of result.newMoves) {
      if (m.moves.length < 4) { m.moves.push({ id: move, pp: moveOf(move).pp }); b.messages.push(`${monName(m)} learned ${moveOf(move).name}!`); }
      else if (!g.pendingMoves.some(p => p.uid === m.uid && p.move === move)) g.pendingMoves.push({ uid: m.uid, move });
    }
  }
}
function encounterAtLocation(g: Game, rng: () => number) {
  const loc=LOCATIONS.find(l=>l.id===g.location);if(!loc)return;
  const sum=loc.encounters.reduce((s,e)=>s+e.w,0);let roll=rng()*sum;
  const enc=loc.encounters.find(e=>{roll-=e.w;return roll<0;})??loc.encounters[0];
  if(enc)startBattle(g,'wild',[makeMon(enc.id,enc.min+Math.floor(rng()*(enc.max-enc.min+1)))]);
}
function resolve(g: Game, b: Battle) {
  const foe = b.foe[b.enemyIndex]; const player = g.collection.find(m => m.uid === b.active);
  if (!foe || !player) return;
  if (foe.hp <= 0) {
    b.messages.push(`${monName(foe)} fainted!`); awardXp(g, foe, b);
    if (b.enemyIndex + 1 < b.foe.length) { b.enemyIndex++; const next = b.foe[b.enemyIndex]; if (next) b.messages.push(`Opponent sent out ${monName(next)}!`); }
    else {
      b.phase = 'victory'; g.stats.wins++; g.daily.wins++; g.xp += b.kind === 'wild' ? 20 : 80;
      const t = trainerDefinition(b.trainer); const money = t?.money ?? 80 + foe.level * 10; g.money += money;
      b.messages.push(`Victory! You earned ₽${money.toLocaleString()}.`, t?.outro ?? 'A great battle!');
      if (t && !g.defeated.includes(t.id)) g.defeated.push(t.id);
      const gym = GYMS.find(gym => gym.id === b.gym && gym.leaderDef.id === b.trainer);
      if (gym && !g.badges.includes(gym.id)) { g.badges.push(gym.id); b.messages.push(`You earned the ${gym.badge}!`); }
      if (b.kind === 'league' && b.leagueIndex === LEAGUE.length - 1) { g.champion = true; g.xp += 1000; b.messages.push('You are the new Pokémon Champion!'); }
    }
  }
  if (player.hp <= 0 && b.phase === 'turn') {
    b.messages.push(`${monName(player)} fainted!`);
    const living = g.collection.some(m => g.team.includes(m.uid) && m.hp > 0);
    if (living) b.phase = 'switch';
    else { b.phase = 'defeat'; g.stats.losses++; g.money = Math.max(0, g.money - 150); b.messages.push('Your team is exhausted. The Pokémon Centre will help you recover.'); }
  }
}
function attack(g: Game, b: Battle, att: Mon, def: Mon, moveId: string, rng: () => number) {
  if (att.hp <= 0 || def.hp <= 0) return;
  if (att.status === 'slp') {
    att.sleep = (att.sleep ?? 2) - 1;
    if (att.sleep > 0) { b.messages.push(`${monName(att)} is fast asleep.`); return; }
    delete att.status; delete att.sleep; b.messages.push(`${monName(att)} woke up!`);
  }
  if (att.status === 'frz') { if (rng() < .2) { delete att.status; b.messages.push(`${monName(att)} thawed out!`); } else { b.messages.push(`${monName(att)} is frozen solid.`); return; } }
  if (att.status === 'par' && rng() < .25) { b.messages.push(`${monName(att)} is paralyzed!`); return; }
  const slot = att.moves.find(s => s.id === moveId);
  const move = moveOf(moveId);
  if (slot && slot.pp > 0) slot.pp--;
  const result = calcDamage(att, def, move, rng);
  b.messages.push(`${monName(att)} used ${move.name}!`);
  if (result.miss) { b.messages.push('The attack missed!'); return; }
  def.hp = Math.max(0, def.hp - result.damage);
  if (moveId === 'struggle') { att.hp = Math.max(0, att.hp - Math.max(1, Math.floor(maxHp(att) / 4))); b.messages.push(`${monName(att)} was hurt by recoil!`); }
  if (result.crit) b.messages.push('A critical hit!');
  if (result.mult > 1) b.messages.push('It’s super effective!'); else if (result.mult === 0) b.messages.push('It had no effect.'); else if (result.mult < 1) b.messages.push('It’s not very effective...');
  if (move.power === 0 && !move.effect) b.messages.push('But nothing happened!');
  if (def.hp > 0 && !def.status && result.mult > 0 && move.effect && rng() * 100 < move.effect.chance) { def.status = move.effect.status; if (def.status === 'slp') def.sleep = 2 + Math.floor(rng() * 3); b.messages.push(`${monName(def)} is now ${def.status.toUpperCase()}!`); }
}
function enemyMove(foe: Mon, rng: () => number): string {
  const moves = foe.moves.filter(s => s.pp > 0);
  return moves[Math.floor(rng() * moves.length)]?.id ?? 'struggle';
}
function endTurn(g: Game, b: Battle) {
  b.turn++;
  const foe = b.foe[b.enemyIndex]; const p = g.collection.find(m => m.uid === b.active);
  for (const m of [p, foe]) if (m && m.hp > 0 && (m.status === 'brn' || m.status === 'psn')) { const d = Math.max(1, Math.floor(maxHp(m) / 8)); m.hp = Math.max(0, m.hp - d); b.messages.push(`${monName(m)} was hurt by ${m.status === 'brn' ? 'its burn' : 'poison'}!`); }
  resolve(g, b);
}
function retaliation(g: Game, b: Battle, rng: () => number) {
  const foe = b.foe[b.enemyIndex]; const p = g.collection.find(m => m.uid === b.active);
  if (foe && p && b.phase === 'turn') { attack(g, b, foe, p, enemyMove(foe, rng), rng); endTurn(g, b); }
}
export function updateGame(previous: Game, cmd: Command, rng: () => number = Math.random): Game {
  const g = structuredClone(previous); g.notice = '';
  const date = new Date().toISOString().slice(0, 10);
  if (g.daily.date !== date) g.daily = { date, caught: 0, wins: 0, claimed: [] };
  const b = g.battle;
  const locked = b && ['turn','switch'].includes(b.phase);
  if (locked && !['fight','switch','item','run','settings'].includes(cmd.type)) { g.notice = 'Finish your battle first.'; return g; }
  switch (cmd.type) {
    case 'trainer': if (!g.started) { g.name = cmd.name.trim().slice(0, 20); g.avatar = cmd.avatar; } break;
    case 'starter': {
      if (g.started || !g.name || !STARTERS.includes(cmd.species)) break;
      const m = makeMon(cmd.species, 5); capture(g, m); g.team = [m.uid]; g.started = true; g.notice = `${sp(m).name} is your new partner!`; break;
    }
    case 'travel': {
      const l = LOCATIONS.find(l => l.id === cmd.location);
      if (g.started && l && meets(g,l.requires)) { g.location = l.id; if (!g.visited.includes(l.id)) g.visited.push(l.id); }
      else g.notice = 'This area is not unlocked yet.'; break;
    }
    case 'explore': {
      if (!g.started) break;
      g.stats.steps += 5;
      encounterAtLocation(g,rng);break;
    }
    case 'walk': if(g.started){g.stats.steps++;if(cmd.grass&&rng()<.25)encounterAtLocation(g,rng);}break;
    case 'legend': {
      const loc = LOCATIONS.find(l=>l.id===g.location);
      const legend = [loc?.legend,...EXTRA_LEGENDS.filter(l=>l.location===g.location)].find(l=>l?.id===cmd.species);
      if (!legend || !meets(g,legend.requires)) { g.notice = 'You are not ready for this legendary encounter.'; break; }
      if (g.dex.includes(legend.id)) { g.notice = 'This legendary is already in your collection.'; break; }
      if (rng() > .3) { g.notice = `${legend.site} is quiet. A distant presence slips away...`; g.stats.steps+=5; break; }
      startBattle(g,'wild',[makeMon(legend.id,legend.level)]); break;
    }
    case 'challenge': {
      const t=trainerDefinition(cmd.trainer); if(!t) break;
      const gym=GYMS.find(x=>x.id===cmd.gym);
      if (gym && (g.badges.length<gym.requires || (t.id===gym.leaderDef.id && !gym.trainers.every(t=>g.defeated.includes(t.id))))) { g.notice='Defeat the gym trainer and earn the required badges first.'; break; }
      if (cmd.league!==undefined && g.badges.length<8) { g.notice='You need all eight badges.'; break; }
      if (!gym && cmd.league===undefined && !LOCATIONS.find(l=>l.id===g.location)?.trainers.some(x=>x.id===t.id)) break;
      startBattle(g,cmd.league!==undefined?'league':gym?'gym':'trainer',t.team.map(([id,l])=>makeMon(id,l)),t.id,gym?.id??'',cmd.league??0); break;
    }
    case 'fight': {
      if (!b || b.phase!=='turn') break;
      const p=g.collection.find(m=>m.uid===b.active),foe=b.foe[b.enemyIndex]; if (!p || !foe) break;
      const slot=p.moves.find(m=>m.id===cmd.move); const struggling=cmd.move==='struggle'&&p.moves.every(m=>m.pp<=0); if(!struggling&&(!slot || slot.pp<=0)){g.notice='This move has no PP left.';break;}
      b.messages=[]; const enemy=enemyMove(foe,rng); const pm=moveOf(cmd.move),em=moveOf(enemy);
      const first=(pm.priority??0)>(em.priority??0) || ((pm.priority??0)===(em.priority??0) && stat(p,'spe')*(p.status==='par'?.5:1)>=stat(foe,'spe')*(foe.status==='par'?.5:1));
      if(first){attack(g,b,p,foe,cmd.move,rng);attack(g,b,foe,p,enemy,rng);}else{attack(g,b,foe,p,enemy,rng);attack(g,b,p,foe,cmd.move,rng);}
      endTurn(g,b); break;
    }
    case 'switch': {
      const m=g.collection.find(m=>m.uid===cmd.uid);
      if(!b || !m || !g.team.includes(m.uid) || m.hp<=0 || m.uid===b.active)break;
      const forced=b.phase==='switch'; b.active=m.uid;b.phase='turn';b.messages=[`Go, ${monName(m)}!`]; if(!forced)retaliation(g,b,rng); break;
    }
    case 'item': {
      const item=ITEMS[cmd.item]; if(!item || (g.inventory[item.id]??0)<=0){g.notice='You do not have this item.';break;}
      if(item.kind==='ball'){
        if(!b || b.kind!=='wild' || b.phase!=='turn'){g.notice='You can only catch wild Pokémon.';break;}
        const foe=b.foe[b.enemyIndex];if(!foe)break;
        useItem(g,item.id);b.messages=[`You threw a ${item.name}!`];
        if(rng()<catchChance(foe,item.id)){
          const caught=structuredClone(foe);caught.ball=item.id;if(item.id==='luxury-ball')healMon(caught);
          capture(g,caught);g.stats.caught++;g.daily.caught++;g.xp+=30;b.phase='caught';b.caught=caught.uid;b.messages.push(`Gotcha! ${monName(caught)} was caught!`, 'Added to your collection. You can choose to add it to your team.');
        }else{b.messages.push('Oh no! The Pokémon broke free!');retaliation(g,b,rng);}break;
      }
      const m=g.collection.find(m=>m.uid===(cmd.uid??b?.active));if(!m)break;
      if(item.kind==='heal' && m.hp>0 && m.hp<maxHp(m)){m.hp=Math.min(maxHp(m),m.hp+(item.value??20));}
      else if(item.kind==='revive' && m.hp===0){m.hp=Math.floor(maxHp(m)/2);}
      else if(item.kind==='status' && m.status){delete m.status;delete m.sleep;}
      else if(item.kind==='candy' && !b && m.level<100){const result=gainXp(m,(m.level+1)**3-m.xp);result.newMoves.forEach(move=>g.pendingMoves.push({uid:m.uid,move}));}
      else{g.notice='This item cannot be used on that Pokémon right now.';break;}
      useItem(g,item.id);g.notice=`Used ${item.name} on ${monName(m)}.`;if(b&&b.phase==='turn'){b.messages=[g.notice];retaliation(g,b,rng);}break;
    }
    case 'run': {
      if(!b||b.phase!=='turn')break;
      b.messages=[];if(b.kind!=='wild'){g.notice='You cannot run from a trainer battle.';break;}
      if(rng()<.8){b.phase='escaped';b.messages=['Got away safely!'];}else{b.messages=['Could not escape!'];retaliation(g,b,rng);}break;
    }
    case 'close-battle': {
      if(!b||['turn','switch'].includes(b.phase))break;
      if(b.phase==='defeat'){g.collection.forEach(healMon);const center=LOCATIONS.find(l=>l.center&&meets(g,l.requires));g.location=center?.id??'pallet';}
      g.battle=null;break;
    }
    case 'league-next': {
      if(!b||b.kind!=='league'||b.phase!=='victory')break;
      const next=LEAGUE[b.leagueIndex+1];if(next)startBattle(g,'league',next.team.map(([s,l])=>makeMon(s,l)),next.id,'',b.leagueIndex+1);break;
    }
    case 'heal':if(!b&&LOCATIONS.find(l=>l.id===g.location)?.center){g.collection.forEach(healMon);g.notice='Your Pokémon are fully healed. We hope to see you again!';}break;
    case 'buy': {
      const item=ITEMS[cmd.item],qty=Math.max(1,Math.min(99,Math.floor(cmd.qty)));
      if(!item||item.price<=0||!LOCATIONS.find(l=>l.id===g.location)?.mart)break;
      if(g.money<item.price*qty){g.notice='Not enough money.';break;}
      g.money-=item.price*qty;addItem(g,item.id,qty);g.notice=`Purchased ${qty} ${item.name}${qty>1?'s':''}!`;break;
    }
    case 'team': {
      if(!g.collection.some(m=>m.uid===cmd.uid))break;
      if(cmd.add && !g.team.includes(cmd.uid)){if(g.team.length>=6)g.notice='Your team can contain a maximum of six Pokémon.';else g.team.push(cmd.uid);}
      else if(!cmd.add){if(g.team.length<=1)g.notice='Keep at least one Pokémon on your team.';else g.team=g.team.filter(id=>id!==cmd.uid);}break;
    }
    case 'reorder':{const i=g.team.indexOf(cmd.uid),to=i+cmd.direction;if(i>=0&&to>=0&&to<g.team.length){const other=g.team[to];if(other){g.team[to]=cmd.uid;g.team[i]=other;}}break;}
    case 'rename':{const m=g.collection.find(m=>m.uid===cmd.uid);if(m){const name=cmd.name.trim().slice(0,20);if(name)m.nick=name;else delete m.nick;}break;}
    case 'release':{if(g.team.includes(cmd.uid)){g.notice='Remove this Pokémon from your team before releasing it.';break;}g.collection=g.collection.filter(m=>m.uid!==cmd.uid);g.pendingMoves=g.pendingMoves.filter(m=>m.uid!==cmd.uid);break;}
    case 'evolve':{
      const m=g.collection.find(m=>m.uid===cmd.uid);if(!m||b)break;
      const to=cmd.stone?stoneEvolution(m,cmd.stone):levelEvolution(m);
      if(to!==cmd.to || (cmd.stone && (g.inventory[cmd.stone]??0)<=0)){g.notice='Evolution requirements are not met.';break;}
      if(cmd.stone)useItem(g,cmd.stone);const before=monName(m);evolve(m,to);g.stats.evolved++;if(!g.dex.includes(to))g.dex.push(to);register(g,m);g.notice=`Congratulations! ${before} evolved into ${sp(m).name}!`;break;
    }
    case 'learn':{
      const p=g.pendingMoves.find(p=>p.uid===cmd.uid&&p.move===cmd.move),m=g.collection.find(m=>m.uid===cmd.uid);if(!p||!m)break;
      if(cmd.replace){const i=m.moves.findIndex(s=>s.id===cmd.replace);if(i>=0)m.moves[i]={id:p.move,pp:moveOf(p.move).pp};}
      else if(m.moves.length<4)m.moves.push({id:p.move,pp:moveOf(p.move).pp});
      g.pendingMoves=g.pendingMoves.filter(p=>p.uid!==cmd.uid||p.move!==cmd.move);break;
    }
    case 'discover':{const loc=LOCATIONS.find(l=>l.id===g.location);if(!loc)break;if(g.discoveries.includes(loc.id)){g.notice='You have already found the hidden item here.';break;}g.discoveries.push(loc.id);addItem(g,loc.hidden.item,loc.hidden.qty);g.notice=`Found ${loc.hidden.qty} ${ITEMS[loc.hidden.item]?.name} ${loc.hidden.spot}!`;break;}
    case 'talk':if(!g.talked.includes(cmd.id))g.talked.push(cmd.id);break;
    case 'gift':if(!g.discoveries.includes(cmd.id)&&ITEMS[cmd.item]){g.discoveries.push(cmd.id);addItem(g,cmd.item,cmd.qty);g.notice=`Received ${cmd.qty} ${ITEMS[cmd.item]?.name}!`;}else g.notice='You already received this gift.';break;
    case 'claim':{
      const q=[...QUESTS,...DAILY].find(q=>q.id===cmd.id);if(!q)break;
      const claimed=q.kind==='daily'?g.daily.claimed:g.claimed;
      if(claimed.includes(q.id)||goalValue(g,q.goal,q.kind==='daily')<q.goal.n)break;
      claimed.push(q.id);g.money+=q.reward.money;g.xp+=q.reward.xp;Object.entries(q.reward.items??{}).forEach(([id,n])=>addItem(g,id,n));g.notice=`Quest complete! +₽${q.reward.money} and ${q.reward.xp} trainer EXP.`;break;
    }
    case 'settings':g.settings={...g.settings,...cmd.value};break;
  }
  return g;
}
export function earnedAchievements(g:Game){return ACHIEVEMENTS.filter(a=>goalValue(g,a.goal)>=a.goal.n);}
