// 附近地图的插画、路线与地貌标记。
window.SURVIVAL_MAP_ART = (() => {
  const glyphs = {
    草甸: '<path d="M4 24Q10 12 16 22Q23 13 29 24Z" fill="#82995b"/><path d="M12 22l-3-9m4 9 4-12m5 13 3-8" stroke="#526d40" fill="none" stroke-width="2"/>',
    森林: '<path d="M10 28V17m12 11V16" stroke="#73573b" stroke-width="3"/><path d="M2 21 10 4 18 21ZM14 19 22 2 30 19Z" fill="#55794d" stroke="#405f3d" stroke-width="1.5"/>',
    河岸: '<path d="M3 12Q10 6 17 12T30 12M3 19Q10 13 17 19T30 19M5 25Q12 20 19 25T29 25" fill="none" stroke="#528b99" stroke-width="3" stroke-linecap="round"/>',
    山路: '<path d="M2 25 13 6 23 25Z" fill="#95846a"/><path d="M13 6 17 25 23 25Z" fill="#6e6457"/><path d="m17 25 7-13 7 13Z" fill="#ab9673" stroke="#75674e"/>',
    丛林: '<path d="M15 28Q19 17 16 11" fill="none" stroke="#80603c" stroke-width="4"/><path d="M16 12Q7 1 2 14Q8 9 16 12Q25 1 30 14Q24 9 16 12Q7 11 5 21Q12 15 16 12Q26 11 28 21Q21 15 16 12" fill="#50834c" stroke="#3b683c" stroke-width="1.5"/>',
    沼泽: '<path d="M2 25Q9 19 16 24T30 24" fill="none" stroke="#668f83" stroke-width="3"/><path d="M10 24 8 9m7 13 3-17m4 18 3-10" stroke="#71854b" stroke-width="2"/><path d="M8 7v5m10-8v6m7 2v5" stroke="#896440" stroke-width="4" stroke-linecap="round"/>',
    沙漠: '<path d="M2 24Q11 8 22 19Q26 15 31 21V26H2Z" fill="#d0a05a"/><path d="M5 22Q13 14 22 19" fill="none" stroke="#a9773d" stroke-width="2"/><circle cx="24" cy="8" r="4" fill="#d19b45"/>',
    雪原: '<path d="M2 23Q10 17 17 22T30 22V27H2Z" fill="#a9c4cf"/><path d="M16 3v15m-7-12 14 9m0-9-14 9" stroke="#729ba9" stroke-width="2.5" stroke-linecap="round"/>',
    雪山: '<path d="M2 26 14 4 28 26Z" fill="#819aa8"/><path d="m14 4 6 10-6-3-5 5-4 1Z" fill="#e3eef0"/><path d="m20 26 6-12 6 12Z" fill="#a6bac3"/>'
  };
  const colors={草甸:'#c7d4a0',森林:'#a8bf8b',河岸:'#a2cbd0',山路:'#c9b99c',丛林:'#91b483',沼泽:'#a7b58d',沙漠:'#e1c38a',雪原:'#d2e4e9',雪山:'#b8cbd7'};
  function layout(columns,compact){
    const w=compact?240:440,h=compact?150:Math.max(290,Math.max(...columns.map(c=>c.length))*65+48);
    const positions=new Map();
    const left=compact?30:50,right=w-left;
    columns.forEach((ids,col)=>{
      let x=columns.length===1?w/2:left+col*(right-left)/(columns.length-1);
      ids.forEach((id,i)=>{
        let y=ids.length===1?h*.49:compact?30+i*(h-60)/(ids.length-1):37+i*(h-82)/(ids.length-1);
        positions.set(id,{x,y});
      });
    });
    return {w,h,positions};
  }
  function render({nodes,columns,current,previous,interactive,compact,canChoose,escape}){
    const {w,h,positions}=layout(columns,compact);
    const prefix=compact?'mapMini':'mapFull';
    let out='<svg class="map illustratedMap '+(compact?'miniIllustrated':'fullIllustrated')+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+escape(tr('map.aria'))+'">';
    out+='<defs><linearGradient id="'+prefix+'Paper" x2="1" y2="1"><stop stop-color="#e4d9b5"/><stop offset=".55" stop-color="#cfc49f"/><stop offset="1" stop-color="#b8b28e"/></linearGradient><clipPath id="'+prefix+'Clip"><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="12"/></clipPath>';
    for(const [type,art] of Object.entries(glyphs))out+='<symbol id="'+prefix+type+'" viewBox="0 0 32 32">'+art+'</symbol>';
    out+='</defs><g clip-path="url(#'+prefix+'Clip)"><rect width="'+w+'" height="'+h+'" fill="url(#'+prefix+'Paper)"/>';
    // 等高线和地形纹理。
    for(let j=0;j<18;j++){
      let y=j*h/15-12,d='M-12 '+y;
      for(let x=0;x<=w+24;x+=12){
        let yy=y+Math.sin(x/33+j*.54)*7+Math.sin(x/69+j*.32)*11;
        d+=' L'+x+' '+yy.toFixed(1);
      }
      out+='<path d="'+d+'" fill="none" stroke="#817a59" stroke-width="'+(j%3===0?1.25:.7)+'" opacity=".28"/>';
    }
    for(let i=0;i<(compact?20:70);i++){
      let x=(i*73+17)%w,y=(i*47+13)%h;
      out+='<path d="M'+x+' '+y+'l3 -1" stroke="#776e50" opacity=".22" stroke-width="1"/>';
    }
    for(const [id,a] of positions)for(const dest of nodes[id].next){
      let b=positions.get(dest);if(!b||id===previous&&dest!==current)continue;
      let mid=(a.x+b.x)/2,d='M'+a.x+' '+a.y+' C'+mid+' '+a.y+' '+mid+' '+b.y+' '+b.x+' '+b.y;
      let taken=id===previous&&dest===current;
      out+='<path d="'+d+'" fill="none" stroke="#786b4d" stroke-width="'+(compact?6:8)+'" stroke-linecap="round" opacity=".75"/>';
      out+='<path d="'+d+'" fill="none" stroke="'+(taken?'#8da66b':'#e8d5a4')+'" stroke-width="'+(compact?3:4)+'" stroke-linecap="round" '+(taken?'':'stroke-dasharray="5 4"')+'/>';
    }
    for(const [id,p] of positions){
      const here=id===current,visited=id===previous,available=nodes[current].next.includes(id);
      const active=interactive&&available&&canChoose,type=nodes[id].type;
      const r=compact?17:21,fill=colors[type]||'#c7d4a0';
      out+='<g '+(active?'data-node="'+id+'" tabindex="0" role="button" aria-label="'+escape(tr('map.goToAria',{location:nodes[id].name}))+'"':'')+' transform="translate('+p.x+' '+p.y+')" opacity="'+(visited?.7:1)+'">';
      if(here)out+='<circle r="'+(r+5)+'" fill="#e6b958" opacity=".65"/>';
      out+='<path d="M-8 '+(r-2)+' L0 '+(r+8)+' L8 '+(r-2)+'Z" fill="'+(here?'#a06f30':'#756749')+'"/>';
      out+='<circle r="'+r+'" fill="'+fill+'" stroke="'+(here?'#946321':available?'#8e6831':'#786f54')+'" stroke-width="'+(here||available?3:2)+'"/>';
      if(here)out+='<path d="M0 -12 9 9 0 5 -9 9Z" fill="#78552b" stroke="#f5df9c" stroke-width="1.5"/>';
      else out+='<use href="#'+prefix+type+'" x="'+(-r*.75)+'" y="'+(-r*.75)+'" width="'+(r*1.5)+'" height="'+(r*1.5)+'"/>';
      if(!compact){
        let label=here?tr('map.currentNode'):nodes[id].name.replace(/ \d+·\d+$/,'');
        out+='<text class="mapLabel" x="0" y="'+(r+21)+'" text-anchor="middle">'+escape(label)+'</text>';
      }
      out+='</g>';
    }
    out+='</g><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="12" fill="none" stroke="#827454" stroke-width="2"/></svg>';
    return out;
  }
  return {render,layout,colors};
})();
