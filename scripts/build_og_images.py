"""Regenerate site, field and lesson previews and app icons without a browser."""
from PIL import Image, ImageDraw
from build_topic_previews import IMG, ROOT, GREEN, AMBER, main

def icon(size):
    image = Image.new("RGBA",(1024,1024))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0,0,1023,1023),224,GREEN)
    points = [(320,672),(512,320),(736,608)]
    draw.line(points,"#cdddcb",40)
    for i,(x,y) in enumerate(points):
        draw.ellipse((x-96,y-96,x+96,y+96), AMBER if i==1 else "#ffffff")
    return image.resize((size,size),Image.Resampling.LANCZOS)

if __name__=="__main__":
    main()
    for size in [16,32,180,192,512]:
        name = "apple-touch-icon" if size==180 else ("favicon" if size<180 else "android-chrome")+f"-{size}x{size}"
        icon(size).save(IMG/(name+".png"))
    icon(64).save(ROOT/"favicon.ico",sizes=[(16,16),(32,32),(48,48),(64,64)])
