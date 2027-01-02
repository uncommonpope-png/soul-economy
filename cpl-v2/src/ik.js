// Pink Cloud V2 — Clean Right-Hand Socket & Two-Segment Left-Hand Foregrip IK
// Supports both realistic humanoid rigs (Ombro_D/Braco_D/Antebraco_D/Mao_D) and KayKit (handslot.r)
export function findHandBones(root) {
  const out = { rHand: null, lUpper: null, lLower: null, lHand: null, rUpper: null, rLower: null };
  root.traverse((o) => {
    const n = o.name || '';
    if (!out.rHand && (n === 'Mao_D' || n === 'handslot.r' || n === 'RightHand')) out.rHand = o;
    if (!out.rUpper && (n === 'Braco_D' || n === 'upperarm.r' || n === 'RightArm')) out.rUpper = o;
    if (!out.rLower && (n === 'Antebraco_D' || n === 'lowerarm.r' || n === 'RightForeArm')) out.rLower = o;
    if (!out.lUpper && (n === 'Braco_E' || n === 'upperarm.l' || n === 'LeftArm')) out.lUpper = o;
    if (!out.lLower && (n === 'Antebraco_E' || n === 'lowerarm.l' || n === 'LeftForeArm')) out.lLower = o;
    if (!out.lHand && (n === 'Mao_E' || n === 'handslot.l' || n === 'LeftHand')) out.lHand = o;
  });
  return out;
}

function aimBoneToward(THREE, bone, childBone, targetWorld) {
  if (!bone || !childBone || !bone.parent) return;
  const bPos = new THREE.Vector3();
  const cPos = new THREE.Vector3();
  bone.getWorldPosition(bPos);
  childBone.getWorldPosition(cPos);
  const curDir = cPos.sub(bPos);
  const tgtDir = targetWorld.clone().sub(bPos);
  if (curDir.lengthSq() < 1e-5 || tgtDir.lengthSq() < 1e-5) return;
  curDir.normalize();
  tgtDir.normalize();
  const qDelta = new THREE.Quaternion().setFromUnitVectors(curDir, tgtDir);
  const pQ = new THREE.Quaternion();
  const wQ = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(pQ);
  bone.getWorldQuaternion(wQ);
  bone.quaternion.copy(pQ.invert().multiply(qDelta.multiply(wQ)));
  bone.updateMatrixWorld(true);
}

// Two-pass reach: brings upper arm down/across toward gun foregrip, then bends forearm onto the grip
export function reachLeftHandToForegrip(THREE, bones, gun) {
  if (!bones || !bones.lUpper || !bones.lLower || !bones.lHand || !gun) return;
  const fore = gun.getObjectByName('Foregrip');
  if (!fore) return;
  const target = new THREE.Vector3();
  fore.getWorldPosition(target);
  // Keep elbow natural (slightly below shoulder height) before aiming forearm at grip
  const shoulder = new THREE.Vector3();
  bones.lUpper.getWorldPosition(shoulder);
  const elbowTarget = target.clone().lerp(shoulder, 0.45);
  elbowTarget.y = Math.min(elbowTarget.y, shoulder.y - 0.14);
  aimBoneToward(THREE, bones.lUpper, bones.lLower, elbowTarget);
  aimBoneToward(THREE, bones.lLower, bones.lHand, target);
}
