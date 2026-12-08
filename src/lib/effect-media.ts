import type { EffectId } from "./effects";
import studio from "@/assets/sample-studio.png.asset.json";
import normalThumb from "@/assets/normal-thumb.jpg.asset.json";
import normalAtlas from "@/assets/normal-atlas.jpg.asset.json";
import narutoThumb from "@/assets/naruto-thumb.jpg.asset.json";
import narutoAtlas from "@/assets/naruto-atlas.jpg.asset.json";
import particlesThumb from "@/assets/particles-thumb.jpg.asset.json";
import particlesAtlas from "@/assets/particles-atlas.jpg.asset.json";
import gokuThumb from "@/assets/goku-thumb.jpg.asset.json";
import gokuAtlas from "@/assets/goku-atlas.jpg.asset.json";
import itachiThumb from "@/assets/itachi-thumb.jpg.asset.json";
import itachiAtlas from "@/assets/itachi-atlas.jpg.asset.json";
import pixelThumb from "@/assets/pixel-thumb.jpg.asset.json";
import pixelAtlas from "@/assets/pixel-atlas.jpg.asset.json";
import glitchThumb from "@/assets/glitch-thumb.jpg.asset.json";
import glitchAtlas from "@/assets/glitch-atlas.jpg.asset.json";
import hologramThumb from "@/assets/hologram-thumb.jpg.asset.json";
import hologramAtlas from "@/assets/hologram-atlas.jpg.asset.json";
import iceThumb from "@/assets/ice-thumb.jpg.asset.json";
import iceAtlas from "@/assets/ice-atlas.jpg.asset.json";
import lightningThumb from "@/assets/lightning-thumb.jpg.asset.json";
import lightningAtlas from "@/assets/lightning-atlas.jpg.asset.json";
import flameThumb from "@/assets/flame-thumb.jpg.asset.json";
import flameAtlas from "@/assets/flame-atlas.jpg.asset.json";
import shadowThumb from "@/assets/shadow-thumb.jpg.asset.json";
import shadowAtlas from "@/assets/shadow-atlas.jpg.asset.json";
import portalThumb from "@/assets/portal-thumb.jpg.asset.json";
import portalAtlas from "@/assets/portal-atlas.jpg.asset.json";
export const studioUrl = studio.url;
export const effectMedia: Record<EffectId, { thumbnail: string; atlas: string }> = {
normal: { thumbnail: normalThumb.url, atlas: normalAtlas.url },
naruto: { thumbnail: narutoThumb.url, atlas: narutoAtlas.url },
particles: { thumbnail: particlesThumb.url, atlas: particlesAtlas.url },
goku: { thumbnail: gokuThumb.url, atlas: gokuAtlas.url },
itachi: { thumbnail: itachiThumb.url, atlas: itachiAtlas.url },
pixel: { thumbnail: pixelThumb.url, atlas: pixelAtlas.url },
glitch: { thumbnail: glitchThumb.url, atlas: glitchAtlas.url },
hologram: { thumbnail: hologramThumb.url, atlas: hologramAtlas.url },
ice: { thumbnail: iceThumb.url, atlas: iceAtlas.url },
lightning: { thumbnail: lightningThumb.url, atlas: lightningAtlas.url },
flame: { thumbnail: flameThumb.url, atlas: flameAtlas.url },
shadow: { thumbnail: shadowThumb.url, atlas: shadowAtlas.url },
portal: { thumbnail: portalThumb.url, atlas: portalAtlas.url },
};
