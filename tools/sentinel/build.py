import re, math, random, io
import numpy as np
import cairosvg
from PIL import Image, ImageFilter, ImageDraw

# THE HOLLOW SOVEREIGN - original dark fantasy machine king.
# Gothic horned crown, ribcage chest with a caged violet core, tattered cape, planted greatsword.

W, H, CX = 3840, 2160, 1920
random.seed(7)

# ---------------------------------------------------------------- gradients
GR = {
 'iron_h':  [(0,'#b3acc7'),(.09,'#726b88'),(.36,'#322d3f'),(.72,'#15121d'),(1,'#08070c')],
 'obs_h':   [(0,'#625b77'),(.33,'#262131'),(1,'#06050a')],
 'gold_h':  [(0,'#fff3c4'),(.26,'#d9ab50'),(.62,'#7a5521'),(1,'#2b1a08')],
 'chrome_h':[(0,'#f4f0ff'),(.2,'#928ba9'),(.44,'#1b1824'),(.6,'#5f5a76'),(.84,'#d3cce8'),(1,'#2a2636')],
 'viol_h':  [(0,'#fdf3ff'),(.35,'#d594ff'),(1,'#7a2bea')],
}
GV = {
 'iron_v':  [(0,'#746d8a'),(.5,'#2b2637'),(1,'#0b0a10')],
 'obs_v':   [(0,'#3d384c'),(1,'#07060a')],
 'gold_v':  [(0,'#ffeab0'),(.4,'#c8993f'),(1,'#4a300f')],
 'glass_v': [(0,'#150e22'),(.5,'#040307'),(1,'#0e0a18')],
 'cape_v':  [(0,'#2c1844'),(.45,'#150c24'),(1,'#050309')],
}
def defs():
    s = '<defs>'
    for k, st in GR.items():
        s += f'<linearGradient id="{k}" x1="0" y1="0" x2="1" y2="0">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in st) + '</linearGradient>'
        s += f'<linearGradient id="{k}_r" x1="0" y1="0" x2="1" y2="0">' + ''.join(f'<stop offset="{1-o}" stop-color="{c}"/>' for o, c in reversed(st)) + '</linearGradient>'
    for k, st in GV.items():
        s += f'<linearGradient id="{k}" x1="0" y1="0" x2="0" y2="1">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in st) + '</linearGradient>'
    s += '<radialGradient id="core"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#f3dcff"/><stop offset=".5" stop-color="#b569ff"/><stop offset="1" stop-color="#5415c9"/></radialGradient>'
    s += '<radialGradient id="rivet" cx=".35" cy=".3"><stop offset="0" stop-color="#f0e6ff"/><stop offset=".5" stop-color="#7d7494"/><stop offset="1" stop-color="#1c1826"/></radialGradient>'
    s += '<radialGradient id="ball" cx=".38" cy=".32"><stop offset="0" stop-color="#c4bdd9"/><stop offset=".45" stop-color="#554f6b"/><stop offset="1" stop-color="#0c0a12"/></radialGradient>'
    return s + '</defs>'

# ---------------------------------------------------------------- helpers: every part returns (main_svg, glow_svg)
def cat(*it): return ("".join(i[0] for i in it), "".join(i[1] for i in it))
def grp(inner, tr): return (f'<g transform="{tr}">{inner[0]}</g>', f'<g transform="{tr}">{inner[1]}</g>' if inner[1] else '')
def flip(inner):
    m = re.sub(r'url\(#(\w+_h)\)', r'url(#\1_r)', inner[0])
    return (f'<g transform="translate({2*CX},0) scale(-1,1)">{m}</g>',
            f'<g transform="translate({2*CX},0) scale(-1,1)">{inner[1]}</g>' if inner[1] else '')
