import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Crown,
  Flame,
  Droplets,
  Leaf,
  Stars,
  ArrowRight,
  X,
  Zap,
  Shield,
  Heart,
} from 'lucide-react';
import { ResilientImage } from '../../components/ResilientImage.tsx';
import {
  PetSpeciesConfig,
  getPetImageForStage,
} from '../../data/seedData.ts';

export type EvolutionStageType = 'Egg' | 'Baby' | 'Teen' | 'Legendary';

interface ElementVisualTheme {
  primaryColor: string;
  secondaryColor: string;
  ringBorder: string;
  glowBg: string;
  badgeBg: string;
  particleColor: string;
  label: string;
}

export const ELEMENT_THEMES: Record<string, ElementVisualTheme> = {
  Cosmic: {
    primaryColor: '#8861D9',
    secondaryColor: '#3975DC',
    ringBorder: 'border-purple-400',
    glowBg: 'from-purple-500/30 via-indigo-500/20 to-amber-400/25',
    badgeBg: 'bg-purple-600 text-white',
    particleColor: 'bg-purple-400',
    label: 'Hệ Vũ Trụ (Cosmic)',
  },
  Aqua: {
    primaryColor: '#0284C7',
    secondaryColor: '#38BDF8',
    ringBorder: 'border-sky-400',
    glowBg: 'from-sky-500/30 via-cyan-400/20 to-blue-500/25',
    badgeBg: 'bg-sky-600 text-white',
    particleColor: 'bg-sky-400',
    label: 'Hệ Thủy Ngọc (Aqua)',
  },
  Flame: {
    primaryColor: '#EA580C',
    secondaryColor: '#F59E0B',
    ringBorder: 'border-orange-400',
    glowBg: 'from-orange-500/30 via-amber-500/20 to-rose-500/25',
    badgeBg: 'bg-orange-600 text-white',
    particleColor: 'bg-amber-400',
    label: 'Hệ Hỏa Quang (Flame)',
  },
  Nature: {
    primaryColor: '#059669',
    secondaryColor: '#34D399',
    ringBorder: 'border-emerald-400',
    glowBg: 'from-emerald-500/30 via-teal-400/20 to-lime-400/25',
    badgeBg: 'bg-emerald-600 text-white',
    particleColor: 'bg-emerald-400',
    label: 'Hệ Rừng Xanh (Nature)',
  },
};

export const STAGE_ANIMATION_META: Record<
  EvolutionStageType,
  {
    vietnameseRank: string;
    shortTitle: string;
    auraTitle: string;
    appearanceTrait: string;
    description: string;
    scaleBadge: string;
  }
