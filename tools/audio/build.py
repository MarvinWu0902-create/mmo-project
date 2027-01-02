"""音效與配樂：全部以程式合成。python3 tools/audio/build.py"""
import math
import pathlib
import subprocess

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
OUT = pathlib.Path(__file__).resolve().parents[2] / 'apps/client/public/audio'
rng = np.random.default_rng(312)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))


def band(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)


def low(x, f, order=2):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)


def env(d, a, r, curve=3.):
    t = T(d)
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / r * curve)


def add(buf, x, at=0., g=1.):
    i = int(at * SR)
    n = min(len(x), len(buf) - i)
    if n > 0:
        buf[i:i + n] += x[:n] * g
    return buf


# ---- 基本發聲體 ----
def struck(d, f, ratios, decay, bright=1.):
    """敲擊體：不成整數倍的泛音各自衰減。金屬長、木頭短。"""
    t = T(d)
    out = np.zeros(len(t))
    for i, r in enumerate(ratios):
        out += np.sin(math.tau * f * r * t + rng.uniform(0, 6)) * np.exp(-t / (decay / (1 + i * .55))) * bright ** i / (1 + i * .35)
    return out


METAL = [1, 1.51, 2.29, 2.74, 3.76, 5.07, 6.41, 8.2]
WOOD = [1, 1.72, 2.61, 3.9]


def metal(f=1180, d=1.4, decay=.5):
    return struck(d, f, METAL, decay, .86) * .5 + band(noise(d), 3000, 9500) * env(d, .0005, .03) * .8


def wood(f=190, d=.4, decay=.075):
    return struck(d, f, WOOD, decay, .7) + low(noise(d), 1500) * env(d, .0005, .03) * .9


def whoosh(d, f0, f1, width=.6, peak=.55):
    """掃過的風聲：帶通頻率隨時間移動。"""
    n = noise(d)
    out = np.zeros(len(n))
    steps = 24
    L = len(n) // steps
    win = np.hanning(2 * L)
    for k in range(steps - 1):
        u = (k + 1) / steps
        f = f0 * (f1 / f0) ** math.sin(u * math.pi)
        seg = band(n[k * L:k * L + 2 * L], f * (1 - width / 2), min(f * (1 + width / 2), 18000)) * win
        out[k * L:k * L + 2 * L] += seg * math.exp(-((u - peak) / .2) ** 2)
    return out


def step(kind):
    d = .36
    heel, toe = env(d, .002, .055), np.roll(env(d, .004, .07), int(.085 * SR))
    toe[:int(.085 * SR)] = 0
    shape = heel + .55 * toe
    if kind == '草':
        return band(noise(d), 1800, 7500) * shape * .55 + low(noise(d), 260) * heel * 1.6
    if kind == '土':
        return low(noise(d), 620) * shape * 2.1 + band(noise(d), 1500, 4200) * shape * .12
    if kind == '石':
        return band(noise(d), 900, 5200) * env(d, .0008, .022) + add(np.zeros(int(d * SR)), struck(.1, 620, WOOD, .016)) * .8 + band(noise(d), 1500, 6000) * toe * .28
    if kind == '木':
        return add(np.zeros(int(d * SR)), wood(128, .3, .06)) * .9 + band(noise(d), 600, 2200) * toe * .25
    if kind == '水':
        x = band(noise(d), 500, 3600) * (env(d, .01, .13) + .5 * toe)
        for _ in range(7):
            f, L = rng.uniform(600, 1700), .05
            t = T(L)
            add(x, np.sin(math.tau * (f * t + f * 5 * t * t)) * np.hanning(len(t)), rng.uniform(.02, .25), .3)
        return x
    x = low(noise(d), 480) * shape * 1.8          # 泥
    t = T(.13)
    return add(x, np.sin(math.tau * (140 * t + 1100 * t * t)) * np.hanning(len(t)), .1, .5)


def loop(make, d, fade=1.5):
    """頭尾交疊，讓環境音沒有接縫。"""
    x = make(d + fade)
    n, k = int(d * SR), int(fade * SR)
    w = np.sqrt(np.linspace(0, 1, k))
    x[:k] = x[:k] * w + x[n:n + k] * w[::-1]
    return x[:n]


def wind(d):
    t = T(d)
    gust = .45 + .3 * np.sin(math.tau * t / 7.3) + .25 * np.sin(math.tau * t / 3.1 + 1)
    return low(noise(d), 420) * gust * 1.5 + band(noise(d), 700, 1500) * np.clip(gust - .35, 0, 1) * .55 + band(noise(d), 3500, 8000) * np.clip(gust - .5, 0, 1) * .13


def water(d):
    x = band(noise(d), 300, 2400) * .32
    for _ in range(int(d * 34)):
        f, L = rng.uniform(420, 1900), rng.uniform(.03, .09)
        t = T(L)
        add(x, np.sin(math.tau * (f * t + f * rng.uniform(1, 5) * t * t)) * np.hanning(len(t)), rng.uniform(0, d - .1), rng.uniform(.05, .32))
    return x


def growl(d=1.7):
    t = T(d)
    f = 62 + 9 * np.sin(math.tau * 1.3 * t) + np.cumsum(rng.standard_normal(len(t))) * .004
    ph = np.cumsum(f) / SR * math.tau
    saw = sum(np.sin(ph * k) / k for k in range(1, 22))
    am = .55 + .45 * np.sin(math.tau * 27 * t + 2 * np.sin(math.tau * 3 * t))
    x = (saw * .7 + noise(d) * .22) * am
    x = band(x, 180, 520) * 1.1 + band(x, 900, 1500) * .5 + low(x, 160) * .6
    return x * np.minimum(1, t / .18) * np.minimum(1, (d - t) / .4)


def charge():
    """起手式成立：琥珀線由低到高亮起。"""
    d = .9
    t = T(d)
    x = np.zeros(len(t))
    for k, r in enumerate((1, 1.5, 2, 3, 4.02)):
        ph = np.cumsum(220 * r * (1 + .5 * (t / d) ** 2)) / SR * math.tau
        x += np.sin(ph + .6 * np.sin(ph * .5)) * (t / d) ** (1 + k * .6) / (k + 1.4)
    return x * np.minimum(1, (d - t) / .07) + band(noise(d), 4000, 11000) * (t / d) ** 3 * .14


def voice(syll):
    """居民的短聲：不含真實語言的音節。"""
    out = np.zeros(int(.17 * len(syll) * SR + .25 * SR))
    form = {'a': (820, 1250), 'o': (520, 900), 'e': (520, 1900), 'i': (320, 2400), 'u': (350, 820)}
    for i, v in enumerate(syll):
        d = .17
        t = T(d)
        f = 262 * (1 + .1 * math.sin(i * 1.9)) * (1 + .07 * np.sin(math.pi * t / d))
        ph = np.cumsum(f) / SR * math.tau
        src = sum(np.sin(ph * k) / k ** 1.25 for k in range(1, 16))
        y = sum(band(src, q * .87, q * 1.13) * g for q, g in zip(form[v], (1, .6))) + low(src, 420) * .3
        add(out, y * np.sin(math.pi * np.minimum(1, t / d)) ** .6, i * .15)
    return out


