import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const ROOM_ENVIRONMENT_THEMES = Object.freeze({
  1: { id: "signal-control", floor: 0x20242a, wall: 0x252a31, accent: 0xc34c48, cue: 0xe15b52, options: [0xd84d45, 0x6d9d70, 0x78899c, 0x89929d], shape: "cylinder" },
  2: { id: "focus-library", floor: 0x302a25, wall: 0x332e2a, accent: 0xc29a63, cue: 0xe1bd7b, options: [0x9c6e49, 0x648a9d, 0x78966d, 0x9b8b7b], shape: "box" },
  3: { id: "memory-gallery", floor: 0x202a38, wall: 0x27364a, accent: 0x65a9c8, cue: 0x70c9ed, options: [0x4d9fd2, 0xd58d55, 0x83a96e, 0x9aa8b5], shape: "sphere" },
  4: { id: "route-maze", floor: 0x252a27, wall: 0x303a34, accent: 0x9caa78, cue: 0xc1d18c, options: [0x789a68, 0xc29b58, 0x6f91a8, 0x89928a], shape: "torus" },
  5: { id: "archive-desk", floor: 0x302a25, wall: 0x352e28, accent: 0xb48b5d, cue: 0xd2ad78, options: [0xa7794c, 0x78909a, 0x8e9b71, 0x9a8b7c], shape: "box" },
  6: { id: "mist-observatory", floor: 0x202936, wall: 0x263344, accent: 0x839bb7, cue: 0xb6c9df, options: [0x7194bd, 0x8a9db1, 0x9d8eae, 0x9099a4], shape: "tetrahedron" },
  7: { id: "social-cafe", floor: 0x302c28, wall: 0x39312d, accent: 0xc18a68, cue: 0xe2b18c, options: [0xc28b69, 0x7d9c8b, 0x8c9fb8, 0x9b9187], shape: "sphere" },
  8: { id: "reflection-garden", floor: 0x25312a, wall: 0x2d3b32, accent: 0x83a27a, cue: 0xa8c99a, options: [0x7fa878, 0x8aa8a0, 0xc0a276, 0x9aa69a], shape: "cone" },
  9: { id: "signal-monitoring", floor: 0x202832, wall: 0x293541, accent: 0x5e9bb8, cue: 0x85c5dc, options: [0x5798b8, 0x7f9d78, 0xc39a5c, 0x8d9aa6], shape: "cylinder" },
  10: { id: "decision-museum", floor: 0x302d2a, wall: 0x393530, accent: 0xbca16f, cue: 0xe0c68c, options: [0xb69b69, 0x7893a3, 0x8a9a7a, 0x9d9385], shape: "dodecahedron" },
  11: { id: "distractor-corridor", floor: 0x292a30, wall: 0x33343d, accent: 0x9a7eae, cue: 0xc4a5d6, options: [0x8f75a6, 0x7294a8, 0xb18b68, 0x9098a4], shape: "box" },
  12: { id: "uncertainty-lab", floor: 0x202c34, wall: 0x293943, accent: 0x73a9a9, cue: 0xa4d1cc, options: [0x68a6a2, 0x7e9eb9, 0xb29b78, 0x9ba5a9], shape: "octahedron" },
  13: { id: "response-factory", floor: 0x292d30, wall: 0x343b3e, accent: 0xb18b5f, cue: 0xd3ad78, options: [0xb58a5b, 0x6f9c9b, 0x8395ae, 0x9aa2a5], shape: "torus" },
  14: { id: "timing-platform", floor: 0x252c34, wall: 0x303a46, accent: 0x83a8c4, cue: 0xb6d5e8, options: [0x6e9fbd, 0xc39a5f, 0x819d82, 0x9ca7b0], shape: "sphere" },
  15: { id: "inhibition-crossing", floor: 0x292d31, wall: 0x333b40, accent: 0xc35b53, cue: 0xe67a6f, options: [0xc4544c, 0x6c9b78, 0x7d94aa, 0x9ca4a9], shape: "cone" },
  16: { id: "choice-park", floor: 0x253329, wall: 0x2d3d32, accent: 0x85a678, cue: 0xb5ce9e, options: [0x82a878, 0x789ca2, 0xc1a06c, 0x9ba79b], shape: "box" },
  17: { id: "time-garden", floor: 0x292a34, wall: 0x343647, accent: 0xb19ac4, cue: 0xd2b7e5, options: [0x9b83b2, 0x7e9cae, 0xc1a36f, 0x9ba4b1], shape: "cylinder" },
  18: { id: "dual-control", floor: 0x202b34, wall: 0x293944, accent: 0x6fa5b5, cue: 0x9bd4dc, options: [0x5799ad, 0xc49b62, 0x839e7c, 0x9ca8ad], shape: "tetrahedron" },
  19: { id: "rule-switching-hall", floor: 0x292b35, wall: 0x353747, accent: 0x9a89ba, cue: 0xc2b3df, options: [0x8878ad, 0x729eb0, 0xb19a68, 0x9ca3ae], shape: "octahedron" },
  20: { id: "integrated-dome", floor: 0x222b37, wall: 0x2d3948, accent: 0x8daac8, cue: 0xc4d8ec, options: [0x7298bd, 0x9a8db8, 0x88a78c, 0xa5afb9], shape: "dodecahedron" }
});

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.82,
    metalness: options.metalness ?? 0.04,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0
  });
}

