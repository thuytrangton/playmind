export interface PetSpeciesConfig {
  speciesCode: string;
  name: string;
  element: 'Aqua' | 'Flame' | 'Nature' | 'Cosmic';
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  imageUrl: string;
  description: string;
  stages: {
    Egg: string;
    Baby: string;
    Teen: string;
    Legendary: string;
  };
  evolveLevels: {
    Baby: number;
    Teen: number;
    Legendary: number;
  };
}

export const MASCOT_MIMO_URL = '/src/assets/images/mascot_mimo_avatar_1795921167238.jpg';

export const ELEMENT_STAGE_ARTWORKS: Record<
  'Cosmic' | 'Aqua' | 'Flame' | 'Nature',
  {
    Egg: string;
    Baby: string;
    Legendary: string;
  }
> = {
  Cosmic: {
    Egg: '/src/assets/images/stage_egg_cosmic_1796736117765.jpg',
    Baby: '/src/assets/images/stage_baby_cosmic_1796736120525.jpg',
    Legendary: '/src/assets/images/stage_legendary_cosmic_1796736161522.jpg',
  },
  Aqua: {
    Egg: '/src/assets/images/stage_egg_aqua_1796736118994.jpg',
    Baby: '/src/assets/images/stage_baby_aqua_1796736124739.jpg',
    Legendary: '/src/assets/images/stage_legendary_aqua_1796736161522.jpg',
  },
  Flame: {
    Egg: '/src/assets/images/stage_egg_flame_1796736120032.jpg',
    Baby: '/src/assets/images/stage_baby_flame_1796736126239.jpg',
    Legendary: '/src/assets/images/stage_legendary_flame_1796736165026.jpg',
  },
  Nature: {
    Egg: '/src/assets/images/stage_egg_nature_1796736122387.jpg',
    Baby: '/src/assets/images/stage_baby_nature_1796736124865.jpg',
    Legendary: '/src/assets/images/stage_legendary_nature_1796736167018.jpg',
  },
};

/**
 * Returns a completely distinct image illustration for each of the 4 evolution stages:
 * - Cấp 1 (Egg): Dedicated elemental egg resting in its magical nest
 * - Cấp 2 (Baby): Adorable newborn chibi baby hatching inside a broken eggshell
 * - Cấp 3 (Teen): The species' signature grown fantasy portrait
 * - Cấp 4 (Legendary): Majestic awakened celestial deity beast with golden wings & crown
 */
export function getPetImageForStage(
  speciesOrElement:
    | { imageUrl?: string; element?: string; speciesCode?: string }
    | undefined,
  stage: 'Egg' | 'Baby' | 'Teen' | 'Legendary' | string
): string {
  const elKey = (speciesOrElement?.element || 'Cosmic') as
    | 'Cosmic'
    | 'Aqua'
    | 'Flame'
    | 'Nature';
  const stageSet =
    ELEMENT_STAGE_ARTWORKS[elKey] || ELEMENT_STAGE_ARTWORKS.Cosmic;
  const baseSpeciesImg = speciesOrElement?.imageUrl || MASCOT_MIMO_URL;

  if (stage === 'Egg') {
    return stageSet.Egg;
  }
  if (stage === 'Baby') {
    return stageSet.Baby;
  }
  if (stage === 'Teen') {
    return baseSpeciesImg;
  }
  if (stage === 'Legendary') {
    return stageSet.Legendary;
  }
  return baseSpeciesImg;
}