# ---- 配樂 ----
NOTE = {n: i for i, n in enumerate(('C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'))}


def hz(n):
    return 440 * 2 ** ((NOTE[n[:-1]] + 12 * int(n[-1]) + 12 - 69) / 12)


def pluck(f, d, soft=.5):
    """撥弦：延遲線逐圈衰減。"""
    n, L = int(d * SR), int(SR / f)
    b = low(rng.standard_normal(L * 2), 2200 + 5200 * soft)[L:]
    b -= b.mean()
    out = np.zeros(n)
    k = .9965 if f < 300 else .993
    for i in range(0, n, L):
        out[i:i + L] = b[:min(L, n - i)]
        b = k * (.5 * b + .5 * np.roll(b, 1))
    return out / (np.abs(out).max() + 1e-9) * np.minimum(1, (d - T(d)[:n]) / .05)


def flute(f, d):
    t = T(d)
    vib = 1 + .005 * np.sin(math.tau * 5.1 * t) * np.clip((t - .22) * 4, 0, 1)
    ph = np.cumsum(f * vib) / SR * math.tau
    e = np.minimum(1, t / .07) * np.minimum(1, (d - t) / .12)
    return (np.sin(ph) + .28 * np.sin(2 * ph) + .1 * np.sin(3 * ph) + band(noise(d), f * .9, min(f * 3, 9000)) * .09) * e


def strings(f, d, att=.5, rel=.6):
    t = T(d)
    x = sum(np.sin(math.tau * f * (1 + dt) * k * t + k * j) / k ** 1.5 for j, dt in enumerate((-.0025, 0, .003)) for k in range(1, 8))
    return x * np.minimum(1, t / att) * np.minimum(1, (d - t) / rel)


def drum(f=74, d=.5):
    t = T(d)
    return np.sin(math.tau * (f * t + 9 * (1 - np.exp(-t * 32)) * .1 * 4)) * np.exp(-t * 8) + low(noise(d), 900) * np.exp(-t * 60) * .5


BEAT = 60 / 84
BARS = 16
LEN = BARS * 3 * BEAT
CHORDS = ['D A D F', 'C G C E', 'A# F A# D', 'F C F A', 'D A D F', 'C G C E', 'G D G A#', 'A E A C#',
          'D A D F', 'F C F A', 'A# F A# D', 'C G C E', 'G D G A#', 'D A D F', 'A E A C#', 'D A D F']
# 主題「餘燈」：(小節, 拍, 音, 拍數)
THEME = [(0, 0, 'A4', 1.5), (0, 1.5, 'D5', .5), (0, 2, 'E5', 1), (1, 0, 'G5', 1), (1, 1, 'E5', 1), (1, 2, 'C5', 1), (2, 0, 'D5', 2), (2, 2, 'F5', 1), (3, 0, 'C5', 2.6),
         (4, 0, 'A4', 1.5), (4, 1.5, 'D5', .5), (4, 2, 'F5', 1), (5, 0, 'E5', 1), (5, 1, 'G5', 1), (5, 2, 'E5', 1), (6, 0, 'D5', 1.5), (6, 1.5, 'A#4', .5), (6, 2, 'G4', 1), (7, 0, 'A4', 2.6),
         (8, 0, 'D5', 1), (8, 1, 'F5', 1), (8, 2, 'A5', 1), (9, 0, 'C6', 1.5), (9, 1.5, 'A5', .5), (9, 2, 'F5', 1), (10, 0, 'D5', 1), (10, 1, 'F5', 1), (10, 2, 'A#5', 1), (11, 0, 'G5', 2), (11, 2, 'E5', 1),
         (12, 0, 'D5', 1), (12, 1, 'G5', 1), (12, 2, 'F5', 1), (13, 0, 'E5', 1), (13, 1, 'D5', 2), (14, 0, 'C#5', 1.5), (14, 1.5, 'E5', .5), (14, 2, 'A4', 1), (15, 0, 'D5', 2.6)]


def wrap_add(buf, x, at, g):
    """超過結尾的餘音接回開頭，循環時不會斷。"""
    i = int(at * SR) % len(buf)
    idx = (i + np.arange(len(x))) % len(buf)
    np.add.at(buf, idx, x * g)


def hall(x, d=1.7, wet=.25):
    ir = noise(d) * np.exp(-T(d) * 4.2)
    ir = low(ir, 5200)
    y = fftconvolve(np.concatenate([x, x]), ir)[len(x):2 * len(x)]
    return x + y / np.abs(y).max() * np.abs(x).max() * wet * 1.8


def music():
    n = int(LEN * SR)
    calm, lead, battle = np.zeros(n), np.zeros(n), np.zeros(n)
    for b, ch in enumerate(CHORDS):
        p, t0 = ch.split(), b * 3 * BEAT
        tones = [hz(p[0] + '3') / (2 if NOTE[p[0]] > 7 else 1), hz(p[1] + '3'), hz(p[2] + '4') / (2 if NOTE[p[2]] > 7 else 1), hz(p[3] + '4')]
        for k, i in enumerate((0, 1, 2, 3, 2, 1)):
            wrap_add(calm, pluck(tones[i], 1.9, .35 + .12 * (k == 0)), t0 + k * BEAT / 2 + rng.uniform(-.006, .006), .34 if k else .46)
        for f in tones[1:]:
            wrap_add(calm, low(strings(f, 3 * BEAT + .6), 1500), t0, .035)
        root = tones[0] / 2
        for k in range(6):
            wrap_add(battle, low(strings(root * (1.5 if k == 4 else 1), .26, .01, .12), 1300), t0 + k * BEAT / 2, .2 if k % 3 else .3)
        for k, (at, g, f) in enumerate(((0, .9, 62), (1, .45, 82), (1.5, .55, 74), (2, .7, 66), (2.5, .4, 90))):
            wrap_add(battle, drum(f), t0 + at * BEAT, g * .62)
        if b % 4 == 3:
            for k in range(6):
                wrap_add(battle, drum(92 - k * 5, .3), t0 + (2 + k / 6) * BEAT, .2 + .06 * k)
    for bar, beat, name, d in THEME:
        at = (bar * 3 + beat) * BEAT
        wrap_add(lead, flute(hz(name), d * BEAT + .1), at, .2)
        wrap_add(battle, low(strings(hz(name) / 2, d * BEAT + .08, .04, .1), 2600), at, .085)
    return hall(calm), hall(lead, wet=.42), hall(battle, wet=.18)


