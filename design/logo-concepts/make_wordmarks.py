# Builds the moadm wordmark concepts (wordmarks/*.svg) and wordmarks.html from hand-drawn letter geometry.
# Letters are stroke paths on a baseline at y=60 with the x-height top at y=20.
# Run: python make_wordmarks.py
import pathlib

DEEP, GREEN, MID, MINT, LIME = "#1e3b2e", "#2e7d5b", "#1b5e42", "#2ee6a8", "#d4f56b"
OUT = pathlib.Path(__file__).parent


def lower(x, ch, asc=0):
    """(path, width) for one lowercase letter whose left stroke center sits at x."""
    if ch == "m":
        return f"M{x} 60V38a11 11 0 0 1 22 0v22M{x+22} 38a11 11 0 0 1 22 0v22", 44
    if ch == "o":
        return f"M{x} 40a20 20 0 1 0 40 0a20 20 0 1 0-40 0", 40
    if ch == "a":
        return f"M{x} 41a19 19 0 1 0 38 0a19 19 0 1 0-38 0M{x+38} 22v38", 38
    if ch == "d":
        return f"M{x} 41a19 19 0 1 0 38 0a19 19 0 1 0-38 0M{x+38} {asc}v{60-asc}", 38
    raise ValueError(ch)


def layout(word, sw, gap, asc=0):
    """Letters placed left to right: list of (char, path, x, width) and the right edge."""
    x = sw / 2
    out = []
    for ch in word:
        p, w = lower(x, ch, asc)
        out.append((ch, p, x, w))
        x += w + sw + gap
    return out, x - gap - sw / 2


def svg(w, h, body, title, y0=0):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {y0} {w:.1f} {h}" fill="none">'
            f"<title>{title}</title>{body}</svg>")


def stroke(d, color, sw):
    return f'<path d="{d}" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'


files = {}

# 1. Monoline: even, friendly strokes; the o is a green→lime ring (the gathering circle from the hero)
sw = 10
L, W = layout("moadm", sw, 12)
grad = (f'<defs><linearGradient id="og" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{GREEN}"/>'
        f'<stop offset=".55" stop-color="{MINT}"/><stop offset="1" stop-color="{LIME}"/></linearGradient></defs>')
body = grad + "".join(stroke(p, "url(#og)" if ch == "o" else DEEP, sw) for ch, p, _, _ in L)
files["w1-monoline.svg"] = svg(W + sw / 2, 70, body, "moadm · 모노라인", -5)

# 2. Heavy: thick, tight strokes for small sizes; a lime piece sits by the d's ascender
sw = 16
L, W = layout("moadm", sw, 6, asc=6)
body = "".join(stroke(p, MID, sw) for _, p, _, _ in L)
dstem = next(x for ch, _, x, _ in L if ch == "d") + 38
body += f'<rect x="{dstem+14}" y="-8" width="16" height="16" rx="4" fill="{LIME}"/>'
files["w2-heavy.svg"] = svg(W + sw / 2 + 32, 84, body, "moadm · 굵은 글자", -12)

# 3. 모아·담: "moa" (gather) and "dm" (put in) in two greens, joined by a lime dot on the baseline
sw = 10
L, W = layout("moadm", sw, 16)
body = "".join(stroke(p, DEEP if i < 3 else GREEN, sw) for i, (_, p, _, _) in enumerate(L))
gap_mid = (L[2][2] + L[2][3] + L[3][2]) / 2
body += f'<circle cx="{gap_mid:.1f}" cy="58" r="5.5" fill="{LIME}"/>'
files["w3-moa-dam.svg"] = svg(W + sw / 2, 70, body, "moadm · 모아·담", -5)

# 4. Plug cord: the letters stand on one cord that ends in a plug
sw = 9
L, W = layout("moadm", sw, 12)
body = "".join(stroke(p, DEEP, sw) for _, p, _, _ in L)
end = W + 18
body += stroke(f"M{sw/2} 74H{end}", GREEN, 5)
body += f'<rect x="{end-2}" y="64" width="24" height="20" rx="7" fill="{GREEN}"/>'
body += (f'<rect x="{end+20}" y="67" width="12" height="5" rx="2.5" fill="{DEEP}"/>'
         f'<rect x="{end+20}" y="76" width="12" height="5" rx="2.5" fill="{DEEP}"/>')
files["w4-plug-cord.svg"] = svg(end + 36, 94, body, "moadm · 전선 위의 글자", -5)

# 5. Pieces: every stem is cut once, as if the letters were assembled from kit pieces
sw = 13
L, W = layout("moadm", sw, 9, asc=2)
cuts = ""
for ch, _, x, _ in L:
    for sx in {"m": [x, x + 22, x + 44], "a": [x + 38], "d": [x + 38]}.get(ch, []):
        cuts += f'<rect x="{sx-sw}" y="47" width="{2*sw}" height="3.5" fill="#000"/>'
    if ch == "o":
        cuts += f'<rect x="{x+18.25}" y="12" width="3.5" height="16" fill="#000"/>'
mask = (f'<mask id="cut" maskUnits="userSpaceOnUse" x="-10" y="-10" width="{W+40}" height="90">'
        f'<rect x="-10" y="-10" width="{W+40}" height="90" fill="#fff"/>{cuts}</mask>')
