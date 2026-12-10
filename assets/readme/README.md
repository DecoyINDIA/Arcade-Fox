# Arcade Fox README artwork

The README uses a dark ink / warm orange editorial arcade treatment, with a new geometric fox illustration (not a replacement for any approved application icon).

- hero.svg: 10-second sweep across the fox and orbit marker. hero-static.svg: still version.
- genres.svg: catalogue counts; a slow baseline marker. Recompute the bars if the catalogue changes.
- engine.svg: conceptual shared-runtime flow; animated signal dashes.

All artwork is self-contained SVG with a static base composition and prefers-reduced-motion rules for animated elements. The assets are editable directly. No external fonts, scripts, or runtime requests are used. Legacy branding and game art are preserved. The generator reads the actual game catalogue and preserves the 100-game directory. Verify animation behavior in GitHub's real image renderer; standalone SVG behavior is not proof of hosted compatibility.

The renamed GitHub Pages base path is used for play links. Deployment availability must be checked separately; source and local launch instructions remain available.

Art direction: ink #15191a, paper #f5eee1, fox orange #ef9153, muted neutral #a9b0a7. This is README-specific artwork, not an app-wide rebrand.
