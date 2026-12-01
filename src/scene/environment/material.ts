import * as THREE from "three";
import { GROUND_AMBIENT, HAZE, SKY_AMBIENT, SUN_COLOR, SUN_DIR } from "./layout";

export interface EnvMaterialOpts {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  /** Soften lit faces (0–1). Useful for arch interiors. */
  ao?: number;
  /** Slight emissive lift for gold / lamps. */
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  depthWrite?: boolean;
  side?: THREE.Side;
}

const shared = {
  sunDir: SUN_DIR.clone(),
  sunColor: SUN_COLOR.clone(),
  sky: SKY_AMBIENT.clone(),
  ground: GROUND_AMBIENT.clone(),
  haze: new THREE.Color(HAZE),
  fogNear: { value: 8 },
  fogFar: { value: 22 },
  time: { value: 0 },
};

const liveMaterials = new Set<THREE.ShaderMaterial>();

/**
 * Far-world shading that does not use three.js lights, so a golden sun can
 * warm the court without relighting the book or stand.
 */
export function envMaterial(opts: EnvMaterialOpts = {}): THREE.ShaderMaterial {
  const color = new THREE.Color(opts.color ?? "#e8dfd0");
  const map = opts.map ?? null;
  const ao = opts.ao ?? 0;
  const emissive = new THREE.Color(opts.emissive ?? "#000000");
  const emissiveIntensity = opts.emissiveIntensity ?? 0;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: color },
      uMap: { value: map },
      uHasMap: { value: map ? 1 : 0 },
      uAo: { value: ao },
      uEmissive: { value: emissive },
      uEmissiveIntensity: { value: emissiveIntensity },
      uOpacity: { value: opts.opacity ?? 1 },
      uSunDir: { value: shared.sunDir },
      uSunColor: { value: shared.sunColor },
      uSky: { value: shared.sky },
      uGround: { value: shared.ground },
      uHaze: { value: shared.haze },
      uFogNear: shared.fogNear,
      uFogFar: shared.fogFar,
      uTime: shared.time,
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vec3 n = normalize(mat3(modelMatrix) * normal);
        #endif
        vWorldPos = worldPos.xyz;
        vWorldNormal = n;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uAo;
      uniform vec3 uEmissive;
      uniform float uEmissiveIntensity;
      uniform float uOpacity;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSky;
      uniform vec3 uGround;
      uniform vec3 uHaze;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vec3 base = uColor;
        if (uHasMap > 0.5) {
          vec4 texel = texture2D(uMap, vUv);
          base *= texel.rgb;
        }
        vec3 n = normalize(vWorldNormal);
        float ndl = max(dot(n, normalize(uSunDir)), 0.0);
        float hemi = n.y * 0.5 + 0.5;
        vec3 ambient = mix(uGround, uSky, hemi) * 0.55;
        vec3 lit = base * (ambient + uSunColor * ndl * 0.85);
        float ao = clamp(1.0 - uAo, 0.35, 1.0);
        lit *= ao;
        lit += uEmissive * uEmissiveIntensity;
        float depth = length(vWorldPos - cameraPosition);
        float fog = smoothstep(uFogNear, uFogFar, depth);
        lit = mix(lit, uHaze, fog);
        gl_FragColor = vec4(lit, uOpacity);
      }
    `,
    transparent: opts.transparent ?? false,
    depthWrite: opts.depthWrite ?? true,
    side: opts.side ?? THREE.FrontSide,
  });

  if (map) {
    mat.uniforms.uMap.value = map;
  }

  liveMaterials.add(mat);
  return mat;
}

/** Push live fog ranges from the camera rig into every env material. */
export function setEnvFog(near: number, far: number): void {
  shared.fogNear.value = near;
  shared.fogFar.value = far;
}

/** Shared clock for pilgrim orbit shaders. */
export function setEnvTime(t: number): void {
  shared.time.value = t;
}

export function envTime(): { value: number } {
  return shared.time;
}
