# Draws the app icon: a kettlebell as the thermal camera would see it. Needs Pillow.
# Run from the project folder: python tools/build-icons.py
from PIL import Image, ImageChops, ImageDraw, ImageFilter

S = 1024
NIGHT = (11, 5, 41)
# Same stops as src/figure/ramp.ts
STOPS = [(0, (30, 13, 74)), (0.2, (66, 22, 138)), (0.4, (143, 24, 153)), (0.6, (240, 62, 58)), (0.8, (255, 163, 38)), (1, (255, 246, 204))]


def ramp(t):
    for (a, ca), (b, cb) in zip(STOPS, STOPS[1:]):
        if t <= b:
            f = (t - a) / (b - a)
            return tuple(round(x + (y - x) * f) for x, y in zip(ca, cb))
    return STOPS[-1][1]


def silhouette():
    body = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(body)
    d.ellipse((262, 366, 762, 866), fill=255)
    d.rectangle((0, 832, S, S), fill=0)
    handle = Image.new('L', (S, S), 0)
    d = ImageDraw.Draw(handle)
    d.rounded_rectangle((308, 170, 716, 590), radius=170, fill=255)
    d.rounded_rectangle((404, 262, 620, 520), radius=96, fill=0)
    # The window stays open only above the body
    return ImageChops.lighter(body, handle)


def icon():
    mask = silhouette()
    # Heat gathers in the thick parts: the blurred silhouette is highest far from every edge
    depth = mask.filter(ImageFilter.GaussianBlur(70))
    levels = [ramp(0.42 + 0.58 * min(1, max(0, (v / 255 - 0.35) / 0.62))) for v in range(256)]
    heat = Image.merge('RGB', [depth.point([c[i] for c in levels]) for i in range(3)])
    glow = mask.filter(ImageFilter.GaussianBlur(46)).point(lambda v: round(v * 0.55))
    image = Image.composite(Image.new('RGB', (S, S), ramp(0.3)), Image.new('RGB', (S, S), NIGHT), glow)
    return Image.composite(heat, image, mask.filter(ImageFilter.GaussianBlur(2)))


if __name__ == '__main__':
    image = icon()
    for name, size in [('icon-192', 192), ('icon-512', 512), ('apple-touch-icon', 180), ('favicon', 64)]:
        image.resize((size, size), Image.LANCZOS).save(f'public/icons/{name}.png', optimize=True)
    # Maskable: everything inside the middle 80 %, launchers cut the rest away
    safe = Image.new('RGB', (S, S), NIGHT)
    inner = 880
    safe.paste(image.resize((inner, inner), Image.LANCZOS), ((S - inner) // 2, (S - inner) // 2))
    safe.resize((512, 512), Image.LANCZOS).save('public/icons/maskable-512.png', optimize=True)
