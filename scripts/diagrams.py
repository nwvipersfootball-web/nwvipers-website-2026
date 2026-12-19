"""Generates the Learn page diagrams in _src/_includes/diagrams/.

    python3 scripts/diagrams.py _src/_includes/diagrams

Writes positions-kitted.svg, positions-flag.svg and route-tree.svg (overwriting them).
Styles live in _src/css/patterns/diagrams.css.

Notes:
- Each field is drawn far wider than its viewBox, so on wide screens the svg fills the
  content width with more field while the illustration stays centred at natural size.
- Yard lines are scaled per diagram: kitted so the FB is 5 yards back, flag so the QB is
  5 yards back, route tree at 30px per yard (in/out break at 5, comeback/curl/post/corner at 7).
"""
import sys
out=sys.argv[1]
R=17
def field(w,h,los,yd,label_x,anchor='start'):
    """Field with yard lines either side of the line of scrimmage: faint every yard, solid every 5.
    yd = px per yard. Yard labels (5 and 10 only) sit at label_x, clear of the players."""
    s=[f'<rect class="dg-field" x="-3000" y="0" width="{w+6000}" height="{h}"/>']
    for sign in (-1,1):
        n=1
        while True:
            y=los+sign*n*yd
            if y<0 or y>h: break
            major=n%5==0
            s.append(f'<line class="dg-yard dg-yard--{"major" if major else "minor"}" x1="-3000" y1="{y:.1f}" x2="{w+3000}" y2="{y:.1f}"/>')
            if n in (5,10): s.append(f'<text class="dg-note" x="{label_x}" y="{y-7:.1f}" text-anchor="{anchor}">{n} YDS</text>')
            n+=1
    s.append(f'<line class="dg-los" x1="-3000" y1="{los}" x2="{w+3000}" y2="{los}"/>')
    s.append(f'<text class="dg-note" x="10" y="{los-6}">LINE OF SCRIMMAGE</text>')
    return s
def player(x,y,lab,side):
    return [f'<g class="dg-{side}"><circle cx="{x}" cy="{y}" r="{R}"/><text x="{x}" y="{y}">{lab}</text></g>']
def svg(w,h,title,desc,body):
    return (f'<svg class="diagram__svg" viewBox="0 0 {w} {h}" style="aspect-ratio: {w} / {h}; max-height: {round(h*1.1)}px" role="img" aria-labelledby="{title[0]}-t {title[0]}-d" xmlns="http://www.w3.org/2000/svg">'
            f'<title id="{title[0]}-t">{title[1]}</title><desc id="{title[0]}-d">{desc}</desc>\n'+'\n'.join(body)+'\n</svg>\n')
def side_labels(h):
    return [f'<text class="dg-side dg-side--def" x="10" y="24">DEFENCE</text>',
            f'<text class="dg-side dg-side--off" x="10" y="{h-12}">OFFENCE</text>']

# Kitted 11 v 11: spread offence (shotgun, 1 RB, 1 TE, 3 WR) v 4-3.
# Yard scale: 21.6px per yard (the QB is 5 yards back). Players on the line sit 20px below it; backs a yard further.
W,H,L=520,460,290
YDK=(398-L)/5
b=field(W,H,L,YDK,96)+side_labels(H)
for x,lab in [(172,'LT'),(216,'LG'),(260,'C'),(304,'RG'),(348,'RT'),(392,'TE'),(40,'WR')]: b+=player(x,310,lab,'off')
b+=player(110,332,'WR','off')+player(476,332,'WR','off')+player(260,398,'QB','off')+player(304,398,'RB','off')
for x,lab in [(160,'DE'),(238,'DT'),(282,'DT'),(372,'DE')]: b+=player(x,266,lab,'def')
for x in (190,260,350): b+=player(x,212,'LB','def')
b+=player(40,228,'CB','def')+player(476,228,'CB','def')+player(196,130,'S','def')+player(330,130,'S','def')
open(f'{out}/positions-kitted.svg','w').write(svg(W,H,('pk','Kitted football positions'),
 'A spread offence lined up against a 4-3 defence. Offence: on the line, a wide receiver, five offensive linemen (left tackle, left guard, centre, right guard, right tackle) and a tight end; in the backfield, two wide receivers a yard off the line, the quarterback 5 yards back in the shotgun and a running back beside him. Defence: two defensive ends, two defensive tackles, three linebackers, two cornerbacks and two safeties.',b))

# Flag 5 v 5
W,H,L=520,420,220
b=field(W,H,L,(310-L)/5,W-10,'end')+side_labels(H)
b+=player(260,240,'C','off')+player(60,240,'WR','off')+player(460,240,'WR','off')+player(260,310,'QB','off')+player(196,310,'RB','off')
b+=player(60,180,'CB','def')+player(460,180,'CB','def')+player(196,165,'LB','def')+player(316,120,'R','def')+player(260,64,'S','def')
open(f'{out}/positions-flag.svg','w').write(svg(W,H,('pf','Flag football positions'),
 'A 5 v 5 formation. Offence: a centre, a quarterback, a running back and two wide receivers. Defence: two cornerbacks, a linebacker, a rusher and a safety.',b))

# Kitted formation variants: offence only, same yard scale as the main kitted diagram.
# Players on the line sit just below the line of scrimmage (as in the main diagram); backs are at least 1 yard further back.
def formation(name, title, desc, players):
    W,H,L=520,230,50
    on=L+20
    b=field(W,H,L,YDK,96)
    for x,depth,lab in players:
        y=on if depth==0 else L+depth*YDK
        b+=player(x,round(y),lab,'off')
    open(f'{out}/formation-{name}.svg','w').write(svg(W,H,(f'f{name[:2]}',title),desc,b))
