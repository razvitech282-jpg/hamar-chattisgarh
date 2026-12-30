import { useEffect, useRef } from 'react';
import { CHITRAKOTE_FALL, LOCATIONS, MOHLA_LAKE, ROADS, TIRATHGARH_FALL } from '../game/worldData';
import type { MinimapEntity } from '../game/types';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  entities: MinimapEntity[];
  onOpenMap: () => void;
}

export function Minimap({ playerX, playerZ, playerYaw, entities, onOpenMap }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = 0.56; // world meters -> px

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#25331e';
    ctx.fillRect(0, 0, w, h);

    const toPx = (wx: number, wz: number) => ({
      x: cx + (wx - playerX) * scale,
      y: cy + (wz - playerZ) * scale,
    });

    // Water bodies
    ctx.fillStyle = '#2e7e86';
    const cPool = toPx(CHITRAKOTE_FALL.x + 12, CHITRAKOTE_FALL.z);
    ctx.beginPath();
    ctx.arc(cPool.x, cPool.y, 24 * scale, 0, Math.PI * 2);
    ctx.fill();

    const tPool = toPx(TIRATHGARH_FALL.x + 10, TIRATHGARH_FALL.z);
    ctx.beginPath();
    ctx.arc(tPool.x, tPool.y, 18 * scale, 0, Math.PI * 2);
    ctx.fill();

    const mLake = toPx(MOHLA_LAKE.x, MOHLA_LAKE.z);
    ctx.beginPath();
    ctx.arc(mLake.x, mLake.y, MOHLA_LAKE.radius * scale, 0, Math.PI * 2);
    ctx.fill();

    // Mahanadi river line
    ctx.strokeStyle = '#2e7e86';
    ctx.lineWidth = 14 * scale;
    ctx.beginPath();
    const rStart = toPx(166, -180);
    const rEnd = toPx(166, 80);
    ctx.moveTo(rStart.x, rStart.y);
    ctx.lineTo(rEnd.x, rEnd.y);
    ctx.stroke();

    // Road network
    for (const r of ROADS) {
      const p1 = toPx(r.x1, r.z1);
      const p2 = toPx(r.x2, r.z2);
      ctx.strokeStyle = r.kind === 'highway' ? '#63686f' : '#a8704a';
      ctx.lineWidth = r.kind === 'highway' ? 4.2 : 2.8;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Location markers
    ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    for (const loc of LOCATIONS) {
      const p = toPx(loc.x, loc.z);
      if (p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) continue;
      ctx.fillStyle = '#e8c474';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6efe0';
      ctx.fillText(loc.name.split(' ')[0], p.x, p.y - 6);
    }

    // Dynamic entities
    for (const e of entities) {
      if (e.kind === 'player') continue;
      const p = toPx(e.x, e.z);
      if (p.x < 2 || p.x > w - 2 || p.y < 2 || p.y > h - 2) continue;
      if (e.kind === 'vehicle') {
        ctx.fillStyle = '#6ec3f0';
        ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
      } else if (e.kind === 'npc') {
        ctx.fillStyle = '#f4d993';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.kind === 'crop') {
        ctx.fillStyle = '#9fe053';
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      } else if (e.kind === 'mission') {
        ctx.strokeStyle = '#ff9838';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Player heading arrow at center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-playerYaw);
    ctx.fillStyle = '#fff5dc';
    ctx.strokeStyle = '#1d1914';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [playerX, playerZ, playerYaw, entities]);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.currentTarget.blur();
        onOpenMap();
      }}
      tabIndex={-1}
      aria-label="Open World Map and Fast Travel"
      className="group relative block overflow-hidden rounded-lg hud-surface p-0 cursor-pointer pointer-events-auto"
      title="Open World Map [M]"
    >
      <canvas ref={canvasRef} width={152} height={116} className="block w-[136px] h-[100px] sm:w-[152px] sm:h-[112px]" />
      <span className="block w-full bg-[#1a1510]/90 border-t border-[#e8cea4]/20 py-0.5 text-center text-[10px] font-hud-mono font-semibold tracking-wider text-[#f3e4c3]">
        MAP [M]
      </span>
    </button>
  );
}