def poly(pts): return 'M' + ' L'.join(f'{x:g},{y:g}' for x, y in pts) + ' Z'
def mx(pts): return [(2*CX - x, y) for x, y in reversed(pts)]
def mpath(d): return re.sub(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)', lambda m: f'{2*CX-float(m.group(1)):g},{m.group(2)}', d)
def bez(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        out.append((u**3*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t**3*p3[0],
                    u**3*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t**3*p3[1]))
    return out

HL = '#cdbcff'
def plate(d, fill='iron_h', ctr=None, inset=.92, sw=7, hl=.30, stroke='#050408'):
    s = f'<path d="{d}" fill="url(#{fill})" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
    if ctr:
        s += (f'<path d="{d}" fill="none" stroke="{HL}" stroke-opacity="{hl}" stroke-width="3" '
              f'transform="translate({ctr[0]},{ctr[1]}) scale({inset}) translate({-ctr[0]},{-ctr[1]})"/>')
    return (s, '')
def plateP(pts, fill='iron_h', **k):
    cx = sum(p[0] for p in pts)/len(pts); cy = sum(p[1] for p in pts)/len(pts)
    return plate(poly(pts), fill, ctr=(cx, cy), **k)
def gline(pts, w=4, col='#d6a84e', op=.9):
    d = 'M' + ' L'.join(f'{x:g},{y:g}' for x, y in pts)
    return (f'<path d="{d}" fill="none" stroke="{col}" stroke-opacity="{op}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>', '')
def seam(pts, w=5):
    d = 'M' + ' L'.join(f'{x:g},{y:g}' for x, y in pts)
    d2 = 'M' + ' L'.join(f'{x+3:g},{y+3:g}' for x, y in pts)
    return (f'<path d="{d}" fill="none" stroke="#040307" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d2}" fill="none" stroke="{HL}" stroke-opacity=".22" stroke-width="2"/>', '')
def rivet(x, y, r=9): return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#rivet)" stroke="#050408" stroke-width="2.5"/>', '')
def rect(x, y, w, h, fill='obs_v', r=0, sw=4, stroke='#050408'):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="url(#{fill})" stroke="{stroke}" stroke-width="{sw}"/>', '')
def ball(x, y, r, inner=False):
    s = f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#ball)" stroke="#050408" stroke-width="6"/>'
    s += f'<circle cx="{x}" cy="{y}" r="{r*.62}" fill="url(#obs_v)" stroke="#050408" stroke-width="4"/>'
    s += f'<circle cx="{x}" cy="{y}" r="{r*.80}" fill="none" stroke="#d6a84e" stroke-opacity=".55" stroke-width="3"/>'
    g = ''
    if inner:
        s += f'<circle cx="{x}" cy="{y}" r="{r*.25}" fill="url(#core)" stroke="#2a0a55" stroke-width="2"/>'
        g = f'<circle cx="{x}" cy="{y}" r="{r*.3}" fill="#a44cff"/>'
    return (s, g)
def vents(x, y, w, h, n, vertical=True, col='#07050b'):
    s = ''
    for i in range(n):
        if vertical:
            xx = x + i*(w/n) + (w/n)*.2; s += f'<rect x="{xx}" y="{y}" width="{(w/n)*.55}" height="{h}" rx="3" fill="{col}"/>'
        else:
            yy = y + i*(h/n) + (h/n)*.2; s += f'<rect x="{x}" y="{yy}" width="{w}" height="{(h/n)*.55}" rx="3" fill="{col}"/>'
    return (s, '')
def emit(d, grad='viol_h', glow='#b45cff', op=1.0):
    return (f'<path d="{d}" fill="url(#{grad})" stroke="#2a0a55" stroke-width="2.5" stroke-linejoin="round" opacity="{op}"/>',
            f'<path d="{d}" fill="{glow}" opacity="{op}"/>')
def emitP(pts, **k): return emit(poly(pts), **k)
def emitC(x, y, r, glow='#b45cff'):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#core)" stroke="#2a0a55" stroke-width="2.5"/>',
            f'<circle cx="{x}" cy="{y}" r="{r*1.15}" fill="{glow}"/>')

def _quad(a, b, w0, w1):
    ax, ay = a; bx, by = b
    dx, dy = bx-ax, by-ay; L = math.hypot(dx, dy); nx, ny = -dy/L, dx/L
    return [(ax+nx*w0/2, ay+ny*w0/2), (bx+nx*w1/2, by+ny*w1/2), (bx-nx*w1/2, by-ny*w1/2), (ax-nx*w0/2, ay-ny*w0/2)]