export const PET_SPECIES_CATALOG: PetSpeciesConfig[] = [
  {
    speciesCode: 'mimo_star',
    name: 'MIMO Sao Mai',
    element: 'Cosmic',
    rarity: 'Epic',
    imageUrl: '/src/assets/images/mascot_mimo_avatar_1795921167238.jpg',
    description: 'Linh vật trí tuệ của vùng đất PlayMind, mang ngôi sao dẫn đường giúp học sinh khám phá quy luật Toán học.',
    stages: {
      Egg: 'Trứng Sao Tím',
      Baby: 'Mimo Tinh Nghịch',
      Teen: 'Mimo Thông Thái',
      Legendary: 'Mimo Tinh Vân Vương',
    },
    evolveLevels: { Baby: 1, Teen: 3, Legendary: 6 },
  },
  {
    speciesCode: 'aqua_fin',
    name: 'Aquafin Thủy Ngọc',
    element: 'Aqua',
    rarity: 'Rare',
    imageUrl: '/src/assets/images/pet_aqua_guardian_1795921167748.jpg',
    description: 'Vệ binh đại dương với vây pha lê trong suốt, yêu thích các bài toán phân số, tỉ lệ và đo lường đại lượng.',
    stages: {
      Egg: 'Trứng Giọt Sương',
      Baby: 'Aquafin Nhí',
      Teen: 'Aquafin Pha Lê',
      Legendary: 'Hải Long Thủy Ngọc',
    },
    evolveLevels: { Baby: 1, Teen: 3, Legendary: 6 },
  },
  {
    speciesCode: 'flame_kit',
    name: 'Ignis Hồ Ly Lửa',
    element: 'Flame',
    rarity: 'Epic',
    imageUrl: '/src/assets/images/pet_flame_fox_1795921169735.jpg',
    description: 'Hồ ly lửa nhanh nhạy với chiếc đuôi rực sáng, truyền cảm hứng tính nhẩm thần tốc trong chế độ Quick Math.',
    stages: {
      Egg: 'Trứng Hỏa Châu',
      Baby: 'Cáo Nhỏ Hồng Hoang',
      Teen: 'Hỏa Hồ Vương Miện',
      Legendary: 'Cửu Vĩ Thái Dương',
    },
    evolveLevels: { Baby: 1, Teen: 3, Legendary: 6 },
  },
  {
    speciesCode: 'nature_hoot',
    name: 'Sylvan Cú Rừng Xanh',
    element: 'Nature',
    rarity: 'Common',
    imageUrl: '/src/assets/images/pet_nature_owl_1795921169795.jpg',
    description: 'Chiến binh rừng già mang cổ ngữ thiên nhiên, chuyên gia giải mã quy luật dãy số và hình học phẳng.',
    stages: {
      Egg: 'Trứng Mầm Lá',
      Baby: 'Cú Non Lá Ngọc',
      Teen: 'Cú Học Giả Rừng Xanh',
      Legendary: 'Đại Bàng Cổ Thụ Sylvan',
    },
    evolveLevels: { Baby: 1, Teen: 3, Legendary: 6 },
  },
  {
    speciesCode: 'cosmic_drake',
    name: 'Nebula Tiểu Long Vũ Trụ',
    element: 'Cosmic',
    rarity: 'Legendary',
    imageUrl: '/src/assets/images/pet_cosmic_dragon_1795921171725.jpg',
    description: 'Rồng sao băng mang đôi cánh dải ngân hà, đồng hành cùng học sinh chinh phục đại số, hàm số và giải tích.',
    stages: {
      Egg: 'Trứng Thiên Hà',
      Baby: 'Tiểu Long Sao Băng',
      Teen: 'Tinh Long Ngân Hà',
      Legendary: 'Thần Long Vũ Trụ Nebula',
    },
    evolveLevels: { Baby: 1, Teen: 4, Legendary: 7 },
  },
  {
    speciesCode: 'aqua_turtle',
    name: 'Coralia Rùa Pha Lê',
    element: 'Aqua',
    rarity: 'Common',
    imageUrl: '/src/assets/images/pet_aqua_turtle_1795928065898.jpg',
    description: 'Rùa biển mang chiếc mai pha lê đa diện đối xứng, giúp học sinh nắm vững các bài toán chu vi, diện tích và hình học trực quan.',
    stages: {
      Egg: 'Trứng Ngọc Trai Xanh',
      Baby: 'Rùa Nhỏ Bọt Biển',
      Teen: 'Linh Quy Lam Ngọc',
      Legendary: 'Hải Vương Thần Quy Coralia',
    },
    evolveLevels: { Baby: 1, Teen: 3, Legendary: 6 },
  },
  {
    speciesCode: 'cosmic_cat',
    name: 'Astral Mèo Tinh Tú',
    element: 'Cosmic',
    rarity: 'Common',
    imageUrl: '/src/assets/images/pet_cosmic_cat_1795928070982.jpg',
    description: 'Mèo con mang bản đồ chòm sao và chiếc đuôi trăng lưỡi liềm, cực kỳ nhạy bén với các bài toán tìm quy luật số học.',
    stages: {
      Egg: 'Trứng Trăng Khuyết',
      Baby: 'Mèo Con Ánh Sao',
      Teen: 'Linh Miêu Chòm Sao',
      Legendary: 'Thiên Miêu Ngân Hà Astral',
    },
    evolveLevels: { Baby: 1, Teen: 3, Legendary: 6 },
  },
  {
    speciesCode: 'nature_deer',
    name: 'Verdant Nai Ngọc Lục Bảo',
    element: 'Nature',
    rarity: 'Rare',
    imageUrl: '/src/assets/images/pet_nature_deer_1795928065827.jpg',
    description: 'Hươu sao rừng thiêng với cặp sừng pha lê ngọc lục bảo phát sáng, truyền sự điềm tĩnh khi giải toán có lời văn.',
    stages: {
      Egg: 'Trứng Ngọc Rừng Xanh',
      Baby: 'Nai Nhỏ Sương Mai',
      Teen: 'Linh Lộc Lục Bảo',
      Legendary: 'Thần Lộc Đại Ngàn Verdant',
    },
    evolveLevels: { Baby: 1, Teen: 3, Legendary: 6 },
  },
  {
    speciesCode: 'flame_phoenix',
    name: 'Pyra Phượng Hoàng Lửa',
    element: 'Flame',
    rarity: 'Rare',
    imageUrl: '/src/assets/images/pet_flame_phoenix_1795928070236.jpg',
    description: 'Chim phượng hoàng nhỏ mang bộ lông hồng ngọc rực rỡ, biểu tượng cho tinh thần kiên trì vượt qua các bài toán khó.',
    stages: {
      Egg: 'Trứng Hồng Ngọc Lửa',
      Baby: 'Chim Non Hỏa Vũ',
      Teen: 'Chu Tước Ánh Dương',
      Legendary: 'Thần Điểu Bất Tử Pyra',
    },
    evolveLevels: { Baby: 1, Teen: 3, Legendary: 6 },
  },
  {
    speciesCode: 'aqua_penguin',
    name: 'Glacia Cánh Cụt Băng Tinh',
    element: 'Aqua',
    rarity: 'Epic',
    imageUrl: '/src/assets/images/pet_aqua_penguin_1795928067858.jpg',
    description: 'Học giả cánh cụt hoàng đế đội vương miện băng tinh đối xứng, bậc thầy về tọa độ, góc và hình học không gian.',
    stages: {
      Egg: 'Trứng Băng Tuyết',
      Baby: 'Cánh Cụt Bông Tuyết',
      Teen: 'Pháp Sư Băng Cực',
      Legendary: 'Đế Vương Băng Tinh Glacia',
    },
    evolveLevels: { Baby: 1, Teen: 4, Legendary: 6 },
  },
  {
    speciesCode: 'nature_panda',
    name: 'Bambusa Gấu Trúc Ngọc Bích',
    element: 'Nature',
    rarity: 'Epic',
    imageUrl: '/src/assets/images/pet_nature_panda_1795928071132.jpg',
    description: 'Hiền giả gấu trúc đeo bội ngọc bích cân bằng âm dương, chuyên gia giải phương trình, bất đẳng thức và tổ hợp.',
    stages: {
      Egg: 'Trứng Ngọc Trúc Lâm',
      Baby: 'Gấu Nhỏ Mầm Trúc',
      Teen: 'Học Giả Trúc Ngọc',
      Legendary: 'Đại Hiền Giả Bambusa',
    },
    evolveLevels: { Baby: 1, Teen: 4, Legendary: 6 },
  },
  {
    speciesCode: 'flame_lion',
    name: 'Solarius Sư Tử Thái Dương',
    element: 'Flame',
    rarity: 'Legendary',
    imageUrl: '/src/assets/images/pet_flame_lion_1795928066429.jpg',
    description: 'Vua sư tử bờm lửa hoàng kim mang vương miện ánh sao, dẫn đầu bảng xếp hạng tốc độ và bản lĩnh chinh phục Toán nâng cao.',
    stages: {
      Egg: 'Trứng Nhật Thực Vàng',
      Baby: 'Sư Tử Nhỏ Ánh Dương',
      Teen: 'Chiến Sư Hoàng Kim',
      Legendary: 'Thái Dương Thần Sư Solarius',
    },
    evolveLevels: { Baby: 1, Teen: 4, Legendary: 7 },
  },
  {
    speciesCode: 'cosmic_unicorn',
    name: 'Celestia Kỳ Lân Ngân Hà',
    element: 'Cosmic',
    rarity: 'Legendary',
    imageUrl: '/src/assets/images/pet_cosmic_unicorn_1795928067824.jpg',
    description: 'Kỳ lân có cánh mang chiếc sừng lăng kính bảy sắc cầu vồng và đôi cánh tinh vân, khơi nguồn sáng tạo Toán học đỉnh cao.',
    stages: {
      Egg: 'Trứng Lăng Kính Tinh Vân',
      Baby: 'Kỳ Lân Sao Mai',
      Teen: 'Thiên Mã Ánh Cực Quang',
      Legendary: 'Thần Mã Ngân Hà Celestia',
    },
    evolveLevels: { Baby: 1, Teen: 4, Legendary: 7 },
  },
];

