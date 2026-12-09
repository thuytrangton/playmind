import {
  INITIAL_MATH_TOPICS,
  INITIAL_QUESTIONS,
  PET_SPECIES_CATALOG,
  SHOP_CATALOG,
  RANDOM_EGG_PRICE_COINS,
  EGG_RARITY_RANKING,
  getEggHatchDurationSeconds,
} from '../data/seedData.ts';
import {
  FULL_GRADE_1_TO_12_TOPICS,
  FULL_UNIQUE_QUESTIONS,
  normalizePromptForDedup,
  generateDynamicUniqueTopicAndQuestions,
  buildUniqueQuestionForTopicAndDifficulty,
} from '../data/curriculumGenerator.ts';
import { QuestionItem } from '../features/quiz/QuizArena.tsx';

const TOPICS_STORAGE_KEY = 'playmind_static_topics_v1';
const QUESTIONS_STORAGE_KEY = 'playmind_static_questions_v1';
const DASHBOARD_STORAGE_KEY = 'playmind_static_dashboard_v1';

export function isApiJsonOk(res: Response): boolean {
  if (!res.ok) return false;
  const contentType = res.headers.get('content-type') || '';
  return contentType.includes('application/json');
}

function getLevelTier(grade: number): string {
  if (grade <= 5) return 'Tiểu học';
  if (grade <= 9) return 'THCS';
  return 'THPT';
}

export function ensureStaticCurriculumAndQuestions(): {
  topics: any[];
  questions: QuestionItem[];
} {
  let topics: any[] = [];
  let questions: QuestionItem[] = [];

  try {
    const rawTopics = localStorage.getItem(TOPICS_STORAGE_KEY);
    const rawQuestions = localStorage.getItem(QUESTIONS_STORAGE_KEY);
    if (rawTopics && rawQuestions) {
      const parsedTopics = JSON.parse(rawTopics);
      const parsedQuestions = JSON.parse(rawQuestions);
      if (Array.isArray(parsedTopics) && parsedTopics.length > 0 && Array.isArray(parsedQuestions) && parsedQuestions.length > 0) {
        return { topics: parsedTopics, questions: parsedQuestions };
      }
    }
  } catch {
    // rebuild below
  }

  // 1. Build full Grade 1-12 topics
  const seenTopicCodes = new Set<string>();
  const combinedTopics = [...FULL_GRADE_1_TO_12_TOPICS, ...INITIAL_MATH_TOPICS];
  let topicIdCounter = 1;
  for (const t of combinedTopics) {
    if (!seenTopicCodes.has(t.code)) {
      seenTopicCodes.add(t.code);
      topics.push({
        id: topicIdCounter++,
        ...t,
      });
    }
  }

  // 2. Build unique initial questions
  const seenPrompts = new Set<string>();
  const combinedQuestions = [...FULL_UNIQUE_QUESTIONS, ...INITIAL_QUESTIONS];
  let qIdCounter = 1;
  for (const q of combinedQuestions) {
    const norm = normalizePromptForDedup(q.prompt);
    if (!seenPrompts.has(norm)) {
      seenPrompts.add(norm);
      questions.push({
        id: qIdCounter++,
        topicCode: q.topicCode,
        gradeLevel: q.gradeLevel,
        levelTier: q.levelTier || getLevelTier(q.gradeLevel),
        lessonTitle: q.lessonTitle || 'Bài tập tự luyện',
        difficulty: q.difficulty || 'easy',
        questionType: q.questionType || 'mcq',
        prompt: q.prompt,
        optionsJson: q.optionsJson || '[]',
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        hintText: q.hintText || 'Đọc kỹ đề và tính toán cẩn thận.',
        basePoints: q.basePoints || 25,
        suggestedSeconds: q.suggestedSeconds || 30,
        approvalStatus: q.approvalStatus || 'approved',
        sourceNote: 'Nội dung mẫu minh họa theo chương trình Toán Lớp 1–12',
      });
    }
  }

  // 3. Ensure every topic has at least 2 unique questions for each difficulty ('easy', 'medium', 'hard')
  const difficulties: Array<'easy' | 'medium' | 'hard'> = ['easy', 'medium', 'hard'];
  for (let tIdx = 0; tIdx < topics.length; tIdx++) {
    const t = topics[tIdx];
    for (const diff of difficulties) {
      const currentCount = questions.filter(
        (q) => q.topicCode === t.code && q.difficulty === diff
      ).length;
      const needed = Math.max(0, 2 - currentCount);
      for (let k = 0; k < needed; k++) {
        const built = buildUniqueQuestionForTopicAndDifficulty(
          t.code,
          t.gradeLevel,
          t.title,
          diff,
          seenPrompts,
          tIdx * 13 + k * 7 + (diff === 'easy' ? 1 : diff === 'medium' ? 2 : 3)
        );
        questions.push({
          id: qIdCounter++,
          ...built,
          sourceNote: 'Nội dung phân hóa theo mức độ (Không trùng lặp)',
        });
      }
    }
  }

  try {
    localStorage.setItem(TOPICS_STORAGE_KEY, JSON.stringify(topics));
    localStorage.setItem(QUESTIONS_STORAGE_KEY, JSON.stringify(questions));
  } catch {
    // ignore storage quota errors
  }

  return { topics, questions };
}

