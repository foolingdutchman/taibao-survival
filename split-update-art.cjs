const fs=require('fs'),vm=require('vm');
let w={window:{}};vm.runInNewContext(fs.readFileSync('update-art.js','utf8'),w);
let entries=Object.entries(w.window.GAME_UPDATE_ART),groups=[{}],size=0;
for(let [k,v] of entries){
 if(size+v.length>2000000&&size){groups.push({});size=0}
 groups[groups.length-1][k]=v;size+=v.length;
}
groups.forEach((g,i)=>{
 let code=i?'Object.assign(window.GAME_UPDATE_ART,'+JSON.stringify(g)+');':'window.GAME_UPDATE_ART='+JSON.stringify(g)+';';
 fs.writeFileSync(i?'update-art-'+i+'.js':'update-art.js',code);
});
console.log('Art packs:',groups.length);