function mesh(scene, geometry, mat, position, rotation = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, mat);
  object.position.set(...position);
  object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  scene.add(object);
  return object;
}

function box(scene, mat, size, position, rotation) {
  return mesh(scene, new THREE.BoxGeometry(...size), mat, position, rotation);
}

function cylinder(scene, mat, radiusTop, radiusBottom, height, position, segments = 16) {
  return mesh(scene, new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), mat, position);
}

function sphere(scene, mat, radius, position) {
  return mesh(scene, new THREE.SphereGeometry(radius, 16, 12), mat, position);
}

function cone(scene, mat, radius, height, position) {
  return mesh(scene, new THREE.ConeGeometry(radius, height, 12), mat, position);
}

function torus(scene, mat, radius, tube, position, rotation = [0, 0, 0]) {
  return mesh(scene, new THREE.TorusGeometry(radius, tube, 8, 32), mat, position, rotation);
}

function tagVisual(object, layer) {
  object.userData.visualLayer = layer;
  return object;
}

function architecturalBox(scene, mat, size, position, layer, rotation = [0, 0, 0]) {
  return tagVisual(box(scene, mat, size, position, rotation), layer);
}

function architecturalLight(scene, color, intensity, distance, position) {
  const light = new THREE.PointLight(color, intensity, distance, 2);
  light.position.set(...position);
  light.userData.visualLayer = "accent-light";
  scene.add(light);
  return light;
}

