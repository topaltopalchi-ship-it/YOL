import * as THREE from "three";

const KEY_LAYOUT = {
  1: { positions:[[-3.75,.36,3.05],[.15,.36,-2.55],[3.65,.36,1.65]], clue:[.8,1.48,-1.74], color:0xc79a52 },
  2: { positions:[[-4.55,.34,2.92],[.05,.34,2.55],[4.45,.34,-1.2]], clue:[3.55,1.48,-1.74], color:0x92764b },
  3: { positions:[[-4.55,.31,-4.35],[3.75,.31,2.85],[.15,.31,-.65]], clue:[3.78,1.20,.82], color:0x9a7c4e },
  4: { positions:[[-.65,.34,-24.4],[.65,.34,-14.0],[-.65,.34,-3.2]], clue:[-1.15,1.18,-17.05], color:0xb58d52 },
  5: { positions:[[-3.85,.36,3.55],[3.75,.36,-3.35],[.15,.36,.25]], clue:[-5.15,1.3,2.25], color:0xc4a05d },
  6: { positions:[[-3.82,.24,3.82],[3.82,.24,-3.82],[3.78,.24,3.82]], clue:[5.15,1.25,-4.25], color:0x9b895f },
  7: { positions:[[3.82,.24,-3.82],[-3.82,.24,3.82],[3.78,.24,3.72]], clue:[-4.85,1.25,-3.35], color:0x8e805e },
  8: { positions:[[-3.82,.24,-3.82],[3.82,.24,-3.82],[-3.82,.24,3.82]], clue:[-5.05,1.25,-3.45], color:0x95845c }
};

export function attachRoomKey(scene, tracker, roomNumber) {
  const cfg = KEY_LAYOUT[roomNumber];
  if (!cfg) return null;
  const keys = cfg.positions.map((position, index) => {
    const group = new THREE.Group();
    group.position.set(...position);
    group.rotation.set(.18, .35 + index * .55, -.12);
    group.scale.setScalar(roomNumber === 2 || roomNumber === 3 ? .52 : (roomNumber >= 6 ? .58 : .85));
    const material = new THREE.MeshStandardMaterial({
      color: cfg.color, roughness: .24, metalness: .82,
      emissive: new THREE.Color(cfg.color), emissiveIntensity: roomNumber >= 6 ? .035 : .16
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.13,.035,10,24), material);
    ring.rotation.x = Math.PI / 2;
    const stem = new THREE.Mesh(new THREE.BoxGeometry(.42,.065,.075), material);
    stem.position.x = .22;
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(.10,.14,.075), material);
    shoulder.position.set(.38,0,0);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(.07,.13,.075), material);
    tooth1.position.set(.45,-.055,0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(.07,.09,.075), material);
    tooth2.position.set(.56,-.025,0);
    group.add(ring, stem, shoulder, tooth1, tooth2);
    group.userData.objectId = `ROOM_KEY_${String(roomNumber).padStart(2,"0")}_${index+1}`;
    group.userData.isRoomKey = true;
    group.userData.roomNumber = roomNumber;
    group.userData.keyNumber = index + 1;
    group.traverse(node => { if (node.isMesh) { node.castShadow=true; node.receiveShadow=true; } });
    scene.add(group);
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(roomNumber >= 6 ? .13 : .22,roomNumber >= 6 ? .17 : .27,roomNumber >= 6 ? .08 : .14,20),
      new THREE.MeshStandardMaterial({color:roomNumber >= 6 ? 0x39352e : 0x5b5144,roughness:.82,metalness:.08})
    );
    pedestal.position.set(position[0],roomNumber >= 6 ? .04 : .08,position[2]);
    scene.add(pedestal);
    return group;
  });
  const clue = new THREE.Mesh(
    new THREE.BoxGeometry(.32,.018,.2),
    new THREE.MeshStandardMaterial({ color:0x756347, roughness:.82, metalness:.05 })
  );
  clue.position.set(...cfg.clue);
  clue.userData.objectId = `KEY_CLUE_${String(roomNumber).padStart(2,"0")}`;
  clue.userData.isKeyClue = true;
  scene.add(clue);
  // Three optional evidence props turn the old three-key task into a
  // small investigation: players can inspect, compare, and revisit clues.
  const evidence = keys.map((key, index) => {
    const position = cfg.positions[index];
    const x = position[0] > 2 ? position[0] - .48 : position[0] < -2 ? position[0] + .48 : position[0] + .48;
    const z = position[2] > 0 ? position[2] - .48 : position[2] + .48;
    const group = new THREE.Group();
    group.position.set(x, .32, z);
    group.rotation.y = index * .7;
    const material = new THREE.MeshStandardMaterial({
      color: [0x8d9b9f, 0xb7a27d, 0x777f9a][index],
      roughness: .72,
      metalness: .12
    });
    let prop;
    if (index === 0) {
      prop = new THREE.Mesh(new THREE.BoxGeometry(.28, .035, .20), material);
    } else if (index === 1) {
      prop = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 0), material);
    } else {
      prop = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .12, 12), material);
    }
    prop.castShadow = true;
    prop.receiveShadow = true;
    group.add(prop);
    group.userData.objectId = `ROOM_EVIDENCE_${String(roomNumber).padStart(2,"0")}_${index + 1}`;
    group.userData.isRoomEvidence = true;
    group.userData.evidenceNumber = index + 1;
    scene.add(group);
    return group;
  });
  tracker.log("ROOM_KEYS_PLACED", { roomId:`ROOM_${String(roomNumber).padStart(2,"0")}`, keyCount:keys.length, evidenceCount:evidence.length, positions:cfg.positions });
  return { keys, key:keys[0], clue, evidence };
}
