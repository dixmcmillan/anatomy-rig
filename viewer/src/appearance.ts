import * as THREE from "three";

export const finishes = {
  clay: "Neutral clay", graphite: "Graphite clay", training: "Training clothes", anatomy: "Anatomy zones",
};
export const tones = {
  porcelain: "#f2cbb3", sand: "#d79e74", copper: "#b67550", umber: "#824e38", espresso: "#55342b",
};
export const kits = { ocean: "#237682", berry: "#964261", moss: "#486343" };

export interface FigureAppearance {
  finish: keyof typeof finishes;
  tone?: keyof typeof tones;
  kit?: keyof typeof kits;
}

export class SurfaceStyle {
  readonly finish = { value: 0 };
  readonly skin = { value: new THREE.Color(tones.copper) };
  readonly shirt = { value: new THREE.Color(kits.ocean) };
  private current: FigureAppearance = { finish: "clay" };

  get appearance(): FigureAppearance {
    return { ...this.current };
  }

  apply(style: FigureAppearance) {
    const { finish, tone = "copper", kit = "ocean" } = style;
    if (typeof finish !== "string" || typeof tone !== "string" || typeof kit !== "string" ||
        !Object.hasOwn(finishes, finish) || !Object.hasOwn(tones, tone) || !Object.hasOwn(kits, kit)) {
      throw new RangeError("Unknown figure material, skin tone or outfit");
    }
    this.current = { finish, tone, kit };
    this.finish.value = { clay: 0, graphite: 1, training: 2, anatomy: 3 }[finish];
    this.skin.value.set(tones[tone]);
    this.shirt.value.set(kits[kit]);
  }
}

// Draw fabric on the undeformed shell, below highlights. The seams stay
// attached to the same skin through rotation and never change the grip.
export const surfaceShader = `
uniform int uFinish;
uniform vec3 uSkin;
uniform vec3 uShirt;

vec3 surfaceColor(vec3 base, vec3 p, float zone) {
  if (uFinish == 1) return vec3(0.135, 0.166, 0.213);
  if (uFinish == 3) return mix(vec3(0.76, 0.69, 0.57), vec3(0.112, 0.165, 0.087), zone);
  if (uFinish != 2) return base;

  float x = abs(p.x);
  float collar = 1.442 + 0.065 * smoothstep(0.0, 0.10, x) - 0.024 * smoothstep(0.01, 0.095, p.z);
  // The forearms narrow toward the trunk as they approach the sleeves.
  float gap = mix(0.197, 0.160, smoothstep(0.97, 1.18, p.y));
  float cuff = p.y - 1.270 + 0.24 * (x - 0.20);
  float aa = clamp(fwidth(p.y), 0.0008, 0.006);
  float hem = min(collar - p.y, p.y - 0.654);
  float edge = min(hem, max(gap - x, cuff));
  float coverage = smoothstep(-aa, aa, edge);
  float waist = smoothstep(0.974 - aa, 0.974 + aa, p.y);
  vec3 cloth = mix(vec3(0.036, 0.052, 0.081), uShirt, waist);
  // The boundary between torso and arm is not a fabric edge.
  float trim = x > gap ? min(hem, cuff) : hem;
  float piping = 1.0 - smoothstep(0.002, 0.002 + aa, abs(trim - 0.011));
  cloth = mix(cloth, vec3(0.76, 0.83, 0.88), 0.72 * piping);
  return mix(uSkin, cloth, coverage);
}
`;