OL=[(172,0,'LT'),(216,0,'LG'),(260,0,'C'),(304,0,'RG'),(348,0,'RT')]
BACK=20/YDK+1   # depth in yards of a back lined up 1 yard behind the players on the line (who sit 20px below it)
formation('i-formation','I-formation',
 'Seven players on the line: a wide receiver, five offensive linemen and a tight end. Four in the backfield: a wide receiver a yard off the line, the quarterback under centre, and the fullback and running back lined up behind him at 5 and 7 yards.',
 OL+[(40,0,'WR'),(392,0,'TE'),(476,BACK,'WR'),(260,64/YDK,'QB'),(260,5,'FB'),(260,7,'RB')])
formation('singleback','Singleback formation',
 'Seven players on the line: a tight end at each end of the five offensive linemen. Four in the backfield: two wide receivers a yard off the line, the quarterback under centre and a running back 7 yards back.',
 OL+[(128,0,'TE'),(392,0,'TE'),(40,BACK,'WR'),(476,BACK,'WR'),(260,64/YDK,'QB'),(260,7,'RB')])
formation('empty','Empty formation',
 'Seven players on the line: a wide receiver at each end of the five offensive linemen. Four in the backfield: two wide receivers and a running back split out a yard off the line, and the quarterback 5 yards back.',
 OL+[(30,0,'WR'),(490,0,'WR'),(90,BACK,'WR'),(390,BACK,'RB'),(436,BACK,'WR'),(260,5,'QB')])

# Route tree, receiver on the left of the formation: outside (sideline) is to the left.
# Drawn to scale: YD px per yard from the line of scrimmage.
W,H=520,470
WX,WY,L=260,430,410
YD=30
def yd(n): return L-n*YD
b=[f'<rect class="dg-field" x="-3000" y="0" width="{W+6000}" height="{H}"/>']
for n in range(1,14):
    y=yd(n)
    if y<0: break
    cls='dg-yard dg-yard--major' if n%5==0 else 'dg-yard dg-yard--minor'
    b.append(f'<line class="{cls}" x1="-3000" y1="{y}" x2="{W+3000}" y2="{y}"/>')
    if n%5==0: b.append(f'<text class="dg-note" x="{W-10}" y="{y-7}" text-anchor="end">{n} YDS</text>')
b.append(f'<line class="dg-los" x1="-3000" y1="{L}" x2="{W+3000}" y2="{L}"/>')
# The ball on the line of scrimmage, towards the middle of the field (seen from above, pointing downfield)
BX=460
b.append(f'<g class="dg-ball"><ellipse cx="{BX}" cy="{L}" rx="9" ry="14"/>'
         f'<line class="dg-ball__lace" x1="{BX}" y1="{L-6}" x2="{BX}" y2="{L+6}"/>'
         + ''.join(f'<line class="dg-ball__lace" x1="{BX-3}" y1="{L+d}" x2="{BX+3}" y2="{L+d}"/>' for d in (-4,0,4))
         + '</g>')
b.append(f'<text class="dg-note" x="10" y="{H-14}">← SIDELINE</text>')
b.append(f'<text class="dg-note" x="{W-10}" y="{H-14}" text-anchor="end">MIDDLE →</text>')
b.append('<defs><marker id="dg-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path class="dg-arrowhead" d="M0 0 L10 5 L0 10 z"/></marker></defs>')
S0=f'M{WX} {WY-R}'
y5,y7=yd(5),yd(7)
routes=[ # num, name, path, label x, y, anchor
 (1,'Flat',    f'{S0} L{WX} {yd(1)} L100 {yd(1.5)}', 94,yd(1.5),'end'),
 (2,'Slant',   f'{S0} L{WX} {yd(1)} L390 {yd(4)}', 396,yd(4)-6,'start'),
 (5,'Comeback',f'{S0} L{WX} {y7+8} Q{WX} {y7-6} {WX-14} {y7+2} L{WX-44} {yd(6.1)}', WX-52,yd(6.1),'end'),
 (6,'Curl',    f'{S0} L{WX} {y7+8} Q{WX} {y7-6} {WX+14} {y7+2} L{WX+44} {yd(6.1)}', WX+52,yd(6.1),'start'),
 (3,'Out',     f'{S0} L{WX} {y5} L110 {y5}', 104,y5,'end'),
 (4,'In',      f'{S0} L{WX} {y5} L410 {y5}', 416,y5,'start'),
 (7,'Corner',  f'{S0} L{WX} {y7} L{WX-140} {y7-140}', WX-146,y7-146,'end'),
 (8,'Post',    f'{S0} L{WX} {y7} L{WX+140} {y7-140}', WX+146,y7-146,'start'),
 (9,'Go',      f'{S0} L{WX} 30', WX+12,28,'start'),
]
for n,name,d,lx,ly,anc in routes:
    b.append(f'<path class="dg-route" d="{d}" marker-end="url(#dg-arrow)"/>')
    b.append(f'<text class="dg-route-label" x="{lx}" y="{ly}" text-anchor="{anc}"><tspan class="dg-route-num">{n}</tspan> {name}</text>')
b+=player(WX,WY,'WR','off')
open(f'{out}/route-tree.svg','w').write(svg(W,H,('rt','The passing route tree'),
 'Nine routes from a receiver lined up on the left, drawn to scale, with the ball on the line of scrimmage towards the middle of the field. Odd numbers break towards the sideline, even numbers towards the middle. The out and in break at 5 yards; the comeback, curl, corner and post break at about 7 yards. 1 flat, 2 slant, 3 out, 4 in, 5 comeback, 6 curl, 7 corner, 8 post, 9 go.',b))
