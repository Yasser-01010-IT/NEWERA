/**
 * Guides humains réalistes.
 *
 * Corps : « Michelle » (personnage Mixamo, exemples three.js).
 * Mouvements : animations du « Xbot » (même noms d'os Mixamo) : respiration
 * au repos, hochements de tête et gestes quand le guide parle.
 *
 * Les deux squelettes n'ont pas les mêmes orientations d'os : on « retarget »
 * donc chaque image en espace monde, par rapport à la pose en T de chacun :
 *   rotationCible = rotationSource × inverse(reposSource) × reposCible
 *
 * Deux rendus :
 *  - 'real'      : personne en chair et en os, derrière les portes de la galerie ;
 *  - 'hologram'  : la même personne projetée en hologramme dans les salles
 *                  (texture conservée, teinte de la salle, bord lumineux,
 *                  lignes de balayage).
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const BASE = import.meta.env.BASE_URL;
let assetsPromise = null;

/** Charge (une seule fois) le corps et les animations. */
export function loadHumanAssets() {
  assetsPromise ??= (async () => {
    const loader = new GLTFLoader();
    const [body, motions] = await Promise.all([
      loader.loadAsync(`${BASE}models/Michelle.glb`),
      loader.loadAsync(`${BASE}models/Xbot.glb`),
    ]);
    const byName = Object.fromEntries(motions.animations.map(clip => [clip.name, clip]));
    const idle = byName.idle;
    const agree = byName.agree.clone();
    const headShake = byName.headShake.clone();
    THREE.AnimationUtils.makeClipAdditive(agree);
    THREE.AnimationUtils.makeClipAdditive(headShake);

    // Taille mesurée sur le squelette : la boîte englobante d'un maillage animé
    // ignore l'échelle de l'armature (sommets en centimètres).
    body.scene.updateMatrixWorld(true);
    const worldY = name => body.scene.getObjectByName(`mixamorig${name}`).getWorldPosition(new THREE.Vector3()).y;
    const top = worldY('HeadTop_End');
    const floor = Math.min(worldY('LeftToe_End'), worldY('RightToe_End'), worldY('LeftFoot'), worldY('RightFoot')) - 0.02 * (top - worldY('Hips'));
    return { scene: body.scene, source: motions.scene, idle, agree, headShake, height: top - floor, minY: floor };
  })();
  return assetsPromise;
}

/**
 * Transforme le matériau du personnage en hologramme, sans casser le
 * « skinning » : on garde MeshStandardMaterial et on modifie la couleur finale.
 */
