import numpy as np, random, math, io
from PIL import Image, ImageFilter, ImageDraw
import cairosvg
from build import W, H, CX

random.seed(11); np.random.seed(11)
robot = Image.open('robot_layer.png'); glow = Image.open('glow_layer.png')

FY = 1960      # floor horizon line (just above feet)
FOOT = 2004    # bottom of the boots
EX, EY, ER = CX, 600, 330   # eclipse

# ---------------------------------------------------------------- background (SVG)
bg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>'
bg += '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05030a"/><stop offset=".45" stop-color="#1a0b22"/><stop offset=".78" stop-color="#4a1424"/><stop offset="1" stop-color="#7a2410"/></linearGradient>'
bg += '<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset=".42" stop-color="#ffb35a" stop-opacity=".0"/><stop offset=".55" stop-color="#c04bff" stop-opacity=".55"/><stop offset=".72" stop-color="#6a1fd0" stop-opacity=".22"/><stop offset="1" stop-color="#2a0a55" stop-opacity="0"/></radialGradient>'
bg += '<radialGradient id="fire" cx=".5" cy="1" r=".9"><stop offset="0" stop-color="#ff7a2a" stop-opacity=".55"/><stop offset=".5" stop-color="#b3260e" stop-opacity=".22"/><stop offset="1" stop-color="#400a06" stop-opacity="0"/></radialGradient>'
bg += '<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0c14"/><stop offset="1" stop-color="#030205"/></linearGradient>'
bg += '</defs>'
bg += f'<rect width="{W}" height="{H}" fill="url(#sky)"/>'
bg += f'<ellipse cx="{CX}" cy="{FY}" rx="2400" ry="900" fill="url(#fire)"/>'
# eclipse: corona + dark disc + thin rim light
bg += f'<circle cx="{EX}" cy="{EY}" r="{ER*2.4}" fill="url(#halo)"/>'
bg += f'<circle cx="{EX}" cy="{EY}" r="{ER+14}" fill="none" stroke="#e7b0ff" stroke-opacity=".85" stroke-width="6"/>'
bg += f'<circle cx="{EX}" cy="{EY}" r="{ER+40}" fill="none" stroke="#b56bff" stroke-opacity=".35" stroke-width="14"/>'
bg += f'<circle cx="{EX}" cy="{EY}" r="{ER}" fill="#020104"/>'
# runic rings around the eclipse
for r, w, o, dash in ((ER+120, 3, .35, '10 16'), (ER+190, 2, .25, ''), (ER+260, 5, .18, '40 30')):
    bg += f'<circle cx="{EX}" cy="{EY}" r="{r}" fill="none" stroke="#c28bff" stroke-opacity="{o}" stroke-width="{w}" stroke-dasharray="{dash}"/>'
for a in range(0, 360, 10):
    r1, r2 = ER+190, ER+190+(34 if a % 30 == 0 else 16)
    x1, y1 = EX + r1*math.cos(math.radians(a)), EY + r1*math.sin(math.radians(a))
    x2, y2 = EX + r2*math.cos(math.radians(a)), EY + r2*math.sin(math.radians(a))
    bg += f'<path d="M{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f}" stroke="#d3a8ff" stroke-opacity=".4" stroke-width="3"/>'

# far + near ruined city silhouettes
def skyline(base, hmin, hmax, col, seed, lit=0.0, step=(70, 190)):
    rnd = random.Random(seed)
    s = ''; x = -40
    while x < W + 40:
        w = rnd.randint(*step); h = rnd.randint(hmin, hmax); y = base - h
        kind = rnd.random()
        if kind < .25:      # spire
            s += f'<path d="M{x},{base} L{x},{y+60} L{x+w/2},{y-90} L{x+w},{y+60} L{x+w},{base} Z" fill="{col}"/>'
        elif kind < .5:     # broken top
            s += f'<path d="M{x},{base} L{x},{y} L{x+w*.4},{y+30} L{x+w*.6},{y-10} L{x+w},{y+50} L{x+w},{base} Z" fill="{col}"/>'
        else:
            s += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{col}"/>'
        if lit:
            for _ in range(int(w*h/9000)):
                if rnd.random() < lit:
                    wx, wy = x + rnd.randint(8, max(9, w-18)), y + rnd.randint(20, max(21, h-20))
                    s += f'<rect x="{wx}" y="{wy}" width="8" height="12" fill="#ff9a3c" opacity="{rnd.uniform(.4,.9):.2f}"/>'
        x += w - rnd.randint(0, 20)
    return s
