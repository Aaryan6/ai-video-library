"""The Hat Thief. Timed to 24 frames per second, in a 500 unit field."""
import ink
from ink import *
D=66
RUST=skia.ColorSetRGB(226,112,31)
SUN=skia.ColorSetRGB(255,204,109)
def sky(t,off=0,moon=False,n=37):
    ink.c.clear(O)
    if moon:oval(303-off*.035,188,120,col=SUN)
    for i in range(10):
        x=i*76-(off*.17)%760
        if x< -95:x+=760
        y=[312,277,231,301,253,340,282,303,206,276][i]
        path([x,y,(x+79,y),(x+79,510),(x,510)],RUST)
        if i%2:
            line(x+33,y,x+33,y-47,5,RUST)
            line(x+16,y-38,x+49,y-50,3,RUST)
        else:line(x+21,y,x+21,y-15,24,RUST)
        for a in range(2):
            for b in range(3):
                if (i+a+b)%3:line(x+16+a*27,y+20+b*32,x+16+a*27,y+32+b*32,9,O)
    rain(t,n)
def rush(t,k=1):
    for x,y,u,v,w in rainset[11:24]:
        a=(720*x-t*(680+530*u))%720-35
        oval(a,42+y*376,(24+v*49)*k,1+w,W)
def streak(x,y,t,n=4):
    for i in range(n):
        f=(i*.37+t*3)%1
        oval(x-f*72,y-25+i*16,26*sin(pi*f),1.8,W)
def heart(x,y,a,size=1):
    if 0<a<1:
        with tr(x+11*sin(a*pi),y-80*a,size*sin(pi*a)**.5,11):
            path([0,31,(-5,22,-37,1,-32,-17),(-27,-37,-4,-34,0,-14),
                  (6,-37,32,-36,32,-14),(32,3,10,21,0,31)],W)
def feather(x,y,s,r):
    with tr(x,y,s,r):
        path([0,30,(-5,9,-39,-11,10,-61),(32,-18,16,-13,13,-7),
              (21,-12),(16,14,1,23)],W)
        path([-5,43,(6,4,8,-31)],K,2)
        line(-6,43,-2,24,3,W)
def wing(f):
    with tr(-9,-45,1,13+sin(f)*66):
        path([14,-2,(-7,-28,-37,-40,-119,-39),(-103,-21,-81,-18),(-108,-23),
              (-92,-5,-65,-3),(-89,-2),(-70,13,-43,10),(-67,14),
              (-50,30,-10,25,14,-2)])
def bird(t,x,y,s=1,dir=1,fly=True,cry=0,happy=0,hold=False,angle=0,phase=None):
    with tr(x,y,s*dir,angle,s):
        if hold:hat(12,137,.98,8+6*sin(t*6))
        f=t*18 if phase is None else phase
        if fly:wing(f+.42)
        for j in [-1,1]:
            line(11*j,-31,14*j,-4,6)
            line(14*j,-4,14*j+10,0,5)
            line(14*j,-4,14*j-7,2,5)
        path([-31,-25,(-99,-19),(-85,-35),(-101,-40),(-40,-49)])
        oval(0,-47,54,34,K,-16)
        oval(37,-76,31,32)
        path([36,-99,(5,-114),(12,-99),(-2,-104),(13,-85)])
        path([57,-86,(87,-83,99,-64),(57,-68)])
        with tr(56,-68,1,cry*24):
            path([-3,-4,(38,3),(6,12),(-4,11)])
        if fly:wing(f)
        else:path([-56,-23,(-22,-68,6,-60,17,-39),(-7,-19,-56,-23)])
        if happy:path([33,-76,(43,-91,53,-76)],W,4)
        else:oval(43,-80,10,11*blink(t,4.7,35.41,42.11,54.64)+.9,W)
