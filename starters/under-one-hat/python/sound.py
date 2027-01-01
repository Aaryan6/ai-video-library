"""Procedural foley for Under One Hat. No recordings, speech or music."""
import numpy as np
from scipy import signal
from math import pi
S=48000
R=np.random.default_rng(824)
def time(d):
    return np.arange(round(S*d))/S
def noise(t,l,h):
    v=signal.sosfilt(signal.butter(2,[l,h],'bandpass',fs=S,output='sos'),R.normal(size=len(t)))
    return v/np.std(v)
def place(when,v,pan=0):
    i=round(when*S)
    l=min(len(mix)-i,len(v))
    if l>0:mix[i:i+l]+=v[:l,None]*np.sqrt([.5-pan*.47,.5+pan*.47])
def osc(f):
    return np.sin(np.cumsum(f)*2*pi/S)
def curve(t,*p):
    return np.interp(t,*zip(*p))
def plop(at,pitch,vol,pan=0):
    t=time(.19)
    wet=osc(pitch*(.71+.65*(1-np.exp(-t*59))))*np.exp(-t*36)
    tap=noise(t,1400,6800)*np.exp(-t*168)
    place(at,vol*(wet+.25*tap)*np.minimum(1,t*1600),pan)
def splash(at,vol,pan):
    t=time(.32)
    place(at,vol*.28*noise(t,1260,8100)*(1-np.exp(-t*335))*np.exp(-t*21),pan)
    for k in range(9):
        plop(at+R.uniform(0,.16),R.uniform(1090,3300),vol*R.uniform(.06,.23),pan+R.uniform(-.14,.14))
def thud(at,v,pan=0,f=111):
    t=time(.29)
    x=noise(t,65,495)*.37+noise(t,520,2850)*.17*np.exp(-t*35)+osc(f*(.72+1.6*np.exp(-t*86)))
    place(at,v*(1-np.exp(-t*880))*x*np.exp(-t*25),pan)
def swish(at,d,v,pan=0):
    t=time(d)
    p=np.sin(pi*t/d)
    place(at,v*(.47*noise(t,660,2750)*p**5+noise(t,122,691)*p**2),pan)
def walk(at,v,pan=0):
    thud(at,v,pan,R.uniform(83,130))
    splash(at+.016,v*.66,pan)
    swish(at+.07,.25,v*.12,pan)
def mew(at,d,v,pan=0,pitch=1):
    t=time(d)
    u=t/d
    f=curve(u,(0,539),(.12,708),(.24,836),(.45,819),(.62,741),(.84,477),(1,387))
    f=pitch*(f+10*np.sin(t*2*pi*19)+noise(t,19,86)*3)
    ph=2*pi*np.cumsum(f)/S
    amp=curve(u,(0,0),(.07,.26),(.18,.81),(.35,1),(.56,.72),(.77,.49),(.93,.21),(1,0))
    a=curve(u,(0,.1),(.19,.5),(.46,.65),(.87,.13))
    voice=np.sin(ph)+a*np.sin(ph*2+.28)+.25*a*np.sin(3*ph+1.4)+.18*np.sin(4*ph)+.10*np.sin(5*ph)
    voice+=noise(t,2500,5470)*.052+noise(t,107,749)*.05
    place(at,v*amp*voice,pan)
def purr(at,d):
    t=time(d)
    breath=np.sin(2*pi*t*.86)
    ph=np.cumsum(25+breath*2+np.sin(8*t))*2*pi/S
    grain=np.maximum(0,np.cos(ph))**3
    r=noise(t,85,385)*.5+noise(t,500,1750)*.092
    amp=np.minimum(1,t*2.5)*(.45+.55*abs(breath))
    place(at,.108*amp*grain*(np.sin(4*ph)+.57*np.sin(7*ph)+r))