def combat():
    """戰鬥音效。每種都要在 0.1 秒內說清楚發生了什麼。"""
    buf = lambda d: np.zeros(int(d * SR))
    save('swing-1', whoosh(.3, 420, 2600, .7, .5), .55)
    save('swing-2', whoosh(.34, 340, 2100, .7, .5), .55)
    thud = lambda f=92, k=14: np.sin(math.tau * np.cumsum(f * (1 + 1.6 * np.exp(-T(.32) * 45))) / SR) * np.exp(-T(.32) * k)
    fur = add(buf(.38), thud(88), 0, 1.)
    add(fur, band(noise(.2), 500, 2600) * env(.2, .001, .07), 0, .8)
    save('hit-fur', add(fur, band(noise(.16), 2500, 7000) * env(.16, .004, .05), .012, .3))
    save('hit-shell', add(add(buf(.4), struck(.35, 410, [1, 1.9, 2.7, 4.3], .05, .8), 0, 1.), thud(120), 0, .7))
    save('hit-wood', add(add(buf(.45), wood(165, .4, .09), 0, 1.), thud(100), 0, .6))
    save('hit-stone', add(add(buf(.4), band(noise(.3), 1400, 7000) * env(.3, .0006, .05), 0, .9), thud(130, 20), 0, .8))
    save('hit-metal', add(metal(760, .9, .28), thud(110), 0, .5))
    p = add(buf(1.3), metal(1560, 1.25, .55), 0, 1.)
    add(p, metal(2340, 1.1, .5), .008, .55)
    add(p, thud(70), 0, .9)
    save('parry', p)
    save('block', add(add(buf(.5), metal(520, .45, .12), 0, .7), thud(76), 0, 1.))
    save('dodge', whoosh(.32, 260, 900, .9, .4) + low(noise(.32), 500) * env(.32, .02, .1) * .4, .5)
    save('hurt', add(add(buf(.45), thud(62, 9), 0, 1.2), band(noise(.25), 300, 1400) * env(.25, .002, .08), 0, .7))
    t = T(.42)
    save('ready', (np.sin(math.tau * 1320 * t) + .5 * np.sin(math.tau * 1980 * t) + .3 * np.sin(math.tau * 2646 * t)) * np.exp(-t * 11), .45)
    x = add(buf(.75), whoosh(.42, 300, 4200), 0, 1.)
    add(x, metal(1040, .6, .3), .12, .5)
    save('skill-1', add(x, thud(54, 8), .14, .9))
    x = add(buf(.75), whoosh(.5, 700, 3300, .9), 0, 1.1)
    save('skill-2', add(x, whoosh(.45, 2200, 7200, .5), .06, .5))

    def howl(d, f0, f1, rough=.35):
        t = T(d)
        f = np.interp(t / d, [0, .2, 1], [f0 * .8, f0, f1]) * (1 + .02 * np.sin(math.tau * 31 * t))
        ph = np.cumsum(f) / SR * math.tau
        src = sum(np.sin(ph * k) / k for k in range(1, 18)) + noise(d) * rough
        return (band(src, f0 * 1.4, f0 * 3.4) + band(src, 1100, 2300) * .6) * np.minimum(1, t / .015) * np.minimum(1, (d - t) / (d * .5))
    save('wolf-warn', add(growl(.62) * 1.2, howl(.5, 210, 290, .6), .08, .5))
    save('wolf-leap', howl(.42, 330, 210, .9))
    save('wolf-bite', add(add(buf(.5), howl(.34, 260, 200, 1.), 0, .9), band(noise(.06), 1200, 5200) * env(.06, .001, .018), .3, 1.6))
    save('wolf-yelp', howl(.26, 620, 380, .25), .6)
    x = buf(1.5)
    for i in range(34):
        u = i / 34
        add(x, struck(.34, rng.uniform(1700, 4600), [1, 2.76, 5.4], .05, .7), .015 + u ** 1.6 * .85, .5 * (1 - u) + .1)
    t = T(1.3)
    add(x, np.sin(math.tau * np.cumsum(330 * (1 + .9 * t)) / SR) * np.sin(math.pi * t / 1.3) ** 2, .1, .35)
    save('shatter', x)
    beat = add(add(buf(.95), thud(52, 16), 0, 1.), thud(46, 16), .2, .75)
    save('heart', beat, .8)
    bell = struck(3.2, 392, [1, 2.0, 2.4, 3.01, 4.5, 5.33], 1.1, .8)
    save('bell', bell, .55)
    save('fall', add(add(buf(1.4), howl(.5, 300, 130, .5), 0, .0), struck(1.3, 147, [1, 1.5, 2, 2.52], .6, .8), 0, 1.), .6)


def birds(d):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * .9)):
        at, f, n = rng.uniform(.2, d - 1.4), rng.uniform(2100, 3900), rng.integers(2, 6)
        g, k = rng.uniform(.15, .8), rng.choice([-1, 1]) * rng.uniform(900, 4200)
        for i in range(n):
            t = T(rng.uniform(.06, .12))
            ph = np.cumsum(f * (1 + .05 * i) + k * t * (1 if i % 2 else -.6)) / SR * math.tau
            add(x, np.sin(ph) * np.hanning(len(t)), at + i * rng.uniform(.11, .15), g)
    return hall(x, 1.2, .3)


def crickets(d):
    """夜裡的草蟲：三隻，各有自己的節奏。"""
    t = T(d)
    x = np.zeros(len(t))
    for f, r, duty, g in ((4150, .55, .4, .5), (3580, .83, .3, .35), (5060, 1.3, .25, .18)):
        gate = np.clip(np.sin(math.tau * r * t + f) - (1 - 2 * duty), 0, .3) / .3
        x += np.sin(math.tau * f * t) * (.5 + .5 * np.sin(math.tau * 34 * t)) ** 2 * gate * g
    return x + band(noise(d), 200, 700) * .05


def rain(d, roof=False):
    x = band(noise(d), 900, 7800) * .2 if not roof else low(noise(d), 800) * .26
    for _ in range(int(d * (260 if roof else 420))):
        L = rng.uniform(.006, .03)
        f = rng.uniform(260, 900) if roof else rng.uniform(1500, 6500)
        t = T(L)
        add(x, np.sin(math.tau * f * t) * np.exp(-t * 130), rng.uniform(0, d - .05), rng.uniform(.05, .5) ** 1.5)
    return x


def fire(d):
    t = T(d)
    x = low(noise(d), 260) * (.6 + .2 * np.sin(math.tau * 1.7 * t) + .15 * np.sin(math.tau * 4.1 * t)) * 1.2 + band(noise(d), 400, 1400) * .05
    for _ in range(int(d * 9)):
        L = rng.uniform(.004, .022)
        add(x, band(noise(.05), rng.uniform(700, 2000), rng.uniform(3000, 9000)) * env(.05, .0004, L), rng.uniform(0, d - .1), rng.uniform(.1, 1.) ** 2 * 1.7)
    return x


def crowd(d):
    """酒館裡聽不清內容的談話。"""
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 2.3)):
        v = voice(''.join(rng.choice(list('aeoiu'), rng.integers(3, 8))))
        r = rng.uniform(.62, 1.15)
        v = np.interp(np.arange(0, len(v), r), np.arange(len(v)), v)
        add(x, low(v, rng.uniform(600, 1300)), rng.uniform(0, d - 2.2), rng.uniform(.2, .8))
    for _ in range(int(d / 2.2)):
        add(x, struck(.3, rng.uniform(900, 2100), METAL, .05, .7), rng.uniform(0, d - .5), .12)
    return hall(x, 1.1, .5)


