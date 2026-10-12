import * as THREE from "three";

const KEY_LAYOUT = {
  2: { position:[-4.78,0.22,2.92], clue:[3.55,1.48,-1.74], color:0x625844 },
  3: { position:[-4.72,0.20,-4.68], clue:[3.78,1.20,0.82], color:0x625844 },
  4: { position:[1.52,0.28,-20.55], clue:[-1.15,1.18,-17.05], color:0x776344 },
  5: { position:[-6.85,0.30,3.85], clue:[-5.15,1.3,2.25], color:0x776344 },
  6: { position:[6.05,0.28,4.15], clue:[5.15,1.25,-4.25], color:0x776344 },
  7: { position:[-6.35,0.28,-4.35], clue:[-4.85,1.25,-3.35], color:0x776344 },
  8: { position:[-6.45,0.28,-4.75], clue:[-5.05,1.25,-3.45], color:0x776344 }
};

export function attachRoomKey(scene, tracker, roomNumber) {
  const cfg = KEY_LAYOUT[roomNumber];
  if (!cfg) return null;

  const group = new THREE.Group();
  group.position.set(...cfg.position);
  // Keys sit low and blend into the environment; players must look carefully.
  group.rotation.set(0.38, 0.82, -0.22);
  group.scale.setScalar(roomNumber === 2 || roomNumber === 3 ? 0.27 : 0.34);

  const metal = new THREE.MeshStandardMaterial({
    color: cfg.color, roughness: .68, metalness: .42,
    emissive: new THREE.Color(cfg.color), emissiveIntensity: 0.008
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.13,.035,10,24), metal);
  ring.rotation.x = Math.PI / 2;
  const stem = new THREE.Mesh(new THREE.BoxGeometry(.42,.065,.075), metal);
  stem.position.x = .22;
  const shoulder = new THREE.Mesh(new THREE.BoxGeometry(.10,.14,.075), metal);
  shoulder.position.set(.38,0,0);
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(.07,.13,.075), metal);
  tooth1.position.set(.45,-.055,0);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(.07,.09,.075), metal);
  tooth2.position.set(.56,-.025,0);
  group.add(ring, stem, shoulder, tooth1, tooth2);
  group.userData.objectId = `ROOM_KEY_${String(roomNumber).padStart(2,"0")}`;
  group.userData.isRoomKey = true;
  group.userData.roomNumber = roomNumber;
  group.traverse(node => { if (node.isMesh) { node.castShadow=true; node.receiveShadow=true; } });
  scene.add(group);

  // No display pedestal: the key should look like part of the room, not a collectible marker.
  const clue = new THREE.Mesh(
    new THREE.BoxGeometry(.24,.012,.14),
    new THREE.MeshStandardMaterial({ color:0x4b4438, roughness:.92, metalness:0.02 })
  );
  clue.position.set(...cfg.clue);
  clue.rotation.y = 0.38;
  clue.userData.objectId = `KEY_CLUE_${String(roomNumber).padStart(2,"0")}`;
  clue.userData.isKeyClue = true;
  scene.add(clue);

  tracker.log("ROOM_KEY_PLACED", { roomId:`ROOM_${String(roomNumber).padStart(2,"0")}`, position:cfg.position });
  return { key:group, clue };
}
