import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";

export type TextureTarget =
  | "grass"
  | "kit_home"
  | "kit_away"
  | "face_home"
  | "face_away";

export type PlayerModelSlot = "home" | "away" | "gk";

export interface LoadedModelResult {
  root: THREE.Group;
  animations: THREE.AnimationClip[];
  size: THREE.Vector3;
}

export interface LoadedAnimationFile {
  fileName: string;
  clips: THREE.AnimationClip[];
}

export const ASSET_FOLDER_SPEC = [
  {
    folder: "assets/stadiums/",
    title: "ملاعب 3D",
    formats: ".glb · .gltf",
    examples: ["bernabeu.glb", "camp_nou.glb"],
    preview: "/assets/aistudio/image_28d0e4f4.webp",
  },
  {
    folder: "assets/players/",
    title: "لاعبين 3D",
    formats: ".glb · .gltf",
    examples: ["player_01.glb", "player_02.glb", "goalkeeper.glb"],
    preview: "/assets/aistudio/image_e0f4b753.webp",
  },
  {
    folder: "assets/kits/",
    title: "أطقم · وجوه · عشب",
    formats: ".png · .jpg",
    examples: ["face_01.png", "kit_home.png", "grass.jpg"],
    preview: "/assets/aistudio/image_e0539e1a.webp",
  },
  {
    folder: "assets/animations/",
    title: "حركات وأنيميشن",
    formats: ".fbx · .glb",
    examples: ["run.fbx", "shoot.fbx", "celebrate.glb"],
    preview: "/assets/aistudio/image_2c555289.webp",
  },
] as const;

const gltfLoader = new GLTFLoader();
const fbxLoader = new FBXLoader();
const textureLoader = new THREE.TextureLoader();

export function disposeObject3D(root: THREE.Object3D | null | undefined) {
  if (!root) return;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
        ? [mesh.material]
        : [];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        std.aoMap?.dispose();
        m.dispose();
      }
    }
  });
}

function enableModelShadowsAndPbr(root: THREE.Object3D, castShadow: boolean) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
        ? [mesh.material]
        : [];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial) {
          std.envMapIntensity = Math.min(std.envMapIntensity ?? 1, 0.72);
          std.needsUpdate = true;
        }
      }
    }
  });
}

export function loadGLTFModel(url: string): Promise<LoadedModelResult> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = new THREE.Vector3();
        box.getSize(size);
        resolve({
          root: gltf.scene,
          animations: gltf.animations ?? [],
          size,
        });
      },
      undefined,
      (err) => reject(err)
    );
  });
}

export function loadFBXOrGLBAnimations(
  url: string,
  fileName: string
): Promise<LoadedAnimationFile> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".fbx")) {
    return new Promise((resolve, reject) => {
      fbxLoader.load(
        url,
        (obj) => {
          const clips = (obj.animations ?? []).map((clip, i) => {
            const c = clip.clone();
            if (!c.name || c.name === "mixamo.com") {
              c.name = `${fileName.replace(/\.[^.]+$/, "")}${i > 0 ? `_${i + 1}` : ""}`;
            }
            return c;
          });
          disposeObject3D(obj);
          resolve({ fileName, clips });
        },
        undefined,
        (err) => reject(err)
      );
    });
  }
  return loadGLTFModel(url).then((res) => {
    const clips = res.animations.map((clip, i) => {
      const c = clip.clone();
      if (!c.name) {
        c.name = `${fileName.replace(/\.[^.]+$/, "")}${i > 0 ? `_${i + 1}` : ""}`;
      }
      return c;
    });
    disposeObject3D(res.root);
    return { fileName, clips };
  });
}

export function loadFBXPreviewObject(url: string): Promise<LoadedModelResult> {
  return new Promise((resolve, reject) => {
    fbxLoader.load(
      url,
      (obj) => {
        const box = new THREE.Box3().setFromObject(obj);
        const size = new THREE.Vector3();
        box.getSize(size);
        resolve({
          root: obj,
          animations: obj.animations ?? [],
          size,
        });
      },
      undefined,
      (err) => reject(err)
    );
  });
}

export function loadSRGBTexture(
  url: string,
  repeat?: [number, number],
  maxAnisotropy = 8
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    textureLoader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAnisotropy;
        if (repeat) {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeat[0], repeat[1]);
        } else {
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
        }
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err)
    );
  });
}

export function normalizePlayerModel(
  raw: THREE.Object3D,
  targetHeight = 4.2,
  castShadow = true
): THREE.Group {
  const wrapper = new THREE.Group();
  const clone = raw;
  enableModelShadowsAndPbr(clone, castShadow);

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const h = size.y > 0.001 ? size.y : 1;
  const s = targetHeight / h;
  clone.scale.multiplyScalar(s);
  clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  wrapper.add(clone);
  return wrapper;
}

export function normalizeStadiumModel(
  raw: THREE.Object3D,
  targetFootprint = 230,
  userScale = 1,
  yOffset = -0.3
): THREE.Group {
  const wrapper = new THREE.Group();
  enableModelShadowsAndPbr(raw, false);

  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const span = Math.max(size.x, size.z, 0.001);
  const baseScale = (targetFootprint / span) * userScale;
  raw.scale.multiplyScalar(baseScale);
  raw.position.set(
    -center.x * baseScale,
    -box.min.y * baseScale + yOffset,
    -center.z * baseScale
  );
  wrapper.add(raw);
  return wrapper;
}

/**
 * Finds the best animation clip for a given gameplay state label.
 */
export function matchClipForState(
  clips: THREE.AnimationClip[],
  state: "idle" | "walk" | "run" | "sprint" | "kick" | "celebrate"
): THREE.AnimationClip | null {
  if (!clips.length) return null;
  const rules: Record<typeof state, RegExp> = {
    idle: /idle|stand|breath/i,
    walk: /walk|jog/i,
    run: /run|drib/i,
    sprint: /sprint|fast|dash/i,
    kick: /kick|shoot|pass|strike/i,
    celebrate: /celebrat|cheer|win|jump|siu/i,
  };
  const found = clips.find((c) => rules[state].test(c.name));
  if (found) return found;
  if (state === "sprint") return clips.find((c) => /run/i.test(c.name)) ?? clips[0];
  if (state === "walk") return clips.find((c) => /run|idle/i.test(c.name)) ?? clips[0];
  return clips[0];
}