def stack(t,x,y,s=1,hatpos=None,look=0,up=0,op=1,smile=0,stretch=1,tilt=0,flat=0):
    with tr(x,y,s,tilt):
        coat()
        face(16*look,-22*up,1,op,smile)
        with tr(0,-81,1,0,stretch):
            cat(t,0,-107,1,-3,op,flat,smile,11*look,-9*up,draw=hatpos is None)
            if hatpos is not None:
                hat(*hatpos)
                eyes(10*look,-105-9*up,28,21,23,op,0,smile)
            for j in [-1,1]:
                with tr(39*j,-14,1,12*j):
                    oval(0,0,20,27)
                    path([-17,8,(-11,23,10,25,16,9)],O,2.8)
                    for v in [-5,6]:line(v,13,v,18,2,O)
def runner(t,x,y,s=1,phase=None,jump=0,op=1,tilt=0,stop=0):
    f=t*15 if phase is None else phase
    with tr(x,y,s,tilt):
        b=-39-9*abs(cos(f))*(1-stop)
        path([-44,b,(-105,b-8,-82,b-53+15*cos(f),-119,b-47+16*sin(f))],K,14)
        oval(0,b,65,25)
        for j in [-1,1]:
            for k in [-1,1]:
                u=39*j
                d=cos(f+j*.55)*k*(1-stop)*(1-jump)
                toe=u+35*d+j*40*jump+k*6
                h=-7-22*max(0,sin(f+j*.55)*k)*(1-stop)-22*jump
                path([u,b,(u+14*d-9*j,b*.49),(toe,h)],K,13)
                oval(toe+4,h,11,7)
        with tr(54,b-22,.55,4):
            oval(0,0,77,58)
            path([-73,3,(-83,-93),(-22,-52),(12,-51),(52,-93),(67,-17)])
            for i in [-1,1]:
                line(i*59,13,i*100,7,4)
                line(i*56,21,i*93,28,3)
            eyes(17,-2,26,20,20,op)
def runman(t,x,y,s=1,jump=0,tilt=0,phase=None):
    f=t*10 if phase is None else phase
    with tr(x,y,s,tilt):
        b=-97-11*abs(cos(f))
        for j in [-1,1]:
            u=cos(f)*j
            foot=58*u-19
            h=-11-46*max(0,sin(f)*j)-jump*25
            path([-10,b,(25+33*u,b*.62),(foot,h)],K,20)
            oval(foot+7,h,21,11,K,-14*u)
        with tr(0,b,1,13):
            path([-32,-55,(-63,-84),(-36,-78),(48,-83),(34,-50),(48,38),
                  (-52,38),(-91,52),(-72,25),(-88,26)])
            for j in [-1,1]:
                u=-j*cos(f)
                path([0,-46,(u*60,-14),(u*80+15,-47-21*u)],K,23)
                oval(u*80+15,-47-21*u,14,14)
            with tr(1,-100,.42,-7):face(14,-13,1,blink(t,10.9,13.16),0,1)
def theft(t):
    behind(t,26)
    h=key(t,(0,0),(.52,0),(.82,53),(1.09,3),(1.48,6),(1.99,355),(2.4,610))
    shake=pulse(t,.52,.6)+pulse(t,1.46,.5)
    x=243+5*sin(7*t)+13*shake
    y=378-31*shake+5*sin(7*t)
    s=.72
    with tr(x,y,s):
        stack(t,0,0,1,(9+max(0,h-57)*.6,-153-h,1,3+shake*10),ease(t,1.65,2.35),ease(t,.48,.72),blink(t,.51,1.1,1.54),t<.45)
        with tr(15+max(0,h-57)*.6,-373-h-186*(1-ease(t,.02,.51)),1.74):
            bird(t,0,0,1)
    bang(356,226,t-1.73,.97)
    if t>1.88:
        u=t-1.88
        feather(364-56*u+22*sin(6*u),-28+220*u,.61,60*cos(6*u))
    rain(t,3,True)
def culprit(t):
    a=t-3.25
    sky(t,a*237,True)
    rush(t)
    s=1+.38*ease(a,.35,1.91)
    bird(t,246-65*ease(a,1.92,2.22)+459*ease(a,2.25,2.98),195+19*sin(a*8),s,cry=pulse(a,1.13,.33)+pulse(a,1.6,.26),hold=True)
