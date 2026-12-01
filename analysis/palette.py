import sys, colorsys
from PIL import Image
for f in sys.argv[1:]:
    im=Image.open(f).convert('RGB'); im.thumbnail((240,240)); q=im.quantize(8,method=Image.Quantize.MEDIANCUT)
    pal=q.getpalette(); cs=sorted(q.getcolors(),reverse=True); tot=sum(c for c,_ in cs)
    out=[]
    for c,i in cs:
        r,g,b=pal[i*3:i*3+3]; h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255)
        out.append(f"#{r:02x}{g:02x}{b:02x} {100*c/tot:.0f}% L{l:.2f} S{s:.2f}")
    print(f.split('/')[-3]+'/'+f.split('/')[-1], ' | '.join(out))
