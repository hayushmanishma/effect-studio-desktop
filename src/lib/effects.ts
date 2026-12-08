export type EffectId = "normal" | "naruto" | "particles" | "goku" | "itachi" | "pixel" | "glitch" | "hologram" | "ice" | "lightning" | "flame" | "shadow" | "portal";
export type GestureId = "victory" | "joined" | "forehead" | "chest" | "open_palm" | "fist" | "thumbs_up" | "ok" | "pointing" | "two_palms" | "hands_up";
export const gestures: { id: GestureId; name: string; symbol: string; hint: string }[] = [
  { id: "victory", name: "Peace sign", symbol: "✌", hint: "Raise your index and middle fingers in a V." },
  { id: "joined", name: "Joined palms", symbol: "🙏", hint: "Bring your palms together with both hands visible." },
  { id: "forehead", name: "Forehead touch", symbol: "☝", hint: "Hold two straight, joined fingers against your forehead." },
  { id: "chest", name: "Chest seal", symbol: "🤲", hint: "Touch both hands together in front of your chest." },
  { id: "open_palm", name: "Open palm", symbol: "✋", hint: "Face an open hand toward the camera." },
  { id: "fist", name: "Closed fist", symbol: "✊", hint: "Close all fingers into a fist." },
  { id: "thumbs_up", name: "Thumbs up", symbol: "👍", hint: "Point your thumb up with your other fingers closed." },
  { id: "ok", name: "OK sign", symbol: "👌", hint: "Touch your thumb and index finger; extend the other fingers." },
  { id: "pointing", name: "Pointing finger", symbol: "☝", hint: "Extend only your index finger." },
  { id: "two_palms", name: "Two open palms", symbol: "🙌", hint: "Show two open palms to the camera." },
  { id: "hands_up", name: "Hands above head", symbol: "🙋", hint: "Raise both hands above your head." },
];
export const effects: { id: EffectId; name: string; category: "Classic" | "Anime" | "Digital" | "Elemental"; duration: number; gesture: GestureId; description: string; tag?: string }[] = [
  { id: "normal", name: "Normal Vanish", category: "Classic", duration: 3.6, gesture: "victory", description: "A soft dissolve. Here one moment, gone the next." },
  { id: "naruto", name: "Naruto", category: "Anime", duration: 1.45, gesture: "joined", description: "Disappear in a cloud of smoke. Leave a wooden log behind." },
  { id: "particles", name: "Particles", category: "Classic", duration: 2.1, gesture: "victory", description: "Break into thousands of fragments carried away by the wind." },
  { id: "goku", name: "Goku", category: "Anime", duration: 0.25, gesture: "forehead", description: "An instant transmission with sharp comic-style light streaks." },
  { id: "itachi", name: "Itachi", category: "Anime", duration: 4, gesture: "chest", description: "Dissolve into a flock of crows beneath the Sharingan." },
  { id: "pixel", name: "Pixel Disintegration", category: "Digital", duration: 2.4, gesture: "open_palm", description: "Your silhouette becomes a scattering of tiny digital blocks.", tag: "NEW" },
  { id: "glitch", name: "Digital Glitch", category: "Digital", duration: 1.8, gesture: "fist", description: "Reality breaks into displaced scanlines and digital interference.", tag: "NEW" },
  { id: "hologram", name: "Hologram", category: "Digital", duration: 2.8, gesture: "open_palm", description: "A translucent projection fades into luminous scanlines.", tag: "NEW" },
  { id: "ice", name: "Ice Shatter", category: "Elemental", duration: 2.7, gesture: "fist", description: "Freeze into a crystalline silhouette, then shatter into ice.", tag: "NEW" },
  { id: "lightning", name: "Lightning Teleport", category: "Elemental", duration: 1.4, gesture: "pointing", description: "A burst of electric arcs opens a split-second escape.", tag: "NEW" },
  { id: "flame", name: "Flame Vanish", category: "Elemental", duration: 2.6, gesture: "thumbs_up", description: "Transform into rising flames and a trail of glowing embers.", tag: "NEW" },
  { id: "shadow", name: "Shadow Fade", category: "Anime", duration: 2.8, gesture: "two_palms", description: "Become an ink-dark shadow that drifts out of existence.", tag: "NEW" },
  { id: "portal", name: "Portal Warp", category: "Anime", duration: 2.5, gesture: "ok", description: "A luminous portal pulls your silhouette into another dimension.", tag: "NEW" },
];
export const additionalEffectIds = effects.filter((effect) => effect.tag).map((effect) => effect.id);
export function validateHoldSeconds(value: number) { return Number.isFinite(value) && value > 0 && value <= 10; }
export function canTriggerManually(id: EffectId) { return id !== "goku"; }
export type CameraSettings = { camera: number; width: number; height: number; fps: number; mirror: boolean; sound: boolean; hold: number; sensitivity: number; cooldown: number; intensity: number; quality: "high" | "balanced"; gesture: GestureId; returnGesture: GestureId; virtualBackend: "obs" | "unitycapture" };
export const defaultSettings: CameraSettings = { camera: 0, width: 960, height: 540, fps: 30, mirror: true, sound: true, hold: 1, sensitivity: 0.65, cooldown: 1, intensity: 1, quality: "balanced", gesture: "victory", returnGesture: "victory", virtualBackend: "obs" };