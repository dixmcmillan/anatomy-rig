class_name AnatomyRigViewer
extends Node3D

## Runtime GLB + lossless muscle-mask loader and controller for anatomy-rig in Godot 4.

signal frame_updated(state: Dictionary)

@export_dir var asset_base_dir: String = "res://assets/anatomy-rig"
@export var auto_play: bool = true
@export var auto_muscle_highlight: bool = true
@export var muscle_shader: Shader

var manifest: Dictionary = {}
var current_motion: Dictionary = {}
var playing: bool = true
var speed: float = 1.0

var _muscle_zone_index: Dictionary = {}
var _muscle_state: PackedFloat32Array = PackedFloat32Array()
var _manual_primary: PackedStringArray = PackedStringArray()
var _manual_secondary: PackedStringArray = PackedStringArray()
var _muscle_mask_tex: ImageTexture = null
var _shader_mat: ShaderMaterial = null
var _motion_root: Node = null
var _anim_player: AnimationPlayer = null
var _anim_name: String = ""


func _ready() -> void:
	playing = auto_play
	_muscle_state.resize(35)
	_muscle_state.fill(0.0)
	if muscle_shader == null:
		muscle_shader = load("res://integrations/godot/muscle_highlight.gdshader") as Shader


func load_manifest(manifest_path: String = "") -> Dictionary:
	var path := manifest_path if not manifest_path.is_empty() else asset_base_dir.path_join("motions/manifest.json")
	var raw_text := FileAccess.get_file_as_string(path)
	if raw_text.is_empty():
		push_error("AnatomyRigViewer: failed to read manifest at %s" % path)
		return {}

	var parsed: Variant = JSON.parse_string(raw_text)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("AnatomyRigViewer: invalid manifest JSON at %s" % path)
		return {}

	manifest = parsed
	_muscle_zone_index.clear()
	var zones: Array = manifest.get("muscle_zones", [])
	for i in range(zones.size()):
		var zid := str(zones[i].get("id", ""))
		if not zid.is_empty():
			_muscle_zone_index[zid] = i + 1

	var mask_rel := str(manifest.get("muscle_mask", ""))
	if not mask_rel.is_empty():
		var mask_path := asset_base_dir.path_join(mask_rel)
		var mask_bytes := FileAccess.get_file_as_bytes(mask_path)
		var img := Image.new()
		if not mask_bytes.is_empty() and img.load_png_from_buffer(mask_bytes) == OK:
			_muscle_mask_tex = ImageTexture.create_from_image(img)
		else:
			push_warning("AnatomyRigViewer: could not decode PNG bytes from %s" % mask_path)

	return manifest


func load_motion(motion_id: String) -> Dictionary:
	if manifest.is_empty():
		push_error("AnatomyRigViewer: call load_manifest() before load_motion()")
		return {}

	var found: Dictionary = {}
	for entry in manifest.get("motions", []):
		if str(entry.get("id", "")) == motion_id:
			found = entry
			break
	if found.is_empty():
		push_error("AnatomyRigViewer: unknown motion id '%s'" % motion_id)
		return {}

	var glb_path := asset_base_dir.path_join(str(found.get("glb", "")))
	var glb_bytes := FileAccess.get_file_as_bytes(glb_path)
	if glb_bytes.is_empty():
		push_error("AnatomyRigViewer: missing GLB bytes at %s" % glb_path)
		return {}

	var gltf_doc := GLTFDocument.new()
	var gltf_state := GLTFState.new()
	var err := gltf_doc.append_from_buffer(glb_bytes, glb_path.get_base_dir(), gltf_state)
	if err != OK:
		push_error("AnatomyRigViewer: GLTF import failed (%s) for %s" % [error_string(err), glb_path])
		return {}

	if _motion_root != null:
		_motion_root.queue_free()
		_motion_root = null
	_anim_player = null
	_anim_name = ""

	_motion_root = gltf_doc.generate_scene(gltf_state)
	add_child(_motion_root)
	_apply_muscle_shader_recursive(_motion_root)

	_anim_player = _find_animation_player(_motion_root)
	if _anim_player != null:
		var anim_list := _anim_player.get_animation_list()
		if anim_list.size() > 0:
			_anim_name = anim_list[0]
			var anim := _anim_player.get_animation(_anim_name)
			if anim != null:
				anim.loop_mode = Animation.LOOP_LINEAR if bool(found.get("loop", true)) else Animation.LOOP_NONE
			_anim_player.play(_anim_name, -1.0, speed)
			if not playing:
				_anim_player.pause()

	current_motion = found
	_emit_frame_state()
	return current_motion


