import { useState } from 'react';
import { ArrowRight, BookOpen, CircleHelp, Compass, Play, Settings, Sparkles, UserRound, Volume2, VolumeX, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AVATARS, SPECIES, STARTERS } from '../data';
import { useGame } from '../provider';
import { maxHp } from '../engine';
import { BallMark, Confirm, Heading, Modal, PokemonArt, Types, worldImage } from '../ui';
import { lovable } from '@/integrations/lovable-client';
import { useRouter } from '@tanstack/react-router';
export function MainMenu(){
 const {game,setView,signedIn,reset,dispatch}=useGame();const router=useRouter();
 const [confirm,setConfirm]=useState(false),[error,setError]=useState(''),[about,setAbout]=useState(false);
 function newJourney(){if(game.started)setConfirm(true);else setView(game.name?'starter':'trainer');}
 return <main className="main-menu"><img className="menu-world" src={worldImage} alt="Pallet Town's green fields, forest and mountains" fetchPriority="high"/><div className="menu-wash"/>
 <div className="menu-eyebrow"><Sparkles size={13}/> A WORLD OF ADVENTURE</div>
 <h1 className="journey-logo">POCKET<span>JOURNEY</span></h1><p className="menu-subtitle">Every great adventure starts with a little courage.</p>
 <div className="menu-pokemon"><PokemonArt id={1} priority/><PokemonArt id={25} priority/><PokemonArt id={4} priority/></div>
 <div className="menu-controls">
 {signedIn?<Button className="primary-command" onClick={newJourney}><Compass size={20}/>New Journey<ArrowRight className="ml-auto"/></Button>:<Button className="primary-command" onClick={()=>{void lovable.auth.signUp({callbackURL:'/',errorCallbackURL:'/',locale:'en'}).then(r=>{if(r.error)setError(r.error.message);else void router.invalidate();});}}><Compass size={20}/>New Journey<ArrowRight className="ml-auto"/></Button>}
 <Button className="continue-command" disabled={!game.started} onClick={()=>setView('world')}><Play size={17}/>Continue Journey{game.started&&<span className="ml-auto text-xs text-muted-foreground">{game.name} · {game.badges.length}/8 badges</span>}</Button>
 <div className="menu-subnav"><Button variant="outline" disabled={!game.started} onClick={()=>setView('collection')}><BallMark/>Pokémon Collection</Button><Button variant="outline" disabled={!game.started} onClick={()=>setView('profile')}><UserRound/>Trainer Profile</Button><Button variant="outline" onClick={()=>setView('dex')}><BookOpen/>Pokédex</Button><Button variant="outline" onClick={()=>setView('settings')}><Settings/>Settings</Button></div>
 {error&&<p role="alert" className="text-sm text-destructive bg-card p-3 rounded-md">Sign-in did not complete. {error}</p>}
 </div>
 <div className="menu-footer"><div><span className="online-dot"/>KANTO REGION<span className="desktop-only">•</span><span className="desktop-only">{game.started?`${game.dex.length} species discovered`:'Your story is waiting'}</span></div><div><Button variant="ghost" size="icon" title={game.settings.sound?'Mute sound':'Enable sound'} aria-label={game.settings.sound?'Mute sound':'Enable sound'} onClick={()=>dispatch({type:'settings',value:{sound:!game.settings.sound}})}>{game.settings.sound?<Volume2/>:<VolumeX/>}</Button><Button variant="ghost" size="icon" title="About Pocket Journey" aria-label="About Pocket Journey" onClick={()=>setAbout(true)}><CircleHelp/></Button><span>v1.0</span></div></div>
 {confirm&&<Confirm title="Start a new journey?" text="Your trainer, collection, badges and progress will be permanently replaced. This cannot be undone." destructive onCancel={()=>setConfirm(false)} onConfirm={()=>{reset();setConfirm(false);}}/>}
 {about&&<Modal title="Pocket Journey" onClose={()=>setAbout(false)}><div className="text-center"><Trophy className="mx-auto mb-5 text-primary" size={40}/><p className="text-sm leading-7">A fan-made adventure across Kanto.</p><p className="detail-desc">Pokémon and Pokémon character names are trademarks of Nintendo, Game Freak and Creatures. Official artwork is sourced from the PokéAPI sprite archive. This project is not affiliated with or endorsed by them.</p><Button onClick={()=>setAbout(false)}>Back to adventure</Button></div></Modal>}
 </main>;
}
export function TrainerCreation(){const {game,dispatch,setView}=useGame();const [name,setName]=useState(game.name),[avatar,setAvatar]=useState(game.avatar);
 return <main className="content-wrap"><Heading title="Your story begins" sub="Professor Oak is expecting you."/><form className="panel trainer-form" onSubmit={e=>{e.preventDefault();if(name.trim()){dispatch({type:'trainer',name,avatar});setView('starter');}}}>
 <div className="text-center"><span className="text-6xl">{avatar}</span><h2 className="font-display text-xl mt-4">Meet our newest trainer</h2></div>
 <label><span className="form-label">Trainer name</span><input aria-label="Trainer name" className="w-full" required minLength={1} maxLength={20} autoComplete="nickname" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>
 <div><span className="form-label">Choose your avatar</span><div className="avatar-grid">{AVATARS.map((a,i)=><Button key={a} type="button" variant="ghost" className={`avatar-option ${avatar===a?'selected':''}`} aria-label={`Trainer avatar ${i+1}`} aria-pressed={a===avatar} onClick={()=>setAvatar(a)}>{a}</Button>)}</div></div>
 <Button type="submit" size="lg" disabled={!name.trim()}>Meet your partner<ArrowRight/></Button></form></main>;
}
export function StarterSelection(){const {dispatch,setView,game}=useGame();const [selected,setSelected]=useState<number|null>(null),[introduced,setIntroduced]=useState(false);const s=selected?SPECIES[selected]:null;
 return <main className="content-wrap"><Heading title="Professor Oak's Lab"/><div className="starter-intro"><span className="text-4xl">👴</span><h1 className="mt-4">Choose your first partner</h1><p>“{game.name}, a lifelong friendship starts right here.”</p></div>
 <div className="starter-grid">{STARTERS.map(id=>{const species=SPECIES[id];return species?<Button key={id} variant="ghost" aria-label={`Choose ${species.name}`} aria-pressed={selected===id} className={`starter-option ${selected===id?'selected':''}`} onClick={()=>setSelected(id)}><PokemonArt id={id} priority/><strong>{species.name}</strong><Types types={species.types}/></Button>:null;})}</div>
 {s&&<div className="starter-details"><div><h2>{s.name}</h2><p>{s.desc}</p><p className="mt-3"><strong>Ability: {s.ability}</strong></p></div><div><div className="stat-grid"><div><strong>{maxHp({species:s.id,level:5})}</strong><small>HP at Lv. 5</small></div><div><strong>{s.atk}</strong><small>Attack</small></div><div><strong>{s.def}</strong><small>Defence</small></div><div><strong>{s.spe}</strong><small>Speed</small></div></div><Button size="lg" className="w-full mt-5" onClick={()=>{dispatch({type:'starter',species:s.id});setIntroduced(true);}}>Start with {s.name}<Sparkles/></Button></div></div>}
 {!s&&<p className="text-center text-sm text-muted-foreground mt-7">Five partners. One unforgettable journey.</p>}
 {introduced&&s&&<Modal title="A new friendship" onClose={()=>setView('world')}><div className="intro-partner"><PokemonArt id={s.id} priority/><h2>{s.name} joins you!</h2><p className="text-sm text-muted-foreground mb-6">Your adventure together starts in Pallet Town.</p><Button size="lg" onClick={()=>setView('world')}>Let's go!<ArrowRight/></Button></div></Modal>}
 </main>;
}