function addBaseArchitecture(scene, theme) {
  const floor = material(theme.floor, { roughness: 0.94 });
  const wall = material(theme.wall, { roughness: 0.88 });
  const trim = material(theme.accent, { roughness: 0.34, metalness: 0.62, emissive: theme.accent, emissiveIntensity: 0.075 });
  const darkTrim = material(0x111923, { roughness: 0.38, metalness: 0.66 });
  const glow = material(theme.accent, { roughness: 0.28, metalness: 0.2, emissive: theme.accent, emissiveIntensity: 0.62 });
  const floorTint = material(theme.accent, { roughness: 0.9, metalness: 0.08, transparent: true, opacity: 0.1 });
  const floorLine = material(0x83919a, { roughness: 0.7, metalness: 0.24, transparent: true, opacity: 0.2 });

  architecturalBox(scene, floor, [18, 0.2, 14], [0, -0.1, 0], "floor-base");
  // A subtle translucent inlay replaces the old solid accent-colored floor slab.
  architecturalBox(scene, floorTint, [10.8, 0.018, 8.8], [0, 0.011, -0.15], "floor-inlay");

  architecturalBox(scene, wall, [18, 4.2, 0.28], [0, 2, -7], "wall-shell");
  architecturalBox(scene, wall, [0.28, 4.2, 14], [-9, 2, 0], "wall-shell");
  architecturalBox(scene, wall, [0.28, 4.2, 14], [9, 2, 0], "wall-shell");
  architecturalBox(scene, wall, [18, 4.2, 0.28], [0, 2, 7], "wall-shell");

  // Deep metallic corner pilasters and continuous light channels.
  for (const x of [-8.55, 8.55]) {
    architecturalBox(scene, darkTrim, [0.24, 3.85, 0.34], [x, 2, -0.1], "wall-pilaster");
    architecturalBox(scene, trim, [0.055, 3.65, 0.38], [x, 2, -0.1], "wall-pilaster");
    for (const z of [-5.8, 5.8]) {
      architecturalBox(scene, darkTrim, [0.3, 3.85, 0.3], [x, 2, z], "wall-pilaster");
      architecturalBox(scene, glow, [0.07, 3.35, 0.34], [x, 2, z], "wall-light-channel");
    }
  }

  // Three framed feature panels on the rear wall, with a dark inset and fine illuminated edges.
  for (const x of [-4.8, 4.8]) {
    architecturalBox(scene, darkTrim, [2.75, 2.48, 0.11], [x, 2.05, -6.79], "wall-panel");
    for (const dx of [-1.29, 1.29]) {
      architecturalBox(scene, trim, [0.045, 2.2, 0.045], [x + dx, 2.05, -6.71], "wall-panel-frame");
    }
    for (const y of [0.96, 3.14]) {
      architecturalBox(scene, trim, [2.62, 0.045, 0.045], [x, y, -6.71], "wall-panel-frame");
    }
  }

  // Side-wall display bays add depth without putting objects in the interaction area.
  for (const side of [-1, 1]) {
    const z = 0;
    architecturalBox(scene, darkTrim, [0.11, 2.35, 2.18], [side * 8.78, 2.02, z], "wall-panel");
    const faceX = side * 8.69;
    for (const dz of [-1.02, 1.02]) {
      architecturalBox(scene, trim, [0.045, 2.12, 0.045], [faceX, 2.02, z + dz], "wall-panel-frame");
    }
    for (const y of [0.98, 3.06]) {
      architecturalBox(scene, trim, [0.045, 0.045, 2.08], [faceX, y, z], "wall-panel-frame");
    }
  }

  // Architectural ceiling rails and a restrained floating light sculpture.
  for (const z of [-6.55, 6.55]) {
    architecturalBox(scene, darkTrim, [17.2, 0.09, 0.2], [0, 4.0, z], "ceiling-rail");
    architecturalBox(scene, glow, [15.8, 0.025, 0.045], [0, 3.94, z + (z < 0 ? 0.12 : -0.12)], "ceiling-light");
  }
  for (const x of [-8.55, 8.55]) {
    architecturalBox(scene, darkTrim, [0.2, 0.09, 12.9], [x, 4.0, 0], "ceiling-rail");
  }
  const ceilingRing = material(theme.accent, { roughness: 0.3, metalness: 0.68, emissive: theme.accent, emissiveIntensity: 0.2 });
  [1.35, 1.78].forEach((radius, index) => {
    const ring = torus(scene, ceilingRing, radius, index ? 0.022 : 0.035, [0, 3.82, -5.35], [Math.PI / 2, 0, 0]);
    tagVisual(ring, "ceiling-sculpture");
    ring.receiveShadow = false;
  });
  for (const x of [-5.6, 5.6]) {
    const downlight = sphere(scene, glow, 0.11, [x, 3.78, -5.95]);
    tagVisual(downlight, "ceiling-light");
    downlight.castShadow = false;
  }

  // Fine floor joints and perimeter inlays create a more crafted, less empty floor.
  for (const x of [-7.8, 7.8]) {
    architecturalBox(scene, trim, [0.035, 0.018, 11.6], [x, 0.018, 0], "floor-inlay");
    architecturalBox(scene, darkTrim, [0.12, 0.02, 11.8], [x + (x < 0 ? 0.09 : -0.09), 0.012, 0], "floor-inlay");
  }
  for (const x of [-5, 5]) {
    architecturalBox(scene, floorLine, [0.014, 0.012, 10.2], [x, 0.012, 0], "floor-joint");
  }
  for (const z of [-5.7, 5.7]) {
    architecturalBox(scene, trim, [15.6, 0.018, 0.035], [0, 0.02, z], "floor-inlay");
  }
  for (const z of [-4, 4]) {
    architecturalBox(scene, floorLine, [12.4, 0.012, 0.014], [0, 0.012, z], "floor-joint");
  }
  const floorRing = material(theme.accent, { roughness: 0.34, metalness: 0.62, emissive: theme.accent, emissiveIntensity: 0.16 });
  [1.35, 1.62].forEach((radius, index) => {
    const ring = torus(scene, floorRing, radius, index ? 0.018 : 0.028, [0, 0.035, -0.15], [Math.PI / 2, 0, 0]);
    tagVisual(ring, "floor-medallion");
    ring.receiveShadow = false;
  });

  // Soft colored side fill improves material separation while keeping the central play area clear.
  architecturalLight(scene, theme.accent, 2.6, 10, [-7.1, 3.05, 0]);
  architecturalLight(scene, theme.accent, 2.6, 10, [7.1, 3.05, 0]);
  const atmosphere = new THREE.PointLight(theme.accent, 10, 20, 2);
  atmosphere.position.set(0, 3.25, -2.8);
  atmosphere.userData.visualLayer = "ambient-light";
  scene.add(atmosphere);
  const fill = new THREE.PointLight(0xc8d7e8, 4.5, 15, 2);
  fill.position.set(0, 2.9, 4.5);
  fill.userData.visualLayer = "ambient-light";
  scene.add(fill);
  return { floor, wall, trim };
}

