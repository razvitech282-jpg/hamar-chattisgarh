import { useEffect, useRef, useState } from 'react';
import { ChhattisgarhWorldEngine } from './game/engine';
import { TitleScreen } from './components/TitleScreen';
import { GameHud } from './components/GameHud';
import { Modals } from './components/Modals';
import type { HudSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ChhattisgarhWorldEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new ChhattisgarhWorldEngine(el, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1c2218]">
      {/* Isolated WebGL canvas host outside React HUD reconciliation */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

      {hud && hud.mode === 'title' && (
        <TitleScreen
          hasSave={hud.hasSave}
          onStart={() => engineRef.current?.startGame()}
          onContinue={() => engineRef.current?.continueSavedGame()}
        />
      )}

      {hud && hud.mode === 'playing' && (
        <GameHud
          hud={hud}
          onOpenModal={(type) => engineRef.current?.toggleModal(type)}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
          onCycleCamera={() => engineRef.current?.cycleCamera()}
          onSetCamera={(m) => engineRef.current?.setCameraMode(m)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onSetTime={(h) => engineRef.current?.setTimeOfDay(h)}
          onToggleFestival={() => engineRef.current?.toggleFestival()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onExitVehicle={() => engineRef.current?.toggleVehicle()}
          onHorn={() => engineRef.current?.hornOrHeadlights('horn')}
          onHeadlights={() => engineRef.current?.hornOrHeadlights('lights')}
        />
      )}

      {hud && hud.mode !== 'title' && (
        <Modals
          hud={hud}
          onClose={() => engineRef.current?.closeModal()}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.restartGame()}
          onTitle={() => engineRef.current?.returnToTitle()}
          onOpenModal={(type) => engineRef.current?.toggleModal(type)}
          onFastTravel={(id) => engineRef.current?.fastTravel(id)}
          onTrade={(itemId, mode) => engineRef.current?.tradeItem(itemId, mode)}
          onUseItem={(itemId) => engineRef.current?.useInventoryItem(itemId)}
          onBuyVehicle={(type) => engineRef.current?.purchaseVehicle(type)}
          onSummonVehicle={(type) => engineRef.current?.summonVehicle(type)}
          onUpgradeHouse={() => engineRef.current?.upgradePlayerHouse()}
          onRefuelRepair={() => engineRef.current?.refuelAndRepair()}
        />
      )}
    </main>
  );
}
