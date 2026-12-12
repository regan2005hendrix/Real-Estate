from pathlib import Path
from PIL import Image

root = Path(__file__).parent / 'dist' / 'assets' / 'breeze'
root.mkdir(parents=True, exist_ok=True)
outputs = {}

master = Path(__file__).parent / 'source-assets' / 'breeze' / 'breeze-master-final.png'
with Image.open(master) as image:
    image.convert('RGB').save(root / 'breeze-hero.webp', 'WEBP', quality=88, method=6)
    outputs['hero'] = image.size

for source in root.glob('*.png'):
    name = source.stem
    if name in ('night', 'fog', 'sunrise', 'pool'):
        target = root / f'breeze-{name}.webp'
    elif name in ('b2', 'b1', 'lobby', 'play', 'cinema', 'gym'):
        target = root / 'amenities' / f'breeze-{name}.webp'
    else:
        target = root / 'residences' / f'breeze-level-{name}.webp'
    target.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        image.convert('RGB').save(target, 'WEBP', quality=88, method=6)
        outputs[name] = image.size
    with Image.open(target) as check:
        assert check.size == outputs[name]
    source.unlink()

for name, size in outputs.items():
    print(f'{name}: {size[0]}x{size[1]}')