def limb(a, b, w0, w1, fill='iron_h', sw=8, **k): return plateP(_quad(a, b, w0, w1), fill, sw=sw, **k)
def strip(a, b, w0, w1, op=.95): return emitP(_quad(a, b, w0, w1), op=op)

# ---------------------------------------------------------------- CAPE (behind everything)
def cape():
    p = []
    left = bez((1470, 730), (1330, 980), (1220, 1400), (1120, 1965), 30)
    zig = [(1190,1925),(1245,1998),(1330,1930),(1400,2004),(1480,1936),(1555,2000),(1640,1934),(1720,2004),(1800,1940),(1870,2002),(1920,1950)]
    left = left + zig
    full = left + [(2*CX - x, y) for x, y in reversed(left)]
    p.append(plate(poly(full), 'cape_v', sw=8))
    # deep folds
    for k in range(8):
        x0 = 1540 + k*105; x1 = 1250 + k*195
        d = f'M{x0},780 C{x0-40},1200 {x1+60},1600 {x1},1990'
        p.append((f'<path d="{d}" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="12"/>'
                  f'<path d="{d}" fill="none" stroke="#9a6cf0" stroke-opacity=".10" stroke-width="3" transform="translate(7,0)"/>', ''))
    hem = zig[:]
    p.append(gline([(1120,1965)] + hem, 6, '#b8893c', .75))
    p.append(gline([(2*CX-x, y) for x, y in [(1120,1965)] + hem], 6, '#b8893c', .75))
    return cat(*p)

# ---------------------------------------------------------------- HEAD
def head():
    p = []
    # cowl behind the helm
    p.append(plate('M1740,730 C1716,540 1790,330 1920,262 C2050,330 2124,540 2100,730 Z', 'cape_v', sw=8))
    # crown of horns (left drawn, right mirrored)
    hs = ['M1862,386 C1800,352 1736,292 1714,160 C1764,234 1834,262 1894,296 Z',
          'M1846,456 C1760,446 1668,404 1622,306 C1690,352 1776,372 1858,392 Z',
          'M1838,526 C1770,528 1696,508 1644,444 C1708,466 1780,472 1846,466 Z']
    for d in hs:
        p.append(plate(d, 'gold_h', sw=6)); p.append(flip(plate(d, 'gold_h', sw=6)))
    p.append(plate('M1896,334 L1920,138 L1944,334 Z', 'gold_h', sw=6))
    # gothic helm
    d = 'M1838,640 L1812,560 C1798,470 1830,362 1920,292 C2010,362 2042,470 2028,560 L2002,640 L1962,692 L1878,692 Z'
    p.append(plate(d, 'iron_h', ctr=(1920, 480), inset=.93, sw=9))
    p.append(gline([(1920,300),(1920,398)], 4)); p.append(gline([(1884,350),(1920,392),(1956,350)], 3, '#d6a84e', .6))
    # chevron brow
    p.append(plateP([(1836,424),(1920,394),(2004,424),(1996,448),(1920,424),(1844,448)], 'obs_h', sw=5))
    # visor recess + T-shaped violet eye
    p.append(plate('M1878,432 L1962,432 L1970,574 L1920,630 L1870,574 Z', 'glass_v', sw=6))
    p.append(emit('M1858,460 L1982,460 L1972,488 L1868,488 Z'))
    p.append(emit('M1906,488 L1934,488 L1930,592 L1920,610 L1910,592 Z'))
    p.append((f'<path d="M1872,470 L1968,470 L1966,478 L1874,478 Z" fill="#fff"/><path d="M1916,490 L1924,490 L1923,590 L1917,590 Z" fill="#fff"/>', ''))
    # cheek blades, fangs
    cb = [(1832,556),(1772,654),(1850,640)]
    p.append(plateP(cb, 'obs_h', sw=6)); p.append(flip(plateP(cb, 'obs_h', sw=6)))
    p.append(plateP([(1880,690),(1920,792),(1960,690)], 'gold_h', sw=6))
    for x, y in ((1850,404),(1990,404),(1824,600),(2016,600)): p.append(rivet(x, y, 8))
    return cat(*p)

