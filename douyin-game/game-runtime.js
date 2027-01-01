
const $=id=>document.getElementById(id);
document.title=tr('meta.title');
$('opening').querySelectorAll('.introText span').forEach((el,index)=>el.textContent=tr(index?'meta.introLine2':'meta.introLine1'));
const mapRules=window.SURVIVAL_MAP,mapConfig=window.SURVIVAL_MAP_CONFIG;
  const biomes=window.SURVIVAL_BIOMES;
let nodes=[],levelMap;
const segmentLength=mapConfig.segmentLength;
const regions={草甸:tr('map.regions.meadow'),森林:tr('map.regions.forest'),河岸:tr('map.regions.river'),山路:tr('map.regions.mountain'),丛林:tr('map.regions.jungle'),沼泽:tr('map.regions.swamp'),沙漠:tr('map.regions.desert'),雪原:tr('map.regions.snowfield'),雪山:tr('map.regions.snowMountain')};
 const goods=window.SURVIVAL_RESOURCES,restTypes=window.SURVIVAL_REST,exploreCfg=window.SURVIVAL_EXPLORATION;
const balance=window.SURVIVAL_BALANCE,rules=window.SURVIVAL_RULES;
const actions=window.SURVIVAL_ACTIONS;
const escapeHtml=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const visual=k=>goods[k].image?'<img class="resourcePic" src="'+escapeHtml(goods[k].image)+'" alt="">':escapeHtml(goods[k].icon||'◆');
const consumeKeys=()=>Object.keys(goods).filter(k=>goods[k].use?.type==='consume');
function hasCost(cost){return actions.canAfford(s,cost)}
function costLabel(cost){return Object.entries(cost).map(([k,n])=>(goods[k]?.name||k)+' '+n).join(tr('common.listSeparator'))}
function applyEffects(effects){actions.applyEffects(s,effects)}
let currentAnimal=null;
const animals=window.SURVIVAL_ANIMALS,animalRules=window.SURVIVAL_ANIMAL_RULES;
const art={...(window.GAME_ART||{}),...(window.GAME_ANIMAL_ART||{}),...(window.GAME_SHELTER_ART||{}),...(window.GAME_UPDATE_ART||{})},artImages={};
const ready=key=>{
 if(!art[key])return null;
 if(!artImages[key]){let image=new Image();image.src=art[key];artImages[key]=image}
 let image=artImages[key];return image.complete&&image.naturalWidth?image:null;
};
window.douyinReleaseRuntimeAssets=()=>{
 lastHeroFrame=null;
 const keep=new Set(['opening_bg','opening_taibao_name','opening_taibao_actor','opening_word_banner','opening_start_button']);
 for(const key of Object.keys(artImages)){
  if(keep.has(key))continue;
  const image=artImages[key];
  if(image)image.src='';
  delete artImages[key];
 }
 window.douyinReleaseRuntimeImages?.();
};
const artIcon=key=>art[key]?'<img class="artIcon" src="'+art[key]+'" alt="">':'';
const sceneIcon=key=>artIcon(key);
const sceneBanner=key=>art[key]?'<img class="sceneArt" '+(key==='pig_1'?'id="dangerArt"':'')+' src="'+art[key]+'" alt="">':'';
const avatar=expression=>{
 let key='avatar_'+(rules.low(s.food)?'emptybully':'fullbully')+'_'+expression;
 return art[key]?'<img class="avatarArt" src="'+art[key]+'" alt="">':'';
};
const statNames={hp:tr('stats.hp'),st:tr('stats.st'),food:tr('stats.food'),water:tr('stats.water')};
const snapshot=()=>({hp:s.hp,st:s.st,food:s.food,water:s.water});
function changes(before){
 return Object.fromEntries(Object.keys(statNames).map(k=>[k,Math.round((s[k]-before[k])*10)/10]).filter(([,v])=>v!==0));
}
function changeList(delta){
 let cells=Object.entries(delta).map(([k,v])=>'<div class="resultStat">'+statNames[k]+' '+(v>0?'+':'')+v+'</div>').join('');
 return cells?'<div class="resultStats">'+cells+'</div>':'<p class="muted">'+tr('stats.unchanged')+'</p>';
}
function resultDialog(expression,title,delta,action='resultOK'){
 show('result','<h2>'+title+'</h2>'+avatar(expression)+changeList(delta)+'<button class="primary" data-act="'+action+'">'+tr('common.confirm')+'</button>');
}
let warned={},pendingInjury=null;
function checkWarnings(){
 for(let key of ['st','food','water'])if(!rules.low(s[key]))warned[key]=false;
 if(modal||s.ended)return false;
 let key=['st','food','water'].find(k=>rules.low(s[k])&&!warned[k]);
 if(!key)return false;
 warned[key]=true;
 let info={st:['sleepy',tr('warnings.stTitle'),tr('warnings.stBody'),tr('warnings.stQuestion'),'warnRest',tr('warnings.stAction')],
 food:['hungrey',tr('warnings.foodTitle'),tr('warnings.foodBody'),tr('warnings.foodQuestion'),'warnFood',tr('warnings.foodAction')],
 water:['thirsty',tr('warnings.waterTitle'),tr('warnings.waterBody'),tr('warnings.waterQuestion'),'warnWater',tr('warnings.waterAction')]}[key];
 show('warning','<h2>'+info[1]+'</h2>'+avatar(info[0])+'<p>'+info[2]+'</p><p>'+info[3]+'</p><div class="dialogfoot"><button data-act="dismissWarning">'+tr('warnings.notNow')+'</button><button class="primary" data-act="'+info[4]+'">'+tr('warnings.yesAction',{action:info[5]})+'</button></div>');
 return true;
}
function advanceNeeds(dt,activity='search'){
 let previous=s.clock;s.clock+=Math.max(0,dt)*balance.clock.minutesPerSecond/60;
 let day=Math.floor(s.clock/24),warning=day*24+balance.clock.warning;
 if(previous<warning&&s.clock>=warning&&s.warningDay!==day){s.warningDay=day;s.nightNotice=true}
 actions.advance(s,dt,activity,biome());
}
const icon=k=>artIcon(({hp:'ui_life',st:'ui_power',food:'ui_full',water:'ui_thirsty'})[k])||'<svg aria-hidden="true"><use href="#i-'+k+'"/></svg>';
for(const [id,key] of Object.entries({mapBtn:'ui_map',logBtn:'ui_note',bagBtn:'ui_bag',campBtn:'ui_shelter'})){
 let svg=$(id).querySelector('svg');if(svg&&art[key]){let img=document.createElement('img');img.className='artIcon';img.src=art[key];img.alt='';svg.replaceWith(img)}
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let s,modal='',objects=[],exploring=null,last=0,uiTime=0,restTimer=0,campScene=null,bagKey='',mapKey='',toastTimer=0,toastQueue=[],endingTimer=0;
function reset(){
 window.taibaoDialogState=null;
 clearInterval(endingTimer);endingTimer=0;$('ending').hidden=true;
  $('forkLayer').hidden=true;sceneTransition=null;campTransition=null;campScene=null;let fade=$('sleepFade');if(fade)fade.style.opacity=0;
 clearInterval(restTimer);clearTimeout(toastTimer);toastTimer=0;toastQueue=[];$('toast').classList.remove('visible');modal='';$('overlay').classList.remove('show');
 s={hp:100,st:100,food:84,water:84,clock:balance.clock.startHour,warningDay:-1,nightNotice:false,bag:Object.fromEntries(Object.entries(goods).map(([k,g])=>[k,g.initial||0])),level:1,mapSeed:Math.floor(Math.random()*4294967296),node:0,from:0,pos:0,t:0,walk:0,boost:0,rest:0,route:[0],dangerAt:9,logs:[],ended:false};
 warned={};pendingInjury=null;currentAnimal=null;
 bagKey='';loadLevel(1);log(tr('log.start'));update();
}
function loadLevel(level){
 levelMap=mapRules.generate(level,s.mapSeed);nodes=levelMap.nodes;
 s.level=level;s.node=levelMap.start;s.from=null;s.pos=0;s.route=[s.node];s.dangerAt=9;s.ended=false;
 mapKey='';spawn();update();
}
function nextLevel(){
 if(!s.ended||s.hp<=0)return;
 clearInterval(endingTimer);endingTimer=0;$('ending').hidden=true;loadLevel(s.level+1);closeModal();log(tr('log.nextLevel',{level:s.level}));
}
function log(msg){
 s.logs.unshift([clockLabel(),msg]);
 toastQueue.push(msg);if(toastQueue.length>5)toastQueue.shift();if(!toastTimer)nextToast();
}
function nextToast(){
 if(!toastQueue.length){$('toast').classList.remove('visible');toastTimer=0;return}
 $('toast').textContent=toastQueue.shift();$('toast').classList.add('visible');
 toastTimer=setTimeout(()=>{$('toast').classList.remove('visible');toastTimer=setTimeout(nextToast,220)},2000);
}
function hash(a,b){let n=Math.sin(a*127.1+b*311.7+19.3)*43758.5453;return n-Math.floor(n)}
function spawn(){
  endExplore();
  objects=exploreCfg.stops.map((at,i)=>{
   let count=hash(i+51,s.node+6)>.5?3:2;
   let offsets=[[-.25,2.25],[1.15,-2.25],[2.7,.7]];
   at=at*segmentLength/18;
   return {at,visited:false,points:offsets.slice(0,count).map(([du,v],j)=>({
    u:at+du*segmentLength/18,v:v*(hash(i,s.node+3)>.5?1:-1),done:false,seed:i*3+j
   }))};
  });
}
 function beginExplore(group){
  if(night()){group.visited=true;return}
  group.visited=true;exploring=group;
   $('pointMarks').innerHTML=group.points.map((p,i)=>'<button class="pointMark" data-point="'+i+'" aria-label="'+tr('exploration.markerAria',{number:i+1})+'">?</button>').join('');
  $('exploreLayer').hidden=true;
   log(tr('exploration.discoveredLog',{count:group.points.length}));refreshExplore();
    show('discovery','<h2>'+tr('exploration.discoveredTitle')+'</h2>'+avatar('suprised')+'<p>'+tr('exploration.discoveredBody',{count:group.points.length,cost:exploreCostLabel()})+'</p><div class="dialogfoot"><button data-act="skipExplore">'+tr('exploration.decline')+'</button><button class="primary" data-act="acceptExplore">'+tr('exploration.accept')+'</button></div>');
 }
  function exploreCostLabel(){
   return tr('exploration.cost',{stamina:exploreCfg.staminaCost,food:exploreCfg.foodCost||0,water:exploreCfg.waterCost||0});
  }
  function refreshExplore(){
  if(!exploring)return;
   $('exploreHint').textContent=tr('exploration.hint',{cost:exploreCostLabel()});
  $('pointMarks').querySelectorAll('button').forEach(b=>{
   let p=exploring.points[+b.dataset.point];b.hidden=p.done;
   b.classList.toggle('lowStamina',s.st<exploreCfg.staminaCost);
   b.setAttribute('aria-label',tr('exploration.markerAria',{number:+b.dataset.point+1})+(s.st<exploreCfg.staminaCost?tr('exploration.lowStaminaAria'):''));
  });
 }
 function endExplore(){
  exploring=null;$('exploreLayer').hidden=true;$('pointMarks').innerHTML='';
 }
 async function searchPoint(i){
  if(!exploring||modal||s.ended)return;
  if(night()){endExplore();log(tr('exploration.nightUnavailable'));return}
  let p=exploring.points[i];if(!p||p.done)return;
  if(s.st<exploreCfg.staminaCost){
   show('lowExplore','<h2>'+tr('exploration.lowStaminaTitle')+'</h2><p>'+tr('exploration.lowStaminaBody',{cost:exploreCfg.staminaCost,current:Math.floor(s.st)})+'</p><button class="primary" data-act="close">'+tr('common.confirm')+'</button>');return;
  }
   p.done=true;
  let searchState=rules.low(s.food)?'empty_bully':'full_bully';
  show('searching','<h2><i class="searchPulse"></i> '+tr('exploration.searchingTitle')+'</h2><div class="dialogSearchActor"><img id="searchFrame" data-state="'+searchState+'" src="assets/processed/search/'+searchState+'_01.webp" alt=""></div><p>'+tr('exploration.searchingBody',{cost:exploreCfg.staminaCost})+'</p>');
  await Promise.all([gameAudio.untilEnd('explore',exploreCfg.animationMs),new Promise(resolve=>setTimeout(resolve,exploreCfg.animationMs))]);
  if(!exploring||s.ended||modal!=='searching')return;
  actions.explore(s,exploreCfg);
  advanceNeeds(hoursToSeconds(exploreCfg.timeHours),'search');refreshExplore();
  if(s.hp<=0){endExplore();finish(false);return}
 let roll=Math.random(),danger=clamp((night()?exploreCfg.dangerNight:exploreCfg.dangerDay)*(biome().dangerRate||1),0,1-exploreCfg.emptyChance);
  if(roll<danger){log(tr('exploration.animalLog'));encounter();return}
  if(roll<danger+exploreCfg.emptyChance){
   log(tr('exploration.nothingLog'));
   show('exploreResult','<h2>'+tr('exploration.nothingTitle')+'</h2>'+avatar('disappointed')+'<p>'+tr('exploration.nothingBody')+'</p><button class="primary" data-act="exploreNext">'+tr('common.confirm')+'</button>');return;
  }
  let pool=Object.keys(goods).map(k=>[k,Math.max(0,Number(goods[k].weight?.[nodes[s.node].type])||0)]).filter(([,w])=>w>0);
  let total=pool.reduce((sum,[,w])=>sum+w,0);
  if(!total){
   log(tr('exploration.nothingLog'));
   show('exploreResult','<h2>'+tr('exploration.nothingTitle')+'</h2>'+avatar('disappointed')+'<p>'+tr('exploration.nothingShortBody')+'</p><button class="primary" data-act="exploreNext">'+tr('common.confirm')+'</button>');return;
  }
  let rollWeight=Math.random()*total,kind=pool[pool.length-1][0];
  for(const [k,w] of pool){rollWeight-=w;if(rollWeight<0){kind=k;break}}
  let qty=actions.exploreQuantity(exploreCfg.maxQuantity);
  actions.loot(s,kind,qty);log(tr('exploration.foundLog',{item:goods[kind].name,quantity:qty}));pickup(kind,qty);
 }
 function continueExplore(){
  closeModal();
  if(!exploring||exploring.points.every(p=>p.done)){endExplore();return}
  refreshExplore();
 }
 $('pointMarks').addEventListener('click',e=>{
  let b=e.target.closest('[data-point]');if(b)searchPoint(+b.dataset.point);
 });
 $('leaveExplore').onclick=()=>{if(!modal){endExplore();log(tr('exploration.leaveLog'))}};
function show(kind,html,cls='',rewardKey=''){
 if(kind==='discovery')gameAudio.effect('click',.45);
 let bottom=['rest','campMenu','campConfirm'].includes(kind)||!!campScene;
 $('overlay').classList.toggle('campOverlay',bottom);
  $('forkLayer').hidden=true;
 modal=kind;$('dialog').className='dialog '+cls;$('dialog').innerHTML=html;decorateDialog();$('overlay').classList.add('show');
 const text=v=>String(v||'').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim();
 const titleMatch=html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
 const paragraphs=[...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>|<div class="resultStat">([^<]+)<\/div>/gi)].map(match=>text(match[1]||match[2]));
 const itemTitle=[...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)][1];
 if(itemTitle)paragraphs.unshift(text(itemTitle[1]));
 const buttons=[...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)].map(match=>({
   text:text(match[2].match(/<strong>(.*?)<\/strong>/)?.[1]||match[2]),
   description:text(match[2].match(/<small>(.*?)<\/small>/)?.[1]),
   icon:match[2].match(/<span class="ico"><img[^>]+src="([^"]+)"/)?.[1],
   symbol:text(match[2].match(/<span class="ico">(.*?)<\/span>/)?.[1]),
   disabled:/\bdisabled\b/.test(match[1]),
   bag:match[1].match(/data-bag="([^"]+)"/)?.[1],
   primary:/\bprimary\b/.test(match[1]),
   action:(match[1].match(/data-act="([^"]+)"/)||[])[1]||''
 }));
 const avatarMatch=html.match(/<img[^>]+class="(?:[^"]*\s)?avatarArt(?:\s[^"]*)?"[^>]+src="([^"]+)"/i)||
   html.match(/id="searchFrame"[^>]+src="([^"]+)"/i);
 window.taibaoDialogState={kind,title:text(titleMatch?.[1]),paragraphs,buttons,avatar:avatarMatch?.[1]||'',bottom,logs:kind==='logs'?s.logs:[],openedAt:performance.now()};
 if(rewardKey)window.taibaoDialogState.reward={image:resourceImages[rewardKey],icon:goods[rewardKey].icon};
 if(html.includes('class="animalStage')){
  const animal=animals.species[currentAnimal];
  const escaping=kind==='preyResult';
  const frames=animalFrames(animal,escaping?'run':kind==='danger'?'attack':'idle');
  window.taibaoDialogState.animal={escaping,icon:animal.icon,frame:now=>{
   const key=frames[Math.floor(now/animals.runFrameMs)%frames.length];
   return ready(key)||ready(frames[0])||ready(animal.portraitKey);
  }};
 }
 update();
}
function decorateDialog(){
 let dialog=$('dialog');
 if($('overlay').classList.contains('campOverlay'))return;
 let avatarImage=dialog.querySelector('.avatarArt'),searchAvatar=dialog.querySelector('.dialogSearchActor'),heading=dialog.querySelector('h2');
 let paper=document.createElement('div');paper.className='dialogPaper';
 while(dialog.firstChild)paper.appendChild(dialog.firstChild);
 if((avatarImage||searchAvatar)&&heading){
  let stage=document.createElement('div');stage.className='dialogStage';
  let portrait=document.createElement('div');portrait.className='dialogAvatar';
  let speech=document.createElement('div');speech.className='dialogSpeech';
  if(searchAvatar)stage.append(searchAvatar,speech);
  else{portrait.appendChild(avatarImage);stage.append(portrait,speech)}
  speech.appendChild(heading);
  dialog.append(stage,paper);
 }else dialog.appendChild(paper);
}
function closeModal(){modal='';window.taibaoDialogState=null;$('overlay').classList.remove('show','campOverlay');update()}
function choice(icon,title,desc,fn,disabled=false){
 return '<button class="choice" data-act="'+fn+'" '+(disabled?'disabled':'')+'><span class="ico">'+icon+'</span><span><strong>'+title+'</strong><small>'+desc+'</small></span></button>';
}
function restMenu(low=false){
 let options=Object.entries(restTypes).map(([k,r])=>{
  let desc=tr('rest.optionDescription',{duration:r.duration,cost:costLabel(r.cost)?costLabel(r.cost)+' · ':'',stamina:r.stamina,health:r.health});
  return choice(sceneIcon(({tent:'shelter_simple',hut:'shelter_solid'})[k])||r.icon,escapeHtml(r.name),escapeHtml(desc),'rest:'+k,!hasCost(r.cost));
 }).join('');
 show('rest','<h2>⛺ '+(low?tr('rest.titleLow'):tr('rest.title'))+'</h2><p>'+(low?tr('rest.descriptionLow'):tr('rest.description'))+'</p><div class="choices">'+options+
 choice(actionIcon('bag','🎒'),tr('rest.useSupplies'),tr('rest.useSuppliesDescription'),'supplies',!consumeKeys().some(k=>s.bag[k]))+'</div>'+
 (low?'':'<div class="dialogfoot"><button data-act="close">'+tr('hud.continue')+'</button></div>'));
}
function supplyMenu(){
 let options=consumeKeys().map(k=>choice(visual(k),escapeHtml(goods[k].name)+' '+tr('common.quantity',{quantity:s.bag[k]}),escapeHtml(goods[k].description),'consume:'+k,!s.bag[k])).join('');
 show('supplies','<h2>'+actionIcon('bag','🎒')+' '+tr('rest.supplyTitle')+'</h2><p>'+tr('rest.supplyDescription')+'</p><div class="choices">'+options+'</div><div class="dialogfoot"><button data-act="backRest">'+tr('rest.backToRest')+'</button><button data-act="close">'+tr('common.close')+'</button></div>');
}
function use(kind){
 let g=goods[kind];if(!g||!s.bag[kind]||s.ended||modal==='sleep'||g.use?.type!=='consume')return;
 gameAudio.effect(['water','fruitTea'].includes(kind)?'drink':'eat');
 let before=snapshot();if(!actions.useItem(s,kind,g))return;
 let message;
 if(typeof g.onUse==='function')message=g.onUse(s,{applyEffects,clamp,log});
 log(message||g.use.message||tr('rest.usedDefault',{item:g.name}));
 resultDialog('satisfied',tr('rest.usedTitle',{item:escapeHtml(g.name)}),changes(before),campScene?'campBack':'resultOK');update();
}
function mapSvg(interactive,compact=false){
 let previous=s.route.length>1?s.from:null;
 return window.SURVIVAL_MAP_ART.render({
  nodes,columns:mapRules.neighborhood(nodes,s.node,previous,compact?1:2),
  current:s.node,previous,interactive,compact,
  canChoose:s.pos>=segmentLength-.1,escape:escapeHtml
 });
}
function mapMenu(){
 show('map','<h2>⌖ '+tr('map.title',{level:s.level})+'</h2><p>'+tr('map.currentLocation',{location:escapeHtml(nodes[s.node].name)})+'</p>'+mapSvg(true)+
 '<div class="mapLegend"><span><i style="background:#e6b958"></i>'+tr('map.legendCurrent')+'</span><span><i style="background:#c7d4a0"></i>'+tr('map.legendAvailable')+'</span><span><i style="background:#8da66b"></i>'+tr('map.legendTaken')+'</span></div>'+
 '<p>'+tr('map.help')+'</p><div class="dialogfoot"><button data-act="close">'+tr('map.close')+'</button></div>');
}
function bagMenu(){
 let owned=Object.entries(s.bag).filter(([k,qty])=>qty>0&&goods[k]);
 let cells=owned.map(([k,g])=>'<div class="item"><span class="emoji">'+visual(k)+'</span><b>'+escapeHtml(goods[k].name)+'</b><small>'+tr('common.quantity',{quantity:s.bag[k]})+'</small><br><button data-bag="'+k+'">'+tr('bag.use')+'</button></div>').join('');
 show('bag','<div class="bagHeader"><h2>'+actionIcon('bag','🎒')+' '+tr('bag.title')+'</h2>'+(campScene?'<button class="primary" data-act="campBack">'+tr('bag.returnCamp')+'</button>':'')+'</div><p>'+(owned.length?tr('bag.description'):'背包空空如也，快去探索收集物资吧！')+'</p><div class="items">'+cells+'</div>'+(campScene?'':'<div class="dialogfoot"><button data-act="close">'+tr('bag.close')+'</button></div>'));
}
function logMenu(){
 show('logs','<h2>📜 '+tr('log.title')+'</h2><p>'+tr('log.description')+'</p><div class="loglist">'+s.logs.map(([t,msg])=>'<div class="log"><time>'+t+'</time><span>'+msg+'</span></div>').join('')+'</div><div class="dialogfoot"><button data-act="close">'+tr('log.close')+'</button></div>');
}
 function pickup(kind,qty=1){
 let g=goods[kind];
  show('pickup','<h2>'+tr('pickup.title')+'</h2>'+avatar('happy')+'<div class="pickupHero">'+visual(kind)+'</div><h2>'+escapeHtml(g.name)+' '+tr('common.quantity',{quantity:qty})+'</h2><p>'+escapeHtml(g.description)+'</p><button class="primary" data-act="'+(exploring?'exploreNext':'close')+'">'+tr('common.confirm')+'</button>','',kind);
}
function fork(){
 if(s.node===levelMap.goal){finish(true);return}
 window.taibaoDialogState=null;
 modal='fork';$('overlay').classList.remove('show');
 let next=nodes[s.node].next;
 forkSigns=next.map((id,j)=>{
  let n=nodes[id],direction=next.length===1?tr('map.directionForward'):next.length===2?[tr('map.directionLeft'),tr('map.directionRight')][j]:[tr('map.directionLeft'),tr('map.directionStraight'),tr('map.directionRight')][j];
 let supply=biomes[n.type]?.supply||n.name.replace(/ \d+·\d+$/,'');
 return {id,title:tr('map.forkTitle',{direction,region:regions[n.type]}),details:tr('map.forkDetails',{risk:tr('map.risks.'+n.risk),supply})};
 });
 $('forkLayer').querySelector('.forkPrompt b').textContent=next.length===1?tr('map.forkRoad'):tr('map.forkAhead');
 $('forkLayer').querySelector('.forkPrompt small').textContent=next.length===1?tr('map.forkContinue'):tr('map.forkChoose');
 $('forkLayer').hidden=false;positionForkSigns();update();
}
$('forkSigns').addEventListener('click',e=>{
 let b=e.target.closest('[data-fork-node]');if(b&&modal==='fork')goNode(+b.dataset.forkNode);
});
function goNode(i){
 if(!nodes[s.node].next.includes(i)||s.pos<segmentLength-.1)return;
   $('forkLayer').hidden=true;
   let previous=document.createElement('canvas');previous.width=canvas.width;previous.height=canvas.height;
   previous.getContext('2d').drawImage(canvas,0,0);sceneTransition={image:previous,start:performance.now()};
 s.from=s.node;s.node=i;s.route.push(i);s.pos=0;s.dangerAt=6+Math.random()*5;spawn();log(tr('map.travelledLog',{location:nodes[i].name}));closeModal();
}
function animalFrames(animal,state='idle'){
 if(!animal)return [];
 let id=animal.portraitKey.replace(/^animal_/,'');
 let frames=Array.from({length:4},(_,i)=>id+'_'+state+'_'+String(i+1).padStart(2,'0')).filter(key=>art[key]);
 if(frames.length)return frames;
 let fallback=state==='run'?animal.runFrames:animal.fallbackFrames||animal.runFrames;
 return (fallback||[]).filter(key=>art[key]);
}
function animalVisual(animal,escaping=false,state=escaping?'run':'idle'){
 let frames=animalFrames(animal,state),key=frames[0]||animal.portraitKey;
 let image=art[key]?'<img id="animalFrame" data-animation="'+state+'" data-frame="'+key+'" src="'+art[key]+'" alt="'+escapeHtml(animal.name)+'">':
  '<span class="animalFallback" aria-label="'+escapeHtml(animal.name)+'">'+animal.icon+'</span>';
 return '<div class="animalStage '+(escaping?'escape':'')+'"><div class="animalSprite">'+image+'</div></div>';
}
function actionIcon(key,fallback){
 return artIcon('ui_'+key)||fallback;
}
function encounter(){
 currentAnimal=animalRules.pick(nodes[s.node].type);
 let animal=animals.species[currentAnimal];
 if(!animal){if(exploring)continueExplore();else closeModal();return}
 if(animal.huntable){
  show('prey','<h2>'+tr('animals.discovered',{animal:escapeHtml(animal.name)})+'</h2>'+animalVisual(animal)+
   '<p>'+tr('animals.huntDescription')+'</p><div class="choices">'+
   choice(actionIcon('attack','➜'),tr('animals.attack'),tr('animals.attackDescription',{stamina:animal.staminaCost}),'hunt',s.st<animal.staminaCost)+
   choice(actionIcon('escape','↝'),tr('common.leave'),tr('animals.noStamina'),'animalDone')+'</div>');
  return;
 }
 let options=Object.entries(balance.encounters).map(([key,r])=>{
  let health=Math.round(r.health*(animal.damageRate||1));
  let desc=(r.stamina?tr('animals.spendStamina',{stamina:r.stamina}):tr('animals.noStamina'))+' · '+(health?tr('animals.loseHealth',{health}):tr('animals.noHealth'));
  return choice(actionIcon(({dodge:'dodge',guard:'defend',escape:'escape'})[key],r.icon),r.name,desc,'encounter:'+key,key!=='escape'&&s.st<r.stamina);
 }).join('');
 show('danger','<h2>⚠ '+tr('animals.approaching',{animal:escapeHtml(animal.name)})+'</h2>'+animalVisual(animal,false,'attack')+
  '<p>'+tr('animals.dangerDescription')+'</p><div class="choices">'+options+'</div>','danger');
}
function huntAnimal(){
 let animal=animals.species[currentAnimal],result=actions.hunt(s,currentAnimal);
 if(!animal||!result)return;
 advanceNeeds(animals.huntTime,'search');
 if(s.hp<=0){endExplore();currentAnimal=null;finish(false);return}
 if(result.quantity>0){
  let key=animals.meatResource,g=goods[key];actions.loot(s,key,result.quantity);
  log(tr('animals.meatLog',{animal:animal.name,quantity:result.quantity}));
  show('preyResult','<h2>'+tr('animals.meatTitle')+'</h2>'+avatar('suprised')+
   '<div class="pickupHero">'+visual(key)+'</div><h2>'+escapeHtml(g.name)+' '+tr('common.quantity',{quantity:result.quantity})+'</h2><p>'+escapeHtml(g.description)+'</p>'+
   '<button class="primary" data-act="animalDone">'+tr('common.confirm')+'</button>','',key);
 }else{
  log(tr('animals.escapedLog',{animal:animal.name}));
  show('preyResult','<h2>'+tr('animals.escapedTitle')+'</h2>'+animalVisual(animal,true)+'<p>'+tr('animals.escapedBody',{animal:escapeHtml(animal.name)})+'</p>'+
   '<button class="primary" data-act="animalDone">'+tr('common.confirm')+'</button>');
 }
}
function finishAnimal(){
 currentAnimal=null;
 if(exploring)continueExplore();else closeModal();
}
function finish(win){
 if(win)actions.completeLevel(s,goods);
 s.ended=true;closeModal();endExplore();showEnding(win);
}
function showEnding(win){
 clearInterval(endingTimer);
 let ending=$('ending'),summary=tr('finish.summary',{time:Math.floor(s.t),health:Math.ceil(s.hp),rests:s.rest,nodes:s.route.length});
 ending.className='endingScreen '+(win?'success':'failed');
 ending.hidden=false;
 ending.setAttribute('aria-label',win?tr('finish.winTitle',{level:s.level}):tr('finish.loseTitle'));
 let fireworks=win?'<img class="endingFirework one" alt=""><img class="endingFirework two" alt=""><img class="endingFirework three" alt="">':'';
 ending.innerHTML='<img class="endingBg" src="'+art.opening_bg+'" alt="">'+fireworks+
  '<img class="endingTitle" src="assets/processed/ending/'+(win?'success':'failed')+'.webp" alt="'+escapeHtml(win?tr('finish.winTitle',{level:s.level}):tr('finish.loseTitle'))+'">'+
  '<img class="endingActor" src="assets/processed/ending/actor_'+(win?'success':'failed')+'.webp" alt="">'+
  '<img class="endingPanel" src="'+art.opening_word_banner+'" alt="">'+
  '<div class="endingCopy"><strong>'+(win?tr('finish.winBody'):tr('finish.loseBody'))+'</strong><small>'+summary+'</small></div>'+
  '<button class="endingButton" style="background-image:url(\''+art.opening_start_button+'\')" data-ending-action="'+(win?'nextLevel':'reset')+'">'+(win?tr('finish.next'):tr('finish.retry'))+'</button>';
 if(win){
  let frames=Array.from({length:8},(_,i)=>'assets/processed/ending/firework_'+String(i+1).padStart(2,'0')+'.webp'),images=[...ending.querySelectorAll('.endingFirework')],offsets=[0,3,6],start=performance.now();
  const update=()=>images.forEach((image,i)=>image.src=frames[(Math.floor((performance.now()-start)/600)+offsets[i])%frames.length]);
  update();endingTimer=setInterval(update,600);
 }
 ending.querySelector('[data-ending-action]').onclick=e=>{
  if(e.currentTarget.dataset.endingAction==='nextLevel')nextLevel();else reset();
 };
}
function handleDialogAction(a){
 if(!a)return;
 if(a.startsWith('node'))goNode(+a.slice(4));
 else if(a.startsWith('rest:'))doRest(a.slice(5));
 else if(a.startsWith('consume:'))use(a.slice(8));
 else if(a==='exploreNext')continueExplore();
 else if(a==='acceptExplore'){closeModal();$('exploreLayer').hidden=false;refreshExplore()}
 else if(a==='skipExplore'){endExplore();closeModal();log(tr('exploration.skipLog'))}
 else if(a==='dismissWarning')closeModal();
 else if(a==='warnRest')restMenu(s.st<=0);
 else if(a==='warnFood'||a==='warnWater')bagMenu();
 else if(a==='resultOK'){
  if(pendingInjury){let delta=pendingInjury;pendingInjury=null;resultDialog('injured',tr('animals.restAttack'),delta,'injuryOK')}
  else closeModal();
 }
 else if(a==='injuryOK'){currentAnimal=null;if(s.hp<=0){endExplore();finish(false)}else if(exploring)continueExplore();else closeModal()}
 else if(a==='close'){closeModal();if(s.pos>=segmentLength-.1&&!exploring)fork()}
 else if(a==='nextLevel')nextLevel();
 else if(a==='map')mapMenu();
 else if(a==='bag')bagMenu();
 else if(a==='camp')restMenu(s.st<=0);
 else if(['lightFire','cookMeat','brewTea','campSleep','campLeave','campBack','campExit','campBag'].includes(a))campAction(a);
 else if(a==='backRest')restMenu(s.st<=0);
 else if(a==='supplies')supplyMenu();
 else if(a==='hunt')huntAnimal();
 else if(a==='animalDone')finishAnimal();
 else if(a.startsWith('encounter:')){
  let key=a.slice(10),rule=balance.encounters[key];if(!rule||key!=='escape'&&s.st<rule.stamina)return;
  let before=snapshot();
  let rate=animals.species[currentAnimal]?.damageRate||1;
  actions.encounter(s,key,rate);
  log(tr('animals.encounterLog',{animal:animals.species[currentAnimal]?.name||tr('common.unknownAnimal'),choice:rule.name}));
  resultDialog('injured',key==='dodge'?tr('animals.dodgeResult'):tr('animals.encounterDone'),changes(before),'injuryOK');
 }else if(a==='start')closeModal();
 else if(a==='reset')reset();
}
window.taibaoDialogAction=handleDialogAction;
function selectBagItem(k){
  if(goods[k].use?.type==='consume'){use(k)}
  else show('material','<h2>'+visual(k)+' '+escapeHtml(goods[k].name)+'</h2><p>'+escapeHtml(goods[k].description)+'</p><div class="dialogfoot"><button data-act="bag">'+tr('bag.back')+'</button>'+(campScene?'':'<button class="primary" data-act="camp">'+tr('bag.build')+'</button>')+'</div>');
}
function handleDialogClick(e){
 let bag=e.target.closest('[data-bag]');
 if(bag)return selectBagItem(bag.dataset.bag);
 let node=e.target.closest('[data-node]');if(node){goNode(+node.dataset.node);return}
 let b=e.target.closest('[data-act]');if(!b)return;
 handleDialogAction(b.dataset.act);
}
$('dialog').addEventListener('click',handleDialogClick);
window.taibaoDialogClick=button=>handleDialogClick({target:button});
$('dialog').addEventListener('keydown',e=>{let n=e.target.closest('[data-node]');if(n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();goNode(+n.dataset.node)}});
$('mapBtn').onclick=()=>{if((!modal||modal==='fork')&&!s.ended)mapMenu()};
$('bagBtn').onclick=()=>{if(!modal&&!s.ended)bagMenu()};
$('logBtn').onclick=()=>{if(!modal)logMenu()};
$('campBtn').onclick=()=>{if(!modal&&!s.ended)restMenu(s.st<=0)};
$('pause').onclick=()=>{if(modal==='pause')closeModal();else if(!modal&&!s.ended)show('pause','<h2>Ⅱ '+tr('pause.title')+'</h2><p>'+tr('pause.body')+'</p><button class="primary" data-act="close">'+tr('pause.continue')+'</button>')};
$('reset').onclick=()=>{if(!s.ended)show('reset','<h2>'+tr('reset.title')+'</h2><p>'+tr('reset.body')+'</p><div class="dialogfoot"><button data-act="close">'+tr('common.cancel')+'</button><button class="primary" data-act="reset">'+tr('hud.reset')+'</button></div>');else reset()};
window.taibaoControls={
 selectBagItem,searchPoint,goNode,
 leaveExplore:()=>$('leaveExplore').onclick(),
 map:()=>{if((!modal||modal==='fork')&&!s.ended)mapMenu()},
 bag:()=>{if(!modal&&!s.ended)bagMenu()},
 log:()=>{if(!modal)logMenu()},
 camp:()=>{if(!modal&&!s.ended)restMenu(s.st<=0)},
 pause:()=>{if(modal==='pause')closeModal();else if(!modal&&!s.ended)show('pause','<h2>Ⅱ '+tr('pause.title')+'</h2><p>'+tr('pause.body')+'</p><button class="primary" data-act="close">'+tr('pause.continue')+'</button>')},
 reset:()=>{if(!s.ended)show('reset','<h2>'+tr('reset.title')+'</h2><p>'+tr('reset.body')+'</p><div class="dialogfoot"><button data-act="close">'+tr('common.cancel')+'</button><button class="primary" data-act="reset">'+tr('hud.reset')+'</button></div>');else reset()},
 sound:()=>{let enabled=gameAudio.toggle();$('soundToggle').textContent=enabled?'♫':'×';return enabled}
};
function update(){
 let progress=clamp((nodes[s.node].layer+s.pos/segmentLength)/levelMap.layers.length*100,0,100);if(s.ended&&s.hp>0)progress=100;
 window.taibaoState={
  hp:s.hp,st:s.st,food:s.food,water:s.water,level:s.level,
  region:regions[nodes[s.node].type],clock:(night()?'☾ '+tr('hud.night')+' ':'☀ '+tr('hud.day')+' ')+clockLabel(),
  progress:Math.floor(progress),ended:s.ended,node:s.node,bag:s.bag,modal,
  points:exploring?.points,signs:modal==='fork'?forkSigns:[],
  nodes,previous:s.from,canChoose:s.pos>=segmentLength-.1,
  nearby:mapRules.neighborhood(nodes,s.node,s.from,1)
 };
}
function tick(dt){
  if(modal||s.ended)return;
 if(s.nightNotice){
  s.nightNotice=false;
  show('nightWarning','<h2>'+tr('night.title')+'</h2><p>'+tr('night.body',{time:clockLabel()})+'</p><div class="dialogfoot"><button data-act="close">'+tr('hud.continue')+'</button><button class="primary" data-act="camp">'+tr('night.camp')+'</button></div>');return;
 }
  if(exploring||checkWarnings())return;
  if(s.st<=0){endExplore();restMenu(true);return}
 s.walk+=dt;s.boost=Math.max(0,s.boost-dt);
 advanceNeeds(dt,'walk');
 if(s.hp<=0){finish(false);return}
  s.pos=Math.min(segmentLength,s.pos+actions.travelDistance(dt,s.boost>0,night(),balance.nightMovementMultiplier));
 if(checkWarnings())return;
 if(s.pos>=segmentLength){fork();return}
  let group=objects.find(g=>!g.visited&&s.pos>=g.at);
  if(group){beginExplore(group);return}
  if(s.pos>=s.dangerAt){s.dangerAt+=8+Math.random()*4;if(Math.random()<(night()?balance.nightAttackChance:balance.dayAttackChance)*(nodes[s.node].risk==='high'?1.2:1)*(biome().dangerRate||1)){encounter();return}}
}
const canvas=$('world'),ctx=canvas.getContext('2d');
let sceneTransition=null,campTransition=null,campFocus=0;
function transitionCampView(entering){
 let snapshot=document.createElement('canvas');
 snapshot.width=canvas.width;snapshot.height=canvas.height;
 snapshot.getContext('2d').drawImage(canvas,0,0);
 campTransition={image:snapshot,start:performance.now(),entering};
}
let W=0,H=0,scale=1,ox=0,oy=0;
function resize(){
 let r=canvas.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);
 W=window.innerWidth||r.width;H=window.innerHeight||r.height;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
 ctx.setTransform(d,0,0,d,0,0);scale=clamp(H/850,.72,1.15);
 ox=W*.33;oy=H*.73;
}
if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize);resize();
function poly(points,color,stroke){
 ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}
}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function line(x,y,X,Y,c,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke()}
function pathCurve(u){return Math.sin(u*.28)*.8+Math.sin(u*.105)*1.25}
function perspective(u,v){
 let lateral=v+pathCurve(u)-pathCurve(s.pos);
 let depth=1+(u-s.pos)*.065+lateral*.018;
 let d=Math.max(.27,depth),vx=W*.86,hy=H*.28;
 return [vx+((ox-vx)+lateral*W*.115)/d,hy+((oy-hy)+lateral*H*.012)/d,scale/d,depth];
}
function project(u,v){return perspective(u,v).slice(0,2)}
function biome(){return biomes[nodes[s.node]?.type]||biomes.草甸}
function riverBounds(u){
 let center=10+Math.sin(u*.15)*1.35,half=2.8+Math.sin(u*.23+.8)*.45;
 return [center-half,center+half];
}
function inRiver(u,v,margin=0){
 if(!biome().river)return false;
 let [a,b]=riverBounds(u);return v>a-margin&&v<b+margin;
}
function swampPool(u,v){
 if(!biome().swamp||Math.abs(v)<5)return null;
 let a=Math.floor(u/12),b=Math.floor(v/12);
 if(hash(a+71,b-13)<.38)return null;
 let center=a*12+3+hash(a,b)*6,side=b*12+3+hash(b,a+2)*6;
 let ru=2.1+hash(a+9,b)*2,rv=1.4+hash(a,b+8)*1.5;
 return {u:center,v:side,ru,rv};
}
function inSwampPool(u,v){
 let p=swampPool(u,v);return p&&((u-p.u)/p.ru)**2+((v-p.v)/p.rv)**2<1.15;
}
function drawSwampPools(p){
 if(!biome().swamp)return;
 for(let u=Math.floor((p-10)/12)*12;u<p+70;u+=12)for(let v=-24;v<24;v+=12){
  let pool=swampPool(u+6,v+6);if(!pool||Math.abs(pool.v)<6)continue;
  let points=[];
  for(let j=0;j<24;j++){
   let a=j/24*Math.PI*2,r=1+Math.sin(a*3+u)*.09;
   let U=pool.u+Math.cos(a)*pool.ru*r,V=pool.v+Math.sin(a)*pool.rv*r;
   if(perspective(U,V)[3]>.3)points.push(project(U,V));
  }
  if(points.length===24){
   poly(points,'#526c59','#75805a');
   let [x,y,k]=perspective(pool.u,pool.v);
   line(x-8*k,y,x+8*k,y-2*k,'#91a588',1.4*k);
  }
 }
}
function tile(u,v){
 let corners=[[u-.51,v-.51],[u+.51,v-.51],[u+.51,v+.51],[u-.51,v+.51]];
 if(corners.some(([a,b])=>perspective(a,b)[3]<.28))return;
 let points=corners.map(([a,b])=>project(a,b));
 let [x,y,k]=perspective(u,v),river=inRiver(u,v);
 let h=hash(u,v),pal=river?['#69a6a4','#71b0aa','#75b2aa']:biome().palette;
 let color=pal[Math.floor(h*pal.length)];poly(points,color,color);
 if(river&&h>.55)line(x-8*k,y,x+6*k,y-2*k,'#acd0bd',1.4*k);
 else if(Math.abs(v)>2&&h>.67){
  line(x-3*k,y+2*k,x-5*k,y-3*k,'#718e4e',1.3*k);
  line(x-2*k,y+2*k,x+k,y-4*k,'#799b51',1.3*k);
 }
}
function roadNoise(u,seed){
 let i=Math.floor(u),f=u-i;f=f*f*(3-2*f);
 return hash(i,seed)*(1-f)+hash(i+1,seed)*f;
}
function roadWidth(u){return 1.65+Math.sin(u*.19)*.12+(roadNoise(u*.75,18)-.5)*.22}
function roadEdge(u,side){
 return roadWidth(u)+.78+(roadNoise(u*1.3,side*17)-.5)*.32;
}
function forkRoutes(){return nodes[s.node]?.next||[]}
function branchOffset(u,j){
 let n=forkRoutes().length;if(n<2)return 0;
 let t=clamp((u-segmentLength)/15,0,1);t=t*t*(3-2*t);
 let direction=-1+2*j/(n-1);
 return direction*8*t;
}
function onBranch(u,v){
 return u>=segmentLength&&forkRoutes().length>1&&forkRoutes().some((_,j)=>Math.abs(v-branchOffset(u,j))<3.5);
}
let forkSigns=[];
function positionForkSigns(){
 if(modal!=='fork')return;
 let buttons=forkSigns,n=buttons.length;if(!n)return;
 let width=Math.min(135,(W-16)/n-6),gap=width+6;
 let positions=buttons.map((b,j)=>{
  let u=segmentLength+13,v=branchOffset(u,j),[x,y]=project(u,v);
  return {b,x,y};
 });
 let xs=positions.map(p=>clamp(p.x,width/2+5,W-width/2-5));
 for(let j=1;j<n;j++)xs[j]=Math.max(xs[j],xs[j-1]+gap);
 if(xs[n-1]>W-width/2-5){xs[n-1]=W-width/2-5;for(let j=n-2;j>=0;j--)xs[j]=Math.min(xs[j],xs[j+1]-gap)}
 positions.forEach(({b,y},j)=>{
  b.width=width;b.x=xs[j];b.y=clamp(y-8,H*.29+65,H*.61);
 });
}
function roadSegment(u,step=.5){
 if(ready('ground_tile'))return;
 if(forkRoutes().length>1){if(u>=segmentLength)return;step=Math.min(step,segmentLength-u)}
 let w=roadWidth(u),w2=roadWidth(u+step);
 if(perspective(u,-w)[3]<.3||perspective(u+step,-w2)[3]<.3)return;
 const strip=(a,b,c,d,color)=>poly([project(u,a),project(u+step,c),project(u+step,d),project(u,b)],color);
 strip(-w-.22,w+.22,-w2-.22,w2+.22,'#a59c68');
 strip(-w,w,-w2,w2,'#cfaf77');
 strip(-w*.62,w*.55,-w2*.62,w2*.55,'#d8b982');
 let [x,y,k]=perspective(u+step*.4,(hash(u,7)-.5)*2);
 if(step<1&&hash(u,13)>.35){ellipse(x,y,2*k,1.1*k,'#b69865');ellipse(x+5*k,y+2*k,1.4*k,.8*k,'#e3c68d')}
}
function landscape(){
 let hy=H*.28;
 let winter=nodes[s.node].type==='雪山'||nodes[s.node].type==='雪原';
 let skyArt=ready('bg_sky'),newMountains=winter?sceneImage('winter_background'):ready('env_bg_mountain'),mountains=newMountains||ready('bg_mantains'),forest=ready('bg_trees');
 if(skyArt&&mountains){
  ctx.drawImage(skyArt,0,0,skyArt.width,skyArt.height,0,0,W,hy+H*.04);
  let ridge=biome().mountain?1.6:1;
  if(nodes[s.node].type==='雪原'){
   // 开阔雪原保留低矮地平线。
  }else if(newMountains){
   let height=H*.23*ridge;
   ctx.drawImage(mountains,0,hy+H*.03-height,W,height);
  }else{
   ctx.drawImage(mountains,0,mountains.height*.32,mountains.width,mountains.height*.68,0,hy-H*.115*ridge,W,H*(.115*ridge+.03));
  }
  if(forest&&biome().horizonTrees>.25){
   let band=forestBand(forest);
   let bandHeight=H*(.025+.05*biome().horizonTrees);
   ctx.drawImage(band,0,hy+H*.03-bandHeight,W,bandHeight);
  }
  ctx.fillStyle=biome().palette[1];ctx.fillRect(0,hy+H*.03,W,H);
  if(night()){
   ctx.fillStyle='#20345799';ctx.fillRect(0,0,W,hy+H*.03);
   ellipse(W*.75,H*.075,16*scale,16*scale,'#f5e5bb');
  }
  return;
 }
 let sky=ctx.createLinearGradient(0,0,0,hy+H*.12);
 sky.addColorStop(0,night()?'#182b50':'#8cbfc0');
 sky.addColorStop(.65,night()?'#526080':'#c9d8b6');
 sky.addColorStop(1,night()?'#8790a1':'#f0d7a1');
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 if(night()){
  ellipse(W*.72,H*.095,12*scale,12*scale,'#f4e5b9');
  for(let i=0;i<24;i++)ellipse(hash(i,2)*W,hash(i,4)*hy*.8,1,1,'#e4d9b7');
 }else{
  ellipse(W*.76,H*.095,20*scale,20*scale,'#f9dda3');
  for(let i=0;i<4;i++){
   let x=hash(i,9)*W,y=H*(.05+hash(i,3)*.12);
   ellipse(x,y,24*scale,5*scale,'#f4e7bf88');ellipse(x-7*scale,y-3*scale,12*scale,5*scale,'#f4e7bf88');
  }
 }
 let hills=night()?['#53637b','#435c66','#405c50']:['#92a996','#789579','#678653'];
 hills.forEach((c,j)=>{
  ctx.beginPath();ctx.moveTo(0,hy+H*.08);
  for(let x=0;x<=W+8;x+=8){
   let y=hy-H*(.065-j*.025)-Math.sin(x/W*8+j*2)*H*(.035-j*.006)-Math.sin(x/W*19+j)*H*.012;
   ctx.lineTo(x,y);
  }
  ctx.lineTo(W,hy+H*.12);ctx.lineTo(0,hy+H*.12);ctx.closePath();ctx.fillStyle=c;ctx.fill();
 });
 let ground=ctx.createLinearGradient(0,hy,0,H);
 ground.addColorStop(0,'#9caf76');ground.addColorStop(1,'#8eaa63');
 ctx.fillStyle=ground;ctx.fillRect(0,hy,W,H-hy);
}
let forestBandCache=null;
function forestBand(image){
 if(forestBandCache)return forestBandCache;
 let c=document.createElement('canvas');c.width=image.width;c.height=110;
 let g=c.getContext('2d');g.drawImage(image,0,image.height*.36,image.width,image.height*.5,0,0,c.width,c.height);
 g.globalCompositeOperation='destination-in';
 let fade=g.createLinearGradient(0,0,0,c.height);
 fade.addColorStop(0,'transparent');fade.addColorStop(.18,'#fff');fade.addColorStop(.84,'#fff');fade.addColorStop(1,'transparent');
 g.fillStyle=fade;g.fillRect(0,0,c.width,c.height);forestBandCache=c;return c;
}
function sceneImage(key){return window.SURVIVAL_BIOME_ART.get(key,ready)||ready(key)}
const textureCache=new Map();
function texture(key){
 if(textureCache.has(key))return textureCache.get(key);
 let im=sceneImage(key);if(!im)return null;
 let c=document.createElement('canvas');c.width=640;c.height=360;
 let g=c.getContext('2d');
 for(let x=0;x<2;x++)for(let y=0;y<2;y++){
  g.save();g.translate(x?640:0,y?360:0);g.scale(x?-1:1,y?-1:1);
  g.drawImage(im,0,0,320,180);g.restore();
 }
 textureCache.set(key,c);return c;
}
// 将世界坐标中的纹理三角形投影到屏幕，纹理随地面一起移动。
function textureTriangle(image,points,uv){
 let [[x0,y0],[x1,y1],[x2,y2]]=points,[[u0,v0],[u1,v1],[u2,v2]]=uv;
 let du1=u1-u0,dv1=v1-v0,du2=u2-u0,dv2=v2-v0,det=du1*dv2-du2*dv1;
 if(Math.abs(det)<.001)return;
 let a=((x1-x0)*dv2-(x2-x0)*dv1)/det,c=(du1*(x2-x0)-du2*(x1-x0))/det;
 let b=((y1-y0)*dv2-(y2-y0)*dv1)/det,d=(du1*(y2-y0)-du2*(y1-y0))/det;
 let cx=(x0+x1+x2)/3,cy=(y0+y1+y2)/3;
 ctx.save();ctx.beginPath();
 points.forEach(([x,y],i)=>{
  let len=Math.hypot(x-cx,y-cy)||1,xx=x+(x-cx)*.65/len,yy=y+(y-cy)*.65/len;
  if(i)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
 });
 ctx.closePath();ctx.clip();
 ctx.transform(a,b,c,d,x0-a*u0-c*v0,y0-b*u0-d*v0);
 ctx.drawImage(image,0,0);ctx.restore();
}
function textureQuad(image,world,uv=[[0,0],[640,0],[640,360],[0,360]],level=0){
 let q=world.map(([u,v])=>perspective(u,v));
 if(q.some(p=>p[3]<.3)){
  if(level>=3||q.every(p=>p[3]<.3))return;
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const split=a=>{
   let ab=mid(a[0],a[1]),bc=mid(a[1],a[2]),cd=mid(a[2],a[3]),da=mid(a[3],a[0]),m=mid(ab,cd);
   return [[a[0],ab,m,da],[ab,a[1],bc,m],[m,bc,a[2],cd],[da,m,cd,a[3]]];
  };
  let w=split(world),t=split(uv);
  for(let i=0;i<4;i++)textureQuad(image,w[i],t[i],level+1);
  return;
 }
 if(q.every(p=>p[0]<-20)||q.every(p=>p[0]>W+20)||q.every(p=>p[1]>H+20)||q.every(p=>p[1]<H*.28-20))return;
 let pts=q.map(p=>p.slice(0,2));
 textureTriangle(image,[pts[0],pts[1],pts[2]],[uv[0],uv[1],uv[2]]);
 textureTriangle(image,[pts[0],pts[2],pts[3]],[uv[0],uv[2],uv[3]]);
}
function textureGround(p){
 let profile=biome(),image=texture(profile.ground);
 ctx.save();
 for(let u=Math.floor((p-10)/8)*8;u<=p+65;u+=8)for(let v=-32;v<32;v+=8){
  ctx.globalAlpha=profile.groundOpacity*clamp((65-(u-p))/20,0,1);
  if(image)textureQuad(image,[[u,v],[u+8,v],[u+8,v+8],[u,v+8]]);
 }
 ctx.restore();
 if(profile.river){
  let river=texture('river_bank_tile');
  for(let u=Math.floor((p-10)/4)*4;u<=p+65;u+=4){
   let [a,b]=riverBounds(u),[c,d]=riverBounds(u+4);
   if(river)textureQuad(river,[[u,a],[u+4,c],[u+4,d],[u,b]]);
   else if(perspective(u,a)[3]>.3&&perspective(u+4,c)[3]>.3)
    poly([project(u,a),project(u+4,c),project(u+4,d),project(u,b)],'#75b2aa');
  }
 }
}
// 远处地面使用逐渐变大的网格，覆盖近景网格之外的可见区域。
function distantGround(p){
 let image=texture(biome().ground);if(!image)return;
 ctx.save();
 let start=Math.floor((p+32)/8)*8;
 for(let u=start;u<p+400;){
  let distance=u-p,step=distance<80?8:distance<160?16:distance<280?32:64;
  let radius=32+Math.max(0,u-p-48)*.75;
  let edge=Math.ceil(radius/step)*step;
  ctx.globalAlpha=clamp((u-start)/16,0,1);
  for(let v=-edge;v<edge;v+=step){
   // 交替翻转，避免相邻纹理出现明显接缝。
   let flip=(Math.floor(v/step)&1)!==0;
   let uv=flip?[[640,0],[0,0],[0,360],[640,360]]:[[0,0],[640,0],[640,360],[0,360]];
   textureQuad(image,[[u,v],[u+step,v],[u+step,v+step],[u,v+step]],uv);
  }
  u+=step;
 }
 ctx.restore();
}
const panoramaCache=new Map();
function panorama(){
 let key=biome().panorama,source=sceneImage(key);if(!source)return;
 let image=panoramaCache.get(key);
 if(!image){
  image=document.createElement('canvas');image.width=source.width;image.height=source.height;
  let g=image.getContext('2d');g.drawImage(source,0,0);
  g.globalCompositeOperation='destination-in';
  let fade=g.createLinearGradient(0,0,0,image.height);
  fade.addColorStop(0,'#fff');fade.addColorStop(.78,'#fff');fade.addColorStop(1,'transparent');
  g.fillStyle=fade;g.fillRect(0,0,image.width,image.height);panoramaCache.set(key,image);
 }
 let width=W*1.18,height=H*.235;
 let shift=Math.sin(s.pos*.035)*W*.035;
 ctx.drawImage(image,(W-width)/2+shift,H*.15,width,height);
}
const roadMaskCache=new Map();
function roadTexture(){
 let key=biome().road||'env_ground_tile';
 if(roadMaskCache.has(key))return roadMaskCache.get(key);
 let source=texture(key)||texture('ground_tile');if(!source)return null;
 let c=document.createElement('canvas');c.width=640;c.height=360;
 let g=c.getContext('2d');g.drawImage(source,0,0);
 let pixels=g.getImageData(0,0,640,360),data=pixels.data;
 for(let x=0;x<640;x++){
  let a=x/640*Math.PI*2;
  // 周期连续的边缘变化与地面纹理一起重复。
  let top=.23+.045*Math.sin(a*3+.5)+.025*Math.sin(a*7);
  let bottom=.23+.04*Math.sin(a*4+1.2)+.025*Math.sin(a*9);
  for(let y=0;y<360;y++){
   let v=y/359,fade=Math.min(v/top,(1-v)/bottom,1);
   fade=Math.max(0,fade);fade=fade*fade*(3-2*fade);
   data[(y*640+x)*4+3]=Math.round(255*fade);
  }
 }
 g.putImageData(pixels,0,0);roadMaskCache.set(key,c);return c;
}
function textureRoad(p){
 let image=roadTexture();if(!image)return;
 let limit=forkRoutes().length>1?segmentLength:p+180;
 ctx.save();
 for(let u=Math.floor(p-10);u<Math.min(p+180,limit);){
  let start=Math.floor(u/6)*6,step=u<p+55?1:Math.min(3,start+6-u);
  let end=Math.min(u+step,limit),tx=(u-start)/6*640,tx2=(end-start)/6*640;
  ctx.globalAlpha=.92*clamp((180-(u-s.pos))/50,0,1);
  textureQuad(image,[[u,-roadEdge(u,-1)],[end,-roadEdge(end,-1)],[end,roadEdge(end,1)],[u,roadEdge(u,1)]],[[tx,0],[tx2,0],[tx2,360],[tx,360]]);
  u=end;
 }
 ctx.restore();
}
function textureFork(p){
 let routes=forkRoutes();if(routes.length<2)return;
 let image=roadTexture();ctx.save();ctx.globalAlpha=.92;
 for(let j=0;j<routes.length;j++)for(let u=Math.max(segmentLength,Math.floor(p-10));u<p+65;u++){
  let a=branchOffset(u,j),b=branchOffset(u+1,j),l=roadEdge(u,-1),r=roadEdge(u,1);
  let world=[[u,a-l],[u+1,b-l],[u+1,b+r],[u,a+r]];
  if(image){let t=(u%6)/6*640;textureQuad(image,world,[[t,0],[t+640/6,0],[t+640/6,360],[t,360]])}
  else if(world.every(([x,y])=>perspective(x,y)[3]>.3))poly(world.map(([x,y])=>project(x,y)),'#c9ab75');
 }
 ctx.restore();
}
const treeCache=new Map();
function tree(x,y,k,variant,seed=0){
 let keys=biome().treeKeys,artKey=keys[Math.floor(hash(seed,42)*keys.length)],image=sceneImage(artKey);
 if(image){
  if(['desert_cactus','snow_tree'].includes(artKey)){
   let h=300*k,w=h*image.width/image.height;
   ctx.drawImage(image,x-w/2,y-h*.95,w,h);return;
  }
  let h=(['tree_4','tree_5'].includes(artKey)||artKey.startsWith('snow_tree_')?255:205)*k,w=h*image.width/image.height;
  ctx.drawImage(image,x-w*.5,y-h+5*k,w,h);return;
 }
 let index=Math.abs(Math.floor(seed))%3,key=(variant?'leaf':'pine')+index;
 let sprite=treeCache.get(key);
 if(!sprite){
  sprite=document.createElement('canvas');sprite.width=400;sprite.height=620;
  let brush=sprite.getContext('2d');brush.setTransform(2,0,0,2,180,560);
  paintTree(brush,0,0,1,variant,index*17);treeCache.set(key,sprite);
 }
 ctx.drawImage(sprite,x-90*k,y-280*k,200*k,310*k);
}
function paintTree(ctx,x,y,k,variant,seed=0){
 const ellipse=(x,y,rx,ry,c)=>{ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
 const line=(x,y,X,Y,c,w=1)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke()};
 const poly=(points,c)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill()};
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 // 树冠投影与树根贴合地面。
 ellipse(19,5,72,19,'#334c3640');ellipse(5,2,34,10,'#344c3655');
 poly([[-16,2],[-8,-12],[-5,-79],[7,-87],[10,-13],[22,3],[5,0],[-3,5]],'#70563a');
 poly([[1,1],[2,-77],[8,-84],[10,-13],[19,2],[6,-1]],'#51452f');
 line(-5,-12,-3,-58,'#94744b',2.5);
 if(variant){
  line(0,-54,-31,-104,'#70563a',8);line(5,-62,32,-111,'#625039',7);
  // 深色树冠在下，受光叶团叠在上方。
  ellipse(-24,-112,40,35,'#42633d');ellipse(27,-115,42,37,'#41643e');
  ellipse(-2,-151,53,42,'#507844');
  let leaves=[[-37,-128,29,29],[-18,-155,34,34],[20,-155,35,34],[40,-128,29,29],[-4,-124,40,31]];
  leaves.forEach(([a,b,rx,ry],i)=>{
   let g=ctx.createLinearGradient(a-rx,b-ry,a+rx,b+ry);
   g.addColorStop(0,i%2?'#91ad66':'#81a35c');g.addColorStop(.55,'#648b4d');g.addColorStop(1,'#4c7344');
   ellipse(a,b,rx,ry,g);
  });
  if(k>.35)for(let i=0;i<20;i++){
   let a=(hash(seed+i,21)-.5)*86,b=-132-hash(seed+i,32)*46;
   ellipse(a,b,3+hash(i,seed)*5,2.2,i%3?'#91aa6266':'#b0be7866');
  }
 }else{
  for(let j=0;j<6;j++){
   let yy=-57-j*27,ww=64-j*7,tip=yy-76;
   poly([[-ww,yy],[-ww*.56,yy-26],[0,tip],[ww*.74,yy-22],[ww,yy],[ww*.55,yy+9],[3,yy+13],[-ww*.6,yy+7]],'#355c3d');
   poly([[-ww,yy],[-ww*.56,yy-26],[0,tip],[2,yy+5],[-ww*.55,yy+4]],j%2?'#618849':'#587f46');
   poly([[0,tip],[ww*.74,yy-22],[ww,yy],[ww*.55,yy+9],[2,yy+5]],'#426d41');
   if(k>.3){
    line(-ww*.68,yy-3,-3,tip+17,'#88a55b',2.2);
    line(-ww*.5,yy+1,-ww*.2,yy-13,'#769b52',2);
   }
  }
 }
 ctx.restore();
}
function rock(x,y,k,seed=0){
 let image=biome().rockKey?sceneImage(biome().rockKey):ready('rocks_0'+(Math.abs(Math.floor(seed))%3+1));
 if(image){let h=32*k,w=h*image.width/image.height;ctx.drawImage(image,x-w*.5,y-h+3*k,w,h);return}
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 ellipse(2,2,19,7,'#46513b55');
 poly([[-18,-3],[-12,-17],[1,-23],[15,-14],[20,-3],[4,5]],'#747b69');
 poly([[-12,-17],[1,-23],[15,-14],[2,-10]],'#a4a48a');
 poly([[-18,-3],[-12,-17],[2,-10],[4,5]],'#8b917b');
 ctx.restore();
}
function wildflowers(x,y,k,seed){
 let image=ready(Math.abs(Math.floor(seed))%2?'flower':'fern');
 if(image){let h=29*k,w=h*image.width/image.height;ctx.drawImage(image,x-w*.5,y-h+3*k,w,h);return}
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 ellipse(1,1,13,4,'#46663744');
 for(let j=0;j<3;j++){
  let dx=(j-1)*8,dy=-9-hash(seed,j)*8;
  line(dx*.6,0,dx,dy,'#628147',1.6);
  line(dx*.7,-3,dx+4,-7,'#77994c',1.4);
  let c=seed%2?'#f3d48b':'#e9c3a1';
  ellipse(dx-2,dy,2.8,2.5,c);ellipse(dx+2,dy,2.8,2.5,c);
  ellipse(dx,dy-2,2.3,2.5,c);ellipse(dx,dy,1.6,1.6,'#a9773e');
 }
 ctx.restore();
}
function undergrowth(x,y,k,seed){
 let cover=biome().coverKey&&sceneImage(biome().coverKey);
 if(cover){
  if(biome().coverKey==='jungle_cover'){
   let h=26*k,w=h*cover.width/cover.height;
   ctx.drawImage(cover,x-w/2,y-h+3*k,w,h);return;
  }
  let h=140*k,w=h*cover.width/cover.height;
  ctx.drawImage(cover,x-w/2,y-h*.95,w,h);return;
 }
 let image=ready(['grass','fern','bush'][Math.abs(Math.floor(seed))%3]);
 if(image){let h=(image===artImages.bush?29:23)*k,w=h*image.width/image.height;ctx.drawImage(image,x-w*.5,y-h+3*k,w,h);return}
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 ellipse(3,2,19,6,'#3a593844');
 for(let j=0;j<7;j++){
  let dx=(j-3)*5,ht=10+hash(seed,j)*15;
  poly([[dx*.45,1],[dx-4,-ht*.65],[dx,-ht],[dx+3,-ht*.55],[dx*.55,2]],j%2?'#70964b':'#587e40');
  if(j%2)line(dx*.6,-2,dx,-ht*.7,'#9bb45f',1.2);
 }
 ctx.restore();
}
const resourceImages={};
for(const [k,g] of Object.entries(goods)){
 if(g.image){let img=new Image();img.src=g.image;resourceImages[k]=img}
}
function resource(x,y,k,kind,phase){
 let g=goods[kind],img=resourceImages[kind];
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 ellipse(0,1,17,6,'#344b3455');ctx.translate(0,-3-Math.sin(phase)*1.5);
 if(img&&img.complete&&img.naturalWidth){
  let h=g.imageHeight||28,w=h*img.naturalWidth/img.naturalHeight;
  ctx.drawImage(img,-w/2,-h,w,h);
 }else if(typeof g.draw==='function')g.draw({ctx,poly,ellipse,line,rock});
 else {ctx.font='22px system-ui';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText(g.icon||'◆',0,0)}
 ctx.restore();
}
let lastHeroFrame=null;
function preloadWalkFrames(){
 for(let i=1;i<=8;i++){
  ready('walk_'+i);
  ready('walk_empty_'+i);
 }
}
function hero(x,y,k,t,moving=false){
 let frame=(modal||exploring)&&!moving?1:1+Math.floor(t*9)%8;
 const prefix=rules.low(s.food)?'walk_empty_':'walk_';
 let image=ready(prefix+frame)||lastHeroFrame||ready(prefix+'1');
 if(image){
  lastHeroFrame=image;
  let h=70*k,w=h*image.width/image.height;
  ellipse(x+3*k,y+2*k,18*k,5*k,'#34432d55');
  ctx.drawImage(image,x-w*.5,y-h+4*k,w,h);return;
 }
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 ellipse(7,3,28,7,'#344b3448');ellipse(0,2,16,4,'#34432d66');
 let step=modal?0:Math.sin(t*9)*4;
 ctx.translate(0,modal?0:-Math.abs(Math.sin(t*9))*1.5);
 line(-7,-14,-10+step,-3,'#64492e',8);line(6,-14,9-step,-4,'#705136',8);
 ellipse(-10+step,-2,7,4,'#453927');ellipse(10-step,-3,7,4,'#513d29');
 line(13,-30,17,-18+step*.4,'#d69764',6);
 ellipse(2,-23,16+(s.food/100),15,'#9a6031');
 let coat=ctx.createLinearGradient(-13,-35,17,-13);
 coat.addColorStop(0,'#f0bb5d');coat.addColorStop(.55,'#d7953f');coat.addColorStop(1,'#a66d30');
 ellipse(1,-25,15,14,coat);
 line(-12,-30,-17,-19-step*.4,'#bb7939',7);ellipse(-17,-17-step*.4,3.5,4,'#dc9c69');
 ellipse(5,-43,12,12,'#dca171');ellipse(13,-42,3,4,'#edb181');
 ellipse(-1,-43,10,10,'#74472d');ellipse(8,-44,5,7,'#815035');
 // 从左后方看到的背包、肩带和卷毯。
 line(-10,-34,-3,-15,'#774329',3);line(3,-36,10,-19,'#774329',3);
 ctx.fillStyle='#75462a';ctx.beginPath();ctx.roundRect(-16,-34,21,21,5);ctx.fill();
 let pack=ctx.createLinearGradient(-15,-33,5,-13);
 pack.addColorStop(0,'#c98046');pack.addColorStop(1,'#925232');
 ctx.fillStyle=pack;ctx.beginPath();ctx.roundRect(-15,-33,19,18,5);ctx.fill();
 ellipse(-5,-29,9,4,'#c88850');line(-5,-29,-5,-21,'#76452c',2);
 ellipse(-5,-21,2,2,'#e5ba72');
 line(-15,-36,3,-37,'#ac8250',6);ellipse(-15,-36,3,4,'#d1a76c');
 // 草帽顶面朝向镜头，保留暖色编织纹理。
 ctx.save();ctx.translate(2,-49);ctx.rotate(-.12);
 ellipse(0,2,22,7,'#986235');ellipse(0,0,22,7,'#e2b66d');
 ellipse(1,-4,13,8,'#b97d3c');ellipse(1,-7,12,8,'#e9bd70');
 line(-10,-2,11,-2,'#a15b35',3);
 line(-14,-6,-7,-10,'#f5d48d',1.5);
 ctx.restore();
 ctx.restore();
}
function campPosition(){
 let k=scale*1.05;
 let x=ox+Math.min(W*.29,135*scale),w=Math.min(W*.40,190*scale);
 return {x,y:oy-12*scale,k,w,builderX:x-w*.48-10*scale,builderY:oy};
}
function drawCampShelter(){
 let c=campScene;if(!c)return;
 if(c.type==='open')return;
 let {x,y,k,w,builderX}=campPosition(),build=c.phase==='build';
 let duration=c.type==='solid'?3.2:2.4;
 let step=build?Math.min(c.type==='solid'?8:4,1+Math.floor(c.elapsed/duration*(c.type==='solid'?8:4))):0;
 let img=ready(build?(c.type==='solid'&&step<=4?'build_simple_'+step:'build_'+c.type+'_'+step):'camp_'+c.type);
 if(img){
  let h=w*img.height/img.width;
  ctx.drawImage(img,x-w/2,y-h+5*scale,w,h);
 }
 if(build){
  let hammer=ready('camp_hamer');
  if(hammer&&c.elapsed>.3){
   let swing=Math.sin(c.elapsed*18);
   ctx.save();ctx.translate(builderX+17*k,oy-32*k);ctx.rotate(-.5+swing*.9);
   let h=22*k,w=h*hammer.width/hammer.height;
   ctx.drawImage(hammer,-w*.35,-h,w,h);ctx.restore();
  }
 }
}
function drawCampHero(){
 let c=campScene,{x,y,k}=campPosition();
 let {builderX,builderY}=campPosition();
 if(c.phase==='build'){
  let a=clamp(c.elapsed/.3,0,1);
  hero(ox+(builderX-ox)*a,oy,k,s.t+c.elapsed,a<1);return;
 }
 let t=c.phase==='approach'?clamp(c.elapsed/1.1,0,1):1;
 let ease=t*t*(3-2*t),open=c.type==='open';
 let targetX=open?ox:x-Math.min(W*.10,37*scale),targetY=open?oy:y+8*scale;
 let startX=open?ox:builderX;
 let X=startX+(targetX-startX)*ease,Y=builderY+(targetY-builderY)*ease;
 if(c.phase==='sleeping'&&!open){X=x;Y=y-10*scale}
 if(t<.72){hero(X,Y,k,s.t,true);return}
 let frame=t<1?Math.min(4,1+Math.floor((t-.72)/.28*4)):4;
 let image=ready('seat_'+(rules.low(s.food)?'empty_bully':'full_bully')+'_'+frame);
 if(image){
  let h=70*k,w=h*image.width/image.height;
  ellipse(X,Y+2*k,19*k,5*k,'#34432d55');
  if(c.phase==='sleeping'){
   let sleep=ready('sleep_'+(rules.low(s.food)?'empty_bully':'full_bully')+'_'+(1+Math.floor(c.elapsed*3)%4))||image;
   let sw=h*sleep.width/sleep.height;ctx.drawImage(sleep,X-sw/2,Y-h+4*k,sw,h);
  }else ctx.drawImage(image,X-w/2,Y-h+4*k,w,h);
 }else hero(X,Y,k,s.t);
 if(c.fire){
  let fx=open?X+36*scale:x+22*scale,fy=open?Y:y+10*scale;
  let state=c.phase==='activity'&&c.action==='cookMeat'?'bbq':c.phase==='activity'&&c.action==='brewTea'?'cook_tea':'fire_burning';
  let fireImage=ready('camp_'+state+'_'+(1+Math.floor(performance.now()/150)%4));
  if(fireImage){
   let h=38*scale,w=h*fireImage.width/fireImage.height;
   ctx.drawImage(fireImage,fx-w/2,fy-h+4*scale,w,h);return;
  }
  ellipse(fx,fy,9*scale,4*scale,'#76543a');
  let flick=Math.sin(performance.now()/110)*2*scale;
  poly([[fx-6*scale,fy],[fx-4*scale,fy-10*scale],[fx,fy-7*scale],[fx+2*scale,fy-18*scale-flick],[fx+6*scale,fy-8*scale],[fx+6*scale,fy]],'#ee8834');
  ellipse(fx,fy-4*scale,3*scale,5*scale,'#ffd478');
  if(c.phase==='activity'&&c.action!=='lightFire'){
   line(fx-10*scale,fy-13*scale,fx+9*scale,fy-16*scale,'#825632',2*scale);
   ellipse(fx,fy-15*scale,5*scale,3*scale,c.action==='cookMeat'?'#b96342':'#b49955');
  }
 }
}
function drawAmbientEffects(camp=false){
 let now=performance.now()/1000;
 function fx(key,x,y,h,phase){
  let im=ready('fx_'+key+'_'+(1+Math.floor(now*5+phase)%4));if(!im)return;
  let w=h*im.width/im.height;ctx.drawImage(im,x-w/2,y-h,w,h);
 }
 if(!camp&&!modal&&!exploring){
  fx('dust',ox-15*scale,oy+5*scale,12*scale,0);
 }
 if(camp){
  for(let i=0;i<7;i++){
   let x=W*(.06+hash(i,81)*.88),y=H*(.44+hash(i,82)*.09);
   fx('grass_shake',x,y,13*scale,i);
  }
  if(night())for(let i=0;i<9;i++){
   let x=W*hash(i,83)+Math.sin(now*.8+i)*8,y=H*(.35+hash(i,84)*.28);
   fx('glowworm',x,y+Math.cos(now+i)*5,12*scale,i);
  }
 }else if(!modal){
  for(let cell=Math.floor((s.pos-4)/3);cell<=Math.floor((s.pos+24)/3);cell++){
   for(let side of [-1,1]){
    let u=cell*3+hash(cell,side+71)*1.8,v=side*(2.2+hash(cell,side+72)*1.7);
    let [x,y,k,d]=perspective(u,v);
    if(d<.35||x< -30||x>W+30||y>H+30)continue;
    fx('grass_shake',x,y,15*k,cell*2+side+1000);
    if(night())fx('glowworm',x,y-15*k,10*k,cell*2+side+1000);
   }
  }
 }
}
let campGroundCache=null;
function campGround(horizon){
 let profile=biome(),image=texture(profile.ground)||texture('ground_tile');
 if(!image)return;
 let key=[W,H,profile.ground].join(':');
 if(!campGroundCache||campGroundCache.key!==key||campGroundCache.source!==image){
  let c=document.createElement('canvas'),ratio=Math.min(1,1200/W,1800/H);
  c.width=Math.ceil(W*ratio);c.height=Math.ceil(H*ratio);
  let g=c.getContext('2d');g.scale(ratio,ratio);
  let end=H-horizon;
  // 根据地平线距离缩放纹理，近处保留细节，远处自然收拢。
  for(let y=horizon+1;y<H;y+=2){
   let q=(y-horizon)/end,tw=Math.max(8,W*.62*q);
   let depth=(1/q-1)*image.height*.72;
   let sy=((depth%image.height)+image.height)%image.height;
   let sh=Math.min(image.height-sy,Math.max(1,image.height*.72*2/(end*q*q)));
   let offset=W*.5-tw*.5;
   g.globalAlpha=Math.min(.96,q*12);
   for(let x=offset-Math.ceil(offset/tw)*tw;x<W;x+=tw)
    g.drawImage(image,0,sy,image.width,sh,x,y,tw+.7,2.6);
  }
  campGroundCache={key,source:image,canvas:c};
 }
 ctx.drawImage(campGroundCache.canvas,0,0,W,H);
}
// 营地采用固定机位，地平线、林缘和空地独立于行路道路。
function renderCamp(){
 ctx.clearRect(0,0,W,H);landscape();
 let horizon=H*.31;
 let ground=ctx.createLinearGradient(0,horizon,0,H);
 let palette=biome().palette;
 ground.addColorStop(0,palette[1]);ground.addColorStop(.55,palette[2]||palette[0]);ground.addColorStop(1,palette[0]);
 ctx.fillStyle=ground;ctx.fillRect(0,horizon,W,H-horizon);
 campGround(horizon);
 let trees=[];
 for(let i=0;i<38;i++){
  let x=(i/37)*W+(hash(i,14)-.5)*W*.035,y=H*(.34+hash(i,18)*.075);
  let height=H*(.16+hash(i,25)*.18);
  trees.push({x,y,h:height,seed:i});
 }
 trees.sort((a,b)=>a.y-b.y);
 for(let t of trees)tree(t.x,t.y,t.h/205,t.seed%2===0,t.seed);
 for(let i=0;i<65;i++){
  let x=hash(i,61)*W,y=H*(.405+hash(i,62)*.14);
  let k=(y/H)*scale*.42;
  if(i%5===0)rock(x,y,k*.5,i);else undergrowth(x,y,k,i);
 }
 drawAmbientEffects(true);
 ctx.save();ctx.translate(0,-H*.13);drawCampShelter();drawCampHero();ctx.restore();
 if(night()){
  ctx.fillStyle='#182b5b77';ctx.fillRect(0,0,W,H);
  if(campScene?.fire){
   let p=campPosition(),x=campScene.type==='open'?ox+36*scale:p.x+22*scale,y=(campScene.type==='open'?oy:p.y+10*scale)-H*.13;
   let glow=ctx.createRadialGradient(x,y,2,x,y,85*scale);
   glow.addColorStop(0,'#ffb94b77');glow.addColorStop(1,'#ffb94b00');
   ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  }
 }
}
function render(){
 ctx.clearRect(0,0,W,H);landscape();
 let p=Math.floor(s.pos);
 ctx.save();ctx.beginPath();ctx.rect(0,H*.28,W,H*.72);ctx.clip();
 distantGround(p);ctx.restore();
 panorama();
 ctx.save();ctx.beginPath();ctx.rect(0,H*.28,W,H*.72);ctx.clip();
 for(let u=p+65;u>=p-10;u--)for(let v=26;v>=-26;v--){
  let [x,y,k,d]=perspective(u,v);
  if(d>.3&&x>-100*k&&x<W+100*k&&y>H*.28-25&&y<H+40*k){
   ctx.globalAlpha=clamp((65-(u-p))/20,0,1);tile(u,v);
  }
 }
 ctx.globalAlpha=1;
 textureGround(p);
 drawSwampPools(p);
 for(let u=p+60;u<p+260;u+=5)roadSegment(u,5);
 for(let u=p+59.5;u>=p-10;u-=.5)roadSegment(u);
 textureRoad(p);
 textureFork(p);
 let list=[],profile=biome(),sceneSeed=s.node*73;
 for(let u=p-9;u<=p+125;u++)for(let v=-25;v<=25;v++){
  if(Math.abs(v)<3.7)continue;
  if(onBranch(u,v))continue;
  if(inRiver(u,v,.35))continue;
  if(inSwampPool(u,v))continue;
  let h=hash(u+83+sceneSeed,v-32),kind=hash(u-41,v+19+sceneSeed);
  let treeChance=Math.abs(v)>4.8?profile.trees:0;
  let shore=profile.river&&inRiver(u,v,1.4);
  let rockChance=shore?.65:profile.rocks;
  if(h>=treeChance+rockChance+profile.flowers)continue;
  let [x,y,k,d]=perspective(u+(hash(u,8)-.5)*.5,v);
  if(d<.32||x< -130*k||x>W+130*k||y<H*.28||y>H+280*k)continue;
  let distanceFade=clamp((125-(u-s.pos))/45,0,1);
  if(h<treeChance&&!shore){
   let size=k*(.78+hash(u,v+11)*.45)*profile.treeScale;
   let proximity=clamp(1-Math.abs(x-ox)/(55*size+16*scale),0,1);
   let foreground=clamp((1.12-d)*6,0,1)*clamp((y-oy+75*scale)/(35*scale),0,1);
   let opacity=1-.42*proximity*foreground;
   list.push({d,draw:()=>{ctx.save();ctx.globalAlpha=opacity*distanceFade;tree(x,y,size,kind>.45,u*31+v+sceneSeed);ctx.restore()}});
  }
  else if(h<treeChance+rockChance||shore)list.push({d,draw:()=>{ctx.save();ctx.globalAlpha=distanceFade;rock(x,y,k*(.7+hash(v,u)*.7)*(profile.mountain?1.8:1),u*31+v);ctx.restore()}});
  else list.push({d,draw:()=>{ctx.save();ctx.globalAlpha=distanceFade;wildflowers(x,y,k,u+v);ctx.restore()}});
 }
 let cluster=ready('env_bushes');
 if(cluster)for(let u=Math.floor((p-8)/3)*3;u<p+60;u+=3)for(let v=-24;v<=24;v+=3){
  if(Math.abs(v)<6||onBranch(u,v)||inRiver(u,v,1.5)||hash(u+sceneSeed,v+91)>profile.bushes*.25)continue;
  let [x,y,k,d]=perspective(u,v);
  if(d<.3||x< -90*k||x>W+90*k||y<H*.29||y>H+50*k)continue;
  list.push({d,draw:()=>{
   let h=58*k,w=h*cluster.width/cluster.height;
   ctx.drawImage(cluster,x-w/2,y-h+3*k,w,h);
  }});
 }
 for(let i=Math.floor((p-8)/.8);i*.8<p+38;i++)for(let side of [-1,1]){
  let u=i*.8;
  if(hash(i+sceneSeed,side)>profile.groundCover)continue;
  let v=side*(2.8+hash(u+7,side)*1.5),[x,y,k,d]=perspective(u,v);
  if(onBranch(u,v)||inSwampPool(u,v))continue;
  if(d<.3||x< -30||x>W+30||y<H*.28||y>H+30)continue;
  list.push({d,draw:()=>undergrowth(x,y,k*(.65+hash(i,9)*.5),i*2+side)});
 }
 // 路边细节固定在世界坐标，稀疏分布在渐变区域内。
 for(let i=Math.floor((p-9)*2);i<(p+43)*2;i++)for(let side of [-1,1]){
  let r=hash(i+137,side*23);if(r<.43)continue;
  let u=i*.5+hash(i,side+41)*.35;
  let v=side*(roadWidth(u)-.12+hash(i+9,side)*1.45);
  if(onBranch(u,v))continue;
  let [x,y,k,d]=perspective(u,v);
  if(d<.3||x< -25||x>W+25||y<H*.28||y>H+20)continue;
  let fade=clamp((43-(u-s.pos))/9,0,1);
  list.push({d,draw:()=>{
   ctx.save();ctx.globalAlpha=fade;
   if(r>.79)undergrowth(x,y,k*(.30+hash(i,5)*.18),i*3+side);
   else if(r>.61)rock(x,y,k*(.18+hash(i,8)*.14),i*3+side);
   else{
    ellipse(x,y,7*k,2.1*k,'#9d825766');
    ellipse(x-3*k,y-1*k,2*k,1*k,'#b09a6f88');
   }
   ctx.restore();
  }});
 }
  if(exploring)exploring.points.forEach(p=>{
   if(p.done)return;
   let [x,y,k,d]=perspective(p.u,p.v);
   list.push({d,draw:()=>{ellipse(x,y+2,22*k,7*k,'#dfbc6a88');undergrowth(x,y,k*1.5,p.seed)}});
  });
 if(campScene){
  list.push({d:1.05,draw:drawCampShelter});
  list.push({d:.98,draw:drawCampHero});
 }else list.push({d:1,draw:()=>hero(ox,oy,scale*1.05,s.t)});
 if((modal==='danger'||modal==='prey')&&currentAnimal){
  let animal=animals.species[currentAnimal],frames=animalFrames(animal,modal==='danger'?'attack':'idle');
  let key=frames.length?frames[Math.floor(performance.now()/animals.runFrameMs)%frames.length]:animal.portraitKey;
  let image=ready(key);
  list.push({d:1.08,draw:()=>{
   if(image){let h=54*scale,w=h*image.width/image.height;ctx.drawImage(image,W*.7-w*.5,oy-h,w,h)}
   else{ctx.font=(32*scale)+'px system-ui';ctx.textAlign='center';ctx.fillText(animal.icon,W*.7,oy-8*scale);ctx.textAlign='start'}
  }});
 }
 list.sort((a,b)=>b.d-a.d).forEach(a=>a.draw());
 drawAmbientEffects();
 ctx.restore();
 if(nodes[s.node].type==='雪原'||nodes[s.node].type==='雪山'){
  let tint=ctx.createLinearGradient(0,0,0,H*.45);
  tint.addColorStop(0,'#799fcb55');tint.addColorStop(1,'#a9c9e000');
  ctx.fillStyle=tint;ctx.fillRect(0,0,W,H*.45);
  let time=performance.now()/1000;
  for(let i=0;i<42;i++){
   let x=(hash(i,47)*W+time*(5+hash(i,5)*9))%W;
   let y=(hash(i,48)*H+time*(12+hash(i,6)*20))%H;
   ellipse(x,y,.8+hash(i,7)*1.4,.8+hash(i,7)*1.4,'#ffffffaa');
  }
 }
 if(night()){
  ctx.fillStyle='#182b5b88';ctx.fillRect(0,0,W,H);
  let g=ctx.createRadialGradient(ox,oy,10,ox,oy,130*scale);g.addColorStop(0,'#ffe59b40');g.addColorStop(1,'#ffe59b00');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 }
 let vign=ctx.createLinearGradient(0,0,0,H);vign.addColorStop(0,'#243d3029');vign.addColorStop(.35,'#243d3000');vign.addColorStop(.8,'#243d3000');vign.addColorStop(1,'#263e3b55');ctx.fillStyle=vign;ctx.fillRect(0,0,W,H);
  if(exploring)positionMarks();
  if(modal==='fork')positionForkSigns();
}
 function positionMarks(){
  let placed=[];
  exploring.points.forEach((p,i)=>{
   if(p.done)return;
  let [x,y,k]=perspective(p.u,p.v);
   let minY=Math.min(180,H*.30),maxY=Math.max(minY+55,H-230);
   let targetX=clamp(x,26,W-26),targetY=clamp(y-14*k,minY,maxY);
   let candidates=[[targetX,targetY],[targetX-56,targetY],[targetX+56,targetY],[targetX,targetY-60],[targetX,targetY+60],[targetX-56,targetY-60],[targetX+56,targetY-60]];
   let pos=candidates.map(([a,c])=>[clamp(a,26,W-26),clamp(c,minY,maxY)]).find(([a,c])=>placed.every(([px,py])=>Math.hypot(a-px,c-py)>=56))||[targetX,targetY];
   placed.push(pos);[p.x,p.y]=pos;
  });
 }
