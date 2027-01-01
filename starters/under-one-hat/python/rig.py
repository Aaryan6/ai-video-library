"""Jointed shadow characters for Under One Hat. 500-unit square, seconds, y points down."""
import numpy as np, cv2, skia, math, functools
from math import sin,cos,pi,tau,hypot,atan2,degrees,radians
from contextlib import contextmanager
cv2.setNumThreads(1)
N=1080
c=None
K=skia.ColorBLACK
O=skia.ColorSetRGB(255,153,52)
W=skia.ColorWHITE
RUST=skia.ColorSetRGB(226,112,31)
SUN=skia.ColorSetRGB(255,204,109)
# ------------------------------------------------------------------ timing
clamp=lambda x,a=0,b=1:max(a,min(b,x))
lerp=lambda a,b,u:a+(b-a)*u
def mix(a,b,u):return tuple(lerp(p,q,u) for p,q in zip(a,b))
def ease(t,a=0,b=1):
    u=clamp((t-a)/(b-a));return u*u*(3-2*u)
def key(t,*p):
    for (a,v),(b,w) in zip(p,p[1:]):
        if t<=b:
            u=ease(t,a,b)
            return mix(v,w,u) if isinstance(v,tuple) else v+(w-v)*u
    return p[-1][1]
def pulse(t,a,d=.18):return sin(pi*clamp((t-a)/d))
def hit(t,a,d=.5,w=22):
    """An impact that rings and dies. Peaks just after a."""
    u=t-a
    return 0 if u<0 else math.exp(-u*5/d)*sin(u*w)
def back(t,a,d=.4,k=1.7):
    """Ease out with a little overshoot."""
    u=clamp((t-a)/d)-1
    return 1+(k+1)*u**3+k*u*u
def blink(t,*at):return min([1]+[1-ease(abs(t-v),.10,.016) for v in at])
# ------------------------------------------------------------------ drawing
@contextmanager
def tr(x=0,y=0,s=1,r=0,sy=None):
    c.save();c.translate(x,y);c.rotate(r);c.scale(s,s if sy is None else sy)
    yield
    c.restore()
@functools.lru_cache(None)
def paint(col,w=0):
    p=skia.Paint(Color=col,AntiAlias=True)
    if w:
        p.setStyle(skia.Paint.kStroke_Style);p.setStrokeWidth(w)
        p.setStrokeCap(skia.Paint.kRound_Cap);p.setStrokeJoin(skia.Paint.kRound_Join)
    return p
def oval(x,y,a,b=None,col=K,r=0):
    b=a if b is None else b
    if min(a,b)<=0:return
    with tr(x,y,1,r):c.drawOval(skia.Rect.MakeLTRB(-a,-b,a,b),paint(col))
def path(p,col=K,w=0):
    q=skia.Path();q.moveTo(*p[:2])
    for a in p[2:]:{2:q.lineTo,4:q.quadTo,6:q.cubicTo}[len(a)](*a)
    if w==0:q.close()
    c.drawPath(q,paint(col,w))
def ring(x,y,r,w,col=K):c.drawCircle(x,y,r,paint(col,w))
@contextmanager
def window(x0,y0,x1,y1):
    """Draw only inside this box."""
    c.save();c.clipRect(skia.Rect.MakeLTRB(x0,y0,x1,y1))
    yield
    c.restore()
@contextmanager
def hole(x0,y0,x1,y1,round=False):
    """Draw everywhere except inside this box or ellipse."""
    c.save();p=skia.Path();r=skia.Rect.MakeLTRB(x0,y0,x1,y1)
    if round:p.addOval(r)
    else:p.addRect(r)
    c.clipPath(p,skia.ClipOp.kDifference,True)
    yield
    c.restore()
def iris(x,y,r):
    """Black everywhere except a circle."""
    p=skia.Path();p.addCircle(x,y,max(0,r));p.setFillType(skia.PathFillType.kInverseEvenOdd);c.drawPath(p,paint(K))
def line(x,y,u,v,w,col=K):c.drawLine(x,y,u,v,paint(col,w))
def shape(pts,col=K,w=0,closed=True,k=.34):
    """Smooth outline through pts. A third value of 1 makes a sharp corner."""
    n=len(pts);P=[(p[0],p[1]) for p in pts]
    sharp=[len(p)>2 and p[2] for p in pts]
    def tan(i):
        if sharp[i]:return 0,0
        a=P[(i-1)%n] if closed or i>0 else P[i]
        b=P[(i+1)%n] if closed or i<n-1 else P[i]
        d=hypot(b[0]-a[0],b[1]-a[1]) or 1
        return (b[0]-a[0])/d,(b[1]-a[1])/d
    q=skia.Path();q.moveTo(*P[0])
    for i in range(n if closed else n-1):
        j=(i+1)%n;a=P[i];b=P[j];L=hypot(b[0]-a[0],b[1]-a[1])*k
        u=tan(i);v=tan(j)
        q.cubicTo(a[0]+u[0]*L,a[1]+u[1]*L,b[0]-v[0]*L,b[1]-v[1]*L,*b)
    if closed:q.close()
    c.drawPath(q,paint(col,w))
def curve(pts,n=9):
    P=np.array([pts[0]]+list(pts)+[pts[-1]],float);out=[]
    for i in range(1,len(P)-2):
        a,b,d,e=P[i-1:i+3]
        for u in np.linspace(0,1,n,endpoint=False):
            out.append(.5*(2*b+(d-a)*u+(2*a-5*b+4*d-e)*u*u+(3*b-a-3*d+e)*u**3))
    out.append(P[-2]);return np.array(out)
