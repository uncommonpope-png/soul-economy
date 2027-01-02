// Pink Cloud V2 — Selective Crisp Nighttime Bloom (Grok Upgrade #2, Module #14 <= 20 cap)
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export function createPostFX(THREE, renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // High threshold keeps brick/stucco/asphalt razor-sharp while neons, windows & muzzle flashes glow
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.34, // subtle strength
    0.42, // tight radius
    0.86  // high threshold — zero texture washout
  );
  composer.addPass(bloom);

  return {
    composer,
    bloom,
    resize(w, h) {
      composer.setSize(w, h);
      bloom.resolution.set(w, h);
    },
    render() {
      composer.render();
    },
  };
}
