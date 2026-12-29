from pathlib import Path
s=Path('hunt.py').read_text().replace('for it in range(200):','for it in range(500):').replace('  x=(data', '''  if it and best[0]<7:
   w=best[1]
   for j,y in enumerate((off,slope,gain,rel)):
    y[:size//2]=w[3+j]+rng.integers(-4,5,size//2)*[.125,.025,1,.025][j]
  x=(data''')
Path('optimize.py').write_text(s)
