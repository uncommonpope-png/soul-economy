// Pink Cloud V2 — Selective Crisp Nighttime Bloom (Grok Upgrade #2, Module #14 <= 20 cap)
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createPostFX(THREE, renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // Tight bloom: neon, windows, and muzzle flash glow. Road specular stays below the cut.
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.16,
    0.28,
    0.94
  );
  composer.addPass(bloom);
  // Apply the renderer's ACES tone mapping. Without this, highlights clip to a white road blob.
  composer.addPass(new OutputPass());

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