def tune(d=48 * 60 / 84):
    """角落裡的魯特琴，慢板。"""
    x = np.zeros(int(d * SR))
    for b, ch in enumerate(CHORDS[:16]):
        p = ch.split()
        for k, n in enumerate((p[0] + '3', p[1] + '3', p[2] + '4')):
            wrap_add(x, pluck(hz(n), 2.4, .25), b * 3 * BEAT + k * BEAT + rng.uniform(-.012, .012), .4)
    for bar, beat, name, L in THEME:
        if beat == 0 or L >= 1:
            wrap_add(x, pluck(hz(name), 2.2, .4), (bar * 3 + beat) * BEAT, .34)
    return hall(x, 1.2, .3)


def town():
    """街角與酒館的聲音。"""
    buf = lambda d: np.zeros(int(d * SR))
    for n, f, d in (('birds', birds, 14), ('crickets', crickets, 9), ('rain', rain, 8), ('rain-roof', lambda q: rain(q, True), 8), ('fire', fire, 9), ('crowd', crowd, 15)):
        save(n, loop(f, d), .5, pad=.1)
    save('tune', tune(), .6, pad=.1)
    def creak(d, f0, f1, g=1.):
        t = T(d)
        f = f0 + (f1 - f0) * (t / d) + 14 * np.sin(math.tau * 5.3 * t)
        pulse = np.clip(np.sin(np.cumsum(f) / SR * math.tau), .86, 1) - .86
        return band(pulse * 7, 350, 2600) * np.sin(math.pi * t / d) ** .5 * g
    latch = lambda: add(add(buf(.16), struck(.1, 1500, METAL, .018, .8), 0, .5), wood(330, .12, .02), .03, .6)
    x = add(buf(1.1), latch(), 0, .9)
    save('door-open', add(x, creak(.8, 46, 88), .14, .8), .6)
    x = add(buf(.9), creak(.35, 80, 60), 0, .5)
    add(x, wood(92, .4, .08), .36, 1.2)
    save('door-close', add(x, latch(), .42, .6), .7)
    save('knock', add(add(buf(.6), wood(215, .2, .04), 0, 1.), wood(222, .2, .04), .23, .9), .6)
    save('sit', add(add(buf(.5), low(noise(.3), 700) * env(.3, .03, .1), 0, 1.), creak(.25, 70, 50), .12, .35), .45)
    x = add(buf(.8), band(noise(.5), 500, 2200) * env(.5, .1, .2) * .12, 0)
    for k in range(3):
        t = T(.13)
        add(x, np.sin(math.tau * (190 * t - 420 * t * t)) * np.hanning(len(t)), .1 + k * .2, .9)
    save('sip', x, .4)
    x = buf(.6)
    for k in range(3):
        add(x, band(noise(.12), 900, 5200) * env(.12, .002, .03), k * .19, 1 - k * .2)
    save('crunch', x, .45)
    save('mug', add(add(buf(.3), wood(280, .2, .03), 0, .9), struck(.2, 1700, METAL, .03, .7), 0, .18), .5)
    t = T(.5)
    save('page', band(noise(.5), 1600, 8500) * (np.sin(math.pi * t / .5) ** 2 * (.5 + .5 * np.abs(np.sin(t * 40)))), .35)
    for i, ch in enumerate(('D3 A3 D4 F4', 'C3 G3 C4 E4', 'A#2 F3 A#3 D4', 'A2 E3 A3 C#4')):
        x = buf(2.9)
        for k, n in enumerate(ch.split()):
            add(x, pluck(hz(n), 2.6, .5), k * .045, .6)
        save(f'lute-{i + 1}', x, .6)
    x = band(noise(1.1), 500, 4200) * env(1.1, .01, .22) + buf(1.1)
    for _ in range(26):
        t = T(.05)
        f = rng.uniform(500, 1700)
        add(x, np.sin(math.tau * (f * t + f * 4 * t * t)) * np.hanning(len(t)), rng.uniform(.03, .85), rng.uniform(.1, .5))
    save('splash', x, .55)
    x = buf(1.7)
    for k in range(9):
        add(x, creak(.13, 60 + k * 3, 80), k * .17, .5)
    save('winch', add(x, wood(140, .3, .05), 1.45, .5), .5)
    d = 4.5
    big = struck(d, 147, [1, 2.0, 2.41, 3.0, 4.5, 5.35, 6.7], 2.1, .84) * (1 + .12 * np.sin(math.tau * 1.9 * T(d)))
    save('bell-big', add(big, low(noise(.1), 900) * env(.1, .0005, .02), 0, 1.5), .75)
    save('lid', add(add(buf(.7), metal(840, .6, .14), 0, .5), metal(790, .4, .1), .09, .3), .45)
    x = buf(.9)
    add(x, latch(), 0, .8)
    save('chest', add(x, creak(.6, 38, 70), .15, .9), .55)
    x = band(noise(.5), 900, 6500) * env(.5, .03, .16)
    save('lamp-on', add(add(buf(.6), x, 0, .5), struck(.4, 1320, [1, 2, 3], .12, .6), .05, .35), .4)
    save('spark', add(fire(1.2) * env(1.2, .02, .4), whoosh(.5, 200, 900), 0, 1.), .55)
    save('push', low(noise(.7), 420) * np.sin(math.pi * T(.7) / .7) + add(buf(.7), wood(110, .3, .06), .05, .6), .5)
    save('sweep', band(noise(.55), 1800, 8000) * np.sin(math.pi * T(.55) / .55) ** 2, .3)
    save('coin', add(add(buf(.5), metal(2900, .4, .1), 0, .4), metal(3300, .3, .1), .07, .4), .4)
    t = T(.62)
    f = np.interp(t / .62, [0, .3, 1], [520, 760, 430])
    ph = np.cumsum(f) / SR * math.tau
    save('meow', band(sum(np.sin(ph * k) / k for k in range(1, 9)), 700, 2600) * np.sin(math.pi * t / .62) ** .7, .4)
    t = T(3)
    save('purr', band(noise(3) * (.5 + .5 * np.sign(np.sin(math.tau * 25 * t))) * (.65 + .35 * np.sin(math.tau * .7 * t)), 60, 420) * np.minimum(1, t / .4) * np.minimum(1, (3 - t) / .5), .5)
    for n, sy in (('say-1', 'aeo'), ('say-2', 'ioae'), ('say-3', 'oua'), ('say-4', 'eaiou')):
        save(n, voice(sy), .5)
    t = T(.5)
    save('flap', band(noise(.5), 400, 2600) * (np.sin(math.tau * 13 * t) > .2) * np.exp(-t * 4), .35)