> = {
  Egg: {
    vietnameseRank: 'Cấp 1 · Trứng Linh Hồn (Egg)',
    shortTitle: 'Cấp 1: Trứng (Egg)',
    auraTitle: 'Hình Dáng Quả Trứng Nguyên Tố Trên Tổ Ấp',
    appearanceTrait: 'Hình quả trứng cổ ngữ phát sáng trên tổ ấp',
    description:
      'Cấp đầu tiên: Thú cưng ở hình dạng quả trứng nguyên tố đặt trên ổ ấp ma thuật, lắc lư theo nhịp đập chờ nở.',
    scaleBadge: 'Giai đoạn Trứng Ấp',
  },
  Baby: {
    vietnameseRank: 'Cấp 2 · Ấu Thú Sơ Sinh (Baby)',
    shortTitle: 'Cấp 2: Baby',
    auraTitle: 'Hình Dáng Thú Nhỏ Chibi Vừa Nở Từ Vỏ Trứng',
    appearanceTrait: 'Thú non chibi ngồi trong nửa vỏ trứng vỡ',
    description:
      'Cấp 2 (Baby): Quả trứng nứt đôi, thú con sơ sinh nhỏ nhắn đáng yêu ngồi trong nửa vỏ trứng với mầm nguyên tố trên đầu.',
    scaleBadge: 'Mốc Cấp 1 – 2',
  },
  Teen: {
    vietnameseRank: 'Cấp 3 · Chiến Thú Trưởng Thành (Teen)',
    shortTitle: 'Cấp 3: Teen',
    auraTitle: 'Hình Dáng Thú Trưởng Thành & Pháp Trận',
    appearanceTrait: 'Thú trưởng thành hoàn chỉnh + Vòng pháp trận',
    description:
      'Cấp 3 (Teen): Thú cưng thoát khỏi vỏ trứng, phát triển hình thái trưởng thành đặc trưng của loài cùng vòng tròn pháp trận xoay quanh.',
    scaleBadge: 'Mốc Cấp 3 – 5',
  },
  Legendary: {
    vietnameseRank: 'Cấp 4 · Thần Thú Huyền Thoại (Legendary)',
    shortTitle: 'Cấp 4: Legendary',
    auraTitle: 'Hình Dáng Thần Thú Có Cánh Vàng & Vương Miện',
    appearanceTrait: 'Thần thú thức tỉnh có cánh lớn & vương miện',
    description:
      'Cấp 4 (Legendary): Tiến hóa tối thượng thành Thần Thú uy nghi với đôi cánh ánh sáng khổng lồ, đội vương miện hoàng kim và hào quang tinh vân.',
    scaleBadge: 'Mốc Cấp 6+',
  },
};

export const ElementIcon: React.FC<{ element: string; className?: string }> = ({
  element,
  className = 'w-4 h-4',
}) => {
  if (element === 'Aqua') return <Droplets className={className} />;
  if (element === 'Flame') return <Flame className={className} />;
  if (element === 'Nature') return <Leaf className={className} />;
  return <Stars className={className} />;
};

interface PetStageAnimatedFrameProps {
  imageUrl: string;
  petName: string;
  stage: EvolutionStageType;
  element: string;
  rarity: string;
  level?: number;
  size?: 'sm' | 'md' | 'lg';
}

