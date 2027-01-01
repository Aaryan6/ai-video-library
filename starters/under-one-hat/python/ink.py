"""Under One Hat. Coordinates in a 500-unit square. All times in seconds."""
import numpy as np, cv2, skia, math, functools
from math import sin,cos,pi,tau
from contextlib import contextmanager
cv2.setNumThreads(2)
N=1080
K=skia.ColorBLACK
O=skia.ColorSetRGB(255,153,52)
W=skia.ColorWHITE
clamp=lambda x:max(0,min(1,x))
def ease(t,a,b):
    u=clamp((t-a)/(b-a))
    return u*u*(3-2*u)
def key(t,*p):
    for (a,v),(b,w) in zip(p,p[1:]):
        if t<=b:return v+(w-v)*ease(t,a,b)
    return p[-1][1]
def pulse(t,a,d=.18):
    return sin(pi*clamp((t-a)/d))
def blink(t,*at):
    return min([1]+[1-ease(abs(t-v),.10,.016) for v in at])
@contextmanager
def tr(x=0,y=0,s=1,r=0,sy=None):
    c.save()
    c.translate(x,y)
    c.rotate(r)
    c.scale(s,s if sy is None else sy)
    yield
    c.restore()
@functools.lru_cache(None)
def paint(col,w=0):
    p=skia.Paint(Color=col, AntiAlias=True)
    if w:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(w)
        p.setStrokeCap(skia.Paint.kRound_Cap)
        p.setStrokeJoin(skia.Paint.kRound_Join)
    return p
def oval(x,y,a,b=None,col=K,r=0):
    b=a if b==None else b
    if min(a,b)<=0:return
    with tr(x,y,1,r):
        c.drawOval(skia.Rect.MakeLTRB(-a,-b,a,b),paint(col))
def path(p,col=K,w=0):
    q=skia.Path()
    q.moveTo(*p[:2])
    for a in p[2:]:
        {2:q.lineTo,4:q.quadTo,6:q.cubicTo}[len(a)](*a)
    if w==0:q.close()
    c.drawPath(q,paint(col,w))
def line(x,y,u,v,w,col=K):c.drawLine(x,y,u,v,paint(col,w))
def eyes(x,y,g,a,b,open=1,mood=0,happy=0):
    for j in [-1,1]:
        with tr(x+j*g,y,1,j*mood):
            if happy>.5:
                path([-a*.84,3,(0,-a*1.2,a*.84,3)],W,a*.29)
            else:
                oval(0,0,a*(1+.06*(1-open)),max(2,b*open),W)
def hat(x,y,s=1,r=0,sy=None):
    with tr(x,y,s,r,sy):
        path([-104,-4,(-96,-32,-91,-73,-78,-106),(-73,-125,-65,-136,-49,-137),
                (-30,-144,-24,-140,-11,-130),(6,-144,24,-145,40,-138),
                (62,-130,61,-109,68,-80),(76,-40),(0,8)])
        path([-104,-4,(-127,4,-147,5,-164,12),(-181,18,-173,35,-161,40),
                (-83,71,50,44,124,7),(148,-7,149,-38,123,-46),
                (79,-56,3,-19,-104,-4)])
def coat():
    path([-345,355,(-330,150,-255,136,-205,125),(-165,117,-113,109),
          (-137,66),(-117,70,-97,74),(-109,55,-137,44),(-112,32,-69,31),
          (74,23),(106,17,127,16),(104,40),(139,38),(127,65,98,106),
          (250,133,296,150,350,360)])
def face(tx,ty,size,op,smile=0,hair=0,mood=0,draw=True):
    path([-96,-12,(-100,-66,-60,-89,-12,-87),(54,-90,92,-63,90,0),
          (91,60,74,109,-5,110),(-81,106,-97,53,-96,-12)])
    if hair:
        with tr(-7,-79,1,0,hair):
            path([-18,5,(-25,-11,-28,-24,-45,-23),(-27,-32,-13,-18,-8,-12),
                  (-12,-23,-7,-35,7,-39),(-1,-23,0,-19,2,-14),
                  (9,-28,25,-26,36,-20),(21,-21,11,-13,10,6)])
    if draw: eyes(tx,ty,36,33.5,33.5*size,op,mood,smile)
