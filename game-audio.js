const gameAudio=(()=>{
 let enabled=true,unlocked=false,music=null,track='',stepAt=0,voices=new Set();
 const data=()=>window.GAME_AUDIO_DATA||{};
 function unlock(){
  if(unlocked)return;
  unlocked=true;
 }
 function effect(key,volume=.55){
  if(!enabled||!unlocked||!data()[key]||voices.size>8)return;
  let a=new Audio(data()[key]);a.volume=volume;voices.add(a);
  a.onended=a.onerror=()=>voices.delete(a);
  a.play().catch(()=>voices.delete(a));
  if(key==='step')setTimeout(()=>{a.pause();voices.delete(a)},380);
 }
 function untilEnd(key,maxMs){
  if(!enabled||!unlocked||!data()[key])return Promise.resolve();
  return new Promise(resolve=>{
   let a=new Audio(data()[key]);a.volume=.55;voices.add(a);
   let timer;
   let done=()=>{clearTimeout(timer);a.pause();voices.delete(a);resolve()};
   if(maxMs)timer=setTimeout(done,maxMs);
   a.onended=done;a.onerror=done;a.play().catch(done);
  });
 }
 function update(scene,walking){
  if(!enabled||!unlocked)return;
  if(scene!==track){
   if(music){music.pause();music=null}
   track=scene;
   if(data()[scene]){
    music=new Audio(data()[scene]);music.loop=!['victory','gameover'].includes(scene);music.volume=.32;
    music.play().catch(()=>{});
   }
  }
  let now=performance.now();
  if(walking&&now>stepAt){effect('step',.22);stepAt=now+950}
 }
 function toggle(){
  enabled=!enabled;
  if(!enabled){if(music)music.pause();for(let a of voices)a.pause();voices.clear()}
  else{track='';unlock();effect('click')}
  return enabled;
 }
 return {unlock,effect,untilEnd,update,toggle};
})();