export interface ShopItemConfig {
  itemCode: string;
  itemName: string;
  itemType: 'egg' | 'accessory' | 'food';
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  priceCoins: number;
  description: string;
  dropRatesNote?: string;
  xpBoost?: number;
}

export const SHOP_CATALOG: ShopItemConfig[] = [
  {
    itemCode: 'egg_common_nature',
    itemName: 'Trứng Mầm Nguyên Tố',
    itemType: 'egg',
    rarity: 'Common',
    priceCoins: 100,
    description: 'Ấp nở thú cưng bằng hoạt động học tập. Hoàn toàn miễn phí qua MindCoins tích lũy.',
    dropRatesNote: 'Tỷ lệ minh bạch: Common 55% · Rare 30% · Epic 12% · Legendary 3%',
  },
  {
    itemCode: 'egg_cosmic_star',
    itemName: 'Trứng Tinh Vân Kỳ Ảo',
    itemType: 'egg',
    rarity: 'Epic',
    priceCoins: 220,
    description: 'Trứng ánh sao chứa năng lượng vũ trụ, cơ hội cao nở ra thú cưng hệ Cosmic hoặc Flame.',
    dropRatesNote: 'Tỷ lệ minh bạch: Rare 40% · Epic 45% · Legendary 15%',
  },
  {
    itemCode: 'food_star_berry',
    itemName: 'Quả Sao Trí Tuệ (+50 XP Pet)',
    itemType: 'food',
    rarity: 'Common',
    priceCoins: 45,
    description: 'Thức ăn dinh dưỡng thưởng từ bài luyện tập giúp thú cưng tăng 50 XP trưởng thành.',
    xpBoost: 50,
  },
  {
    itemCode: 'food_golden_nectar',
    itemName: 'Mật Hoa Ánh Vàng (+150 XP Pet)',
    itemType: 'food',
    rarity: 'Rare',
    priceCoins: 120,
    description: 'Tinh chất mật hoa giúp thú cưng nhận ngay 150 XP để tiến gần mốc tiến hóa.',
    xpBoost: 150,
  },
  {
    itemCode: 'acc_scholar_glasses',
    itemName: 'Kính Học Giả Thông Thái',
    itemType: 'accessory',
    rarity: 'Rare',
    priceCoins: 90,
    description: 'Phụ kiện trang trí cho thú cưng đồng hành (Không cộng điểm gian lận học tập).',
  },
  {
    itemCode: 'acc_star_crown',
    itemName: 'Vương Miện Sao Băng',
    itemType: 'accessory',
    rarity: 'Epic',
    priceCoins: 180,
    description: 'Vương miện ánh sáng vinh danh người học kiên trì chuỗi 7 ngày.',
  },
  {
    itemCode: 'acc_galaxy_cape',
    itemName: 'Áo Choàng Ngân Hà',
    itemType: 'accessory',
    rarity: 'Legendary',
    priceCoins: 260,
    description: 'Trang phục kỳ ảo lấp lánh chòm sao dành cho thú cưng đã tiến hóa.',
  },
];

export const RANDOM_EGG_PRICE_COINS = 1000;

export interface EggRarityRankConfig {
  rank: number;
  rarity: 'Legendary' | 'Epic' | 'Rare' | 'Common';
  vietnameseTitle: string;
  eggName: string;
  dropRatePercent: number;
  hatchDurationSeconds: number;
  hatchDurationLabel: string;
  featuredSpeciesNames: string;
  badgeColor: string;
}

