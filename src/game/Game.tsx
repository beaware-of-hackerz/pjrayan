import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Compass, Home, ListChecks, Save, Settings as SettingsIcon, ShoppingBag, UserRound, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { lovable } from '@/integrations/lovable-client';
import { blankGame } from './state';
import { GameProvider, LoadedGame, useGame, type View } from './provider';
import { BallMark, Loading } from './ui';
import { music, tone } from './audio';
import { MainMenu, StarterSelection, TrainerCreation } from './screens/Start';
import { World } from './screens/World';
import { BattleScreen } from './screens/Battle';
import { Collection } from './screens/Collection';
import { Bag, Journal, Profile, Settings } from './screens/Journal';
class SaveBoundary extends Component<{children:ReactNode;retry:()=>void},{error:string}>{
 override state={error:''};
 static getDerivedStateFromError(error:unknown){return {error:error instanceof Error?error.message:'Your adventure could not be loaded.'};}
 override render(){return this.state.error?<div className="loading-screen"><BallMark/><p className="font-sans text-sm px-6 text-center">{this.state.error}</p><Button onClick={()=>{this.props.retry();this.setState({error:''});}}>Retry loading</Button></div>:this.props.children;}
}
export default function GameApp(){const {data:session,isPending}=lovable.auth.useSession();const qc=useQueryClient();const [initial]=useState(blankGame);
 if(isPending)return <Loading/>;
 return session?<SaveBoundary retry={()=>{void qc.resetQueries({queryKey:['game-save',session.user.id]});}}><Suspense fallback={<Loading/>}><LoadedGame key={session.user.id} userId={session.user.id}><GameShell/></LoadedGame></Suspense></SaveBoundary>:<GameProvider initial={initial}><GameShell/></GameProvider>;
}
function GameShell(){
 const {game,view,setView,saving,save,saveError}=useGame();const {data:session}=lovable.auth.useSession();const router=useRouter();const [authError,setAuthError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{music(game.settings.music);return()=>music(false);},[game.settings.music]);
 useEffect(()=>{setNotice(game.notice);if(game.notice){if(game.settings.sound)tone();const t=setTimeout(()=>setNotice(''),4500);return()=>clearTimeout(t);}return undefined;},[game.notice]);
 useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});},[view,!!game.battle]);
 useEffect(()=>{const params=new URLSearchParams(window.location.search);if(params.has('error'))setAuthError(`Sign-in did not complete. ${params.get('error_description')??'Please try again.'}`);},[]);
 const battleActive=!!game.battle;
 const nav:[View,typeof Compass,string][]=[['world',Compass,'World'],['collection',Users,'Pokémon'],['bag',ShoppingBag,'Bag'],['quests',ListChecks,'Journal'],['profile',UserRound,'Trainer'],['settings',SettingsIcon,'Settings']];
 return <div className={`game-shell ${!game.settings.animations?'no-animations':''} ${game.settings.display==='compact'?'compact':''}`}>
 <header className="topbar"><Button variant="ghost" className="brand-small p-0" onClick={()=>setView('menu')} aria-label="Pocket Journey main menu"><BallMark/><span>POCKET JOURNEY</span></Button><div className="topbar-right">{session?<><span className="text-muted-foreground status-text">{game.avatar} {game.name||session.user.name||'Trainer'}</span><Button variant="ghost" size="icon" title={saving==='saved'?'Adventure saved':'Save adventure'} aria-label="Save adventure" onClick={()=>{void save();}} disabled={saving==='saving'}><Save/></Button><span className="status-text text-muted-foreground text-xs">{saving==='saved'?'Saved':saving==='saving'?'Saving…':'Unsaved'}</span><Button variant="outline" size="icon" title="Account and settings" aria-label="Account and settings" onClick={()=>setView('settings')}><UserRound/></Button></>:<Button variant="outline" onClick={()=>{void lovable.auth.signIn({callbackURL:'/',errorCallbackURL:'/',locale:'en'}).then(r=>{if(r.error)setAuthError(`Sign-in did not complete. ${r.error.message}`);else void router.invalidate();});}}><UserRound/>Sign in</Button>}</div></header>
 {authError&&<div role="alert" className="save-error">{authError}</div>}{saveError&&<div role="alert" className="save-error">{saveError} <Button size="sm" variant="secondary" onClick={()=>{void save();}}>Retry save</Button></div>}
 {view==='menu'?<MainMenu/>:view==='settings'?<Settings/>:battleActive?<BattleScreen/>:view==='trainer'?<TrainerCreation/>:view==='starter'?<StarterSelection/>:view==='world'?<World/>:view==='collection'?<Collection/>:view==='dex'?<Collection dex/>:view==='profile'?<Profile/>:view==='quests'?<Journal/>:<Bag/>}
 {game.started&&view!=='menu'&&view!=='trainer'&&view!=='starter'&&!battleActive&&<nav className="bottom-nav" aria-label="Adventure navigation">{nav.map(([v,Icon,label])=><Button key={v} variant="ghost" className={view===v?'active':''} onClick={()=>setView(v)}><Icon/>{label}</Button>)}</nav>}
 {notice&&<div role="status" className="toast-message">{notice}</div>}
 </div>;
}