function frame(now){
 if(document.documentElement.dataset.paused==='true'){requestAnimationFrame(frame);return}
 if(document.documentElement.dataset.scene!=='detail'||!opening.hidden){
  last=0;window.renderDouyinUI?.(ctx,W,H);requestAnimationFrame(frame);return;
 }
 if(!last)last=now;let dt=Math.min(.06,(now-last)/1000);last=now;
 let searchImage=$('searchFrame');
 if(searchImage){
  let frameNumber=1+Math.floor(now/180)%4;
  let src='assets/processed/search/'+searchImage.dataset.state+'_'+String(frameNumber).padStart(2,'0')+'.webp';
  if(searchImage.getAttribute('src')!==src)searchImage.src=src;
 }
 if(campScene)tickCamp(dt);
 else if(!sceneTransition)tick(dt);
 if($('opening').hidden){
  let music=s.ended?(s.hp>0?'victory':'gameover'):campScene?.phase==='sleeping'?'sleepMusic':campScene?'camp':['danger','prey','preyResult'].includes(modal)?'danger':night()?'night':'day';
  gameAudio.update(music,!modal&&!exploring&&!s.ended);
 }
 let caption=$('campCaption');
 if(campScene){
  let c=campScene,labels={build:tr('camp.captionBuilding',{name:restTypes[c.kind].name}),approach:tr('camp.captionApproach'),menu:tr('camp.captionMenu'),sleeping:tr('camp.captionSleeping'),activity:tr('camp.captionActivity')};
  caption.hidden=c.phase==='menu';
  if(caption.textContent!==labels[c.phase])caption.textContent=labels[c.phase];
  let focused=['activity','sleeping'].includes(c.phase)||c.phase==='menu'&&['bag','material','result'].includes(modal);
  campFocus+=(Number(focused)-campFocus)*(1-Math.exp(-dt*5));
  let z=1+.55*campFocus,p=campPosition();
  let shelter=ready('camp_'+c.type),shelterH=shelter?p.w*shelter.height/shelter.width:p.w;
  let baseY=p.y-H*.13+5*scale;
  let cx=c.type==='open'?ox+18*scale:p.x-p.w*.08;
  let cy=c.type==='open'?oy-H*.13-35*scale:baseY-Math.max(shelterH,70*scale)/2;
  let tx=clamp(W*.5-cx*z,W*(1-z),0),ty=clamp(H*.5-cy*z,H*(1-z),0);
  ctx.save();ctx.translate(tx,ty);ctx.scale(z,z);renderCamp();ctx.restore();
 }else{
  campFocus=0;caption.hidden=true;render();
 }
 if(sceneTransition){
  let t=clamp((now-sceneTransition.start)/650,0,1);
  if(t>=1)sceneTransition=null;
  else{ctx.save();ctx.globalAlpha=1-t*t*(3-2*t);ctx.drawImage(sceneTransition.image,0,0,W,H);ctx.restore()}
 }
 if(campTransition){
  let t=clamp((now-campTransition.start)/800,0,1);
  if(t>=1)campTransition=null;
  else{
   let z=1+(campTransition.entering?.45:-.15)*t;
   ctx.save();ctx.globalAlpha=1-t;ctx.translate(W*.5,H*.65);ctx.scale(z,z);
   ctx.drawImage(campTransition.image,-W*.5,-H*.65,W,H);ctx.restore();
  }
 }
 uiTime+=dt;if(uiTime>.25){uiTime=0;update()}
 window.renderDouyinUI?.(ctx,W,H);
 requestAnimationFrame(frame);
}
reset();
modal='intro';
const opening=$('opening');
window.taibaoOpeningArt={background:art.opening_bg,title:art.opening_taibao_name,actor:art.opening_taibao_actor,banner:art.opening_word_banner,button:art.opening_start_button};
const introText=opening.querySelector('.introText');
const introLines=[...introText.querySelectorAll('[data-typing]')];
const introCopy=[tr('meta.introLine1'),tr('meta.introLine2')];
introLines.forEach((line,index)=>line.textContent=introCopy[index]);
const introAudioSources=['assets/processed/intro-line-1.mp3','assets/processed/intro-line-2.mp3'];
const introAudio=introAudioSources.map(src=>{let audio=new Audio(src);audio.volume=.9;return audio});
let introAnimation=0,introPlaying=false;
introText.setAttribute('aria-label',introCopy.join(' '));
introLines.forEach(line=>{line.setAttribute('aria-hidden','true')});
function finishIntroTyping(){
 cancelAnimationFrame(introAnimation);
 introLines.forEach((line,i)=>{line.textContent=introCopy[i];line.removeAttribute('data-typing-cursor')});
}
function enterGame(){
 if(opening.hidden)return;
 introPlaying=true;
 introAudio.forEach(audio=>{audio.onended=audio.onerror=null;audio.pause();audio.currentTime=0});
 finishIntroTyping();
 gameAudio.unlock();gameAudio.update('day',false);opening.hidden=true;closeModal();
 log(tr('log.night'));
}
window.skipTaibaoIntro=enterGame;
function playIntroNarration(){
 if(introPlaying)return;
 introPlaying=true;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 introLines.forEach(line=>line.textContent='');
 gameAudio.unlock();gameAudio.effect('click');
 let index=0,ended=false;
 const finish=()=>{if(ended)return;ended=true;cancelAnimationFrame(introAnimation);setTimeout(enterGame,350)};
 const typeFromAudio=audio=>{
  let characters=Array.from(introCopy[index]),cursor=introLines[index],shown=-1;
  introLines.forEach(line=>line.removeAttribute('data-typing-cursor'));
  cursor.setAttribute('data-typing-cursor','');
  const update=()=>{
   if(ended||opening.hidden)return;
   let progress=reduced?1:audio.duration?audio.currentTime/audio.duration:0;
   let count=Math.min(characters.length,Math.max(1,Math.floor(characters.length*progress)));
   if(reduced)count=characters.length;
   if(count!==shown){cursor.textContent=characters.slice(0,count).join('');shown=count}
   introAnimation=requestAnimationFrame(update);
  };
  if(reduced)cursor.textContent=introCopy[index];
  update();
 };
 const next=()=>{
  if(ended||opening.hidden)return;
  cancelAnimationFrame(introAnimation);
  if(index>=introAudio.length){finish();return}
  let audio=introAudio[index];
  audio.onended=()=>{index++;next()};
  audio.onerror=()=>finish();
  typeFromAudio(audio);
  audio.play().catch(()=>{
   if(ended||opening.hidden)return;
   cancelAnimationFrame(introAnimation);
   if(reduced){
    introLines[index].textContent=introCopy[index];
    setTimeout(()=>{index++;next()},350);
   }
   else{
    const line=introLines[index],characters=Array.from(introCopy[index]);
    let shown=0,start=performance.now(),duration=characters.length*55;
    const fallback=now=>{shown=Math.min(characters.length,Math.floor((now-start)/55));line.textContent=characters.slice(0,shown).join('');if(shown<characters.length)introAnimation=requestAnimationFrame(fallback);else{index++;next()}};
    introAnimation=requestAnimationFrame(fallback);
   }
  });
 };
 next();
}
opening.querySelector('.startGame').addEventListener('click',playIntroNarration);
window.startTaibaoRuntime=()=>{
 preloadWalkFrames();
 playIntroNarration();
};
$('soundToggle').onclick=()=>{
 let enabled=gameAudio.toggle();
 $('soundToggle').textContent=enabled?'♫':'×';
 $('soundToggle').setAttribute('aria-pressed',String(enabled));
 $('soundToggle').setAttribute('aria-label',enabled?tr('hud.mute'):tr('hud.unmute'));
};
document.addEventListener('click',e=>{
 if(e.target.closest('button')&&!e.target.closest('.startGame,[data-point]'))gameAudio.effect('click',.3);
});
requestAnimationFrame(frame);
