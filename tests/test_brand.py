"""Verify social assets and readable text in both themes."""
import json
import re
import unittest
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

def luminance(color):
    rgb = [channel / 255 for channel in bytes.fromhex(color)]
    return sum(weight * (c / 12.92 if c <= .04045 else ((c+.055)/1.055)**2.4)
               for c, weight in zip(rgb, (.2126,.7152,.0722)))

class Brand(unittest.TestCase):
    def test_contrast(self):
        css = (ROOT/'assets/css/main.css').read_text()
        blocks = re.findall(r'[^{}]*\{([^{}]*--bg-primary: [^{}]*)\}', css)
        self.assertEqual(len(blocks),3)
        for block in blocks:
            colors = dict(re.findall(r'--([\w-]+): #([0-9a-f]{6});',block))
            pairs = [(fg,bg) for fg in ('text-primary','text-secondary','accent','heading','danger')
                     for bg in ('bg-primary','bg-raised','bg-tertiary')]
            pairs.extend([('heading','bg-tertiary'),('on-accent','accent-fill'),
                          ('navbar-text','navbar-bg'),('navbar-accent','navbar-bg')])
            for fg,bg in pairs:
                a,b=sorted(luminance(colors[k]) for k in (fg,bg))
                self.assertGreaterEqual((b+.05)/(a+.05),4.5,(fg,bg,colors[fg],colors[bg]))

    def test_assets(self):
        for weight in ('Medium','SemiBold','ExtraBold'):
            font=ROOT/f'assets/fonts/InterDisplay-{weight}.woff2'
            self.assertEqual(font.read_bytes()[:4],b'wOF2')
        for icon in json.loads((ROOT/'site.webmanifest').read_text())['icons']:
            with Image.open(ROOT/icon['src'][1:]) as img:
                self.assertEqual('%dx%d'%img.size,icon['sizes'])
        catalog = json.loads((ROOT/'assets/lessons.json').read_text())
        images = set()
        for item in catalog:
            for suffix in ('','laboratorium'):
                html=(ROOT/item['slug']/suffix/'index.html').read_text()
                image='og-'+item['slug'].replace('/','-')+'.png'
                self.assertIn(f'property="og:image" content="https://naturalis-lingua.github.io/assets/img/{image}"',html)
                images.add(image)
        for field in {item['field'] for item in catalog} | {''}:
            html=(ROOT/field/'index.html').read_text()
            images.add(re.search(r'property="og:image" content="[^"]*/(og-[^"]+)"',html)[1])
        self.assertEqual(len(images),len(catalog)+len({item['field'] for item in catalog})+1)
        for image in images:
            with Image.open(ROOT/'assets/img'/image) as img:
                self.assertEqual(img.size,(1200,630))
                self.assertEqual(img.getpixel((5,5)),(42,85,53))