export function getStaticDashboardData(): any {
  try {
    const raw = localStorage.getItem(DASHBOARD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.profile && Array.isArray(parsed.pets)) {
        return parsed;
      }
    }
  } catch {
    // initialize default below
  }

  const initialDashboard = {
    profile: {
      uid: 'demo-student-uid',
      email: 'hocsinh.demo@playmind.edu.vn',
      displayName: 'Minh Khôi (Lớp 5A)',
      role: 'student',
      gradeLevel: 5,
      levelTier: 'Tiểu học',
      xp: 340,
      mindCoins: 2420,
      streakDays: 5,
      activePetId: 1,
    },
    pets: [
      {
        id: 1,
        userUid: 'demo-student-uid',
        speciesCode: 'mimo_star',
        nickname: 'MIMO Sao Mai',
        element: 'Cosmic',
        rarity: 'Epic',
        stage: 'Baby',
        level: 2,
        xp: 80,
        equippedAccessory: 'Kính Học Giả Thông Thái',
        isCompanion: true,
        obtainedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      },
      {
        id: 2,
        userUid: 'demo-student-uid',
        speciesCode: 'aqua_fin',
        nickname: 'Trứng Giọt Sương',
        element: 'Aqua',
        rarity: 'Rare',
        stage: 'Egg',
        level: 1,
        xp: 0,
        equippedAccessory: '',
        isCompanion: false,
        obtainedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      },
    ],
    inventory: [
      {
        id: 1,
        itemCode: 'egg_common_nature',
        itemName: 'Trứng Mầm Nguyên Tố',
        itemType: 'egg',
        rarity: 'Common',
        quantity: 1,
      },
      {
        id: 2,
        itemCode: 'food_star_berry',
        itemName: 'Quả Sao Trí Tuệ (+50 XP Pet)',
        itemType: 'food',
        rarity: 'Common',
        quantity: 3,
      },
      {
        id: 3,
        itemCode: 'acc_scholar_glasses',
        itemName: 'Kính Học Giả Thông Thái',
        itemType: 'accessory',
        rarity: 'Rare',
        quantity: 1,
      },
    ],
    history: [],
    completedQuestionIds: [],
    transactions: [],
    studentClasses: [],
    studentAssignments: [],
  };

  saveStaticDashboardData(initialDashboard);
  return initialDashboard;
}

