"""手繪風臉部貼圖：八種表情、眨眼與說話嘴型，畫成一張圖集。"""
import cairosvg

CW, CH = 512, 330
EYES = ['平靜', '微笑', '開心', '驚訝', '生氣', '難過', '懷疑', '害羞', '眨眼']
MOUTHS = ['平靜', '微笑', '開心', '驚訝', '生氣', '難過', '懷疑', '害羞', '說話一', '說話二']
INK, LASH = '#3a2230', '#35202c'

# 張開、上緣傾斜、下緣抬高、眉傾斜、眉高、虹膜大小、臉紅
P = {
    '平靜': (1, 0, 0, 0, 0, 1, .25), '微笑': (.86, 2, 9, -3, -3, 1, .45), '開心': ('arc', 0, 0, -4, -13, 1, .7),
    '驚訝': (1.16, 0, -3, -4, -24, .78, .2), '生氣': (.8, -11, 3, 19, 13, .92, .1), '難過': (.8, 10, 2, -17, -4, 1, .25),
    '懷疑': ('half', 0, 5, 8, 4, 1, .1), '害羞': (.72, 7, 6, -11, -6, 1, 1), '眨眼': ('shut', 0, 0, 0, 2, 1, .25),
}


def eye(s, p, iris, brow):
    """s=1 為畫面右側。以右眼作圖，左眼鏡像。"""
    op, tilt, low, ba, by, size, blush = p
    tilt, ba = -tilt, -ba         # 表中正值代表內側下壓（生氣的方向）
    half = op == 'half'
    if half:
        op = .62 if s > 0 else .88
        by = -14 if s < 0 else by
        ba = 10 if s > 0 else -6
    g = [f'<g transform="translate({CW / 2 + s * 112} 196) scale({s} 1)">']
    g.append(f'<ellipse cx="20" cy="74" rx="40" ry="16" fill="#e8705a" opacity="{blush * .42:.2f}"/>')
    if blush > .6:
        g += [f'<path d="M{x} 82l10-16" stroke="#d8604f" stroke-width="4" stroke-linecap="round" opacity=".6"/>' for x in (4, 20, 36)]
    if op in ('arc', 'shut'):
        d = 'M-46 14C-26-26 26-28 50 8' if op == 'arc' else 'M-46 6C-22 30 26 30 52 4'
        g.append(f'<path d="{d}" fill="none" stroke="{LASH}" stroke-width="13" stroke-linecap="round"/>')
        g.append(f'<path d="M44 {4 if op == "arc" else 12}l18 {-10 if op == "arc" else 4}" stroke="{LASH}" stroke-width="8" stroke-linecap="round"/>')
    else:
        t, b = -48 * op, 46 - low
        o = f'M-46 {10 + tilt * .2}C-40 {t + tilt} 22 {t - 8 - tilt * .4} 50 {-6 - tilt * .9}C52 {b * .55} 30 {b} 2 {b}C-26 {b} -42 {b * .7} -46 {10 + tilt * .2}Z'
        g += [f'<clipPath id="c{s}"><path d="{o}"/></clipPath>', f'<path d="{o}" fill="#fff8ee"/>', f'<g clip-path="url(#c{s})">',
              f'<ellipse cx="3" cy="2" rx="{33 * size}" ry="{45 * size}" fill="{iris[1]}"/>',
              f'<ellipse cx="3" cy="17" rx="{25 * size}" ry="{28 * size}" fill="{iris[0]}"/>',
              f'<ellipse cx="3" cy="2" rx="{13 * size}" ry="{20 * size}" fill="{INK}"/>',
              f'<path d="M-50 {t - 30}H60V{t + 26}C30 {t + 12} -20 {t + 14} -50 {t + 34}Z" fill="#8a5c68" opacity=".38"/>',
              f'<ellipse cx="{3 - s * 12}" cy="-17" rx="10" ry="12.5" fill="#fff"/><circle cx="{3 + s * 13}" cy="22" r="5.5" fill="#fff" opacity=".9"/></g>',
              f'<path d="M-48 {12 + tilt * .2}C-42 {t - 2 + tilt} 22 {t - 12 - tilt * .4} 53 {-8 - tilt * .9}L66 {-20 - tilt * .9}L55 {5 - tilt * .6}C30 {t + 6 - tilt * .3} -22 {t + 12 + tilt} -48 {12 + tilt * .2}Z" fill="{LASH}"/>',
              f'<path d="M50 {4 - tilt * .5}C50 {b * .6} 36 {b - 3} 18 {b}" fill="none" stroke="{LASH}" stroke-width="4.5" stroke-linecap="round"/>',
              f'<path d="M-26 {t - 6 + tilt * .5}C-6 {t - 17} 24 {t - 16 - tilt * .3} 42 {t * .55 - 13 - tilt * .6}" fill="none" stroke="#a5604f" stroke-width="3.5" stroke-linecap="round"/>']
    g.append(f'<path transform="translate(0 {-88 + by}) rotate({ba})" d="M-44 6C-20-12 18-13 52 4C20-3-16-1-42 14Z" fill="{brow}"/></g>')
    return ''.join(g)


