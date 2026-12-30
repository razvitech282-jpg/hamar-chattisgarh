import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Flame,
  Fuel,
  Map as MapIcon,
  Music,
  Package,
  Pause,
  ScrollText,
  Sun,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { Minimap } from './Minimap';
import type { CameraMode, HudSnapshot, WeatherType } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onOpenModal: (type: 'map' | 'missions' | 'inventory' | 'house' | 'dealer' | 'petrol') => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onCycleCamera: () => void;
  onSetCamera: (mode: CameraMode) => void;
  onSetWeather: (w: WeatherType) => void;
  onSetTime: (hour: number) => void;
  onToggleFestival: () => void;
  onInteract: () => void;
  onExitVehicle: () => void;
  onHorn: () => void;
  onHeadlights: () => void;
}

function formatClock(hour: number): string {
  const h24 = Math.floor(((hour % 24) + 24) % 24);
  const mins = Math.floor((hour - Math.floor(hour)) * 60);
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function GameHud({
  hud,
  onOpenModal,
  onTogglePause,
  onToggleMute,
  onToggleMusic,
  onCycleCamera,
  onSetCamera,
  onSetWeather,
  onSetTime,
  onToggleFestival,
  onInteract,
  onExitVehicle,
  onHorn,
  onHeadlights,
}: GameHudProps) {
  const [dockOpen, setDockOpen] = useState(false);

  const weatherLabel: Record<WeatherType, string> = {
    clear: 'Clear',
    monsoon: 'Monsoon Rain',
    fog: 'Winter Fog',
    thunderstorm: 'Thunderstorm',
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter Bar: Minimap + Location on Left | Utility Icons on Right */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 sm:gap-3">
          <Minimap
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerYaw={hud.playerYaw}
            entities={hud.minimapEntities}
            onOpenMap={() => onOpenModal('map')}
          />

          <div className="flex flex-col gap-1.5 pt-0.5">
            <div className="hud-surface rounded-lg px-3 py-2">
              <div className="text-[11px] text-[#dfba7a] leading-tight">{hud.locationHindi}</div>
              <div className="text-sm sm:text-[15px] font-semibold text-[#faf1de] leading-tight">{hud.locationName}</div>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-[#d5c8ae]">
                <span className="font-hud-mono">{formatClock(hud.hour)}</span>
                <span aria-hidden="true">·</span>
                <span>Day {hud.day}</span>
                <span aria-hidden="true">·</span>
                <span>{hud.season}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#b9ccaa]">{weatherLabel[hud.weather]}</div>
            </div>

            <div className="hud-surface rounded-lg px-3 py-1.5 inline-flex items-baseline gap-2 w-fit">
              <span className="text-[10px] uppercase tracking-wider text-[#d9b677]">Balance</span>
              <span className="font-hud-mono text-base font-bold text-[#f7d88b]">₹{hud.money.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        {/* Top-Right Compact Utility Square Buttons */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenModal('map');
            }}
            aria-label="World Map"
            title="Map & Fast Travel [M]"
            className="w-10 h-10 rounded-lg hud-surface hover:bg-[#342a1e] flex items-center justify-center text-[#f1e1bf] cursor-pointer"
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenModal('missions');
            }}
            aria-label="Missions"
            title="Village Missions [J]"
            className="w-10 h-10 rounded-lg hud-surface hover:bg-[#342a1e] flex items-center justify-center text-[#f1e1bf] cursor-pointer"
          >
            <ScrollText className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenModal('inventory');
            }}
            aria-label="Inventory"
            title="Inventory & Goods [I]"
            className="w-10 h-10 rounded-lg hud-surface hover:bg-[#342a1e] flex items-center justify-center text-[#f1e1bf] cursor-pointer"
          >
            <Package className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
            title="Mute / Unmute [N]"
            className="w-10 h-10 rounded-lg hud-surface hover:bg-[#342a1e] flex items-center justify-center text-[#f1e1bf] cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4 text-[#e07a5f]" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            aria-label="Pause Game"
            title="Pause [P / Esc]"
            className="w-10 h-10 rounded-lg hud-surface hover:bg-[#342a1e] flex items-center justify-center text-[#f1e1bf] cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Toast Banner */}
      {hud.toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 hud-surface rounded-lg px-4 py-2 text-sm text-[#faf0d8] pointer-events-none max-w-md text-center">
          {hud.toast}
        </div>
      )}

      {/* Context Interaction Prompt (above bottom dock) */}
      {hud.prompt && hud.modal.type === 'none' && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            className="hud-surface-warm rounded-lg px-4 py-2.5 flex items-center gap-3 hover:bg-[#413325] transition-colors cursor-pointer"
          >
            <span className="font-hud-mono text-xs font-bold px-2 py-0.5 rounded bg-[#d98c2b] text-[#1a130b]">
              {hud.prompt.key}
            </span>
            <span className="text-sm font-medium text-[#faf0dc]">{hud.prompt.label}</span>
            {hud.prompt.subLabel && (
              <span className="text-xs text-[#cbb896]">{hud.prompt.subLabel}</span>
            )}
          </button>
        </div>
      )}

      {/* Bottom Perimeter Strip */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Health, Stamina & Active Mission */}
        <div className="flex flex-col gap-2 w-[210px] sm:w-[240px]">
          <div className="hud-surface rounded-lg px-3 py-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#d9c7a8] mb-1">
              <span>Health</span>
              <span className="font-hud-mono">{hud.health}%</span>
            </div>
            <div className="h-2 rounded-sm bg-[#3a3026] overflow-hidden">
              <div
                className="h-full bg-[#c94d38] transition-[width] duration-150"
                style={{ width: `${Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100))}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#d9c7a8] mt-2 mb-1">
              <span>{hud.swimming ? 'Breath / Stamina' : 'Stamina'}</span>
              <span className="font-hud-mono">{hud.stamina}%</span>
            </div>
            <div className="h-1.5 rounded-sm bg-[#3a3026] overflow-hidden">
              <div
                className="h-full bg-[#e3ab44] transition-[width] duration-150"
                style={{ width: `${Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100))}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenModal('missions');
            }}
            className="hud-surface rounded-lg px-3 py-2 text-left pointer-events-auto hover:bg-[#332a1e] cursor-pointer"
          >
            <div className="text-[10px] uppercase tracking-wider text-[#e0b264]">
              Active Mission · {hud.activeMissionProgress}
            </div>
            <div className="text-xs sm:text-[13px] font-medium text-[#f8f0df] truncate">
              {hud.activeMissionTitle}
            </div>
          </button>
        </div>

        {/* Bottom-Center: Collapsible Environment / Camera Control Dock */}
        <div className="hidden md:flex flex-col items-center pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setDockOpen((v) => !v);
            }}
            className="hud-surface rounded-t-lg px-3 py-1 text-[11px] font-medium text-[#e8d6b4] flex items-center gap-1.5 hover:bg-[#332a1e] cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'Hide Controls' : 'World Controls'}</span>
          </button>

          {dockOpen && (
            <div className="hud-surface rounded-lg rounded-t-none px-3 py-2 flex items-center gap-2">
              <div className="flex items-center gap-1">
                <Camera className="w-3.5 h-3.5 text-[#d9b677] mr-0.5" />
                {(['third', 'first', 'driving', 'cinematic'] as CameraMode[]).map((cm) => (
                  <button
                    key={cm}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSetCamera(cm);
                    }}
                    className={`px-2 py-1 text-[11px] rounded capitalize cursor-pointer ${
                      hud.cameraMode === cm ? 'bg-[#d98c2b] text-[#1a130b] font-semibold' : 'text-[#e3d4b8] hover:bg-[#3a3022]'
                    }`}
                  >
                    {cm === 'third' ? '3rd' : cm === 'first' ? '1st' : cm}
                  </button>
                ))}
              </div>

              <span className="h-4 w-px bg-[#e8cea4]/20" aria-hidden="true" />

              <div className="flex items-center gap-1">
                <CloudRain className="w-3.5 h-3.5 text-[#8abfd4] mr-0.5" />
                {(['clear', 'monsoon', 'fog', 'thunderstorm'] as WeatherType[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSetWeather(w);
                    }}
                    className={`px-2 py-1 text-[11px] rounded capitalize cursor-pointer ${
                      hud.weather === w ? 'bg-[#3c7b8c] text-[#f4f8fa] font-semibold' : 'text-[#e3d4b8] hover:bg-[#3a3022]'
                    }`}
                  >
                    {w === 'thunderstorm' ? 'Storm' : w}
                  </button>
                ))}
              </div>

              <span className="h-4 w-px bg-[#e8cea4]/20" aria-hidden="true" />

              <div className="flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-[#f0be64] mr-0.5" />
                {[
                  { label: 'Dawn', h: 6.2 },
                  { label: 'Noon', h: 12.5 },
                  { label: 'Sunset', h: 17.6 },
                  { label: 'Night', h: 22.0 },
                ].map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSetTime(t.h);
                    }}
                    className="px-2 py-1 text-[11px] rounded text-[#e3d4b8] hover:bg-[#3a3022] cursor-pointer"
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <span className="h-4 w-px bg-[#e8cea4]/20" aria-hidden="true" />

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleFestival();
                }}
                className={`px-2 py-1 text-[11px] rounded flex items-center gap-1 cursor-pointer ${
                  hud.festivalActive ? 'bg-[#c9532c] text-[#fff6e8] font-semibold' : 'text-[#e3d4b8] hover:bg-[#3a3022]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Festival
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMusic();
                }}
                className={`px-2 py-1 text-[11px] rounded flex items-center gap-1 cursor-pointer ${
                  hud.musicEnabled ? 'text-[#f2cf7e] hover:bg-[#3a3022]' : 'text-[#9e9484] hover:bg-[#3a3022]'
                }`}
                title="Toggle Bansuri Flute Music"
              >
                <Music className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Bottom-Right: Speedometer when Driving, or Camera/Compass badge on foot */}
        <div className="flex flex-col items-end gap-2">
          {hud.driving ? (
            <div className="hud-surface-warm rounded-lg px-4 py-2.5 min-w-[205px] pointer-events-auto">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#dfb975]">{hud.vehicleName}</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="font-hud-mono text-3xl font-bold text-[#faf1de] leading-none">
                      {hud.speedKmh}
                    </span>
                    <span className="text-xs text-[#cbb896]">km/h</span>
                  </div>
                </div>
                <div className="text-center px-2.5 py-1 rounded bg-[#211a13] border border-[#e3bd86]/25">
                  <div className="text-[9px] uppercase text-[#c4b18e]">Gear</div>
                  <div className="font-hud-mono text-base font-bold text-[#f2ba54] leading-tight">{hud.gear}</div>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2.5 text-[10px] text-[#d9c7a8]">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="inline-flex items-center gap-1"><Fuel className="w-3 h-3 text-[#e0ab48]" /> Fuel</span>
                    <span className="font-hud-mono">{Math.round((hud.fuel / Math.max(1, hud.fuelCapacity)) * 100)}%</span>
                  </div>
                  <div className="h-1.5 rounded-sm bg-[#2b2219] overflow-hidden">
                    <div className="h-full bg-[#e0ab48]" style={{ width: `${Math.min(100, (hud.fuel / Math.max(1, hud.fuelCapacity)) * 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="inline-flex items-center gap-1"><Wrench className="w-3 h-3 text-[#b5c4d1]" /> Body</span>
                    <span className="font-hud-mono">{100 - hud.damage}%</span>
                  </div>
                  <div className="h-1.5 rounded-sm bg-[#2b2219] overflow-hidden">
                    <div className="h-full bg-[#68a378]" style={{ width: `${Math.max(0, 100 - hud.damage)}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onHorn();
                  }}
                  className="flex-1 py-1 text-[11px] rounded bg-[#3b3024] hover:bg-[#4d3e2e] text-[#f2e2c2] cursor-pointer"
                >
                  Horn [H]
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onHeadlights();
                  }}
                  className="flex-1 py-1 text-[11px] rounded bg-[#3b3024] hover:bg-[#4d3e2e] text-[#f2e2c2] cursor-pointer"
                >
                  Lights [L]
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onExitVehicle();
                  }}
                  className="flex-1 py-1 text-[11px] rounded bg-[#a84a2d] hover:bg-[#bd5535] text-[#fff6eb] font-medium cursor-pointer"
                >
                  Exit [F]
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleCamera();
              }}
              className="hud-surface rounded-lg px-3 py-2 flex items-center gap-2 text-xs text-[#efe1c6] hover:bg-[#332a1e] pointer-events-auto cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#dfb975]" />
              <span className="capitalize">{hud.cameraMode} Cam [V]</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
