import * as THREE from 'three';

export interface ProceduralTexturePack {
  mudWall: THREE.CanvasTexture;
  tribalWall: THREE.CanvasTexture;
  khapraRoof: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  sirpurBrick: THREE.CanvasTexture;
  salBark: THREE.CanvasTexture;
  roadDirt: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  waterfallSheet: THREE.CanvasTexture;
  waterRipple: THREE.CanvasTexture;
  terrainDetail: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTex(tex: THREE.CanvasTexture, aniso: number, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, aniso));
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const list: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    list.push(t);
    return t;
  };

  // 1. Limewash Mud Wall (Chhattisgarhi lipai with ochre dado band)
  const [mwC, mw] = makeCanvas(512, 512);
  mw.fillStyle = '#e5d4b6';
  mw.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const a = 0.03 + Math.random() * 0.06;
    mw.fillStyle = Math.random() > 0.5 ? `rgba(175,142,102,${a})` : `rgba(255,248,232,${a})`;
    mw.fillRect(x, y, 2 + Math.random() * 6, 2 + Math.random() * 5);
  }
  // Ochre lower band (geru / red clay)
  const bandGrad = mw.createLinearGradient(0, 385, 0, 512);
  bandGrad.addColorStop(0, '#9a4f31');
  bandGrad.addColorStop(1, '#7c3c22');
  mw.fillStyle = bandGrad;
  mw.fillRect(0, 385, 512, 127);
  mw.fillStyle = '#f2e6d0';
  mw.fillRect(0, 378, 512, 7);
  const mudWall = track(configureTex(new THREE.CanvasTexture(mwC), aniso, 1, 1, true));

  // 2. Bastar Tribal Painted Wall (terracotta & white geometric folk motifs)
  const [twC, tw] = makeCanvas(512, 512);
  tw.fillStyle = '#9c5234';
  tw.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    tw.fillStyle = `rgba(60,26,14,${Math.random() * 0.08})`;
    tw.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
  }
  tw.fillStyle = '#efe5d2';
  tw.fillRect(0, 120, 512, 8);
  tw.fillRect(0, 360, 512, 8);
  tw.strokeStyle = '#efe5d2';
  tw.lineWidth = 4;
  for (let x = 0; x < 512; x += 64) {
    tw.beginPath();
    tw.moveTo(x + 8, 280);
    tw.lineTo(x + 32, 195);
    tw.lineTo(x + 56, 280);
    tw.closePath();
    tw.stroke();
    tw.beginPath();
    tw.arc(x + 32, 250, 8, 0, Math.PI * 2);
    tw.fill();
    // Stylized Gond rice-grain dots
    for (let k = 0; k < 4; k++) {
      tw.fillRect(x + 12 + k * 12, 320, 4, 14);
    }
  }
  const tribalWall = track(configureTex(new THREE.CanvasTexture(twC), aniso, 1, 1, true));

  // 3. Khapra Terracotta Clay Roof Tiles
  const [krC, kr] = makeCanvas(512, 512);
  kr.fillStyle = '#6c2d1d';
  kr.fillRect(0, 0, 512, 512);
  const rows = 14;
  const cols = 16;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = Math.random() * 34 - 17;
      const rr = Math.min(200, Math.max(95, 148 + shade));
      const gg = Math.min(110, Math.max(40, 68 + shade * 0.55));
      const bb = Math.min(75, Math.max(24, 42 + shade * 0.35));
      kr.fillStyle = `rgb(${rr | 0},${gg | 0},${bb | 0})`;
      const ox = (r % 2) * (cw * 0.5);
      kr.beginPath();
      kr.roundRect(c * cw - ox + 2, r * rh + 1, cw - 3, rh - 2, 4);
      kr.fill();
      kr.fillStyle = 'rgba(0,0,0,0.22)';
      kr.fillRect(c * cw - ox + 2, r * rh + rh - 5, cw - 3, 4);
      kr.fillStyle = 'rgba(255,215,180,0.12)';
      kr.fillRect(c * cw - ox + 4, r * rh + 2, cw - 8, 5);
    }
  }
  const khapraRoof = track(configureTex(new THREE.CanvasTexture(krC), aniso, 2, 2, true));

  // 4. Village Brick Wall
  const [bwC, bw] = makeCanvas(512, 512);
  bw.fillStyle = '#8b7a68';
  bw.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 8; c++) {
      const off = (r % 2) * 32;
      const tone = (Math.random() - 0.5) * 32;
      bw.fillStyle = `rgb(${(156 + tone) | 0},${(78 + tone * 0.5) | 0},${(54 + tone * 0.4) | 0})`;
      bw.fillRect(c * 64 + off - 28, r * 32 + 3, 58, 26);
    }
  }
  const brickWall = track(configureTex(new THREE.CanvasTexture(bwC), aniso, 2, 2, true));

  // 5. Sirpur Ancient Red-Brick Temple Masonry
  const [sbC, sb] = makeCanvas(512, 512);
  sb.fillStyle = '#5c2b1c';
  sb.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 24; r++) {
    const carveBand = r % 6 === 0;
    for (let c = 0; c < 10; c++) {
      const off = (r % 2) * 26;
      const tone = (Math.random() - 0.5) * 26;
      sb.fillStyle = carveBand
        ? `rgb(${(162 + tone) | 0},${(96 + tone * 0.4) | 0},${(58 + tone * 0.3) | 0})`
        : `rgb(${(142 + tone) | 0},${(68 + tone * 0.45) | 0},${(46 + tone * 0.35) | 0})`;
      sb.fillRect(c * 52 + off - 20, r * 21 + 2, 48, 17);
    }
  }
  const sirpurBrick = track(configureTex(new THREE.CanvasTexture(sbC), aniso, 2, 2, true));

  // 6. Sal / Teak Bark
  const [bkC, bk] = makeCanvas(256, 512);
  bk.fillStyle = '#4e3b2b';
  bk.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const w = 2 + Math.random() * 6;
    bk.fillStyle = Math.random() > 0.5 ? 'rgba(28,19,12,0.45)' : 'rgba(116,92,66,0.28)';
    bk.fillRect(x, 0, w, 512);
  }
  const salBark = track(configureTex(new THREE.CanvasTexture(bkC), aniso, 1, 2, true));

  // 7. Laterite Red-Earth Dirt Road (soft natural tracks + pebble grain)
  const [rdC, rd] = makeCanvas(512, 512);
  const rdBg = rd.createLinearGradient(0, 0, 512, 0);
  rdBg.addColorStop(0, '#7c5334');
  rdBg.addColorStop(0.14, '#a26842');
  rdBg.addColorStop(0.32, '#8e5735');
  rdBg.addColorStop(0.5, '#a87049');
  rdBg.addColorStop(0.68, '#8e5735');
  rdBg.addColorStop(0.86, '#a26842');
  rdBg.addColorStop(1, '#7c5334');
  rd.fillStyle = rdBg;
  rd.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const s = 1 + Math.random() * 3.5;
    rd.fillStyle = Math.random() > 0.5 ? 'rgba(110,58,32,0.2)' : 'rgba(218,176,134,0.16)';
    rd.fillRect(Math.random() * 512, Math.random() * 512, s, s);
  }
  const roadDirt = track(configureTex(new THREE.CanvasTexture(rdC), aniso, 1, 6, true));

  // 8. Asphalt Highway with crisp yellow/white Indian road markings
  const [asC, as] = makeCanvas(512, 512);
  as.fillStyle = '#3b3e42';
  as.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const v = 45 + Math.floor(Math.random() * 35);
    as.fillStyle = `rgba(${v},${v},${v + 2},0.3)`;
    as.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  as.fillStyle = '#d6cfc0';
  as.fillRect(26, 0, 10, 512);
  as.fillRect(476, 0, 10, 512);
  as.fillStyle = '#e6b84c';
  for (let y = 16; y < 512; y += 96) {
    as.fillRect(249, y, 14, 54);
  }
  const roadAsphalt = track(configureTex(new THREE.CanvasTexture(asC), aniso, 1, 6, true));

  // 9. Waterfall Whitewater Sheet (seamless scrolling foam)
  const [wfC, wf] = makeCanvas(256, 512);
  const wGrad = wf.createLinearGradient(0, 0, 256, 0);
  wGrad.addColorStop(0, '#a7dadf');
  wGrad.addColorStop(0.5, '#ecf9fb');
  wGrad.addColorStop(1, '#9cd1d7');
  wf.fillStyle = wGrad;
  wf.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const h = 40 + Math.random() * 140;
    wf.fillStyle = Math.random() > 0.3 ? 'rgba(255,255,255,0.65)' : 'rgba(65,148,158,0.4)';
    wf.fillRect(x, y, 2 + Math.random() * 8, h);
    wf.fillRect(x, y - 512, 2 + Math.random() * 8, h);
  }
  const waterfallSheet = track(configureTex(new THREE.CanvasTexture(wfC), aniso, 2, 1, true));

  // 10. Water Ripple Detail
  const [wrC, wr] = makeCanvas(256, 256);
  wr.fillStyle = '#2d7d82';
  wr.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    wr.strokeStyle = 'rgba(210,248,252,0.22)';
    wr.lineWidth = 2;
    wr.beginPath();
    wr.moveTo(x, y);
    wr.quadraticCurveTo(x + 16, y + (Math.random() - 0.5) * 8, x + 32, y);
    wr.stroke();
  }
  const waterRipple = track(configureTex(new THREE.CanvasTexture(wrC), aniso, 4, 4, true));

  // 11. Subtle Terrain Micro-Detail Bump/Albedo multiplier (neutral-white base so vertex colors shine)
  const [tdC, td] = makeCanvas(512, 512);
  td.fillStyle = '#ecebe6';
  td.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 11000; i++) {
    const g = 210 + Math.floor(Math.random() * 44);
    td.fillStyle = `rgb(${g},${g - 2},${g - 6})`;
    td.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  const terrainDetail = track(configureTex(new THREE.CanvasTexture(tdC), aniso, 28, 28, true));

  // 12. Soft Radial Contact Shadow Disc
  const [csC, cs] = makeCanvas(128, 128);
  const csG = cs.createRadialGradient(64, 64, 10, 64, 64, 62);
  csG.addColorStop(0, 'rgba(10, 12, 8, 0.58)');
  csG.addColorStop(0.6, 'rgba(10, 12, 8, 0.25)');
  csG.addColorStop(1, 'rgba(10, 12, 8, 0)');
  cs.fillStyle = csG;
  cs.fillRect(0, 0, 128, 128);
  const contactShadow = track(new THREE.CanvasTexture(csC));
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  return {
    mudWall,
    tribalWall,
    khapraRoof,
    brickWall,
    sirpurBrick,
    salBark,
    roadDirt,
    roadAsphalt,
    waterfallSheet,
    waterRipple,
    terrainDetail,
    contactShadow,
    dispose: () => {
      list.forEach((t) => t.dispose());
    },
  };
}