export function saveStaticDashboardData(data: any) {
  try {
    localStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function staticUpdateProfileGrade(gradeLevel: number) {
  const dash = getStaticDashboardData();
  dash.profile.gradeLevel = gradeLevel;
  dash.profile.levelTier = getLevelTier(gradeLevel);
  saveStaticDashboardData(dash);
  return dash.profile;
}

export function staticDeleteQuestionById(questionId: number) {
  const { topics, questions } = ensureStaticCurriculumAndQuestions();
  const nextQuestions = questions.filter((q) => q.id !== questionId);
  try {
    localStorage.setItem(TOPICS_STORAGE_KEY, JSON.stringify(topics));
    localStorage.setItem(QUESTIONS_STORAGE_KEY, JSON.stringify(nextQuestions));
  } catch {
    // ignore
  }
  const dash = getStaticDashboardData();
  if (!dash.completedQuestionIds.includes(questionId)) {
    dash.completedQuestionIds.push(questionId);
    saveStaticDashboardData(dash);
  }
}

export function staticAutoGenerateMissingQuestions(payload: {
  gradeLevel: number;
  topicCode: string;
  difficulty: string;
}) {
  const { topics, questions } = ensureStaticCurriculumAndQuestions();
  const cleanGrade =
    payload.gradeLevel >= 1 && payload.gradeLevel <= 12
      ? Math.round(payload.gradeLevel)
      : 5;

  const gradeTopics = topics.filter((t) => t.gradeLevel === cleanGrade);
  let targetTopic =
    gradeTopics.find((t) => t.code === payload.topicCode) || gradeTopics[0];

  if (!targetTopic) {
    return staticAutoGenerateTopicAndQuestions(cleanGrade);
  }

  const seenPrompts = new Set<string>(
    questions.map((q) => normalizePromptForDedup(q.prompt))
  );

  const reqDiff = payload.difficulty;
  const diffs: Array<'easy' | 'medium' | 'hard'> =
    reqDiff === 'easy' || reqDiff === 'medium' || reqDiff === 'hard'
      ? [reqDiff, reqDiff, reqDiff]
      : ['easy', 'medium', 'hard'];

  let maxId = questions.reduce((acc, q) => Math.max(acc, q.id || 0), 1000);
  const created: QuestionItem[] = [];

  for (let i = 0; i < diffs.length; i++) {
    const built = buildUniqueQuestionForTopicAndDifficulty(
      targetTopic.code,
      cleanGrade,
      targetTopic.title,
      diffs[i],
      seenPrompts,
      (Date.now() % 10000) + i * 19 + cleanGrade * 7
    );
    const newQ: QuestionItem = {
      id: ++maxId,
      ...built,
      sourceNote: 'Tự động tạo khi phát hiện thiếu câu hỏi (Không trùng lặp)',
    };
    questions.push(newQ);
    created.push(newQ);
  }

  try {
    localStorage.setItem(QUESTIONS_STORAGE_KEY, JSON.stringify(questions));
  } catch {
    // ignore
  }

  return {
    topic: targetTopic,
    questions: created,
  };
}

export function staticAutoGenerateTopicAndQuestions(gradeLevel: number) {
  const { topics, questions } = ensureStaticCurriculumAndQuestions();
  const cleanGrade =
    gradeLevel >= 1 && gradeLevel <= 12 ? Math.round(gradeLevel) : 5;

  const existingTopicCodes = new Set<string>(topics.map((t) => t.code));
  const existingPrompts = new Set<string>(
    questions.map((q) => normalizePromptForDedup(q.prompt))
  );

  const generated = generateDynamicUniqueTopicAndQuestions(
    cleanGrade,
    existingTopicCodes,
    existingPrompts
  );

  const nextTopicId =
    topics.reduce((acc, t) => Math.max(acc, t.id || 0), 100) + 1;
  const topicRecord = {
    id: nextTopicId,
    ...generated.newTopic,
  };
  topics.push(topicRecord);

  let maxQId = questions.reduce((acc, q) => Math.max(acc, q.id || 0), 1000);
  const createdQuestions: QuestionItem[] = [];
  for (const q of generated.newQuestions) {
    const newQ: QuestionItem = {
      id: ++maxQId,
      ...q,
      sourceNote: 'Tự động sinh mới theo chuẩn kiến thức (Không trùng lặp)',
    };
    questions.push(newQ);
    createdQuestions.push(newQ);
  }

  try {
    localStorage.setItem(TOPICS_STORAGE_KEY, JSON.stringify(topics));
    localStorage.setItem(QUESTIONS_STORAGE_KEY, JSON.stringify(questions));
  } catch {
    // ignore
  }

  return {
    topic: topicRecord,
    questions: createdQuestions,
  };
}

function normalizeMathAnswer(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/,/g, '.')
    .toLowerCase();
}

export function staticSubmitQuizSession(payload: {
  sessionKey: string;
  gradeLevel: number;
  topicCode: string;
  gameMode: string;
  durationSeconds: number;
  untimedMode?: boolean;
  submissions: Array<{
    questionId: number;
    userAnswer: string;
    timeSpentSeconds: number;
    prompt?: string;
    correctAnswer?: string;
    explanation?: string;
    difficulty?: string;
    basePoints?: number;
    suggestedSeconds?: number;
  }>;
}) {
  const { topics, questions } = ensureStaticCurriculumAndQuestions();
  const questionMap = new Map(questions.map((q) => [q.id, q]));
  const dash = getStaticDashboardData();

  let correctCount = 0;
  let totalScore = 0;
  const details: any[] = [];
  const completedIdsInSession = new Set<number>();

  for (const sub of payload.submissions) {
    const dbQ = questionMap.get(sub.questionId);
    const qPrompt = dbQ?.prompt || sub.prompt || '';
    const qCorrectAnswer = dbQ?.correctAnswer || sub.correctAnswer || '';
    const qExplanation = dbQ?.explanation || sub.explanation || '';
    const qDifficulty = dbQ?.difficulty || sub.difficulty || 'easy';
    const qBasePoints = dbQ?.basePoints || sub.basePoints || 25;
    const qSuggestedSeconds = dbQ?.suggestedSeconds || sub.suggestedSeconds || 30;

    const isCorrect =
      normalizeMathAnswer(sub.userAnswer) === normalizeMathAnswer(qCorrectAnswer);

    let pointsAwarded = 0;
    if (isCorrect) {
      correctCount += 1;
      const diffMultiplier =
        qDifficulty === 'hard' ? 1.4 : qDifficulty === 'medium' ? 1.15 : 1.0;
      const timeRatio = payload.untimedMode
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              (qSuggestedSeconds - sub.timeSpentSeconds * 0.5) / qSuggestedSeconds
            )
          );
      const timeBonus = Math.round(qBasePoints * 0.15 * timeRatio);
      pointsAwarded = Math.round(qBasePoints * diffMultiplier) + timeBonus;
      totalScore += pointsAwarded;
    }

    details.push({
      questionId: sub.questionId,
      prompt: qPrompt,
      userAnswer: sub.userAnswer,
      correctAnswer: qCorrectAnswer,
      isCorrect,
      explanation: qExplanation,
      pointsAwarded,
    });

    completedIdsInSession.add(sub.questionId);
  }

  // Remove completed questions from static questions pool
  const remainingQuestions = questions.filter(
    (q) => !completedIdsInSession.has(q.id)
  );
  try {
    localStorage.setItem(TOPICS_STORAGE_KEY, JSON.stringify(topics));
    localStorage.setItem(
      QUESTIONS_STORAGE_KEY,
      JSON.stringify(remainingQuestions)
    );
  } catch {
    // ignore
  }

  const totalQuestions = Math.max(1, details.length);
  const accuracyRatio = correctCount / totalQuestions;
  const xpEarned = Math.min(
    180,
    correctCount * 15 + (accuracyRatio >= 0.8 ? 25 : 10)
  );
  const coinsEarned = Math.min(
    150,
    correctCount * 12 + (accuracyRatio === 1 ? 30 : 5)
  );

  dash.profile.xp = (dash.profile.xp || 0) + xpEarned;
  dash.profile.mindCoins = (dash.profile.mindCoins || 0) + coinsEarned;

  const companion = dash.pets.find((p: any) => p.isCompanion) || dash.pets[0];
  if (companion) {
    companion.xp = (companion.xp || 0) + Math.round(xpEarned * 0.8);
    companion.level = Math.max(
      companion.level || 1,
      Math.floor(companion.xp / 100) + 1
    );
  }

  for (const id of completedIdsInSession) {
    if (!dash.completedQuestionIds.includes(id)) {
      dash.completedQuestionIds.push(id);
    }
  }

  const sessionRecord = {
    id: Date.now(),
    sessionKey: payload.sessionKey,
    gradeLevel: payload.gradeLevel,
    topicCode: payload.topicCode,
    gameMode: payload.gameMode,
    totalQuestions,
    correctCount,
    score: totalScore,
    xpEarned,
    coinsEarned,
    durationSeconds: payload.durationSeconds,
    createdAt: new Date().toISOString(),
  };

  dash.history = [sessionRecord, ...(dash.history || []).slice(0, 14)];
  saveStaticDashboardData(dash);

  return {
    alreadySubmitted: false,
    session: sessionRecord,
    details,
  };
}