body = f'<defs>{mask}</defs><g mask="url(#cut)">' + "".join(stroke(p, GREEN, sw) for _, p, _, _ in L) + "</g>"
ocx = next(x for ch, _, x, _ in L if ch == "o") + 20
body += f'<circle cx="{ocx}" cy="40" r="6" fill="{LIME}"/>'
files["w5-pieces.svg"] = svg(W + sw / 2, 74, body, "moadm · 조각 글자", -6)


# 6. Uppercase: wide geometric MOADM; the A has no crossbar, a lime dot takes its place
def upper(x, ch):
    return {
        "M": (f"M{x} 60V4l24 32 24-32v56", 48),
        "O": (f"M{x} 32a28 28 0 1 0 56 0a28 28 0 1 0-56 0", 56),
        "A": (f"M{x} 60l24-56 24 56", 48),
        "D": (f"M{x} 60V4h12a28 28 0 0 1 0 56z", 40),
    }[ch]


sw, gap, x = 10, 14, 5
body = ""
for ch in "MOADM":
    p, w = upper(x, ch)
    body += stroke(p, DEEP, sw)
    if ch == "A":
        body += f'<circle cx="{x+24}" cy="44" r="6" fill="{LIME}"/>'
    x += w + sw + gap
files["w6-upper.svg"] = svg(x - gap - sw / 2, 72, body, "MOADM · 대문자", -4)

(OUT / "wordmarks").mkdir(exist_ok=True)
for name, s in files.items():
    (OUT / "wordmarks" / name).write_text(s, encoding="utf-8")

META = [
    ("w1-monoline.svg", "1. 모노라인", "같은 굵기의 둥근 선으로 쓴 소문자. o만 초록→라임 링으로 바꿔 첫 화면의 ‘모이는 원’과 이어져요."),
    ("w2-heavy.svg", "2. 굵은 글자", "굵고 촘촘한 획이라 작게 써도 또렷해요. d 옆의 라임 조각이 포인트."),
    ("w3-moa-dam.svg", "3. 모아·담", "moa(모아)와 dm(담)을 두 가지 초록으로 나누고 사이에 라임 점. 이름의 뜻을 글자에 담았어요."),
    ("w4-plug-cord.svg", "4. 전선 위의 글자", "글자들이 하나의 전선 위에 서 있고, 끝은 플러그. 플러그 마크와 함께 쓰기 좋아요."),
    ("w5-pieces.svg", "5. 조각 글자", "획마다 한 번씩 끊어서 조각을 이어 붙인 것처럼 보여요. o 안의 라임 점은 마지막 조각."),
    ("w6-upper.svg", "6. 대문자", "넓은 기하학 대문자. A의 가로획 대신 라임 점을 넣었어요."),
]


def card(f, t, d):
    s = files[f]
    return (f'<article class="card"><div class="row light"><span class="wm">{s}</span></div>'
            f'<div class="pair"><div class="row dark"><span class="wm mono">{s}</span></div>'
            f'<div class="row lime"><span class="wm mono">{s}</span></div></div>'
            f'<div class="small"><span class="s32">{s}</span><span class="s16">{s}</span><span>높이 32px · 16px</span></div>'
            f"<h2>{t}</h2><p>{d}</p></article>")


CSS = f"""
body{{margin:0;background:#f3f4f2;color:#171719;font-family:system-ui,sans-serif}}
header{{padding:48px 48px 8px}} h1{{margin:0 0 6px;font-size:32px;letter-spacing:-.02em}} header p{{margin:0;color:#6b6e75}}
main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(520px,1fr));gap:24px;padding:32px 48px 64px}}
.card{{background:#fff;padding:24px;display:flex;flex-direction:column;gap:16px}}
.row{{display:grid;place-items:center;height:150px}} .light{{background:#fafaf8}}
.dark{{background:{MID};--c:#fff}} .lime{{background:{LIME};--c:{DEEP}}}
.pair{{display:grid;grid-template-columns:1fr 1fr;gap:12px}} .pair .row{{height:96px}}
.wm svg{{height:56px;width:auto;display:block}} .pair .wm svg{{height:34px}}
.mono [stroke]{{stroke:var(--c)}} .mono [fill]:not([fill="none"]):not([fill="#000"]):not([fill="#fff"]){{fill:var(--c)}} .mono stop{{stop-color:var(--c)}}
.small{{display:flex;align-items:center;gap:16px;color:#6b6e75;font-size:12px}}
.s32 svg{{height:32px;width:auto;display:block}} .s16 svg{{height:16px;width:auto;display:block}}
h2{{margin:0;font-size:18px}} .card p{{margin:0;color:#6b6e75;font-size:14px;line-height:1.6}}
"""
html = ('<!doctype html><html lang="ko"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1"><title>moadm 워드마크 시안</title>'
        f"<style>{CSS}</style></head><body><header><h1>moadm 워드마크 시안</h1>"
        "<p>글자를 직접 그린 SVG예요(wordmarks 폴더). 흰 배경 · 초록/라임 배경 · 작은 크기를 함께 봐요.</p></header>"
        f'<main>{"".join(card(*m) for m in META)}</main></body></html>')
(OUT / "wordmarks.html").write_text(html, encoding="utf-8")
print(sorted(files))