# ---------------------------------------------------------------- TORSO: gorget, ribcage chest with caged core, belt
def torso():
    p = []
    p.append(plate('M1860,676 L1980,676 L1996,760 L1844,760 Z', 'obs_h', sw=6))
    for y, w in ((704, 150), (742, 180)):
        p.append(plateP([(1920-w, y), (1920+w, y), (1920+w-18, y+34), (1920-w+18, y+34)], 'iron_h', sw=6))
    sp = [(1796,726),(1742,610),(1832,712)]
    p.append(plateP(sp, 'gold_h', sw=5)); p.append(flip(plateP(sp, 'gold_h', sw=5)))
    body = [(1560,742),(1780,700),(2060,700),(2280,742),(2236,900),(2156,1060),(2104,1180),(1736,1180),(1684,1060),(1604,900)]
    p.append(plateP(body, 'iron_h', sw=9))
    # chest cavity glowing violet behind the ribs
    cav = [(1680,760),(2160,760),(2100,1050),(1740,1050)]
    p.append((f'<path d="{poly(cav)}" fill="url(#glass_v)" stroke="#050408" stroke-width="6"/>',
              f'<path d="{poly(cav)}" fill="#8a3ae8" opacity=".5"/>'))
    # ribs
    for i in range(5):
        y0 = 772 + i*56
        d = f'M1900,{y0} C1830,{y0-22} 1740,{y0-6} 1672,{y0+48}'
        for dd in (d, mpath(d)):
            p.append((f'<path d="{dd}" fill="none" stroke="#050408" stroke-width="32" stroke-linecap="round"/>'
                      f'<path d="{dd}" fill="none" stroke="#4d4663" stroke-width="22" stroke-linecap="round"/>'
                      f'<path d="{dd}" fill="none" stroke="{HL}" stroke-opacity=".45" stroke-width="5" stroke-linecap="round" transform="translate(0,-5)"/>', ''))
    p.append(plate('M1896,740 L1944,740 L1952,1060 L1888,1060 Z', 'obs_h', sw=6))
    # caged core
    cx, cy = 1920, 905
    p.append((f'<circle cx="{cx}" cy="{cy}" r="116" fill="url(#glass_v)" stroke="#050408" stroke-width="8"/>', ''))
    for a in range(0, 360, 45):
        a0, a1 = math.radians(a-9), math.radians(a+9); at = math.radians(a)
        pts = [(cx+104*math.cos(a0), cy+104*math.sin(a0)), (cx+158*math.cos(at), cy+158*math.sin(at)), (cx+104*math.cos(a1), cy+104*math.sin(a1))]
        p.append(plateP(pts, 'gold_h', sw=5))
    p.append((f'<circle cx="{cx}" cy="{cy}" r="104" fill="none" stroke="url(#gold_h)" stroke-width="14"/>'
              f'<circle cx="{cx}" cy="{cy}" r="96" fill="none" stroke="#050408" stroke-width="3"/>', ''))
    p.append(emitP([(1920,818),(1982,906),(1920,1000),(1858,906)]))
    p.append((f'<path d="{poly([(1920,850),(1950,906),(1920,962),(1890,906)])}" fill="#fffaff"/>',
              f'<circle cx="{cx}" cy="{cy}" r="150" fill="#9a48ff" opacity=".55"/><circle cx="{cx}" cy="{cy}" r="70" fill="#e9c8ff" opacity=".7"/>'))
    # abdomen plates
    for i, y in enumerate((1066, 1102, 1138)):
        pts = [(1740+i*8, y), (2100-i*8, y), (2092-i*10, y+38), (1748+i*10, y+38)]
        p.append(plateP(pts, 'iron_v' if i % 2 == 0 else 'obs_v', sw=5))
    # belt with eclipse sigil
    p.append(plateP([(1690,1172),(2150,1172),(2180,1240),(1660,1240)], 'gold_h', sw=8))
    p.append((f'<circle cx="1920" cy="1206" r="46" fill="url(#glass_v)" stroke="#050408" stroke-width="6"/>'
              f'<circle cx="1920" cy="1206" r="38" fill="none" stroke="#d6a84e" stroke-width="4"/>', ''))
    p.append(emitC(1920, 1206, 15))
    for x in (1730, 1800, 2040, 2110): p.append(rivet(x, 1206, 9))
    return cat(*p)