bg += skyline(FY, 160, 520, '#1a0a1c', 3, 0.35)
bg += skyline(FY, 90, 330, '#0c050f', 5, 0.18, (90, 230))
# fires on the skyline
for fx, fs in ((520, 1.0), (1180, .8), (2700, .9), (3300, 1.1)):
    pass  # fires are drawn later as blurred glows
# floor: cracked obsidian slab with perspective cracks
bg += f'<rect x="0" y="{FY}" width="{W}" height="{H-FY}" fill="url(#floor)"/>'
bg += f'<path d="M0,{FY} L{W},{FY}" stroke="#c28bff" stroke-opacity=".5" stroke-width="3"/>'
rnd = random.Random(9)
for _ in range(26):
    x0 = rnd.randint(0, W); y0 = FY + rnd.randint(4, 30)
    pts = [(x0, y0)]
    for _ in range(5):
        pts.append((pts[-1][0] + rnd.randint(-120, 120), pts[-1][1] + rnd.randint(6, 40)))
    d = 'M' + ' L'.join(f'{x},{y}' for x, y in pts)
    bg += f'<path d="{d}" fill="none" stroke="#ff7a2a" stroke-opacity=".28" stroke-width="2"/>'
bg += '</svg>'
base = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=bg.encode(), output_width=W, output_height=H))).convert('RGBA')

fg = Image.new('RGBA', (W, H), (0, 0, 0, 0)); fgd = ImageDraw.Draw(fg)
for fx, fs in ((520, 1.0), (1180, .8), (2700, .9), (3300, 1.1)):
    fgd.ellipse([fx-140*fs, FY-420*fs, fx+140*fs, FY-40], fill=(255, 110, 40, 90))
    fgd.ellipse([fx-60*fs, FY-240*fs, fx+60*fs, FY-30], fill=(255, 190, 90, 110))
base.alpha_composite(fg.filter(ImageFilter.GaussianBlur(70)))

