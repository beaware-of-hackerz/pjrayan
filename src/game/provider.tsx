import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { blankGame, updateGame, type Command, type Game } from './state';
import { SPECIES } from './data';

export const saveOptions = (userId: string) => queryOptions({
  queryKey: ['game-save', userId],
  queryFn: async (): Promise<Game | null> => {
    const { data, error } = await supabase.from('game_saves').select('data').eq('user_id', userId).maybeSingle();
    if (error) throw new Error('Your adventure could not be loaded. Please retry.');
    if (!data) return null;
    const value = data.data as unknown as Game;
    if (value.version !== 1 || !Array.isArray(value.collection) || !Array.isArray(value.team) || value.collection.some(m => !SPECIES[m.species]) || value.team.length > 6) throw new Error('This adventure save is not compatible. Please do not restart it.');
    return value;
  },
  staleTime: Infinity,
});
export type View = 'menu' | 'trainer' | 'starter' | 'world' | 'collection' | 'profile' | 'dex' | 'settings' | 'quests' | 'bag';
interface Context {
  game: Game; dispatch: (c: Command) => void; view: View; setView: (v: View) => void;
  save: () => Promise<boolean>; saving: 'saved' | 'saving' | 'unsaved' | 'error'; saveError: string; reset: () => void; signedIn: boolean;
}
const GameContext = createContext<Context | null>(null);
export function useGame() { const c = useContext(GameContext); if (!c) throw new Error('Game provider missing'); return c; }
export function LoadedGame({ userId, children }: { userId: string; children: ReactNode }) {
  const { data } = useSuspenseQuery(saveOptions(userId));
  return <GameProvider initial={data ?? blankGame()} userId={userId}>{children}</GameProvider>;
}
export function GameProvider({ initial, userId, children }: { initial: Game; userId?: string; children: ReactNode }) {
  const [game, setGame] = useState(initial);
  const [view, setView] = useState<View>('menu');
  const [saving,setSaving]=useState<Context['saving']>('saved');
  const [saveError,setSaveError]=useState('');
  const gameRef=useRef(game), chain=useRef<Promise<unknown>>(Promise.resolve()), revision=useRef(0);
  gameRef.current=game;
  function dispatch(c: Command) { revision.current++; setGame(g=>updateGame(g,c)); setSaving('unsaved'); }
  async function save(): Promise<boolean> {
    if(!userId)return false;
    const snapshot=structuredClone(gameRef.current),rev=revision.current;
    setSaving('saving');setSaveError('');
    const write=chain.current.catch(()=>null).then(async()=>{
      const {error}=await supabase.from('game_saves').upsert({user_id:userId,data:snapshot as unknown as NonNullable<Json>,updated_at:new Date().toISOString()},{onConflict:'user_id'});
      if(error)throw error;
    });
    chain.current=write;
    try{await write;if(rev===revision.current)setSaving('saved');return true;}
    catch{setSaving('error');setSaveError('Your latest progress has not saved. Keep this tab open and retry.');return false;}
  }
  useEffect(()=>{
    if(!userId||game===initial)return;
    const timer=setTimeout(()=>{void save();},450);
    return ()=>clearTimeout(timer);
  },[game,userId]);
  useEffect(()=>{
    const prevent=(e:BeforeUnloadEvent)=>{if(saving!=='saved'&&userId){e.preventDefault();e.returnValue='';}};
    window.addEventListener('beforeunload',prevent);return()=>window.removeEventListener('beforeunload',prevent);
  },[saving,userId]);
  function reset(){revision.current++;setGame(blankGame());setSaving('unsaved');setView('trainer');}
  return <GameContext.Provider value={{game,dispatch,view,setView,save,saving,saveError,reset,signedIn:!!userId}}>{children}</GameContext.Provider>;
}