def launch(t):
    a=t-6
    behind(t,32)
    ready=ease(a,.46,.94)
    u=clamp((a-1.28)/.58)
    with tr(207+28*pulse(a,1.31,.6),350+14*ready+30*pulse(a,1.29,.32),.82,8*pulse(a,1.29,.47)):
        coat()
        face(13,-15+28*ready-31*ease(a,1.49,1.76),1,blink(a,.82,1.43,2.22),0,ease(u,0,.5))
        if u<1:
            sc=1-.48*ready+.5*ease(u,0,.22)
            with tr(-18*ready+u*580,-81-230*4*u*(1-u),1,25*u):
                cat(t,0,-118*sc,1,5,1,.13+.53*ready,0,14,-7,draw=False,sy=sc)
                eyes(14,-104*sc,28,21,21-14*ready,1,17*ready)
    bang(310,292,a-1.58,1.1)
    if a>2.19: rush(t,ease(a,2.19,2.48))
def crate(x,y,s=1):
    with tr(x,y,s):
        path([-45,0,(-45,-91),(45,-91),(45,0)])
        for j in [-1,1]:line(-33,-46+j*34,33,-46-j*34,4,O)
        for i in [-1,1]:line(i*38,-83,i*38,-8,2,O)
def alley(t):
    a=t-8.5
    off=a*219
    sky(t,off,n=45)
    street(t,424)
    for i in [0,1]:
        xx=638+567*i-off
        crate(xx,427,.85)
        if i:crate(xx+3,350,.84)
    for i in range(2):
        u=clamp((a-1.24-2.59*i)/.97)
        v=clamp((a-2.04-2.59*i)/.91)
        if i==0 or a>3.6:
            jump=4*u*(1-u)
            hop=4*v*(1-v)
    runner(t,260,424-jump*(151 if a<3.6 else 217),.56,jump=jump,tilt=-17*sin(u*tau))
    runman(t,89,424-hop*(118 if a<3.6 else 190),.73,hop,-9*sin(v*tau))
    bird(t,380+19*sin(4*a)+30*jump,110+12*sin(t*9)-17*jump,.54,hold=True)
    for b in [2.2,3.,4.8,5.51]:spray(260 if b in [2.2,4.8] else 86,423,a-b,.72)
    for i in [0,1]:
        xx=750+683*i-off*1.42
        line(xx,514,xx,84,18)
        path([xx-27,28,(xx+26,28),(xx+15,94),(xx-15,94)])
        oval(xx,25,35,6)
        oval(xx,15,13,15)
        oval(xx,59,12,22,W)
    rain(t,10,True)


def gate(t):
    a=t-14.5
    impact=1.63
    shake=15*sin((a-impact)*52)*pulse(a,impact,.51)
    behind(t,38)
    with tr(250+shake,316+shake*.55,1+1.4*ease(a,2.55,3.43)):
        for i in range(-4,5):
            x=i*77
            y=-211+15*sin(i*42)
            path([x-37,113,(x-37,y),(x-4,y-31),(x+36,y),(x+37,113)])
        line(-380,-136,380,-136,18)
        line(-380,61,380,61,19)
        for j in [-1,1]:
            for i in range(1,5):oval(i*77*j,-136,3,col=O)
        oval(0,0,74,74,O)
        if a<1.29:
            f=ease(a,.04,.68)
            u=clamp((a-.54)/.71)
            cat(t,444*u*u,-14-64*4*u*(1-u)+102*u,.15+.48*f+.66*u,11*u,blink(a,.29),0,0,12,2)
        if a>1.30:
            fall=ease(a,4.89,5.45)
            ink.c.save()
            clip=skia.Path()
            clip.addCircle(0,0,74)
            ink.c.clipPath(clip,doAntiAlias=True)
            v=ease(a,1.30,1.69)
            oval(0,4+150*fall,75*v,73*v)
            eyes(3+12*ease(a,3.28,3.55)-23*ease(a,4.01,4.27)+22*ease(a,4.85,5.1),
                 -4+150*fall,26,21*v,22*v,blink(a,1.64,2.17,3.99,4.81))
            ink.c.restore()
            if a>impact:
                for j in [-1,1]:
                    path([j*68,-25,(j*97,-67),(j*91,-69),(j*133,-119)],O,3)
                    path([j*61,42,(j*96,71),(j*114,99)],O,3)
        if 1.6<a<2.74:
            for i in range(4):
                f=t*5+i*pi/2
                with tr(126*cos(f),-93+31*sin(f),.74*sin(pi*(a-1.6)/1.14),t*300):
                    path([0,-28,(7,-6),(26,0),(6,6),(0,28),(-6,6),(-26,0),(-7,-6)],W)
    if a<2.97:
        street(t,424)
        spray(203,418,a-.82,1.1)
    if a>3.21:
        u=clamp((a-3.21)/1.24)
        with tr(-110+u*820,287+17*sin(u*tau),1.18,32*sin(u*pi)):
            feather(0,0,1.32,58)
    if a>4.89:
        f=ease(a,4.89,5.45)

        line(336,261,336,278+71*f,10,W)
        line(369,265,369,295+86*f,5,W)
    rain(t,6,True)