def shelter():
    global mix, R
    T=24
    R=np.random.default_rng(824)
    mix=np.zeros((S*T,2))
    t=time(T)
    # Stereo bed, soft low rumble and higher rain patter
    for p in [-1,1]:
        depth=curve(t,(0,.80),(3.4,.82),(3.7,1.3),(7.4,1.27),(7.8,.86),(11,1),(12.53,1),(12.7,.47),(14.4,.52),(14.9,1.13),(18.27,1.04),(18.6,.50),(19.8,.81),(21.31,.56),(24,.45))
        place(0,(.0064*noise(t,86,427)+.0075*noise(t,600,2470)+.0048*noise(t,2450,8700))*depth,p)
    for k in range(1140):
        at=R.uniform(0,T)
        if 12.6<at<14.5 or at>20:continue
        plop(at,R.uniform(850,4300),R.uniform(.004,.024),R.uniform(-1,1))
    for a in [.06,.54,1.02,1.51]:walk(a,.14)
    plop(.27,875,.25,.44)
    splash(.274,.18,.42)
    mew(1.50,.66,.102,.63,.93)
    swish(1.57,.23,.042)
    plop(1.72,1585,.077)
    for at in [4.7,6.12]:
        plop(at,677,.209)
        splash(at,.19,0)
        thud(at,.092,f=210)
    for at in [4.95,5.05,5.15]:swish(at,.11,.06)
    mew(5.38,.53,.15,.02,1.02)
    mew(6.82,.37,.09,0,1.23)
    swish(8.09,.28,.026)
    plop(8.45,1263,.128)
    swish(8.42,.61,.067,-.40)
    thud(8.98,.116,-.4,154)
    swish(9.06,.63,.058)
    swish(9.56,.69,.078,-.51)
    swish(10.49,.98,.067,-.18)
    mew(11.65,.31,.099,0,1.10)
    swish(11.97,.62,.072)
    thud(12.56,.30)
    splash(12.57,.18,.08)
    swish(12.59,.55,.043,-.41)
    for a in [13.61,13.69]:plop(a,1350 if a<13.67 else 1640,.081)
    for i in range(5):walk(14.50+i*.45,.15,-.11*i)
    for i,at in enumerate([14.85,15.45,16.07]):
        pan=.51-i*.21
        swish(at,.38,.04,pan)
        plop(at+.02,502+i*14,.09,pan)
        thud(at+.51,.145,pan,163)
        splash(at+.51,.117,pan)
    plop(16.69,1420,.106,-.40)
    swish(17.05,.38,.030)
    mew(17.33,.398,.090,.16,1.17)
    swish(18.02,.28,.049)
    splash(18.31,.138,.1)
    swish(18.29,.71,.081)
    thud(19.16,.254,-.39)
    swish(19.14,.45,.05,-.29)
    plop(19.21,831,.102,-.33)
    mew(20.66,.38,.109,.0,1.07)
    purr(21.11,2.89)
    plop(21.49,1090,.103)
    for a in [21.74,22.15,22.57,22.99,23.40,23.82]:walk(a,.117)
    # Small early reflections and a gentle fade
    for dt,v in [(.019,.064),(.042,.051),(.096,.032),(.152,.025)]:
        n=round(dt*S)
        mix[n:]+=v*mix[:-n,::-1]
    mix=signal.sosfilt(signal.butter(2,50,'highpass',fs=S,output='sos'),mix,axis=0)
    mix*=np.minimum(np.minimum(1,t/.045),np.minimum(1,(T-t)/.41))[:,None]
    mix=np.tanh(3.3*mix)
    return np.int16(29800*mix/np.max(abs(mix)))

def caw(at,d,v,p=0,pitch=1):
    t=time(d)
    u=t/d
    f=curve(u,(0,398),(.23,666),(.44,633),(.85,523),(1,391))*pitch+noise(t,23,160)*22
    ph=2*pi*np.cumsum(f)/S
    rasp=.63+.35*np.sin(np.cumsum(2*pi*(91+11*np.sin(34*t))/S))
    sound=(np.sin(ph)+.69*np.sin(2*ph)+.41*np.sin(3*ph)+.36*noise(t,900,3950))*rasp
    place(at,v*sound*np.sin(pi*u)**.62,p)
def peep(at,d,v,p=0,pitch=1):
    t=time(d)
    u=t/d
    f=curve(u,(0,1780),(.58,3010),(1,2160))*pitch
    place(at,v*np.sin(pi*u)**1.5*(osc(f)+.14*osc(2*f)+.15*noise(t,2000,4300)),p)
def wings(at,d,v,p=0,gap=.35):
    for start in np.arange(at,at+d,gap):
        swish(start,.20,v,p)
        swish(start+.133,.145,v*.48,p)