def save(name, x, peak=.85, pad=0.):
    """pad：循環音樂在前後各多錄一小段，讓 MP3 的編碼空白不影響接縫。"""
    x = x / np.abs(x).max() * peak
    if pad:
        k = int(pad * SR)
        x = np.concatenate([x[-k:], x, x[:k]])
    else:
        x[-400:] *= np.linspace(1, 0, 400)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', str(OUT / f'{name}.mp3')], input=pcm, check=True)


def score():
    """會自己作曲的配樂用的單音，全部是 D4。遊戲再依需要變高或變低。"""
    def tail(x, d=2.4, wet=.3, more=1.8):
        x = np.concatenate([x, np.zeros(int(more * SR))])
        r = np.random.default_rng(11).standard_normal(int(d * SR)) * np.exp(-T(d) * 2.9)
        y = fftconvolve(x, low(r, 4200))[:len(x)]
        y = x + y / np.abs(y).max() * np.abs(x).max() * wet
        return y * np.minimum(1, (len(y) - np.arange(len(y))) / (.6 * SR))
    D = hz('D4')
    save('note-harp', tail(add(pluck(D, 2.2, .45), pluck(D * 2, 1.4, .3), 0, .18)), .6)
    save('note-flute', tail(flute(D, 1.5) * np.minimum(1, T(1.5) / .16), 2.6, .5), .5)
    t = T(3.2)
    glass = sum(np.sin(math.tau * D * r * t + k) * np.exp(-t * q) * g for k, (r, g, q) in enumerate(((1, 1, 1.5), (2.76, .34, 2.6), (5.4, .13, 4.5), (1.003, .6, 1.3))))
    save('note-glass', tail(glass * np.minimum(1, t / .004), 3.2, .6), .5)
    save('note-pad', tail(low(strings(D, 6.5, 2.2, 2.6) + .5 * strings(D * 1.5, 6.5, 3., 2.4), 1300), 2., .4, 1.2), .5)
    t = T(6)
    vib = 1 + .006 * np.sin(math.tau * 4.6 * t) * np.clip(t - 1.2, 0, 1)
    sing = np.zeros(len(t))
    for dt in (-.006, 0, .005, .011):
        ph = np.cumsum(D * (1 + dt) * vib) / SR * math.tau + dt * 900
        src = sum(np.sin(ph * k) / k ** 1.1 for k in range(1, 14))
        sing += band(src, 520, 860) + .5 * band(src, 1000, 1350) + .25 * low(src, 420)
    save('note-choir', tail(sing * np.sin(math.pi * np.clip(t / 6, 0, 1)) ** .8, 3., .7, 1.6), .5)
    # 沼澤的蛙與密林的夜鳥
    x = np.zeros(int(1.1 * SR))
    for k, (at, f) in enumerate(((0, 230), (.26, 212), (.5, 236))):
        q = T(.2)
        ph = np.cumsum(f * (1 + .25 * np.sin(math.pi * q / .2))) / SR * math.tau
        add(x, band(sum(np.sin(ph * n) / n for n in range(1, 12)) * (.5 + .5 * np.sin(math.tau * 46 * q)), 320, 1500) * np.sin(math.pi * q / .2) ** .6, at, 1 - .2 * k)
    save('frog', tail(x, 1.2, .25, .8), .5)
    x = np.zeros(int(2.4 * SR))
    for at, d, f in ((0, .42, 392), (.78, .24, 404), (1.1, .8, 378)):
        q = T(d)
        ph = np.cumsum(f * (1 + .03 * np.sin(math.pi * q / d))) / SR * math.tau
        add(x, (np.sin(ph) + .18 * np.sin(2 * ph) + .03 * np.random.default_rng(3).standard_normal(len(q))) * np.sin(math.pi * q / d) ** .5, at)
    save('owl', tail(x, 2.6, .5, 1.6), .5)
    t = T(4.5)
    save('note-low', tail((np.sin(math.tau * D / 2 * t) + .5 * np.sin(math.tau * D * t) + .25 * low(strings(D / 2, 4.5, .8, 2.), 500)) * np.minimum(1, t / .25) * np.exp(-t * .75), 2.6, .5), .6)


def wild():
    """野外：遠處的長嗥與號角。"""
    def cry(d, f0, bend):
        t = T(d); u = t / d
        f = f0 * (1 + bend * np.sin(np.clip(u * 1.25, 0, 1) * math.pi * .55) - .22 * np.clip((u - .72) / .28, 0, 1) ** 2) * (1 + .006 * np.sin(2 * math.pi * 5.3 * t) * np.clip(u * 3 - .6, 0, 1))
        ph = 2 * math.pi * np.cumsum(f) / SR
        x = np.sin(ph) + .42 * np.sin(2 * ph + .4) + .2 * np.sin(3 * ph + 1) + .08 * np.sin(4 * ph)
        x += .05 * sosfilt(butter(2, [500, 2200], 'band', fs=SR, output='sos'), np.random.default_rng(5).standard_normal(len(t)))
        return x * np.clip(u / .14, 0, 1) ** 1.4 * np.clip((1 - u) / .3, 0, 1) ** 1.2
    out = np.zeros(int(6.2 * SR))
    for at, d, f, b, g in ((0, 2.6, 330, .52, 1), (1.15, 2.9, 262, .6, .5), (2.1, 2.3, 392, .42, .34)):
        q = cry(d, f, b) * g; i = int(at * SR); out[i:i + len(q)] += q
    # 山谷回音
    for delay, g in ((.31, .34), (.67, .22), (1.13, .13)):
        i = int(delay * SR); out[i:] += sosfilt(butter(2, 1500, 'low', fs=SR, output='sos'), out[:-i]) * g
    save('howl', out, .6, pad=.1)


