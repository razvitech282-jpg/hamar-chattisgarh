import { X } from 'lucide-react';
import { HOUSE_TIERS, LOCATIONS, MISSIONS, VEHICLE_SPECS } from '../game/worldData';
import type { HudSnapshot, InventoryItem, LocationId, VehicleType } from '../game/types';

interface ModalsProps {
  hud: HudSnapshot;
  onClose: () => void;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onOpenModal: (type: 'shop' | 'dealer' | 'petrol' | 'house' | 'map' | 'missions' | 'inventory') => void;
  onFastTravel: (id: LocationId) => void;
  onTrade: (itemId: InventoryItem['id'], mode: 'buy' | 'sell') => void;
  onUseItem: (itemId: InventoryItem['id']) => void;
  onBuyVehicle: (type: VehicleType) => void;
  onSummonVehicle: (type: VehicleType) => void;
  onUpgradeHouse: () => void;
  onRefuelRepair: () => void;
}

export function Modals({
  hud,
  onClose,
  onResume,
  onRestart,
  onTitle,
  onOpenModal,
  onFastTravel,
  onTrade,
  onUseItem,
  onBuyVehicle,
  onSummonVehicle,
  onUpgradeHouse,
  onRefuelRepair,
}: ModalsProps) {
  if (hud.mode === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
        <div className="hud-surface-warm rounded-xl w-full max-w-md p-6">
          <h2 className="font-display text-3xl font-bold text-[#faf1de]">Paused</h2>
          <p className="text-sm text-[#cbb896] mt-1">{hud.locationName} · Day {hud.day} ({hud.season})</p>

          <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-lg bg-[#231b14] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#bfa984]">Balance</div>
              <div className="font-hud-mono text-base font-bold text-[#f2cb77] mt-0.5">₹{hud.money}</div>
            </div>
            <div className="rounded-lg bg-[#231b14] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#bfa984]">Missions</div>
              <div className="font-hud-mono text-base font-bold text-[#faf1de] mt-0.5">
                {hud.missionsCompleted}/{hud.totalMissions}
              </div>
            </div>
            <div className="rounded-lg bg-[#231b14] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#bfa984]">Discovered</div>
              <div className="font-hud-mono text-base font-bold text-[#9fd17b] mt-0.5">{hud.discoveredCount}/8</div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded-lg bg-[#d98c2b] hover:bg-[#c57a1d] text-[#1a130b] font-semibold cursor-pointer"
            >
              Resume Village Life
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="py-2.5 rounded-lg bg-[#382d22] hover:bg-[#47392b] text-[#f2e2c2] text-sm font-medium cursor-pointer"
              >
                New Game
              </button>
              <button
                type="button"
                onClick={onTitle}
                className="py-2.5 rounded-lg bg-[#382d22] hover:bg-[#47392b] text-[#f2e2c2] text-sm font-medium cursor-pointer"
              >
                Main Title
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (hud.modal.type === 'none') return null;

  // NPC Dialogue (Hindi & Chhattisgarhi)
  if (hud.modal.type === 'dialogue' && hud.dialogue) {
    const d = hud.dialogue;
    return (
      <div className="fixed inset-0 z-40 flex items-end justify-center p-4 sm:p-6 pointer-events-none">
        <div className="hud-surface-warm rounded-xl w-full max-w-2xl p-5 pointer-events-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs text-[#dfb975]">{d.role}</div>
              <h3 className="font-display text-2xl font-bold text-[#faf1de]">{d.npcName}</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Dialogue"
              className="p-1.5 rounded hover:bg-[#3f3225] text-[#e0cca9] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 space-y-1.5">
            <p className="text-base font-medium text-[#f8ead0]">{d.cgLine}</p>
            <p className="text-sm text-[#e3cfa9]">{d.hindiLine}</p>
            <p className="text-xs text-[#bba988] italic">{d.englishLine}</p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {(d.shopKind === 'haat' || d.shopKind === 'tea') && (
              <button
                type="button"
                onClick={() => onOpenModal('shop')}
                className="px-4 py-2 rounded-lg bg-[#d98c2b] hover:bg-[#c57a1d] text-[#1a130b] font-semibold text-sm cursor-pointer"
              >
                {d.shopKind === 'tea' ? 'Buy Chai / Goods' : 'Open Haat Market'}
              </button>
            )}
            {d.shopKind === 'dealer' && (
              <button
                type="button"
                onClick={() => onOpenModal('dealer')}
                className="px-4 py-2 rounded-lg bg-[#d98c2b] hover:bg-[#c57a1d] text-[#1a130b] font-semibold text-sm cursor-pointer"
              >
                Open Vehicle Showroom
              </button>
            )}
            {d.shopKind === 'petrol' && (
              <button
                type="button"
                onClick={onRefuelRepair}
                className="px-4 py-2 rounded-lg bg-[#2e7c96] hover:bg-[#25667c] text-[#f5f9fa] font-semibold text-sm cursor-pointer"
              >
                Full Fuel & Service (₹120)
              </button>
            )}
            {d.shopKind === 'house' && (
              <button
                type="button"
                onClick={() => onOpenModal('house')}
                className="px-4 py-2 rounded-lg bg-[#d98c2b] hover:bg-[#c57a1d] text-[#1a130b] font-semibold text-sm cursor-pointer"
              >
                Build / Upgrade House
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#382d22] hover:bg-[#493b2c] text-[#f2e2c2] text-sm cursor-pointer"
            >
              Jay Johar (Close)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
      <div className="hud-surface-warm rounded-xl w-full max-w-3xl max-h-[84vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e3bd86]/20">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#faf1de]">
              {hud.modal.type === 'map' && 'Chhattisgarh World Map & Fast Travel'}
              {hud.modal.type === 'missions' && 'Village Missions'}
              {hud.modal.type === 'inventory' && 'Inventory & Vehicles'}
              {hud.modal.type === 'shop' && 'Village Haat Market & Chai Tapri'}
              {hud.modal.type === 'dealer' && 'Raipur Vehicle Showroom'}
              {hud.modal.type === 'house' && 'Build & Upgrade Village House'}
              {hud.modal.type === 'petrol' && 'Highway Petrol Pump'}
            </h2>
            <div className="text-xs text-[#cbb896] mt-0.5 font-hud-mono">Balance: ₹{hud.money.toLocaleString('en-IN')}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-2 rounded-lg hover:bg-[#3f3225] text-[#e0cca9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto hud-scroll flex-1">
          {hud.modal.type === 'map' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LOCATIONS.map((loc) => {
                const visited = hud.visitedLocations.includes(loc.id);
                const isHere = hud.locationId === loc.id;
                return (
                  <div
                    key={loc.id}
                    className={`rounded-lg p-3.5 border ${
                      isHere ? 'bg-[#3b2f21] border-[#d99d43]' : 'bg-[#261e16] border-[#e3bd86]/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#dfb975]">{loc.hindiName} · {loc.regionTag}</div>
                        <div className="font-semibold text-[#faf1de]">{loc.name}</div>
                      </div>
                      <span className="text-[10px] text-[#a9c793]">
                        {isHere ? 'Current' : visited ? 'Visited' : 'New'}
                      </span>
                    </div>
                    <p className="text-xs text-[#cbb896] mt-1.5 leading-relaxed">{loc.description}</p>
                    <button
                      type="button"
                      disabled={isHere}
                      onClick={() => onFastTravel(loc.id)}
                      className={`mt-3 w-full py-1.5 rounded text-xs font-semibold cursor-pointer ${
                        isHere
                          ? 'bg-[#3c342b] text-[#9c8e78] cursor-default'
                          : 'bg-[#d98c2b] hover:bg-[#c57a1d] text-[#1a130b]'
                      }`}
                    >
                      {isHere ? 'You are here' : 'Travel Here'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {hud.modal.type === 'missions' && (
            <div className="space-y-3">
              {MISSIONS.map((def) => {
                const prog = hud.missions.find((m) => m.id === def.id);
                const status = prog?.status ?? 'available';
                return (
                  <div
                    key={def.id}
                    className={`rounded-lg p-4 border ${
                      status === 'completed'
                        ? 'bg-[#212b1d] border-[#6ca355]/40'
                        : status === 'active'
                          ? 'bg-[#342a1e] border-[#d99d43]/60'
                          : 'bg-[#261e16] border-[#e3bd86]/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#dfb975]">
                          {def.giver} · Reward ₹{def.rewardMoney}
                        </div>
                        <div className="font-semibold text-[#faf1de]">{def.title}</div>
                      </div>
                      <span className="font-hud-mono text-xs text-[#e8d2a7]">
                        {status === 'completed' ? 'Completed' : `${prog?.progress ?? 0}/${def.targetCount}`}
                      </span>
                    </div>
                    <p className="text-xs text-[#cbb896] mt-1">{def.summary}</p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="text-[11px] italic text-[#a8987b]">{def.dialogueStart}</span>
                      {status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => onFastTravel(def.locationId)}
                          className="shrink-0 ml-3 px-3 py-1 rounded bg-[#3f3224] hover:bg-[#524230] text-[#f2e2c2] text-xs cursor-pointer"
                        >
                          Go to area
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {(hud.modal.type === 'inventory' || hud.modal.type === 'shop') && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {hud.inventory.map((it) => (
                  <div key={it.id} className="rounded-lg bg-[#261e16] border border-[#e3bd86]/15 p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#faf1de]">
                        {it.name} <span className="text-xs font-normal text-[#cbb896]">({it.hindiName})</span>
                      </div>
                      <div className="text-xs text-[#bfa984] mt-0.5 font-hud-mono">
                        Owned: {it.count} · Buy ₹{it.buyPrice} · Sell ₹{it.sellPrice}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hud.modal.type === 'inventory' && ['tea', 'fuel_can', 'repair_kit'].includes(it.id) && (
                        <button
                          type="button"
                          disabled={it.count < 1}
                          onClick={() => onUseItem(it.id)}
                          className="px-2.5 py-1.5 rounded bg-[#4b7d42] disabled:bg-[#3a3229] text-xs font-medium text-white cursor-pointer"
                        >
                          Use
                        </button>
                      )}
                      {hud.modal.type === 'shop' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onTrade(it.id, 'buy')}
                            className="px-2.5 py-1.5 rounded bg-[#d98c2b] hover:bg-[#c57a1d] text-xs font-semibold text-[#1a130b] cursor-pointer"
                          >
                            Buy
                          </button>
                          <button
                            type="button"
                            disabled={it.count < 1}
                            onClick={() => onTrade(it.id, 'sell')}
                            className="px-2.5 py-1.5 rounded bg-[#3e3226] disabled:opacity-40 hover:bg-[#4e4031] text-xs text-[#f2e2c2] cursor-pointer"
                          >
                            Sell
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {hud.modal.type === 'inventory' && (
                <div>
                  <h3 className="text-sm font-semibold text-[#e6c993] mb-2">Quick Actions & Owned Vehicles</h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenModal('dealer')}
                      className="px-3.5 py-2 rounded-lg bg-[#d98c2b] text-[#1a130b] text-xs font-semibold cursor-pointer"
                    >
                      Vehicle Showroom
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenModal('house')}
                      className="px-3.5 py-2 rounded-lg bg-[#3f3224] text-[#f2e2c2] text-xs cursor-pointer"
                    >
                      House Upgrades ({HOUSE_TIERS[hud.houseTier].name})
                    </button>
                    <button
                      type="button"
                      onClick={onRefuelRepair}
                      className="px-3.5 py-2 rounded-lg bg-[#2e7c96] text-[#f5f9fa] text-xs cursor-pointer"
                    >
                      Refuel & Repair (₹120)
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {hud.ownedVehicles.map((vt) => (
                      <button
                        key={vt}
                        type="button"
                        onClick={() => onSummonVehicle(vt)}
                        className="px-3 py-1.5 rounded bg-[#2c241b] border border-[#e3bd86]/25 hover:bg-[#3a3024] text-xs text-[#f3e4c3] cursor-pointer"
                      >
                        Call {VEHICLE_SPECS[vt].name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {hud.modal.type === 'dealer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(VEHICLE_SPECS) as VehicleType[]).map((vt) => {
                const s = VEHICLE_SPECS[vt];
                const owned = hud.ownedVehicles.includes(vt);
                return (
                  <div key={vt} className="rounded-lg bg-[#261e16] border border-[#e3bd86]/15 p-3.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-[#dfb975]">{s.category}</span>
                        <span className="font-hud-mono text-xs text-[#e5d2a9]">{s.topSpeedKmh} km/h max</span>
                      </div>
                      <div className="font-semibold text-[#faf1de] mt-0.5">{s.name}</div>
                      <div className="text-xs text-[#bfa984] mt-1 font-hud-mono">
                        Fuel {s.fuelCapacity}L · Price ₹{s.price.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => (owned ? onSummonVehicle(vt) : onBuyVehicle(vt))}
                      className={`mt-3 w-full py-1.5 rounded text-xs font-semibold cursor-pointer ${
                        owned
                          ? 'bg-[#3c6e45] hover:bg-[#498554] text-white'
                          : 'bg-[#d98c2b] hover:bg-[#c57a1d] text-[#1a130b]'
                      }`}
                    >
                      {owned ? 'Owned · Bring Nearby' : `Buy for ₹${s.price.toLocaleString('en-IN')}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {hud.modal.type === 'house' && (
            <div className="space-y-3">
              {HOUSE_TIERS.map((tier) => {
                const built = hud.houseTier >= tier.tier;
                const isNext = hud.houseTier + 1 === tier.tier;
                return (
                  <div
                    key={tier.tier}
                    className={`rounded-lg p-4 border ${
                      hud.houseTier === tier.tier ? 'bg-[#362b1f] border-[#d99d43]' : 'bg-[#261e16] border-[#e3bd86]/15'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-[#faf1de]">{tier.name}</div>
                      <span className="font-hud-mono text-xs text-[#dfb975]">
                        {built ? 'Built' : `₹${tier.price.toLocaleString('en-IN')}`}
                      </span>
                    </div>
                    <p className="text-xs text-[#cbb896] mt-1">{tier.description}</p>
                    {isNext && (
                      <button
                        type="button"
                        onClick={onUpgradeHouse}
                        className="mt-3 px-4 py-1.5 rounded bg-[#d98c2b] hover:bg-[#c57a1d] text-[#1a130b] text-xs font-semibold cursor-pointer"
                      >
                        Build Upgrade (₹{tier.price.toLocaleString('en-IN')})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