def rumble(at,d,v):
    t=time(d)
    place(at,noise(t,49,140)*np.sin(pi*t/d)**.65*v)
def wood(at,v,p):
    t=time(.46)
    x=noise(t,440,6500)*np.exp(-t*104)*.77
    for f in [184,459,602,1242]:
        x+=np.sin(t*2*pi*f)*np.exp(-t*f**.41)*.31
    place(at,x*v,p)
def wind(at,d,v,p=0):
    t=time(d)
    u=t/d
    place(at,(noise(t,180,698)+noise(t,880,1300)*.35+noise(t,1700,4300)*.12)*v*np.sin(u*pi)**2,p)
def beat(at,v):
    thud(at,v,0,64)
    thud(at+.16,v*.71,0,78)

def chase():
    global mix, R
    T=66
    R=np.random.default_rng(824)
    mix=np.zeros((S*T,2))
    t=time(T)
    depth=curve(t,(0,.82),(6,.74),(8.4,1.04),(14.5,1),(15,.63),(16.19,.21),(19,.5),(20.25,.92),
                (25.8,.85),(26.17,.14),(28.32,.13),(28.85,1.03),(30,1),(31.35,.44),(35,.41),
                (37.6,.26),(39.35,.53),(42,.86),(46,1),(48,.76),(50.7,.71),(52.71,.39),(56.33,.4),
                (56.58,1.3),(59,.94),(59.48,.29),(65.9,.35))
    for p in [-1,1]:
        place(0,(.0058*noise(t,96,433)+.0068*noise(t,460,2870)+.0053*noise(t,3200,8810))*depth,p)
    del depth
    for i in range(2390):
        at=R.uniform(0,T)
        if 16<at<19 or 25.8<at<28.6 or 31.4<at<39 or 52.5<at<56.5 or at>59.27:continue
        plop(at,R.uniform(810,4320),R.uniform(.004,.021),R.uniform(-1,1))
    # Two tugs, a disappearing hat and a floating feather.
    wings(.01,2.04,.055)
    thud(.51,.16,0,171)
    swish(.54,.31,.07)
    mew(.82,.32,.113,.04,1.2)
    thud(1.05,.18)
    swish(1.38,.74,.095,.23)
    plop(1.72,942,.18)
    caw(1.87,.45,.082,.59)
    wind(2.01,1.44,.022)
    wings(3.23,2.45,.049)
    for at in [4.38,4.85]:caw(at,.29,.106,.32)
    wind(5.21,1.02,.057,.55)
    mew(6.41,.53,.113,0,.79)
    rumble(6.28,.97,.033)
    swish(7.13,.47,.116)
    thud(7.31,.235)
    plop(7.65,1333,.14)
    swish(8.16,.52,.063)
    # Running on wet stones, two hurdles, a very small hole.
    wings(8.41,5.82,.028,.63)
    for at in np.arange(8.51,14.5,.309):
        if 10.35<at<11.2 or 12.95<at<13.8:continue
        walk(at,.115,-.61)
    for at in np.arange(8.52,14.51,.207):
        if 9.74<at<10.71 or 12.33<at<13.3:continue
        thud(at,.057,.1,235)
        splash(at,.048,.1)
    for at,p in [(9.74,.08),(10.33,-.48),(12.33,.08),(12.92,-.49)]:
        swish(at,.62,.048,p)
        walk(at+.95,.156,p)
    for at in [9.8,12.02]:wind(at,.42,.049)
    caw(12.67,.36,.064,.68)
    mew(14.66,.37,.098)
    swish(14.86,.65,.104)
    splash(15.34,.15,.4)
    rumble(15.73,.71,.048)
    thud(16.12,.36,0,73)
    wood(16.125,.28,0)
    for i in range(11):
        wood(16.16+R.uniform(.01,.52),R.uniform(.023,.052),R.uniform(-.68,.68))
    swish(17.04,.81,.046)
    wind(17.67,1.31,.025)
    plop(18.47,1333,.085)
    swish(18.84,.52,.085)
    thud(19.34,.34,0,80)
    wood(19.345,.24,0)
    wood(19.46,.07,.3)
    plop(19.68,1180,.07)
    for at,p in [(20.64,-.52),(21.30,-.12),(21.74,.28),(22.59,-.73),(23.79,.68)]:
        swish(at-.31,.36,.056,p)
        wood(at,.12,p)
        thud(at,.11,p,157)
    caw(20.33,.32,.079,.49)
    wind(22.58,1.2,.034)
    wings(24.23,1.57,.043,.33)
    for at in np.arange(24.28,25.82,.21):thud(at,.089,-.46,197)
    thud(25.74,.234,-.36)
    wind(25.53,.88,.061)
    rumble(25.87,2.95,.022)
    beat(26.49,.153)
    beat(27.65,.176)
    wind(27.69,1.5,.052)
    swish(28.38,.56,.064,.33)
    walk(29.21,.191,-.26)
    wings(29,1,.031,.44)
    swish(29.95,.87,.081)
    splash(30.27,.2,.12)
    splash(30.47,.112,.01)
    # Change perspective. The first peeps come from out of frame.
    for at in [31.32,31.54,32.15,34.91,35.22,36.95,37.88,38.13]:
        peep(at,.122,.047,.63,.91)
    plop(31.77,1390,.115)
    for at in [32.73,33.13,34.24,34.62,35.59,35.95]:
        thud(at,.061,-.5,187)
    caw(33.15,.285,.056,.43,.84)
    for at in [36.65,37.56]:
        swish(at,.29,.047)
        thud(at+.16,.114,0,166)
        plop(at+.24,1209,.095)
    swish(38.19,1.45,.038)
    for start,dur,n,vol in [(38.57,3.77,14,.058),(47.22,4.34,18,.068),(53.23,1.24,7,.044)]:
        for i in range(n):
            peep(start+dur*(i+.16)/n,R.uniform(.09,.20),vol,R.uniform(-.27,.51),R.uniform(.73,1.04))
    wings(40.1,.93,.037,.52)
    thud(41.03,.066,.59)
    caw(41.51,.32,.069,.6,.83)
    mew(43.44,.52,.093,.1,.97)
    swish(44.06,1.12,.044,-.38)
    thud(44.98,.095,-.45)
    thud(45.16,.085,-.2)
    wind(45.43,2.61,.059)
    swish(46.25,.56,.05)
    swish(47.23,.68,.058,-.31)
    thud(47.91,.238,-.48)
    for at in [47.88,49.25,50.62]:
        plop(at,803,.16,.18)
        splash(at,.123,.18)
    caw(48.45,.33,.074,.67,.98)
    caw(50.06,.26,.073,.65,.9)
    mew(50.48,.5,.123,-.53)
    thud(51.12,.139,-.54)
    swish(51.06,.67,.086,-.3)
    swish(51.82,.79,.058,.24)
    thud(52.29,.12,-.55)
    thud(52.62,.226,.22)
    thud(53.05,.09,-.45,170)
    splash(52.61,.085,.43)
    purr(53.13,2.37)
    plop(53.33,1011,.14)
    wings(54.46,1.91,.047,.17)
    caw(55.22,.32,.075,-.15)
    # The first drop repeats, but this time someone returns the favour.
    for at in np.arange(56.51,65.14,.4017):walk(at,.106 if at<59.44 else .087)
    plop(57.46,792,.22)
    splash(57.46,.15,.01)
    mew(57.97,.44,.091,.1)
    swish(58.83,.84,.102)
    thud(59.58,.224)
    wood(59.61,.073,.02)
    wings(60.39,5,.024,0,.48)
    caw(62.12,.34,.076,.0,1.05)
    purr(62.95,3)
    mew(63.07,.47,.101,0,1.11)
    plop(63.38,1158,.117)
    swish(64.86,.95,.036)
    for dt,v in [(.019,.064),(.042,.051),(.096,.032),(.152,.025)]:
        n=round(dt*S)
        mix[n:]+=v*mix[:-n,::-1]
    mix=signal.sosfilt(signal.butter(2,48,'highpass',fs=S,output='sos'),mix,axis=0)
    mix*=np.minimum(np.minimum(1,t/.03),np.minimum(1,(T-t)/.59))[:,None]
    mix=np.tanh(3.6*mix)
    return np.int16(27600*mix/np.max(abs(mix)))
