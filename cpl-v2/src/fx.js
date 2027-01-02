// Pink Cloud V2 — Combat FX (Radial Muzzle Starburst, Tracers, Ejected Brass)
export function createMuzzleTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  // Soft radial core glow
  const gr = g.createRadialGradient(0, 0, 2, 0, 0, 118);
  gr.addColorStop(0, 'rgba(255,252,235,1)');
  gr.addColorStop(0.18, 'rgba(255,212,110,0.92)');
  gr.addColorStop(0.45, 'rgba(255,120,30,0.32)');
  gr.addColorStop(1, 'rgba(255,80,10,0)');
  g.fillStyle = gr;
  g.beginPath(); g.arc(0, 0, 118, 0, Math.PI * 2); g.fill();
  // 6 sharp starburst rays
  const rays = 6;
  for (let i = 0; i < rays; i++) {
    g.save();
    g.rotate((i / rays) * Math.PI * 2 + 0.15);
    const rg = g.createLinearGradient(0, 0, 116, 0);
    rg.addColorStop(0, 'rgba(255,255,240,0.95)');
    rg.addColorStop(0.35, 'rgba(255,190,80,0.55)');
    rg.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.moveTo(0, -10); g.lineTo(118, 0); g.lineTo(0, 10);
    g.closePath(); g.fill();
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFX(THREE, scene) {
  const flashLight = new THREE.PointLight(0xffb55c, 0, 10, 2);
  scene.add(flashLight);
  const flashMat = new THREE.MeshBasicMaterial({
    map: createMuzzleTexture(THREE),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const flashSprite = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), flashMat);
  scene.add(flashSprite);

  const tracers = [];
  const shells = [];
  const shellGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.019, 6);
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xd8a94a, metalness: 1, roughness: 0.3 });
  let flashTimer = 0;

  return {
    muzzle(pos, camPos, scale = 1.0) {
      flashLight.position.copy(pos);
      flashLight.intensity = 3.8 * scale;
      flashSprite.position.copy(pos);
      flashSprite.scale.setScalar((0.65 + Math.random() * 0.45) * scale);
      flashSprite.rotation.z = Math.random() * Math.PI * 2;
      flashSprite.lookAt(camPos);
      flashMat.opacity = 1;
      flashTimer = 0.055;
    },
    tracer(start, end) {
      const mat = new THREE.LineBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.78 });
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([start, end]), mat);
      scene.add(line);
      tracers.push({ line, t: 0.065 });
    },
    shell(pos, rightVec) {
      const m = new THREE.Mesh(shellGeo, shellMat);
      m.position.copy(pos);
      scene.add(m);
      shells.push({
        m,
        v: new THREE.Vector3(
          rightVec.x * (1.4 + Math.random() * 0.6),
          1.9 + Math.random() * 0.8,
          rightVec.z * (1.4 + Math.random() * 0.6)
        ),
        t: 1.4,
      });
    },
    update(dt) {
      if (flashTimer > 0) {
        flashTimer -= dt;
        if (flashTimer <= 0) { flashLight.intensity = 0; flashMat.opacity = 0; }
      }
      for (let i = tracers.length - 1; i >= 0; i--) {
        const tr = tracers[i]; tr.t -= dt;
        if (tr.t <= 0) { scene.remove(tr.line); tr.line.geometry.dispose(); tr.line.material.dispose(); tracers.splice(i, 1); }
      }
      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i]; s.t -= dt;
        s.v.y -= 9.8 * dt;
        s.m.position.addScaledVector(s.v, dt);
        s.m.rotation.x += dt * 18;
        s.m.rotation.z += dt * 9;
        if (s.m.position.y < 0.02) { s.m.position.y = 0.02; s.v.set(0, 0, 0); }
        if (s.t <= 0) { scene.remove(s.m); shells.splice(i, 1); }
      }
    },
  };
}
