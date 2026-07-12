export function sm2(card, q) {
  var repetitions = card.repetitions || 0, ease = card.ease || 2.5, interval = card.interval || 0;
  var quality = [0,3,4,5][q];
  if (quality < 3) { repetitions = 0; interval = 1; }
  else {
    ease = Math.max(1.3, ease + 0.1 - (5-quality)*(0.08+(5-quality)*0.02));
    repetitions += 1;
    interval = repetitions===1 ? 1 : repetitions===2 ? 6 : Math.round(interval*ease);
  }
  return Object.assign({}, card, { repetitions:repetitions, ease:ease, interval:interval, due: Date.now() + (q===0 ? 60000 : interval*86400000) });
}

export function uid() { return Math.random().toString(36).slice(2,10); }
export function isDue(c) { return !c.due || c.due <= Date.now(); }