function addSignalRoom(scene, m) {
  const signalLamps = [];
  // A recognizable miniature street crossing: asphalt, curbs, lane guides and zebra crossing.
  const asphalt = material(0x252a2d, { roughness: 0.98 });
  const curb = material(0x777a76, { roughness: 0.9 });
  const roadMark = material(0xd7d4c8, { roughness: 0.86 });
  box(scene, asphalt, [5.8, 0.045, 12.2], [0, 0.055, 0.1]);
  for (const x of [-3.05, 3.05]) {
    box(scene, curb, [0.22, 0.18, 12.4], [x, 0.12, 0.1]);
    box(scene, roadMark, [0.055, 0.018, 11.6], [x * 0.82, 0.091, 0.1]);
  }
  for (let z = -4.7; z <= 4.5; z += 1.9) {
    box(scene, roadMark, [0.12, 0.018, 0.92], [0, 0.092, z]);
  }
  for (let i = -4; i <= 4; i += 1) {
    box(scene, roadMark, [0.48, 0.025, 1.45], [i * 0.63, 0.105, 3.15]);
  }
  // Two full traffic-light assemblies with deep hoods and three distinct lenses.
  const pole = material(0x343a3d, { roughness: 0.48, metalness: 0.52 });
  const housing = material(0x171d20, { roughness: 0.42, metalness: 0.28 });
  const lensColors = [0xb6534d, 0xb69a5e, 0x668d70];
  const lensGlow = [0x642c29, 0x5d4d2e, 0x2e4c3b];
  for (const x of [-4.05, 4.05]) {
    cylinder(scene, pole, 0.095, 0.14, 3.55, [x, 1.82, -4.55], 20);
    box(scene, housing, [0.72, 1.92, 0.52], [x, 2.72, -4.45]);
    for (let i = 0; i < 3; i += 1) {
      const y = 3.28 - i * 0.56;
      const hood = cylinder(scene, housing, 0.2, 0.2, 0.14, [x, y, -4.12], 24);
      hood.rotation.x = Math.PI / 2;
      const lamp = sphere(scene, material(lensColors[i], { emissive: lensGlow[i], emissiveIntensity: 0.025, roughness: 0.28 }), 0.155, [x, y, -4.08]);
      signalLamps.push(lamp);
    }
    box(scene, pole, [1.15, 0.12, 0.62], [x, 0.22, -4.45]);
  }
  // Keep the crossing vehicle behind the response station. The previous
  // foreground placement overlapped and visually hid the right response pad
  // on portrait phone screens.
  const carBody = material(0x586b70, { roughness: 0.46, metalness: 0.28 });
  const glass = material(0x9aa8a6, { roughness: 0.24, metalness: 0.12 });
  box(scene, carBody, [1.55, 0.48, 2.15], [1.9, 0.43, -6.2]);
  box(scene, glass, [1.28, 0.42, 1.02], [1.9, 0.83, -6.28]);
  for (const x of [1.23, 2.57]) for (const z of [-6.87, -5.53]) {
    const wheel = cylinder(scene, material(0x17191b, { roughness: 0.94 }), 0.27, 0.27, 0.16, [x, 0.28, z], 18);
    wheel.rotation.z = Math.PI / 2;
  }
  return { signalLamps };
}

