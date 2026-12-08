#!/usr/bin/env python3
"""
Brew-master · Open Graph card generator
----------------------------------------------------------------------
Rebuilds `public/og-card.png` (1200x630) from the live design.

The card is a hand-composed asset, not an SVG, so it had no source of
truth until this script. Every measurement below was taken from the
previous card by measuring the real rendered pixels of the shipped PNG
and solving for the font size that reproduces the same advance width
and the same stem width (which is what pins the weight down — width
alone cannot tell Regular from Medium).

If you change the copy, re-run this and eyeball the result at
thumbnail size: an OG card is usually seen at ~300px wide.

Requires
----------------------------------------------------------------------
  pip install pillow

Fonts (the site's own type stack — Inter + Noto Sans JP):
  * Inter 400/500 TTFs. Download from the Google Fonts CSS2 API with
    an old user-agent, which serves static TTFs:
      https://fonts.googleapis.com/css2?family=Inter:wght@400;500
  * Noto Sans CJK JP — ships with most Linux distributions:
      /usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc
    Face index 0 in the .ttc is the JP face.

Usage
----------------------------------------------------------------------
  python3 scripts/make-og-card.py [--font-dir DIR] [--out PATH] [--base PATH]
"""

from __future__ import annotations

import argparse
import os
import sys

from PIL import Image, ImageDraw, ImageFont

# --------------------------------------------------------------------------
# Design tokens — sampled from the shipped card, not eyeballed.
# --------------------------------------------------------------------------
W, H = 1200, 630

OUTER_BG = (237, 237, 235)   # page behind the card
PANEL_BG = (246, 246, 243)   # the card panel itself
PANEL_EDGE = (255, 255, 255)
TILE_BG = (252, 252, 251)
TILE_EDGE = (231, 231, 227)

INK = (31, 34, 32)           # title + button
GREEN = (93, 127, 110)       # subtitle
BODY = (104, 110, 106)       # body copy
WHITE = (255, 255, 255)

PANEL_BOX = (48, 48, 1152, 582)
PANEL_RADIUS = 28
TILE_BOX = (113, 123, 506, 516)
TILE_RADIUS = 48

TEXT_X = 570                 # left edge of the text column
TEXT_RIGHT_LIMIT = 1148      # never let a line cross the panel edge

TITLE = 'Brew-master'
TITLE_JP = '珈琲職人'
SUBTITLE = 'Japanese Coffee ASMR & Brewing Simulator'
BODY_LINES = [
    'Zero-latency Web Audio ASMR, rotary dial,',
    'interactive pressure curves & Kyoto soundscapes.',
]
BUTTON_LABEL = 'Open Brewing Lab'

# Font sizes calibrated against the previous card's rendered advance and
# stem widths. The previous card was set in Inter Regular throughout.
TITLE_SIZE = 59          # cap height 43px — identical to the original title
SUBTITLE_SIZE = 22       # shrunk from 25 to fit the added JP mark
SUBTITLE_JP_SIZE = 19    # matched to the Latin cap height, not the em size
BODY_SIZE = 21
BUTTON_SIZE = 20

TITLE_BASELINE = 227
SUBTITLE_BASELINE = 271
BODY_BASELINES = [329, 363]
BUTTON_BOX = (570, 412, 820, 462)

NOTO_REGULAR = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
NOTO_BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'


def find_fonts(font_dir: str) -> dict:
    """Locate the Inter weights and the Noto Sans CJK JP face."""
    def inter(name: str) -> str:
        p = os.path.join(font_dir, name)
        if not os.path.exists(p):
            raise SystemExit(
                f'  missing {p}\n'
                '  fetch Inter TTFs from the Google Fonts CSS2 API (see docstring)'
            )
        return p

    for p in (NOTO_REGULAR, NOTO_BOLD):
        if not os.path.exists(p):
            raise SystemExit(f'  missing {p} — install fonts-noto-cjk')
    return {
        'regular': inter('Inter-Regular.ttf'),
        'medium': inter('Inter-Medium500.ttf'),
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--font-dir', default=os.path.expanduser('~/.fonts'))
    ap.add_argument('--out', default='public/og-card.png')
    ap.add_argument('--base', default=None,
                    help='a previous og-card.png to reuse the logo tile from')
    args = ap.parse_args()

    fonts = find_fonts(args.font_dir)
    f_title = ImageFont.truetype(fonts['regular'], TITLE_SIZE)
    f_sub = ImageFont.truetype(fonts['regular'], SUBTITLE_SIZE)
    f_sub_jp = ImageFont.truetype(NOTO_REGULAR, SUBTITLE_JP_SIZE, index=0)
    f_body = ImageFont.truetype(fonts['regular'], BODY_SIZE)
    f_btn = ImageFont.truetype(fonts['regular'], BUTTON_SIZE)

    img = Image.new('RGB', (W, H), OUTER_BG)
    d = ImageDraw.Draw(img)

    # -- panel -------------------------------------------------------------
    d.rounded_rectangle(PANEL_BOX, radius=PANEL_RADIUS, fill=PANEL_BG,
                        outline=PANEL_EDGE, width=2)

    # -- left tile + logo --------------------------------------------------
    d.rounded_rectangle(TILE_BOX, radius=TILE_RADIUS, fill=TILE_BG,
                        outline=TILE_EDGE, width=2)

    # The torii-and-cup mark is drawn as vector art in the app; the shipped
    # card carried it as pixels. Reuse those pixels rather than redrawing
    # the mark, so the OG card and the app icon stay identical.
    base = args.base or args.out
    if os.path.exists(base):
        prev = Image.open(base).convert('RGB')
        img.paste(prev.crop((TILE_BOX[0], TILE_BOX[1],
                             TILE_BOX[2] + 1, TILE_BOX[3] + 1)),
                  (TILE_BOX[0], TILE_BOX[1]))
    else:
        print(f'  note: no previous card at {base}; logo tile left blank')

    # -- title -------------------------------------------------------------
    d.text((TEXT_X, TITLE_BASELINE), TITLE, font=f_title, fill=INK, anchor='ls')

    # -- subtitle: JP mark, then the Latin tagline, sharing one baseline ---
    d.text((TEXT_X, SUBTITLE_BASELINE), TITLE_JP, font=f_sub_jp, fill=GREEN,
           anchor='ls')
    x = TEXT_X + d.textlength(TITLE_JP, font=f_sub_jp)
    d.text((x, SUBTITLE_BASELINE), ' · ' + SUBTITLE, font=f_sub, fill=GREEN,
           anchor='ls')
    sub_right = x + d.textlength(' · ' + SUBTITLE, font=f_sub)
    if sub_right > TEXT_RIGHT_LIMIT:
        raise SystemExit(
            f'  subtitle overflows the panel: ends at {sub_right:.0f}, '
            f'limit {TEXT_RIGHT_LIMIT}'
        )

    # -- body --------------------------------------------------------------
    for line, baseline in zip(BODY_LINES, BODY_BASELINES):
        d.text((TEXT_X, baseline), line, font=f_body, fill=BODY, anchor='ls')

    # -- button ------------------------------------------------------------
    bx0, by0, bx1, by1 = BUTTON_BOX
    d.rounded_rectangle(BUTTON_BOX, radius=(by1 - by0) // 2, fill=INK)
    d.text(((bx0 + bx1) / 2, (by0 + by1) / 2 + 1), BUTTON_LABEL, font=f_btn,
           fill=WHITE, anchor='mm')

    out = args.out
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    img.save(out, 'PNG', optimize=True)
    print(f'  wrote {out} ({os.path.getsize(out)} bytes)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
