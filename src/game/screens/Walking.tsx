import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Building2, MessageCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type Location } from '../data';
import { useGame } from '../provider';
import { MAP_HEIGHT, MAP_WIDTH, tileAt, walkPosition, type Position } from '../exploration';
import { Modal, environmentImage } from '../ui';
export function Walking({location,onClose,onTalk,onEnter}:{location:Location;onClose:()=>void;onTalk:()=>void;onEnter:()=>void}){
 const {game,dispatch}=useGame();const [position,setPosition]=useState<Position>({x:5,y:6});const ref=useRef(position),last=useRef(0);ref.current=position;
 function move(dx:number,dy:number){
  if(Date.now()-last.current<150)return;last.current=Date.now();
  const prev=ref.current,next=walkPosition(prev,dx,dy,location.biome);if(prev===next)return;
  ref.current=next;setPosition(next);const t=tileAt(next.x,next.y,location.biome);
  dispatch({type:'walk',grass:t==='grass'});
 }
 useEffect(()=>{const listener=(e:KeyboardEvent)=>{const d:Record<string,[number,number]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};const dir=d[e.key];if(dir){e.preventDefault();move(dir[0],dir[1]);}};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener);},[]);
 const near=(x:number,y:number)=>Math.abs(position.x-x)+Math.abs(position.y-y)<=1;
 return <Modal title={`Explore ${location.name}`} onClose={onClose}><div className={`walking-map walking-${location.biome}`}><img src={environmentImage(location.biome)} alt={`${location.name} route scenery`}/><div className="tile-grid">{Array.from({length:MAP_WIDTH*MAP_HEIGHT},(_,i)=>{const x=i%MAP_WIDTH,y=Math.floor(i/MAP_WIDTH),t=tileAt(x,y,location.biome);return <div key={i} className={`tile tile-${t}`}>{t==='tree'?<span className="pixel-tree"/>:t==='building'?'🏠':t==='npc'?(location.npcs[0]?.avatar??'🧑'):t==='item'&&!game.discoveries.includes(location.id)?'🎁':null}</div>;})}<div className="walking-trainer" style={{left:`${position.x/MAP_WIDTH*100}%`,top:`${position.y/MAP_HEIGHT*100}%`}} aria-label={`Trainer at ${position.x}, ${position.y}`}>{game.avatar}</div></div></div><div className="walking-controls"><div><strong>{location.name}</strong><p className="text-xs text-muted-foreground mt-1">{game.stats.steps} steps · {game.avatar} {game.name}</p>{near(3,4)&&<Button size="sm" variant="outline" className="mt-3" onClick={onTalk}><MessageCircle/>Talk</Button>}{near(8,2)&&<Button size="sm" variant="outline" className="mt-3" disabled={game.discoveries.includes(location.id)} onClick={()=>dispatch({type:'discover'})}><Search/>Inspect item</Button>}{near(5,0)&&<Button size="sm" variant="outline" className="mt-3" onClick={onEnter}><Building2/>Enter building</Button>}</div><div className="direction-pad"><Button variant="outline" aria-label="Walk north" className="north" onClick={()=>move(0,-1)}><ArrowUp/></Button><Button variant="outline" aria-label="Walk west" className="west" onClick={()=>move(-1,0)}><ArrowLeft/></Button><Button variant="outline" aria-label="Walk east" className="east" onClick={()=>move(1,0)}><ArrowRight/></Button><Button variant="outline" aria-label="Walk south" className="south" onClick={()=>move(0,1)}><ArrowDown/></Button></div></div></Modal>;
}