# ---------------------------------------------------------------- TABARD + HIPS
def tabard():
    p = []
    tab = [(1800,1230),(2040,1230),(2064,1420),(2052,1530),(2086,1640),(2040,1620),(2010,1730),(1966,1660),(1920,1750),(1874,1664),(1830,1730),(1800,1624),(1754,1650),(1790,1520),(1776,1420)]
    p.append(plate(poly(tab), 'cape_v', sw=7))
    p.append(gline([(1814,1240),(1798,1640)], 5, '#b8893c', .7)); p.append(gline([(2026,1240),(2042,1640)], 5, '#b8893c', .7))
    p.append(emitP([(1920,1316),(1950,1376),(1920,1436),(1890,1376)], op=.9))
    return cat(*p)

def hip():
    p = []
    p.append(plateP([(1676,1236),(1802,1242),(1790,1446),(1664,1394)], 'iron_h', sw=7))
    p.append(plateP([(1672,1334),(1586,1382),(1678,1404)], 'gold_h', sw=5))
    p.append(rivet(1710, 1280, 8)); p.append(rivet(1752, 1400, 8))
    return cat(*p)

# ---------------------------------------------------------------- LEG (left drawn, right via flip)
def leg():
    p = []
    p.append(ball(1745, 1300, 76))
    p.append(limb((1745,1290), (1716,1590), 176, 142, 'iron_h'))
    p.append(limb((1745,1330), (1720,1560), 112, 92, 'obs_v', sw=5))
    p.append(strip((1745,1350), (1722,1540), 16, 14, .9))
    p.append(ball(1712, 1612, 84))
    p.append(plateP([(1668,1566),(1560,1632),(1678,1660)], 'gold_h', sw=6))
    p.append(limb((1712,1650), (1696,1905), 156, 124, 'iron_h'))
    p.append(limb((1710,1700), (1700,1880), 100, 84, 'obs_v', sw=5))
    p.append(strip((1706,1720), (1700,1860), 12, 10, .9))
    p.append(vents(1640, 1790, 40, 60, 4, False))
    p.append(rect(1632, 1896, 150, 30, 'obs_v', r=10, sw=6))
    p.append(plate('M1606,1914 L1800,1914 L1868,1952 L1884,1990 L1586,1990 L1576,1950 Z', 'iron_h', ctr=(1730,1955), sw=8))
    p.append(plateP([(1868,1950),(1950,1978),(1876,1988)], 'gold_h', sw=5))
    p.append((f'<path d="M1580,1990 L1890,1990 L1894,2004 L1576,2004 Z" fill="url(#obs_v)" stroke="#040307" stroke-width="6"/>', ''))
    p.append(rivet(1632, 1950, 8))
    return cat(*p)

# ---------------------------------------------------------------- ARMS (left drawn, right via flip)
def arm_up():
    p = []
    p.append(ball(1490, 880, 74))
    p.append(limb((1490,880), (1566,1160), 150, 126, 'iron_h'))
    p.append(limb((1500,930), (1552,1120), 90, 76, 'obs_v', sw=5))
    p.append(strip((1504,960), (1544,1100), 12, 10, .9))
    return cat(*p)

def pauldron():
    p = []
    h1 = 'M1350,820 C1320,690 1420,610 1560,636 L1660,700 L1640,880 C1530,930 1380,900 1350,820 Z'
    p.append(plate('M1420,692 L1352,512 L1506,650 Z', 'obs_h', sw=6))
    p.append(plate('M1356,792 L1236,758 L1366,726 Z', 'obs_h', sw=6))
    p.append(plate(h1, 'iron_h', ctr=(1500, 770), inset=.9, sw=9))
    p.append(plate('M1372,862 C1400,936 1540,956 1640,904 L1644,956 C1550,1012 1400,994 1360,904 Z', 'obs_h', sw=6))
    p.append(plate('M1366,800 C1350,700 1430,630 1556,654 L1556,678 C1450,662 1390,722 1394,808 Z', 'gold_h', sw=5))
    p.append(plate('M1420,760 C1440,720 1520,708 1600,728 L1600,800 C1520,784 1450,800 1424,832 Z', 'iron_v', sw=5))
    p.append(emitC(1506, 800, 26))
    for x, y in ((1450,726),(1574,696),(1604,810),(1416,810)): p.append(rivet(x, y, 8))
    return cat(*p)

