// Small soft effects: glows, the dust puff on landing, sparkles, and the dust motes in the light.
// None of them change the game; they only make it feel alive.

import * as THREE from 'three';

let softTexture = null;

// A white dot that fades to clear at its edge. Every glow and particle uses it.
export function getSoftTexture() {
  if (softTexture) return softTexture;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  softTexture = new THREE.CanvasTexture(canvas);
  softTexture.colorSpace = THREE.SRGBColorSpace;
  return softTexture;
}

// A soft round glow that always faces the camera. "Additive" means it only brightens.
export function createGlow(color, size, opacity = 1) {
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getSoftTexture(),
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: false,
  }));
  glow.scale.setScalar(size);
  glow.userData.isEffect = true; // the ?debug boxes skip it
  return glow;
}

// Dust puffs and sparkles. Each particle is a little sprite that flies, grows and fades.
export function createParticles() {
  const root = new THREE.Group();
  const particles = [];

  function add({ x, y, z = 0.3, vx, vy, life, size0, size1, opacity, color, additive, drag = 0 }) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: getSoftTexture(),
      color,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false,
      fog: false,
    }));
    sprite.position.set(x, y, z);
    sprite.userData.isEffect = true;
    root.add(sprite);
    particles.push({ sprite, vx, vy, life, age: 0, size0, size1, opacity, drag });
  }

  return {
    root,

    // A soft puff of dust at a point on the floor, spreading left and right.
    puff(x, y) {
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        add({
          x: x + side * 0.15, y: y + 0.05,
          vx: side * (0.7 + Math.random() * 0.8), vy: 0.2 + Math.random() * 0.4,
          life: 420 + Math.random() * 150, size0: 0.18, size1: 0.45,
          opacity: 0.55, color: '#efe2c6', drag: 4,
        });
      }
    },

    // Little warm stars bursting outwards, for picking up the item and for the awakening.
    sparkle(x, y, count = 10) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 1.5 + Math.random() * 1.5;
        add({
          x, y, z: 0.6,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 500 + Math.random() * 250, size0: 0.22, size1: 0.05,
          opacity: 1, color: '#ffd77a', additive: true, drag: 3,
        });
      }
    },

    update(ms) {
      const seconds = ms / 1000;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += ms;
        const t = p.age / p.life;
        if (t >= 1) {
          root.remove(p.sprite);
          p.sprite.material.dispose();
          particles.splice(i, 1);
          continue;
        }
        const slow = Math.exp(-p.drag * seconds);
        p.vx *= slow;
        p.vy *= slow;
        p.sprite.position.x += p.vx * seconds;
        p.sprite.position.y += p.vy * seconds;
        p.sprite.scale.setScalar(THREE.MathUtils.lerp(p.size0, p.size1, t));
        p.sprite.material.opacity = p.opacity * (1 - t) * (1 - t);
      }
    },

    clear() {
      for (const p of particles) {
        root.remove(p.sprite);
        p.sprite.material.dispose();
      }
      particles.length = 0;
    },
  };
}

// Up to 40 slow dust motes drifting inside a box (the window light). They stay behind the level,
// so they never cover the Worm.
export function createDustMotes({ minX, maxX, minY, maxY, minZ, maxZ }, count = 36) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const motes = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: THREE.MathUtils.randFloat(minX, maxX),
      y: THREE.MathUtils.randFloat(minY, maxY),
      z: THREE.MathUtils.randFloat(minZ, maxZ),
      speed: THREE.MathUtils.randFloat(0.05, 0.18), // tiles per second, drifting down
      phase: Math.random() * Math.PI * 2,
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    map: getSoftTexture(),
    size: 0.12,
    vertexColors: true, // darker colour = fainter mote, because they are added on top
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: false,
  }));
  points.frustumCulled = false;
  points.userData.isEffect = true;

  const warm = new THREE.Color('#ffe2a8');
  return {
    root: points,
    update(ms, now) {
      const seconds = ms / 1000;
      motes.forEach((mote, i) => {
        mote.y -= mote.speed * seconds;
        if (mote.y < minY) mote.y = maxY; // back to the top
        const sway = Math.sin(now / 2200 + mote.phase) * 0.25;
        positions.set([mote.x + sway, mote.y, mote.z], i * 3);
        const twinkle = 0.35 + 0.3 * Math.sin(now / 900 + mote.phase * 3);
        colors.set([warm.r * twinkle, warm.g * twinkle, warm.b * twinkle], i * 3);
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
  };
}