export const PetStageAnimatedFrame: React.FC<PetStageAnimatedFrameProps> = ({
  imageUrl,
  petName,
  stage,
  element,
  level = 1,
  size = 'lg',
}) => {
  const theme = ELEMENT_THEMES[element] || ELEMENT_THEMES.Cosmic;

  // Automatically resolve the dedicated stage illustration for Egg, Baby, Teen, or Legendary!
  const stageSpecificArtworkUrl = getPetImageForStage(
    { imageUrl, element },
    stage
  );

  const containerDimensions =
    size === 'sm'
      ? 'w-20 h-20'
      : size === 'md'
      ? 'w-32 h-32'
      : 'w-52 h-52 sm:w-60 sm:h-60';

  const getInnerPortraitClass = () => {
    if (size === 'sm') {
      return 'w-16 h-16 rounded-2xl';
    }
    if (size === 'md') {
      return 'w-26 h-26 rounded-2xl';
    }
    return 'w-40 h-40 sm:w-44 sm:h-44 rounded-2xl';
  };

  // Stage-specific motion variants for the character portrait
  const getPortraitAnimation = () => {
    if (stage === 'Egg') {
      return {
        rotate: [-6, 6, -4, 4, 0],
        scale: [1, 1.04, 0.98, 1.03, 1],
        y: [0, -4, 0],
      };
    }
    if (stage === 'Baby') {
      return {
        y: [0, -10, 0],
        scale: [0.97, 1.04, 0.97],
        rotate: [-2.5, 2.5, -2.5],
      };
    }
    if (stage === 'Teen') {
      return {
        y: [0, -10, 0],
        scale: [1, 1.06, 1],
        rotate: [0, 1.5, -1.5, 0],
      };
    }
    // Legendary
    return {
      y: [0, -13, 0],
      scale: [1.02, 1.09, 1.02],
      rotate: [0, 2, -2, 0],
    };
  };

  const particlePositions = [
    { top: '8%', left: '14%', delay: 0 },
    { top: '10%', left: '82%', delay: 0.4 },
    { top: '78%', left: '10%', delay: 0.8 },
    { top: '80%', left: '84%', delay: 1.2 },
    { top: '48%', left: '4%', delay: 0.6 },
    { top: '45%', left: '92%', delay: 1.0 },
  ];

  return (
    <div
      className={`relative ${containerDimensions} flex items-center justify-center select-none shrink-0`}
    >
      {/* 1. Ambient Elemental Radial Aura */}
      <motion.div
        animate={{
          scale:
            stage === 'Legendary'
              ? [1, 1.25, 1]
              : stage === 'Teen'
              ? [1, 1.15, 1]
              : [1, 1.08, 1],
          opacity:
            stage === 'Legendary'
              ? [0.8, 1, 0.8]
              : stage === 'Teen'
              ? [0.6, 0.88, 0.6]
              : [0.35, 0.6, 0.35],
        }}
        transition={{
          duration: stage === 'Egg' ? 2.0 : 2.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={`absolute inset-2 rounded-3xl bg-gradient-to-tr ${theme.glowBg} blur-md`}
      />

      {/* 2. Stage === 'Teen' or 'Legendary': Outer Rotating Geometric Magic Circle */}
      {(stage === 'Teen' || stage === 'Legendary') && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            duration: stage === 'Legendary' ? 9 : 15,
            repeat: Infinity,
            ease: 'linear',
          }}
          className={`absolute inset-1.5 rounded-full border-2 border-dashed ${theme.ringBorder} opacity-80`}
        />
      )}

      {/* 3. Stage === 'Legendary': Counter-Rotating Golden Ring + Top Crown Badge */}
      {stage === 'Legendary' && (
        <>
          <motion.div
            animate={{ rotate: -360, scale: [0.96, 1.04, 0.96] }}
            transition={{
              rotate: { duration: 12, repeat: Infinity, ease: 'linear' },
              scale: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="absolute inset-0.5 rounded-3xl border-2 border-amber-400/90 shadow-lg"
          />

          {size !== 'sm' && (
            <motion.div
              animate={{ y: [0, -5, 0], scale: [1, 1.12, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-2.5 z-30 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-[10px] font-extrabold shadow-md border border-white flex items-center gap-1"
            >
              <Crown className="w-3.5 h-3.5 text-amber-900" />
              <span>CẤP 4 · THẦN THÚ</span>
            </motion.div>
          )}
        </>
      )}

      {/* 4. Floating Elemental Orbs */}
      {size !== 'sm' &&
        particlePositions
          .slice(0, stage === 'Legendary' ? 6 : stage === 'Teen' ? 4 : 3)
          .map((pos, idx) => (
            <motion.div
              key={idx}
              style={{ top: pos.top, left: pos.left }}
              animate={{
                y: [0, -12, 0],
                opacity: [0.35, 1, 0.35],
                scale:
                  stage === 'Legendary' ? [0.85, 1.35, 0.85] : [0.7, 1.15, 0.7],
              }}
              transition={{
                duration: 2.1,
                delay: pos.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className={`absolute z-20 w-2.5 h-2.5 rounded-full ${
                stage === 'Legendary' && idx % 2 === 0
                  ? 'bg-amber-400'
                  : theme.particleColor
              } shadow-sm`}
            />
          ))}

      {/* 5. Core Animated Pet Portrait — Uses Dedicated Stage Illustration */}
      <motion.div
        key={`${petName}-${stage}-${level}`}
        animate={getPortraitAnimation()}
        transition={{
          duration:
            stage === 'Egg'
              ? 1.7
              : stage === 'Baby'
              ? 2.0
              : stage === 'Teen'
              ? 2.5
              : 2.9,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={`relative z-10 ${getInnerPortraitClass()} overflow-hidden bg-white shadow-lg flex items-center justify-center ${
          stage === 'Legendary'
            ? 'border-2 border-amber-400 ring-4 ring-amber-400/35'
            : stage === 'Teen'
            ? 'border-2 border-[#8861D9] ring-4 ring-[#8861D9]/25'
            : stage === 'Baby'
            ? 'border-2 border-sky-400 ring-4 ring-sky-300/25'
            : 'border-2 border-amber-300 ring-4 ring-amber-200/30'
        }`}
      >
        <div className="relative w-full h-full">
          <ResilientImage src={stageSpecificArtworkUrl} alt={`${petName} (${stage})`} />

          {/* Corner Stage Badge for instant visual clarity */}
          {size !== 'sm' && stage === 'Egg' && (
            <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-slate-900/85 text-amber-300 text-[9px] font-extrabold shadow flex items-center gap-0.5">
              <Sparkles className="w-2.5 h-2.5" />
              <span>CẤP 1: TRỨNG</span>
            </div>
          )}

          {size !== 'sm' && stage === 'Baby' && (
            <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-pink-500 text-white text-[9px] font-extrabold shadow flex items-center gap-0.5">
              <Heart className="w-2.5 h-2.5 fill-current" />
              <span>CẤP 2: BABY</span>
            </div>
          )}

          {size !== 'sm' && stage === 'Teen' && (
            <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#8861D9] text-white text-[9px] font-extrabold shadow flex items-center gap-0.5">
              <Shield className="w-2.5 h-2.5" />
              <span>CẤP 3: TEEN</span>
            </div>
          )}

          {/* Shimmer Sweep Overlay for Teen & Legendary */}
          {(stage === 'Teen' || stage === 'Legendary') && (
            <motion.div
              animate={{ x: ['-130%', '230%'] }}
              transition={{
                duration: stage === 'Legendary' ? 2.4 : 3.6,
                repeat: Infinity,
                ease: 'easeInOut',
                repeatDelay: 1.0,
              }}
              className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent -skew-x-12"
            />
          )}
        </div>
      </motion.div>

      {/* 6. Stage Floor Aura Badge */}
      {size === 'lg' && (
        <motion.div
          animate={{ scale: [0.97, 1.03, 0.97] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute -bottom-2 z-30 px-3 py-1 rounded-xl text-[11px] font-extrabold shadow-sm flex items-center gap-1 ${
            stage === 'Legendary'
              ? 'bg-amber-500 text-slate-950'
              : stage === 'Teen'
              ? 'bg-[#8861D9] text-white'
              : stage === 'Baby'
              ? 'bg-[#3975DC] text-white'
              : 'bg-slate-800 text-white'
          }`}
        >
          <Sparkles className="w-3 h-3" />
          <span>
            {stage === 'Egg'
              ? 'CẤP 1: TRỨNG (EGG)'
              : stage === 'Baby'
              ? 'CẤP 2: ẤU THÚ (BABY)'
              : stage === 'Teen'
              ? 'CẤP 3: TRƯỞNG THÀNH (TEEN)'
              : 'CẤP 4: HUYỀN THOẠI (LEGENDARY)'}
          </span>
        </motion.div>
      )}
    </div>
  );
};

export interface EvolutionCeremonyData {
  species: PetSpeciesConfig;
  fromStage: EvolutionStageType;
  toStage: EvolutionStageType;
  newLevel: number;
  titleMessage: string;
}

interface EvolutionCeremonyModalProps {
  ceremony: EvolutionCeremonyData | null;
  onClose: () => void;
}

export const EvolutionCeremonyModal: React.FC<EvolutionCeremonyModalProps> = ({
  ceremony,
  onClose,
}) => {
  const [phase, setPhase] = useState<'charging' | 'burst' | 'revealed'>(
    'charging'
  );

  useEffect(() => {
    if (!ceremony) return;
    setPhase('charging');
    const t1 = setTimeout(() => setPhase('burst'), 1300);
    const t2 = setTimeout(() => setPhase('revealed'), 2100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [ceremony]);

  if (!ceremony) return null;

  const { species, fromStage, toStage, newLevel, titleMessage } = ceremony;
  const stageMeta = STAGE_ANIMATION_META[toStage];
  const fromName = species.stages[fromStage] || species.name;
  const toName = species.stages[toStage] || species.name;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="relative w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden text-center space-y-6"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
            aria-label="Đóng hiệu ứng"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header Pill */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#8861D9]/10 text-[#8861D9] text-xs font-extrabold">
            <Zap className="w-4 h-4" />
            <span>NGHI THỨC TIẾN HÓA HÌNH THÁI THÚ CƯNG</span>
          </div>

          {/* Phase-based Visual Centerpiece */}
          <div className="min-h-[260px] flex flex-col items-center justify-center relative py-4">
            {phase === 'charging' && (
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{
                  scale: [0.95, 1.12, 0.92, 1.2],
                  rotate: [0, -8, 8, -12, 12, 0],
                }}
                transition={{ duration: 1.25, ease: 'easeInOut' }}
                className="flex flex-col items-center space-y-4"
              >
                <PetStageAnimatedFrame
                  imageUrl={species.imageUrl}
                  petName={fromName}
                  stage={fromStage}
                  element={species.element}
                  rarity={species.rarity}
                  level={newLevel}
                  size="lg"
                />
                <p className="text-sm font-bold text-[#8861D9]">
                  Đang biến đổi hình dáng từ {fromName} ({fromStage})...
                </p>
              </motion.div>
            )}

            {phase === 'burst' && (
              <motion.div
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: [0.6, 1.5, 1.2], opacity: [1, 1, 0.9] }}
                transition={{ duration: 0.75, ease: 'easeOut' }}
                className="flex flex-col items-center justify-center space-y-4"
              >
                <div className="w-48 h-48 rounded-full bg-gradient-to-tr from-[#8861D9] via-amber-400 to-[#3975DC] flex items-center justify-center shadow-2xl">
                  <Sparkles className="w-20 h-20 text-white" />
                </div>
                <p className="text-base font-extrabold text-amber-600">
                  TIẾN HÓA SANG HÌNH DÁNG MỚI: {toStage.toUpperCase()}!
                </p>
              </motion.div>
            )}

            {phase === 'revealed' && (
              <motion.div
                initial={{ scale: 0.5, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 220,
                  damping: 16,
                }}
                className="flex flex-col items-center space-y-4"
              >
                <PetStageAnimatedFrame
                  imageUrl={species.imageUrl}
                  petName={toName}
                  stage={toStage}
                  element={species.element}
                  rarity={species.rarity}
                  level={newLevel}
                  size="lg"
                />

                <div className="space-y-1 pt-2">
                  <p className="text-xs font-bold text-[#8861D9]">
                    {stageMeta.vietnameseRank} · {stageMeta.auraTitle}
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {toName}
                  </h3>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    {titleMessage || stageMeta.description}
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          {/* Evolution Stage Transition Comparison Bar */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center gap-4 text-xs font-bold">
            <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600">
              {fromStage}: {fromName}
            </div>
            <ArrowRight className="w-4 h-4 text-[#8861D9]" />
            <div className="px-3 py-1.5 rounded-xl bg-[#8861D9] text-white shadow-sm">
              {toStage}: {toName} (Cấp {newLevel})
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setPhase('charging');
                setTimeout(() => setPhase('burst'), 1200);
                setTimeout(() => setPhase('revealed'), 1900);
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors"
            >
              Xem lại hiệu ứng
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-[#3975DC] text-white text-xs font-bold hover:bg-[#2f63be] transition-colors"
            >
              Tuyệt vời! Tiếp tục
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