function addLibrary(scene, m) {
  const shelf = material(0x5b4636);
  const books = [0x9b654d, 0x6c8797, 0x8c9c72, 0xb29a67];
  for (const x of [-7.7, 7.7]) {
    box(scene, shelf, [0.5, 3.3, 5.4], [x, 1.7, -2.6]);
    for (const y of [0.65, 1.55, 2.45]) {
      box(scene, m.trim, [0.62, 0.08, 5.5], [x, y, -2.6]);
      for (let i = 0; i < 7; i += 1) box(scene, material(books[(i + Math.round(y * 10)) % books.length]), [0.28, 0.55 + (i % 2) * 0.12, 0.42], [x - 0.03, y + 0.34, -4.7 + i * 0.68]);
    }
  }
}

function addMemoryGallery(scene, m) {
  const colors = [0x4d9fd2, 0xd58d55, 0x83a96e, 0x9b83b5];
  for (let i = 0; i < 4; i += 1) {
    const x = i % 2 ? 7.1 : -7.1, z = i < 2 ? -4.6 : 2.8;
    cylinder(scene, m.trim, 0.55, 0.72, 0.6, [x, 0.35, z]);
    const block = mesh(scene, new THREE.BoxGeometry(0.7, 0.7, 0.7), material(colors[i], { metalness: 0.2, emissive: colors[i], emissiveIntensity: 0.16 }), [x, 1.3, z]);
    block.rotation.set(0.2 * i, 0.4 * i, 0.15 * i);
  }
  for (let i = 0; i < 6; i += 1) torus(scene, material(m.accent, { metalness: 0.5 }), 0.45 + i * 0.13, 0.025, [0, 3.55, -5.7], [Math.PI / 2, 0, i * 0.2]);
}

function addMaze(scene, m) {
  const barrier = material(0x586b61, { roughness: 0.9 });
  for (const [x, z, width, depth] of [[-6.7, -2.5, 0.35, 5.2], [6.7, 1.8, 0.35, 5.4], [-4.3, 4.4, 4.4, 0.35], [4.1, -4.5, 4.8, 0.35]]) {
    box(scene, barrier, [width, 0.85, depth], [x, 0.42, z]);
  }
  for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) box(scene, m.trim, [0.07, 0.02, 6], [x, 0.04, -0.1]);
}

function addArchive(scene, m) {
  const cabinet = material(0x66513d, { roughness: 0.86 });
  for (const x of [-7.6, 7.6]) {
    for (let i = 0; i < 3; i += 1) {
      box(scene, cabinet, [0.75, 2.8, 1.45], [x, 1.4, -4.4 + i * 2.2]);
      for (let y = 0; y < 3; y += 1) box(scene, m.trim, [0.06, 0.08, 0.18], [x + (x < 0 ? 0.42 : -0.42), 0.75 + y * 0.75, -4.4 + i * 2.2]);
    }
  }
  box(scene, cabinet, [3.8, 0.16, 1.25], [0, 0.85, -5.35]);
  for (let i = 0; i < 5; i += 1) box(scene, material(0xb69a70), [0.45, 0.08, 0.55], [-1.4 + i * 0.7, 1.0, -5.25]);
}

function addObservatory(scene, m) {
  torus(scene, m.trim, 2.4, 0.12, [0, 2.5, -6.35]);
  torus(scene, material(0x7186a1, { metalness: 0.5 }), 1.65, 0.045, [0, 2.5, -6.15]);
  for (let i = 0; i < 12; i += 1) {
    const angle = i * Math.PI / 6;
    sphere(scene, material(0x9cb8d1, { emissive: 0x3c5872, emissiveIntensity: 0.28 }), 0.1, [Math.cos(angle) * 3.3, 2.5 + Math.sin(angle) * 1.1, -6.2]);
  }
  for (const x of [-7.4, 7.4]) cylinder(scene, m.trim, 0.18, 0.28, 3.7, [x, 1.85, -4.2]);
}