// Ranked from rarest (longest hatch duration) to most common (shortest hatch duration)
export const EGG_RARITY_RANKING: EggRarityRankConfig[] = [
  {
    rank: 1,
    rarity: 'Legendary',
    vietnameseTitle: 'Huyền Thoại (Legendary)',
    eggName: 'Trứng Thiên Hà & Thái Dương',
    dropRatePercent: 7,
    hatchDurationSeconds: 1800, // 30 phút
    hatchDurationLabel: '30 phút (1.800s)',
    featuredSpeciesNames:
      'Nebula Tiểu Long Vũ Trụ · Solarius Sư Tử Thái Dương · Celestia Kỳ Lân Ngân Hà',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  {
    rank: 2,
    rarity: 'Epic',
    vietnameseTitle: 'Sử Thi (Epic)',
    eggName: 'Trứng Sao Tím, Băng Tinh & Ngọc Bích',
    dropRatePercent: 18,
    hatchDurationSeconds: 600, // 10 phút
    hatchDurationLabel: '10 phút (600s)',
    featuredSpeciesNames:
      'MIMO Sao Mai · Ignis Hồ Ly Lửa · Glacia Cánh Cụt Băng Tinh · Bambusa Gấu Trúc Ngọc Bích',
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-300',
  },
  {
    rank: 3,
    rarity: 'Rare',
    vietnameseTitle: 'Hiếm (Rare)',
    eggName: 'Trứng Thủy Ngọc, Lục Bảo & Hồng Ngọc',
    dropRatePercent: 30,
    hatchDurationSeconds: 180, // 3 phút
    hatchDurationLabel: '3 phút (180s)',
    featuredSpeciesNames:
      'Aquafin Thủy Ngọc · Verdant Nai Ngọc Lục Bảo · Pyra Phượng Hoàng Lửa',
    badgeColor: 'bg-blue-100 text-blue-900 border-blue-300',
  },
  {
    rank: 4,
    rarity: 'Common',
    vietnameseTitle: 'Phổ Biến (Common)',
    eggName: 'Trứng Mầm Lá, Ngọc Trai & Trăng Khuyết',
    dropRatePercent: 45,
    hatchDurationSeconds: 60, // 1 phút
    hatchDurationLabel: '1 phút (60s)',
    featuredSpeciesNames:
      'Sylvan Cú Rừng Xanh · Coralia Rùa Pha Lê · Astral Mèo Tinh Tú',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
];

export function getEggHatchDurationSeconds(rarity: string): number {
  const found = EGG_RARITY_RANKING.find(
    (r) => r.rarity.toLowerCase() === String(rarity || '').toLowerCase()
  );
  return found ? found.hatchDurationSeconds : 60;
}

export const INITIAL_MATH_TOPICS = [
  // Tiểu học (Lớp 1 - 5)
  {
    code: 'G1_NUM_ADD',
    title: 'Số tự nhiên và Phép cộng, phép trừ trong phạm vi 100',
    gradeLevel: 1,
    levelTier: 'Tiểu học',
    description: 'Nhận biết số đếm, so sánh số và thực hiện phép cộng, trừ không nhớ trong phạm vi 100.',
    lessonOrder: 1,
  },
  {
    code: 'G1_GEO_SHAPES',
    title: 'Hình phẳng cơ bản và Đo độ dài',
    gradeLevel: 1,
    levelTier: 'Tiểu học',
    description: 'Nhận diện hình vuông, hình tròn, hình tam giác, hình chữ nhật và đơn vị xăng-ti-mét.',
    lessonOrder: 2,
  },
  {
    code: 'G2_MUL_DIV',
    title: 'Phép nhân, phép chia bảng 2 và 5 & Đại lượng thời gian',
    gradeLevel: 2,
    levelTier: 'Tiểu học',
    description: 'Làm quen với phép nhân, phép chia cơ bản, xem đồng hồ và giải toán có lời văn một bước.',
    lessonOrder: 1,
  },
  {
    code: 'G3_PERI_AREA',
    title: 'Chu vi, diện tích hình chữ nhật, hình vuông & Số có 4 chữ số',
    gradeLevel: 3,
    levelTier: 'Tiểu học',
    description: 'Tính chu vi, diện tích hình phẳng và rèn tư duy tìm quy luật dãy số tự nhiên.',
    lessonOrder: 1,
  },
  {
    code: 'G4_FRACTIONS',
    title: 'Phân số, các phép tính với phân số & Trung bình cộng',
    gradeLevel: 4,
    levelTier: 'Tiểu học',
    description: 'Rút gọn phân số, quy đồng mẫu số, cộng trừ phân số và giải bài toán tìm hai số khi biết tổng hiệu.',
    lessonOrder: 1,
  },
  {
    code: 'G5_DECIMALS_PCT',
    title: 'Số thập phân, Tỉ số phần trăm & Hình học thể tích',
    gradeLevel: 5,
    levelTier: 'Tiểu học',
    description: 'Các phép tính với số thập phân, bài toán tỉ số phần trăm, vận tốc quãng đường thời gian.',
    lessonOrder: 1,
  },

  // THCS (Lớp 6 - 9)
  {
    code: 'G6_INTEGERS_DIV',
    title: 'Số nguyên, Tính chia hết, ƯCLN và BCNN',
    gradeLevel: 6,
    levelTier: 'THCS',
    description: 'Tập hợp số nguyên, quy tắc dấu ngoặc, ước chung lớn nhất và bội chung nhỏ nhất.',
    lessonOrder: 1,
  },
  {
    code: 'G7_RATIONAL_RATIO',
    title: 'Số hữu tỉ, Tỉ lệ thức và Đại lượng tỉ lệ thuận',
    gradeLevel: 7,
    levelTier: 'THCS',
    description: 'Lũy thừa số hữu tỉ, tính chất dãy tỉ số bằng nhau và các trường hợp bằng nhau của tam giác.',
    lessonOrder: 1,
  },
  {
    code: 'G8_ALGEBRA_EQ',
    title: 'Hằng đẳng thức đáng nhớ, Phân thức đại số & Định lý Pythagore',
    gradeLevel: 8,
    levelTier: 'THCS',
    description: 'Bảy hằng đẳng thức đáng nhớ, phân tích đa thức thành nhân tử, phương trình bậc nhất một ẩn.',
    lessonOrder: 1,
  },
  {
    code: 'G9_QUADRATIC_SYS',
    title: 'Căn bậc hai, Hệ phương trình bậc nhất & Hệ thức Viète',
    gradeLevel: 9,
    levelTier: 'THCS',
    description: 'Biến đổi căn thức, giải hệ phương trình hai ẩn, phương trình bậc hai và tỉ số lượng giác góc nhọn.',
    lessonOrder: 1,
  },

  // THPT (Lớp 10 - 12)
  {
    code: 'G10_SETS_VECTORS',
    title: 'Mệnh đề, Tập hợp, Hàm số bậc hai và Vectơ trong mặt phẳng',
    gradeLevel: 10,
    levelTier: 'THPT',
    description: 'Khảo sát sự biến thiên hàm số bậc hai, bất phương trình bậc hai và tích vô hướng của hai vectơ.',
    lessonOrder: 1,
  },
  {
    code: 'G11_TRIG_COMB',
    title: 'Phương trình lượng giác, Dãy số cấp số & Tổ hợp - Xác suất',
    gradeLevel: 11,
    levelTier: 'THPT',
    description: 'Cấp số cộng, cấp số nhân, quy tắc đếm, hoán vị - chỉnh hợp - tổ hợp và giới hạn hàm số.',
    lessonOrder: 1,
  },
  {
    code: 'G12_CALCULUS_OXYZ',
    title: 'Đạo hàm khảo sát hàm số, Nguyên hàm Tích phân & Tọa độ Oxyz',
    gradeLevel: 12,
    levelTier: 'THPT',
    description: 'Cực trị hàm số, giá trị lớn nhất nhỏ nhất, tích phân ứng dụng và phương trình mặt phẳng, đường thẳng.',
    lessonOrder: 1,
  },
];

export const INITIAL_QUESTIONS = [
  // LỚP 1
  {
    topicCode: 'G1_NUM_ADD',
    gradeLevel: 1,
    levelTier: 'Tiểu học',
    lessonTitle: 'Phép cộng trong phạm vi 20',
    difficulty: 'easy',
    questionType: 'mcq',
    prompt: 'Kết quả của phép tính 12 + 5 là bao nhiêu?',
    optionsJson: JSON.stringify(['15', '16', '17', '18']),
    correctAnswer: '17',
    explanation: 'Ta tách 12 gồm 1 chục và 2 đơn vị. Lấy 2 + 5 = 7, thêm 1 chục được 17.',
    hintText: 'Em hãy cộng hàng đơn vị 2 + 5 trước nhé!',
    basePoints: 20,
    suggestedSeconds: 20,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G1_NUM_ADD',
    gradeLevel: 1,
    levelTier: 'Tiểu học',
    lessonTitle: 'So sánh và điền số',
    difficulty: 'medium',
    questionType: 'fill_number',
    prompt: 'Điền số thích hợp vào chỗ chấm: 25 + 14 = ...',
    optionsJson: JSON.stringify([]),
    correctAnswer: '39',
    explanation: 'Hàng đơn vị: 5 + 4 = 9. Hàng chục: 2 + 1 = 3. Vậy 25 + 14 = 39.',
    hintText: 'Cộng đơn vị với đơn vị, chục với chục.',
    basePoints: 25,
    suggestedSeconds: 25,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G1_GEO_SHAPES',
    gradeLevel: 1,
    levelTier: 'Tiểu học',
    lessonTitle: 'Nhận biết hình phẳng',
    difficulty: 'easy',
    questionType: 'true_false',
    prompt: 'Đúng hay Sai: Hình tam giác là hình có 3 cạnh và 3 góc?',
    optionsJson: JSON.stringify(['Đúng', 'Sai']),
    correctAnswer: 'Đúng',
    explanation: 'Chính xác! Mọi hình tam giác đều có đúng 3 cạnh và 3 đỉnh (góc).',
    hintText: 'Hãy đếm số cạnh của chiếc khăn quàng đỏ hoặc biển báo tam giác.',
    basePoints: 20,
    suggestedSeconds: 20,
    approvalStatus: 'sample',
  },

  // LỚP 2
  {
    topicCode: 'G2_MUL_DIV',
    gradeLevel: 2,
    levelTier: 'Tiểu học',
    lessonTitle: 'Bảng nhân 2 và bảng nhân 5',
    difficulty: 'easy',
    questionType: 'mcq',
    prompt: 'Mỗi túi có 5 viên bi. Hỏi 6 túi như vậy có tất cả bao nhiêu viên bi?',
    optionsJson: JSON.stringify(['25 viên bi', '30 viên bi', '35 viên bi', '11 viên bi']),
    correctAnswer: '30 viên bi',
    explanation: 'Số viên bi trong 6 túi là: 5 × 6 = 30 (viên bi).',
    hintText: 'Dùng phép nhân 5 × 6.',
    basePoints: 20,
    suggestedSeconds: 25,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G2_MUL_DIV',
    gradeLevel: 2,
    levelTier: 'Tiểu học',
    lessonTitle: 'Ghép phép tính với kết quả',
    difficulty: 'medium',
    questionType: 'matching',
    prompt: 'Ghép các phép tính ở cột trái với kết quả đúng ở cột phải:',
    optionsJson: JSON.stringify([
      { left: '5 × 4', right: '20' },
      { left: '18 : 2', right: '9' },
      { left: '2 × 8', right: '16' },
    ]),
    correctAnswer: '5 × 4=20|18 : 2=9|2 × 8=16',
    explanation: '5 × 4 = 20; 18 : 2 = 9; 2 × 8 = 16.',
    hintText: 'Nhẩm lại bảng nhân 2, bảng chia 2 và bảng nhân 5.',
    basePoints: 30,
    suggestedSeconds: 35,
    approvalStatus: 'sample',
  },

  // LỚP 3
  {
    topicCode: 'G3_PERI_AREA',
    gradeLevel: 3,
    levelTier: 'Tiểu học',
    lessonTitle: 'Chu vi và diện tích hình vuông',
    difficulty: 'medium',
    questionType: 'word_problem',
    prompt: 'Một tấm thiệp hình vuông có cạnh dài 8 cm. Diện tích của tấm thiệp đó là bao nhiêu cm²?',
    optionsJson: JSON.stringify(['32 cm²', '64 cm²', '16 cm²', '48 cm²']),
    correctAnswer: '64 cm²',
    explanation: 'Diện tích hình vuông bằng độ dài một cạnh nhân với chính nó: 8 × 8 = 64 (cm²).',
    hintText: 'Công thức diện tích hình vuông: S = cạnh × cạnh.',
    basePoints: 25,
    suggestedSeconds: 30,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G3_PERI_AREA',
    gradeLevel: 3,
    levelTier: 'Tiểu học',
    lessonTitle: 'Quy luật dãy số',
    difficulty: 'medium',
    questionType: 'ordering',
    prompt: 'Sắp xếp các số sau theo thứ tự từ bé đến lớn:',
    optionsJson: JSON.stringify(['3045', '2980', '3405', '3009']),
    correctAnswer: '2980,3009,3045,3405',
    explanation: 'So sánh hàng nghìn rồi đến hàng trăm, hàng chục: 2980 < 3009 < 3045 < 3405.',
    hintText: 'Số có chữ số hàng nghìn nhỏ hơn thì bé hơn.',
    basePoints: 30,
    suggestedSeconds: 35,
    approvalStatus: 'sample',
  },

  // LỚP 4
  {
    topicCode: 'G4_FRACTIONS',
    gradeLevel: 4,
    levelTier: 'Tiểu học',
    lessonTitle: 'Cộng hai phân số khác mẫu số',
    difficulty: 'medium',
    questionType: 'mcq',
    prompt: 'Kết quả rút gọn của phép cộng 1/3 + 1/6 là phân số nào?',
    optionsJson: JSON.stringify(['2/9', '1/2', '2/6', '5/6']),
    correctAnswer: '1/2',
    explanation: 'Quy đồng mẫu số: 1/3 = 2/6. Khi đó 2/6 + 1/6 = 3/6. Rút gọn 3/6 chia cả tử và mẫu cho 3 được 1/2.',
    hintText: 'Quy đồng 1/3 thành phân số có mẫu số là 6 rồi cộng và rút gọn.',
    basePoints: 25,
    suggestedSeconds: 30,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G4_FRACTIONS',
    gradeLevel: 4,
    levelTier: 'Tiểu học',
    lessonTitle: 'Tìm hai số khi biết Tổng và Hiệu',
    difficulty: 'hard',
    questionType: 'fill_number',
    prompt: 'Tổng của hai số là 84, hiệu của hai số là 16. Tìm số lớn.',
    optionsJson: JSON.stringify([]),
    correctAnswer: '50',
    explanation: 'Áp dụng công thức: Số lớn = (Tổng + Hiệu) : 2 = (84 + 16) : 2 = 100 : 2 = 50.',
    hintText: 'Số lớn = (Tổng + Hiệu) : 2.',
    basePoints: 30,
    suggestedSeconds: 35,
    approvalStatus: 'sample',
  },

  // LỚP 5
  {
    topicCode: 'G5_DECIMALS_PCT',
    gradeLevel: 5,
    levelTier: 'Tiểu học',
    lessonTitle: 'Tỉ số phần trăm trong thực tế',
    difficulty: 'medium',
    questionType: 'word_problem',
    prompt: 'Một lớp học có 40 học sinh, trong đó có 22 học sinh nữ. Hỏi số học sinh nữ chiếm bao nhiêu phần trăm số học sinh cả lớp?',
    optionsJson: JSON.stringify(['50%', '52%', '55%', '60%']),
    correctAnswer: '55%',
    explanation: 'Tỉ số phần trăm học sinh nữ là: (22 : 40) × 100% = 0,55 × 100% = 55%.',
    hintText: 'Lấy 22 chia cho 40 rồi nhân với 100.',
    basePoints: 25,
    suggestedSeconds: 30,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G5_DECIMALS_PCT',
    gradeLevel: 5,
    levelTier: 'Tiểu học',
    lessonTitle: 'Phép nhân và chia số thập phân',
    difficulty: 'medium',
    questionType: 'matching',
    prompt: 'Ghép mỗi phép tính số thập phân với kết quả đúng:',
    optionsJson: JSON.stringify([
      { left: '2,5 × 4', right: '10' },
      { left: '7,2 : 0,9', right: '8' },
      { left: '1,25 × 8', right: '10' },
      { left: '4,5 + 3,25', right: '7,75' },
    ]),
    correctAnswer: '2,5 × 4=10|7,2 : 0,9=8|1,25 × 8=10|4,5 + 3,25=7,75',
    explanation: '2,5 × 4 = 10; 7,2 : 0,9 = 72 : 9 = 8; 4,5 + 3,25 = 7,75.',
    hintText: 'Chú ý vị trí dấu phẩy khi nhân và chia số thập phân.',
    basePoints: 30,
    suggestedSeconds: 40,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G5_DECIMALS_PCT',
    gradeLevel: 5,
    levelTier: 'Tiểu học',
    lessonTitle: 'Chuyển động đều',
    difficulty: 'hard',
    questionType: 'fill_number',
    prompt: 'Một ô tô đi với vận tốc 60 km/giờ trong thời gian 2,5 giờ. Quãng đường ô tô đi được là bao nhiêu km?',
    optionsJson: JSON.stringify([]),
    correctAnswer: '150',
    explanation: 'Quãng đường S = v × t = 60 × 2,5 = 150 (km).',
    hintText: 'Áp dụng công thức S = v × t.',
    basePoints: 30,
    suggestedSeconds: 30,
    approvalStatus: 'sample',
  },

  // LỚP 6
  {
    topicCode: 'G6_INTEGERS_DIV',
    gradeLevel: 6,
    levelTier: 'THCS',
    lessonTitle: 'Phép tính với số nguyên âm',
    difficulty: 'medium',
    questionType: 'mcq',
    prompt: 'Tính giá trị của biểu thức: (-15) + 8 - (-12)',
    optionsJson: JSON.stringify(['-19', '5', '-5', '19']),
    correctAnswer: '5',
    explanation: 'Ta có (-15) + 8 = -7. Sau đó (-7) - (-12) = -7 + 12 = 5.',
    hintText: 'Trừ đi một số nguyên âm tức là cộng với số đối của nó.',
    basePoints: 25,
    suggestedSeconds: 30,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G6_INTEGERS_DIV',
    gradeLevel: 6,
    levelTier: 'THCS',
    lessonTitle: 'Ước chung lớn nhất',
    difficulty: 'medium',
    questionType: 'fill_number',
    prompt: 'Tìm Ước chung lớn nhất ƯCLN(24, 36).',
    optionsJson: JSON.stringify([]),
    correctAnswer: '12',
    explanation: 'Phân tích thừa số nguyên tố: 24 = 2³ · 3; 36 = 2² · 3². Vậy ƯCLN(24, 36) = 2² · 3 = 12.',
    hintText: 'Phân tích 24 và 36 ra thừa số nguyên tố rồi lấy tích các thừa số chung với số mũ nhỏ nhất.',
    basePoints: 30,
    suggestedSeconds: 35,
    approvalStatus: 'sample',
  },

  // LỚP 7
  {
    topicCode: 'G7_RATIONAL_RATIO',
    gradeLevel: 7,
    levelTier: 'THCS',
    lessonTitle: 'Tính chất dãy tỉ số bằng nhau',
    difficulty: 'medium',
    questionType: 'word_problem',
    prompt: 'Tìm hai số x, y biết x/3 = y/5 và x + y = 32.',
    optionsJson: JSON.stringify(['x = 12; y = 20', 'x = 15; y = 17', 'x = 9; y = 23', 'x = 10; y = 22']),
    correctAnswer: 'x = 12; y = 20',
    explanation: 'Áp dụng tính chất dãy tỉ số bằng nhau: x/3 = y/5 = (x + y)/(3 + 5) = 32/8 = 4. Suy ra x = 3 · 4 = 12 và y = 5 · 4 = 20.',
    hintText: 'Tính tỉ số chung (x + y) / (3 + 5).',
    basePoints: 25,
    suggestedSeconds: 35,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G7_RATIONAL_RATIO',
    gradeLevel: 7,
    levelTier: 'THCS',
    lessonTitle: 'Tổng ba góc của một tam giác',
    difficulty: 'easy',
    questionType: 'true_false',
    prompt: 'Đúng hay Sai: Trong một tam giác vuông, hai góc nhọn luôn phụ nhau (có tổng bằng 90°)?',
    optionsJson: JSON.stringify(['Đúng', 'Sai']),
    correctAnswer: 'Đúng',
    explanation: 'Vì tổng 3 góc trong tam giác bằng 180° mà góc vuông đã bằng 90° nên tổng hai góc nhọn còn lại bằng 90° (hai góc phụ nhau).',
    hintText: 'Tổng 3 góc trong một tam giác luôn bằng 180 độ.',
    basePoints: 20,
    suggestedSeconds: 20,
    approvalStatus: 'sample',
  },

  // LỚP 8
  {
    topicCode: 'G8_ALGEBRA_EQ',
    gradeLevel: 8,
    levelTier: 'THCS',
    lessonTitle: 'Hằng đẳng thức đáng nhớ & Định lý Pythagore',
    difficulty: 'medium',
    questionType: 'mcq',
    prompt: 'Cho tam giác ABC vuông tại A có AB = 6 cm, AC = 8 cm. Độ dài cạnh huyền BC là bao nhiêu?',
    optionsJson: JSON.stringify(['10 cm', '12 cm', '14 cm', '100 cm']),
    correctAnswer: '10 cm',
    explanation: 'Theo định lý Pythagore: BC² = AB² + AC² = 6² + 8² = 36 + 64 = 100. Suy ra BC = 10 cm.',
    hintText: 'Áp dụng định lý Pythagore: BC² = AB² + AC².',
    basePoints: 25,
    suggestedSeconds: 30,
    approvalStatus: 'sample',
  },
  {
    topicCode: 'G8_ALGEBRA_EQ',
    gradeLevel: 8,
    levelTier: 'THCS',
    lessonTitle: 'Sắp xếp bước giải phương trình bậc nhất',
    difficulty: 'medium',
    questionType: 'ordering',
    prompt: 'Sắp xếp các bước giải phương trình 3(x - 2) = 15 theo đúng thứ tự logic:',
    optionsJson: JSON.stringify([
      'Bước 1: Khai triển 3x - 6 = 15',
      'Bước 2: Chuyển vế 3x = 15 + 6 = 21',
      'Bước 3: Chia hai vế cho 3 được x = 7',
      'Bước 4: Kết luận tập nghiệm S = {7}',
    ]),
    correctAnswer: 'Bước 1: Khai triển 3x - 6 = 15,Bước 2: Chuyển vế 3x = 15 + 6 = 21,Bước 3: Chia hai vế cho 3 được x = 7,Bước 4: Kết luận tập nghiệm S = {7}',
    explanation: 'Trình tự chuẩn: Khai triển dấu ngoặc → Chuyển vế đổi dấu → Chia hệ số của ẩn → Kết luận nghiệm.',
    hintText: 'Khai triển ngoặc trước, chuyển vế rồi tìm x.',
    basePoints: 30,
    suggestedSeconds: 40,
    approvalStatus: 'sample',
  },

  // LỚP 9
  {
    topicCode: 'G9_QUADRATIC_SYS',
    gradeLevel: 9,
    levelTier: 'THCS',
    lessonTitle: 'Định lý Viète cho phương trình bậc hai',
    difficulty: 'medium',
    questionType: 'mcq',
    prompt: 'Gọi x₁, x₂ là hai nghiệm của phương trình x² - 7x + 10 = 0. Giá trị của tổng x₁ + x₂ và tích x₁·x₂ lần lượt là:',
    optionsJson: JSON.stringify([
      'x₁ + x₂ = 7; x₁·x₂ = 10',
      'x₁ + x₂ = -7; x₁·x₂ = 10',
      'x₁ + x₂ = 7; x₁·x₂ = -10',
      'x₁ + x₂ = 10; x₁·x₂ = 7',
    ]),
    correctAnswer: 'x₁ + x₂ = 7; x₁·x₂ = 10',
    explanation: 'Theo hệ thức Viète cho phương trình ax² + bx + c = 0 (với Δ = 49 - 40 = 9 > 0): x₁ + x₂ = -b/a = 7 và x₁·x₂ = c/a = 10.',
    hintText: 'Theo hệ thức Viète: S = -b/a và P = c/a.',
    basePoints: 25,
    suggestedSeconds: 30,
    approvalStatus: 'sample',
  },

  // LỚP 10
  {
    topicCode: 'G10_SETS_VECTORS',
    gradeLevel: 10,
    levelTier: 'THPT',
    lessonTitle: 'Đỉnh của Parabol bậc hai',
    difficulty: 'medium',
    questionType: 'mcq',
    prompt: 'Tọa độ đỉnh I của parabol (P): y = x² - 4x + 3 là:',
    optionsJson: JSON.stringify(['I(2; -1)', 'I(-2; 15)', 'I(4; 3)', 'I(2; 1)']),
    correctAnswer: 'I(2; -1)',
    explanation: 'Hoành độ đỉnh x_I = -b/(2a) = -(-4)/(2·1) = 2. Thay x = 2 vào hàm số: y_I = 2² - 4·2 + 3 = -1. Vậy đỉnh I(2; -1).',
    hintText: 'Hoành độ đỉnh x = -b / (2a).',
    basePoints: 25,
    suggestedSeconds: 35,
    approvalStatus: 'sample',
  },

  // LỚP 11
  {
    topicCode: 'G11_TRIG_COMB',
    gradeLevel: 11,
    levelTier: 'THPT',
    lessonTitle: 'Tổ hợp và Quy tắc đếm',
    difficulty: 'medium',
    questionType: 'fill_number',
    prompt: 'Một tổ học tập có 10 học sinh. Có bao nhiêu cách chọn ra một nhóm 3 học sinh để trực nhật (không phân biệt chức vụ)?',
    optionsJson: JSON.stringify([]),
    correctAnswer: '120',
    explanation: 'Số cách chọn 3 học sinh từ 10 học sinh không phân biệt thứ tự là tổ hợp chập 3 của 10: C(10, 3) = (10 × 9 × 8) / (3 × 2 × 1) = 120.',
    hintText: 'Tính tổ hợp C(10, 3) = 10! / (3! · 7!).',
    basePoints: 30,
    suggestedSeconds: 40,
    approvalStatus: 'sample',
  },

  // LỚP 12
  {
    topicCode: 'G12_CALCULUS_OXYZ',
    gradeLevel: 12,
    levelTier: 'THPT',
    lessonTitle: 'Cực trị của hàm số đa thức',
    difficulty: 'medium',
    questionType: 'mcq',
    prompt: 'Hàm số y = x³ - 3x + 2 đạt cực đại tại điểm có hoành độ x bằng bao nhiêu?',
    optionsJson: JSON.stringify(['x = -1', 'x = 1', 'x = 0', 'x = 2']),
    correctAnswer: 'x = -1',
    explanation: 'Ta có đạo hàm y\' = 3x² - 3 = 0 ⇔ x = -1 hoặc x = 1. Bảng biến thiên cho thấy y\' đổi dấu từ dương (+) sang âm (-) khi qua x = -1 nên hàm số đạt cực đại tại x = -1 (với y_CĐ = 4).',
    hintText: 'Tính đạo hàm y\' = 3x² - 3 và xét dấu y\'.',
    basePoints: 30,
    suggestedSeconds: 40,
    approvalStatus: 'sample',
  },
];