export function staticHandlePetAction(payload: {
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
}) {
  const dash = getStaticDashboardData();
  const targetPet = dash.pets.find((p: any) => p.id === payload.petId);
  if (!targetPet) {
    throw new Error('Không tìm thấy thú cưng.');
  }

  if (payload.action === 'set_companion') {
    dash.pets.forEach((p: any) => {
      p.isCompanion = p.id === targetPet.id;
    });
    dash.profile.activePetId = targetPet.id;
    saveStaticDashboardData(dash);
    return { message: `Đã chọn ${targetPet.nickname} làm thú cưng đồng hành!` };
  }

  if (payload.action === 'rename_pet' && payload.nickname) {
    targetPet.nickname = payload.nickname.trim().slice(0, 30);
    saveStaticDashboardData(dash);
    return { message: 'Đã đổi tên thú cưng thành công!' };
  }

  if (payload.action === 'equip_accessory') {
    targetPet.equippedAccessory = payload.accessoryName || '';
    saveStaticDashboardData(dash);
    return { message: 'Đã cập nhật phụ kiện cho thú cưng!' };
  }

  if (payload.action === 'hatch_pet' && targetPet.stage === 'Egg') {
    const requiredSeconds = getEggHatchDurationSeconds(targetPet.rarity);
    const obtainedMs = targetPet.obtainedAt
      ? new Date(targetPet.obtainedAt).getTime()
      : 0;
    const elapsedSeconds = Math.floor((Date.now() - obtainedMs) / 1000);
    if (elapsedSeconds < requiredSeconds) {
      const remaining = requiredSeconds - elapsedSeconds;
      const mins = Math.floor(remaining / 60);
      const secs = remaining % 60;
      throw new Error(
        `Trứng ${targetPet.nickname} vẫn đang ấp đếm ngược. Còn ${
          mins > 0 ? `${mins} phút ` : ''
        }${secs} giây nữa mới nở!`
      );
    }
    const species = PET_SPECIES_CATALOG.find(
      (s) => s.speciesCode === targetPet.speciesCode
    );
    targetPet.stage = 'Baby';
    targetPet.nickname = species?.stages.Baby || targetPet.nickname;
    targetPet.level = 1;
    targetPet.xp = 25;
    saveStaticDashboardData(dash);
    return {
      message: `Chúc mừng! Trứng đã nở thành ${targetPet.nickname} (Giai đoạn Baby)!`,
    };
  }

  if (payload.action === 'feed_pet') {
    if (targetPet.stage === 'Egg') {
      throw new Error('Hãy chờ trứng nở thành Baby rồi mới cho ăn nhé!');
    }
    const foodCode = payload.itemCode || 'food_star_berry';
    const invItem = dash.inventory.find((i: any) => i.itemCode === foodCode);
    if (!invItem || invItem.quantity <= 0) {
      throw new Error('Bạn chưa có thức ăn này trong túi đồ.');
    }
    const shopInfo = SHOP_CATALOG.find((s) => s.itemCode === foodCode);
    const xpGain = shopInfo?.xpBoost || 50;
    invItem.quantity -= 1;
    targetPet.xp = (targetPet.xp || 0) + xpGain;
    targetPet.level = Math.max(
      targetPet.level || 1,
      Math.floor(targetPet.xp / 100) + 1
    );
    saveStaticDashboardData(dash);
    return {
      message: `${targetPet.nickname} đã nhận +${xpGain} XP (Cấp ${targetPet.level})!`,
    };
  }

  if (payload.action === 'evolve_pet') {
    const species = PET_SPECIES_CATALOG.find(
      (s) => s.speciesCode === targetPet.speciesCode
    );
    if (targetPet.stage === 'Egg') {
      targetPet.stage = 'Baby';
      targetPet.nickname = species?.stages.Baby || targetPet.nickname;
      targetPet.level = Math.max(targetPet.level, 1);
      targetPet.xp = Math.max(targetPet.xp, 50);
    } else if (targetPet.stage === 'Baby') {
      const reqLevel = species?.evolveLevels.Teen || 3;
      targetPet.stage = 'Teen';
      targetPet.nickname = species?.stages.Teen || targetPet.nickname;
      targetPet.level = Math.max(targetPet.level, reqLevel);
      targetPet.xp = Math.max(targetPet.xp, (reqLevel - 1) * 100);
    } else if (targetPet.stage === 'Teen') {
      const reqLevel = species?.evolveLevels.Legendary || 6;
      targetPet.stage = 'Legendary';
      targetPet.nickname = species?.stages.Legendary || targetPet.nickname;
      targetPet.level = Math.max(targetPet.level, reqLevel);
      targetPet.xp = Math.max(targetPet.xp, (reqLevel - 1) * 100);
    } else {
      targetPet.stage = 'Legendary';
      targetPet.nickname = species?.stages.Legendary || targetPet.nickname;
      targetPet.level = (targetPet.level || 6) + 1;
      targetPet.xp = (targetPet.xp || 500) + 100;
    }
    saveStaticDashboardData(dash);
    return {
      message: `Tiến hóa rực rỡ! Thú cưng đã tiến hóa lên ${targetPet.nickname} (${targetPet.stage} · Cấp ${targetPet.level})!`,
      evolvedPet: targetPet,
    };
  }

  throw new Error('Thao tác thú cưng không hợp lệ.');
}

