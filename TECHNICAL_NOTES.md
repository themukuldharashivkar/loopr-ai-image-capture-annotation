# Technical notes

## 1. Image capture strategy

Getting the most pixels out of a browser camera takes three steps (`src/features/camera/`):

1. **Open with high ideal constraints.** `getUserMedia({ video: { facingMode, width: { ideal: 4096 }, height: { ideal: 2160 } } })`. Using `ideal` (not `min`/`exact`) means the browser picks the closest supported mode instead of failing.
2. **Raise to the reported maximum.** After the stream starts, `track.getCapabilities()` tells us the camera's real maximum width and height, and we `applyConstraints` to it. If that fails, the current stream is kept.
3. **Take the still.** The rule is that the saved photo should look like the preview the user saw.
   - **Default: the preview frame.** The current video frame is drawn onto a canvas at the stream's full size and encoded as JPEG (quality 0.92). It's grabbed the moment the shutter is tapped, so it's exactly what was on screen.
   - **`ImageCapture.takePhoto()` only when it adds pixels.** It switches the camera into a separate still-photo mode that can be larger than any video mode (e.g. 12 MP vs 8 MP on some Android phones), so it's used only when `getPhotoCapabilities()` reports a bigger size than the stream.
   - **Never with the torch on**, and **rejected if it's much darker than the preview** (below 60% of the preview's average brightness). Testing on a real iPhone found two problems with the still-photo mode: it switched the torch off at the moment of capture, and in a dim room it fired before its exposure had adjusted. In both cases the preview looked fine but the saved photo came out much darker (lighting 4% vs a visibly brighter preview). On the iPhone the stream is already the full 12 MP sensor, so the preview frame loses nothing.

The method used is shown on the review screen (`Full-resolution still` / `Video frame` / `Uploaded file`).

**Torch.** `capabilities.torch === true` decides whether the toggle is enabled. Toggling calls `applyConstraints({ advanced: [{ torch }] })`, then **reads `getSettings().torch` back** and shows that value. If the camera ignores the request, the UI stays truthful. The torch state is reset whenever the stream restarts. Verified on a real iPhone in Safari.

**Lifecycle and errors.** `useCamera` owns the stream. It stops every track on unmount or camera switch and guards against races, such as the user leaving before `getUserMedia` resolves. `getUserMedia` error names are mapped to messages the user can act on (`cameraErrors.ts`). A track `ended` event (camera unplugged) shows a "disconnected" state. Insecure contexts and missing APIs are detected before asking for permission.

## 2. Quality assessment

`src/features/quality/` runs four checks:

| Check | Measure | Good | Fair | Poor |
|---|---|---|---|---|
| Resolution | megapixels | ≥ 8 MP | ≥ 2 MP | < 2 MP |
| File size | JPEG bytes | ≥ 800 KB | ≥ 250 KB | < 250 KB |
| Sharpness | variance of Laplacian, shown as a 0–100 score | ≥ 120 (score 60) | ≥ 50 (score 25) | < 50 |
| Lighting | mean luminance (0–255) | 70–200 | 40–70 / 200–225 | < 40 / > 225 |

- **Why these measures:** resolution and file size are what the brief asks for. File size works as a rough proxy for detail and compression, since a blank or blurry JPEG compresses very small. Sharpness and lighting catch the most common real-world failures, motion blur and dark scenes, which resolution alone can't.
- **Sharpness** uses the variance of the Laplacian: a standard, cheap focus measure. It is computed on a copy downscaled to 512 px on the long side. That keeps analysis fast (a few ms even for 12 MP photos) and makes the score comparable across photo sizes. The raw variance has no upper limit (a photo of text can reach several thousand), so the UI shows it as a score: `variance / 2`, capped at 100. Thresholds are still applied to the raw variance.
- The **overall level is the worst check**, so one serious problem is never hidden by good numbers elsewhere. Each check includes an actionable tip (e.g. "Too dark. Add light or turn on the torch.").
- Pixel math (`pixelMetrics.ts`) and scoring (`assessQuality.ts`) are pure functions with unit tests. If canvas analysis fails, the report falls back to resolution and file size only.

## 3. Annotation approach

**Coordinates.** Each box is stored **normalized**: `x`, `y`, `width` and `height` are fractions (0–1) of the image. On every render they are converted to pixels for the current canvas size (`toPixels`), and edits are converted back (`toNormalized`). The canvas always has the image's exact aspect ratio (`fitWithin`), so a box covers the same part of the photo at any window size, orientation or device. Export multiplies by the original image size to give real pixel coordinates.

**Interaction** (react-konva):
- Pressing on the photo starts a draft box. Pressing on a box selects it and starts a move, so no mode switch is needed.
- Drags shorter than 8 px are ignored, so taps don't create boxes.
- Moving is clamped to the image with `dragBoundFunc`. Resizing uses Konva's `Transformer`, limited by `boundBoxFunc` to a minimum size and to the image bounds. The resulting scale is converted back into width/height.
- Pointer events cover mouse, pen and touch. `touch-action: none` on the canvas stops the page from scrolling while drawing, and resize handles are larger on coarse-pointer (touch) devices.

**State** is a `useReducer` with `add / update / remove / select / clear` actions (`annotationState.ts`). The side list and the canvas both read from it. Keyboard: `Delete`/`Backspace` removes the selected box, `Escape` deselects it.

## 4. Testing

49 tests (Vitest + Testing Library) cover:
- geometry and alignment across sizes
- the annotation reducer
- JSON export
- quality metrics and thresholds
- camera error mapping
- torch and resolution logic against a fake `MediaStreamTrack`
- choosing the capture method: photo API vs. preview frame, with the torch on, when the photo adds no pixels, and when the photo is underexposed
- the annotation list UI (rename, delete, select)

The Konva canvas and the live camera depend on real browser APIs (canvas, `getUserMedia`), so they were checked manually in the browser instead.
