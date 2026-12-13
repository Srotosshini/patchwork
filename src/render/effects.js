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
// The bunting's colours, for confetti.
const CONFETTI = ['#e8a0a0', '#f2d27c', '#9cc59a', '#8fb5d9', '#c9a3d6', '#f0b98a'];

export function createParticles() {
  const root = new THREE.Group();
  const particles = [];

  // gravity pulls it down (tiles per second per second); spin turns it (turns per second).
  // A "scrap" is a flat piece of cloth instead of a soft blob.
  function add({ x, y, z = 0.3, vx, vy, life, size0, size1, opacity, color, additive, drag = 0,
    gravity = 0, spin = 0, scrap = false, steady = false }) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: scrap ? null : getSoftTexture(),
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
    sprite.material.rotation = Math.random() * Math.PI;
    particles.push({ sprite, vx, vy, life, age: 0, size0, size1, opacity, drag, gravity, spin, scrap, steady });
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

    // Scraps of cloth thrown up and fluttering down, for a friend waking up.
    confetti(x, y, count = 40) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI / 2 + (Math.random() - 0.5) * 2.2; // mostly upwards
        const speed = 4 + Math.random() * 4;
        add({
          x, y, z: 0.8 + Math.random() * 0.4,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 1600 + Math.random() * 900, size0: 0.16 + Math.random() * 0.08, size1: 0.12,
          opacity: 1, color: CONFETTI[i % CONFETTI.length], drag: 2.2, gravity: 9,
          spin: (Math.random() - 0.5) * 6, scrap: true,
        });
      }
    },

    // One tiny glint left behind, for the trail of a carried item.
    glint(x, y) {
      add({
        x: x + (Math.random() - 0.5) * 0.25, y: y + (Math.random() - 0.5) * 0.2, z: 0.3,
        vx: 0, vy: -0.2, life: 750, size0: 0.26, size1: 0.06,
        opacity: 0.95, color: '#f7c14f', steady: true,
      });
    },

    // A spark drifting up from the Creation Spot, calling the Worm over.
    rise(x, y) {
      add({
        x: x + (Math.random() - 0.5) * 0.7, y, z: 0.45,
        vx: (Math.random() - 0.5) * 0.2, vy: 0.9 + Math.random() * 0.5,
        life: 1300 + Math.random() * 500, size0: 0.24, size1: 0.08,
        opacity: 0.95, color: '#f5b941', steady: true,
      });
    },

    // Dust scraped up behind a pushed crate. "side" is -1 or 1: which way the dust goes.
    scrape(x, y, side) {
      for (let i = 0; i < 3; i++) {
        add({
          x: x + side * 0.4, y: y + 0.05,
          vx: side * (0.4 + Math.random() * 0.6), vy: 0.15 + Math.random() * 0.3,
          life: 380 + Math.random() * 120, size0: 0.12, size1: 0.32,
          opacity: 0.45, color: '#efe2c6', drag: 4,
        });
      }
    },

    // Bits of leaf and thread flying off, when the Worm gets tangled in thorns.
    tangle(x, y) {
      for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 2.5;
        add({
          x, y, z: 0.7,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed + 1.5,
          life: 700 + Math.random() * 400, size0: 0.12, size1: 0.06,
          opacity: 1, color: i % 3 === 0 ? '#d98a8a' : '#7f9a5c', drag: 2, gravity: 8,
          spin: (Math.random() - 0.5) * 8, scrap: true,
        });
      }
    },

    // A cool shimmer that gathers in, for undo.
    rewind(x, y) {
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        add({
          x: x + Math.cos(angle) * 0.9, y: y + Math.sin(angle) * 0.9, z: 0.6,
          vx: -Math.cos(angle) * 2.2, vy: -Math.sin(angle) * 2.2,
          life: 380, size0: 0.08, size1: 0.2,
          opacity: 0.8, color: '#cfe3ff', additive: true, drag: 1,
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
        p.vy = p.vy * slow - p.gravity * seconds;
        if (p.spin) p.sprite.material.rotation += p.spin * Math.PI * 2 * seconds;
        p.sprite.position.x += p.vx * seconds;
        p.sprite.position.y += p.vy * seconds;
        const size = THREE.MathUtils.lerp(p.size0, p.size1, t);
        // A scrap flutters: it looks thinner as it turns over.
        if (p.scrap) p.sprite.scale.set(size, size * (0.35 + 0.65 * Math.abs(Math.sin(p.age / 90))), 1);
        else p.sprite.scale.setScalar(size);
        // Scraps stay solid until near the end, steady things until halfway; the rest fade all the way.
        if (p.scrap) p.sprite.material.opacity = p.opacity * Math.min(1, (1 - t) * 4);
        else if (p.steady) p.sprite.material.opacity = p.opacity * Math.min(1, (1 - t) * 2);
        else p.sprite.material.opacity = p.opacity * (1 - t) * (1 - t);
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

// Little "z"s floating up from someone who's asleep.
let zTexture = null;

export function createDreams() {
  if (!zTexture) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const context = canvas.getContext('2d');
    context.font = '64px "Patrick Hand", cursive';
    context.textAlign = 'center';
    context.lineJoin = 'round';
    context.lineWidth = 10;
    context.strokeStyle = '#6f86a0';
    context.strokeText('z', 32, 46);
    context.fillStyle = '#fffaf0';
    context.fillText('z', 32, 46);
    zTexture = new THREE.CanvasTexture(canvas);
    zTexture.colorSpace = THREE.SRGBColorSpace;
  }
  const root = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    root.add(new THREE.Sprite(new THREE.SpriteMaterial({
      map: zTexture, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    })));
  }
  return {
    root,
    // (x, y) is the tile of whoever is dreaming.
    update(now, x, y) {
      root.children.forEach((z, i) => {
        const t = (now / 3600 + i / 3) % 1;
        z.position.set(x + 0.4 + 0.35 * t + 0.07 * Math.sin(t * 9), y + 0.45 + 0.85 * t, 0.7);
        z.scale.setScalar(0.16 + 0.22 * t);
        z.material.opacity = 0.9 * Math.sin(Math.PI * t);
      });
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