def climb(t):
    a=t-20.25
    sky(t,0,True)
    g=423+294*ease(a,.68,3.44)
    path([0,g-342,(105,g-342),(108,700),(0,700)])
    line(0,g-342,122,g-342,16)
    path([386,g-469,(511,g-469),(511,780),(386,780)])
    line(378,g-467,510,g-467,14)
    line(449,g-465,449,780,6,O)
    path([0,g,(530,g),(530,g+100),(0,g+100)])
    for j in range(3):
        crate(300,g-86*j,.96)
    for j in range(2):crate(214,g-86*j,.96)
    if a<1.38:
        bird(t,264+a*290,75+10*sin(t*9),.44,hold=True)
    p=[(0,-48,0),(.39,83,0),(1.05,203,172),(1.49,298,258),(2.34,69,342),(3.54,432,469),(3.8,570,469)]
    for (start,x,h),(end,y,k) in zip(p,p[1:]):
        if a<end:
            u=clamp((a-start)/(end-start))
            d=1 if y>x else -1
            b=4*u*(1-u) if k!=h else 0
            with tr(x+(y-x)*u,g-h-(k-h)*u-b*(119 if end!=3.54 else 162),d,0,1):
                runner(t,0,0,.47,jump=b,tilt=-28*sin(tau*u)*int(k!=h))
            break
    for v,xx,hh in p[2:-1]:
        spray(xx,g-hh,a-v,.45)
    rain(t,7,True)
def roofs(t):
    a=t-24.25
    # The camera slows as paws almost touch the brim.
    b=a- .82*max(0,min(2.18,a-1.83))
    off=b*232
    sky(t,off,True)
    for x,y in [(-490,367),(821,366)]:
        xx=x-off
        path([xx,y,(xx+1040,y),(xx+1040,510),(xx,510)])
        line(xx-10,y,xx+1050,y,13)
        for j in range(7):
            line(xx+90+j*151,y+74,xx+90+j*151,y+112,46,O)
    u=clamp((b-1.49)/1.68)
    jump=4*u*(1-u)
    x=116+87*jump
    y=363-jump*175
    bird(t,369-42*jump,159-86*jump+12*sin(b*14),.57,hold=True,phase=b*18)
    runner(t,x,y,.59,phase=b*14,jump=jump,tilt=-29*sin(u*tau))
    if 1.92<a<3.95:
        streak(x-75,y-31,b)
    if a>3.26:
        v=(a-3.26)/2.24
        feather(285-129*v+19*sin(v*9),106+236*v,.48,55+59*sin(v*8))
    spray(220,365,b-3.17,.73)
    rain(b,8,True)