def limb(pts,rad,col=K,n=9):
    """A tapered, bendy limb through pts with a radius at each."""
    Q=curve(pts,n);r=np.interp(np.linspace(0,len(pts)-1,len(Q)),range(len(rad)),rad)
    d=np.gradient(Q,axis=0);d/=np.maximum(1e-6,np.hypot(d[:,0],d[:,1]))[:,None]
    m=np.stack([-d[:,1],d[:,0]],1)*r[:,None]
    q=skia.Path();q.addPoly([skia.Point(*map(float,p)) for p in np.vstack([Q+m,(Q-m)[::-1]])],True)
    p=paint(col);c.drawPath(q,p)
    for (x,y),s in zip(Q,r):
        if s>.6:c.drawCircle(float(x),float(y),float(s),p)
def ik(a,b,l1,l2,bend):
    """Joint between a and b. bend +1 puts it behind a hanging arm, -1 in front."""
    dx,dy=b[0]-a[0],b[1]-a[1];d=max(1e-3,hypot(dx,dy))
    if d>.985*(l1+l2):k=d/(.985*(l1+l2));l1*=k;l2*=k
    d2=max(d,abs(l1-l2)+.01)
    m=(l1*l1-l2*l2+d2*d2)/(2*d2);h=math.sqrt(max(0,l1*l1-m*m))*bend
    return a[0]+dx/d*m-dy/d*h,a[1]+dy/d*m+dx/d*h
# ------------------------------------------------------------------ faces
def eyes(x,y,g,a,b,op=1,lid=0,ang=0,low=0,happy=0):
    """lid and low cover the eye from above and below. ang>0 angry, <0 worried."""
    for j in (-1,1):
        with tr(x+j*g,y):
            if happy>.5:
                path([-a*.84,a*.2,(0,-a*1.15,a*.84,a*.2)],W,a*.3);continue
            h=max(a*.07,b*op)
            if lid>.02 or low>.02:
                # cut the white itself, so no outline is left behind the lid
                c.save()
                if lid>.02:
                    y0=-h+2*h*lid;m=skia.Matrix();m.setRotate(-j*ang,0,y0)
                    q=skia.Path();q.addRect(skia.Rect.MakeLTRB(-4*a,y0,4*a,y0+6*b));q.transform(m);c.clipPath(q,doAntiAlias=True)
                if low>.02:
                    q=skia.Path();y1=h*(2-2*low)+a*.9;q.addOval(skia.Rect.MakeLTRB(-1.5*a,y1-.95*a,1.5*a,y1+.95*a));c.clipPath(q,skia.ClipOp.kDifference,True)
                oval(0,0,a,h,W);c.restore()
            else:oval(0,0,a*(1+.06*(1-op)),h,W)
def hat(x,y,s=1,r=0,sy=None):
    with tr(x,y,s,r,sy):
        path([-104,-4,(-96,-32,-91,-73,-78,-106),(-73,-125,-65,-136,-49,-137),(-30,-144,-24,-140,-11,-130),
              (6,-144,24,-145,40,-138),(62,-130,61,-109,68,-80),(76,-40),(0,8)])
        path([-104,-4,(-127,4,-147,5,-164,12),(-181,18,-173,35,-161,40),(-83,71,50,44,124,7),
              (148,-7,149,-38,123,-46),(79,-56,3,-19,-104,-4)])
# ------------------------------------------------------------------ the detective
def skull(hair=True,wind=0,flat=0):
    shape([(-92,-8),(-84,-58),(-44,-88),(8,-92),(60,-80),(88,-40),(91,10),(80,68),(38,106),(-30,108),(-78,74)])
    if hair:
        for j in (-1,1):oval(j*96,18,15,22,K,j*-14)
        w=wind*26;f=1-.45*flat
        H=lambda x,y,q=0:(x+w*(-y-40)/60,-50+(y+50)*f,q)
        # a quiff that has lost its hat, with two strays at the back
        shape([(-90,24),(-97,-20),H(-97,-62),H(-88,-88),H(-116,-104,1),H(-80,-106),H(-58,-122),H(-76,-146,1),H(-34,-132),H(4,-142),
               H(40,-163),H(84,-164),H(124,-140,1),H(99,-132),H(88,-112),H(95,-84),H(99,-50),(97,-14),(90,24),(0,-30)],k=.34)
def collar(up=0):
    """The torn, turned-up collar in the reference."""
    path([-122,128,(-116,104),(-139,62-up),(-120,66,-98,73-up*.4),(-112,52,-141,40-up),(-112,27-up,-66,30),
          (0,10),(70,22),(104,18-up,128,12-up),(108,38-up*.5),(143,35-up),(130,66,101,104),(112,128)])
def man_head(look=(0,0),tilt=0,op=1,lid=0,ang=0,low=0,happy=0,hat_at=None,wind=0,flat=0,shock=0,rider=None):
    with tr(0,60,1,tilt):
        with tr(0,-60):
            lx,ly=look
            with tr(lx*.25,ly*.2):
                skull(hat_at is None,wind,flat)
            if hat_at is not None:hat(*hat_at)
            if rider:rider()
            r=33.5*(1+.13*shock)
            eyes(lx,ly,36-.05*abs(lx)+2*shock,r-abs(lx)*.05,r,op,lid,ang,low,happy)
