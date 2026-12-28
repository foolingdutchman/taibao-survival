// 营地操作和时钟。clock 使用连续小时，便于跨日计算。
function clockHour(){return ((s.clock%24)+24)%24}
function clockLabel(){let h=clockHour();return String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0')}
function night(){let h=clockHour();return h>=balance.clock.dusk||h<balance.clock.dawn}
function hoursToSeconds(h){return h*60/balance.clock.minutesPerSecond}
function doRest(kind){
 let r=restTypes[kind];if(!r||!hasCost(r.cost))return;
 transitionCampView(true);
 if(kind!=='openRest')gameAudio.effect('building');
 for(const [k,n] of Object.entries(r.cost))s.bag[k]-=n;
 endExplore();
 let type=kind==='tent'?'simple':kind==='hut'?'solid':'open';
 campScene={kind,type,phase:type==='open'?'approach':'build',elapsed:0,fire:false};
 modal='sleep';$('overlay').classList.remove('show');update();
 log(type==='open'?tr('camp.restLog'):tr('camp.buildLog',{name:r.name}));
}
function campActions(){
 let c=campScene;if(!c)return;
 c.phase='menu';c.elapsed=0;
 let teaIcon=art.camp_cook_tea_1?'<img class="artIcon" src="'+art.camp_cook_tea_1+'" alt="">':'🍵';
 let fire=c.fire?choice('🔥',tr('camp.cookMeat'),tr('camp.cookMeatCost'),'cookMeat',!s.bag.raw_meat)+choice(teaIcon,tr('camp.brewTea'),tr('camp.brewTeaCost'),'brewTea',!s.bag.food||!s.bag.water):
 choice('🔥',tr('camp.lightFire'),tr('camp.lightFireCost'),'lightFire',!s.bag.wood);
 let hours=({open:2,simple:4,solid:6})[c.type];
 show('campMenu','<h2>'+tr('camp.title')+'</h2><p>'+tr('camp.paused')+'</p><div class="choices">'+fire+
 choice(actionIcon('sleep','💤'),tr('camp.sleep'),tr('camp.sleepDescription',{hours}),'campSleep')+
 choice(actionIcon('bag','🎒'),tr('hud.bag'),tr('camp.bagDescription'),'campBag')+
 choice(actionIcon('escape','↗'),tr('common.leave'),tr('camp.leaveDescription'),'campLeave')+'</div>');
}
function campAction(key){
 let c=campScene;if(!c||c.phase!=='menu')return;
 if(key==='campLeave'){
  show('campConfirm','<h2>'+tr('camp.leaveTitle')+'</h2><p>'+tr('camp.leaveBody')+'</p><div class="dialogfoot"><button data-act="campBack">'+tr('bag.returnCamp')+'</button><button class="primary" data-act="campExit">'+tr('camp.leaveConfirm')+'</button></div>');return;
 }
 if(key==='campBack'){campActions();return}
 if(key==='campBag'){bagMenu();return}
 if(key==='campExit'){transitionCampView(false);campScene=null;closeModal();log(tr('camp.leftLog'));return}
 if(['campSleep','lightFire','cookMeat','brewTea'].includes(key))gameAudio.effect(({campSleep:'sleep',lightFire:'fire',cookMeat:'eat',brewTea:'drink'})[key]);
 if(key==='campSleep'){c.phase='sleeping';c.elapsed=0;c.duration=2.4;c.before=snapshot();c.action=key;c.sleepApplied=false;}
 else if(key==='lightFire'&&!c.fire&&s.bag.wood){s.bag.wood--;c.fire=true;c.phase='activity';c.elapsed=0;c.duration=1.8;c.action=key;}
 else if(key==='cookMeat'&&c.fire&&s.bag.raw_meat){s.bag.raw_meat--;c.phase='activity';c.elapsed=0;c.duration=1.8;c.action=key;}
 else if(key==='brewTea'&&c.fire&&s.bag.food&&s.bag.water){s.bag.food--;s.bag.water--;c.phase='activity';c.elapsed=0;c.duration=1.8;c.action=key;}
 else return;
 modal='sleep';$('overlay').classList.remove('show');
}
function tickCamp(dt){
 let c=campScene;if(!c||c.phase==='menu')return;
 if(c.phase==='sleeping'){
  c.elapsed+=dt;
  let opacity=c.elapsed<.9?Math.max(0,(c.elapsed-.35)/.55):c.elapsed<1.5?1:Math.max(0,1-(c.elapsed-1.5)/.9);
  $('sleepFade').style.opacity=opacity;
  if(c.elapsed>=.9&&!c.sleepApplied){
   c.sleepApplied=true;
   let hours=({open:2,simple:4,solid:6})[c.type];
   advanceNeeds(hoursToSeconds(hours),'rest');
   applyEffects({st:hours*15,food:-hours*2,water:-hours*3});s.rest++;
   log(tr('camp.sleptLog',{hours}));update();
  }
  if(c.elapsed>=c.duration){
   $('sleepFade').style.opacity=0;
   if(s.hp<=0){campScene=null;finish(false);return}
   c.phase='menu';c.elapsed=0;
   resultDialog('satisfied',tr('camp.sleepResult',{time:clockLabel()}),changes(c.before),'campBack');
  }
  return;
 }
 let duration=c.phase==='build'?(c.type==='solid'?3.2:2.4):c.phase==='approach'?1.1:c.duration;
 let step=Math.min(dt,Math.max(0,duration-c.elapsed));c.elapsed+=step;
 if(s.hp<=0){campScene=null;finish(false);return}
 if(c.elapsed<duration)return;
 c.elapsed=0;
 if(c.phase==='build'){
  advanceNeeds(hoursToSeconds(c.type==='solid'?2:1),'rest');
  if(s.hp<=0){campScene=null;finish(false);return}
  c.phase='approach';update();return;
 }
 if(c.phase==='approach'){campActions();return}
 if(c.phase==='activity'){
  advanceNeeds(hoursToSeconds(.5),'rest');
  if(s.hp<=0){campScene=null;finish(false);return}
  if(c.action==='cookMeat')s.bag.cookedMeat++;
  if(c.action==='brewTea')s.bag.fruitTea++;
  log(c.action==='lightFire'?tr('camp.fireLog'):c.action==='cookMeat'?tr('camp.meatLog'):tr('camp.teaLog'));campActions();
 }
}
