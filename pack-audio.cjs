const fs=require('fs');
const path=require('path');
const tracks={
 day:'bgm/bgm_day',night:'bgm/bgm_night',camp:'bgm/bgm_camp',danger:'bgm/bgm_danger',
 sleepMusic:'bgm/bgm_sleep',victory:'bgm/bgm_victory',gameover:'bgm/bgm_gameover',
 explore:'actions/exploer',building:'camp/building',drink:'camp/drinking',eat:'camp/eat',
 fire:'camp/fire_burning',sleep:'camp/sleep',step:'foodsteps/step',click:'ui/click'
};
function mimeType(buffer){
 if(buffer.length>=12&&buffer.toString('ascii',4,8)==='ftyp')return 'audio/mp4';
 if(buffer.length>=12&&buffer.toString('ascii',0,4)==='RIFF'&&buffer.toString('ascii',8,12)==='WAVE')return 'audio/wav';
 return 'audio/mpeg';
}
let entries=Object.entries(tracks).map(([key,file])=>{
 let buffer=fs.readFileSync(path.join(__dirname,'assets/audio',file+'.mp3'));
 let src=buffer.toString('base64');
 return 'window.GAME_AUDIO_DATA['+JSON.stringify(key)+']='+JSON.stringify('data:'+mimeType(buffer)+';base64,'+src)+';\n';
});
let groups=['window.GAME_AUDIO_DATA={};\n'];
for(let entry of entries){
 if(groups[groups.length-1].length+entry.length>2200000)groups.push('');
 groups[groups.length-1]+=entry;
}
groups.forEach((s,i)=>fs.writeFileSync(path.join(__dirname,'audio-pack-'+i+'.js'),s));
console.log('Audio packs:',groups.length);