def shoulders(l=0,r=0,drop=0):
    """Bust from the reference. l and r lift each shoulder."""
    shape([(-360,420,1),(-338,262-l*.9),(-276,178-l),(-196,133-l*.75),(-112,112-l*.2),(0,90),(108,106-r*.2),
           (200,126-r*.75),(282,168-r),(344,254-r*.9),(366,420,1)])
def hand(x,y,r,s=1,pose='relax',flip=1):
    """Fingers point along +x."""
    with tr(x,y,s,r,s*flip):
        oval(0,0,21,20)
        if pose=='fist':
            shape([(-14,-20),(14,-23),(28,-10),(27,12),(10,22),(-14,18)]);return
        fan={'relax':[(-10,18),(0,8),(9,-2),(17,-12)],'grip':[(-13,10),(-4,4),(5,-2),(14,-8)],
             'open':[(-15,-34),(-6,-11),(5,10),(14,32)]}[pose]
        L={'relax':28,'grip':36,'open':38}[pose]
        for i,(b,a) in enumerate(fan):
            l=L-(3,0,2,8)[i];a=radians(a);curl=radians({'relax':26,'grip':34,'open':-6}[pose])
            m=(9+l*.55*cos(a),b+l*.55*sin(a))
            limb([(6,b*.8),m,(m[0]+l*.55*cos(a+curl),m[1]+l*.55*sin(a+curl))],[8,7.5,6])
        th={'relax':[(-4,-14),(10,-27),(24,-27)],'grip':[(-6,12),(6,25),(21,27)],'open':[(-8,-12),(-4,-34),(6,-50)]}[pose]
        limb(th,[8.5,8,6.5])
def mitt(x,y,r,pose='relax',flip=1):
    """The same hand, simplified for full figures."""
    with tr(x,y,1,r,flip):
        if pose=='fist':oval(3,0,11.5,10.5);return
        if pose=='open':
            oval(0,0,9.5,9)
            for a,l in ((-38,17),(-13,21),(12,21),(37,17)):a=radians(a);line(3*cos(a),3*sin(a),l*cos(a),l*sin(a),6.4)
            line(-2,-4,1,-18,6.4);return
        limb([(0,0),(9,1),(18,4)],[10,9,5.5]);limb([(0,-5),(8,-11),(14,-9)],[5,4,3])
def shoe(x,y,r):
    with tr(x,y,1,r):
        shape([(-9,-12),(-14,0),(-15,9,1),(-3,9),(1,7),(12,9),(33,9,1),(37,2),(25,-5),(10,-13)])
def man(x,y,s=1,dir=1,hip=(0,-128),lean=0,hd=(0,0),tilt=0,feet=((-13,0,0),(15,0,0)),arms=(None,None),
        tail=0,sway=0,flare=0,front=False,arch=0,sq=1,face=None,bend=(-1,-1),top=None):
    """feet: x, lift, angle. arms: x, y, elbow, hand pose, hand angle. Local units, soles at 0."""
    with tr(x,y,s*dir,0,s*sq):
        if front:bend=(.38,-.38)
        H=np.array(hip,float);a=radians(lean);up=np.array([sin(a),-cos(a)]);v=np.array([cos(a),sin(a)])
        C_=H+up*72+v*arch
        so=(-15,15) if front else (-10,10)
        for i,(fx,l,r) in enumerate(feet):
            A=(fx,-9-l);B=(H[0]+so[i],H[1]+14);k=ik(B,A,54,53,bend[i])
            limb([B,k,A],[12,9,7]);shoe(A[0],A[1],r) if not front else shape(
                [(A[0]-11,A[1]-8),(A[0]-16,A[1]+7),(A[0],A[1]+10+2*(r>0)),(A[0]+16,A[1]+7),(A[0]+11,A[1]-8)])
        P=lambda o,p,q,*k:tuple(o+v*p+up*q)+k
        # coat: square shoulders, belted waist, two loose tails
        L=74
        hb=(H[0]-50-flare-tail*60+sway,H[1]+L-tail*48)
        hf=(H[0]+48+flare-tail*14+sway,H[1]+L-tail*8)
        mid=(H[0]+4-tail*34+sway*1.2,H[1]+L-10-tail*20)
        shape([P(C_,-17,24,1),P(C_,-40,17),P(C_,-51,9),P(C_,-51,-6),P(C_,-42,-34),P(H,-27,20),P(H,-29,8),
               (H[0]-41-flare*.6-tail*30+sway*.5,H[1]+36-tail*18),(*hb,1),(lerp(hb[0],mid[0],.5),lerp(hb[1],mid[1],.5)+6+tail*5),
               (*mid,1),(lerp(hf[0],mid[0],.45),hf[1]+5),(*hf,1),(H[0]+40+flare*.6-tail*5+sway*.5,H[1]+32),
               P(H,29,8),P(H,27,20),P(C_,42,-34),P(C_,51,-6),P(C_,51,9),P(C_,40,17),P(C_,17,24,1)])
        # loose belt end
        limb([P(H,-24,13),(H[0]-38-tail*22,H[1]-2-tail*8),(H[0]-42-tail*40+sway,H[1]+16-tail*18)],[4,3.6,3])
        for i,arm in enumerate(arms):
            S=np.array(P(C_,(-40,39)[i],3))
            if arm is None:arm=(C_[0]+(-60,60)[i]-sin(a)*50,C_[1]+89,(1,-1)[i],'relax',90)
            hx,hy,b,ps,ha=arm
            e=ik(S,(hx,hy),49,47,b)
            limb([S,e,(hx,hy)],[14,11.5,10.5])
            if ps:
                q=atan2(hy-e[1],hx-e[0])
                # a wide cuff, then the hand
                w=(-sin(q)*13,cos(q)*13);o=(hx-cos(q)*9,hy-sin(q)*9)
                shape([(o[0]+w[0],o[1]+w[1],1),(hx+cos(q)*4+w[0]*1.05,hy+sin(q)*4+w[1]*1.05,1),
                       (hx+cos(q)*4-w[0]*1.05,hy+sin(q)*4-w[1]*1.05,1),(o[0]-w[0],o[1]-w[1],1)])
                mitt(hx+cos(q)*9,hy+sin(q)*9,ha if ha is not None else degrees(q),ps,1 if i==0 else -1)
        nx,ny=C_+up*55+np.array(hd)
        with tr(nx,ny,.4,lean*.45):
            with tr(-hd[0]*1.1,-hd[1]*.8,1,lean*.3):collar()
            if not top:man_head(**dict(dict(look=(16,0) if not front else (0,0),tilt=tilt),**(face or {})))
            else:top()
