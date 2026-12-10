"""Electron worker: stdin commands, bounded JSON-line stdout, local video only."""
from __future__ import annotations
import argparse
import base64
from collections import deque
from contextlib import ExitStack
import json
import os
from queue import Queue, Empty, Full
import sys
import threading
import time
from types import SimpleNamespace

os.environ.setdefault("PYGAME_HIDE_SUPPORT_PROMPT", "1")
# Native libraries may print startup banners: only protocol output uses stdout.
PROTOCOL = sys.stdout
sys.stdout = sys.stderr
import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
import vanish_cam as core
from inference import LatestInference
from extra_effects import ExtraEffect, DURATIONS
from gesture_controls import GestureGate, match_landmark_gesture
from goku_effect import GokuGestureGate, GokuTeleport, TELEPORT_SECONDS
from itachi_effect import ItachiCrowEffect, ItachiGestureGate, EFFECT_SECONDS as ITACHI_SECONDS
from naruto_effect import load_log, render_substitution, substitution_anchor, EFFECT_SECONDS as NARUTO_SECONDS
from particles_effect import ParticleEffect, PARTICLE_SECONDS
from vanish_sound import VanishSound, SOUND_PATH, TELEPORT_SOUND_PATH

MODES = (*core.ALL_MODES, *DURATIONS)

class Protocol:
    def __init__(self, stream=PROTOCOL):
        self.stream=stream
        self.control=Queue(maxsize=64)
        self.latest=None
        self.lock=threading.Lock()
        self.closed=False
        self.thread=threading.Thread(target=self.write,daemon=True)
        self.thread.start()
    def emit(self, event):
        if self.closed:return
        if event.get("type")=="frame":
            with self.lock:self.latest=event
        else:
            try:self.control.put_nowait(event)
            except Full:pass
    def write(self):
        while not self.closed:
            try:event=self.control.get(timeout=.02)
            except Empty:
                with self.lock:event,self.latest=self.latest,None
            if event is not None:
                try:self.stream.write(json.dumps(event,separators=(",",":"))+"\n"); self.stream.flush()
                except (BrokenPipeError,OSError):self.closed=True

def read_commands(queue):
    for line in sys.stdin:
        if len(line)>16384:continue
        try:
            value=json.loads(line)
            if isinstance(value,dict):queue.put_nowait(value)
        except (ValueError,Full):continue
    try:queue.put_nowait({"action":"stop"})
    except Full:pass