function addCafe(scene, m) {
  const wood = material(0x75543f);
  for (const x of [-6.6, 6.6]) {
    cylinder(scene, wood, 0.8, 0.8, 0.16, [x, 0.9, -3.4], 24);
    cylinder(scene, wood, 0.12, 0.18, 0.85, [x, 0.42, -3.4]);
    for (const z of [-4.5, -2.3]) {
      box(scene, m.trim, [0.75, 0.85, 0.12], [x, 0.55, z]);
      box(scene, wood, [0.8, 0.12, 0.75], [x, 1.0, z]);
    }
  }
  for (const x of [-7.8, 7.8]) box(scene, m.trim, [0.12, 2.8, 4.5], [x, 1.4, 0.5]);
}

function addGarden(scene, m) {
  for (const x of [-7.4, 7.4]) for (const z of [-4.8, -1.5, 2.2, 4.8]) {
    box(scene, material(0x5c5544), [1.1, 0.35, 1.1], [x, 0.18, z]);
    cylinder(scene, material(0x5c7658), 0.38, 0.52, 0.7, [x, 0.65, z]);
    cone(scene, material(0x71936d), 0.65, 1.5, [x, 1.55, z]);
    sphere(scene, material(0x9dbb87), 0.32, [x - 0.28, 2.2, z]);
  }
  for (let i = -3; i <= 3; i += 1) box(scene, m.trim, [0.9, 0.025, 0.55], [i * 1.1, 0.04, 4.4 - Math.abs(i) * 0.35]);
}

function addControlRoom(scene, m) {
  const screen = material(0x142a37, { metalness: 0.3, emissive: 0x16465b, emissiveIntensity: 0.5 });
  for (const x of [-6.6, -4.2, 4.2, 6.6]) {
    box(scene, m.trim, [1.5, 1.5, 0.25], [x, 2.2, -6.55]);
    box(scene, screen, [1.25, 1.0, 0.08], [x, 2.25, -6.38]);
    for (let i = 0; i < 3; i += 1) box(scene, material([0x4e9eaf, 0x8fae7a, 0xb58d5d][i]), [0.12, 0.1 + i * 0.12, 0.03], [x - 0.35 + i * 0.32, 1.8, -6.3]);
  }
  box(scene, m.trim, [5.8, 0.22, 1.1], [0, 0.95, -5.5]);
}

function addMuseum(scene, m) {
  for (const x of [-7.2, -4.8, 4.8, 7.2]) {
    box(scene, m.trim, [1.1, 0.5, 1.1], [x, 0.25, -4.5]);
    cylinder(scene, material(0x8e8a7b), 0.28, 0.38, 1.8, [x, 1.35, -4.5]);
    sphere(scene, material(0xb4a17d), 0.32, [x, 2.45, -4.5]);
  }
  for (const x of [-6, 0, 6]) box(scene, m.trim, [2.4, 1.7, 0.12], [x, 2.5, -6.75]);
}

function addDistractorHall(scene, m) {
  for (const x of [-7.4, -5.8, 5.8, 7.4]) {
    box(scene, m.trim, [0.22, 3.2, 0.22], [x, 1.6, -3.8]);
    box(scene, material(0x5a4c6a), [0.9, 1.25, 0.12], [x, 2.65, -3.65]);
    torus(scene, material(0xa58db9, { emissive: 0x453153, emissiveIntensity: 0.2 }), 0.32, 0.06, [x, 2.7, -3.52]);
  }
  for (const x of [-7, 7]) for (let z = -1; z <= 3; z += 2) box(scene, m.trim, [0.08, 2.4, 0.08], [x, 1.2, z]);
}

function addUncertaintyLab(scene, m) {
  const glass = material(0x78a9ad, { transparent: true, opacity: 0.28, metalness: 0.15 });
  for (const x of [-7.4, -5.7, 5.7, 7.4]) {
    box(scene, glass, [0.12, 2.8, 1.45], [x, 1.5, -3.7]);
    for (let i = 0; i < 3; i += 1) box(scene, m.trim, [0.05, 0.05, 0.28], [x + (x < 0 ? 0.1 : -0.1), 0.9 + i * 0.55, -4.0 + i * 0.45]);
  }
  torus(scene, m.trim, 1.8, 0.06, [0, 3.2, -6.6]);
}

