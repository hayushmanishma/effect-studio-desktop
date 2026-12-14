import { useEffect, useRef, useState } from "react";
import { Activity, ArrowDownToLine, ArrowUpRight, Camera, Check, ChevronLeft, ChevronDown, ChevronRight, CircleHelp, Hand, Layers3, LockKeyhole, Maximize2, Minus, Monitor, MoreHorizontal, Pause, Play, Radio, RotateCcw, Search, Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Square, Star, Volume2, WandSparkles, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { effects, gestures, defaultSettings, canTriggerManually, validateHoldSeconds, type EffectId, type CameraSettings, type GestureId } from "@/lib/effects";
import { desktopBridge, type DesktopCommand, type EngineEvent } from "@/lib/desktop";
import { effectMedia } from "@/lib/effect-media";
import { SamplePreview } from "./sample-preview";
import { cn } from "@/lib/utils";

const categoryIcons = { All: Layers3, Favorites: Star, Classic: WandSparkles, Anime: Zap, Digital: Monitor, Elemental: Sparkles };
type Category = keyof typeof categoryIcons;
export function VanishWorkspace() {
  const [selected, setSelected] = useState<EffectId>("itachi");
  const [category, setCategory] = useState<Category>("All");
  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState<EffectId[]>(["itachi", "goku", "portal"]);
  const [settings, setSettings] = useState<CameraSettings>({ ...defaultSettings, gesture: "chest", returnGesture: "chest" });
  const [desktop, setDesktop] = useState(false);
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [engine, setEngine] = useState<EngineEvent>({ type: "status", phase: "stopped" });
  const [frame, setFrame] = useState<string>();
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const [dialog, setDialog] = useState<"settings" | "help" | "gestures" | null>(null);
  const [error, setError] = useState<string>();
  const [advanced, setAdvanced] = useState(false);
  const [theme, setTheme] = useState("midnight");
  const [shape, setShape] = useState("rounded");
  const [controls, setControls] = useState(false);
  const wheelTime = useRef(0);
  const preview = useRef<HTMLDivElement>(null);
  const effect = effects.find((item) => item.id === selected) ?? effects[0];
  const gesture = gestures.find((item) => item.id === settings.gesture);
  const original = effect ? !effect.tag : true;
  const backgroundReady = engine.phase === "ready" || engine.phase === "vanished" || engine.phase === "disappearing" || engine.phase === "appearing";
  const transitioning = engine.phase === "disappearing" || engine.phase === "appearing";
  useEffect(() => {
    const bridge = desktopBridge();
    setDesktop(Boolean(bridge));
    try {
      const saved = JSON.parse(localStorage.getItem("vanishcam.preferences") ?? "null") as { favorites?: EffectId[]; settings?: CameraSettings } | null;
      if (saved?.favorites) setFavorites(saved.favorites.filter((id) => effects.some((e) => e.id === id)));
      if (saved?.settings && validateHoldSeconds(saved.settings.hold)) setSettings({ ...defaultSettings, ...saved.settings, gesture: "chest", returnGesture: "chest" });
    } catch { /* Invalid local preferences use defaults. */ }
    return bridge?.subscribe((event) => {
      if (event.type === "frame" && event.jpeg) setFrame(`data:image/jpeg;base64,${event.jpeg}`);
      if (event.type === "status") { setEngine(event); setBusy(false); }
      if (event.type === "error") { setError(event.message ?? "The camera could not start."); setBusy(false); }
      if (event.type === "stopped") { setRunning(false); setBusy(false); setFrame(undefined); setEngine({ type: "status", phase: "stopped" }); }
    });
  }, []);
  useEffect(() => { localStorage.setItem("vanishcam.preferences", JSON.stringify({ favorites, settings })); }, [favorites, settings]);
  async function command(value: DesktopCommand) {
    const bridge = desktopBridge();
    if (!bridge) { setError("Live camera and virtual output are available in the Windows desktop app. You can try all effects on the sample scene here."); return; }
    setError(undefined);
    if (value.action === "start") { setBusy(true); setRunning(true); }
    try {
      const result = await bridge.command(value);
      if (!result.ok) { setError(result.message ?? "The command could not be completed."); setBusy(false); if (value.action === "start") setRunning(false); }
      return result.ok;
    } catch {
      setError("The camera engine is unavailable. Close VanishCam, extract the entire ZIP, and open it again.");
      setBusy(false); setRunning(false); return false;
    }
  }
  async function connectVirtual() {
    if (engine.virtual) { await command({ action: "virtual", enabled: false }); return; }
    if (!running && !await command({ action: "start", effect: selected, settings })) return;
    await command({ action: "virtual", enabled: true });
  }
  function chooseEffect(id: EffectId) {
    const chosen = effects.find((item) => item.id === id);
    if (!chosen) return;
    setSelected(id);
    const updated = { ...settings, gesture: chosen.gesture, returnGesture: chosen.gesture };
    setSettings(updated);
    if (running) void command({ action: "start", effect: id, settings: updated });
  }
  function favorite(id: EffectId) { setFavorites((values) => values.includes(id) ? values.filter((v) => v !== id) : [...values, id]); }
  function saveSettings() {
    if (!validateHoldSeconds(settings.hold)) { setError("Gesture hold time must be a positive number, up to 10 seconds."); return; }
    setDialog(null);
    if (running) void command({ action: "start", effect: selected, settings });
  }
  const visibleEffects = effects.filter((item) => (category === "All" || (category === "Favorites" ? favorites.includes(item.id) : item.category === category)) && item.name.toLowerCase().includes(search.toLowerCase()));
  const activeIndex = visibleEffects.findIndex((item) => item.id === selected);
  function navigateEffect(direction: number) {
    if (!visibleEffects.length) return;
    const index = activeIndex < 0 ? (direction > 0 ? -1 : 0) : activeIndex;
    const next = visibleEffects[(index + direction + visibleEffects.length) % visibleEffects.length];
    if (next) chooseEffect(next.id);
  }
  if (!effect) return null;
  return <div className="workspace-shell carousel-workspace" data-theme={theme} data-shape={shape}>
    <header className="titlebar">
      <div className="brand"><span className="brand-mark"><WandSparkles size={20} /></span><span>vanish<span className="text-primary">cam</span></span><span className="edition-label">STUDIO</span></div>
      <div className="titlebar-center"><span className="status-dot" /> OFFLINE EFFECT STUDIO</div>
      <div className="flex items-center gap-2"><label className="theme-control"><span>Theme</span><select aria-label="Theme" value={theme} onChange={(event) => setTheme(event.target.value)}><option value="midnight">Midnight</option><option value="violet">Violet</option><option value="light">Daylight</option></select></label><Button size="icon" variant="ghost" title="Help" onClick={() => setDialog("help")}><CircleHelp /></Button>{desktop && <div className="flex"><Button size="icon" variant="ghost" title="Minimize" onClick={() => desktopBridge()?.window("minimize")}><Minus /></Button><Button size="icon" variant="ghost" title="Maximize" onClick={() => desktopBridge()?.window("maximize")}><Maximize2 /></Button><Button size="icon" variant="ghost" title="Close" onClick={() => desktopBridge()?.window("close")}><X /></Button></div>}</div>
    </header>
    <div className="workspace-body">
      <main className="main-workspace">
        <div className="studio-intro"><span className="eyebrow">REAL CAMERA. UNREAL POSSIBILITIES.</span><h1>Your next dimension.</h1><p>Find your effect. Make your move.</p></div>
        <div className="carousel-search library-search"><Search size={17} /><input aria-label="Search effects" placeholder="Find your next effect…" value={search} onChange={(event) => setSearch(event.target.value)} /><span>{visibleEffects.length} effects</span></div>
        <div className="carousel-categories category-list">{(["All", "Classic", "Anime", "Digital", "Elemental", "Favorites"] as Category[]).map((item) => <Button key={item} size="sm" variant="ghost" className={cn("category-button", category === item && "category-active")} onClick={() => setCategory(item)}>{item === "Favorites" && <Star size={12} />}{item === "All" ? "All effects" : item}</Button>)}</div>
        <section className="effect-stage" aria-label="Effect carousel" tabIndex={0} onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); navigateEffect(event.key === "ArrowRight" ? 1 : -1); } }} onWheel={(event) => { const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY; if (Math.abs(delta) > 12 && performance.now() - wheelTime.current > 350) { wheelTime.current = performance.now(); navigateEffect(delta > 0 ? 1 : -1); } }}>
          {[-2, -1, 1, 2].map((offset) => { if (visibleEffects.length < 2) return null; const neighbor = visibleEffects[((activeIndex < 0 ? 0 : activeIndex) + offset + visibleEffects.length) % visibleEffects.length]; if (!neighbor) return null; return <button key={offset} className={`neighbor-card neighbor-${offset < 0 ? "left" : "right"} neighbor-depth-${Math.abs(offset)}`} aria-label={`Browse ${neighbor.name}`} onClick={() => chooseEffect(neighbor.id)}><img src={effectMedia[neighbor.id].thumbnail} width={640} height={360} alt="" fetchPriority="low" /><span>{neighbor.name}</span></button>; })}
          <Button variant="ghost" size="icon" className="carousel-arrow carousel-arrow-left" aria-label="Previous effect" disabled={!visibleEffects.length} onClick={() => navigateEffect(-1)}><ChevronLeft size={26} /></Button>
          <Button variant="ghost" size="icon" className="carousel-arrow carousel-arrow-right" aria-label="Next effect" disabled={!visibleEffects.length} onClick={() => navigateEffect(1)}><ChevronRight size={26} /></Button>
          <div className="center-card" key={selected}>
          <div className="preview-heading"><span><span className={cn("status-dot", !running && "inactive-dot")} /> {running ? "LIVE CAMERA" : "SAMPLE PREVIEW"}</span><Button size="icon" variant="ghost" title="Fullscreen preview" onClick={() => void preview.current?.requestFullscreen()}><Maximize2 /></Button></div>
        <div className="preview-frame" ref={preview}>
          {running && frame ? <img src={frame} className="live-frame" alt="Live processed camera" /> : <SamplePreview effect={selected} playing={playing} duration={effect.duration} loop onEnd={() => setPlaying(false)} />}
          <div className="preview-corner top-left" /><div className="preview-corner top-right" /><div className="preview-corner bottom-left" /><div className="preview-corner bottom-right" />
          <div className="preview-topline"><span className="preview-pill"><span className={cn("status-dot", !running && "inactive-dot")} />{running ? `${engine.fps ?? 0} FPS` : "Sample scene"}</span><span className="preview-pill">{settings.width} × {settings.height}</span></div>
          {!running && !playing && <Button className="sample-play" variant="secondary" size="icon" title="Preview selected effect on sample scene" onClick={() => setPlaying(true)}><Play className="fill-current" /></Button>}
          {engine.phase === "calibrating" && <div className="calibration-overlay"><span className="calibration-number">{Math.ceil(engine.remaining ?? 4)}</span><span>Step out of the frame</span><small>Capturing your empty background</small></div>}
          {busy && <div className="camera-loading"><Camera className="animate-pulse" /><span>Connecting camera…</span></div>}
          <div className="preview-bottomline"><span><LockKeyhole size={11} /> On your device</span><span>{playing ? "Effect preview" : running ? engine.phase?.replaceAll("_", " ") : "Camera not connected"}</span></div>
        </div>
          </div></section>
        <div className="carousel-caption" aria-live="polite"><span className="category-tag">{effect.category}</span><h2>{effect.name}</h2><p>{effect.description}</p><span className="carousel-index">{activeIndex >= 0 ? `${String(activeIndex + 1).padStart(2, "0")} / ${String(visibleEffects.length).padStart(2, "0")}` : "Outside current filter"}</span></div>
        {visibleEffects.length === 0 && <p className="empty-library">No effects found. Try another search.</p>}
        <div className="effect-strip" aria-label="Choose an effect">{visibleEffects.map((item) => <button key={item.id} className={cn("strip-effect", selected === item.id && "strip-selected")} aria-label={`Select ${item.name}`} aria-pressed={selected === item.id} onClick={() => chooseEffect(item.id)}><img src={effectMedia[item.id].thumbnail} width={96} height={64} alt="" loading="lazy" /><span>{item.name}</span></button>)}</div>
        <div className="quick-controls"><div><Hand size={18} /><label htmlFor="quick-gesture">Gesture</label><select id="quick-gesture" value={settings.gesture} disabled={original} onChange={(event) => setSettings({ ...settings, gesture: event.target.value as GestureId })}>{gestures.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div><div><Zap size={18} /><label htmlFor="quick-reaction">Reaction time</label><input id="quick-reaction" type="number" min="0.1" max="10" step="0.1" value={settings.hold} disabled={original && selected !== "goku"} onChange={(event) => { const hold = Number(event.target.value); if (validateHoldSeconds(hold)) setSettings({ ...settings, hold }); }} /><span>s</span></div><div><Square size={18} /><label htmlFor="card-shape">Card shape</label><select id="card-shape" value={shape} onChange={(event) => setShape(event.target.value)}><option value="rounded">Rounded</option><option value="square">Square corners</option><option value="soft">Extra soft</option></select></div><div><Activity size={18} /><span className="fps-value">{running ? engine.fps ?? 0 : "—"}<small>FPS</small></span><span className="fps-label">{running ? "Live delivery" : "Camera offline"}</span></div></div>
        <div className="camera-toolbar"><Button variant={running ? "secondary" : "default"} onClick={() => running ? void command({ action: "stop" }) : void command({ action: "start", effect: selected, settings })} disabled={busy}>{running ? <Square size={13} /> : <Camera size={15} />}{running ? "Stop Camera" : "Start Camera"}</Button><div className="toolbar-divider" /><Button variant="ghost" onClick={() => void command({ action: "capture" })} disabled={!running || transitioning}><Layers3 size={15} />Capture Background</Button><Button variant="ghost" size="icon" title="Reset to live video" disabled={!running} onClick={() => void command({ action: "reset" })}><RotateCcw /></Button><span className="toolbar-tail"><span className={cn("status-dot", !backgroundReady && "inactive-dot")} />{backgroundReady ? "Background ready" : "Background not captured"}</span></div>
        {error && <div className="error-banner" role="alert"><CircleHelp size={17} /><span>{error}</span><Button variant="ghost" size="icon" title="Dismiss message" onClick={() => setError(undefined)}><X /></Button></div>}
        <div className="studio-actions"><Button variant="outline" onClick={() => setPlaying(!playing)} disabled={running}>{playing ? <Pause size={14} /> : <Play size={14} />}{playing ? "Pause preview" : "Play preview"}</Button><Button variant="ghost" onClick={() => setDialog("gestures")}><Hand size={14} />Gesture Lab</Button><Button variant="ghost" aria-expanded={controls} onClick={() => setControls(!controls)}><SlidersHorizontal size={14} />Effect controls<ChevronDown size={14} /></Button><Button variant="ghost" onClick={() => setDialog("settings")}><Settings2 size={14} />Camera settings</Button></div>
        <section className="output-section"><div className="output-icon"><Radio size={20} /></div><div><h3>Take the magic with you.</h3><p>{engine.virtual ? `Connected to ${engine.virtualDevice ?? "virtual camera"}` : "Virtual camera output"}</p><p className="field-hint">WhatsApp calls may need DroidCam Video through OBS. <Button variant="link" size="sm" onClick={() => setDialog("help")}>Connection help</Button></p></div><Button variant={engine.virtual ? "default" : "outline"} size="sm" onClick={() => void connectVirtual()} disabled={busy}><Radio size={13} />{engine.virtual ? "Disconnect" : "Connect"}<ArrowUpRight size={12} /></Button></section>
        <div className="workspace-footnote"><ShieldCheck size={12} /> No recording. No uploads. Just you and your camera.</div>
      </main>
      <aside className="inspector" hidden={!controls}><div className="inspector-title"><Settings2 size={16} /><h2>Effect controls</h2><Button variant="ghost" size="icon" title="Reset effect settings" className="ml-auto" onClick={() => setSettings({ ...defaultSettings, gesture: effect.gesture, returnGesture: effect.gesture })}><RotateCcw size={14} /></Button></div>
        <div className="inspector-section"><div className="field-label">TRIGGER</div><label className="input-label" htmlFor="gesture-select">Disappear gesture</label><div className="select-wrap"><select id="gesture-select" value={settings.gesture} disabled={original} onChange={(event) => setSettings({ ...settings, gesture: event.target.value as GestureId })}>{gestures.map((g) => <option key={g.id} value={g.id}>{g.symbol} {g.name}</option>)}</select><ChevronDown size={13} /></div><p className="field-hint">{gesture?.hint}</p>
          {!original && <><label className="input-label" htmlFor="return-gesture">Return gesture</label><div className="select-wrap"><select id="return-gesture" value={settings.returnGesture} onChange={(event) => setSettings({ ...settings, returnGesture: event.target.value as GestureId })}>{gestures.filter((g) => !["chest", "forehead", "joined"].includes(g.id)).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select><ChevronDown size={13} /></div></>}
          <div className="slider-heading"><label htmlFor="hold-time">Hold time</label><span>{settings.hold}s</span></div><input id="hold-time" type="range" min="0.1" max="3" step="0.1" value={settings.hold} disabled={original && selected !== "goku"} onChange={(event) => setSettings({ ...settings, hold: Number(event.target.value) })} /><div className="range-labels"><span>Quick</span><span>Deliberate</span></div>
        </div>
        <div className="inspector-section"><div className="field-label">VIDEO & AUDIO</div><div className="switch-row"><span><Monitor size={14} />Mirror preview</span><Switch aria-label="Mirror preview" checked={settings.mirror} onCheckedChange={(checked) => setSettings({ ...settings, mirror: checked })} /></div><div className="switch-row"><span><Volume2 size={14} />Effect sound</span><Switch aria-label="Effect sound" checked={settings.sound} onCheckedChange={(checked) => setSettings({ ...settings, sound: checked })} disabled={!["naruto", "goku"].includes(selected)} /></div><Button variant="ghost" className="advanced-toggle" onClick={() => setAdvanced(!advanced)}><ChevronRight size={13} className={advanced ? "rotate-90" : ""} />Advanced settings</Button>{advanced && <><div className="slider-heading"><label htmlFor="sensitivity">Detection confidence</label><span>{Math.round(settings.sensitivity * 100)}%</span></div><input id="sensitivity" type="range" min="0.35" max="0.9" step="0.05" value={settings.sensitivity} onChange={(event) => setSettings({ ...settings, sensitivity: Number(event.target.value) })} /><div className="slider-heading"><label htmlFor="cooldown">Cooldown</label><span>{settings.cooldown}s</span></div><input id="cooldown" type="range" min="0.3" max="3" step="0.1" value={settings.cooldown} onChange={(event) => setSettings({ ...settings, cooldown: Number(event.target.value) })} /><label className="input-label" htmlFor="quality">Rendering quality</label><select id="quality" value={settings.quality} onChange={(event) => setSettings({ ...settings, quality: event.target.value === "high" ? "high" : "balanced" })}><option value="balanced">Balanced</option><option value="high">High quality</option></select></>}</div>
        <div className="inspector-section"><div className="field-label">MANUAL CONTROLS</div><div className="manual-buttons"><Button variant="secondary" disabled={!running || !backgroundReady || transitioning || !canTriggerManually(selected) || engine.phase === "vanished"} onClick={() => void command({ action: "vanish" })}><Sparkles size={14} />Vanish</Button><Button variant="outline" disabled={!running || engine.phase !== "vanished" || !canTriggerManually(selected)} onClick={() => void command({ action: "return" })}><RotateCcw size={14} />Return</Button></div><Button variant="ghost" size="sm" className="apply-settings" disabled={!running} onClick={() => void command({ action: "start", effect: selected, settings })}><Check size={13} />Apply changes</Button></div>
        <div className="inspector-spacer" /><div className="camera-device"><div className="flex items-center gap-2"><Camera size={17} /><div><strong>Camera {settings.camera + 1}</strong><span>{running ? "Connected" : "Not connected"}</span></div><Button variant="ghost" size="icon" title="Change camera" className="ml-auto" onClick={() => setDialog("settings")}><MoreHorizontal /></Button></div><div className="device-meta"><span>{settings.width} × {settings.height}</span><span>{settings.fps} FPS target</span></div></div>
      </aside>
    </div>
    <footer className="statusbar"><span><span className={cn("status-dot", !running && "inactive-dot")} />{running ? "Camera connected" : "Camera offline"}</span><span><Hand size={11} />{running ? `${engine.handCount ?? 0} hands detected` : "Gesture tracking idle"}</span><span className="statusbar-right"><LockKeyhole size={11} />All processing stays local<span className="version">v1.0.1 · Windows</span></span></footer>
    <Dialog open={dialog !== null} onOpenChange={(open) => { if (!open) setDialog(null); }}><DialogContent className="workspace-dialog" data-theme={theme}><DialogHeader><DialogTitle>{dialog === "settings" ? "Camera settings" : dialog === "gestures" ? "Gesture Lab" : "A little help getting started"}</DialogTitle></DialogHeader>
      {dialog === "settings" && <div className="dialog-fields"><label className="input-label" htmlFor="camera-number">Camera device</label><select id="camera-number" value={settings.camera} onChange={(e) => setSettings({ ...settings, camera: Number(e.target.value) })}>{Array.from({ length: 10 }, (_, i) => <option value={i} key={i}>Camera {i + 1}</option>)}</select><label className="input-label" htmlFor="resolution">Resolution</label><select id="resolution" value={`${settings.width}x${settings.height}`} onChange={(e) => { const [width, height] = e.target.value.split("x").map(Number); if (width && height) setSettings({ ...settings, width, height }); }}><option value="640x360">640 × 360 · Performance</option><option value="960x540">960 × 540 · Balanced</option><option value="1280x720">1280 × 720 · HD</option></select><label className="input-label" htmlFor="fps">Frame rate</label><select id="fps" value={settings.fps} onChange={(e) => setSettings({ ...settings, fps: Number(e.target.value) })}><option value="15">15 FPS</option><option value="30">30 FPS</option><option value="60">60 FPS</option></select><label className="input-label" htmlFor="backend">Virtual camera driver</label><select id="backend" value={settings.virtualBackend} onChange={(e) => setSettings({ ...settings, virtualBackend: e.target.value === "unitycapture" ? "unitycapture" : "obs" })}><option value="obs">OBS Virtual Camera</option><option value="unitycapture">Unity Capture</option></select><p className="field-hint">OBS output must be stopped before VanishCam connects to its virtual camera.</p><Button onClick={saveSettings}><Check size={14} />Save settings</Button></div>}
      {dialog === "gestures" && <div><div className="gesture-lab-symbol">{gesture?.symbol}</div><h3 className="text-center text-xl font-semibold">{gesture?.name}</h3><p className="my-4 text-center text-sm text-muted-foreground">{gesture?.hint}</p><div className="gesture-status"><span className={cn("status-dot", engine.gesture !== "recognized" && "inactive-dot")} />{running ? engine.gesture === "recognized" ? "Gesture recognized" : "Waiting for gesture" : "Start the desktop camera to test recognition"}</div><p className="mt-4 text-sm text-muted-foreground">Keep your hands visible. Release the gesture before repeating it.</p><Button variant="outline" className="mt-5 w-full" onClick={() => { setDialog(null); if (!running) void command({ action: "start", effect: selected, settings }); }}><Camera size={14} />{running ? "Back to camera" : "Start Camera"}</Button></div>}
      {dialog === "help" && <div className="help-content"><ol><li><span>1</span><div><strong>Connect your camera</strong><p>Choose your camera in settings, then select Start Camera.</p></div></li><li><span>2</span><div><strong>Capture the room</strong><p>Select Capture Background and leave the frame for four seconds.</p></div></li><li><span>3</span><div><strong>Make your move</strong><p>Choose an effect, step back in, and perform its gesture.</p></div></li><li><span>4</span><div><strong>Connect your virtual camera</strong><p>Install OBS Studio or Unity Capture. Select the virtual camera in your video app. Keep the OBS virtual output stopped while VanishCam uses it.</p></div></li></ol><div className="mt-5 border-t border-border pt-4"><h3>WhatsApp calls: DroidCam Video through OBS</h3><p>Direct DroidCam output is not supported by VanishCam. Its Windows driver needs the DroidCam OBS output plugin, not the OBS or Unity Capture bridge used here. Compatibility with your WhatsApp version still needs a real call test.</p><p>1. Install OBS Studio and both the DroidCam Virtual Output plugin and its new camera drivers (not DroidCam Classic).</p><p>2. Connect VanishCam to OBS Virtual Camera. Leave OBS’s built-in Start Virtual Camera stopped.</p><p>3. In OBS, add a Video Capture Device source and select OBS Virtual Camera. Do not add your physical webcam.</p><p>4. Open Tools → DroidCam Virtual Output → Active in OBS and start its video output. In WhatsApp call settings, select DroidCam Video. Use your normal microphone.</p></div><div className="help-note"><Monitor size={18} /><span>{desktop ? "Your camera feed never leaves your computer." : "This is the workspace preview. Live capture and virtual output require the Windows desktop app."}</span></div><Button variant="outline" className="w-full" onClick={() => { const url = "https://obsproject.com/download"; const bridge = desktopBridge(); if (bridge) bridge.openExternal(url); else window.open(url, "_blank", "noopener,noreferrer"); }}><ArrowDownToLine size={14} />Get OBS Studio<ArrowUpRight size={13} /></Button></div>}
    </DialogContent></Dialog>
  </div>;
}