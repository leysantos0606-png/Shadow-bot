from PIL import Image, ImageDraw, ImageFilter
import math, os, random

OUT = '/home/ubuntu/Shadow-bot/arquivos/gifs'
os.makedirs(OUT, exist_ok=True)
W = H = 480


def make_gif(filename, mode):
    frames=[]
    for frame in range(18):
        im=Image.new('RGB',(W,H),(8,4,18))
        p=im.load()
        for y in range(H):
            for x in range(W):
                if mode == 0:
                    r=int(18+45*(y/H)+35*math.sin(frame/5+x/90)**2)
                    g=int(3+9*(1-y/H))
                    b=int(35+65*(1-y/H)+25*math.sin(x/80+frame/4)**2)
                elif mode == 1:
                    r=int(35+70*(1-y/H)+30*math.sin(frame/4+y/60)**2)
                    g=int(3+8*(y/H))
                    b=int(13+22*(x/W))
                else:
                    r=int(10+25*(x/W)+20*math.sin(frame/4+y/70)**2)
                    g=int(4+8*(1-y/H))
                    b=int(25+70*(y/H)+20*math.sin(x/70+frame/4)**2)
                p[x,y]=(max(0,min(255,r)),max(0,min(255,g)),max(0,min(255,b)))
        glow=Image.new('RGBA',(W,H),(0,0,0,0))
        d=ImageDraw.Draw(glow)
        cx=240+int(65*math.sin(frame/5))
        cy=220+int(35*math.cos(frame/4))
        color=[(214,28,83,125),(176,36,146,115),(44,105,218,110)][mode]
        for rad in range(125,8,-8):
            a=int(color[3]*(1-rad/145)**0.4)
            d.ellipse((cx-rad,cy-rad,cx+rad,cy+rad),fill=(color[0],color[1],color[2],a))
        # pétalas abstratas, sem figuras humanas ou nudez
        for i in range(9):
            a=frame/7+i*math.pi*2/9
            px=cx+int(110*math.cos(a)); py=cy+int(75*math.sin(a))
            d.ellipse((px-28,py-12,px+28,py+12),fill=(230,35,95,55))
        glow=glow.filter(ImageFilter.GaussianBlur(15))
        im=Image.alpha_composite(im.convert('RGBA'),glow)
        d=ImageDraw.Draw(im)
        d.rounded_rectangle((24,24,W-24,H-24),radius=22,outline=(205,45,105,130),width=2)
        d.text((W//2, H-55), 'SHADOW GARDEN  •  +18', anchor='mm', fill=(240,210,230,190))
        frames.append(im.convert('P',palette=Image.Palette.ADAPTIVE))
    frames[0].save(os.path.join(OUT,filename),save_all=True,append_images=frames[1:],duration=90,loop=0,optimize=True)

for i,name in enumerate(['sensual-neon.gif','rosas-sombrias.gif','luzes-rubi.gif']):
    make_gif(name,i)
print('GIFs criados em',OUT)
