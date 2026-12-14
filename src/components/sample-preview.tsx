import { useEffect, useRef } from "react";
import { effectMedia, studioUrl } from "@/lib/effect-media";
import type { EffectId } from "@/lib/effects";

export function SamplePreview({ effect, playing, duration, onEnd, loop = false }: { effect: EffectId; playing: boolean; duration: number; onEnd: () => void; loop?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const callback = useRef(onEnd);
  callback.current = onEnd;
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    let disposed = false;
    let request = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      if (!playing) { context.drawImage(image, 0, 0, 640, 360); return; }
      let started = performance.now();
      const render = () => {
        if (disposed) return;
        const progress = Math.min(1, (performance.now() - started) / (duration * 1000));
        const frame = Math.min(11, Math.floor(progress * 12));
        const width = image.naturalWidth / 4;
        const height = image.naturalHeight / 3;
        context.drawImage(image, (frame % 4) * width, Math.floor(frame / 4) * height, width, height, 0, 0, 640, 360);
        if (progress < 1) request = requestAnimationFrame(render);
        else timer = setTimeout(() => {
          if (disposed) return;
          if (loop) { started = performance.now(); request = requestAnimationFrame(render); }
          else callback.current();
        }, 650);
      };
      request = requestAnimationFrame(render);
    };
    image.src = playing ? effectMedia[effect].atlas : studioUrl;
    return () => { disposed = true; cancelAnimationFrame(request); clearTimeout(timer); };
  }, [effect, playing, duration, loop]);
  return <canvas ref={canvas} width={640} height={360} aria-label={`${effect} sample effect preview`} className="h-full w-full object-contain" />;
}