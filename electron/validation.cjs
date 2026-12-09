const effects = new Set(['normal','naruto','particles','goku','itachi','pixel','glitch','hologram','ice','lightning','flame','shadow','portal']);
const gestures = new Set(['victory','joined','forehead','chest','open_palm','fist','thumbs_up','ok','pointing','two_palms','hands_up']);
function between(v, min, max) { return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max; }
function validCommand(c) {
  if (!c || typeof c !== 'object' || JSON.stringify(c).length > 16384) return false;
  if (['stop','capture','vanish','return','reset'].includes(c.action)) return true;
  if (c.action === 'virtual') return typeof c.enabled === 'boolean';
  if (c.action !== 'start' || !effects.has(c.effect)) return false;
  const s = c.settings;
  return Boolean(s && Number.isInteger(s.camera) && between(s.camera,0,9) &&
    [[640,360],[960,540],[1280,720]].some(([w,h]) => s.width === w && s.height === h) &&
    [15,30,60].includes(s.fps) && typeof s.mirror === 'boolean' && typeof s.sound === 'boolean' &&
    between(s.hold,0.1,10) && between(s.sensitivity,0.35,0.9) && between(s.cooldown,0.3,3) &&
    between(s.intensity,0.1,3) && ['balanced','high'].includes(s.quality) && gestures.has(s.gesture) &&
    gestures.has(s.returnGesture) && ['obs','unitycapture'].includes(s.virtualBackend));
}
module.exports = { validCommand };