def skid(t):
    a=t-29.75
    sky(t,30*a,n=24)
    path([0,426,(500,426),(500,509),(0,509)])
    x=key(a,(-.22,-181),(.88,252),(1.14,236),(2.75,236))
    stop=ease(a,.29,1)
    with tr(x,426):
        if a<.69:runner(t,0,0,1.16,tilt=-18*stop)
        else:
            h=1-.30*pulse(a,.69,.57)
            cat(t,0,-120*1.2*h,1.2,-13+24*ease(a,1.55,1.88),blink(a,.85,1.53),.17,0,16,-10,sy=h)
    for i in range(3):spray(170+i*32,416,a-.44-.11*i,1)
    feather(359+38*cos(a*5),64+min(344,a*155),.74,a*109)
    if 1.56<a<2.39:
        for j in range(3):
            oval(403+j*21,141+26*j,4,18*sin((a-1.56)*pi/.83),W,34+18*j)
    bang(311,165,a-1.98,.64)
def nest(x,y,s):
    with tr(x,y,s):
        path([-132,-14,(0,12,132,-14),(116,47,73,72,0,72),(-71,72,-116,46,-132,-14)])
        for i in range(9):
            j=(-1)**i
            line(j*(76-i*7),14+i*5,j*(149-i*8),-22+i*7,6)
            path([j*(114-5*i),i*5,(j*63,i*6+24,j*14,i*5+12)],O,2.1)
        path([-94,5,(-19,29,85,6)],O,3)
def babies(t,x,y,s,pop=1,joy=0,shiver=0):
    with tr(x,y,s):
        for i in [-1,1,0]:
            w=(.5+.5*sin(t*10+i*4))
            h=pop*(72-abs(i)*13+11*w)
            with tr(i*69+shiver*3*sin(t*42+i),16-h,1,i*8):
                oval(0,17,38,51)
                path([-20,-19,(-20,-48,-11,-44),(-5,-34),(3,-51,14,-46),(8,-24)])
                eyes(0,-6,14,10,12,blink(t,41.2+i*.17,48.75,54.42+i*.12),0,joy)
                path([-10,11,(0,8),(12,11),(1,16+w*10)],W)
        nest(0,0,1)
def ledge(t):
    sky(t,84,n=38)
    path([0,384,(500,384),(500,505),(0,505)])
    line(0,401,500,401,4,O)
    for i in range(4):
        line(22+i*141,420,22+i*141,500,6,O)
    for j in [0,1]:
        line(428+j*41,420,428+j*41,395,10)
def stalk(t):
    a=t-32.5
    ledge(t)
    nest(323,316,.91)
    hat(336,301,.91,7+2*sin(a*8))
    bird(t,377,182+3*sin(4*a),.71,-1,False,cry=pulse(a,.63,.27))
    x=-76+81*ease(a,0,.83)+59*ease(a,1.45,2.31)+46*ease(a,2.87,3.58)
    runner(t,x,383,.69,phase=a*6,stop=.89,op=.31+ease(a,3.08,3.4)*.69)
    if 2.39<a<3.02:
        bang(172,271,a-2.39,.54)
    rain(t,4,True)
def reveal(t):
    a=t-36.25
    pull=ease(a,2.66,4.3)
    rise=ease(a,1.9,3.33)
    r=key(a,(0,0),(.38,0),(.51,-6),(.7,1),(1.3,1),(1.41,9),(1.63,0),(2.59,-5),(3.71,0))
    with tr(247-55*pull,329+24*pull,1.51-.56*pull):
        sky(t,0,n=43)
        path([-350,74,(480,74),(480,330),(-350,330)])
        babies(t,0,0,1,rise,shiver=.55)
        hy=-16-126*rise-15*pulse(a,.4,.33)-21*pulse(a,1.32,.33)+2*sin(a*6)
        hat(13,hy,1.03,9+r)
        if .73<a<2.48:
            for j in [-1,1]:
                q=ease(a,.77+(j+1)*.34,.92+(j+1)*.34)
                eyes(j*67,-14-39*rise,14,10,11*q,blink(a,1.26,2.23))
        if a<3.9:
            bird(t,64,hy-140,.77,-1,False)
        else:
            u=clamp((a-3.9)/.92)
            bird(t,64+146*u,hy-140+344*u-70*4*u*(1-u),.77,-1,u<1,cry=pulse(a,5.28,.3))
    rain(t,6,True)


