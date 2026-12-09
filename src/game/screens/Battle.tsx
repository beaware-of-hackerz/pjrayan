import { useState } from 'react';
import { ArrowLeft, ArrowRight, Footprints, ShoppingBag, Swords, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ITEMS, LEAGUE } from '../data';
import { maxHp, monName, moveOf, sp } from '../engine';
import { useGame } from '../provider';
import { BallMark, Hp, Modal, PokemonArt, Types, Xp, worldImage } from '../ui';
import type { Command } from '../state';
export function BattleScreen(){
 const {game,dispatch}=useGame();const b=game.battle;const [menu,setMenu]=useState<'actions'|'fight'|'team'|'bag'>('actions'),[busy,setBusy]=useState(false),[throwing,setThrowing]=useState(false),[item,setItem]=useState('');
 if(!b)return null;const p=game.collection.find(m=>m.uid===b.active),foe=b.foe[b.enemyIndex];if(!p||!foe)return null;
 const ended=!['turn','switch'].includes(b.phase);
 function act(c:Command,ball=false){if(busy)return;setBusy(true);if(ball)setThrowing(true);setTimeout(()=>{dispatch(c);setMenu('actions');setItem('');setThrowing(false);setBusy(false);},game.settings.animations?ball?1700:650:0);}
 const isChampion=b.kind==='league'&&b.leagueIndex===LEAGUE.length-1&&b.phase==='victory';
 return <main className="battle-wrap"><div className="battle-top"><strong>{b.kind==='wild'?'Wild encounter':b.kind==='league'?`Pokémon League · ${b.leagueIndex+1}/5`:'Trainer battle'}</strong><span>Turn {b.turn+1}</span></div>
 <div className={`battle-stage biome-${game.location}`}><img src={worldImage} alt="Pokémon battlefield"/><div className="battle-ground"/>
 <div className="battle-info foe"><div className="name-row"><span>{monName(foe)}</span><small>Lv. {foe.level}</small></div><Hp mon={foe}/><div className="hp-text">{foe.hp}/{maxHp(foe)} HP {foe.status&&`· ${foe.status.toUpperCase()}`}</div><Types types={sp(foe).types}/></div>
 <PokemonArt id={foe.species} className={`battle-mon foe ${busy?'hit':''}`} priority/>
 <PokemonArt id={p.species} className={`battle-mon player ${busy?'hit':''}`} priority/>
 <div className="battle-info player"><div className="name-row"><span>{monName(p)}</span><small>Lv. {p.level}</small></div><Hp mon={p}/><div className="hp-text">{p.hp}/{maxHp(p)} HP {p.status&&`· ${p.status.toUpperCase()}`}</div><Xp mon={p}/></div>
 {throwing&&<div className="battle-catch"><BallMark/></div>}
 </div>
 <div className="battle-console">{ended?<div className="result-screen celebration"><span className="result-icon">{isChampion?'👑':b.phase==='victory'?'🏆':b.phase==='caught'?'🎉':b.phase==='defeat'?'💔':'🍃'}</span><h2>{isChampion?'Pokémon Champion!':b.phase==='victory'?'You won!':b.phase==='caught'?`${monName(foe)} caught!`:b.phase==='defeat'?'A hard-fought battle':'Got away safely'}</h2><div className="battle-log mb-4">{b.messages.map((m,i)=><p key={i}>{m}</p>)}</div>
 {b.phase==='caught'&&!game.team.includes(b.caught)&&<Button variant="outline" disabled={game.team.length>=6} onClick={()=>dispatch({type:'team',uid:b.caught,add:true})}><Users/>Add to team ({game.team.length}/6)</Button>}
 {b.kind==='league'&&b.phase==='victory'&&!isChampion?<Button onClick={()=>dispatch({type:'league-next'})}>Next: {LEAGUE[b.leagueIndex+1]?.name}<ArrowRight/></Button>:<Button onClick={()=>dispatch({type:'close-battle'})}>{b.phase==='defeat'?'Recover at the Pokémon Centre':'Return to adventure'}<ArrowRight/></Button>}
 </div>:<><div className="battle-log" aria-live="polite">{busy?<p>{throwing?'The ball is shaking…':'The Pokémon spring into action…'}</p>:b.messages.map((m,i)=><p key={`${b.turn}-${i}`}>{m}</p>)}</div>
 <div>{b.phase==='switch'?<><p className="text-sm font-bold mb-3">Choose your next Pokémon</p><div className="battle-actions">{game.team.map(uid=>{const m=game.collection.find(m=>m.uid===uid);return m?<Button variant="outline" disabled={m.hp<=0||busy} key={uid} onClick={()=>act({type:'switch',uid})}>{monName(m)} · {m.hp} HP</Button>:null;})}</div></>:menu==='fight'?<><div className="battle-actions">{p.moves.map(slot=>{const m=moveOf(slot.id);return <Button className={`battle-move type-${m.type}`} variant="outline" disabled={slot.pp<=0||busy} key={slot.id} onClick={()=>act({type:'fight',move:slot.id})}><span>{m.name} <span className={`type-pill type-${m.type}`}>{m.type}</span></span><small>PWR {m.power} · ACC {m.acc}% · PP {slot.pp}/{m.pp}</small></Button>;})}</div><Button size="sm" variant="ghost" className="mt-2" disabled={busy} onClick={()=>setMenu('actions')}><ArrowLeft/>Back</Button></>:<div className="battle-actions"><Button disabled={busy} onClick={()=>setMenu('fight')}><Swords/>Fight</Button><Button variant="outline" disabled={busy} onClick={()=>setMenu('team')}><Users/>Pokémon</Button><Button variant="outline" disabled={busy} onClick={()=>setMenu('bag')}><ShoppingBag/>Bag</Button><Button variant="outline" disabled={busy||b.kind!=='wild'} onClick={()=>act({type:'run'})}><Footprints/>Run</Button></div>}</div></>}
 </div>
 {menu==='team'&&!ended&&<Modal title="Switch Pokémon" onClose={()=>setMenu('actions')}>{game.team.map(uid=>{const m=game.collection.find(m=>m.uid===uid);return m?<div className="shop-row" key={uid}><div className="flex items-center gap-3"><PokemonArt id={m.species} className="w-14 h-14"/><div><strong>{monName(m)} · Lv. {m.level}</strong><p>{m.hp}/{maxHp(m)} HP</p></div></div><Button disabled={m.hp<=0||m.uid===b.active||busy} onClick={()=>act({type:'switch',uid:m.uid})}>{m.uid===b.active?'Active':'Switch'}</Button></div>:null;})}</Modal>}
 {menu==='bag'&&!ended&&<Modal title="Battle bag" onClose={()=>setMenu('actions')}>{item?<><Button variant="ghost" size="sm" onClick={()=>setItem('')}><ArrowLeft/>Items</Button>{game.team.map(uid=>{const m=game.collection.find(m=>m.uid===uid);return m?<div className="shop-row" key={uid}><div><strong>{monName(m)}</strong><p>{m.hp}/{maxHp(m)} HP {m.status??''}</p></div><Button disabled={busy} onClick={()=>act({type:'item',item,uid})}>Use {ITEMS[item]?.name}</Button></div>:null;})}</>:Object.entries(game.inventory).filter(([id,n])=>n>0&&['ball','heal','revive','status'].includes(ITEMS[id]?.kind??'')).map(([id,n])=>{const i=ITEMS[id];return i?<div className="shop-row" key={id}><div><strong>{i.icon} {i.name} ×{n}</strong><p>{i.desc}</p></div><Button disabled={busy||(i.kind==='ball'&&b.kind!=='wild')} onClick={()=>{if(i.kind==='ball')act({type:'item',item:id},true);else setItem(id);}}>{i.kind==='ball'?'Throw':'Use'}</Button></div>:null;})}</Modal>}
 </main>;
}