function addFactory(scene, m) {
  for (const x of [-6.7, 6.7]) {
    box(scene, m.trim, [1.4, 0.5, 6.2], [x, 0.55, -1.7]);
    for (let z = -4.2; z <= 1.2; z += 0.7) cylinder(scene, material(0x87939b, { metalness: 0.55 }), 0.18, 0.18, 1.3, [x, 0.9, z], 12).rotation.z = Math.PI / 2;
    for (const y of [1.4, 2.0]) box(scene, material(0x7d8b8f), [1.6, 0.08, 0.08], [x, y, -1.7]);
  }
}

function addPlatform(scene, m) {
  box(scene, material(0x444c54), [14, 0.38, 2.2], [0, 0.1, -5.4]);
  for (let x = -6.5; x <= 6.5; x += 1.0) box(scene, m.trim, [0.55, 0.035, 0.1], [x, 0.31, -4.25]);
  for (const x of [-7.6, 7.6]) {
    cylinder(scene, m.trim, 0.08, 0.1, 3.1, [x, 1.55, -4.8]);
    box(scene, material(0x344c61), [1.6, 0.8, 0.16], [x, 2.7, -4.7]);
  }
  torus(scene, m.trim, 0.48, 0.08, [0, 3.0, -6.65]);
}

function addCrossing(scene, m) {
  for (let i = -5; i <= 5; i += 1) box(scene, material(0xd9dce0), [0.52, 0.025, 2.8], [i * 0.9, 0.035, 4.5]);
  for (const x of [-7.1, 7.1]) {
    cylinder(scene, m.trim, 0.1, 0.14, 2.8, [x, 1.4, -4.6]);
    for (let i = 0; i < 3; i += 1) sphere(scene, material([0xc6534b, 0xd5b45e, 0x75a17b][i], { emissive: [0x8f2823, 0x786124, 0x2b5838][i], emissiveIntensity: 0.28 }), 0.19, [x, 2.2 - i * 0.5, -4.4]);
  }
}

function addPark(scene, m) {
  for (const x of [-7.5, 7.5]) for (const z of [-4.5, -1, 2.5]) {
    cylinder(scene, material(0x70543a), 0.18, 0.28, 1.8, [x, 0.9, z]);
    sphere(scene, material(0x527b59), 0.9, [x, 2.2, z]);
    sphere(scene, material(0x648d64), 0.65, [x + 0.42, 2.45, z + 0.1]);
  }
  for (const x of [-5.8, 5.8]) {
    box(scene, material(0x755840), [2.2, 0.14, 0.55], [x, 0.75, 3.5]);
    for (const dx of [-0.8, 0.8]) box(scene, m.trim, [0.12, 0.75, 0.12], [x + dx, 0.38, 3.5]);
  }
}

function addTimeGarden(scene, m) {
  for (const x of [-7.2, 7.2]) {
    torus(scene, m.trim, 0.9, 0.12, [x, 2.5, -5.8]);
    cylinder(scene, material(0x514b60), 0.08, 0.12, 1.4, [x, 1.25, -5.8]);
    cone(scene, material(0x9c8aa9), 0.48, 1.1, [x, 0.85, -3.5]);
    sphere(scene, material(0xb9a7c7), 0.12, [x, 1.8, -3.5]);
  }
  for (const x of [-4, 0, 4]) box(scene, m.trim, [0.08, 2.8, 0.08], [x, 1.4, -6.7]);
}

function addDualControl(scene, m) {
  for (const x of [-6.2, 6.2]) {
    box(scene, m.trim, [2.7, 1.0, 1.0], [x, 0.65, -4.7]);
    for (let i = 0; i < 3; i += 1) {
      box(scene, material([0x5e9eb0, 0xc49b62, 0x839e7c][i], { emissive: [0x1e4b58, 0x5a3f19, 0x314b2b][i], emissiveIntensity: 0.22 }), [0.55, 0.42, 0.08], [x - 0.75 + i * 0.75, 1.35, -4.12]);
    }
    torus(scene, m.trim, 0.38, 0.05, [x, 2.6, -5.8]);
  }
}

