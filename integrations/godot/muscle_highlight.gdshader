shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, diffuse_burley, specular_schlick_ggx;

// Keep muscle_mask uncompressed/linear with nearest filtering because RGB bytes pack integer IDs + 6-bit weights.
uniform sampler2D muscle_mask : filter_nearest, repeat_disable;
uniform vec2 muscle_tex_size = vec2(1024.0, 1024.0);
uniform float muscle_state[35];

uniform vec3 base_color : source_color = vec3(0.68, 0.65, 0.60);
uniform vec3 primary_color : source_color = vec3(0.976, 0.388, 0.282);
uniform vec3 secondary_color : source_color = vec3(0.961, 0.714, 0.259);
uniform float roughness_value : hint_range(0.0, 1.0) = 0.68;

vec2 eval_muscle_texel(vec2 sample_uv) {
	vec3 raw = floor(texture(muscle_mask, sample_uv).rgb * 255.0 + 0.5);
	float w1_lo = floor(raw.r / 64.0);
	float id1 = raw.r - w1_lo * 64.0;
	float w2_lo = floor(raw.g / 64.0);
	float id2 = raw.g - w2_lo * 64.0;
	float w1_hi = floor(raw.b / 16.0);
	float w2_hi = raw.b - w1_hi * 16.0;
	float w1 = (w1_hi * 4.0 + w1_lo) / 63.0;
	float w2 = (w2_hi * 4.0 + w2_lo) / 63.0;

	int i1 = int(clamp(id1 + 0.5, 0.0, 34.0));
	int i2 = int(clamp(id2 + 0.5, 0.0, 34.0));
	float st1 = muscle_state[i1];
	float st2 = muscle_state[i2];

	float p = (st1 > 1.5 ? w1 : 0.0) + (st2 > 1.5 ? w2 : 0.0);
	float s = ((st1 > 0.5 && st1 < 1.5) ? w1 : 0.0) + ((st2 > 0.5 && st2 < 1.5) ? w2 : 0.0);
	return vec2(clamp(p, 0.0, 1.0), clamp(s, 0.0, 1.0));
}

vec2 sample_muscle_strength(vec2 uv) {
	vec2 tex_coord = uv * muscle_tex_size - 0.5;
	vec2 base = floor(tex_coord);
	vec2 f = fract(tex_coord);
	vec2 inv_size = 1.0 / muscle_tex_size;
	vec2 m00 = eval_muscle_texel((base + vec2(0.5, 0.5)) * inv_size);
	vec2 m10 = eval_muscle_texel((base + vec2(1.5, 0.5)) * inv_size);
	vec2 m01 = eval_muscle_texel((base + vec2(0.5, 1.5)) * inv_size);
	vec2 m11 = eval_muscle_texel((base + vec2(1.5, 1.5)) * inv_size);
	return mix(mix(m00, m10, f.x), mix(m01, m11, f.x), f.y);
}

void fragment() {
	vec2 m_str = sample_muscle_strength(UV);
	float muscle_prim = clamp(m_str.x, 0.0, 1.0);
	float muscle_sec = clamp(m_str.y, 0.0, 1.0) * (1.0 - muscle_prim);

	vec3 col = mix(base_color, primary_color, muscle_prim * 0.86);
	col = mix(col, secondary_color, muscle_sec * 0.78);

	ALBEDO = col;
	ROUGHNESS = roughness_value;
	METALLIC = 0.0;
	EMISSION = primary_color * (muscle_prim * 0.24) + secondary_color * (muscle_sec * 0.14);
}
