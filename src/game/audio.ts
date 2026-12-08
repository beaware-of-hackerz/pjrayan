// Original tiny synth score and effects, activated only by the player's sound setting.
let context: AudioContext | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
export function tone(frequency = 660, length = .12) {
  context ??= new AudioContext();
  void context.resume();
  const oscillator=context.createOscillator(),gain=context.createGain();
  oscillator.type='triangle';oscillator.frequency.value=frequency;
  gain.gain.setValueAtTime(.045,context.currentTime);gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+length);
  oscillator.connect(gain);gain.connect(context.destination);oscillator.start();oscillator.stop(context.currentTime+length);
}
export function music(on:boolean){
  if(musicTimer)clearInterval(musicTimer);musicTimer=null;
  if(!on)return;
  const melody=[523,659,784,659,587,698,880,698,523,659,784,1046,880,784,659,587];let i=0;
  musicTimer=setInterval(()=>{tone(melody[i%melody.length]??523,.24);i++;},380);
}