def mouth(name):
    line = lambda d, w=8: f'<path d="{d}" fill="none" stroke="#7c3b3c" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
    full = lambda d, tongue, teeth='': f'<path d="{d}" fill="#7a2d3a" stroke="#6a2c34" stroke-width="7" stroke-linejoin="round"/>{teeth}{tongue}'
    return {
        '平靜': line('M206 158C232 168 280 168 306 158') + line('M240 190C250 194 262 194 272 190', 4),
        '微笑': line('M188 146C222 184 290 184 324 146'),
        '開心': full('M178 132C220 146 292 146 334 132C326 214 290 236 256 236C222 236 186 214 178 132Z', '<path d="M214 214C236 190 276 190 298 214C284 232 228 232 214 214Z" fill="#e2766c"/>', '<path d="M190 141C226 150 286 150 322 141L317 162C282 169 230 169 195 162Z" fill="#fff8ee"/>'),
        '驚訝': full('M256 128C284 128 292 160 290 182C288 210 272 224 256 224C240 224 224 210 222 182C220 160 228 128 256 128Z', '<ellipse cx="256" cy="206" rx="20" ry="11" fill="#e2766c"/>'),
        '生氣': full('M200 196C214 150 298 150 312 196C284 206 228 206 200 196Z', '', '<path d="M212 184C228 160 284 160 300 184C278 190 234 190 212 184Z" fill="#fff8ee"/>'),
        '難過': line('M208 184C230 158 282 158 304 184'),
        '懷疑': line('M206 172C232 176 268 168 308 148'),
        '害羞': line('M204 164C216 150 228 150 240 164C252 178 264 178 276 164C284 154 296 152 308 162', 7),
        '說話一': full('M206 142C234 150 278 150 306 142C302 192 282 206 256 206C230 206 210 192 206 142Z', '<ellipse cx="256" cy="194" rx="24" ry="9" fill="#e2766c"/>', '<path d="M214 148C240 154 272 154 298 148L295 160C272 164 240 164 217 160Z" fill="#fff8ee"/>'),
        '說話二': full('M214 156C236 148 276 148 298 156C290 180 274 186 256 186C238 186 222 180 214 156Z', '<ellipse cx="256" cy="178" rx="18" ry="6" fill="#e2766c"/>'),
    }[name]


def sheet(cells):
    body = ''.join(f'<svg x="{i % 2 * CW}" y="{i // 2 * CH}" width="{CW}" height="{CH}" viewBox="0 0 {CW} {CH}">{c}</svg>' for i, c in enumerate(cells))
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{CW * 2}" height="{CH * 5}">{body}</svg>'


IRIS = {'琥珀': ('#f5b53f', '#9a4f2a'), '青綠': ('#6fd0b4', '#22706c'), '灰藍': ('#a5cbe0', '#45648c'), '栗紅': ('#d98a62', '#6e3038')}


def export(out):
    for i, iris in enumerate(IRIS.values()):
        svg = sheet([eye(-1, P[n], iris, '#54323a') + eye(1, P[n], iris, '#54323a') for n in EYES])
        cairosvg.svg2png(bytestring=fix_ids(svg).encode(), write_to=str(out / f'eyes-{i}.png'), scale=.75)
    cairosvg.svg2png(bytestring=sheet([mouth(n) for n in MOUTHS]).encode(), write_to=str(out / 'mouth.png'), scale=.5)


def fix_ids(svg):
    """每格使用各自的裁切編號，避免互相影響。"""
    parts = svg.split('<svg x=')
    return parts[0] + ''.join('<svg x=' + p.replace('id="c', f'id="k{i}c').replace('url(#c', f'url(#k{i}c') for i, p in enumerate(parts[1:]))
