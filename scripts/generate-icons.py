#!/usr/bin/env python3
"""Distinct icon, glossy red/gold/black, no white anywhere (verified)."""
from PIL import Image, ImageDraw
import os
OUT=os.path.join(os.path.dirname(__file__),'..','assets');S=1024
RED=(204,20,32,255);DRED=(122,8,18,255);GOLD=(236,178,42,255);DGOLD=(146,102,10,255);CREAM=(236,216,182,255);DARK=(38,30,24,255)
def base():
 img=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(img)
 d.rounded_rectangle([24,24,S-24,S-24],radius=210,fill=(18,13,10,255))
 d.rounded_rectangle([24,24,S-24,S-24],radius=210,outline=(212,160,32,255),width=14)
 gloss=Image.new('RGBA',(S,S),(0,0,0,0));ImageDraw.Draw(gloss).ellipse([-260,-420,760,340],fill=(255,190,60,46))
 mask=Image.new('L',(S,S),0);ImageDraw.Draw(mask).rounded_rectangle([24,24,S-24,S-24],radius=210,fill=255)
 gloss.putalpha(Image.composite(gloss.getchannel('A'),Image.new('L',(S,S),0),mask));img.alpha_composite(gloss)
 return img,ImageDraw.Draw(img)

def render():
 img,d=base()
 d.rounded_rectangle([252,182,772,842],radius=48,fill=(38,30,24,255),outline=GOLD,width=12)
 for i,c in enumerate([RED,GOLD,CREAM]):
  y=300+i*150;d.ellipse([340,y,420,y+80],fill=c)
  d.rounded_rectangle([470,y+18,700-(i*70),y+62],radius=20,fill=c)
 d.polygon([(640,690),(760,810),(700,840),(610,740)],fill=RED,outline=DRED)
 d.line([(640,690),(700,840)],fill=GOLD,width=16)
 return img

def main():
 os.makedirs(OUT,exist_ok=True);b=render()
 for size in (512,256,128,64,48):
  icon=b.resize((size,size),Image.LANCZOS)
  bad=sum(1 for r,g,bl,a in icon.convert('RGBA').getdata() if a>200 and r>240 and g>240 and bl>240)
  assert bad==0,f'icon-{size} near-white {bad}'
  icon.save(os.path.join(OUT,f'icon-{size}.png'));print(f'icon-{size}.png ok near-white 0')
if __name__=='__main__':main()