def bang(x,y,u,s=1):
    if 0<=u<.6:
        f=key(u,(0,.05),(.1,1.2),(.19,.94),(.25,1),(.46,1),(.56,0))
        with tr(x,y,s*f,12):
            oval(0,-70,16,28,W)
            oval(0,-18,10,10,W)
def spray(x,y,u,s=1,n=6):
    if 0<=u<.48:
        f=u/.48
        for i in range(n):
            j=(-1)**i
            a=32+22*(i//2)+12*cos(i*12)
            b=40+22*sin(i*3.7+1)
            oval(x+j*(3+a*f)*s,y+s*(-4*b*f*(1-f)+43*f*f),s*(1-f)*3.7,s*(1-f)*8,W,j*(48+78*f))
def drop(x,y,s):
    with tr(x,y,s):
        path([0,-24,(-1,-17,-9,-6,-9,0),(-9,13,9,13,9,0),(9,-6,2,-14,0,-24)],W)
def flicks(x,y,scale,t):
    with tr(x,y,scale):
        for j in [-1,1]:
            for i in range(2):
                yy=-18+i*22+sin(t*44+i)*4
                line(j*8,yy,j*(23+6*i),yy-15+i*11,4,W)
rng=np.random.default_rng(78)
rainset=rng.random((125,5))
def rain(t,n,front=False,roof=None):
    for i,(x,y,v,l,a) in enumerate(rainset[90:90+n] if front else rainset[:n]):
        yy=(y*610+t*(620+410*v))%610-60
        xx=(x*545-yy*.148)%545-12
        if roof and roof(xx,yy):continue
        w=1.2+1.6*a if front else 1+1.1*a
        h=(8+18*l) if front else 9+18*l
        oval(xx,yy,w/2,h/2,W,9)
def street(t,y):
    path([-10,y+3,(130,y-4,311,y+4,510,y-2),(510,510),(-10,510)])
    for i,(x,u,v,l,a) in enumerate(rainset[30:51]):
        f=(t*(1.4+l)+u*7)%1
        yy=y+6+v*(491-y)
        xx=x*500
        if f<.48:
            oval(xx,yy,(7+34*l)*f*2,1.7-f*2,W)
        if f<.22:
            for j in (-1,1):
                oval(xx+j*f*56,yy-32*f,1.2,2,W,45*j)
def behind(t,n=38):
    c.clear(O)
    rain(t,n)
def sleeve(x,y,u,v,width):
    with tr(x,y,1,math.degrees(math.atan2(v-y,u-x))):
        d=math.hypot(u-x,v-y)
        with tr(0,0,width):
            a=d/width
            path([-.4,-.62,(a*.48,-.61,a-.27,-.4),(a-.28,.4),(-.4,.65)])
            oval(a-.19,0,.31,.29)
            oval(a+.01,-.1,.24,.17)
            oval(a-.25,-.19,.24,.15,K,-35)
def portrait(t,lift=False):
    a=t-7.5 if lift else t
    step=abs(sin(a*tau*1.04+.55))*(1-ease(a,1.4,1.95))
    if lift:step=0
    behind(t,22 if not lift else 35)
    see=ease(a,1.63,1.8) if not lift else 1
    look=ease(a,.65,.8) if lift else 0
    up=ease(a,1.58,2.38) if lift else 0
    shock=pulse(a,1.62,.37) if not lift else 0
    sway=sin(a*6)*step*6
    zoom=1+.055*see if not lift else .86-.08*up
    with tr(250+sway-22*see+45*up,(238 if not lift else 263)-step*9-14*shock+7*sin(t*4)+18*up,zoom):
        coat()
        angle=2*step-3*shock+see*key(a,(1.7,0),(2.25,11),(2.75,6),(3.4,9))
        if lift: angle=8-14*look+12*up
        with tr(0,0,1,angle):
            x=13*see-32*look+32*up
            y=13*see-36*look+35*up
            face(x,y,1,1,hair=ease(up,.06,.46),draw=False)
            if not lift:
                hat(0,-37+5*pulse(a,.27))
                if a<.27:drop(114,-215+a*500,1.1)
                spray(114,-79,a-.27,.85)
                bang(110,-82,a-1.67,1.07)
                if 1.71<a<2.17:
                    f=1-(a-1.71)/.46
                    for i in range(3):oval(144+20*i-28*f,23+39*i-50*f,5*f,9*f,W,-47)
            else:
                grip=ease(a,.94,1.50)
                hx=key(a,(1.51,0),(1.68,-9),(2.14,-13),(2.78,-540))
                hy=key(a,(1.5,-37),(1.62,-28),(2.15,-187),(2.78,-90))
                r=key(a,(1.58,0),(2.2,-12),(2.78,23))
                hat(hx,hy,1,r)
                dx=hx-142*cos(r*pi/180)-21*sin(r*pi/180)
                dy=hy-142*sin(r*pi/180)+21*cos(r*pi/180)
                if grip>0:
                    sleeve(-235,254,dx*grip-300*(1-grip)-40*pulse(a,.95,.52),dy*grip+275*(1-grip),110)
                if .9<a<1.46:bang(131,-105,a-.9,.76)
            eyes(x,y,36,33.5,33.5*(1+.16*shock-.23*look+.23*up),blink(a,*([.55,1.58,2.56] if lift else [.84,1.55,2.65])),6*look)
    rain(t,4,True,lambda x,y:140<x<343 and 100<y<340)

def cat(t,x,y,s=1,tilt=0,op=1,flat=0,smile=0,gx=0,gy=0,meow=0,draw=True,sy=1):
    with tr(x,y,s,0,s*sy):
        with tr(34,97,1,-10+9*sin(6*t)):
            path([0,0,(80,17,65,-48,99,-58),(114,-63,119,-50,110,-44)],K,19)
        path([-42,18,(-63,42,-74,91,-62,111),(-44,123,52,123,63,111),
              (71,75,61,44,40,14)])
        oval(-35,108,33,13)
        oval(36,108,33,13)
        with tr(0,0,1,tilt):
            oval(0,-2,79,61)
            for j in [-1,1]:
                with tr(0,0,j,0,1):
                    with tr(50,-33,1,flat*56):
                        path([-26,-19,(2,-45,26,-70,28,-64),(32,-34,28,6,24,26)])
                    path([62,-3,(89,-4),(78,8),(90,14),(56,33)])
                    line(62,13,104,6,3)
                    line(64,18,99,28,3)
            if draw:eyes(gx,gy,28,21,23-.9*flat*9,op,flat*18-5,smile)
            if meow>.1: oval(gx,gy+30,5*meow,8*meow,W)
        if not smile:
            for j in [-1,1]:
                path([j*20,88,(j*15,106,j*18,112)],O,2.6)
def kitten(t,gift=False):
    a=t-(10.5 if gift else 3.5)
    behind(t,54)
    street(t,451)
    # A heavy drop forms on a broken downspout.
    if not gift:
        path([314,-5,(324,37),(336,38),(340,51),(219,51),(219,25),
              (245,24),(246,-5)])
        path([213,44,(257,44),(258,64),(212,65)])
        for u in [1.20,2.62]:
            f=a-u
            if -.91<=f<0:
                drop(235,67+14*ease(f,-.91,-.44)+188*ease(f,-.41,.10),key(f,(-.91,.25),(-.42,1.48),(0,1.15)))
            spray(235,268,f,1.15,8)
    hit=(pulse(a,1.17,.48)+pulse(a,2.59,.44)) if not gift else 0
    shy=ease(a,2.94,3.32) if not gift else 1
    cover=ease(a,1.56,2.1) if gift else 0
    shiver=(1-cover)*(1-hit)
    flat=.35+.6*hit-.29*shy+.15*cos(33*a)*shiver
    meow=pulse(a,1.91,.40) if not gift else pulse(a,1.20,.31)
    height=1-.20*hit-.07*meow+.014*sin(a*37)*shiver-.74*cover
    op=blink(a,*([.51,1.82] if gift else [.45,1.34,2.75,3.71]))
    if hit>.35:op=0
    with tr(253,451):
        cat(t,shiver*2.5*sin(45*a),-120*height,1,-3+4*hit-8*shy+3*meow,op,flat,
            0,-13*shy,-6*shy,meow,sy=height)
        if not gift and (.1<a<.81 or 1.79<a<2.22):
            for j in [-1,1]:
                for i in range(2):
                    path([j*(102+14*i),-157,(j*(110+14*i),-144+7*sin(33*a),j*(104+14*i),-128),(j*(101+14*i),-117)],K,3)
    if gift:
        x=key(a,(0,-194),(.86,269),(1.53,266),(2.08,265),(4,266))
        y=key(a,(0,34),(1.04,182),(1.43,169),(2.07,416),(2.21,396),(2.39,410),(2.98,410),(3.15,398),(3.29,410),(3.77,410),(4,418))
        r=key(a,(0,24),(.96,-1),(1.5,1),(2.07,9),(2.22,12),(2.37,8),(2.98,8),(3.16,3),(3.3,8))
        hat(x,y,1.13,r)
        if a<2.83:
            out=ease(a,2.17,2.78)
            dx=x-152*cos(r*pi/180)-24*sin(r*pi/180)-400*out
            dy=y-152*sin(r*pi/180)+24*cos(r*pi/180)-105*out
            sleeve(-370,dy-277,dx,dy,139)
        spray(395,444,a-2.06,.78)
        spray(107,444,a-2.06,.64)
        if a>3.05:
            with tr(245,410,1,0,1):
                pop=ease(a,3.05,3.23)
                eyes(0,-3,26,18,19*pop,blink(a,3.57),0)
    rain(t,6,True,lambda x,y: 164<x<350 and 230<y<455)
def smallman(t,x,y,walk,turn,flinch,smile,bl):
    f=t*2*pi*1.11
    with tr(x,y):
        for j in [1,-1]:
            foot=j*cos(f)*30*walk+j*12
            lift=max(0,j*sin(f))*21*walk
            knee=foot*.43-14*walk-lift*.5
            path([j*12,-82,(knee,-46-lift*.31),(foot,-14-lift)],K,19)
            oval(foot-6,-9-lift,19,11,K,-lift*.46)
        with tr(0,7*abs(cos(f))*walk+flinch):
            path([-38,-154,(-62,-178),(-26,-171),(40,-168),(54,-175),(40,-148),
                  (54,-87,70,-59),(46,-60),(51,-51),(-56,-55),(-48,-102,-38,-154)])
            for j in [-1,1]:
                u=j*(35+sin(f)*22*walk)
                path([j*22,-138,(j*41,-112,u,-86)],K,24)
                oval(u,-84,10,15)
            with tr(-2,-194,.408,4*turn):
                face(-15+30*turn-14*smile,4-25*smile,1.05,bl,0,1)
def wide(t):
    a=t-14.5
    behind(t,63)
    street(t,424)
    walk=1-ease(a,1.55,2.29)
    turn=ease(a,1.98,2.38)
    x=key(a,(-.60,306),(.9,206),(2.28,126))
    land=4.66
    flinch=key(a,(4.58,0),(4.73,17),(4.89,-5),(5.19,0))
    smallman(a,x,424,walk,turn,flinch,ease(a,4.18,4.68),blink(a,1.9,4.73,5.43))
    cx=key(a,(0,420),(.35,420),(.89,367),(1.49,307),(2.12,256),(3.59,256),(3.81,260),(4.69,125))
    hop=sum(pulse(a,v,.51) for v in [.35,.95,1.57])
    anticipation=ease(a,2.52,2.94)-ease(a,3.37,3.79)
    crouch=pulse(a,3.51,.38)
    j=clamp((a-3.81)/.85)
    y=424-hop*45-222*j-4*j*(1-j)*128+flinch
    if a>=4.66:y=202+flinch
    high=.28+.72*anticipation-.12*crouch+.72*ease(a,3.76,3.97)
    tilt=7-10*hop-7*anticipation-22*sin(pi*j)+8*pulse(a,4.68,.28)
    sy=high+.16*sin(pi*j)
    with tr(cx,y,.41,0):
        if a>2.49:
            cat(t,0,-120*sy,1,0,blink(a,3.41,4.75),0,0,-7,10,draw=False,sy=sy)
        off=key(a,(2.44,0),(2.94,-36),(3.35,-36),(3.75,0),(4.04,-33))
        hat(12,-109*sy+off,1.07,tilt)
        eyes(-7,-110*sy,28,21,22,blink(a,.24,2.34,3.41,3.77,4.75))
    if 2.12<a<2.69: bang(x+55,211,a-2.12,.62)
    for v,px in [(.86,367),(1.46,307),(2.08,256),(3.81,260)]:
        spray(px,417,a-v,.52)
    spray(121,193,a-land,.69)
    rain(t,8,True)
def end(t):
    a=t-20.25
    behind(t,29)
    phase=max(0,a-1.47)*2*pi*1.2
    walk=ease(a,1.44,1.99)
    with tr(250+walk*sin(phase)*14,337+5*sin(a*5)-walk*abs(sin(phase))*18,.71,1.9*sin(phase)):
        coat()
        joy=ease(a,.96,1.14)
        face(0,-32+28*joy,1,blink(a,.96,2.68),joy,0)
        with tr(0,-80+sin(a*5+.3)*3,1,-7*pulse(a,.53,.49)-walk*5*cos(phase)):
            cat(t,0,-108,1,0,blink(a,.33,.99),0,joy,0,13*(1-joy),draw=False)
            hat(8,-154,1.02,2+sin(phase)*walk*3)
            eyes(0,-108+13*(1-joy),28,21,23,blink(a,.33,.99),0,joy)
            for j in [-1,1]:
                with tr(39*j,-14,1,12*j):
                    oval(0,0,20,27)
                    path([-17,8,(-11,23,10,25,16,9)],O,2.8)
                    for v in [-5,6]:line(v,13,v,18,2,O)
        if 1.20<a<2.17:
            u=(a-1.20)/.97
            with tr(205+24*u,-154-96*u,1.35*sin(pi*u)**.45,12):
                path([0,31,(-5,22,-37,1,-32,-17),(-27,-37,-4,-34,0,-14),
                      (6,-37,32,-36,32,-14),(32,3,10,21,0,31)],W)
    rain(t,5,True,lambda x,y:150<x<343 and y<450)

@functools.lru_cache(maxsize=6)
def grain(i):
    gen=np.random.default_rng(396+i)
    grid=np.indices((N,N),np.float32)[::-1].transpose(1,2,0).copy()
    for size,power in [(92,.44),(258,.32),(647,.17)]:
        grid+=cv2.resize(gen.normal(size=(size,size,2)).astype('float32'),(N,N),interpolation=cv2.INTER_CUBIC)*(power*N/500)
    return cv2.convertMaps(grid,None,cv2.CV_16SC2)
def frame(i):
    global c
    surf=skia.Surface(N,N)
    c=surf.getCanvas()
    c.scale(N/500,N/500)
    t=i/24
    if t<3.5:portrait(t)
    elif t<7.5:kitten(t)
    elif t<10.5:portrait(t,True)
    elif t<14.5:kitten(t,True)
    elif t<20.25:wide(t)
    else:end(t)
    im=surf.makeImageSnapshot().toarray(colorType=skia.ColorType.kBGRA_8888_ColorType)
    return cv2.remap(im,*grain((i//3)%6),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