func play() -> void:
	playing = true
	if _anim_player != null and not _anim_name.is_empty():
		_anim_player.play(_anim_name, -1.0, speed)


func pause() -> void:
	playing = false
	if _anim_player != null:
		_anim_player.pause()


func toggle_play() -> bool:
	if playing:
		pause()
	else:
		play()
	return playing


func set_speed(rate: float) -> void:
	speed = clampf(rate, 0.1, 2.5)
	if _anim_player != null and playing and not _anim_name.is_empty():
		_anim_player.play(_anim_name, -1.0, speed)


func seek(time_seconds: float) -> void:
	if _anim_player == null or _anim_name.is_empty():
		return
	var dur := float(current_motion.get("duration_s", 0.0))
	var clamped := clampf(time_seconds, 0.0, maxf(0.0, dur))
	if not _anim_player.is_playing():
		_anim_player.play(_anim_name, -1.0, speed)
		_anim_player.pause()
	_anim_player.seek(clamped, true)
	_emit_frame_state()


func set_auto_muscle_highlight(enabled: bool) -> void:
	auto_muscle_highlight = enabled
	_emit_frame_state()


func set_highlighted_muscles(primary: PackedStringArray, secondary: PackedStringArray = PackedStringArray()) -> void:
	auto_muscle_highlight = false
	_manual_primary = primary
	_manual_secondary = secondary
	_emit_frame_state()


func _process(_delta: float) -> void:
	if not current_motion.is_empty():
		_emit_frame_state()


func _apply_muscle_shader_recursive(node: Node) -> void:
	if node is MeshInstance3D:
		var mi := node as MeshInstance3D
		if mi.mesh != null:
			for surf_idx in range(mi.mesh.get_surface_count()):
				var mat := mi.get_active_material(surf_idx)
				if mat != null and mat.resource_name == "mat_body_shell" and muscle_shader != null and _muscle_mask_tex != null:
					if _shader_mat == null:
						_shader_mat = ShaderMaterial.new()
						_shader_mat.shader = muscle_shader
						_shader_mat.set_shader_parameter("muscle_mask", _muscle_mask_tex)
						_shader_mat.set_shader_parameter(
							"muscle_tex_size",
							Vector2(_muscle_mask_tex.get_width(), _muscle_mask_tex.get_height())
						)
						_shader_mat.set_shader_parameter("muscle_state", _muscle_state)
					mi.set_surface_override_material(surf_idx, _shader_mat)
	for child in node.get_children():
		_apply_muscle_shader_recursive(child)


func _find_animation_player(node: Node) -> AnimationPlayer:
	if node is AnimationPlayer:
		return node as AnimationPlayer
	for child in node.get_children():
		var found := _find_animation_player(child)
		if found != null:
			return found
	return null


func _get_current_phase(t: float) -> Dictionary:
	var phases: Array = current_motion.get("phases", [])
	if phases.is_empty():
		return {}
	var active: Dictionary = phases[0]
	for p in phases:
		if t >= float(p.get("t", 0.0)) - 1e-4:
			active = p
	return active


func _emit_frame_state() -> void:
	if current_motion.is_empty():
		return
	var dur := maxf(1e-4, float(current_motion.get("duration_s", 1.0)))
	var t := fmod(_anim_player.current_animation_position, dur) if _anim_player != null else 0.0
	var phase := _get_current_phase(t)

	var primary: Array = []
	var secondary: Array = []
	if auto_muscle_highlight:
		var fallback: Dictionary = current_motion.get("muscles", {})
		var ph_muscles: Dictionary = phase.get("active_muscles", fallback) if not phase.is_empty() else fallback
		primary = ph_muscles.get("primary", [])
		secondary = ph_muscles.get("secondary", [])
	else:
		for zid in _manual_primary:
			primary.append(zid)
		for zid in _manual_secondary:
			secondary.append(zid)

	_muscle_state.fill(0.0)
	for zid in secondary:
		var idx: int = int(_muscle_zone_index.get(str(zid), 0))
		if idx > 0 and idx < _muscle_state.size():
			_muscle_state[idx] = 1.0
	for zid in primary:
		var idx: int = int(_muscle_zone_index.get(str(zid), 0))
		if idx > 0 and idx < _muscle_state.size():
			_muscle_state[idx] = 2.0

	if _shader_mat != null:
		_shader_mat.set_shader_parameter("muscle_state", _muscle_state)

	frame_updated.emit({
		"time": t,
		"duration": dur,
		"playing": playing,
		"phase_label": str(phase.get("label", current_motion.get("name", ""))),
		"cue": str(phase.get("cue", current_motion.get("description", ""))),
		"primary_muscles": primary,
		"secondary_muscles": secondary,
	})