class Engine:
    def __init__(self, mode, settings, output):
        self.output=output
        self.settings=settings
        self.mode=mode
        self.capture=None
        self.virtual=None
        self.tasks=ExitStack()
        self.background=None
        self.samples=deque(maxlen=18)
        self.phase="live"
        self.started=time.perf_counter()
        self.calibration=0
        self.last_segment=-1
        self.last_gesture=-1
        self.last_preview=0
        self.mask=None
        self.frame=None
        self.animation=None
        self.vanished=None
        self.log_cache={}
        self.gesture="none"
        self.hands=0
        self.fps=0
        self.running=True
        self.init_mode(mode,settings)
    def init_mode(self, mode, settings):
        if mode not in MODES:raise ValueError("Unknown effect")
        if hasattr(self,"inference"):self.inference.close()
        self.tasks.close()
        self.tasks=ExitStack()
        self.inference=LatestInference()
        try:
            self.mode,self.settings=mode,settings
            self.segmenter,self.recognizer=core.create_tasks(mode if mode in core.ALL_MODES else "normal")
            self.tasks.callback(self.segmenter.close)
            self.tasks.callback(self.recognizer.close)
            self.extra_hands=None
            self.extra_faces=None
            if mode in DURATIONS:
                self.extra_hands=vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
                    base_options=python.BaseOptions(model_asset_path=str(core.HAND_MODEL)),
                    running_mode=vision.RunningMode.VIDEO,num_hands=2,
                    min_hand_detection_confidence=settings.get("sensitivity",.65)))
                self.tasks.callback(self.extra_hands.close)
                self.extra_faces=vision.FaceDetector.create_from_options(vision.FaceDetectorOptions(
                    base_options=python.BaseOptions(model_asset_path=str(core.FACE_MODEL)),running_mode=vision.RunningMode.VIDEO))
                self.tasks.callback(self.extra_faces.close)
            self.sound=None
            if settings.get("sound",True) and mode in ("goku","naruto"):
                try:
                    self.sound=VanishSound(TELEPORT_SOUND_PATH if mode=="goku" else SOUND_PATH)
                    self.tasks.callback(self.sound.close)
                except RuntimeError:
                    self.output.emit({"type":"error","message":"Audio output is unavailable. Video effects will continue silently."})
            self.log=load_log() if mode=="naruto" else None
            self.gate=GokuGestureGate(hold_seconds=settings.get("hold",1)) if mode=="goku" else ItachiGestureGate() if mode=="itachi" else GestureGate(settings.get("hold",1),settings.get("cooldown",1))
            self.mask=None
            self.last_segment=self.last_gesture=-1
            self.reset()
        except Exception:
            self.tasks.close()
            raise
    def reset(self):
        self.phase="ready" if self.background is not None else "live"
        self.animation=self.vanished=None
        self.samples.clear()
        self.gesture="none"
        if hasattr(self.gate,"reset"):self.gate.reset()
        else:self.gate=GestureGate(self.settings.get("hold",1),self.settings.get("cooldown",1))
    def command(self, cmd, now):
        action=cmd.get("action")
        if action=="stop":self.running=False
        elif action=="start":
            settings=cmd.get("settings",self.settings)
            self.init_mode(cmd.get("effect",self.mode),settings)
        elif action=="capture":
            self.reset(); self.background=None; self.phase="calibrating"; self.calibration=now
        elif action=="reset":self.reset()
        elif action in ("vanish","return"):
            if self.mode=="goku":raise ValueError("Goku is triggered by the forehead gesture only.")
            self.trigger(action=="return",now)
        elif action=="virtual":
            if self.virtual is not None:self.virtual.close(); self.virtual=None
            if cmd.get("enabled"):
                if self.frame is None:raise ValueError("Wait for the camera to start.")
                h,w=self.frame.shape[:2]
                args=SimpleNamespace(virtual_camera=True,virtual_backend=self.settings.get("virtualBackend","obs"),virtual_device=None,fps=self.settings.get("fps",30))
                try:self.virtual=core.open_virtual_camera(args,w,h)
                except Exception:raise ValueError("Virtual camera unavailable. Install OBS Studio or Unity Capture, and stop the virtual camera output in OBS before connecting.")
        else:raise ValueError("Unsupported camera command")
    def trigger(self, appearing, now):
        if self.background is None:raise ValueError("Capture an empty background first.")
        if self.phase not in ("ready","vanished"):return
        if appearing != (self.phase=="vanished"):return
        if appearing and self.mode in ("normal","naruto","particles"):
            self.reset();return
        if self.frame is None or self.mask is None or np.count_nonzero(self.mask>.45)<self.mask.size*.02:
            raise ValueError("Step into the frame before triggering the effect.")
        if self.mode=="goku":self.animation=GokuTeleport(self.frame,self.background,self.mask)
        elif self.mode=="itachi":self.animation=ItachiCrowEffect(self.frame,self.mask)
        elif self.mode=="particles":self.animation=ParticleEffect(self.frame,self.mask)
        elif self.mode=="naruto":self.anchor=substitution_anchor(self.mask)
        elif self.mode=="normal":self.fields=core.make_dissolve_fields(*self.mask.shape)
        else:self.animation=ExtraEffect(self.mode,self.frame,self.mask,self.settings.get("intensity",1),self.settings.get("quality","balanced"))
        self.phase="appearing" if appearing else "disappearing"
        self.transition=now
        if self.sound:
            try:self.sound.play()
            except RuntimeError:pass
    def analyze(self, frame, stamp, target):
        width=640 if self.settings.get("quality")=="high" else 384
        h,w=frame.shape[:2]
        small=cv2.resize(frame,(min(width,w),round(h*min(width,w)/w)))
        image=mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(small,cv2.COLOR_BGR2RGB))
        mask=core.person_mask(self.segmenter,image,stamp,image.width,image.height)
        hands_count=0
        if self.mode=="goku":matched=self.recognizer.recognize_pose(image,stamp)
        elif self.mode=="itachi":matched=self.recognizer.recognize_pose(image,stamp,mask)
        elif self.mode=="naruto":matched=self.recognizer.recognize_joined_hands(image,stamp)
        elif self.mode in ("normal","particles"):
            name,score=core.recognize_gesture(self.recognizer,image,stamp)
            matched=name=="Victory" and score>=.62
            hands_count=1 if name!="No_Hand" else 0
        else:
            hands=self.extra_hands.detect_for_video(image,stamp).hand_landmarks
            faces=self.extra_faces.detect_for_video(image,stamp).detections
            top=faces[0].bounding_box.origin_y/image.height if faces else None
            matched=match_landmark_gesture(hands,target,top)
            hands_count=len(hands)
        return cv2.resize(mask,(w,h)),matched,getattr(self.recognizer,"last_hand_count",hands_count)
    def detection(self, matched, now):
        self.gesture="recognized" if matched else "none"
        if self.phase not in ("ready","vanished"):return
        if self.mode in ("normal","particles","naruto"):
            if matched and self.phase=="ready":self.trigger(False,now)
        elif self.gate.update(matched,now):self.trigger(self.phase=="vanished",now)
    def render(self, now):
        if self.phase=="calibrating":
            age=now-self.calibration
            if age>=3.45:self.samples.append(self.frame.copy())
            if age>=4:
                self.background=np.median(np.stack(self.samples or [self.frame]),axis=0).astype(np.uint8)
                self.samples.clear();self.phase="ready"
            return self.frame
        if self.phase=="vanished":return self.vanished if self.vanished is not None else self.background
        if self.phase not in ("disappearing","appearing"):return self.frame
        age=now-self.transition
        appearing=self.phase=="appearing"
        if self.mode=="normal":
            duration=core.VANISH_SECONDS
            output=core.apply_dissolve(self.frame,self.background,self.mask,min(1,age/duration),*self.fields)
        elif self.mode=="naruto":
            duration=NARUTO_SECONDS
            output=render_substitution(self.frame,self.background,self.mask,self.log,self.anchor,max(.04,age),self.log_cache)
        elif self.mode=="particles":duration=PARTICLE_SECONDS;output=self.animation.render(self.background,age)
        elif self.mode=="goku":duration=TELEPORT_SECONDS;output=self.animation.render(self.background,age,appearing)
        elif self.mode=="itachi":duration=ITACHI_SECONDS;output=self.animation.render(self.background,age,appearing)
        else:duration=self.animation.duration;output=self.animation.render(self.background,age,appearing)
        if age>=duration:
            self.phase="ready" if appearing else "vanished"
            self.vanished=None if appearing else output.copy()
            self.animation=None
        return output
    def status(self, now):
        self.output.emit({"type":"status","phase":self.phase,"fps":round(self.fps),"gesture":self.gesture,
            "handCount":self.hands,"person":self.mask is not None and bool(np.count_nonzero(self.mask>.45)>self.mask.size*.02),
            "remaining":max(0,round(4-(now-self.calibration),1)) if self.phase=="calibrating" else 0,
            "virtual":self.virtual is not None,"virtualDevice":self.virtual.device if self.virtual else ""})
    def run(self, queue):
        last_status=0
        try:
            self.capture=core.open_camera(self.settings.get("camera",0),self.settings.get("width",960),self.settings.get("height",540))
            self.capture.set(cv2.CAP_PROP_FPS,self.settings.get("fps",30))
            self.output.emit({"type":"status","phase":"live"})
            while self.running and not self.output.closed:
                loop=time.perf_counter()
                ok,self.frame=self.capture.read()
                if not ok:raise RuntimeError("Camera disconnected. Reconnect it and start the camera again.")
                if self.settings.get("mirror",True):self.frame=cv2.flip(self.frame,1)
                now=time.perf_counter()
                for _ in range(32):
                    try:cmd=queue.get_nowait()
                    except Empty:break
                    try:self.command(cmd,now)
                    except Exception as error:self.output.emit({"type":"error","message":str(error)})
                if not self.running:break
                stamp=max(1,int((now-self.started)*1000))
                try:
                    result=self.inference.poll()
                    if result is not None:
                        self.mask,matched,self.hands=result
                        self.detection(matched,now)
                    if now-self.last_segment>=.08:
                        target=self.settings.get("returnGesture" if self.phase=="vanished" else "gesture","open_palm")
                        if self.inference.submit(self.analyze,self.frame.copy(),stamp,target):self.last_segment=now
                except Exception as error:
                    raise RuntimeError(f"Camera tracking failed: {error}") from error
                display=self.render(now)
                if self.virtual:
                    try:core.send_virtual_frame(self.virtual,display)
                    except Exception:
                        self.virtual.close();self.virtual=None
                        self.output.emit({"type":"error","message":"Virtual camera disconnected. Local preview is still running."})
                if now-self.last_preview>=1/12:
                    preview=cv2.resize(display,(min(800,display.shape[1]),round(display.shape[0]*min(800,display.shape[1])/display.shape[1])))
                    success,jpeg=cv2.imencode(".jpg",preview,[cv2.IMWRITE_JPEG_QUALITY,78])
                    if success:self.output.emit({"type":"frame","jpeg":base64.b64encode(jpeg).decode("ascii")})
                    self.last_preview=now
                self.fps=.9*self.fps+.1/max(.001,now-getattr(self,"previous_frame",now-.033))
                self.previous_frame=now
                if now-last_status>=.25:self.status(now);last_status=now
                time.sleep(max(0,1/self.settings.get("fps",30)-(time.perf_counter()-loop)))
        finally:
            self.close()
    def close(self):
        if self.capture:self.capture.release();self.capture=None
        if self.virtual:self.virtual.close();self.virtual=None
        self.inference.close()
        self.tasks.close()

def main():
    parser=argparse.ArgumentParser(description="VanishCam local camera worker")
    parser.add_argument("--config",required=True)
    args=parser.parse_args()
    output=Protocol()
    queue=Queue(maxsize=64)
    threading.Thread(target=read_commands,args=(queue,),daemon=True).start()
    try:
        config=json.loads(args.config)
        engine=Engine(config["effect"],config["settings"],output)
        engine.run(queue)
    except Exception as error:
        message=str(error)
        if "non disponibile" in message:message="Camera unavailable. Close other camera apps or select another camera."
        output.emit({"type":"error","message":message})
    finally:
        output.emit({"type":"stopped"})
        time.sleep(.1)

if __name__=="__main__":main()