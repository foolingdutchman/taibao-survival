// 波纹随增强包加载。点按判定、计分和按压反馈留在首包。
export function drawRipples(ctx, ripples, radius, k, pressDuration, hitDuration) {
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    const isPress = rp.kind === 'press';
    const duration = isPress ? pressDuration : hitDuration;
    const progress = Math.min(1, rp.t / duration);
    const alpha = (isPress ? 0.55 : 1) * (1 - progress);
    ctx.strokeStyle = 'rgba(37, 244, 238, ' + alpha.toFixed(2) + ')';
    ctx.lineWidth = (isPress ? 4 : 6) * (1 - progress) + 1;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, radius + progress * (isPress ? 34 : 60) * k, 0, Math.PI * 2);
    ctx.stroke();
  }
}