def feel():
    """身體與劍的重量：抽劍、起落、喘氣、出力，以及數輪者自己的聲音。"""
    buf = lambda d: np.zeros(int(d * SR))
    def breath(d, f0, f1, out=True, rough=.0):
        """氣音：聲帶不振動，只有口腔的共鳴在動。rough 為喉嚨出力的程度。"""
        t = T(d)
        u = t / d
        e = (np.minimum(1, u / .08) * (1 - u) ** 1.3) if out else np.sin(math.pi * np.clip(u, 0, 1)) ** 1.4
        n = noise(d)
        k = np.clip(u, 0, 1)
        x = band(n, f0 * .7, f0 * 1.5) * (1 - k) + band(n, f1 * .7, f1 * 1.5) * k + band(n, 2300, 5200) * .22
        if rough:
            ph = np.cumsum(132 * (1 - .28 * u) * (1 + .03 * np.sin(math.tau * 38 * t))) / SR * math.tau
            src = sum(np.sin(ph * q) / q ** .9 for q in range(1, 20))
            x = x * .55 + (band(src, 480, 820) + .6 * band(src, 1000, 1500) + .5 * low(src, 300)) * rough
        return x * e
    boom = lambda f, d, k: np.sin(math.tau * np.cumsum(f * (1 + 1.4 * np.exp(-T(d) * 30))) / SR) * np.exp(-T(d) * k)
    # 抽劍：皮鞘的摩擦、劍身滑出、最後一聲輕鳴；收劍倒過來
    t = T(.34)
    scrape = band(noise(.34), 2200, 7600) * (.35 + .65 * (t / .34) ** 1.5) * np.minimum(1, t / .03) * np.minimum(1, (.34 - t) / .02) * (.75 + .25 * np.sin(math.tau * 58 * t))
    ring = struck(1., 2140, [1, 1.48, 2.31, 3.1], .34, .7)
    x = add(add(buf(1.25), low(noise(.1), 900) * env(.1, .004, .03), 0, .7), scrape, .03, .8)
    save('sword-out', add(x, ring, .33, .34), .5)
    x = add(buf(.62), scrape[::-1] * np.linspace(1, .5, len(scrape)), 0, .6)
    save('sword-in', add(add(x, wood(240, .2, .03), .33, .8), struck(.2, 1500, METAL, .02, .7), .33, .2), .42)
    # 起跳：衣料一甩、腳尖蹬地；蹲下：皮帶與布料
    cloth = lambda d, g: band(noise(d), 700, 3200) * np.sin(math.pi * T(d) / d) ** 2 * g
    x = add(add(buf(.34), low(noise(.12), 700) * env(.12, .003, .04), 0, 1.5), cloth(.24, .5), .02)
    save('jump', add(x, breath(.18, 700, 1100), .01, .22), .4)
    creak = np.clip(np.sin(math.tau * np.cumsum(np.linspace(70, 48, int(.16 * SR))) / SR), .88, 1) - .88
    save('crouch', add(add(buf(.36), cloth(.3, .7), 0), band(creak * 8, 500, 2400), .08, .25), .3)
    # 落地：輕的是腳掌與衣服；重的悶、低，之後才聽到一口氣被震出來
    save('land-soft', add(add(add(buf(.4), boom(74, .22, 22), 0, .8), low(noise(.16), 700) * env(.16, .002, .05), 0, 1.4), cloth(.22, .35), .05), .5)
    x = add(add(buf(1.), boom(47, .6, 8), 0, 1.3), low(noise(.34), 420) * env(.34, .002, .12), 0, 2.2)
    add(x, band(noise(.4), 900, 3000) * env(.4, .01, .14), .03, .22)
    save('land-hard', add(x, breath(.36, 560, 420, True, .5), .1, .55), .8)
    # 出力與挨打
    for k, (a, b, d) in enumerate(((820, 560, .2), (700, 500, .24), (940, 620, .17))):
        save(f'effort-{k + 1}', breath(d, a, b, True, .45 + .12 * k), .34)
    save('oof', add(breath(.3, 620, 380, True, .9), boom(70, .2, 20), 0, .5), .5)
    # 喘不過氣：急促的兩吸兩吐；緩過來：一口長長的氣
    x = buf(1.9)
    for at, d, a, b, o, g in ((0, .34, 1500, 2100, False, .6), (.36, .4, 900, 560, True, 1.), (.84, .32, 1500, 2100, False, .55), (1.18, .5, 860, 480, True, .9)):
        add(x, breath(d, a, b, o, .18 if o else 0), at, g)
    save('winded', x, .42)
    save('breath', add(add(buf(1.3), breath(.45, 1400, 1900, False), 0, .5), breath(.75, 800, 460), .47, .8), .3)
    # 砍在狼身上：厚毛、皮肉、骨頭、擦過，四種不同的手感
    fur = lambda f, k, a, b, g: add(add(buf(.4), boom(f, .32, k), 0, 1.), band(noise(.22), a, b) * env(.22, .001, .075), 0, g)
    save('hit-fur-1', add(fur(88, 14, 500, 2600, .8), band(noise(.16), 2500, 7000) * env(.16, .004, .05), .012, .3))
    save('hit-fur-2', add(fur(74, 12, 300, 1500, 1.1), low(noise(.14), 500) * env(.14, .002, .05), .02, 1.))
    save('hit-fur-3', add(fur(98, 18, 700, 3200, .7), struck(.14, 520, WOOD, .018), .006, .55))
    save('hit-fur-4', add(fur(108, 22, 1500, 6200, .8), whoosh(.16, 2400, 5200), .03, .4), .75)
    save('lift', add(add(buf(.6), whoosh(.3, 500, 4200), 0, .9), struck(.4, 620, [1, 1.9, 2.7, 4.3], .07, .8), .08, .8))
    save('swoop', whoosh(1.1, 240, 1500, 1., .42) + low(whoosh(1.1, 120, 420, 1.1, .4), 600) * .8, .6)

    # 數輪者：年輪繃緊、枯幹呻吟、巨木落地
    def groan(d, f0, f1, g=1.):
        t = T(d)
        f = f0 + (f1 - f0) * (t / d) + 3 * np.sin(math.tau * 2.1 * t) + np.cumsum(rng.standard_normal(len(t))) * .003
        pulse = np.clip(np.sin(np.cumsum(f) / SR * math.tau), .8, 1) - .8
        body = band(pulse * 5, 160, 900) + 1.2 * band(pulse * 5, 900, 2100)
        return body * np.sin(math.pi * t / d) ** .6 * g
    def crack(n, d):
        x = buf(d)
        for i in range(n):
            add(x, wood(rng.uniform(190, 620), .2, rng.uniform(.01, .035)), (i / n) ** 1.5 * d * .7, rng.uniform(.3, 1.) * (1 - i / n * .6))
        return x
    trunk = lambda d, f, k: add(boom(f, d, k) * 1.2, struck(min(d, .9), f * 1.9, WOOD, .16, .7), 0, .7)
    save('warden-draw', add(groan(1., 24, 46, 1.) + buf(1.), crack(7, .8), .1, .22), .75)
    save('warden-sweep', add(whoosh(.9, 90, 620, 1.2, .45) * 1.2, groan(.5, 60, 38, .5), .1), .85)
    x = add(add(buf(1.9), trunk(1.4, 38, 4.5), 0, 1.3), low(noise(.7), 300) * env(.7, .002, .26), 0, 2.2)
    save('warden-slam', add(x, crack(13, 1.1), .03, .95), .95)
    save('warden-step', add(add(buf(.8), trunk(.6, 46, 9), 0, 1.), groan(.35, 48, 34, .3), .12), .7)
    t = T(2.4)
    save('warden-groan', add(groan(2.4, 31, 19, 1.2) + np.sin(math.tau * 82 * t) * np.sin(math.pi * t / 2.4) ** 2 * .12, crack(9, 1.6), .5, .16), .8)
    x = buf(1.8)
    for k in range(5):
        add(x, trunk(.5, 44 + 3 * (k % 2), 9), k * .33, .9 - .06 * k)
    save('warden-roll', add(x, low(noise(1.8), 260) * np.sin(math.pi * T(1.8) / 1.8) ** .5, 0, 1.1), .9)


