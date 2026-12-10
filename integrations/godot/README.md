# Godot 4 Integration Guide

Load exported `dist/` `.glb` clips and real-time UV muscle-zone highlighting natively in Godot 4.2+ using [`anatomy_rig_viewer.gd`](./anatomy_rig_viewer.gd) and [`muscle_highlight.gdshader`](./muscle_highlight.gdshader).

## 1. Copy Assets & Scripts into Your Godot Project

Run `make build` in `anatomy-rig`, then copy:
- `dist/` -> `res://assets/anatomy-rig/`
- `integrations/godot/muscle_highlight.gdshader` -> `res://integrations/godot/muscle_highlight.gdshader`
- `integrations/godot/anatomy_rig_viewer.gd` -> `res://integrations/godot/anatomy_rig_viewer.gd`

> **Important:** `anatomy_rig_viewer.gd` decodes `muscle-mask.png` directly from raw PNG bytes with `Image.load_png_from_buffer(...)` and binds `muscle_mask : filter_nearest, repeat_disable` so Godot never applies sRGB conversion or lossy VRAM compression to the bit-packed muscle zone IDs/weights.

## 2. Example Scene Usage

```gdscript
extends Node3D

@onready var viewer: AnatomyRigViewer = $AnatomyRigViewer

func _ready() -> void:
	viewer.frame_updated.connect(_on_frame)
	viewer.load_manifest("res://assets/anatomy-rig/motions/manifest.json")
	viewer.load_motion("bodyweight-squat")

func _on_frame(state: Dictionary) -> void:
	print("%s (%.2fs): %s" % [state["phase_label"], state["time"], state["primary_muscles"]])
```