def arm_low():
    p = []
    p.append(plateP([(1518,1140),(1436,1200),(1544,1212)], 'gold_h', sw=6))
    p.append(ball(1566, 1165, 68, inner=True))
    p.append(limb((1566,1165), (1840,1292), 132, 104, 'iron_h'))
    p.append(limb((1600,1182), (1810,1280), 84, 66, 'obs_v', sw=5))
    p.append(strip((1620,1190), (1800,1274), 12, 10, .9))
    p.append(limb((1790,1268), (1848,1295), 118, 110, 'gold_h', sw=6))
    p.append(rivet(1640, 1190, 8)); p.append(rivet(1760, 1246, 8))
    return cat(*p)

def hand():
    p = []
    p.append(plateP([(1818,1258),(1908,1256),(1916,1336),(1826,1346)], 'iron_h', sw=7))
    for x in (1832, 1852, 1872, 1892):
        p.append((f'<circle cx="{x}" cy="1262" r="13" fill="url(#ball)" stroke="#050408" stroke-width="4"/>', ''))
    for y in (1276, 1296, 1316):
        p.append(plateP([(1896,y),(1938,y+4),(1936,y+18),(1898,y+16)], 'iron_h', sw=4))
    p.append(plateP([(1826,1342),(1814,1380),(1850,1346)], 'gold_h', sw=4))
    return cat(*p)

# ---------------------------------------------------------------- SWORD
def sword():
    p = []
    p.append(plate('M1874,1396 L1966,1396 L1958,1720 L1920,2000 L1882,1720 Z', 'chrome_h', sw=7))
    p.append(emitP([(1913,1420),(1927,1420),(1925,1820),(1920,1900),(1915,1820)]))
    for y in range(1450, 1790, 70):
        p.append(emitP([(1938,y),(1954,y),(1954,y+8),(1938,y+8)], op=.8)); p.append(emitP([(1886,y),(1902,y),(1902,y+8),(1886,y+8)], op=.8))
    cg = 'M1740,1346 C1770,1330 1850,1352 1920,1358 C1990,1352 2070,1330 2100,1346 C2090,1392 2000,1404 1920,1398 C1840,1404 1750,1392 1740,1346 Z'
    p.append(plate(cg, 'gold_h', ctr=(1920,1368), inset=.94, sw=7))
    tip = [(1742,1352),(1720,1424),(1786,1384)]
    p.append(plateP(tip, 'gold_h', sw=5)); p.append(flip(plateP(tip, 'gold_h', sw=5)))
    p.append(emitC(1920, 1378, 14))
    p.append(rect(1902, 1210, 36, 150, 'obs_v', r=8, sw=5))
    for y in (1232, 1264, 1296, 1328): p.append(gline([(1902,y),(1938,y+10)], 4, '#d6a84e', .8))
    p.append((f'<circle cx="1920" cy="1190" r="32" fill="url(#gold_h)" stroke="#050408" stroke-width="5"/>', ''))
    p.append(emitC(1920, 1190, 18))
    return cat(*p)

# ---------------------------------------------------------------- ASSEMBLE
def robot():
    parts = [cape(), flip(leg()), leg(), tabard(), hip(), flip(hip()), torso(), head(),
             arm_up(), flip(arm_up()), pauldron(), flip(pauldron()),
             arm_low(), flip(arm_low()), sword(), hand(), flip(hand())]
    return cat(*parts)

def svg(body_idx, transform=''):
    r = robot()
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">' + defs() +
            f'<g transform="{transform}">{r[body_idx]}</g></svg>')

TR = ''

def render(s):
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(), output_width=W, output_height=H))).convert('RGBA')

if __name__ == '__main__':
    render(svg(0, TR)).save('robot_layer.png')
    render(svg(1, TR)).save('glow_layer.png')
    print('ok')
