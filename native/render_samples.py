"""Render sample atlases using the same native effect implementations."""
import argparse
from pathlib import Path
import cv2
import mediapipe as mp
import numpy as np
import vanish_cam as core
from extra_effects import ExtraEffect, DURATIONS
from particles_effect import ParticleEffect, PARTICLE_SECONDS
from goku_effect import GokuTeleport, TELEPORT_SECONDS
from itachi_effect import ItachiCrowEffect, EFFECT_SECONDS as ITACHI_SECONDS
from naruto_effect import load_log, render_substitution, substitution_anchor, EFFECT_SECONDS as NARUTO_SECONDS

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("image")
    parser.add_argument("output")
    args=parser.parse_args()
    out=Path(args.output);out.mkdir(parents=True,exist_ok=True)
    frame=cv2.resize(cv2.imread(args.image),(640,360))
    s,r=core.create_tasks("normal")
    try:
        image=mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(frame,cv2.COLOR_BGR2RGB))
        mask=core.person_mask(s,image,1,640,360)
    finally:r.close();s.close()
    small=cv2.resize(frame,(160,90));binary=cv2.resize((mask>.12).astype(np.uint8)*255,(160,90))
    bg=cv2.resize(cv2.inpaint(small,binary,8,cv2.INPAINT_TELEA),(640,360))
    cv2.imwrite(str(out/"sample-background.jpg"),bg)
    np.savez_compressed(out/"sample-input.npz",frame=frame,background=bg,mask=mask)
    for mode in (*core.ALL_MODES,*DURATIONS):
        effect=None
        if mode=="particles":effect=ParticleEffect(frame,mask);duration=PARTICLE_SECONDS
        elif mode=="goku":effect=GokuTeleport(frame,bg,mask);duration=TELEPORT_SECONDS
        elif mode=="itachi":effect=ItachiCrowEffect(frame,mask);duration=ITACHI_SECONDS
        elif mode=="normal":fields=core.make_dissolve_fields(360,640);duration=core.VANISH_SECONDS
        elif mode=="naruto":log=load_log();anchor=substitution_anchor(mask);cache={};duration=NARUTO_SECONDS
        else:effect=ExtraEffect(mode,frame,mask);duration=effect.duration
        tiles=[]
        for i in range(12):
            age=duration*i/11
            if mode=="normal":tile=core.apply_dissolve(frame,bg,mask,i/11,*fields)
            elif mode=="naruto":tile=render_substitution(frame,bg,mask,log,anchor,max(.04,age),cache)
            elif mode=="goku":tile=effect.render(bg,age,False)
            else:tile=effect.render(bg,age)
            tiles.append(tile)
        atlas=np.concatenate([np.concatenate(tiles[row*4:row*4+4],axis=1) for row in range(3)],axis=0)
        cv2.imwrite(str(out/(mode+"-atlas.jpg")),atlas,[cv2.IMWRITE_JPEG_QUALITY,84])
        cv2.imwrite(str(out/(mode+"-thumb.jpg")),cv2.resize(tiles[5],(320,180)),[cv2.IMWRITE_JPEG_QUALITY,85])
        print("Rendered",mode)

if __name__=="__main__":main()