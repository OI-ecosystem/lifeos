# Life in Shapes (private build, not linked from the site yet)

- `fit/core.js`: the FIT 1.2 fingerprint (normalisation, SHA-256, seed, code, print reference, features, Moment Mark). Matches the Python reference exactly on all 20 samples.
- `fit/render.js`, `fit/motifs.js`, `fit/gfx.js`: the FIT 1.2 drawing, ported call for call from the approved Python renderer (fit_art_v12.py on the PROCESS base). Every random choice matches the Python; the pixels differ only in edge smoothing.
- `dev/`: test page and cases. Not for the public site.

Nothing here is linked from alpha333.org. The page is built on this branch and goes to main only on Garry's yes.
