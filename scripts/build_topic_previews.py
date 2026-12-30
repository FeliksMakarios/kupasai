"""Generate the complete set of share cards with the bundled Inter Display face."""
from pathlib import Path
from functools import lru_cache
import json
import sys
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
IMG = ROOT / "assets/img"
FIELDS = {
    "ml": "Pengantar Pemelajaran Mesin",
    "ml-lanjut": "Pemelajaran Mesin Lanjut",
    "kecerdasan-komputasional": "Kecerdasan Komputasional",
    "deep-learning": "Pemelajaran Mendalam",
    "nlp": "Pemrosesan Bahasa Alami",
}
GREEN, CREAM, SAGE, AMBER = "#2a5535", "#f7f5ec", "#cdddcb", "#d69628"

@lru_cache(None)
def face(size):
    return ImageFont.truetype(str(ROOT / "assets/fonts/InterDisplay-ExtraBold.otf"), size)

def wrap(title, size):
    lines = []
    for word in title.split():
        if lines and face(size).getlength(lines[-1] + " " + word) <= 1020:
            lines[-1] += " " + word
        else:
            lines.append(word)
    return lines

def card(key, title, category):
    path = IMG / ("og-" + key.replace("/", "-") + ".png")
    if "--missing" in sys.argv and path.exists():
        return
    image = Image.new("RGB", (1200,630), CREAM)
    draw = ImageDraw.Draw(image)
    draw.rectangle((0,0,1200,114), GREEN)
    draw.text((76,57), "Naturalis ", font=face(43), fill=CREAM, anchor="lm")
    draw.text((76+face(43).getlength("Naturalis "),57), "Lingua", font=face(43), fill="#f5cb77", anchor="lm")
    points = [(1012,77),(1062,34),(1112,68)]
    draw.line(points, SAGE, 5)
    for i,(x,y) in enumerate(points):
        draw.ellipse((x-13,y-13,x+13,y+13), AMBER if i==1 else CREAM)
    draw.rounded_rectangle((76,172,120+face(26).getlength(category),224), 24, "#e2ebe0")
    draw.text((98,198),category,font=face(26),fill=GREEN,anchor="lm")
    for size in range(68,35,-2):
        lines = wrap(title,size)
        if len(lines)*size*1.16 <= 248 and all(face(size).getlength(line)<=1020 for line in lines):
            break
    else:
        raise ValueError(title)
    for i,line in enumerate(lines):
        draw.text((76,264+i*size*1.16),line,font=face(size),fill=GREEN,anchor="lt")
    draw.rectangle((76,533,1124,535),SAGE)
    draw.rectangle((76,533,182,538),AMBER)
    draw.text((76,579),"naturalis-lingua.github.io",font=face(27),fill=GREEN,anchor="lm")
    draw.text((1124,579),"Visualisasi interaktif",font=face(27),fill=GREEN,anchor="rm")
    image.save(path)

def main():
    card("home","Belajar AI dan Data Science dalam Bahasa Indonesia","Naturalis Lingua")
    for slug,title in FIELDS.items():
        card("komp" if slug=="kecerdasan-komputasional" else slug,title,"Bidang Pembelajaran")
    for topic in json.loads((ROOT / "assets/lessons.json").read_text()):
        card(topic["slug"],topic["title"],FIELDS[topic["field"]])

if __name__=="__main__":
    main()