function addSwitchHall(scene, m) {
  box(scene, material(0x4d425f), [0.12, 3.6, 6.0], [-0.2, 1.8, -3.4]);
  for (const x of [-6.8, 6.8]) {
    box(scene, m.trim, [1.8, 3.2, 0.18], [x, 1.6, -5.8]);
    box(scene, material(x < 0 ? 0x776a9c : 0x6a9aaa, { emissive: x < 0 ? 0x312344 : 0x25424b, emissiveIntensity: 0.25 }), [1.3, 2.4, 0.08], [x, 1.8, -5.68]);
    for (const y of [0.55, 3.0]) box(scene, m.trim, [2.0, 0.12, 0.22], [x, y, -5.6]);
  }
  for (const x of [-3.5, 3.5]) torus(scene, m.trim, 0.72, 0.08, [x, 2.0, -5.7]);
}

function addIntegratedDome(scene, m) {
  for (let i = 0; i < 8; i += 1) {
    const angle = i * Math.PI / 4;
    const x = Math.cos(angle) * 7.1, z = -2.5 + Math.sin(angle) * 3.5;
    cylinder(scene, m.trim, 0.16, 0.24, 3.5, [x, 1.75, z]);
    sphere(scene, material(0x9db7d0, { emissive: 0x405a78, emissiveIntensity: 0.22 }), 0.24, [x, 3.65, z]);
  }
  torus(scene, m.trim, 3.1, 0.09, [0, 3.65, -5.5]);
  torus(scene, material(0x7897b8, { metalness: 0.6 }), 2.35, 0.05, [0, 3.65, -5.35]);
}

const BUILDERS = {
  1: addSignalRoom, 2: addLibrary, 3: addMemoryGallery, 4: addMaze, 5: addArchive,
  6: addObservatory, 7: addCafe, 8: addGarden, 9: addControlRoom, 10: addMuseum,
  11: addDistractorHall, 12: addUncertaintyLab, 13: addFactory, 14: addPlatform,
  15: addCrossing, 16: addPark, 17: addTimeGarden, 18: addDualControl,
  19: addSwitchHall, 20: addIntegratedDome
};

export function createAssessmentRoomEnvironment(scene, roomNumber) {
  const theme = ROOM_ENVIRONMENT_THEMES[Number(roomNumber)];
  if (!theme) throw new Error(`Unsupported assessment room environment: ${roomNumber}`);
  const materials = addBaseArchitecture(scene, theme);
  const roomVisuals = BUILDERS[Number(roomNumber)](scene, { ...materials, ...theme }) || {};
  return { ...theme, ...roomVisuals };
}

function createShape(shape, size) {
  if (shape === "cylinder") return new THREE.CylinderGeometry(size * 0.72, size * 0.72, size * 1.35, 32);
  if (shape === "torus") return new THREE.TorusGeometry(size * 0.72, size * 0.2, 16, 48);
  if (shape === "tetrahedron") return new THREE.TetrahedronGeometry(size);
  if (shape === "octahedron") return new THREE.OctahedronGeometry(size);
  if (shape === "dodecahedron") return new THREE.DodecahedronGeometry(size);
  if (shape === "cone") return new THREE.ConeGeometry(size * 0.72, size * 1.4, 24);
  if (shape === "sphere") return new THREE.SphereGeometry(size, 32, 24);
  return new RoundedBoxGeometry(size * 1.45, size * 1.45, size * 0.5, 3, size * 0.08);
}

export function createAssessmentCueGeometry(roomNumber, size = 0.48) {
  const theme = ROOM_ENVIRONMENT_THEMES[Number(roomNumber)];
  if (!theme) throw new Error(`Unsupported assessment room cue: ${roomNumber}`);
  return createShape(theme.shape, size);
}

export function createAssessmentOptionGeometry(roomNumber, size = 0.82) {
  const theme = ROOM_ENVIRONMENT_THEMES[Number(roomNumber)];
  if (!theme) throw new Error(`Unsupported assessment room option: ${roomNumber}`);
  return createShape(theme.shape, size);
}