export function staticHandleShopTransaction(payload: {
  itemCode: string;
  mode: 'buy' | 'hatch_inventory_egg' | 'roll_random_egg_1000';
}) {
  const dash = getStaticDashboardData();

  if (payload.mode === 'roll_random_egg_1000') {
    if (dash.profile.mindCoins < RANDOM_EGG_PRICE_COINS) {
      throw new Error(
        `Bạn cần ${RANDOM_EGG_PRICE_COINS} MindCoins để quay Random Trứng (Hiện có ${dash.profile.mindCoins} MindCoins).`
      );
    }
    dash.profile.mindCoins -= RANDOM_EGG_PRICE_COINS;
    const roll = Math.random() * 100;
    let rolledRarity: 'Legendary' | 'Epic' | 'Rare' | 'Common' = 'Common';
    if (roll < 7) rolledRarity = 'Legendary';
    else if (roll < 25) rolledRarity = 'Epic';
    else if (roll < 55) rolledRarity = 'Rare';

    const pool = PET_SPECIES_CATALOG.filter((p) => p.rarity === rolledRarity);
    const chosen =
      pool[Math.floor(Math.random() * pool.length)] || PET_SPECIES_CATALOG[0];
    const rankConfig = EGG_RARITY_RANKING.find(
      (r) => r.rarity === rolledRarity
    );

    const newPet = {
      id: Date.now(),
      userUid: dash.profile.uid,
      speciesCode: chosen.speciesCode,
      nickname: chosen.stages.Egg,
      element: chosen.element,
      rarity: rolledRarity,
      stage: 'Egg',
      level: 1,
      xp: 0,
      isCompanion: false,
      obtainedAt: new Date().toISOString(),
    };
    dash.pets.push(newPet);
    saveStaticDashboardData(dash);
    return {
      message: `Quay thành công (-1.000 MindCoins)! Bạn nhận được ${chosen.stages.Egg} — Độ hiếm: ${
        rankConfig?.vietnameseTitle || rolledRarity
      }!`,
      newPet,
    };
  }

  if (payload.mode === 'buy') {
    const item = SHOP_CATALOG.find((s) => s.itemCode === payload.itemCode);
    if (!item) throw new Error('Vật phẩm không tồn tại.');
    if (dash.profile.mindCoins < item.priceCoins) {
      throw new Error(
        `Bạn cần ${item.priceCoins} MindCoins (Hiện có ${dash.profile.mindCoins} MindCoins).`
      );
    }
    dash.profile.mindCoins -= item.priceCoins;
    const existing = dash.inventory.find(
      (i: any) => i.itemCode === payload.itemCode
    );
    if (existing) {
      existing.quantity += 1;
    } else {
      dash.inventory.push({
        id: Date.now(),
        itemCode: item.itemCode,
        itemName: item.itemName,
        itemType: item.itemType,
        rarity: item.rarity,
        quantity: 1,
      });
    }
    saveStaticDashboardData(dash);
    return { message: `Đã đổi thành công ${item.itemName}!` };
  }

  const eggItem = dash.inventory.find(
    (i: any) => i.itemCode === payload.itemCode
  );
  if (!eggItem || eggItem.quantity <= 0) {
    throw new Error('Bạn không còn trứng này trong túi đồ.');
  }
  eggItem.quantity -= 1;
  const chosen =
    PET_SPECIES_CATALOG[
      Math.floor(Math.random() * PET_SPECIES_CATALOG.length)
    ];
  const newPet = {
    id: Date.now(),
    userUid: dash.profile.uid,
    speciesCode: chosen.speciesCode,
    nickname: chosen.stages.Egg,
    element: chosen.element,
    rarity: chosen.rarity,
    stage: 'Egg',
    level: 1,
    xp: 0,
    isCompanion: false,
    obtainedAt: new Date().toISOString(),
  };
  dash.pets.push(newPet);
  saveStaticDashboardData(dash);
  return {
    message: `Đã đưa ${chosen.stages.Egg} vào lồng ấp!`,
    newPet,
  };
}

export function getStaticLeaderboard() {
  const dash = getStaticDashboardData();
  const entries = [
    {
      id: 1,
      displayName: dash.profile.displayName || 'Minh Khôi (Lớp 5A)',
      gradeLevel: dash.profile.gradeLevel || 5,
      levelTier: dash.profile.levelTier || 'Tiểu học',
      streakDays: dash.profile.streakDays || 5,
      xp: dash.profile.xp || 340,
    },
    {
      id: 2,
      displayName: 'Bảo Ngọc (Lớp 5B)',
      gradeLevel: 5,
      levelTier: 'Tiểu học',
      streakDays: 7,
      xp: 620,
    },
    {
      id: 3,
      displayName: 'Gia Huy (Lớp 8A)',
      gradeLevel: 8,
      levelTier: 'THCS',
      streakDays: 6,
      xp: 540,
    },
    {
      id: 4,
      displayName: 'Khánh Linh (Lớp 12A1)',
      gradeLevel: 12,
      levelTier: 'THPT',
      streakDays: 9,
      xp: 890,
    },
  ];
  return entries.sort((a, b) => b.xp - a.xp);
}
