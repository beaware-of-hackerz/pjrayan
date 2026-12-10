import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SPECIES, type Type } from './data';
import { maxHp, monName, xpForLevel, type Mon } from './engine';
import { useGame } from './provider';
import world from '@/assets/journey-world.png.asset.json';
import forest from '@/assets/journey-forest.png.asset.json';
import cave from '@/assets/journey-cave.png.asset.json';
import water from '@/assets/journey-water.png.asset.json';
import volcano from '@/assets/journey-volcano.png.asset.json';
export const worldImage = world.url;
export function environmentImage(biome: string) {
 if (['forest','grass','poison'].includes(biome)) return forest.url;
 if (['cave','rock','ghost','league'].includes(biome)) return cave.url;
 if (['water','electric'].includes(biome)) return water.url;
 if (biome==='fire') return volcano.url;
 return world.url;
}
const pointers = import.meta.glob<{ url: string }>('/src/assets/pokemon/*.asset.json', { eager: true, import: 'default' });
export function artwork(id: number) { return pointers[`/src/assets/pokemon/${id}.png.asset.json`]?.url ?? ''; }
export function PokemonArt({ id, className = '', priority = false }: { id: number; className?: string; priority?: boolean }) {
 return <img src={artwork(id)} alt={SPECIES[id]?.name ?? 'Pokémon'} className={className} loading={priority ? 'eager' : 'lazy'} draggable={false} />;
}
export function Types({ types }: { types: Type[] }) { return <div className="type-row">{types.map(t => <span className={`type-pill type-${t}`} key={t}>{t}</span>)}</div>; }
export function BallMark(){return <span className="ball-mark" aria-hidden="true"/>;}
export function Loading(){return <div className="loading-screen"><BallMark/><span>POCKET JOURNEY</span><small className="font-sans text-sm">Preparing your adventure…</small></div>;}
export function Heading({ title, sub }: { title: string; sub?: string }) {
 const {setView,game}=useGame();
 return <div className="section-title"><Button variant="outline" size="icon" title="Back" aria-label="Back" onClick={()=>setView(game.started?'world':'menu')}><ArrowLeft/></Button><div><h1>{title}</h1>{sub&&<p>{sub}</p>}</div></div>;
}
export function Modal({title,children,onClose}: {title:string;children:ReactNode;onClose:()=>void}){
 useEffect(()=>{const listener=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener);},[onClose]);
 return <div className="overlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><section role="dialog" aria-modal="true" aria-label={title} className="modal"><div className="modal-header"><h2>{title}</h2><Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}><X/></Button></div><div className="modal-body">{children}</div></section></div>;
}
export function Confirm({title,text,onConfirm,onCancel,destructive=false}: {title:string;text:string;onConfirm:()=>void;onCancel:()=>void;destructive?:boolean}){
 return <Modal title={title} onClose={onCancel}><p className="text-sm leading-7">{text}</p><div className="modal-actions"><Button variant="outline" onClick={onCancel}>Cancel</Button><Button variant={destructive?'destructive':'default'} onClick={onConfirm}>Confirm</Button></div></Modal>;
}
export function Hp({mon}: {mon:Mon}){const ratio=mon.hp/maxHp(mon);return <div className="hp-track" role="meter" aria-label={`${monName(mon)} HP`} aria-valuenow={mon.hp} aria-valuemin={0} aria-valuemax={maxHp(mon)}><div className={`hp-fill ${ratio<.25?'low':ratio<.5?'medium':''}`} style={{width:`${ratio*100}%`}}/></div>;}
export function Xp({mon}:{mon:Mon}){const start=xpForLevel(mon.level),end=xpForLevel(mon.level+1);return <div className="xp-track"><div style={{width:`${mon.level===100?100:Math.min(100,(mon.xp-start)/(end-start)*100)}%`}}/></div>;}
export function TeamStrip(){const {game}=useGame();return <div className="team-strip">{game.team.map(uid=>{const m=game.collection.find(m=>m.uid===uid);return m?<div className="team-slot" key={uid}><PokemonArt id={m.species}/><div><strong>{monName(m)}</strong><small>Lv. {m.level} · {m.hp}/{maxHp(m)} HP</small><Hp mon={m}/></div></div>:null;})}</div>;}
