(() => {
  const $ = id => document.getElementById(id);
  let hits = [];

  const rgba = (color) => {
    const match = String(color || '').match(/\d+/g);
    return match ? `rgba(${match.slice(0, 3).join(',')},0.72)` : 'rgba(20,35,28,.75)';
  };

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

  const addHit = (x, y, width, height, action) => hits.push({ x, y, width, height, action });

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
    const lines = [...opening.querySelectorAll('.introText span')].map(node => node.textContent);
    ctx.fillStyle = '#5a3a24';
    ctx.font = `650 ${Math.max(15, W * .035)}px "Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lines[0] || '', W * .49, H * .845, W * .7);
    ctx.fillText(lines[1] || '', W * .49, H * .885, W * .7);
    const buttonImage = image(sources.button);
    const size = W * .21;
    const x = W - size - W * .04;
    const y = H - size - Math.max(12, H * .025);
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
  };

  const drawHud = (ctx, W, H) => {
    const pad = 12;
    const state = window.taibaoState || {};
    const stats = [
      ['hp', '生命', state.hp || 0],
      ['st', '体力', state.st || 0],
      ['food', '饱腹', state.food || 0],
      ['water', '饮水', state.water || 0]
    ];
    const statW = Math.min(108, (W - pad * 3) * .26);
    stats.forEach(([key, label, rawValue], index) => {
      const x = pad + index % 2 * (statW + 5);
      const y = pad + Math.floor(index / 2) * 38;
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
      ctx.fillText(label, x + 9, y + 12);
      ctx.textAlign = 'right';
      ctx.fillText(value, x + statW - 8, y + 12);
      const width = clamp(rawValue, 0, 100) * (statW - 16) / 100;
      ctx.fillStyle = { hp: '#ed8072', st: '#e6c56d', food: '#a8ce70', water: '#78c5db' }[key];
      ctx.fillRect(x + 8, y + 25, width, 4);
    });
    const region = `第 ${state.level || 1} 关 · ${state.region || '草甸小径'}`;
    roundRect(ctx, pad, pad + 82, Math.min(W * .54, 260), 27, 13);
    ctx.fillStyle = 'rgba(28,52,43,.9)';
    ctx.fill();
    fitText(ctx, region, pad + 10, pad + 96, Math.min(W * .54, 260) - 20, 13);

    const topButtons = [
      [$('mapBtn'), '附近地图', W - 112, pad, 100, 52],
      [$('logBtn'), '日志', W - 70, pad + 60, 58, 48],
      [$('pause'), '暂停', 12, H - 126, 44, 44],
      [$('reset'), '重开', 61, H - 126, 44, 44],
      [$('soundToggle'), $('soundToggle').textContent || '♫', 110, H - 126, 44, 44]
    ];
    const controlActions = [window.taibaoControls?.map, window.taibaoControls?.log, window.taibaoControls?.pause, window.taibaoControls?.reset, window.taibaoControls?.sound];
    for (let index = 0; index < topButtons.length; index++) {
      const [node, label, x, y, width, height] = topButtons[index];
      if (node) drawButton(ctx, label, x, y, width, height, () => controlActions[index]?.());
    }
    if (!$('overlay').classList.contains('show')) {
      drawButton(ctx, '背包', pad, H - 68, 76, 54, () => window.taibaoControls?.bag());
      drawButton(ctx, '营地', W - pad - 76, H - 68, 76, 54, () => window.taibaoControls?.camp());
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

  const drawDialog = (ctx, W, H) => {
    const dialog = $('dialog');
    if (!$('overlay').classList.contains('show')) return;
    const state = window.taibaoDialogState || {};
    const nodes = [...dialog.querySelectorAll('button')];
    const buttonStates = state.buttons || nodes.map(node => ({ text: node.textContent.trim(), primary: node.classList.contains('primary') }));
    const title = state.title || dialog.querySelector('h2')?.textContent || '';
    const body = state.paragraphs?.length ? state.paragraphs.join('\n') : [...dialog.querySelectorAll('p')].map(node => node.textContent).filter(Boolean).join('\n');
    const bottom = state.bottom ?? $('overlay').classList.contains('campOverlay');
    if (bottom) {
      const board = image('assets/processed/dialogs/bottom-board.webp');
      const y = H - 112;
      if (board) ctx.drawImage(board, 0, y, W, 108);
      const areaBottom = H - 120;
      ctx.fillStyle = '#fff6e3';
      ctx.font = `750 ${Math.max(18, W * .035)}px "Microsoft YaHei",sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = '#5a3a24';
      ctx.shadowBlur = 2;
      ctx.fillText(title, W / 2, areaBottom - 126, W * .82);
      ctx.font = `600 ${Math.max(14, W * .027)}px "Microsoft YaHei",sans-serif`;
      ctx.fillText(body.split('\n')[0] || '', W / 2, areaBottom - 96, W * .82);
      ctx.shadowBlur = 0;
      const gap = 6, width = (W - 40 - gap * (buttonStates.length - 1)) / Math.max(1, buttonStates.length);
      buttonStates.forEach((button, i) => {
        drawButton(ctx, button.text, 20 + i * (width + gap), areaBottom - 75, width, 58, () => {
          const target = nodes[i] || nodes[0];
          if (target) window.taibaoDialogClick?.(target);
        }, button.primary);
      });
      return;
    }
    const panel = image('assets/processed/dialogs/parchment.webp');
    const bubble = image('assets/processed/dialogs/speech.webp');
    const panelW = Math.min(W - 44, 520);
    const panelH = Math.min(260, H * .3);
    const panelX = (W - panelW) / 2;
    const panelY = H * .53;
    if (panel) ctx.drawImage(panel, panelX, panelY, panelW, panelH);
    else {
      roundRect(ctx, panelX, panelY, panelW, panelH, 18);
      ctx.fillStyle = '#e8d09e';
      ctx.fill();
    }
    const avatarImage = image(state.avatar || dialog.querySelector('.avatarArt,.dialogSearchActor img,.animalStage img'));
    if (avatarImage) ctx.drawImage(avatarImage, panelX, panelY - 130, 118, 150);
    if (bubble) ctx.drawImage(bubble, panelX + 104, panelY - 105, panelW - 104, 105);
    ctx.fillStyle = '#5a3a24';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `750 ${Math.max(18, W * .034)}px "Microsoft YaHei",sans-serif`;
    ctx.fillText(title, panelX + 104 + (panelW - 104) / 2, panelY - 54, panelW - 130);
    ctx.font = `600 ${Math.max(13, W * .027)}px "Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'left';
    const lines = body.split(/\n/).flatMap(line => line.match(/.{1,24}/g) || [line]).slice(0, 4);
    lines.forEach((line, index) => ctx.fillText(line, panelX + 38, panelY + 55 + index * 25, panelW - 76));
    const width = Math.min(170, (panelW - 60 - (buttonStates.length - 1) * 10) / Math.max(1, buttonStates.length));
    const total = buttonStates.length * width + Math.max(0, buttonStates.length - 1) * 10;
    buttonStates.forEach((button, index) => drawButton(ctx, button.text, (W - total) / 2 + index * (width + 10), panelY + panelH - 62, width, 42, () => {
      const target = nodes[index] || nodes[0];
      if (target) window.taibaoDialogClick?.(target);
    }, button.primary));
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
    if (!opening.hidden) {
      drawOpening(ctx, W, H, document.documentElement.dataset.scene === 'detail');
      ctx.restore();
      return;
    }
    if (drawEnding(ctx, W, H)) {
      ctx.restore();
      return;
    }
    drawHud(ctx, W, H);
    drawDialog(ctx, W, H);
    ctx.restore();
  };

  window.douyinCanvasTap = (x, y) => {
    for (let index = hits.length - 1; index >= 0; index--) {
      const hit = hits[index];
      if (x >= hit.x && x <= hit.x + hit.width && y >= hit.y && y <= hit.y + hit.height) {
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