def step(ph,stride=66,st=.58,lift=20,heel=38,toe=-22):
    """One foot of a walk. ph 0 is heel strike in front."""
    ph%=1
    if ph<st:
        u=ph/st;q=ease(u,.68,1)
        return stride*(.5-u),13*q,toe*(1-ease(u,0,.2))+heel*q
    u=(ph-st)/(1-st)
    return stride*(-.5+ease(u)*.7+u*.3),13*(1-u)+lift*sin(pi*u),heel*(1-ease(u,0,.6))+toe*ease(u,.55,1)
def walking(p,amt=1,stride=66,lean=6,pockets=True,tail=None):
    """p counts full cycles, two footfalls each."""
    a=step(p,stride*amt,lift=20*amt,heel=38*amt,toe=-22*amt);b=step(p+.5,stride*amt,lift=20*amt,heel=38*amt,toe=-22*amt)
    bob=5*amt*cos(4*pi*(p-.06))
    d=dict(hip=(0,-126+bob),lean=lean,feet=((a[0]-4*(1-amt)*2.5,a[1],a[2]),(b[0]+4*(1-amt)*3.5,b[1],b[2])),
           sway=-5*sin(tau*p)*amt,tail=.10*amt+.05*amt*sin(4*pi*p),hd=(2,2*cos(4*pi*(p-.14))*amt))
    sw=cos(tau*p)*amt
    if pockets:d['arms']=((-39,-110+bob,1,None,0),(41,-110+bob,-1,None,0))
    else:d['arms']=((-20+34*sw,-118+bob-6*abs(sw),1,'relax',None),(16-34*sw,-118+bob-6*abs(sw),1,'relax',None))
    return d
def running(p,reach=0,grab=(146,-226)):
    a=step(p,112,.35,46,62,-16);b=step(p+.5,112,.35,46,62,-16)
    fly=8*cos(4*pi*(p-.17));y=-121+fly*.9-3
    lift=-7*max(0,-cos(4*pi*(p-.17)))
    f=lambda q:(q[0]-6,q[1],q[2])
    s=cos(tau*p)
    n=(-34+52*s,-152+16*abs(s)+lift,1,'fist',None);q=(20-58*s,-154+14*abs(s)+lift,1,'fist',None)
    if reach:q=mix(q[:2],grab,reach)+(1,'open',None)
    return dict(hip=(0,y),lean=19,feet=(f(a),f(b)),arms=(n,q),tail=.95+.16*sin(4*pi*p+1),sway=-4,
                hd=(9,5+3*cos(4*pi*p)),arch=4)
def blend(a,b,u):
    """Mix two poses."""
    if u<=0:return a
    if u>=1:return b
    o={}
    for k in set(a)|set(b):
        p=a.get(k,b.get(k));q=b.get(k,a.get(k))
        o[k]=_mx(p,q,u)
    return o
def _mx(p,q,u):
    if p is None or q is None or isinstance(p,(str,bool,dict)) or callable(p):return p if u<.5 else q
    if isinstance(p,(tuple,list)):return tuple(_mx(i,j,u) for i,j in zip(p,q)) if len(p)==len(q) else (p if u<.5 else q)
    return lerp(p,q,u)
# ------------------------------------------------------------------ the kitten
def ear(j,flat,lx,turn=0):
    with tr(j*45-lx*.28,-36,1,j*(flat*58+turn)):
        shape([(j*-28,8),(j*-20,-26),(j*16,-70+16*flat,1),(j*31,-30),(j*27,18),(0,26)],k=.36)