# ---------------------------------------------------------------- smoke clouds + god rays + embers
npy = lambda im: np.array(im, dtype=np.float32)
def fbm(w, h, octaves=5, seed=1):
    r = np.random.RandomState(seed); out = np.zeros((h, w), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        sz = (max(2, w >> (6 - o)), max(2, h >> (6 - o)))
        n = Image.fromarray((r.rand(sz[1], sz[0])*255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        out += npy(n)/255*amp; tot += amp; amp *= .5
    return out/tot
sm = fbm(W//4, H//4, 5, 3)
sm = np.clip((sm - .45)*2.6, 0, 1)
sm *= np.linspace(1, .0, H//4, dtype=np.float32)[:, None]**.8
smoke = np.zeros((H//4, W//4, 4), np.float32); smoke[..., 0] = .20; smoke[..., 1] = .08; smoke[..., 2] = .20; smoke[..., 3] = sm*.55
smoke = Image.fromarray((smoke*255).astype(np.uint8), 'RGBA').resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(8))
base.alpha_composite(smoke)

rays = Image.new('RGBA', (W, H), (0, 0, 0, 0)); rd = ImageDraw.Draw(rays)
for i in range(46):
    a = math.radians(random.uniform(0, 360)); spread = math.radians(random.uniform(.8, 2.4)); L = 2600
    pts = [(EX, EY), (EX + L*math.cos(a-spread), EY + L*math.sin(a-spread)), (EX + L*math.cos(a+spread), EY + L*math.sin(a+spread))]
    rd.polygon(pts, fill=(190, 120, 255, random.randint(7, 20)))
base.alpha_composite(rays.filter(ImageFilter.GaussianBlur(10)))

dust = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dd = ImageDraw.Draw(dust)
for _ in range(520):
    x, y = random.randint(0, W), random.randint(0, FY); r = random.choice((1, 1, 2, 2, 3, 4))
    col = random.choice(((255, 150, 60), (255, 190, 90), (200, 140, 255)))
    dd.ellipse([x-r, y-r, x+r, y+r], fill=col + (random.randint(60, 190),))
base.alpha_composite(dust.filter(ImageFilter.GaussianBlur(1.2)))

# ---------------------------------------------------------------- reflection + contact shadow
refl = robot.transpose(Image.FLIP_TOP_BOTTOM)
rh = H - FOOT
refl = refl.crop((0, H - FOOT, W, H - FOOT + rh)).filter(ImageFilter.GaussianBlur(5))
fade = Image.linear_gradient('L').resize((W, rh)).transpose(Image.FLIP_TOP_BOTTOM)
a = np.array(refl.split()[3], dtype=np.float32) * (np.array(fade, dtype=np.float32)/255.0)**1.5 * .45
refl.putalpha(Image.fromarray(a.astype(np.uint8)))
base.alpha_composite(refl, (0, FOOT))
sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([CX-700, FOOT-30, CX+700, FOOT+50], fill=(0, 0, 0, 220))
base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(26)))
fl = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(fl).ellipse([CX-900, FOOT-10, CX+900, FOOT+120], fill=(170, 80, 255, 70))
base.alpha_composite(fl.filter(ImageFilter.GaussianBlur(60)))

# ---------------------------------------------------------------- robot with violet rim light from the eclipse + warm fire from below
rb = npy(robot)/255.0
xs = np.linspace(0, 1, W, dtype=np.float32)[None, :, None]
ys = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
rim = np.clip(1.0 - np.abs(xs - .5)/.55, 0, 1) * np.array([.16, .08, .30], dtype=np.float32) * np.clip(1.25 - ys*1.2, 0, 1)
fire = np.clip((ys - .55)*2.0, 0, 1) * np.array([.30, .10, .02], dtype=np.float32)
lit = rb[..., :3] + (rim + fire) * rb[..., 3:4] * (.35 + rb[..., :3]*.8)
rgb = np.clip(lit, 0, 1)
robot2 = Image.fromarray((np.dstack([rgb, rb[..., 3:4]])*255).astype(np.uint8), 'RGBA')
# a faint dark outline silhouette glow behind the robot to separate it from the eclipse
sil = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sil.putalpha(robot.split()[3].filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.GaussianBlur(18)))
base.alpha_composite(sil)
base.alpha_composite(robot2)

# ---------------------------------------------------------------- bloom (screen)
def screen(img, layer, k):
    a = npy(img.convert('RGB'))/255.0; b = npy(layer.convert('RGB'))/255.0 * k
    return Image.fromarray(((1 - (1-a)*(1-np.clip(b, 0, 1)))*255).astype(np.uint8), 'RGB')
out = base.convert('RGB')
gl = glow.convert('RGB')
out = screen(out, gl.filter(ImageFilter.GaussianBlur(12)), .70)
out = screen(out, gl.filter(ImageFilter.GaussianBlur(50)), .80)
out = screen(out, gl.filter(ImageFilter.GaussianBlur(150)), .75)

# ---------------------------------------------------------------- vignette + grade + grain
o = npy(out)/255.0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
d = np.sqrt(((xx-W/2)/(W/2))**2 + ((yy-H/2)/(H/2))**2)
o *= (1 - np.clip(d-.5, 0, 1)**1.7*.6)[..., None]
o = np.clip((o - .5)*1.08 + .5, 0, 1)
o[..., 0] *= 1.03; o[..., 2] *= 1.02
o += np.random.normal(0, .011, o.shape).astype(np.float32)
Image.fromarray((np.clip(o, 0, 1)*255).astype(np.uint8)).save('sentinel_4k.png', optimize=False)
print('done')
