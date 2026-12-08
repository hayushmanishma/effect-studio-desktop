"""Gesture hold and landmark matching, independent of camera and UI."""
from dataclasses import dataclass
import math
import numpy as np

@dataclass
class GestureGate:
    hold: float = 1.0
    cooldown: float = 1.0
    armed: bool = True
    since: float | None = None
    released: float | None = None
    last_trigger: float = -1000
    def __post_init__(self):
        if not math.isfinite(self.hold) or self.hold <= 0:
            raise ValueError("Hold time must be positive and finite.")
    def update(self, matched, now):
        if not matched:
            self.since = None
            if self.released is None:
                self.released = now
            if now-self.released >= .3:
                self.armed = True
            return False
        self.released = None
        if not self.armed or now-self.last_trigger < self.cooldown:
            return False
        if self.since is None:
            self.since = now
        if now-self.since < self.hold:
            return False
        self.armed, self.since, self.last_trigger = False, None, now
        return True

def match_landmark_gesture(hands, target, face_top=None):
    if not hands or any(len(h) != 21 for h in hands):
        return False
    classifications=[]
    for hand in hands:
        p=np.array([(v.x,v.y) for v in hand],np.float32)
        if not np.isfinite(p).all():
            return False
        palm=max(float(np.linalg.norm(p[0]-p[9])),float(np.linalg.norm(p[5]-p[17])))
        if palm < .015:
            return False
        extended=[]
        for base in (5,9,13,17):
            chain=p[base:base+4]
            length=np.linalg.norm(np.diff(chain,axis=0),axis=1).sum()
            extended.append(length>0 and np.linalg.norm(chain[-1]-chain[0])/length>.80 and np.linalg.norm(p[base+3]-p[0])>np.linalg.norm(p[base+1]-p[0])*1.1)
        thumb_up=p[4,1]<p[3,1] and p[4,1]<p[0,1]-palm*.6
        ok=np.linalg.norm(p[4]-p[8])<palm*.4 and all(extended[1:])
        classifications.append((extended,thumb_up,ok,p))
    if target=="two_palms":
        return len(classifications)==2 and all(all(c[0]) for c in classifications)
    if target=="hands_up":
        return face_top is not None and len(classifications)==2 and all(c[3][0,1]<face_top for c in classifications)
    for extended,thumb,ok,_ in classifications:
        if target=="open_palm" and all(extended):return True
        if target=="fist" and not any(extended) and not thumb:return True
        if target=="thumbs_up" and not any(extended) and thumb:return True
        if target=="ok" and ok:return True
        if target=="pointing" and extended==[True,False,False,False]:return True
        if target=="victory" and extended==[True,True,False,False]:return True
    return False