def cat_head(look=(0,0),ears=(0,0),op=1,lid=0,ang=0,low=0,happy=0,meow=0,wet=0,eye=1,hat_at=None,show=True):
    lx,ly=look
    if hat_at is None:
        ear(-1,ears[0],lx);ear(1,ears[1],lx)
    shape([(0,-55),(40,-50),(68,-30),(81,0),(97,12,1),(80,17),(92,33,1),(68,35),(42,51),(0,57),
           (-42,51),(-68,35),(-92,33,1),(-80,17),(-97,12,1),(-81,0),(-68,-30),(-40,-50)],k=.33)
    for j in (-1,1):
        d=9*wet
        path([j*62,15,(j*92,6+d,j*122,10+d*2.2)],K,2.7)
        path([j*62,22,(j*90,23+d,j*117,33+d*2.2)],K,2.7)
    if hat_at is not None:hat(*hat_at)
    if show:
        eyes(lx,ly,29-.06*abs(lx),22*eye,24.5*eye,op,lid,ang,low,happy)
        if meow>.08:
            shape([(lx*1.1-10,ly+31),(lx*1.1,ly+28),(lx*1.1+10,ly+31),(lx*1.1+6,ly+31+17*meow),(lx*1.1-6,ly+31+17*meow)],W)
def tail_up(t,a=1,base=(50,-14)):
    x,y=base;q=sin(t*3.1);r=sin(t*3.1-1.1)
    return [(x-10,y+2),(x+34,y-3-4*q),(x+62+6*q,y-38*a),(x+56+14*r,y-76*a),(x+78+17*r,y-98*a)]
def tail_wrap(t):
    return [(46,-12),(74,-10),(62,3),(20,5),(-26+4*sin(t*4),1)]
def sit(x,y,s=1,c=0,hd=(0,0),tilt=0,stretch=1,tail=None,paws=(None,None),face=None,wide=0,show=True,legs=True,sy=1,lean=0):
    """Front view. c crouches, paws lift to targets, soles at 0."""
    with tr(x,y,s,lean,s*sy):
        hx=hd[0];hy=-122*stretch+54*c+hd[1]
        w=1+.22*c+wide-.12*(stretch-1)
        if tail:limb(tail,[11,11,10,9,8.5])
        nk=hy+38;md=(nk-22)*.52
        shape([(hx-31,nk-14),(hx*.7-35,nk+9),(hx*.3-43*w,md),(-60*w,-26),(-63*w,-7),(-44*w,2),(0,3),(44*w,2),(63*w,-7),
               (60*w,-26),(hx*.3+43*w,md),(hx*.7+35,nk+9),(hx+31,nk-14)])
        for j in (-1,1):oval(j*43*w,-3,23,8.5)
        for i,j in enumerate((-1,1)):
            if paws[i] is None:
                limb([(hx*.4+j*19,md),(j*18,-20),(j*18,-5)],[15,12,11]);oval(j*20,-4,16,8.5)
            else:
                S=(hx*.6+j*26,nk+14);P=paws[i];e=ik(S,P,42,42,j*.7)
                limb([S,e,P],[16,13,11]);oval(P[0],P[1],14,13)
        if legs and c<.75:
            if paws[0] is None and paws[1] is None:
                shape([(0,min(-16,md+34)),(3.4,-7),(2.8,4,1),(-2.8,4,1),(-3.4,-7)],O)
            for i,j in enumerate((-1,1)):
                if paws[i] is None:path([j*36,-31+12*c,(j*32,-15,j*38,1)],O,2.3)
        with tr(hx,hy,1,tilt):cat_head(show=show,**(face or {}))
def quad(x,y,s=1,dir=1,S=(46,-66),R=(-48,-66),arch=0,head=(36,-38),tilt=0,feet=((0,0),(0,0),(0,0),(0,0)),tail=None,face=None,rot=0,piv=(0,-60),hs=.56,lowb=0,hock=(0,0),sy=1):
    """Side view. feet: near hind, far hind, near front, far front. Soles at 0."""
    with tr(x,y,s*dir,0,s*sy),tr(*piv,1,rot),tr(-piv[0],-piv[1]):
        S=np.array(S,float);R=np.array(R,float);M=(S+R)/2+(0,-3-arch)
        if tail is None:tail=[(-20,-8),(-44,-22),(-70,-30),(-92,-52)]
        limb([tuple(R+(-12,-4))]+[tuple(R+p) for p in tail],[9,8.5,7.5,7,6.5])
        for i,(fx,fl) in enumerate(feet[:2]):
            P=(fx,-5-fl);h=(fx-11-hock[i]*8,-25-fl+hock[i]*9);B=tuple(R+((-4,6),(4,6))[i])
            k=ik(B,h,33,33,-1);limb([B,k,h],[21,13,7.5]);limb([h,P],[7,6]);oval(P[0]+5,P[1],10.5,6)
        for i,(fx,fl) in enumerate(feet[2:]):
            P=(fx,-5-fl);B=tuple(S+((-2,4),(5,4))[i]);k=ik(B,(fx-2,P[1]-4),32,31,.8)
            limb([B,k,(fx-2,P[1]-4)],[16,9.5,7]);oval(P[0]+4,P[1],10.5,6)
        limb([tuple(R),tuple(M),tuple(S)],[26,23-lowb,25])
        hp=S+head
        limb([tuple(S+(4,-4)),tuple(S*.45+hp*.55),tuple(hp)],[22,21,24])
        with tr(float(hp[0]),float(hp[1]),hs,tilt):cat_head(**dict(dict(look=(18,0)),**(face or {})))
def paw(ph,stride,st,lift):
    ph%=1
    if ph<st:return stride*(.5-ph/st),0
    u=(ph-st)/(1-st);return stride*(-.5+ease(u)),lift*sin(pi*u)**.8