def shot(t):
    for start,fn in reversed(cuts):
        if t>=start:
            fn(t)
            return
def frame(i):
    n=ink.N
    surf=skia.Surface(n,n)
    ink.c=surf.getCanvas()
    ink.c.scale(n/500,n/500)
    shot(i/24)
    im=surf.makeImageSnapshot().toarray(colorType=skia.ColorType.kBGRA_8888_ColorType)
    return cv2.remap(im,*ink.grain((i//3)%6),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
cuts=[(0,theft),(3.25,culprit),(6,launch),(8.5,alley),(14.5,gate),(20.25,climb),(24.25,roofs),(29.75,skid),(32.5,stalk),(36.25,reveal)]


def softened(t):
    a=t-43
    behind(t,54)
    r=ease(a,.35,.82)
    z=ease(a,1.09,2.07)
    with tr(237+109*z,269+110*z,1.59-.62*z,10-17*r):
        cat(t,0,0,1,2,blink(a,.46,1.72,2.53),.79-.46*r,0,9,7*r,draw=False)
        eyes(11-24*z,6*r,29,21,9+16*r,blink(a,.4,1.99),16*(1-r))
    if z:
        with tr(130,639-325*z+5*sin(t*7),.91,10-8*ease(a,2.2,2.56)):
            coat()
            face(15,11,1,blink(a,2.33),0,1)
    if a<.4:
        for i in [-1,1]:line(237+i*154,226,237+i*185,207,5,W)
    if a>2.54:rush(t,ease(a,2.54,3))
    path([-1,470,(500,463),(501,510),(-1,510)])
    rain(t,6,True)
def gust(t,amt):
    for i in range(5):
        y=67+62*i
        x=800-(t*751+i*174)%1150
        path([x,y,(x-83,y-16,x-173,y+23,x-260,y)],W,amt*(1+i%3))
def choice(t):
    a=t-46
    ledge(t)
    if a<2.3:gust(a,1.13)
    # A gust tears the shelter away. A second chance to keep the hat.
    x=key(a,(0,306),(.54,309),(1.91,92),(2.17,100),(5.13,101),(6.59,308),(7.23,304))
    y=key(a,(0,201),(.19,195),(.38,217),(.57,180),(1,136),(1.94,303),(2.15,279),(2.41,298),(5.11,298),(5.84,135),(6.63,199),(6.83,177),(7.03,198))
    r=key(a,(0,8),(.19,18),(.43,-8),(.7,0),(1.41,-36),(1.87,14),(2.24,3),(2.42,8),(5.15,8),(5.76,36),(6.64,8),(7,11))
    wet=ease(a,.57,1.45)-ease(a,6,6.63)
    happy=ease(a,7.06,7.32)
    babies(t,295,323,.83,1,happy,wet)
    for i in range(3):
        if a>1.48+i*1.37 and a<6.4:
            f=a-1.48-i*1.37
            if f<.4:drop(286,20+249*(f/.4)**2,.81)
            spray(286,265,f-.4,.6)
    if a<8.48:bird(t,451,382,.49,-1,False,cry=pulse(a,2.43,.36)+pulse(a,4.04,.35),happy=happy)
    u=clamp((a-5.09)/1.18)
    jump=4*u*(1-u)
    h=1-.26*pulse(a,1.88,.49)-.4*pulse(a,4.82,.54)+jump*.19
    with tr(86+61*jump,384-jump*135,.60,16*jump):
        cat(t,0,-120*h,1,4,blink(a,1.95,3.89,6.29),.08,0,12,-7,draw=False,sy=h)
        if u>0 and u<1:
            line(30,-57,80+jump*49,-105-jump*93,28)
            oval(80+jump*49,-105-jump*93,19,20)
    hat(x,y,.82,r)
    eyes(94+59*jump-16*pulse(a,2.54,.87),384-jump*135-h*72,17,13,14,
         blink(a,1.97,3.97,6.26),0,happy)
    if a>1.88:spray(99,295,a-1.88,.7)
    if a>6.59:spray(336,190,a-6.59,.78)
    if 2.34<a<2.91:bang(188,221,a-2.34,.64)
    if 3.54<a<4.7:
        for i in [-1,1]:
            line(296+108*i,249,296+122*i,233+6*sin(t*31),3,W)
    heart(124,232,(a-7.26)/1.41,.81)
    if a>=8.48:
        f=clamp((a-8.48)/1.85)
        bird(t,452-471*f,375-500*f,.49,-1,True)
    rain(t,7,True)
def wetwalk(t):
    a=t-56.5
    behind(t,78)
    step=a*7.82
    x=245+13*sin(step)
    y=348+15*abs(sin(step)) + 16*pulse(a,.93,.45)
    stack(t,x,y,.79,None,0,ease(a,2.6,3.18),blink(a,.97,1.24,2.68,3.46),0,1-.18*pulse(a,.92,.4),3*sin(step),.64-.52*ease(a,2.4,2.97))
    if a<.96:
        drop(x-3,10+134*a**3,1.12)
    spray(x-3,144,a-.95,.93)
    if a>1.36 and a<1.86:
        for j in [-1,1]:
            for i in range(2):
                path([x+j*(99+14*i),179,(x+j*(119+10*i),207+9*sin(a*40),x+j*(97+14*i),221)],K,3)
    rain(t,12 if a<2.6 else 3,True,lambda x,y:165<x<330 and y>105)
    if a>2.43:
        u=ease(a,2.43,3.22)
        umbrella(251, -79+174*u,1.52,.15+.85*u)
def umbrella(x,y,s,k=1):
    with tr(x,y,s*k,0,s):
        path([-192,0,(-169,-72,-85,-110,0,-110),(89,-110,173,-68,192,0),
              (151,-28,113,-23,95,3),(53,-22,29,-23,0,4),(-35,-22,-72,-23,-95,3),(-129,-25,-160,-20,-192,0)])
        for i in [-1,1]:
            path([i*13,-100,(i*78,-76,i*93,-10)],O,2.9)
        line(0,-106,0,-127,8)
def finale(t):
    a=t-60.5
    q=ease(a,0,1.23)
    sky(t,a*64,True,n=0)
    rain(t,56,False,lambda x,y: 81<x<421 and y>175)
    step=7.82*a
    # Track the walk on the beat.
    s=.487
    with tr(250,290,1.49-.49*q):
        with tr(8*sin(step),76+4*abs(sin(step)),s,1.8*sin(step)):
            for i in [-1,1]:
                line(i*39,102,i*46,228-31*max(0,i*sin(step)),34)
                oval(i*46,235-31*max(0,i*sin(step)),33,16)
            path([-100,72,(-142,182),(143,182),(96,70)])
            ink.c.save()
            ink.c.clipRect(skia.Rect.MakeLTRB(-136,-392,136,135))
            stack(t,0,0,1,None,0,1-ease(a,1.77,2.16),blink(a,.73,1.95),ease(a,2.05,2.23),1,0,.1)
            ink.c.restore()
        uy=-73+5*sin(a*8)
        umbrella(0,uy,.91)
        bird(t,1,uy-115,.53,-1,True,cry=pulse(a,1.63,.34),happy=a>2.35,phase=a*13)
        if a>2.06:heart(109,-18,(a-2.06)/1.5,1)
        street(t,193)
    if a>4.26:
        k=1-ease(a,4.26,5.49)
        r=390*k
        p=skia.Path()
        p.addCircle(250,247,r)
        p.setFillType(skia.PathFillType.kInverseEvenOdd)
        ink.c.drawPath(p,paint(K))
cuts.extend([(43,softened),(46,choice),(56.5,wetwalk),(60.5,finale)])
