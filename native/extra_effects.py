"""Eight deterministic, silhouette-aware effects with reversible timelines."""
from __future__ import annotations
import math
import cv2
import numpy as np

DURATIONS = {"pixel": 2.4, "glitch": 1.8, "hologram": 2.8, "ice": 2.7,
             "lightning": 1.4, "flame": 2.6, "shadow": 2.8, "portal": 2.5}

def composite(source, background, alpha):
    a = np.clip(alpha, 0, 1)[:, :, None]
    return np.clip(source.astype(np.float32) * a + background * (1 - a), 0, 255).astype(np.uint8)

class ExtraEffect:
    def __init__(self, mode, frame, mask, intensity=1.0, quality="balanced", seed=81):
        if mode not in DURATIONS:
            raise ValueError("Unknown effect")
        if frame.shape[:2] != mask.shape or not np.isfinite(mask).all():
            raise ValueError("Invalid silhouette")
        self.mode, self.duration = mode, DURATIONS[mode]
        self.frame, self.mask = frame.copy(), np.clip(mask.astype(np.float32), 0, 1)
        self.h, self.w = mask.shape
        self.intensity = float(np.clip(intensity, .2, 2))
        self.rng = np.random.default_rng(seed)
        self.yy, self.xx = np.indices(mask.shape, dtype=np.float32)
        points = cv2.findNonZero((mask > .4).astype(np.uint8))
        if points is None:
            raise ValueError("Step into the frame before triggering an effect.")
        self.x, self.y, self.bw, self.bh = cv2.boundingRect(points)
        self.cx, self.cy = self.x + self.bw / 2, self.y + self.bh / 2
        self.noise = self.rng.random(mask.shape).astype(np.float32)
        self.blocks = []
        step = max(6, round(self.w / (70 if quality == "high" else 44)))
        for y in range(self.y, self.y + self.bh, step):
            for x in range(self.x, self.x + self.bw, step):
                if mask[min(y + step//2, self.h-1), min(x + step//2, self.w-1)] < .45:
                    continue
                self.blocks.append((x, y, step, frame[y:y+step, x:x+step].mean(axis=(0,1)),
                                    self.rng.uniform(.05, .55), self.rng.uniform(-1, 1), self.rng.uniform(.3, 1)))

    def render(self, background, age, appearing=False):
        if background.shape != self.frame.shape:
            raise ValueError("Background and frame dimensions must match.")
        p = float(np.clip(age / self.duration, 0, 1))
        if appearing:
            p = 1 - p
        if p <= 0:
            return composite(self.frame, background, self.mask)
        if p >= 1:
            return background.copy()
        mode = self.mode
        if mode in ("pixel", "ice"):
            alive = np.clip((self.noise - p + .08) / .12, 0, 1) if mode == "pixel" else np.full_like(self.mask, max(0, 1-p*2.2))
            source = self.frame.copy()
            if mode == "ice":
                source = cv2.addWeighted(source, .32, np.full_like(source, (238, 212, 126)), .68, 0)
            out = composite(source, background, self.mask * alive)
            for x,y,size,color,delay,direction,speed in self.blocks:
                t = max(0, (p-delay)/(1-delay))
                if t <= 0:
                    continue
                px = int(x + direction*t*t*self.w*.7*self.intensity)
                py = int(y + (t*t*self.h*.65 if mode == "ice" else -t*self.h*.35*speed))
                s = max(1, int(size*(1-t)))
                if mode == "ice":
                    color = (238, 222, 158)
                    cv2.fillConvexPoly(out, np.array([[px,py],[px+s,py+s//3],[px+s//3,py+s]],np.int32), color)
                else:
                    cv2.rectangle(out,(px,py),(px+s,py+s),tuple(float(c) for c in color),-1)
            return out
        if mode == "glitch":
            out = composite(self.frame, background, self.mask * (1-p))
            for row in range(0,self.h,12):
                shift = round(math.sin(row*1.3+p*70)*self.w*.11*p*self.intensity)
                band = np.roll(self.frame[row:row+6],shift,axis=1)
                alpha = np.roll(self.mask[row:row+6],shift,axis=1)*(1-p)
                out[row:row+6] = composite(band,out[row:row+6],alpha)
            return out
        if mode == "hologram":
            tint = cv2.addWeighted(self.frame,.25,np.full_like(self.frame,(230,226,70)),.75,0)
            scan = .45 + .55*(np.sin(self.yy*.75-p*32)>.1)
            return composite(tint,background,self.mask*scan*(1-p))
        if mode == "shadow":
            alpha = self.mask * (1-p)
            alpha = cv2.warpAffine(alpha,np.float32([[1,0,p*self.w*.16],[0,1,-p*self.h*.12]]),(self.w,self.h))
            alpha = cv2.GaussianBlur(alpha,(0,0),1+p*12)
            source = cv2.addWeighted(self.frame,max(0,1-p*3),np.full_like(self.frame,(23,22,26)),min(1,p*3),0)
            return composite(source,background,alpha)
        if mode == "portal":
            out = background.copy()
            scale = max(.015,1-p)
            matrix = cv2.getRotationMatrix2D((self.cx,self.cy),p*28,scale)
            warped = cv2.warpAffine(self.frame,matrix,(self.w,self.h))
            mask = cv2.warpAffine(self.mask,matrix,(self.w,self.h))
            out = composite(warped,out,mask)
            radius = max(8,round(self.bh*.45*math.sin(math.pi*p)))
            cv2.ellipse(out,(round(self.cx),round(self.cy)),(round(radius*.63),radius),0,0,360,(116,241,119),5,cv2.LINE_AA)
            cv2.ellipse(out,(round(self.cx),round(self.cy)),(round(radius*.63)+5,radius+5),0,0,360,(230,250,198),1,cv2.LINE_AA)
            return out
        if mode == "flame":
            vertical = (self.yy-self.y)/max(1,self.bh)
            edge = np.clip((vertical-p+.12)/.22,0,1)
            out = composite(self.frame,background,self.mask*edge)
            burn = (self.mask>.35)&(np.abs(vertical-p)<.09)
            out[burn] = (24, int(140+90*math.sin(p*20)**2),255)
            for x,y,size,_,delay,direction,speed in self.blocks[::3]:
                t=max(0,p-delay)
                if t>0:
                    px,py=int(x+direction*t*70),int(y-t*self.h*speed*.8)
                    cv2.circle(out,(px,py),max(1,int(size*(1-p)*.5)),(25,160,255),-1,cv2.LINE_AA)
            return out
        out = composite(self.frame,background,self.mask*max(0,1-p*2))
        amplitude = self.bw*.14*self.intensity
        for side in (-1,1):
            points=[]
            for i in range(16):
                y=self.y+i*self.bh/15
                x=self.cx+side*self.bw*.48+math.sin(i*7+p*75)*amplitude
                points.append((int(x),int(y)))
            cv2.polylines(out,[np.array(points,np.int32)],False,(246,202,81),4,cv2.LINE_AA)
            cv2.polylines(out,[np.array(points,np.int32)],False,(255,255,242),1,cv2.LINE_AA)
        return out