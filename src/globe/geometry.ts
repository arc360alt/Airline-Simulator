import * as THREE from 'three';
import { greatCircle } from '../game/geo';
import { distanceKm } from '../game/economy';
import type { Livery, TailArt } from '../game/types';
import { DEFAULT_LIVERY, drawTailArt, liveryColours } from '../ui/livery';

const D2R = Math.PI / 180;

/** Matches three.js SphereGeometry UVs, so an equirectangular texture lines up. */
export function latLonToVec3(lat: number, lon: number, r = 1): THREE.Vector3 {
  const phi = (90 - lat) * D2R;
  const theta = (lon + 180) * D2R;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

export function arcHeight(from: string, to: string): number {
  return 0.015 + Math.min(1, distanceKm(from, to) / 15000) * 0.16;
}

/** Point on a lifted great-circle arc between two airports. */
export function arcPoint(from: string, to: string, t: number, height = arcHeight(from, to)): THREE.Vector3 {
  const { lat, lon } = greatCircle(from, to, t);
  return latLonToVec3(lat, lon, 1.004 + Math.sin(Math.PI * t) * height);
}

const artTextures = new Map<string, THREE.CanvasTexture>();
function tailArtTexture(art: TailArt, colour: string, code: string): THREE.CanvasTexture {
  const key = `${art}|${colour}|${code}`;
  let tex = artTextures.get(key);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    drawTailArt(canvas.getContext('2d')!, 64, art, colour, code);
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    artTextures.set(key, tex);
  }
  return tex;
}

/** A partial tube wrapped around the fuselage, used for paint stripes. */
function band(color: string, start: number, length: number, z = 0, len = 0.026, r = 0.00472): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, len, 16, 1, true, start, length),
    new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }),
  );
  m.rotation.x = Math.PI / 2;
  m.position.z = z;
  return m;
}

/**
 * A cute low-poly airliner, nose pointing toward +Z, painted in the airline's
 * livery: main colour, stripe colour, paint scheme and tail art.
 */
export function buildPlaneMesh(color: string, livery: Livery = DEFAULT_LIVERY, code = '', opts: { halo?: boolean } = {}): THREE.Group {
  const c = liveryColours(color, livery);
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color: c.body });
  const wingMat = new THREE.MeshLambertMaterial({ color: c.wing });
  const finMat = new THREE.MeshLambertMaterial({ color: c.fin });
  const glass = new THREE.MeshBasicMaterial({ color: '#1d1a2f' });

  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.026, 4, 8), body);
  fuselage.rotation.x = Math.PI / 2;
  g.add(fuselage);

  // paint scheme (cylinder theta: 0 = belly, PI/2 = right side, PI = roof)
  if (livery.pattern === 'cheatline') {
    g.add(band(c.band, 1.67, 0.42), band(c.band, 4.19, 0.42));
    g.add(band(livery.secondary, 1.38, 0.18), band(livery.secondary, 4.72, 0.18));
  } else if (livery.pattern === 'bellyband') {
    g.add(band(c.band, -Math.PI / 2 - 0.25, Math.PI + 0.5));
  } else if (livery.pattern === 'split') {
    g.add(band(c.band, 0, Math.PI * 2, -0.0075, 0.012));
    g.add(band(livery.secondary, 0, Math.PI * 2, -0.0008, 0.0016));
  }

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.003, 8, 6), glass);
  cockpit.position.set(0, 0.0022, 0.014);
  cockpit.scale.set(1, 0.6, 1.4);
  g.add(cockpit);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.006);
  wingShape.lineTo(0.021, -0.004);
  wingShape.lineTo(0.021, -0.008);
  wingShape.lineTo(0, -0.004);
  wingShape.lineTo(-0.021, -0.008);
  wingShape.lineTo(-0.021, -0.004);
  wingShape.closePath();
  const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.0012, bevelEnabled: false }), wingMat);
  wing.rotation.x = -Math.PI / 2;
  wing.position.set(0, -0.0008, 0.002);
  g.add(wing);

  // engines in the stripe colour
  const engineMat = new THREE.MeshLambertMaterial({ color: c.engine });
  for (const x of [-0.008, 0.008]) {
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.006, 10), engineMat);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(x, -0.0028, 0.004);
    g.add(eng);
  }

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.002);
  tailShape.lineTo(0.008, -0.003);
  tailShape.lineTo(0.008, -0.005);
  tailShape.lineTo(-0.008, -0.005);
  tailShape.lineTo(-0.008, -0.003);
  tailShape.closePath();
  const tail = new THREE.Mesh(new THREE.ExtrudeGeometry(tailShape, { depth: 0.001, bevelEnabled: false }), finMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0, -0.012);
  g.add(tail);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.0009, 0.008, 0.006), finMat);
  fin.position.set(0, 0.0045, -0.015);
  fin.rotation.x = -0.35;
  g.add(fin);

  if (livery.tailArt !== 'none') {
    const artMat = new THREE.MeshBasicMaterial({ map: tailArtTexture(livery.tailArt, c.art, code), transparent: true, alphaTest: 0.3, depthWrite: false });
    for (const side of [1, -1]) {
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.0058, 0.0058), artMat);
      art.position.x = side * 0.00048;
      art.rotation.y = side * Math.PI / 2;
      fin.add(art);
    }
  }

  if (opts.halo !== false) {
    // little glowing halo so planes read at a distance
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.022, 0.0245, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.name = 'halo';
    g.add(halo);
  }

  g.scale.setScalar(1.3);
  return g;
}

export const atmosphereVertex = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Rendered on the back faces of a slightly larger sphere: glows strongest at the rim of the Earth. */
export const atmosphereFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec3 vNormal;
  void main() {
    float i = pow(clamp(0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.5), 4.0);
    gl_FragColor = vec4(uColor, clamp(i * uStrength, 0.0, 1.0));
  }
`;
