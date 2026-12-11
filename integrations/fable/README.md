# Fable Integration Guide

Embed [`MovementViewer`](../../viewer/src/viewer.ts) directly into a Fable 4 web app or Elmish UI using [`AnatomyRigViewer.fs`](./AnatomyRigViewer.fs).

## 1. Build the Library & Assets

From the repository root:

```bash
make viewer-install
make build        # generates dist/base-figure.glb, dist/muscle-mask.png, dist/motions/*
make viewer-lib   # emits viewer/dist-lib/index.js + TypeScript declarations
```

Copy or serve `dist/` under your Fable app's static public directory (e.g. `public/assets/anatomy-rig/`).

## 2. Reference the Local Package & Binding

Install or reference `anatomy-rig-viewer` in your frontend `package.json`:

```json
{
  "dependencies": {
    "anatomy-rig-viewer": "file:../anatomy-rig/viewer",
    "three": "^0.175.0"
  }
}
```

Include [`AnatomyRigViewer.fs`](./AnatomyRigViewer.fs) in your `.fsproj` before your UI components.

## 3. Example (Mount & Subscribe to Phase Events)

```fsharp
open Browser.Dom
open Fable.Core.JsInterop
open AnatomyRig.Viewer

let initViewer () =
    promise {
        let host = document.getElementById "rig-host"
        let cfg =
            createMountConfig(
                manifestUrl = "/assets/anatomy-rig/motions/manifest.json",
                assetBaseUrl = "/assets/anatomy-rig",
                initialMotion = "overhead-press",
                onFrame = (fun state ->
                    console.log ($"{state.phaseLabel}: {state.cue}")
                )
            )
        let! mounted = mountMovementViewer host cfg
        // Control playback or override highlighted muscles cleanly:
        mounted.viewer.setCameraPreset(CameraPreset.ThreeQuarter)
        return mounted
    }
```

For iframe / Tauri / WebView shells where Fable runs outside the viewer DOM, host the built `viewer/dist/` bundle in the frame and connect via `attachPostMessageBridge`. Because `attachPostMessageBridge` defaults to same-origin (`window.location.origin`), cross-origin hosts must pass an explicit `allowedOrigins` list (or `"*"` only when explicitly opting into wildcard access).
