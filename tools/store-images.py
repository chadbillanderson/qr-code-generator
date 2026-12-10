# Regenerates the Play icon and feature graphic. Needs Pillow and the DejaVu fonts.
from PIL import Image, ImageDraw, ImageFont
import os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'fastlane/metadata/android/en-US/images')
# The favicon glyph as a 7x7 module grid (1 = dark), from web/favicon.svg.
G = ["1110111",
     "1010101",
     "1110111",
     "0000000",
     "1110101",
     "1010011",
     "1111101"]
def glyph(d, x0, y0, m, fg):
    for r, row in enumerate(G):
        for c, v in enumerate(row):
            if v == '1':
                d.rectangle([x0 + c*m, y0 + r*m, x0 + (c+1)*m - 1, y0 + (r+1)*m - 1], fill=fg)
# 512 Play icon: Play rounds the corners itself, so keep the glyph well inside.
im = Image.new('RGB', (512, 512), '#ffffff'); d = ImageDraw.Draw(im)
glyph(d, 88, 88, 48, '#000000'); im.save(f'{OUT}/icon.png')
# 1024x500 feature graphic.
im = Image.new('RGB', (1024, 500), '#2f6fde'); d = ImageDraw.Draw(im)
d.rounded_rectangle([90, 110, 370, 390], 28, fill='#ffffff')
glyph(d, 125, 145, 30, '#1b1f24')
b = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 50)
r = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 30)
d.text((415, 180), 'QR Code Generator', font=b, fill='#ffffff')
d.text((417, 262), 'No ads · No tracking · Offline', font=r, fill='#e6eefc')
im.save(f'{OUT}/featureGraphic.png')
