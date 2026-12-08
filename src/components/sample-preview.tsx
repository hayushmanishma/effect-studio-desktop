import { useEffect, useRef } from "react";
import { effectMedia, studioUrl } from "@/lib/effect-media";
import type { EffectId } from "@/lib/effects";

export function SamplePreview({ effect, playing, duration, onEnd }: { effect: EffectId; playing: boolean; duration: number; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const callback = useRef(onEnd);
  callback.current = onEnd;
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    let disposed = false;
    let request = 0;
    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      if (!playing) { context.drawImage(image, 0, 0, 640, 360); return; }
      const started = performance.now();
      const render = () => {
        if (disposed) return;
        const progress = Math.min(1, (performance.now() - started) / (duration * 1000));
        const frame = Math.min(11, Math.floor(progress * 12));
        const width = image.naturalWidth / 4;
        const height = image.naturalHeight / 3;
        context.drawImage(image, (frame % 4) * width, Math.floor(frame / 4) * height, width, height, 0, 0, 640, 360);
        if (progress < 1) request = requestAnimationFrame(render);
        else window.setTimeout(() => { if (!disposed) callback.current(); }, 650);
      };
      request = requestAnimationFrame(render);
    };
    image.src = playing ? effectMedia[effect].atlas : studioUrl;
    return () => { disposed = true; cancelAnimationFrame(request); };
  }, [effect, playing, duration]);
  return <canvas ref={canvas} width={640} height={360} aria-label={`${effect} sample effect preview`} className="h-full w-full object-contain" />;
}