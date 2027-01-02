// Pink Cloud V2 — Clean Right-Hand Socket & Left-Hand Foregrip Helper
// Supports both realistic humanoid rigs (Ombro_D/Braco_D/Antebraco_D/Mao_D) and KayKit (handslot.r)
export function findHandBones(root) {
  const out = { rHand: null, lUpper: null, lLower: null, lHand: null, rUpper: null };
  root.traverse((o) => {
    const n = o.name || '';
    if (!out.rHand && (n === 'Mao_D' || n === 'handslot.r' || n === 'RightHand')) out.rHand = o;
    if (!out.rUpper && (n === 'Braco_D' || n === 'upperarm.r' || n === 'RightArm')) out.rUpper = o;
    if (!out.lUpper && (n === 'Braco_E' || n === 'upperarm.l' || n === 'LeftArm')) out.lUpper = o;
    if (!out.lLower && (n === 'Antebraco_E' || n === 'lowerarm.l' || n === 'LeftForeArm')) out.lLower = o;
    if (!out.lHand && (n === 'Mao_E' || n === 'handslot.l' || n === 'LeftHand')) out.lHand = o;
  });
  return out;
}

// Gentle world-space bone reach so off-hand points cleanly toward weapon Foregrip without twisting
export function reachLeftHandToForegrip(THREE, bones, gun) {
  if (!bones || !bones.lUpper || !bones.lLower || !gun) return;
  const fore = gun.getObjectByName('Foregrip');
  if (!fore) return;
  const target = new THREE.Vector3();
  const shPos = new THREE.Vector3();
  const elPos = new THREE.Vector3();
  fore.getWorldPosition(target);
  bones.lUpper.getWorldPosition(shPos);
  bones.lLower.getWorldPosition(elPos);
  const toTarget = target.clone().sub(shPos).normalize();
  const curDir = elPos.clone().sub(shPos).normalize();
  if (toTarget.lengthSq() < 0.001 || curDir.lengthSq() < 0.001) return;
  const qWorld = new THREE.Quaternion().setFromUnitVectors(curDir, toTarget);
  const pQ = new THREE.Quaternion();
  if (bones.lUpper.parent) bones.lUpper.parent.getWorldQuaternion(pQ);
  const invP = pQ.clone().invert();
  const curWQ = new THREE.Quaternion();
  bones.lUpper.getWorldQuaternion(curWQ);
  bones.lUpper.quaternion.copy(invP.multiply(qWorld.multiply(curWQ)));
}
