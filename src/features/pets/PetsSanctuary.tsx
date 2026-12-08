import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Heart,
  ArrowUpCircle,
  ShoppingBag,
  Edit3,
  Check,
  Coins,
  Clock,
  Trophy,
  Dices,
  Play,
  Eye,
} from 'lucide-react';
import { ResilientImage } from '../../components/ResilientImage.tsx';
import {
  PET_SPECIES_CATALOG,
  SHOP_CATALOG,
  MASCOT_MIMO_URL,
  RANDOM_EGG_PRICE_COINS,
  EGG_RARITY_RANKING,
  getEggHatchDurationSeconds,
  getPetImageForStage,
} from '../../data/seedData.ts';
import {
  PetStageAnimatedFrame,
  EvolutionCeremonyModal,
  EvolutionCeremonyData,
  EvolutionStageType,
  STAGE_ANIMATION_META,
} from './PetStageVisuals.tsx';

interface PetsSanctuaryProps {
  pets: any[];
  inventory: any[];
  mindCoins: number;
  userXp: number;
  onPetAction: (payload: {
    action:
      | 'hatch_pet'
      | 'feed_pet'
      | 'evolve_pet'
      | 'set_companion'
      | 'rename_pet'
      | 'equip_accessory';
    petId?: number;
    itemCode?: string;
    nickname?: string;
    accessoryName?: string;
  }) => Promise<void>;
  onShopTransaction: (payload: {
    itemCode: string;
    mode: 'buy' | 'hatch_inventory_egg' | 'roll_random_egg_1000';
  }) => Promise<void>;
}

type PetSubTab = 'collection' | 'egg_center' | 'shop' | 'codex';

function formatCountdownMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PetsSanctuary: React.FC<PetsSanctuaryProps> = ({
  pets,
  inventory,
  mindCoins,
  onPetAction,
  onShopTransaction,
}) => {
  const hatchedPets = pets.filter((p) => p.stage !== 'Egg');
  const incubatingEggs = pets.filter((p) => p.stage === 'Egg');

  const [selectedPetId, setSelectedPetId] = useState<number | null>(
    hatchedPets[0]?.id || pets[0]?.id || null
  );
  const [activeSubTab, setActiveSubTab] = useState<PetSubTab>('collection');
  const [previewStageOverride, setPreviewStageOverride] =
    useState<EvolutionStageType | null>(null);
  const [ceremonyData, setCeremonyData] =
    useState<EvolutionCeremonyData | null>(null);
  const [renamingText, setRenamingText] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // 1-second real-time ticker comparing against server-persisted obtainedAt timestamp (counts offline elapsed time)
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const selectedPet =
    hatchedPets.find((p) => p.id === selectedPetId) ||
    hatchedPets[0] ||
    pets[0] ||
    null;
  const speciesInfo = PET_SPECIES_CATALOG.find(
    (s) => s.speciesCode === selectedPet?.speciesCode
  );

  const displayedStage: EvolutionStageType =
    previewStageOverride ||
    ((selectedPet?.stage as EvolutionStageType) ?? 'Baby');
  const displayedStageMeta =
    STAGE_ANIMATION_META[displayedStage] || STAGE_ANIMATION_META.Baby;

  const eggItems = inventory.filter((i) => i.itemType === 'egg' && i.quantity > 0);
  const foodItems = inventory.filter((i) => i.itemType === 'food' && i.quantity > 0);
  const accessoryItems = inventory.filter(
    (i) => i.itemType === 'accessory' && i.quantity > 0
  );

  // Separate Egg items vs non-Egg items in SHOP_CATALOG
  const shopEggCatalog = SHOP_CATALOG.filter((item) => item.itemType === 'egg');
  const shopNonEggCatalog = SHOP_CATALOG.filter(
    (item) => item.itemType !== 'egg'
  );

  const getEggCountdownInfo = (eggPet: any) => {
    const requiredSeconds = getEggHatchDurationSeconds(eggPet.rarity);
    const obtainedMs = eggPet.obtainedAt
      ? new Date(eggPet.obtainedAt).getTime()
      : nowMs;
    const elapsedSeconds = Math.max(
      0,
      Math.floor((nowMs - obtainedMs) / 1000)
    );
    const remainingSeconds = Math.max(0, requiredSeconds - elapsedSeconds);
    const progressPercent = Math.min(
      100,
      Math.round((elapsedSeconds / Math.max(1, requiredSeconds)) * 100)
    );
    return {
      requiredSeconds,
      elapsedSeconds,
      remainingSeconds,
      progressPercent,
      isReady: remainingSeconds <= 0,
    };
  };

  const triggerEvolutionCeremonyForPet = (
    petObj: any,
    fromStage: EvolutionStageType,
    toStage: EvolutionStageType,
    newLevel: number,
    titleMessage: string
  ) => {
    const sp =
      PET_SPECIES_CATALOG.find((s) => s.speciesCode === petObj?.speciesCode) ||
      PET_SPECIES_CATALOG[0];
    setCeremonyData({
      species: sp,
      fromStage,
      toStage,
      newLevel,
      titleMessage,
    });
  };

  const handleAction = async (payload: any) => {
    setBusy(true);
    try {
      const targetPet = pets.find((p) => p.id === payload.petId) || selectedPet;
      const sp = PET_SPECIES_CATALOG.find(
        (s) => s.speciesCode === targetPet?.speciesCode
      );
      const prevStage = (targetPet?.stage as EvolutionStageType) || 'Baby';
      const prevLevel = targetPet?.level || 1;

      await onPetAction(payload);
      setPreviewStageOverride(null);

      // Launch stage-specific evolution/hatching/level-up animation ceremony!
      if (payload.action === 'hatch_pet' && targetPet) {
        triggerEvolutionCeremonyForPet(
          targetPet,
          'Egg',
          'Baby',
          1,
          `Trứng nguyên tố đã phá vỏ thành công và nở ra ${
            sp?.stages.Baby || targetPet.nickname
          }!`
        );
      } else if (payload.action === 'evolve_pet' && targetPet) {
        const nextSt: EvolutionStageType =
          prevStage === 'Egg'
            ? 'Baby'
            : prevStage === 'Baby'
            ? 'Teen'
            : 'Legendary';
        const nextLv =
          prevStage === 'Baby'
            ? Math.max(prevLevel, sp?.evolveLevels.Teen || 3)
            : prevStage === 'Teen'
            ? Math.max(prevLevel, sp?.evolveLevels.Legendary || 6)
            : prevLevel + 1;
        triggerEvolutionCeremonyForPet(
          targetPet,
          prevStage === 'Legendary' ? 'Teen' : prevStage,
          nextSt,
          nextLv,
          `Chúc mừng! Thú cưng đã đột phá lên hình thái ${nextSt} (Cấp ${nextLv}) với hào quang nguyên tố mới!`
        );
      } else if (payload.action === 'feed_pet' && targetPet) {
        const shopFood = SHOP_CATALOG.find(
          (s) => s.itemCode === payload.itemCode
        );
        const xpGain = shopFood?.xpBoost || 50;
        const nextXp = (targetPet.xp || 0) + xpGain;
        const nextLevel = Math.max(prevLevel, Math.floor(nextXp / 100) + 1);
        if (nextLevel > prevLevel) {
          triggerEvolutionCeremonyForPet(
            targetPet,
            prevStage,
            prevStage,
            nextLevel,
            `${targetPet.nickname} đã thăng lên Cấp ${nextLevel}! Sức mạnh hào quang nguyên tố càng thêm rực rỡ!`
          );
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleShop = async (
    itemCode: string,
    mode: 'buy' | 'hatch_inventory_egg' | 'roll_random_egg_1000'
  ) => {
    setBusy(true);
    try {
      await onShopTransaction({ itemCode, mode });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Full-screen Cinematic Evolution & Level-Up Ceremony Modal */}
      <EvolutionCeremonyModal
        ceremony={ceremonyData}
        onClose={() => setCeremonyData(null)}
      />

      {/* Sanctuary Header & Sub-navigation */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Hệ thống PlayMind Pets · 13 Loài Thú Kỳ Ảo · Hiệu ứng tiến hóa 4 cấp độ (Egg → Baby → Teen → Legendary)
          </p>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Thánh Địa Thú Cưng & Ấp Trứng Kỳ Ảo
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-bold tabular-nums flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-600" />
            <span>{mindCoins.toLocaleString('vi-VN')} MindCoins</span>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveSubTab('collection')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSubTab === 'collection'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bộ Sưu Tập Thú Cưng ({hatchedPets.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('egg_center')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSubTab === 'egg_center'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mua Trứng & Lồng Ấp ({incubatingEggs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('shop')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSubTab === 'shop'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cửa Hàng Vật Phẩm
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('codex')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeSubTab === 'codex'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Từ Điển Tiến Hóa
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: MUA TRỨNG, LỒNG ẤP ĐẾM NGƯỢC & BẢNG XẾP HẠNG ĐỘ HIẾM (GỘP CHUNG 1 CHỨC NĂNG) */}
      {activeSubTab === 'egg_center' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Column: Nơi Mua / Quay Random Trứng (1.000 MindCoins) & Lồng Ấp Đếm Ngược */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-6">
              {/* Random Egg 1000 MindCoins */}
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#8861D9]">
                      Nơi Mua & Triệu Hồi Trứng · 100% bằng MindCoins học tập
                    </p>
                    <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                      Quay Random Trứng Kỳ Ảo (1.000 MindCoins)
                    </h3>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-[#8861D9]/10 text-[#8861D9] text-xs font-bold tabular-nums shrink-0">
                    1.000 Coins / lượt
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Dùng <strong>1.000 MindCoins</strong> để random ngẫu nhiên 1 quả trứng thú cưng trong 13 loài từ bậc Phổ Biến (Common) đến Huyền Thoại (Legendary). Trứng sau khi mua sẽ tự động vào <strong>Lồng Ấp Đếm Ngược</strong> bên dưới — thời gian bạn thoát trang hoặc offline vẫn được tính đếm ngược liên tục.
                </p>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500">Số dư hiện có:</p>
                    <p className="text-lg font-extrabold text-amber-700 tabular-nums">
                      {mindCoins.toLocaleString('vi-VN')} MindCoins
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busy || mindCoins < RANDOM_EGG_PRICE_COINS}
                    onClick={() =>
                      handleShop('random_egg_1000', 'roll_random_egg_1000')
                    }
                    className="px-5 py-3 bg-[#8861D9] text-white text-sm font-bold rounded-xl hover:bg-[#734bc4] disabled:opacity-40 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-sm"
                  >
                    <Dices className="w-4 h-4" />
                    <span>
                      {busy
                        ? 'Đang quay trứng...'
                        : 'Random Trứng Ngay (1.000 MindCoins)'}
                    </span>
                  </button>
                </div>

                {/* Direct Egg Purchase Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {shopEggCatalog.map((item) => (
                    <div
                      key={item.itemCode}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between space-y-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Mua trứng cố định</span>
                          <span className="font-semibold text-[#8861D9]">
                            {item.rarity}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 mt-0.5">
                          {item.itemName}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {item.dropRatesNote}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-xs font-bold text-amber-700 tabular-nums">
                          {item.priceCoins} MindCoins
                        </span>
                        <button
                          type="button"
                          disabled={busy || mindCoins < item.priceCoins}
                          onClick={() => handleShop(item.itemCode, 'buy')}
                          className="px-3 py-1.5 bg-[#3975DC] text-white text-xs font-semibold rounded-lg hover:bg-[#2f63be] disabled:opacity-40 transition-colors"
                        >
                          Mua trứng
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Eggs in Inventory Waiting to Enter Incubator */}
                {eggItems.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2">
                    <p className="text-xs font-bold text-amber-900">
                      Trứng trong túi đồ chờ đưa vào lồng ấp ({eggItems.reduce((a, b) => a + b.quantity, 0)}):
                    </p>
                    <div className="space-y-2">
                      {eggItems.map((egg) => (
                        <div
                          key={egg.id}
                          className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-amber-200/80"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              {egg.itemName} (x{egg.quantity})
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Độ hiếm: {egg.rarity}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleShop(egg.itemCode, 'hatch_inventory_egg')
                            }
                            className="px-3 py-1.5 bg-[#3975DC] text-white text-xs font-semibold rounded-lg hover:bg-[#2f63be] whitespace-nowrap shrink-0"
                          >
                            Đưa vào lồng ấp
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Active Offline-Persistent Egg Incubator */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#3975DC]" />
                    <span>
                      Lồng Ấp Đếm Ngược Thời Gian Thực & Offline ({incubatingEggs.length})
                    </span>
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Trứng càng hiếm nở càng lâu
                  </span>
                </div>

                {incubatingEggs.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500">
                    Chưa có trứng nào trong lồng ấp. Hãy bấm <strong>&ldquo;Random Trứng Ngay (1.000 MindCoins)&rdquo;</strong> hoặc đưa trứng từ túi đồ vào lồng ấp!
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {incubatingEggs.map((eggPet) => {
                      const cd = getEggCountdownInfo(eggPet);
                      const sp = PET_SPECIES_CATALOG.find(
                        (s) => s.speciesCode === eggPet.speciesCode
                      );
                      return (
                        <div
                          key={eggPet.id}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <PetStageAnimatedFrame
                                imageUrl={sp?.imageUrl || MASCOT_MIMO_URL}
                                petName={eggPet.nickname}
                                stage="Egg"
                                element={eggPet.element}
                                rarity={eggPet.rarity}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {eggPet.nickname}
                                </p>
                                <p className="text-xs text-slate-500">
                                  Độ hiếm:{' '}
                                  <strong className="text-[#8861D9]">
                                    {eggPet.rarity}
                                  </strong>{' '}
                                  · Hệ {eggPet.element}
                                </p>
                              </div>
                            </div>

                            {cd.isReady ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleAction({
                                    action: 'hatch_pet',
                                    petId: eggPet.id,
                                  })
                                }
                                className="px-3.5 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Đã đủ giờ · Nở ngay!</span>
                              </button>
                            ) : (
                              <div className="text-right shrink-0">
                                <div className="text-sm font-mono font-extrabold text-[#3975DC] tabular-nums">
                                  Còn {formatCountdownMMSS(cd.remainingSeconds)}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  Đang ấp ({cd.progressPercent}%)
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Progress Bar */}
                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                cd.isReady ? 'bg-emerald-500' : 'bg-[#3975DC]'
                              }`}
                              style={{ width: `${cd.progressPercent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Bảng Xếp Hạng Độ Hiếm Của Trứng & Thời Gian Nở */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
                  <Trophy className="w-4 h-4 text-amber-600" />
                  <span>Quy chuẩn thời gian ấp theo cấp bậc độ hiếm</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900">
                  Bảng Xếp Hạng Độ Hiếm Của Trứng & Thời Gian Nở
                </h3>
                <p className="text-xs text-slate-500">
                  Trứng có phẩm chất càng hiếm thì thời gian ấp nở càng lâu. Thời gian đếm ngược luôn được duy trì ngay cả khi bạn thoát trang hoặc tắt máy.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Hạng</th>
                      <th className="py-2.5 px-3">Độ hiếm & Các loài thú</th>
                      <th className="py-2.5 px-3">Tỷ lệ ra</th>
                      <th className="py-2.5 px-3">Thời gian nở</th>
                      <th className="py-2.5 px-3 text-right">Đang sở hữu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {EGG_RARITY_RANKING.map((tier) => {
                      const ownedCount = pets.filter(
                        (p) =>
                          String(p.rarity).toLowerCase() ===
                          tier.rarity.toLowerCase()
                      ).length;

                      return (
                        <tr key={tier.rarity} className="hover:bg-slate-50/80">
                          <td className="py-3 px-3 font-mono font-bold text-slate-800 tabular-nums">
                            #{tier.rank}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">
                              {tier.vietnameseTitle}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                              {tier.featuredSpeciesNames}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-[#8861D9] tabular-nums">
                            {tier.dropRatePercent}%
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-[#3975DC] tabular-nums">
                            {tier.hatchDurationLabel}
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-slate-800 tabular-nums">
                            {ownedCount} thú/trứng
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex items-center justify-between gap-3">
                <span>
                  Tổng số thú cưng & trứng trong bộ sưu tập của bạn:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {pets.length}
                  </strong>
                </span>
                <span className="text-[#3975DC] font-semibold">
                  Đồng bộ thời gian thực trên máy chủ
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BỘ SƯU TẬP THÚ CƯNG & HIỆU ỨNG TIẾN HÓA 4 CẤP ĐỘ */}
      {activeSubTab === 'collection' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Hatched Pet Roster */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-full">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Thú cưng đã nở ({hatchedPets.length})
                </h3>
                {incubatingEggs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('egg_center')}
                    className="text-xs font-semibold text-[#3975DC] hover:underline"
                  >
                    Xem {incubatingEggs.length} trứng đang ấp →
                  </button>
                )}
              </div>

              {hatchedPets.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-3">
                  <p>
                    Bạn chưa có thú cưng nào đã nở. Hãy chuyển sang mục{' '}
                    <strong>Mua Trứng & Lồng Ấp</strong> để ấp nở thú cưng nhé!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('egg_center')}
                    className="px-4 py-2 bg-[#3975DC] text-white text-xs font-semibold rounded-xl"
                  >
                    Đến Lồng Ấp Trứng
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hatchedPets.map((pet) => {
                    const sp = PET_SPECIES_CATALOG.find(
                      (s) => s.speciesCode === pet.speciesCode
                    );
                    const isSelected = selectedPet?.id === pet.id;

                    return (
                      <button
                        key={pet.id}
                        type="button"
                        onClick={() => {
                          setSelectedPetId(pet.id);
                          setPreviewStageOverride(null);
                          setIsRenaming(false);
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                          isSelected
                            ? 'border-[#3975DC] bg-[#3975DC]/5'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                          <ResilientImage
                            src={getPetImageForStage(sp || pet, pet.stage)}
                            alt={pet.nickname}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {pet.nickname}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {pet.rarity} · Hệ {pet.element}
                          </p>
                          <p className="text-xs font-medium text-[#8861D9] mt-0.5">
                            {pet.stage} · Cấp {pet.level}{' '}
                            {pet.isCompanion ? '· Đồng hành' : ''}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Animated Stage Showcase, Interactive Evolution Preview, Feeding & Accessories */}
          <div className="lg:col-span-7">
            {selectedPet ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 h-full flex flex-col justify-between space-y-6">
                <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
                  {/* Living Stage-Specific Animated Portrait Frame */}
                  <div className="flex flex-col items-center space-y-3">
                    <PetStageAnimatedFrame
                      imageUrl={speciesInfo?.imageUrl || MASCOT_MIMO_URL}
                      petName={
                        previewStageOverride
                          ? speciesInfo?.stages[previewStageOverride] ||
                            selectedPet.nickname
                          : selectedPet.nickname
                      }
                      stage={displayedStage}
                      element={selectedPet.element}
                      rarity={selectedPet.rarity}
                      level={selectedPet.level}
                      size="lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const currentSt =
                          (selectedPet.stage as EvolutionStageType) || 'Baby';
                        const nextSt: EvolutionStageType =
                          currentSt === 'Egg'
                            ? 'Baby'
                            : currentSt === 'Baby'
                            ? 'Teen'
                            : 'Legendary';
                        triggerEvolutionCeremonyForPet(
                          selectedPet,
                          currentSt === 'Legendary' ? 'Teen' : currentSt,
                          nextSt,
                          selectedPet.level,
                          `Trải nghiệm hiệu ứng biến hình tiến hóa của loài ${speciesInfo?.name}!`
                        );
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-[#8861D9]/10 text-[#8861D9] hover:bg-[#8861D9]/20 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Xem Nghi Thức Tiến Hóa</span>
                    </button>
                  </div>

                  <div className="flex-1 space-y-3 w-full">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>Hệ {selectedPet.element}</span>
                      <span aria-hidden="true">·</span>
                      <span>Độ hiếm: {selectedPet.rarity}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#8861D9]">
                        {displayedStageMeta.auraTitle}
                      </span>
                    </div>

                    {!isRenaming ? (
                      <div className="flex items-center gap-3">
                        <h3 className="text-2xl font-bold text-slate-900">
                          {previewStageOverride
                            ? `${
                                speciesInfo?.stages[previewStageOverride] ||
                                selectedPet.nickname
                              } (Xem thử ${previewStageOverride})`
                            : selectedPet.nickname}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingText(selectedPet.nickname);
                            setIsRenaming(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                          title="Đặt tên thú cưng"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 max-w-xs">
                        <input
                          type="text"
                          value={renamingText}
                          onChange={(e) => setRenamingText(e.target.value)}
                          className="px-3 py-1.5 text-sm font-semibold border border-slate-300 rounded-lg w-full"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await handleAction({
                              action: 'rename_pet',
                              petId: selectedPet.id,
                              nickname: renamingText,
                            });
                            setIsRenaming(false);
                          }}
                          className="p-2 bg-[#3975DC] text-white rounded-lg"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {displayedStageMeta.description}
                    </p>

                    {selectedPet.equippedAccessory && (
                      <p className="text-xs font-semibold text-[#3975DC]">
                        Phụ kiện đang đeo: {selectedPet.equippedAccessory}
                      </p>
                    )}

                    {/* XP & Level Progress */}
                    <div className="pt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-700">
                          Cấp độ hiện tại: {selectedPet.level} ({selectedPet.stage})
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {selectedPet.xp} XP tích lũy (Mỗi 100 XP tăng 1 cấp)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#3975DC] transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              selectedPet.xp % 100 || 25
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interactive 4-Stage Visual Comparison Grid (Egg -> Baby -> Teen -> Legendary) */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#3975DC]" />
                      <span>
                        Hình dáng thú cưng ở 4 trạng thái tiến hóa khác nhau (Bấm vào để xem chi tiết):
                      </span>
                    </p>
                    {previewStageOverride && (
                      <button
                        type="button"
                        onClick={() => setPreviewStageOverride(null)}
                        className="text-[11px] font-semibold text-[#3975DC] hover:underline"
                      >
                        Quay về trạng thái thực tế ({selectedPet.stage})
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs">
                    {(['Egg', 'Baby', 'Teen', 'Legendary'] as const).map(
                      (st) => {
                        const isCurrentOwnedStage = selectedPet.stage === st;
                        const isCurrentlyPreviewed = displayedStage === st;
                        const meta = STAGE_ANIMATION_META[st];
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              setPreviewStageOverride(
                                st === selectedPet.stage ? null : st
                              )
                            }
                            className={`p-3 rounded-xl border transition-all flex flex-col items-center justify-between space-y-2 ${
                              isCurrentlyPreviewed
                                ? 'border-[#8861D9] bg-[#8861D9]/10 text-[#8861D9] shadow-sm ring-1 ring-[#8861D9]'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            <div className="w-full flex items-center justify-between text-[11px]">
                              <span className="font-extrabold">{meta.shortTitle}</span>
                              {isCurrentOwnedStage && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                                  Hiện tại
                                </span>
                              )}
                            </div>

                            <PetStageAnimatedFrame
                              imageUrl={speciesInfo?.imageUrl || MASCOT_MIMO_URL}
                              petName={speciesInfo?.stages[st] || selectedPet.nickname}
                              stage={st}
                              element={selectedPet.element}
                              rarity={selectedPet.rarity}
                              size="sm"
                            />

                            <div className="w-full text-center space-y-0.5">
                              <div className="text-[11px] font-bold text-slate-900 truncate">
                                {speciesInfo?.stages[st]}
                              </div>
                              <div className="text-[10px] text-slate-500 leading-tight line-clamp-2">
                                {meta.appearanceTrait}
                              </div>
                            </div>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Action Controls: Companion, Evolve, Feed, Accessories */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-3">
                    {!selectedPet.isCompanion && selectedPet.stage !== 'Egg' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleAction({
                            action: 'set_companion',
                            petId: selectedPet.id,
                          })
                        }
                        className="px-4 py-2.5 bg-[#3975DC] text-white text-xs font-semibold rounded-xl hover:bg-[#2f63be] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Heart className="w-4 h-4" />
                        Chọn làm thú cưng đồng hành
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleAction({
                          action: 'evolve_pet',
                          petId: selectedPet.id,
                        })
                      }
                      className="px-4 py-2.5 bg-[#8861D9] text-white text-xs font-semibold rounded-xl hover:bg-[#734bc4] disabled:opacity-40 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      {selectedPet.stage === 'Baby'
                        ? `Tiến hóa ngay lên Teen (Cấp ${
                            speciesInfo?.evolveLevels.Teen || 3
                          })`
                        : selectedPet.stage === 'Teen'
                        ? `Tiến hóa ngay lên Legendary (Cấp ${
                            speciesInfo?.evolveLevels.Legendary || 6
                          })`
                        : 'Đột phá Hào Quang Legendary (+1 Cấp)'}
                    </button>

                    {selectedPet.stage !== 'Egg' &&
                      foodItems.map((food) => (
                        <button
                          key={food.id}
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleAction({
                              action: 'feed_pet',
                              petId: selectedPet.id,
                              itemCode: food.itemCode,
                            })
                          }
                          className="px-3.5 py-2.5 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0"
                        >
                          Cho ăn {food.itemName} (Còn {food.quantity})
                        </button>
                      ))}
                  </div>

                  {/* Accessory Selector */}
                  {selectedPet.stage !== 'Egg' && accessoryItems.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <span className="text-xs font-semibold text-slate-600">
                        Trang bị phụ kiện:
                      </span>
                      {accessoryItems.map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleAction({
                              action: 'equip_accessory',
                              petId: selectedPet.id,
                              accessoryName: acc.itemName,
                            })
                          }
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 hover:border-[#3975DC] text-slate-700"
                        >
                          {acc.itemName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* TAB 3: CỬA HÀNG VẬT PHẨM (CHỈ HIỂN THỊ THỨC ĂN & PHỤ KIỆN THÚ CƯNG) */}
      {activeSubTab === 'shop' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Cửa Hàng Thức Ăn & Phụ Kiện Thú Cưng
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Đổi thức ăn tăng XP và phụ kiện trang trí bằng MindCoins tích lũy từ việc giải Toán. (Để mua hoặc quay trứng, vui lòng chọn mục &ldquo;Mua Trứng & Lồng Ấp&rdquo;).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {shopNonEggCatalog.map((item) => (
              <div
                key={item.itemCode}
                className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Loại:{' '}
                      {item.itemType === 'food'
                        ? 'Thức ăn tăng XP'
                        : 'Phụ kiện trang trí'}
                    </span>
                    <span className="font-semibold text-[#8861D9]">
                      Độ hiếm: {item.rarity}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900">
                    {item.itemName}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-bold text-amber-700 tabular-nums">
                    {item.priceCoins} MindCoins
                  </span>
                  <button
                    type="button"
                    disabled={busy || mindCoins < item.priceCoins}
                    onClick={() => handleShop(item.itemCode, 'buy')}
                    className="px-4 py-2 bg-[#3975DC] text-white text-xs font-semibold rounded-xl hover:bg-[#2f63be] disabled:opacity-40 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Đổi vật phẩm
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: TỪ ĐIỂN TIẾN HÓA (HIỂN THỊ ĐẦY ĐỦ 4 TRẠNG THÁI CỦA TỪNG LOÀI THÚ CƯNG) */}
      {activeSubTab === 'codex' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Từ Điển 13 Loài Thú Cưng Ở 4 Trạng Thái Khác Nhau (Egg → Baby → Teen → Legendary)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              So sánh trực quan hình dáng biến đổi của từng loài thú cưng qua 4 trạng thái: Trứng nguyên tố (Egg), Ấu thú nhỏ nhắn (Baby), Chiến thú pháp trận (Teen) và Thần thú có cánh & vương miện (Legendary).
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {PET_SPECIES_CATALOG.map((sp) => (
              <div
                key={sp.speciesCode}
                className="p-5 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4 bg-white"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#8861D9]">
                        Hệ {sp.element} · Độ hiếm: {sp.rarity} · Thời gian ấp:{' '}
                        {Math.round(getEggHatchDurationSeconds(sp.rarity) / 60)} phút
                      </p>
                      <h4 className="text-base font-bold text-slate-900 mt-0.5">
                        {sp.name}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCeremonyData({
                          species: sp,
                          fromStage: 'Teen',
                          toStage: 'Legendary',
                          newLevel: sp.evolveLevels.Legendary,
                          titleMessage: `Trình chiếu hiệu ứng biến hình sang trạng thái Huyền Thoại của ${sp.name} (${sp.stages.Legendary})!`,
                        })
                      }
                      className="py-1.5 px-3 rounded-xl bg-[#8861D9]/10 text-[#8861D9] hover:bg-[#8861D9]/20 text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Xem tiến hóa</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {sp.description}
                  </p>

                  {/* 4 Visual States Side-by-Side for this Species */}
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {(['Egg', 'Baby', 'Teen', 'Legendary'] as const).map(
                      (st) => (
                        <div
                          key={st}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col items-center text-center space-y-1.5"
                        >
                          <span className="text-[10px] font-extrabold text-slate-700">
                            {st === 'Egg'
                              ? '1. Trứng'
                              : st === 'Baby'
                              ? '2. Baby'
                              : st === 'Teen'
                              ? '3. Teen'
                              : '4. Legendary'}
                          </span>
                          <PetStageAnimatedFrame
                            imageUrl={sp.imageUrl}
                            petName={sp.stages[st]}
                            stage={st}
                            element={sp.element}
                            rarity={sp.rarity}
                            size="sm"
                          />
                          <span className="text-[10px] font-bold text-slate-900 leading-tight line-clamp-2">
                            {sp.stages[st]}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
