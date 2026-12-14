"""
Recorta el fondo de las fotos de producto para que el calzado se apoye en la arena.

Uso (una vez):   python -m pip install "rembg[cpu]"
Luego, desde la carpeta app:
    python scripts/recortar-fotos.py public/images/catalog public/images/cutouts
Toma cada .jpg de catalog/ y escribe el .webp sin fondo en la misma ruta dentro de cutouts/.
Las fotos originales no se modifican. Si un recorte sale mal, prueba el modelo "u2net":
    python scripts/recortar-fotos.py <carpeta_con_esa_foto> <salida> u2net
"""
import sys, os, glob
from rembg import remove, new_session
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
sess = new_session(sys.argv[3] if len(sys.argv) > 3 else 'isnet-general-use')
files = sorted(glob.glob(os.path.join(src, '**', '*.jpg'), recursive=True))
for f in files:
    rel = os.path.relpath(f, src)
    out = os.path.join(dst, os.path.splitext(rel)[0] + '.webp')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im = Image.open(f).convert('RGB')
    cut = remove(im, session=sess, post_process_mask=True)
    bbox = cut.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
    if bbox:
        pad = int(max(cut.size) * 0.03)
        l, t, r, b = bbox
        cut = cut.crop((max(0, l - pad), max(0, t - pad), min(cut.width, r + pad), min(cut.height, b + pad)))
    cut.save(out, 'WEBP', quality=90, method=6)
    print(rel, cut.size, flush=True)
