# 🍄 Living Sketchbook

> A bio-organic canvas where hand-drawn sketches breathe, grow mycelium, and mutate.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| 3D/WebGL | Three.js + @react-three/fiber |
| Helpers | @react-three/drei |
| Post FX | @react-three/postprocessing |
| State | Zustand |
| Controls | Leva |
| Upload | react-dropzone |

---

## Edge Detection: Why Sobel?

We use **CPU Sobel filter** → `THREE.DataTexture` for the MVP:

- ✅ Fast, deterministic, no GPU pipeline needed at upload time
- ✅ Produces floating-point gradient magnitudes (not just binary)
- ✅ Works with any sketch style (pen, pencil, paint)
- ✅ Tunable threshold + blur radius
- ✅ Gradient data feeds GPU shaders naturally

**Future V2**: Full GPU render pass with Canny or multi-scale Laplacian for sharper lines.

---

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          ← Root layout, meta, fonts
│   ├── page.tsx            ← Main entry, wires scene + UI
│   └── globals.css         ← Dark organic baseline
│
├── components/
│   ├── Canvas/
│   │   ├── Scene.tsx       ← R3F Canvas, camera, orchestrator
│   │   ├── SketchMesh.tsx  ← Main shader plane with breathing
│   │   ├── ParticleSystem.tsx ← GPU particles on edges
│   │   └── PostProcessing.tsx ← Bloom, grain, aberration, vignette
│   │
│   ├── UI/
│   │   ├── UploadZone.tsx  ← Drag-and-drop upload
│   │   └── Overlay.tsx     ← Status, controls, hints
│   │
│   └── Effects/
│       ├── MycelliumLines.tsx ← Procedural growth lines
│       └── OrganicFog.tsx     ← Ambient bio-fog
│
├── shaders/
│   └── index.ts            ← All GLSL as TS string exports
│       ├── ORGANIC_VERTEX    Breathing displacement, mouse warp
│       ├── ORGANIC_FRAGMENT  Mycelium, ink, aberration, grain
│       ├── PARTICLE_VERTEX   Curl-noise flow, lifecycle
│       ├── PARTICLE_FRAGMENT Soft glowing dots
│       ├── MYCELIUM_VERTEX   Growth reveal by progress
│       └── MYCELIUM_FRAGMENT Pulsing thread lines
│
├── hooks/
│   ├── useImageUpload.ts   ← File → edge pipeline → textures
│   ├── useEdgeDetection.ts ← Reprocess with new options
│   └── useMouseTracker.ts  ← NDC + UV + velocity ref
│
├── store/
│   └── sketchStore.ts      ← Zustand: textures, flags
│
├── types/
│   ├── index.ts            ← Uniforms, config, state types
│   └── glsl.d.ts           ← GLSL file module declaration
│
└── utils/
    ├── edgeDetection.ts    ← Sobel + Gaussian blur on CPU
    └── textureUtils.ts     ← ImageData↔Texture, particle sampling
```

---

## Shader Architecture

```
Upload → CPU Sobel → EdgeTexture ──┐
         OriginalImage → ImgTexture ┤
                                    ↓
                            ORGANIC_VERTEX
                            ├── FBM breathing displacement
                            ├── Mouse proximity warp
                            └── Edge-driven Z oscillation

                            ORGANIC_FRAGMENT
                            ├── Chromatic aberration (RGB split)
                            ├── Mycelium voronoi network
                            ├── Edge glow (breathe pulse)
                            ├── Ink bleed simulation
                            ├── Analog glitch scan lines
                            ├── Film grain
                            └── Organic vignette

                            PARTICLE_VERTEX  (8000 pts)
                            ├── Sampled from edge map
                            ├── Curl-noise flow field
                            ├── Mouse repulsion
                            └── Fade lifecycle

                            PostProcessing stack
                            ├── Bloom (luminance-based)
                            ├── Chromatic Aberration
                            ├── Film Grain (Noise effect)
                            └── Vignette
```

---

## Setup

```bash
# Install
npm install

# Dev server
npm run dev

# Build
npm run build

# Type check
npm run type-check
```

Then open `http://localhost:3000`, drop a sketch image, watch it breathe.

---

## MVP Roadmap

### Phase 1 — Core (done) ✅
- [x] Upload pipeline → edge detection → textures
- [x] Organic breathing vertex shader
- [x] Mycelium fragment shader
- [x] Particle system on edges
- [x] Mouse interaction
- [x] Postprocessing stack

### Phase 2 — Enhancement
- [ ] GPU-side edge detection (render pass, Sobel in shader)
- [ ] Reaction-diffusion simulation (Gray-Scott ping-pong)
- [ ] Audio reactivity (mic input → breath scale)
- [ ] Touch support (mobile)
- [ ] Export/screenshot of living state
- [ ] Multiple sketch layers

### Phase 3 — Polish
- [ ] Intro animation
- [ ] Preset "organisms" (mushroom, seaweed, coral, mycelium)
- [ ] Color palette editor
- [ ] WebGL performance fallback
- [ ] PWA / mobile app

---

## Performance Notes

- Particles: 8000 default, adjust via Leva panel
- `dpr={[1, 1.5]}` — caps resolution for perf
- `multisampling={0}` — postprocessing handles AA
- `antialias: false` on canvas — no hardware MSAA needed
- Textures capped at 1024px
- `BufferGeometry` with typed arrays — minimal GC

---

## Deployment

```bash
# Vercel
vercel deploy

# Docker
docker build -t living-sketchbook .
docker run -p 3000:3000 living-sketchbook
```

No server-side processing — fully static.

---

## Inspiration

- [Physarum Transport Networks](https://sagejenson.com/physarum) — slime mold simulation
- [Reaction Diffusion](https://www.karlsims.com/rd.html) — Gray-Scott model
- [Inigo Quilez](https://iquilezles.org/articles/) — FBM, domain warping
- Analog horror aesthetics, biological illustration, scientific journals