def lands():
    """八片地各自的底聲與近聲。底聲無縫循環，近聲由遊戲零星播放並改變高低。"""
    r = np.random.default_rng(805)
    N = lambda d: r.standard_normal(int(d * SR))
    sin = lambda f, d: np.sin(math.tau * f * T(d) + r.uniform(0, 6))
    slow = lambda d, *p: sum(np.sin(math.tau * T(d) / q + i * 1.7) for i, q in enumerate(p)) / len(p) * .5 + .5
    def room(x, d=1.2, wet=.3, cut=3800, more=.9):
        x = np.concatenate([x, np.zeros(int(more * SR))])
        y = fftconvolve(x, low(np.random.default_rng(4).standard_normal(int(d * SR)) * np.exp(-T(d) * 5 / d), cut))[:len(x)]
        y = x + y / np.abs(y).max() * np.abs(x).max() * wet
        return y * np.minimum(1, (len(y) - np.arange(len(y))) / (.25 * SR))
    def bed(name, make, d=9, peak=.5):
        n, k = int(d * SR), int(1.5 * SR)
        x = make(d + 1.5)
        w = np.sqrt(np.linspace(0, 1, k))
        x[:k] = x[:k] * w + x[n:n + k] * w[::-1]
        # 每片地聽起來一樣大聲：先對齊平均響度，太尖的地方壓圓
        x = np.tanh(x[:n] / np.sqrt(np.mean(x[:n] ** 2)) * .16)
        save(name, x, min(peak, np.abs(x).max() * .5), pad=.1)
    def rustle(d, lo=1800, hi=7000, n=26):
        """一小把碎聲：許多極短的沙沙疊在一起。"""
        x = np.zeros(int(d * SR))
        for _ in range(n):
            L = r.uniform(.012, .06); u = r.beta(1.6, 2.2) * (d - .08)
            add(x, band(N(L), lo * r.uniform(.8, 1.2), hi) * np.hanning(int(L * SR)), u, r.uniform(.2, 1))
        return x
    def drop(f, d=.16, up=1.7, q=22):
        t = T(d)
        return np.sin(math.tau * np.cumsum(f * (1 + (up - 1) * (t / d) ** .6)) / SR) * np.exp(-t * q) * np.minimum(1, t / .004)
    # 底聲：草浪、林下、淺水、風穿過空管、石頭的低鳴、心跳、空筒、蟲與慢氣泡
    bed('bed-meadow', lambda d: band(N(d), 900, 4200) * slow(d, 4.5, 2.25, 9) ** 2.4 * .9 + band(N(d), 3800, 9000) * slow(d, 4.5, 3) ** 3 * .35 + low(N(d), 300) * .25)
    def forest(d):
        x = low(N(d), 520) * .5 * (.6 + .4 * slow(d, 9, 4.5)) + band(N(d), 1400, 3000) * slow(d, 9, 3) ** 3 * .3
        for _ in range(7):
            add(x, rustle(.5, 2400, 8000, 9), r.uniform(0, d - .6), .22)
        return x
    bed('bed-forest', forest)
    def marsh(d):
        x = band(N(d), 180, 700) * slow(d, 3, 4.5) ** 2 * .6
        for _ in range(int(d * 5)):
            add(x, drop(r.uniform(260, 820), r.uniform(.06, .16), r.uniform(1.2, 2.1)), r.uniform(0, d - .2), r.uniform(.05, .3))
        for _ in range(5):
            add(x, band(N(.9), 500, 1600) * np.hanning(int(.9 * SR)), r.uniform(0, d - 1), .25)
        return x
    bed('bed-marsh', marsh)
    def high(d):
        g = slow(d, 9, 4.5, 2.25) ** 2
        x = band(N(d), 260, 900) * g * 1.1 + band(N(d), 2400, 6000) * g ** 2 * .2
        for f, k in ((311, .5), (466, .34), (622, .2)):
            x += band(N(d), f * .985, f * 1.015) * slow(d, 9 / (1 + k * 4), 4.5) ** 3 * 1.7 * k
        return x
    bed('bed-high', high)
    def ruin(d):
        x = sum(sin(f, d) * slow(d, p) * g for f, p, g in ((92, 9, .5), (138.6, 4.5, .3), (185, 3, .16), (277, 9, .07))) + band(N(d), 300, 800) * .1
        for _ in range(4):
            q = r.uniform(0, d - 1.2); add(x, struck(1, r.uniform(700, 1300), [1, 2.3, 3.9], .25) * .12, q); add(x, struck(1, 900, [1, 2.3, 3.9], .25) * .05, q + .33)
        return x
    bed('bed-ruin', ruin)
    def pith(d):
        x = low(N(d), 260) * .22 + band(N(d), 500, 1200) * slow(d, 9) * .08
        for at, g in ((1.6, 1), (2.02, .7)):
            add(x, np.sin(math.tau * np.cumsum(74 - 22 * np.minimum(1, T(.6) * 4)) / SR) * env(.6, .012, .34), at, 1.5 * g)
            # 手機喇叭放不出低頻，疊一層木頭裂開的脆響
            add(x, struck(.3, 410, WOOD, .04, .8) * .5 + band(N(.3), 900, 3200) * env(.3, .002, .05) * .5, at, .55 * g)
        for _ in range(3):
            add(x, struck(.8, r.uniform(1900, 3300), [1, 1.49, 2.2], .22) * .05, r.uniform(3, d - 1))
        return x
    bed('bed-pith', pith)
    def curl(d):
        x = sum(band(N(d), f * .97, f * 1.03) * slow(d, p) ** 2 * g for f, p, g in ((118, 4.5, 2.2), (236, 9, 1.2), (354, 3, .7)))
        for _ in range(16):
            add(x, rustle(.14, 2200, 9000, 5), r.uniform(0, d - .2), r.uniform(.1, .4))
        return x
    bed('bed-curl', curl)
    def honey(d):
        t = T(d); x = np.zeros(len(t))
        for f, p in ((196, 4.5), (207, 9), (262, 3)):
            ph = math.tau * f * t + 2.5 * np.sin(math.tau * t / p * 2)
            x += sum(np.sin(ph * k) / k ** 1.5 for k in range(1, 7)) * slow(d, p) ** 2 * .16
        for _ in range(9):
            add(x, drop(r.uniform(90, 210), .3, 1.9, 11), r.uniform(0, d - .4), r.uniform(.3, .8))
        return low(x, 2600)
    bed('bed-honey', honey)
    # 近聲
    x = np.zeros(int(.5 * SR))
    for i in range(6): add(x, struck(.28, r.uniform(2900, 4600), [1, 1.34, 2.1], .06), i * .045 + r.uniform(0, .02), r.uniform(.3, 1))
    save('bellgrass', room(x, .5, .2, 6000, .3), .4)
    save('rustle', rustle(.75), .45)
    t = T(.9); save('creak', room(band(np.sign(np.sin(math.tau * np.cumsum(24 + 20 * np.sin(math.pi * t / .9)) / SR)) * .5 + N(.9) * .1, 260, 1500) * np.sin(math.pi * t / .9) ** 1.5, 1.4, .5), .45)
    save('drip', room(drop(1150, .12, 1.5, 34), .7, .25, 5000, .5), .4)
    save('glop', room(add(drop(150, .32, 2.3, 10), band(N(.05), 300, 1400) * env(.05, .002, .02), .05, .5), .4, .12, 2200, .2), .5)
    t = T(1.3); f = 523 * (1 + .012 * np.sin(math.tau * 5 * t)) * (1 - .05 * t); save('pipe', room((np.sin(math.tau * np.cumsum(f) / SR) * .6 + band(N(1.3), 480, 1400) * .55 + .12 * np.sin(math.tau * np.cumsum(f * 2.01) / SR)) * np.sin(math.pi * t / 1.3) ** .8, 1.6, .4), .45)
    x = np.zeros(int(.5 * SR))
    for i in range(16): add(x, struck(.05, r.uniform(900, 2600), [1, 1.9, 3.1], .008), r.beta(1.4, 2.4) * .42, r.uniform(.15, 1))
    save('grit', x, .45)
    save('tick', room(struck(.25, 1240, [1, 2.32, 3.7, 5.1], .05, .8), 1.9, .5, 3200, 1.5), .42)
    x = np.zeros(int(1.2 * SR))
    for i, f in enumerate((2093, 2637, 3136)): add(x, struck(1, f, [1, 1.5, 2.76], .32, .7), i * .05, 1 - i * .25)
    save('chink', room(x, 1.5, .35, 7000), .4)
    save('hiss', band(N(1.1), 2600, 9000) * env(1.1, .12, .9), .35)
    x = np.zeros(int(.4 * SR))
    for i in range(11): add(x, band(N(.018), 1400 * r.uniform(.7, 1.6), 8000) * env(.018, .0006, .007), r.beta(1.2, 2) * .32, r.uniform(.3, 1))
    save('crackle', x + .25 * low(struck(.4, 230, WOOD, .05), 900), .5)
    t = T(1.6); save('tube', room(sum(band(N(1.6), q * .985, q * 1.015) * g for q, g in ((174, 1), (348, .6), (522, .3))) * np.sin(math.pi * t / 1.6) ** 1.2, 1.2, .3, 1600), .5)
    save('drum', room(struck(.5, 168, [1, 1.58, 2.14, 2.9], .11, .7) + band(N(.5), 400, 1800) * env(.5, .001, .025) * .6, .9, .3, 1800, .4), .5)
    save('shell', add(struck(.35, 1750, [1, 1.62, 2.44], .03), rustle(.25, 2600, 9000, 8), .02, .6), .42)


