import type { CameraSettings, EffectId } from "./effects";
export type EngineEvent = { type: "status" | "frame" | "error" | "stopped"; phase?: string; message?: string; jpeg?: string; fps?: number; gesture?: string; handCount?: number; person?: boolean; remaining?: number; virtual?: boolean; virtualDevice?: string; };
export type DesktopCommand = { action: "start"; effect: EffectId; settings: CameraSettings } | { action: "stop" | "capture" | "vanish" | "return" | "reset" } | { action: "virtual"; enabled: boolean };
export type DesktopBridge = { command: (command: DesktopCommand) => Promise<{ ok: boolean; message?: string }>; subscribe: (callback: (event: EngineEvent) => void) => () => void; window: (action: "minimize" | "maximize" | "close") => void; openExternal: (url: string) => void; };
declare global { interface Window { vanishcam?: DesktopBridge; } }
export function desktopBridge() { return typeof window === "undefined" ? undefined : window.vanishcam; }