def gallop(p):
    """Gather, push, stretch, catch."""
    g=cos(tau*(p+.06));y=-7*max(0,sin(tau*(p+.30)))-2
    R=(-46+13*g,-64-5*g+y);S=(46-11*g,-66+5*g+y)
    h=[paw(p+o,92,.36,24) for o in (0,.09)];f=[paw(p+.48+o,88,.36,27) for o in (0,.10)]
    w=sin(tau*p);v=sin(tau*p-1)
    return dict(S=S,R=R,arch=13*g,head=(38+3*g,-34-5*g),feet=tuple((R[0]+2+a,b) for a,b in h)+tuple((S[0]+6+a,b) for a,b in f),
                tail=[(-20,-6-3*w),(-46,-14-9*w),(-72,-20-14*v),(-98,-28-22*v)],rot=-5*w,tilt=4*w,hock=(1.0*max(0,-g),1.0*max(0,-g)))
def leap(u):
    """0 push off, .5 full stretch, 1 reach for the landing."""
    a=dict(S=(50,-74),R=(-50,-62),arch=-4,head=(38,-32),feet=((-112,-4),(-98,-8),(78,30),(96,40)),tail=[(-22,2),(-44,16),(-68,26),(-94,26)],rot=-27,tilt=10,hock=(1,1))
    b=dict(S=(54,-68),R=(-54,-66),arch=2,head=(42,-26),feet=((-118,38),(-104,46),(112,42),(122,54)),tail=[(-24,-6),(-52,-12),(-80,-8),(-106,-14)],rot=-4,tilt=2,hock=(1,1))
    d=dict(S=(44,-68),R=(-44,-70),arch=14,head=(38,-26),feet=((-22,20),(-8,26),(70,-2),(84,6)),tail=[(-18,-16),(-38,-38),(-56,-60),(-82,-74)],rot=22,tilt=-14,hock=(.1,.1))
    return blend(a,b,ease(u,0,.5)) if u<.5 else blend(b,d,ease(u,.5,1))
def prowl(p,low=1):
    """Slow four beat stalk, shoulder blades rolling above the back."""
    o=(0,.5,.25,.75);q=[paw(p+i,44,.72,13) for i in o]
    S=(46,-50+3*sin(tau*2*p)-10*(1-low));R=(-46,-55-2*sin(tau*2*p)-8*(1-low))
    return dict(S=S,R=R,arch=-7*low,head=(46,-12-20*(1-low)),feet=((R[0]+4+q[0][0],q[0][1]),(R[0]+10+q[1][0],q[1][1]),(S[0]+4+q[2][0],q[2][1]),(S[0]+12+q[3][0],q[3][1])),
                tail=[(-22,2),(-48,12),(-76,10),(-100,-4+9*sin(tau*p*1.7))],tilt=-2)
def stand(t,low=0):
    return dict(S=(44,-64+22*low),R=(-44,-66+6*low),arch=3,head=(34,-40+20*low),feet=((-52,0),(-38,0),(44,0),(56,0)),
                tail=[(-20,-14),(-38,-40),(-44+5*sin(t*3),-74),(-60+8*sin(t*3-1),-98)])
# ------------------------------------------------------------------ the crow and her chicks
def feathered(f,far=0):
    """A two-part wing. The hand trails the arm."""
    q=sin(f);l=sin(f-.95)
    a=radians(184+72*q);b=radians(184+80*l);k=.62+.38*abs(q);m=.66+.34*abs(l)
    s=np.array([2.,-57]);w=s+np.array([cos(a),sin(a)])*50*k;n=-math.tanh(2.6*l)
    tips=[]
    for i in range(6):
        g=b+radians(i*15*n+(i-2)*6*(1-abs(n)));L=(88-i*6.5)*m
        o=w+np.array([cos(b),sin(b)])*(16-i*5)*m
        tips.append((o,o+np.array([cos(g),sin(g)])*L))
    for o,e in tips:limb([tuple(o),tuple(o*.45+e*.55),tuple(e)],[9,8.5,1.4],n=5)
    sec=[]
    for i in range(4):
        o=w+(s-w)*(i+.4)/4;g=radians(184+(-8 if n<0 else 8)*(i-1))+radians(34*q*(1-i/6))
        e=o+np.array([cos(g),sin(g)])*(56-i*3);sec.append(e)
        limb([tuple(o),tuple(o*.45+e*.55),tuple(e)],[9,8.5,2],n=5)
    shape([tuple(s+(14,2)),tuple(s*.5+w*.5+(3,-6*q)),tuple(w+(4,-3)),tuple(tips[0][0]*.5+tips[0][1]*.5),tuple(tips[3][0]*.5+tips[3][1]*.5),
           tuple(tips[5][0]*.55+tips[5][1]*.45),tuple(sec[1]*.6+w*.4),tuple(sec[3]*.7+s*.3),tuple(s+(-16,16))])
