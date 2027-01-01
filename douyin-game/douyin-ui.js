(() => {
  const $ = id => document.getElementById(id);
  let hits = [];

  const roundRect = (ctx, x, y, w, h, r) => {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  };

  const image = (source) => {
    if (!source) return null;
    const value = typeof source === 'string' ? source : source.src;
    if (!value) return null;
    const key = value;
    if (!image.cache) image.cache = new Map();
    const cached = image.cache.get(key);
    if (cached) return cached.complete && cached.naturalWidth ? cached : null;
    const next = new Image();
    next.src = key;
    image.cache.set(key, next);
    return null;
  };

  const fitText = (ctx, text, x, y, width, size = 20, align = 'left') => {
    ctx.font = `650 ${size}px "Microsoft YaHei",sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    let output = String(text || '').replace(/\s+/g, ' ').trim();
    while (ctx.measureText(output).width > width && output.length > 1) {
      output = output.slice(0, -1);
    }
    if (output.length < String(text || '').replace(/\s+/g, ' ').trim().length) output += '…';
    ctx.fillText(output, x, y, width);
  };

  const wrapText = (ctx, text, width) => {
    const lines = [];
    let line = '';
    for (const char of text) {
      if (char === '\n' || (line && ctx.measureText(line + char).width > width)) {
        lines.push(line);
        line = '';
      }
      if (char !== '\n') line += char;
    }
    lines.push(line);
    return lines;
  };

  const addHit = (x, y, width, height, action, padding = 0) => hits.push({
    x: x - padding,
    y: y - padding,
    width: width + padding * 2,
    height: height + padding * 2,
    action
  });

  const drawButton = (ctx, text, x, y, width, height, action, primary = false) => {
    ctx.save();
    roundRect(ctx, x, y, width, height, 12);
    ctx.fillStyle = primary ? '#c68a43' : 'rgba(28,48,40,.86)';
    ctx.fill();
    ctx.strokeStyle = primary ? '#845426' : '#8aa06f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff8df';
    ctx.shadowColor = '#4e321e';
    ctx.shadowBlur = 2;
    fitText(ctx, text, x + width / 2, y + height / 2, width - 12, Math.min(18, height * .44), 'center');
    ctx.restore();
    addHit(x, y, width, height, action);
  };

  const drawIconButton = (ctx, icon, label, x, y, width, height, action) => {
    const img = image(icon);
    drawButton(ctx, '', x, y, width, height, action);
    ctx.save();
    if (img) {
      const size = Math.min(27, height * .44);
      ctx.drawImage(img, x + (width - size) / 2, y + 5, size, size);
    } else {
      ctx.fillStyle = '#fff8df';
      ctx.font = '22px "Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▤', x + width / 2, y + height * .31);
    }
    ctx.fillStyle = '#fff8df';
    ctx.textAlign = 'center';
    ctx.font = '11px "Microsoft YaHei",sans-serif';
    ctx.fillText(label, x + width / 2, y + height - 9, width - 6);
    ctx.restore();
  };

  const drawMap = (ctx, state, x, y, width, height, compact) => {
    const {nodes, node, previous} = state;
    const columns = compact ? state.nearby : window.SURVIVAL_MAP.neighborhood(nodes, node, previous, 2);
    const {layout, colors} = window.SURVIVAL_MAP_ART;
    const {w, h, positions} = layout(columns, compact);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / w, height / h);
    roundRect(ctx, 0, 0, w, h, 12);
    ctx.clip();
    const paper = ctx.createLinearGradient(0, 0, w, h);
    paper.addColorStop(0, '#e4d9b5');
    paper.addColorStop(.55, '#cfc49f');
    paper.addColorStop(1, '#b8b28e');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(129,122,89,.28)';
    for (let j = 0; j < 18; j++) {
      ctx.beginPath();
      ctx.moveTo(-12, j*h/15-12);
      for (let i = 0; i <= w+12; i += 12)
        ctx.lineTo(i, j*h/15-12+Math.sin(i/33+j*.54)*7+Math.sin(i/69+j*.32)*11);
      ctx.lineWidth = j%3 === 0 ? 1.25 : .7;
      ctx.stroke();
    }
    for (const [id,a] of positions) for (const dest of nodes[id].next) {
      const b = positions.get(dest);
      if (!b || (id === previous && dest !== node)) continue;
      const mid = (a.x+b.x)/2;
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.bezierCurveTo(mid,a.y,mid,b.y,b.x,b.y);
      ctx.strokeStyle = '#786b4d';
      ctx.lineWidth = compact ? 6 : 8;
      ctx.stroke();
      ctx.strokeStyle = id === previous ? '#8da66b' : '#e8d5a4';
      ctx.lineWidth /= 2;
      ctx.stroke();
    }
    for (const [id,p] of positions) {
      const here = id === node, available = nodes[node].next.includes(id);
      const r = compact ? 17 : 21;
      ctx.fillStyle = here ? '#e6b958' : colors[nodes[id].type];
      ctx.strokeStyle = here || available ? '#8e6831' : '#786f54';
      ctx.lineWidth = here || available ? 3 : 2;
      ctx.beginPath();
      ctx.arc(p.x,p.y,r,0,Math.PI*2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#493b26';
      fitText(ctx, here ? '▲' : nodes[id].type, p.x,p.y,r*1.9,15,'center');
      if (!compact) {
        fitText(ctx, here ? tr('map.currentNode') : nodes[id].name.replace(/ \d+·\d+$/,''), p.x,p.y+r+15,92,16,'center');
        if (available && state.canChoose)
          addHit(x+p.x*width/w-22,y+p.y*height/h-22,44,44,()=>window.taibaoControls.goNode(id),0);
      }
    }
    ctx.restore();
  };

  const drawOpening = (ctx, W, H, detail = false) => {
    const opening = $('opening');
    const sources = window.taibaoOpeningArt || {};
    const bg = image(sources.background);
    if (bg) ctx.drawImage(bg, 0, 0, W, H);
    else {
      ctx.fillStyle = '#82935e';
      ctx.fillRect(0, 0, W, H);
    }
    const drawNode = (source, left, top, width, height) => {
      const ready = image(source);
      if (ready) ctx.drawImage(ready, W * left, H * top, W * width, H * height);
    };
    drawNode(sources.title, .14, .04, .72, .23);
    drawNode(sources.actor, .20, .24, .72, .47);
    drawNode(sources.banner, .045, .79, .91, .17);
    const sizeText = clamp(W * .034, 11, 19);
    const lineHeight = sizeText * 1.35;
    ctx.fillStyle = '#5a3a24';
    ctx.font = `650 ${sizeText}px system-ui,"Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const lines = [...opening.querySelectorAll('.introText span')].flatMap(node => wrapText(ctx, node.textContent, W * .72));
    lines.forEach((line,i) => ctx.fillText(line, W * .13, H * .87 + (i - (lines.length - 1) / 2) * lineHeight));
    const buttonImage = image(sources.button);
    const size = W * .21;
    const safe = window.taibaoSafeArea;
    const y = Math.min(H * .97, safe?.safeArea.bottom ?? H) - size;
    let x = Math.min(W * .96, safe?.safeArea.right ?? W) - size;
    for (const rect of safe?.avoidAreas || []) {
      if (y < rect.bottom && y + size > rect.top && x < rect.right && x + size > rect.left) x = rect.left - size - 4;
    }
    if (buttonImage) ctx.drawImage(buttonImage, x, y, size, size);
    ctx.fillStyle = '#fff6e3';
    ctx.strokeStyle = '#5a3a24';
    ctx.lineWidth = 4;
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.max(17, size * .17)}px "Microsoft YaHei",sans-serif`;
    const label = detail ? '开始游戏' : '开启完整挑战';
    ctx.strokeText(label, x + size / 2, y + size / 2, size * .78);
    ctx.fillText(label, x + size / 2, y + size / 2, size * .78);
    addHit(x, y, size, size, () => {
      if (document.documentElement.dataset.scene === 'detail') window.startTaibaoRuntime?.();
      else window.dispatchEvent(new CustomEvent('douyin-detail-request'));
    });
    if (detail) {
      const width = 68, height = 44;
      const left = Math.min(W-12, safe?.safeArea.right ?? W) - width;
      let top = Math.max(12, safe?.safeArea.top ?? 0);
      for (const rect of [...(safe?.avoidAreas || [])].sort((a,b)=>a.top-b.top)) {
        if (left < rect.right && left+width > rect.left && top < rect.bottom && top+height > rect.top)
          top = rect.bottom+4;
      }
      roundRect(ctx,left,top,width,height,22);
      ctx.fillStyle='rgba(73,48,29,.8)';
      ctx.fill();
      ctx.lineWidth=1;
      ctx.strokeStyle='#f6dfac';
      ctx.stroke();
      ctx.font='650 15px system-ui,"Microsoft YaHei",sans-serif';
      ctx.fillStyle='#fff6e3';
      ctx.fillText(tr('meta.skipIntro'),left+width/2,top+height/2);
      addHit(left,top,width,height,window.skipTaibaoIntro);
    }
  };

  const drawHud = (ctx, W, H) => {
    const pad = 12;
    const top = Math.max(pad, window.taibaoSafeArea?.safeArea.top || 0);
    const state = window.taibaoState || {};
    const stats = [
      ['hp', '生命', state.hp || 0],
      ['st', '体力', state.st || 0],
      ['food', '饱腹', state.food || 0],
      ['water', '饮水', state.water || 0]
    ];
    const statW = Math.min(108, (W - 164) / 2);
    stats.forEach(([key, label, rawValue], index) => {
      const x = pad + index % 2 * (statW + 5);
      const y = top + Math.floor(index / 2) * 38;
      roundRect(ctx, x, y, statW, 33, 10);
      ctx.fillStyle = 'rgba(26,48,41,.90)';
      ctx.fill();
      ctx.strokeStyle = '#78906a';
      ctx.stroke();
      const value = Math.ceil(rawValue);
      ctx.fillStyle = '#f3f5e3';
      ctx.font = '650 14px "Microsoft YaHei",sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const icon = image(window.GAME_ART[['ui_life','ui_power','ui_full','ui_thirsty'][index]]);
      if (icon) ctx.drawImage(icon,x+4,y+3,18,18);
      ctx.fillText(label, x + 23, y + 12, Math.max(12, Math.min(28,statW-55)));
      ctx.textAlign = 'right';
      ctx.fillText(value, x + statW - 8, y + 12);
      const width = clamp(rawValue, 0, 100) * (statW - 16) / 100;
      ctx.fillStyle = { hp: '#ed8072', st: '#e6c56d', food: '#a8ce70', water: '#78c5db' }[key];
      ctx.fillRect(x + 8, y + 25, width, 4);
    });
    const region = `第 ${state.level || 1} 关 · ${state.region || '草甸小径'}`;
    roundRect(ctx, pad, top + 82, statW*2+5, 27, 13);
    ctx.fillStyle = 'rgba(28,52,43,.9)';
    ctx.fill();
    ctx.fillStyle = '#eef4dd';
    fitText(ctx, region, pad + 10, top + 96, statW*2-15, 13);

    drawMap(ctx, state, W - 112, top + 23, 100, 62, true);
    addHit(W - 112, top, 100, 85, () => window.taibaoControls.map(), 0);
    ctx.fillStyle = '#fff8df';
    ctx.textAlign = 'center';
    ctx.font = '650 12px "Microsoft YaHei",sans-serif';
    ctx.fillText('附近地图', W - 62, top + 13, 90);
    roundRect(ctx, W - 140, top + 92, 84, 34, 10);
    ctx.fillStyle = 'rgba(28,52,43,.92)';
    ctx.fill();
    ctx.fillStyle = '#eef4dd';
    ctx.fillText(state.clock, W - 98, top + 109, 78);
    drawIconButton(ctx, window.GAME_ART.ui_note, '日志', W - 52, top + 92, 40, 50, () => window.taibaoControls.log());
    if (!state.modal) {
      const controls = window.taibaoControls;
      drawButton(ctx, $('soundToggle').textContent, 12, H - 112, 34, 34, controls.sound);
      drawButton(ctx, 'Ⅱ', 51, H - 112, 34, 34, controls.pause);
      drawButton(ctx, '↻', 90, H - 112, 34, 34, controls.reset);
      drawIconButton(ctx, window.GAME_ART.ui_bag, tr('hud.bag'), pad, H - 68, 54, 54, controls.bag);
      drawIconButton(ctx, window.GAME_ART.ui_shelter, tr('hud.camp'), W - pad - 54, H - 68, 54, 54, controls.camp);
      roundRect(ctx, 100, H - 62, W - 200, 45, 10);
      ctx.fillStyle = 'rgba(28,52,43,.86)';
      ctx.fill();
      ctx.fillStyle = '#eef4dc';
      ctx.font = '14px "Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`行程 · ${state.progress || 0}%`, W / 2, H - 45);
      ctx.fillStyle = '#263e2d';
      ctx.fillRect(108, H - 30, W - 216, 4);
      ctx.fillStyle = '#d6e696';
      const progress = clamp(state.progress || 0, 0, 100);
      ctx.fillRect(108, H - 30, (W - 216) * progress / 100, 4);
    }
  };

  const drawJourney = (ctx,W,H) => {
    const {points,signs,modal} = window.taibaoState;
    const controls = window.taibaoControls;
    if (points && !modal) {
      points.forEach((point,i) => {
        if (!point.done && Number.isFinite(point.x))
          drawButton(ctx,'?',point.x-22,point.y-48,44,48,()=>controls.searchPoint(i));
      });
      roundRect(ctx,12,H-184,W-24,62,12);
      ctx.fillStyle = 'rgba(28,52,43,.92)';
      ctx.fill();
      ctx.fillStyle = '#fff8df';
      fitText(ctx,tr('hud.discoveredPlaces'),22,H-165,W-130,15);
      fitText(ctx,$('exploreHint').textContent,22,H-141,W-130,11);
      drawButton(ctx,tr('hud.continue'),W-104,H-176,84,46,controls.leaveExplore,true);
    }
    for (const sign of signs) {
      const x = sign.x-sign.width/2;
      drawButton(ctx,'',x,sign.y-64,sign.width,64,()=>controls.goNode(sign.id));
      ctx.fillStyle = '#fff8df';
      fitText(ctx,sign.title,sign.x,sign.y-44,sign.width-8,14,'center');
      fitText(ctx,sign.details,sign.x,sign.y-20,sign.width-8,11,'center');
    }
    if (signs.length) {
      ctx.fillStyle = '#fff8df';
      fitText(ctx,$('forkLayer').querySelector('.forkPrompt small').textContent,W/2,H-95,W-40,16,'center');
    }
  };

  const drawCampDialog = (ctx, W, H, state) => {
    const board = image('assets/processed/dialogs/bottom-board.webp');
    const width = Math.min(W - 12, 620);
    const left = (W - width) / 2;
    const inner = width * .84;
    const start = left + width * .08;
    const options = state.buttons.filter(b => b.description || b.bag);
    const footer = state.buttons.filter(b => !b.description && !b.bag);
    const bag = state.kind === 'bag';
    const progress = clamp((performance.now() - state.openedAt) / 360, 0, 1);
    const offset = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : W * 1.05 * (1-progress)**3;
    ctx.save();
    ctx.translate(offset, 0);
    if (board) {
      const x = left - width * .01, w = width * 1.02;
      const sw = board.naturalWidth, sh = board.naturalHeight;
      ctx.drawImage(board,0,0,290,sh,x,H-106,44,102);
      ctx.drawImage(board,290,0,sw-580,sh,x+44,H-106,w-88,102);
      ctx.drawImage(board,sw-290,0,290,sh,x+w-44,H-106,44,102);
    }
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    let y = H - 120;
    const button = (b,x,top,w,h) => {
      roundRect(ctx,x,top,w,h,10);
      ctx.fillStyle='#a96f32';
      ctx.strokeStyle='#68401e';
      ctx.lineWidth=1;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle='#fff6e3';
      ctx.font=`${bag?12:16}px system-ui,"Microsoft YaHei",sans-serif`;
      ctx.fillText(b.text,x+w/2,top+h/2);
      addHit(x+offset,top,w,h,()=>window.taibaoDialogAction(b.action));
    };
    if (footer.length && !bag) {
      let right = start + inner;
      for (const b of footer.slice().reverse()) {
        ctx.font='16px system-ui,"Microsoft YaHei",sans-serif';
        const w = Math.min((inner+10)/footer.length-10,ctx.measureText(b.text).width+32);
        button(b,right-w,y-44,w,44);
        right -= w+10;
      }
      y -= 56;
    }
    ctx.shadowColor='#5a3a24';
    ctx.shadowOffsetY=1;
    ctx.shadowBlur=2;
    if (options.length) {
      const gap = bag ? 6 : 5;
      const columns = bag ? Math.max(1,Math.floor((inner+gap)/74)) : options.length;
      const cell = (inner+gap)/columns-gap;
      const rows = Math.ceil(options.length/columns);
      const choices = options.map(b=>{
        const item = b.bag && window.SURVIVAL_RESOURCES[b.bag];
        ctx.font='bold 14px system-ui,"Microsoft YaHei",sans-serif';
        const title = wrapText(ctx,item ? item.name : b.text,cell-6);
        ctx.font='10px system-ui,"Microsoft YaHei",sans-serif';
        const desc = wrapText(ctx,item ? `×${window.taibaoState.bag[b.bag]} ${b.text}` : b.description,cell-6);
        return {b,title,desc,icon:image(item ? item.image : b.icon),height:35+2+title.length*18+4+desc.length*13};
      });
      const rowH = Math.max(...choices.map(c=>c.height))+14;
      y -= rows*rowH+5;
      choices.forEach(({b,title,desc,icon,height},i)=>{
        const x = start+(i%columns)*(cell+gap), top = y+Math.floor(i/columns)*rowH;
        const cx = x+cell/2;
        let cy = top+(rowH-height)/2;
        ctx.save();
        if (b.disabled) ctx.globalAlpha=.42;
        ctx.fillStyle='#fff6e3';
        if (icon) ctx.drawImage(icon,cx-17.5,cy,35,35);
        else if (b.symbol) {
          ctx.font='21px system-ui,sans-serif';
          ctx.fillText(b.symbol,cx,cy+17.5);
        }
        cy += 37;
        ctx.font='bold 14px system-ui,"Microsoft YaHei",sans-serif';
        for (const line of title) {ctx.fillText(line,cx,cy+9);cy+=18}
        cy+=4;
        ctx.fillStyle='#fff0ce';
        ctx.font='10px system-ui,"Microsoft YaHei",sans-serif';
        for (const line of desc) {ctx.fillText(line,cx,cy+6.5);cy+=13}
        ctx.restore();
        if (!b.disabled) addHit(x+offset,top,cell,rowH,()=>b.bag ? window.taibaoControls.selectBagItem(b.bag) : window.taibaoDialogAction(b.action));
      });
    }
    const textX = left+width*.07;
    ctx.textAlign='left';
    ctx.fillStyle='#fff6e3';
    ctx.strokeStyle='#5a3a24';
    ctx.lineWidth=2;
    ctx.lineJoin='round';
    const drawLines = (text,lineHeight,maxWidth) => {
      const lines=wrapText(ctx,text,maxWidth);
      y-=lines.length*lineHeight;
      lines.forEach((line,i)=>{
        const cy=y+(i+.5)*lineHeight;
        ctx.strokeText(line,textX,cy);
        ctx.fillText(line,textX,cy);
      });
    };
    ctx.font='13px system-ui,"Microsoft YaHei",sans-serif';
    for (const line of state.paragraphs.slice().reverse()) {
      y-=8;
      drawLines(line,13*1.45,width*.86);
    }
    y-=6;
    ctx.font='bold 18px system-ui,"Microsoft YaHei",sans-serif';
    drawLines(state.title,24,width*.86-(bag?90:0));
    if (bag && footer.length) {
      ctx.textAlign='center';
      button(footer[0],start+inner-84,y-4,84,32);
    }
    ctx.restore();
  };

  const drawAnimalDialog = (ctx, W, H, state) => {
    const {animal, buttons, title, paragraphs, openedAt} = state;
    const small = W <= 420;
    const w = Math.min(500, W - 28);
    const x = (W - w) / 2;
    const inset = small ? 53 : 64;
    const content = w - inset * 2;
    const left = x + inset;
    const font = 'system-ui,"Microsoft YaHei",sans-serif';
    ctx.save();
    ctx.fillStyle = 'rgba(19,36,30,.79)';
    ctx.fillRect(0,0,W,window.innerHeight);
    ctx.font = `14px ${font}`;
    const body = paragraphs.flatMap(p => wrapText(ctx,p,content));
    const options = buttons.map(b => {
      ctx.font = `12px ${font}`;
      const lines = b.description ? wrapText(ctx,b.description,content-75) : [];
      return {b,lines,height:lines.length ? 47+lines.length*16 : 44};
    });
    const buttonHeight = options.reduce((sum,o)=>sum+o.height+8,-8);
    const fixed = (small ? 65+53 : 73+62) + 28+16+body.length*22+14+buttonHeight;
    const stageHeight = clamp(H-28-fixed,64,132);
    const h = fixed+stageHeight;
    const top = (H-h)/2;
    const paper = image('assets/processed/dialogs/parchment.webp');
    if (paper) {
      // Match the original border-image slices without stretching the corners.
      const bx = small ? 29 : 34, by = small ? 27 : 31;
      const sx = [0,220,paper.naturalWidth-220,paper.naturalWidth];
      const sy = [0,190,paper.naturalHeight-190,paper.naturalHeight];
      const dx = [x,x+bx,x+w-bx,x+w], dy = [top,top+by,top+h-by,top+h];
      for (let i=0;i<3;i++) for (let j=0;j<3;j++) {
        ctx.drawImage(paper,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],
          dx[i],dy[j],dx[i+1]-dx[i],dy[j+1]-dy[j]);
      }
    } else {
      ctx.fillStyle='#e8d09e';
      ctx.fillRect(x,top,w,h);
    }
    let y = top + (small ? 65 : 73);
    ctx.textBaseline='middle';
    ctx.textAlign='left';
    ctx.fillStyle='#5a3a24';
    ctx.font=`bold 21px ${font}`;
    ctx.fillText(title,left,y+14);
    y+=36;
    ctx.save();
    roundRect(ctx,left,y,content,stageHeight,12);
    ctx.clip();
    ctx.translate(W/2,y+stageHeight/2);
    ctx.save();
    ctx.scale(content/2,stageHeight/2);
    const shade=ctx.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'rgba(73,96,68,.4)');
    shade.addColorStop(1,'rgba(73,96,68,0)');
    ctx.fillStyle=shade;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
    const now=performance.now(), sprite=animal.frame(now);
    if (animal.escaping && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const t=((now-openedAt)%1250)/1250;
      const zoom=1-.45*t*t;
      ctx.translate(content*(-.25+1.9*t*t),0);
      ctx.scale(zoom,zoom);
      ctx.globalAlpha=Math.min(1,4*(1-t));
    }
    if (sprite) {
      const scale=Math.min(content*.85/sprite.naturalWidth,(stageHeight-12)/sprite.naturalHeight);
      const sw=sprite.naturalWidth*scale, sh=sprite.naturalHeight*scale;
      ctx.drawImage(sprite,-sw/2,-sh/2,sw,sh);
    } else {
      ctx.font=`64px ${font}`;
      ctx.textAlign='center';
      ctx.fillText(animal.icon,0,0);
    }
    ctx.restore();
    y+=stageHeight+8;
    ctx.font=`14px ${font}`;
    ctx.fillStyle='#674932';
    for (const line of body) {ctx.fillText(line,left,y+11);y+=22}
    y+=14;
    for (const {b,lines,height} of options) {
      const width=lines.length ? content : Math.min(content,100);
      ctx.save();
      if (b.disabled) ctx.globalAlpha=.42;
      roundRect(ctx,left,y,width,height,10);
      ctx.fillStyle=b.primary?'#c68a43':'rgba(246,232,200,.87)';
      ctx.strokeStyle=b.primary?'#8b5d2c':'#9c764c';
      ctx.lineWidth=1;
      ctx.fill();
      ctx.stroke();
      const icon=image(b.icon);
      if (icon) ctx.drawImage(icon,left+13,y+height/2-17.5,35,35);
      else if (b.symbol) {
        ctx.font=`23px ${font}`;
        ctx.fillText(b.symbol,left+13,y+height/2);
      }
      ctx.fillStyle=b.primary?'#fff8df':'#5a3a24';
      ctx.font=`bold 16px ${font}`;
      if (lines.length) {
        ctx.fillText(b.text,left+60,y+22);
        ctx.fillStyle='#765b3d';
        ctx.font=`12px ${font}`;
        lines.forEach((line,i)=>ctx.fillText(line,left+60,y+43+i*16));
      } else {
        ctx.textAlign='center';
        ctx.fillText(b.text,left+width/2,y+height/2);
      }
      ctx.restore();
      if (!b.disabled) addHit(left,y,width,height,()=>window.taibaoDialogAction(b.action));
      y+=height+8;
    }
    ctx.restore();
  };

  const drawDialog = (ctx, W, H) => {
    const state = window.taibaoDialogState;
    if (!state || state.kind !== window.taibaoState.modal) return;
    hits = [];
    if (state.bottom) return drawCampDialog(ctx,W,H,state);
    if (state.animal) return drawAnimalDialog(ctx,W,H,state);
    const {title,buttons:buttonStates} = state;
    const body = state.paragraphs.join('\n');
    const items = buttonStates.filter(b=>b.bag || b.description);
    if (items.length || ['bag','map','logs'].includes(state.kind)) {
      const footer = buttonStates.filter(b=>!items.includes(b));
      const columns = state.kind==='bag' ? 3 : 1;
      const rows = Math.ceil(items.length/columns);
      const middle = state.kind==='map' ? Math.min(H*.48,W*.74) : state.kind==='logs' ? H*.42 : Math.min(H*.54,rows*(columns===3?86:60));
      const height = middle+94+(footer.length?60:0);
      const y = (H-height)/2;
      const paper = image('assets/processed/dialogs/parchment.webp');
      if (paper) ctx.drawImage(paper,4,y,W-8,height);
      else {ctx.fillStyle='#e8d09e';ctx.fillRect(12,y,W-24,height)}
      ctx.fillStyle='#55341d';
      fitText(ctx,title,W/2,y+30,W-72,18,'center');
      fitText(ctx,state.paragraphs[0],W/2,y+55,W-68,12,'center');
      if (state.kind==='map') drawMap(ctx,window.taibaoState,32,y+70,W-64,middle,false);
      if (state.kind==='logs') state.logs.slice(0,Math.floor(middle/26)).forEach(([time,msg],i)=>{
        fitText(ctx,`${time}  ${msg}`,34,y+86+i*26,W-68,13);
      });
      items.forEach((b,i)=>{
        const width=(W-60)/columns, h=middle/rows;
        const x=30+(i%columns)*width, top=y+70+Math.floor(i/columns)*h;
        ctx.save();
        if (b.disabled) ctx.globalAlpha=.48;
        drawButton(ctx,'',x+2,top+2,width-4,h-4,()=>{
          if (b.bag) window.taibaoControls.selectBagItem(b.bag);
          else window.taibaoDialogAction(b.action);
        });
        if (b.disabled) hits.pop();
        ctx.fillStyle='#fff8df';
        if (b.bag) {
          const item=window.SURVIVAL_RESOURCES[b.bag], icon=image(item.image);
          const size=Math.min(32,h*.36);
          if (icon) ctx.drawImage(icon,x+(width-size)/2,top+5,size,size);
          fitText(ctx,`${item.name} ×${window.taibaoState.bag[b.bag]}`,x+width/2,top+h*.59,width-10,12,'center');
          fitText(ctx,b.text,x+width/2,top+h*.81,width-10,11,'center');
        } else {
          fitText(ctx,b.text,x+width/2,top+h*.33,width-16,14,'center');
          fitText(ctx,b.description,x+width/2,top+h*.69,width-16,11,'center');
        }
        ctx.restore();
      });
      footer.forEach((b,i)=>{
        const width=(W-64)/footer.length;
        drawButton(ctx,b.text,34+i*width,y+height-66,width-4,42,()=>window.taibaoDialogAction(b.action),b.primary);
      });
      return;
    }
    const panel = image('assets/processed/dialogs/parchment.webp');
    const bubble = image('assets/processed/dialogs/speech.webp');
    const panelW = Math.min(W - 44, 520);
    ctx.font = `14px system-ui,"Microsoft YaHei",sans-serif`;
    const description = state.reward ? wrapText(ctx,state.paragraphs.slice(1).join('\n'),panelW-76) : [];
    const iconSize = Math.min(84,H*.115);
    const panelH = state.reward ? iconSize+176+description.length*21 : Math.min(260, H * .3);
    const panelX = (W - panelW) / 2;
    const panelY = state.reward ? (H-panelH+130)/2 : H * .53;
    if (panel) ctx.drawImage(panel, panelX, panelY, panelW, panelH);
    else {
      roundRect(ctx, panelX, panelY, panelW, panelH, 18);
      ctx.fillStyle = '#e8d09e';
      ctx.fill();
    }
    const avatarImage = image($('searchFrame') || state.avatar);
    if (avatarImage) ctx.drawImage(avatarImage, panelX, panelY - 130, 118, 150);
    if (bubble) ctx.drawImage(bubble, panelX + 104, panelY - 105, panelW - 104, 105);
    ctx.fillStyle = '#5a3a24';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `750 ${Math.max(18, W * .034)}px "Microsoft YaHei",sans-serif`;
    ctx.fillText(title, panelX + 104 + (panelW - 104) / 2, panelY - 54, panelW - 130);
    if (state.reward) {
      const {image: icon, icon: symbol} = state.reward;
      const cy = panelY+50+iconSize/2;
      roundRect(ctx,panelX+38,panelY+32,panelW-76,iconSize+36,16);
      ctx.fillStyle='rgba(236,214,169,.67)';
      ctx.strokeStyle='#b18b55';
      ctx.lineWidth=1;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle='#5a3a24';
      if (icon?.complete && icon.naturalWidth) {
        const ratio=iconSize/Math.max(icon.naturalWidth,icon.naturalHeight);
        const w=icon.naturalWidth*ratio, h=icon.naturalHeight*ratio;
        ctx.drawImage(icon,W/2-w/2,cy-h/2,w,h);
      } else {
        ctx.font=`${iconSize*.67}px system-ui,sans-serif`;
        ctx.fillText(symbol,W/2,cy);
      }
      ctx.font='bold 21px system-ui,"Microsoft YaHei",sans-serif';
      ctx.fillText(state.paragraphs[0],W/2,panelY+iconSize+90);
      ctx.font='14px system-ui,"Microsoft YaHei",sans-serif';
      ctx.textAlign='left';
      description.forEach((line,i)=>ctx.fillText(line,panelX+38,panelY+iconSize+117+i*21));
    } else {
      ctx.font = `600 ${Math.max(13, W * .027)}px "Microsoft YaHei",sans-serif`;
      ctx.textAlign = 'left';
      const lines = body.split(/\n/).flatMap(line => line.match(/.{1,24}/g) || [line]).slice(0, 4);
      lines.forEach((line, index) => ctx.fillText(line, panelX + 38, panelY + 55 + index * 25, panelW - 76));
    }
    const width = Math.min(170, (panelW - 60 - (buttonStates.length - 1) * 10) / Math.max(1, buttonStates.length));
    const total = buttonStates.length * width + Math.max(0, buttonStates.length - 1) * 10;
    buttonStates.forEach((button, index) => drawButton(ctx, button.text, (W - total) / 2 + index * (width + 10), panelY + panelH - 62, width, 42, () => window.taibaoDialogAction?.(button.action), button.primary));
  };

  const drawEnding = (ctx, W, H) => {
    const ending = $('ending');
    if (ending.hidden) return false;
    [...ending.querySelectorAll('img')].forEach(element => {
      const img = image(element);
      if (!img) return;
      const style = getComputedStyle(element);
      const left = parseFloat(style.left || 0) / 600 * W;
      const top = parseFloat(style.top || 0) / 1000 * H;
      const width = style.width === 'auto' ? img.width : parseFloat(style.width || img.width) / 600 * W;
      const height = style.height === 'auto' ? img.height : parseFloat(style.height || img.height) / 1000 * H;
      if (element.classList.contains('endingBg')) ctx.drawImage(img, 0, 0, W, H);
      else if (element.classList.contains('endingTitle')) ctx.drawImage(img, W * .14, H * .07, W * .72, H * .23);
      else if (element.classList.contains('endingActor')) ctx.drawImage(img, W * .2, H * .24, W * .72, H * .49);
      else if (element.classList.contains('endingPanel')) ctx.drawImage(img, W * .045, H * .79, W * .91, H * .17);
      else ctx.drawImage(img, left, top, Math.max(1, width), Math.max(1, height));
    });
    const button = ending.querySelector('button');
    if (button) drawButton(ctx, button.textContent.trim(), W * .76, H * .89, W * .2, W * .2, () => button.click(), true);
    return true;
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  window.renderDouyinUI = (ctx, W, H) => {
    hits = [];
    ctx.save();
    const opening = $('opening');
    if (document.documentElement.dataset.scene !== 'detail' || !opening.hidden) {
      drawOpening(ctx, W, H, document.documentElement.dataset.scene === 'detail');
      ctx.restore();
      return;
    }
    if (drawEnding(ctx, W, H)) {
      ctx.restore();
      return;
    }
    const snapshot = window.taibaoSafeArea;
    let bottom = snapshot?.safeArea.bottom ?? H;
    for (const rect of snapshot?.avoidAreas || []) {
      if (rect.bottom > H-100 && rect.top > H*.7) bottom = Math.min(bottom,rect.top);
    }
    drawHud(ctx, W, bottom);
    drawJourney(ctx, W, bottom);
    drawDialog(ctx, W, bottom);
    ctx.restore();
  };

  window.douyinCanvasTap = (x, y) => {
    for (let index = hits.length - 1; index >= 0; index--) {
      const hit = hits[index];
      if (x >= hit.x && x <= hit.x + hit.width && y >= hit.y && y <= hit.y + hit.height) {
        hits = [];
        hit.action();
        return true;
      }
    }
    return false;
  };
  window.douyinReleaseRuntimeImages = () => {
    if (!image.cache) return;
    for (const value of image.cache.values()) value.src = '';
    image.cache.clear();
  };
})();
