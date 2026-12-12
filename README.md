# Snap & Annotate

A React app that captures high-resolution photos with the device camera, rates their quality, and lets you draw and label bounding boxes on them. It works on desktop, tablet and mobile, including touch.

**Flow:** Camera → Review (quality check) → Annotate → Export JSON

## Demo

- **Live app:** https://loopr-ai-image-capture-annotation.vercel.app (open it on a phone to use the rear camera and torch)
- **Demo video** (recorded on an iPhone in Safari): https://drive.google.com/file/d/1bJibg8gHUA0tmYuiUH-abA8qZCskE7RW/view
  - Live camera at the full 12 MP sensor resolution
  - Low-light photo flagged by the quality check, then retaken with the torch on
  - Drawing, moving, resizing, renaming and deleting boxes by touch
  - Boxes staying aligned when the phone rotates

**Error handling:** when camera permission is denied, the app explains how to fix it and offers to upload a photo instead.

<img src="docs/camera-permission-denied.png" alt="Camera permission denied screen with Try again and Upload a photo instead buttons" width="260" />

## Features

- **Camera**: live preview from the highest resolution the camera supports, front/back camera switch, and photos that match what the preview shows (the full-resolution `ImageCapture` API is used only where it adds pixels and exposes correctly)
- **Torch**: on/off toggle on supported devices. The button shows the state the camera reports back, and it is disabled with an explanation where the torch isn't supported
- **Errors**: clear messages for permission denied, no camera, camera busy or disconnected, insecure context and unsupported browsers. An **upload a photo** fallback is always available
- **Quality indicator**: resolution, file size, sharpness and lighting, each rated good / fair / poor with a tip on how to improve. A poor photo makes *Retake* the primary action
- **Annotation**: draw boxes by dragging; select, move, resize (handles), rename and delete them (button or `Delete` key). Boxes stay aligned at any screen size. Export as JSON in original-image pixels

## Getting started

Requires Node 20+.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The camera works on `localhost` without HTTPS.

**Testing on a phone:** browsers only allow the camera on HTTPS (or localhost). The dev server listens on your network, but a plain `http://192.168.x.x` address will be refused camera access. Use one of these options:
- deploy (see below) and open the HTTPS URL, or
- run a tunnel such as `npx localtunnel --port 5173` or `cloudflared tunnel --url http://localhost:5173`.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm test` | Run unit and component tests (Vitest) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | Lint (oxlint) |
| `npm run build` | Production build into `dist/` |

### Deploying

It's a static site. On Vercel or Netlify, import the repo and use build command `npm run build` with output directory `dist`. Both serve over HTTPS, which the camera needs.

## Project structure

```
src/
├── main.tsx              # Entry point
├── app/                  # App shell: step flow (camera → review → annotate) and global styles
├── pages/                # One page per step: CameraPage, ReviewPage, AnnotatePage
├── features/
│   ├── camera/           # useCamera hook, capture strategy, torch/resolution, errors, upload fallback
│   ├── quality/          # Pixel metrics, thresholds, quality hook and indicator
│   └── annotation/       # Geometry, reducer, Konva canvas, box and list components, types
├── components/           # Shared UI used across the app (icons)
├── hooks/                # Generic hooks (element size, image loading)
├── utils/                # Formatting, file download
├── types.ts              # Shared types (Photo, Size, Rect…)
└── test/                 # Test setup
```

Code is grouped **by feature**: everything about one feature (logic, hooks, components, styles, tests) lives in one folder. Pages compose features, and features only depend on shared code (`components/`, `hooks/`, `utils/`, `types.ts`), never on each other. Tests sit next to the code they test.

The rule throughout is that **logic lives in plain functions and hooks, and components only render**. Geometry, quality scoring, the annotation reducer, error mapping and torch handling are all pure or mockable, and each is unit tested.

## Key decisions

- **Vite + React + TypeScript**: fast setup, typed browser APIs
- **react-konva** for the annotation canvas: it provides hit-testing, dragging and a resize `Transformer`, all with pointer and touch support. Writing that by hand would take much longer and be harder to test
- **CSS Modules with design tokens** instead of a UI framework: each component has its own `*.module.css` file next to it, with class names scoped automatically. Shared tokens (colours, spacing), resets and button styles live in `app/global.css`. There's no extra dependency, since Vite supports CSS Modules out of the box
- **`useReducer` for annotations**: every edit is an explicit action, and the reducer is tested without React
- **Lazy-loaded editor**: Konva makes up most of the bundle, so it only downloads when you reach the annotate step (initial JS is about 75 KB gzipped)

More detail is in [TECHNICAL_NOTES.md](TECHNICAL_NOTES.md).

## Known limitations

- **Torch** only works where the browser exposes it. It has been tested on iPhone Safari, and Chrome on Android supports it too. Desktop browsers and Firefox don't, so the button is disabled there. With the torch on, photos are taken from the live video stream (see the technical notes). On devices where the stream is smaller than the sensor, those photos have a lower resolution
- **Photo resolution** is the video stream's resolution unless the browser's `ImageCapture` API can take a larger photo that's exposed like the preview. On the tested iPhone the stream is the full 12 MP sensor. On phones whose stream is smaller than the sensor, low-light photos may fall back to the stream's resolution
- **Quality thresholds** are heuristics tuned on typical phone photos. Sharpness is a global measure (shown as a 0–100 score), so a photo with a sharp subject on a deliberately blurred background can rate as "soft"
- **Annotations are kept in memory**: they are lost on reload. Use Export to save them
- Boxes are axis-aligned rectangles only (no rotation or polygons). There is no undo/redo or zoom/pan