def crow(x,y,s=1,dir=1,fly=None,cry=0,happy=0,op=1,lid=0,ang=0,head=(0,0),tilt=0,rot=0,claws='stand',shield=0,ruffle=0,look=0):
    """fly is the wing phase, None folds them. Feet at 0."""
    with tr(x,y,s*dir,rot,s):
        if fly is not None:
            with tr(9,-4,.94):feathered(fly-.28)
        # fanned tail
        for i,(a,L) in enumerate([(170,74),(177,80),(184,78),(191,70)]):
            g=radians(a);limb([(-34,-36),(-34+cos(g)*L*.6,-36-sin(g)*-L*.6),(-34+cos(g)*L,-36+sin(g)*L)],[11,9,1.5],n=5)
        if claws=='stand':
            for j,bx in ((0,-6),(1,10)):
                limb([(bx,-32),(bx+3,-20)],[11,6]);line(bx+3,-22,bx+1,-2,4.6)
                for q in (-9,7,14):line(bx+1,-3,bx+1+q,0,3.6)
        elif claws=='grip':
            for bx in (-4,9):
                limb([(bx,-32),(bx+2,-18)],[11,6]);line(bx+2,-20,bx+3,0,5)
                path([bx+3,0,(bx+14,0,bx+13,11)],K,4);path([bx+3,0,(bx-8,1,bx-7,11)],K,4)
        else:
            for bx in (-16,-8):line(bx,-30,bx-26,-20,5);line(bx-26,-20,bx-36,-24,3.4)
        limb([(-42,-37),(-10,-47),(18,-57),(33+head[0]*.5,-74+head[1]*.5)],[13,27,26,19])
        hx,hy=36+head[0],-88+head[1]
        # shaggy throat and nape
        shape([(hx-12,hy-14),(hx-31,hy-3-4*ruffle,1),(hx-20,hy+8),(hx-36,hy+17-5*ruffle,1),(hx-14,hy+28),(hx+10,hy+40,1),(hx+10,hy+29),(hx+22,hy+32,1),(hx+18,hy+14)])
        with tr(hx,hy,1,tilt):
            oval(0,0,22,20)
            shape([(-16,-12),(-20,-26-7*ruffle,1),(-6,-19),(-2,-30-8*ruffle,1),(8,-18)])
            with tr(11,1,1.08,-13*cry):shape([(-4,-15),(18,-14),(36,-7),(45,3,1),(20,3),(-4,5)])
            with tr(11,2,1.08,26*cry):shape([(-3,-3),(18,0),(34,3,1),(14,10),(-4,9)])
            if happy:path([0,-2,(8,-13,16,-3)],W,3.6)
            else:eyes(8+look,-4,0,8.2,8.8*1,op,lid,-ang)
        if shield:
            # one wing held out like an awning
            q=shield
            T=lambda x,y,k=0:(lerp(-10,x*.98,q),lerp(-60,y*1.16,q),k)
            shape([T(-24,-58),T(-26,-112),T(14,-158),T(74,-176),T(136,-160),T(172,-126,1),T(146,-130),T(154,-108,1),T(126,-122),T(128,-98,1),
                   T(102,-120),T(98,-98,1),T(72,-124),T(36,-122),T(8,-100),T(2,-54)])
        elif fly is None:
            shape([(14,-66),(20,-48),(-8,-32),(-46,-27),(-84,-24,1),(-64,-34),(-82,-35,1),(-52,-46),(-18,-66)])
            path([13,-50,(-6,-33,-40,-33)],O,1.9)
        else:feathered(fly)
def chick(x,y,s=1,r=0,op=1,happy=0,gape=0,shiver=0,look=(0,0)):
    with tr(x,y,s,r):
        q=4*shiver
        shape([(-33,92),(-36,10),(-41,-8-q,1),(-30,-15),(-33,-32-q,1),(-18,-32),(-12,-52-q,1),(-3,-36),(8,-54-q,1),(12,-34),(29,-40-q,1),(27,-18),
               (41,-12-q,1),(36,10),(33,92)],k=.3)
        eyes(look[0],-7+look[1],14.5,10,11.5,op,0,0,0,happy)
        g=gape;lx,ly=look[0]*1.25,8+look[1]
        if g>.15:
            shape([(lx-12,ly,1),(lx,ly-9-8*g,1),(lx+12,ly,1),(lx,ly+9+7*g,1)],W)
            shape([(lx-7.5,ly,1),(lx,ly-4-5*g,1),(lx+7.5,ly,1),(lx,ly+4+4*g,1)])
        else:shape([(lx-8,ly-2,1),(lx,ly-6),(lx+8,ly-2,1),(lx,ly+9,1)],W)
def nest(x,y,s=1):
    with tr(x,y,s):
        shape([(-136,-18,1),(-70,2),(0,8),(70,2),(136,-18,1),(122,26),(78,62),(0,74),(-78,62),(-122,26)])
        for i in range(8):
            j=(-1)**i;line(j*(84-i*7),16+i*6,j*(154-i*9),-20+i*9,5.4)
            line(j*(30+i*9),56-i*2,j*(92+i*6),72-i*7,4.4)
        for i in range(6):
            j=(-1)**i;path([j*(108-9*i),8+i*6,(j*58,i*8+20,j*6,i*8+14)],O,1.9)
# ------------------------------------------------------------------ weather, marks, places
def bang(x,y,u,s=1):
    if 0<=u<.6:
        f=key(u,(0,.05),(.1,1.2),(.19,.94),(.25,1),(.46,1),(.56,0))
        with tr(x,y,s*f,12):oval(0,-70,16,28,W);oval(0,-18,10,10,W)
