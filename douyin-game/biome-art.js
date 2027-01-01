// 新地貌的绘画素材在首次使用时生成，保存在内存中。
window.SURVIVAL_BIOME_ART = (() => {
  const cache = new Map();
  const clamp = x => Math.max(0, Math.min(255, x));
  const random = (a,b) => { let n=Math.sin(a*127.1+b*311.7+17.2)*43758.5453; return n-Math.floor(n); };
  function canvas(w,h) {
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function polygon(g,points,color) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();g.fillStyle=color;g.fill();
  }
  function stroke(g,points,color,width) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();
  }
  function ground(key) {
    const palettes={
      jungle_ground:[65,100,48],swamp_ground:[91,100,61],desert_ground:[201,160,98],
      snow_ground:[213,229,235],snowrock_ground:[179,199,208],
      desert_road:[184,139,82],snow_road:[177,196,206]
    };
    const base=palettes[key];if(!base)return null;
    const c=canvas(512,512),g=c.getContext('2d'),im=g.createImageData(512,512);
    const tau=Math.PI*2, dunes=key.startsWith('desert'), snow=key.startsWith('snow');
    for(let y=0;y<512;y++)for(let x=0;x<512;x++){
      const a=x/512*tau,b=y/512*tau;
      const broad=Math.sin(3*a+Math.sin(2*b))*Math.cos(2*b-a)*5+
        Math.cos(5*b+2*Math.sin(a))*3;
      const ripple=dunes?Math.sin(26*b+3*Math.sin(2*a)+Math.sin(3*b))*6:0;
      const grain=(random(x,y)-.5)*(snow?13:19);
      const n=broad+ripple+grain,i=(y*512+x)*4;
      im.data[i]=clamp(base[0]+n);im.data[i+1]=clamp(base[1]+n);
      im.data[i+2]=clamp(base[2]+n);im.data[i+3]=255;
    }
    g.putImageData(im,0,0);
    if(key==='swamp_ground'||key==='snowrock_ground'){
      for(let i=0;i<48;i++){
        let x=20+random(i,6)*472,y=12+random(i,7)*488;
        g.beginPath();g.ellipse(x,y,5+random(i,8)*13,2+random(i,9)*5,-.1,0,Math.PI*2);
        g.fillStyle=key==='swamp_ground'?'#394f3877':'#899fa888';g.fill();
      }
    }
    return c;
  }
  function horizon(key,ready) {
    const c=canvas(1024,320),g=c.getContext('2d'),snow=key.startsWith('snow');
    if(key==='snowmountain_panorama'){
      let source=ready('env_mountain');if(!source)return null;
      return winterImage(source);
    }
    if(key==='desert_panorama'||key==='snowfield_panorama'){
      const colors=snow?['#acbfce','#c0d2dc','#d4e2e9','#e2edf0']:
        ['#c19a65','#d2a86d','#dfb77c','#e8c58c'];
      colors.forEach((color,j)=>{
        let pts=[[0,320]];
        for(let x=0;x<=1024;x+=8){
          let y=95+j*45+Math.sin(x/(110+j*22)+j)* (15+j*3)+Math.sin(x/58+j*2)*7;
          pts.push([x,y]);
        }
        pts.push([1024,320]);polygon(g,pts,color);
      });
      for(let i=0;i<65;i++){
        let x=random(i,41)*1024,y=235+random(i,42)*78;
        stroke(g,[[x,y],[x+10+random(i,43)*35,y-2]],snow?'#ffffff55':'#a87e4933',1.5);
      }
    }else{
      let source=ready(key==='jungle_panorama'?'env_forest':'env_river');
      if(!source)return null;
      g.drawImage(source,0,0,1024,320);
      let im=g.getImageData(0,0,1024,320),d=im.data;
      for(let i=0;i<d.length;i+=4){
        d[i]=clamp(d[i]*(key==='jungle_panorama'?.76:.82));
        d[i+1]=clamp(d[i+1]*(key==='jungle_panorama'?1.07:.91));
        d[i+2]=clamp(d[i+2]*(key==='jungle_panorama'?.82:.77));
      }
      g.putImageData(im,0,0);
    }
    return c;
  }
  function winterImage(source,tree=false){
    const c=canvas(source.width,source.height),g=c.getContext('2d');
    g.drawImage(source,0,0);
    let im=g.getImageData(0,0,c.width,c.height),d=im.data;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      let i=(y*c.width+x)*4;if(!d[i+3])continue;
      let light=d[i]*.3+d[i+1]*.59+d[i+2]*.11;
      let snow=tree?Math.max(0,Math.min(1,(.82-y/c.height)*4+
        Math.sin(x*.07+y*.045)*.6+Math.sin(y*.12)*.3)):.82;
      let cool=[light*.74+35,light*.78+46,light*.82+52];
      let white=[light*.65+86,light*.62+101,light*.60+111];
      for(let j=0;j<3;j++)d[i+j]=clamp(cool[j]*(1-snow)+white[j]*snow);
    }
    g.putImageData(im,0,0);return c;
  }
  function wetForestTree(source,swamp=false){
    const c=canvas(source.width,source.height),g=c.getContext('2d');g.drawImage(source,0,0);
    let im=g.getImageData(0,0,c.width,c.height),d=im.data;
    for(let i=0;i<d.length;i+=4){
      if(!d[i+3])continue;
      d[i]=clamp(d[i]*(swamp?.78:.77));
      d[i+1]=clamp(d[i+1]*(swamp?.88:1.03));
      d[i+2]=clamp(d[i+2]*(swamp?.77:.82));
    }
    g.putImageData(im,0,0);
    if(swamp)for(let i=0;i<12;i++){
      let x=c.width*(.15+random(i,91)*.7),y=c.height*(.32+random(i,92)*.22);
      stroke(g,[[x,y],[x-2,y+c.height*.07],[x+1,y+c.height*(.10+random(i,93)*.13)]],'#66754d',Math.max(1,c.width*.007));
    }
    return c;
  }
  function leaf(g,x,y,dx,dy,width,color) {
    g.beginPath();g.moveTo(x,y);
    g.quadraticCurveTo(x+dx*.35-dy*.18,y+dy*.35-width,x+dx,y+dy);
    g.quadraticCurveTo(x+dx*.55+dy*.12,y+dy*.55+width,x,y);
    g.fillStyle=color;g.fill();
  }
  function sprite(key,ready) {
    const c=canvas(260,300),g=c.getContext('2d');
    g.translate(130,285);
    g.fillStyle='#34453544';g.beginPath();g.ellipse(10,2,74,12,0,0,Math.PI*2);g.fill();
    if(key==='jungle_tree'){
      stroke(g,[[0,0],[-8,-80],[4,-170]],'#77583a',18);
      stroke(g,[[2,-3],[-2,-80],[7,-169]],'#9d7846',6);
      for(let i=0;i<11;i++){
        let a=i*2.4,dx=Math.cos(a)*(64+random(i,3)*45),dy=-25+Math.sin(a)*32;
        leaf(g,4,-165,dx,dy,23,['#39703a','#568c42','#79a54b'][i%3]);
      }
      for(let i=0;i<5;i++)leaf(g,0,-85,Math.cos(i*2)*45,-20-i*5,14,'#4f8943');
    }else if(key==='swamp_tree'){
      stroke(g,[[0,0],[-8,-77],[4,-149]],'#64533b',20);
      stroke(g,[[-32,0],[-6,-24],[14,0]],'#62543b',8);
      stroke(g,[[-5,-80],[-48,-126]],'#66553c',8);
      for(let i=0;i<13;i++){
        let x=(random(i,2)-.5)*140,y=-145+random(i,3)*39;
        g.fillStyle=['#576c39','#697c42','#77854a'][i%3];
        g.beginPath();g.ellipse(x,y,25,18,0,0,Math.PI*2);g.fill();
        if(i%2===0)stroke(g,[[x,y+5],[x-3,y+26],[x+2,y+43]],'#75834e',2);
      }
    }else if(key==='desert_cactus'){
      g.translate(0,-4);
      stroke(g,[[0,0],[0,-157]],'#66804b',29);
      stroke(g,[[-2,-68],[-42,-68],[-42,-111]],'#66804b',19);
      stroke(g,[[2,-95],[37,-95],[37,-132]],'#66804b',17);
      stroke(g,[[-7,-5],[-7,-150]],'#8f9e5c',4);
      stroke(g,[[5,-8],[5,-151]],'#4e6a40',3);
    }else if(key==='snow_tree'){
      stroke(g,[[0,0],[0,-150]],'#695d50',12);
      for(let i=0;i<6;i++){
        let y=-32-i*26,w=65-i*8;
        polygon(g,[[-w,y],[0,y-66],[w,y],[w*.55,y+9],[0,y+4]],'#44655c');
        polygon(g,[[-w*.88,y-4],[0,y-66],[w*.82,y-5],[w*.35,y-1],[0,y-10],[-w*.5,y]],'#d9e7e9');
      }
    }else{
      if(key==='jungle_cover'){
        for(let i=0;i<9;i++)leaf(g,0,0,Math.cos(i*2.4)*67,-30-random(i,4)*53,17,['#467a38','#69a04a','#82a84d'][i%3]);
      }else if(key==='swamp_reeds'){
        for(let i=0;i<11;i++){
          let x=(random(i,1)-.5)*85,h=25+random(i,2)*56;
          stroke(g,[[x*.7,0],[x,-h]],'#758447',2);
          if(i%3===0)stroke(g,[[x,-h],[x,-h+9]],'#755632',5);
        }
      }else if(key==='desert_cover'){
        for(let i=0;i<8;i++)stroke(g,[[0,0],[(random(i,2)-.5)*65,-15-random(i,4)*24]],'#9b804d',2);
      }else{
        g.fillStyle='#d7e5ea';g.beginPath();g.ellipse(0,0,42,9,0,0,Math.PI*2);g.fill();
        for(let i=0;i<5;i++)stroke(g,[[0,0],[(random(i,3)-.5)*35,-8-random(i,4)*16]],'#82929b',2);
      }
    }
    return c;
  }
  function get(key,ready) {
    if(cache.has(key))return cache.get(key);
    let result=null;
    if(key==='jungle_tree'||key==='swamp_tree'){
      let source=ready(key==='jungle_tree'?'tree_1':'tree_6');if(!source)return null;
      result=wetForestTree(source,key==='swamp_tree');
    }else if(key==='jungle_cover'){
      let source=ready('fern');if(!source)return null;
      result=source;
    }else if(key.startsWith('snow_tree_')){
      let source=ready('tree_'+key.slice(-1));if(!source)return null;
      result=winterImage(source,true);
    }else if(key==='winter_background'){
      let source=ready('env_bg_mountain');if(!source)return null;
      result=winterImage(source);
    }else if(key==='snow_rock'){
      let source=ready('rocks_01');if(!source)return null;
      result=canvas(source.width,source.height);
      let g=result.getContext('2d');g.drawImage(source,0,0);
      let im=g.getImageData(0,0,result.width,result.height),d=im.data;
      for(let i=0;i<d.length;i+=4){
        let light=(d[i]*.3+d[i+1]*.59+d[i+2]*.11);
        d[i]=clamp(light*.72+74);d[i+1]=clamp(light*.72+86);d[i+2]=clamp(light*.72+94);
      }
      g.putImageData(im,0,0);
    }
    else if(key.endsWith('_ground')||key.endsWith('_road'))result=ground(key);
    else if(key.endsWith('_panorama'))result=horizon(key,ready);
    else if(['jungle_tree','swamp_tree','desert_cactus','snow_tree','jungle_cover','swamp_reeds','desert_cover','snow_cover'].includes(key))result=sprite(key,ready);
    if(result)cache.set(key,result);
    return result;
  }
  return {get};
})();