function hologramMaterial(source, color) {
  const material = source.clone();
  material.transparent = true;
  material.depthWrite = true;
  material.side = THREE.FrontSide;
  const uniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(color) },
    uOpacity: { value: 1 },
    uGlow: { value: 1 },
  };
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = `uniform float uTime;\nuniform vec3 uColor;\nuniform float uOpacity;\nuniform float uGlow;\n${shader.fragmentShader}`
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        vec3 holoView = normalize(vViewPosition);
        float fresnel = pow(1.0 - abs(dot(normalize(normal), holoView)), 2.2);
        float scan = 0.78 + 0.22 * sin(gl_FragCoord.y * 1.1 - uTime * 9.0);
        float band = smoothstep(0.0, 0.04, abs(fract(gl_FragCoord.y * 0.004 - uTime * 0.25) - 0.5));
        float flicker = 0.95 + 0.05 * sin(uTime * 37.0) * sin(uTime * 11.0);
        float luma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        vec3 tinted = mix(gl_FragColor.rgb, uColor * (0.35 + luma * 1.9), 0.62);
        gl_FragColor.rgb = (tinted + uColor * fresnel * 1.8 * uGlow) * scan * flicker * (0.75 + 0.25 * band);
        gl_FragColor.a = clamp((0.6 + fresnel * 0.5) * scan * uOpacity, 0.0, 1.0);`);
  };
  material.customProgramCacheKey = () => 'newera-hologram-human';
  return material;
}

/**
 * Prépare la recopie des rotations du squelette `source` vers `target`.
 * Les deux doivent être dans leur pose de repos (pose en T) au moment de l'appel.
 */
function createRetargeter(source, target) {
  const sourceRoot = new THREE.Quaternion();
  const targetRoot = new THREE.Quaternion();
  const tmp = new THREE.Quaternion();
  source.updateMatrixWorld(true);
  target.updateMatrixWorld(true);
  const sourceSpace = () => source.getWorldQuaternion(sourceRoot).invert();
  const targetSpace = () => target.getWorldQuaternion(targetRoot).invert();

  const pairs = [];
  const sourceInv = sourceSpace();
  const targetInv = targetSpace();
  target.traverse(bone => {
    if (!bone.isBone) return;
    const match = source.getObjectByName(bone.name);
    if (!match) return;
    const sourceRest = sourceInv.clone().multiply(match.getWorldQuaternion(tmp));
    const targetRest = targetInv.clone().multiply(bone.getWorldQuaternion(tmp));
    pairs.push({ bone, match, offset: sourceRest.invert().multiply(targetRest), world: new THREE.Quaternion() });
  });
  const computed = new Map(pairs.map(pair => [pair.bone, pair.world]));
  const parentWorld = new THREE.Quaternion();

  return function retarget() {
    source.updateMatrixWorld(true);
    const sInv = sourceSpace();
    const tInv = targetSpace();
    for (const pair of pairs) {
      // Rotation « monde » de l'os cible, dans l'espace du personnage
      pair.world.copy(sInv).multiply(pair.match.getWorldQuaternion(tmp)).multiply(pair.offset);
      const parent = pair.bone.parent;
      const known = computed.get(parent);
      if (known) parentWorld.copy(known);
      else parentWorld.copy(tInv).multiply(parent.getWorldQuaternion(tmp));
      pair.bone.quaternion.copy(parentWorld.invert().multiply(pair.world));
    }
  };
}

/**
 * Crée un guide humain.
 * @param {object} assets  résultat de loadHumanAssets()
 * @param {object} options { mode: 'real' | 'hologram', color, height }
 */
export function createHuman(assets, { mode = 'real', color = 0x55d6ff, height = 3 } = {}) {
  const root = new THREE.Group();
  const body = cloneSkinned(assets.scene);
  const scale = height / assets.height;
  body.scale.multiplyScalar(scale);
  body.position.y = -assets.minY * scale;
  root.add(body);

  const holoMaterials = [];
  body.traverse(node => {
    if (!node.isMesh) return;
    node.frustumCulled = false; // la boîte englobante d'un maillage animé est approximative
    if (mode === 'hologram') {
      node.material = hologramMaterial(node.material, color);
      holoMaterials.push(node.material);
    } else {
      node.material = node.material.clone();
      node.material.envMapIntensity = 0.8;
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });

  // Squelette source (Xbot) invisible, animé par le mixer, puis recopié sur Michelle
  const source = cloneSkinned(assets.source);
  const mixer = new THREE.AnimationMixer(source);
  mixer.clipAction(assets.idle).play();
  const nod = mixer.clipAction(assets.agree);
  const shake = mixer.clipAction(assets.headShake);
  [nod, shake].forEach(action => { action.setEffectiveWeight(0); action.play(); });

  const retarget = createRetargeter(source, body);
  const sourceBone = name => source.getObjectByName(`mixamorig${name}`);
  const bones = {
    neck: body.getObjectByName('mixamorigNeck'),
    head: body.getObjectByName('mixamorigHead'),
  };
  const gesture = { spine: sourceBone('Spine2'), head: sourceBone('Head') };

  let speaking = false;
  let talk = 0; // 0 → 1, transition douce entre repos et parole
  let last = null;
  let phase = 1;

  return {
    object: root,
    bones,
    setSpeaking(on) { speaking = on; },
    /** Effet de téléportation des hologrammes (1 = visible, 0 = dissous). */
    setPhase(value) {
      phase = value;
      holoMaterials.forEach(m => { m.userData.uniforms.uOpacity.value = value; });
      body.scale.set(scale, scale * Math.max(0.02, value), scale);
    },
    update(elapsed) {
      const dt = last === null ? 0 : Math.min(0.1, elapsed - last);
      last = elapsed;
      talk += ((speaking ? 1 : 0) - talk) * Math.min(1, dt * 4);
      // Hochements de tête rythmés pendant la parole, petit « non » de temps en temps
      nod.setEffectiveWeight(talk * (0.35 + 0.35 * Math.max(0, Math.sin(elapsed * 1.7))));
      shake.setEffectiveWeight(talk * 0.18 * Math.max(0, Math.sin(elapsed * 0.45 - 1)));
      mixer.update(dt);

      // Petits gestes de présentation pendant la parole (sur le squelette source)
      if (talk > 0.01) {
        gesture.spine?.rotateY(Math.sin(elapsed * 0.9) * 0.09 * talk);
        gesture.head?.rotateX(Math.sin(elapsed * 5.3) * 0.03 * talk);
      }
      retarget();

      if (holoMaterials.length) {
        holoMaterials.forEach(m => {
          m.userData.uniforms.uTime.value = elapsed;
          m.userData.uniforms.uGlow.value = 1 + talk * (0.4 + Math.sin(elapsed * 8) * 0.15);
        });
      }
      root.visible = phase > 0.01 || holoMaterials.length === 0;
    },
  };
}