def arts():
    """四招新劍技與換手的聲音：閉著眼睛也分得出是哪一招。"""
    buf = lambda d: np.zeros(int(d * SR))
    boom = lambda f, d, k: np.sin(math.tau * np.cumsum(f * (1 + 1.2 * np.exp(-T(d) * 26))) / SR) * np.exp(-T(d) * k)
    bell = lambda f, d, k: struck(d, f, [1, 2.01, 3.02, 4.2], k, .6)
    # 逐風：腳一蹬、風聲一路往上衝，最後一聲清亮
    x = add(add(buf(.95), boom(66, .2, 20), 0, .9), whoosh(.46, 240, 5200, .8, .75), .02, 1.3)
    save('skill-3', add(add(x, whoosh(.24, 1800, 8200, .5), .36, .8), bell(1480, .5, .16), .4, .25))
    # 三葉：乾而短的一劍，像撕開一片葉子；連出三次就是三拍
    x = add(add(buf(.42), whoosh(.24, 1100, 5200, .5, .5), .04, 1.2), band(noise(.07), 2600, 9000) * env(.07, .002, .02), .1, .7)
    save('skill-4', add(x, struck(.28, 1860, [1, 1.5, 2.6], .05, .6), .12, .22))
    # 回枝：先是往回收的一口氣，靜一下，再一聲紮實的直刺
    pull = whoosh(.3, 420, 2200, .8, .3)[::-1]
    x = add(add(buf(1.), pull, 0, .7), whoosh(.16, 1500, 6800, .4), .4, 1.3)
    save('skill-5', add(add(x, boom(92, .18, 22), .44, .9), struck(.3, 620, METAL, .06, .7), .45, .35))
    # 伏草：低低貼著地的一大片草聲
    t = T(.5)
    x = add(buf(.85), band(noise(.5), 900, 6400) * np.sin(math.pi * t / .5) ** 1.5 * (.6 + .4 * np.sin(math.tau * 27 * t)), .1, .9)
    save('skill-6', add(add(x, whoosh(.34, 150, 900, .9, .5), .1, 1.4), boom(58, .2, 16), .04, .7))
    # 換手：同一組兩個音。窗口打開只有第一個音；喊你是兩個音往上；接到了是兩個音一起響
    a, b = bell(784, .9, .22), bell(1175, 1.1, .28)
    save('swap-open', add(buf(.6), bell(784, .5, .12), 0, 1.), .3)
    save('swap-call', add(add(add(buf(1.5), a, 0, 1.), b, .17, 1.1), b, .5, .45), .5)
    save('swap-take', add(add(add(buf(1.4), a, 0, .9), b, .01, 1.), boom(98, .24, 15), 0, .6), .5)
    # 敲劍引狼：兩下金屬
    hit = struck(.3, 540, METAL, .07, .75)
    save('taunt', add(add(buf(.6), hit, 0, 1.), hit, .16, .9), .45)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    buf = lambda d: np.zeros(int(d * SR))
    for k, n in zip(('grass', 'dirt', 'stone', 'wood', 'water', 'mud'), '草土石木水泥'):
        save(f'step-{k}', add(add(add(buf(1.9), step(n)), step(n), .5, .9), add(buf(.9), step(n)), 1., .95), .6)
        save(f'step-{k}-1', step(n), .6)
    save('metal', metal())
    save('wood', wood())
    save('swing', whoosh(.42, 380, 3200))
    save('draw', add(whoosh(.5, 1500, 6800, .35) * .5, metal(2100, .5, .4), .28, .5))
    x = add(buf(2.1), charge(), 0, .8)
    add(x, whoosh(.45, 320, 4600), .82, 1.7)
    add(x, metal(930, 1.1, .45), 1.04, .9)
    add(x, drum(58, .5), 1.03, .8)
    save('skill', x)
    save('growl', growl())
    save('hello', voice('aeo'), .5)
    save('talk', voice('eoaieuoa'), .5)
    save('wind', loop(wind, 9), .5, pad=.1)
    save('brook', loop(water, 9), .5, pad=.1)
    combat()
    town()
    wild()
    score()
    lands()
    for n, x in zip(('theme-calm', 'theme-lead', 'theme-battle'), music()):
        save(n, x, .7, pad=.1)
    feel()
    arts()
    for p in sorted(OUT.glob('*.mp3')):
        print(p.name, p.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    import sys
    {'town': town, 'wild': wild, 'score': score, 'feel': feel, 'lands': lands, 'arts': arts}.get(''.join(sys.argv[1:]), main)()