def spray(x,y,u,s=1,n=6):
    if 0<=u<.48:
        f=u/.48
        for i in range(n):
            j=(-1)**i;a=32+22*(i//2)+12*cos(i*12);b=40+22*sin(i*3.7+1)
            oval(x+j*(3+a*f)*s,y+s*(-4*b*f*(1-f)+43*f*f),s*(1-f)*3.7,s*(1-f)*8,W,j*(48+78*f))
def drop(x,y,s):
    with tr(x,y,s):path([0,-24,(-1,-17,-9,-6,-9,0),(-9,13,9,13,9,0),(9,-6,2,-14,0,-24)],W)
def heart(x,y,a,size=1):
    if 0<a<1:
        with tr(x+11*sin(a*pi),y-80*a,size*sin(pi*a)**.5,11):
            path([0,31,(-5,22,-37,1,-32,-17),(-27,-37,-4,-34,0,-14),(6,-37,32,-36,32,-14),(32,3,10,21,0,31)],W)
def feather(x,y,s,r):
    with tr(x,y,s,r):
        path([0,30,(-5,9,-39,-11,10,-61),(32,-18,16,-13,13,-7),(21,-12),(16,14,1,23)],W)
        path([-5,43,(6,4,8,-31)],K,2);line(-6,43,-2,24,3,W)
rng=np.random.default_rng(78)
rainset=rng.random((125,5))
def rain(t,n,front=False,roof=None):
    for i,(x,y,v,l,a) in enumerate(rainset[90:90+n] if front else rainset[:n]):
        yy=(y*610+t*(620+410*v))%610-60;xx=(x*545-yy*.148)%545-12
        if roof and roof(xx,yy):continue
        w=1.2+1.6*a if front else 1+1.1*a
        oval(xx,yy,w/2,(9+18*l)/2,W,9)
def street(t,y):
    path([-10,y+3,(130,y-4,311,y+4,510,y-2),(510,510),(-10,510)])
    for i,(x,u,v,l,a) in enumerate(rainset[30:51]):
        f=(t*(1.4+l)+u*7)%1;yy=y+6+v*(491-y);xx=x*500
        if f<.48:oval(xx,yy,(7+34*l)*f*2,1.7-f*2,W)
        if f<.22:
            for j in (-1,1):oval(xx+j*f*56,yy-32*f,1.2,2,W,45*j)
def behind(t,n=38):
    c.clear(O);rain(t,n)
def sky(t,off=0,moon=False,n=37,low=0):
    c.clear(O)
    if moon:oval(303-off*.035,188+low*.4,120,120,SUN)
    for i in range(10):
        x=i*76-(off*.17)%760
        if x<-95:x+=760
        y=[312,277,231,301,253,340,282,303,206,276][i]+low
        path([x,y,(x+79,y),(x+79,510),(x,510)],RUST)
        if i%2:line(x+33,y,x+33,y-47,5,RUST);line(x+16,y-38,x+49,y-50,3,RUST)
        else:line(x+21,y,x+21,y-15,24,RUST)
        for a in range(2):
            for b in range(3):
                if (i+a+b)%3:line(x+16+a*27,y+20+b*32,x+16+a*27,y+32+b*32,9,O)
    rain(t,n)
def rush(t,k=1):
    for x,y,u,v,w in rainset[11:24]:
        oval((720*x-t*(680+530*u))%720-35,42+y*376,(24+v*49)*k,1+w,W)
def lamp(x,y,h=340,s=1):
    line(x,y,x,y-h,11*s);line(x,y,x,y-h*.28,18*s);oval(x,y,22*s,8*s)
    with tr(x,y-h,s):
        path([-25,-58,(25,-58),(15,4),(-15,4)]);shape([(-34,-56),(0,-82),(34,-56),(0,-60)])
        oval(0,-27,11,20,W);line(-16,8,16,8,6)
def crate(x,y,s=1):
    with tr(x,y,s):
        path([-45,0,(-45,-91),(45,-91),(45,0)])
        for j in (-1,1):line(-33,-46+j*34,33,-46-j*34,4,O)
        for i in (-1,1):line(i*38,-83,i*38,-8,2,O)
def umbrella(x,y,s,k=1,handle=0,r=0):
    with tr(x,y,s,r):
        if handle:
            line(0,-100,0,handle-16,6.5)
            path([0,handle-16,(0,handle+6,15,handle+6),(28,handle+6,27,handle-10)],K,7)
        with tr(0,0,k,0,1):
            path([-192,0,(-169,-72,-85,-110,0,-110),(89,-110,173,-68,192,0),(151,-28,113,-23,95,3),(53,-22,29,-23,0,4),
                  (-35,-22,-72,-23,-95,3),(-129,-25,-160,-20,-192,0)])
            for i in (-1,1):path([i*13,-100,(i*78,-76,i*93,-10)],O,2.9)
        line(0,-106,0,-127,8)
# ------------------------------------------------------------------ torn paper edge
@functools.lru_cache(maxsize=6)
def grain(i,n):
    gen=np.random.default_rng(396+i)
    grid=np.indices((n,n),np.float32)[::-1].transpose(1,2,0).copy()
    for size,power in [(92,.44),(258,.32),(647,.17)]:
        grid+=cv2.resize(gen.normal(size=(size,size,2)).astype('float32'),(n,n),interpolation=cv2.INTER_CUBIC)*(power*n/500)
    return cv2.convertMaps(grid,None,cv2.CV_16SC2)
def render(draw,i,n=1080):
    global c
    surf=skia.Surface(n,n);c=surf.getCanvas();c.scale(n/500,n/500)
    draw(i/24)
    im=surf.makeImageSnapshot().toarray(colorType=skia.ColorType.kBGRA_8888_ColorType)
    return cv2.remap(im,*grain((i//3)%6,n),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
