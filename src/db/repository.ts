import { eq, and, desc, asc } from 'drizzle-orm';
import { db } from './index.ts';
import {
  users,
  classes,
  classMembers,
  mathTopics,
  questions,
  assignments,
  gameSessions,
  gameRooms,
  roomParticipants,
  userPets,
  userInventory,
  rewardTransactions,
} from './schema.ts';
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

let isSeededMemoryFlag = false;

export function getLevelTierForGrade(grade: number): string {
  if (grade <= 5) return 'Tiểu học';
  if (grade <= 9) return 'THCS';
  return 'THPT';
}

export async function ensureSeededDatabase() {
  if (isSeededMemoryFlag) return;
  try {
    // 1. Synchronize all 36+ comprehensive topics across Grades 1–12
    const existingTopics = await db.select().from(mathTopics);
    const existingTopicCodes = new Set(existingTopics.map((t) => t.code));
    const combinedTopics = [...FULL_GRADE_1_TO_12_TOPICS, ...INITIAL_MATH_TOPICS];

    for (const topic of combinedTopics) {
      if (!existingTopicCodes.has(topic.code)) {
        await db
          .insert(mathTopics)
          .values(topic)
          .onConflictDoNothing();
        existingTopicCodes.add(topic.code);
      }
    }

    // 2. Deduplicate any existing questions in DB & synchronize all 108+ unique questions
    const existingQuestions = await db
      .select()
      .from(questions)
      .orderBy(asc(questions.id));
    const seenPrompts = new Set<string>();

    for (const eqItem of existingQuestions) {
      const norm = normalizePromptForDedup(eqItem.prompt);
      if (seenPrompts.has(norm)) {
        // Remove duplicate question row from DB
        await db.delete(questions).where(eq(questions.id, eqItem.id));
      } else {
        seenPrompts.add(norm);
      }
    }

    const combinedSeedQuestions = [...FULL_UNIQUE_QUESTIONS, ...INITIAL_QUESTIONS];
    for (const q of combinedSeedQuestions) {
      const norm = normalizePromptForDedup(q.prompt);
      if (!seenPrompts.has(norm)) {
        await db.insert(questions).values({
          ...q,
          sourceNote: 'Nội dung mẫu minh họa (Chưa đối chiếu SGK chính thức)',
          creatorUid: 'system',
        });
        seenPrompts.add(norm);
      }
    }

    // 3. Ensure every topic has at least 2 unique questions for each difficulty level ('easy', 'medium', 'hard')
    // so changing difficulty always dynamically updates questions & question counts across every topic
    const allTopicsNow = await db.select().from(mathTopics);
    const allQuestionsNow = await db.select().from(questions);
    const difficultyLevels: Array<'easy' | 'medium' | 'hard'> = [
      'easy',
      'medium',
      'hard',
    ];

    for (let tIdx = 0; tIdx < allTopicsNow.length; tIdx++) {
      const t = allTopicsNow[tIdx];
      for (const diff of difficultyLevels) {
        const currentCount = allQuestionsNow.filter(
          (q) => q.topicCode === t.code && q.difficulty === diff
        ).length;

        const needed = Math.max(0, 2 - currentCount);
        for (let k = 0; k < needed; k++) {
          const newQ = buildUniqueQuestionForTopicAndDifficulty(
            t.code,
            t.gradeLevel,
            t.title,
            diff,
            seenPrompts,
            tIdx * 13 + k * 7 + (diff === 'easy' ? 1 : diff === 'medium' ? 2 : 3)
          );
          await db.insert(questions).values({
            ...newQ,
            sourceNote: 'Nội dung phân hóa theo mức độ (Không trùng lặp)',
            creatorUid: 'system',
          });
        }
      }
    }

    // Ensure demo accounts exist with realistic classes and sessions
    const demoTeacher = await db
      .insert(users)
      .values({
        uid: 'demo-teacher-uid',
        email: 'giaovien.demo@playmind.edu.vn',
        displayName: 'Cô Thuỳ Trang (Giáo viên)',
        role: 'teacher',
        gradeLevel: 5,
        levelTier: 'Tiểu học',
        xp: 1500,
        mindCoins: 800,
      })
      .onConflictDoNothing()
      .returning();

    await db
      .insert(users)
      .values({
        uid: 'demo-admin-uid',
        email: 'admin.demo@playmind.edu.vn',
        displayName: 'Quản trị hệ thống PlayMind',
        role: 'admin',
        gradeLevel: 12,
        levelTier: 'THPT',
        xp: 5000,
        mindCoins: 2000,
      })
      .onConflictDoNothing();

    await db
      .insert(users)
      .values({
        uid: 'demo-student-uid',
        email: 'hocsinh.demo@playmind.edu.vn',
        displayName: 'Minh Khôi (Lớp 5A)',
        role: 'student',
        gradeLevel: 5,
        levelTier: 'Tiểu học',
        xp: 340,
        mindCoins: 2420,
        streakDays: 5,
      })
      .onConflictDoNothing();

    // Ensure existing demo-student-uid has received the 2000 MindCoins egg-gacha starter grant
    const gachaBonusTx = await db
      .select()
      .from(rewardTransactions)
      .where(eq(rewardTransactions.txKey, 'gacha_bonus_demo_student'));
    if (gachaBonusTx.length === 0) {
      const demoStud = await db
        .select()
        .from(users)
        .where(eq(users.uid, 'demo-student-uid'));
      if (demoStud[0]) {
        await db
          .update(users)
          .set({ mindCoins: demoStud[0].mindCoins + 2000 })
          .where(eq(users.uid, 'demo-student-uid'));
        await db
          .insert(rewardTransactions)
          .values({
            txKey: 'gacha_bonus_demo_student',
            userUid: 'demo-student-uid',
            reason: 'Quà tặng trải nghiệm Vòng Quay Trứng Kỳ Ảo (1.000 MindCoins/lượt)',
            xpDelta: 0,
            coinsDelta: 2000,
          })
          .onConflictDoNothing();
      }
    }

    const existingClasses = await db.select().from(classes).limit(1);
    if (existingClasses.length === 0 || demoTeacher.length > 0) {
      const insertedClass = await db
        .insert(classes)
        .values({
          name: 'Toán Tư Duy Lớp 5A - Cô Thuỳ Trang',
          gradeLevel: 5,
          inviteCode: 'PM5A2026',
          teacherUid: 'demo-teacher-uid',
          teacherName: 'Cô Thuỳ Trang (Giáo viên)',
          description: 'Lớp ôn luyện Số thập phân, Tỉ số phần trăm và Toán chuyển động lớp 5.',
        })
        .onConflictDoNothing()
        .returning();

      if (insertedClass.length > 0) {
        await db.insert(classMembers).values({
          classId: insertedClass[0].id,
          studentUid: 'demo-student-uid',
          studentName: 'Minh Khôi (Lớp 5A)',
        });

        await db.insert(assignments).values({
          classId: insertedClass[0].id,
          title: 'Phiếu luyện tập: Tỉ số phần trăm & Số thập phân',
          topicCode: 'G5_DECIMALS_PCT',
          gradeLevel: 5,
          difficulty: 'medium',
          questionCount: 3,
          dueDate: '2026-12-15',
          teacherUid: 'demo-teacher-uid',
        });
      }
    }

    // Create a default active Live Room for instant testing with code PM8888
    const existingRooms = await db
      .select()
      .from(gameRooms)
      .where(eq(gameRooms.roomCode, 'PM8888'));
    if (existingRooms.length === 0) {
      const g5Questions = await db
        .select()
        .from(questions)
        .where(eq(questions.gradeLevel, 5));
      await db.insert(gameRooms).values({
        roomCode: 'PM8888',
        title: 'Đấu Trường Toán Lớp 5: Chinh Phục Số Thập Phân',
        hostUid: 'demo-teacher-uid',
        hostName: 'Cô Thuỳ Trang (Giáo viên)',
        gradeLevel: 5,
        topicCode: 'G5_DECIMALS_PCT',
        gameMode: 'live_room',
        questionCount: g5Questions.length,
        timePerQuestion: 30,
        status: 'active',
        currentQuestionIndex: 0,
        questionsJson: JSON.stringify(g5Questions),
      });

      await db.insert(roomParticipants).values({
        roomCode: 'PM8888',
        userUid: 'demo-student-uid',
        displayName: 'Minh Khôi (Lớp 5A)',
        gradeLevel: 5,
        petName: 'MIMO Sao Mai',
        score: 60,
        correctCount: 2,
        answeredCount: 2,
        lastAnsweredIndex: 1,
        isReady: true,
      });
    }

    isSeededMemoryFlag = true;
  } catch (error) {
    console.error('Database seed check failed:', error);
    throw new Error('Không thể khởi tạo dữ liệu mẫu ban đầu.', { cause: error });
  }
}

export async function getOrCreateUserProfile(
  uid: string,
  email: string,
  defaultName?: string
) {
  try {
    await ensureSeededDatabase();

    let defaultRole = 'student';
    let defaultGrade = 5;
    if (uid === 'demo-teacher-uid') defaultRole = 'teacher';
    if (uid === 'demo-admin-uid') {
      defaultRole = 'admin';
      defaultGrade = 12;
    }

    const existing = await db.select().from(users).where(eq(users.uid, uid));
    let userRecord = existing[0];

    if (!userRecord) {
      const inserted = await db
        .insert(users)
        .values({
          uid,
          email,
          displayName: defaultName || email.split('@')[0] || 'Học sinh PlayMind',
          role: defaultRole,
          gradeLevel: defaultGrade,
          levelTier: getLevelTierForGrade(defaultGrade),
          xp: 120,
          mindCoins: 250,
          streakDays: 1,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { email },
        })
        .returning();
      userRecord = inserted[0];
    }

    // Ensure user has starter pet MIMO and 1 starter Egg
    const pets = await db
      .select()
      .from(userPets)
      .where(eq(userPets.userUid, uid));

    if (pets.length === 0) {
      const starterPet = await db
        .insert(userPets)
        .values({
          userUid: uid,
          speciesCode: 'mimo_star',
          nickname: 'MIMO Sao Mai',
          element: 'Cosmic',
          rarity: 'Epic',
          stage: 'Baby',
          level: 2,
          xp: 80,
          equippedAccessory: 'Kính Học Giả Thông Thái',
          isCompanion: true,
        })
        .returning();

      await db.insert(userPets).values({
        userUid: uid,
        speciesCode: 'aqua_fin',
        nickname: 'Aquafin Nhí',
        element: 'Aqua',
        rarity: 'Rare',
        stage: 'Egg',
        level: 1,
        xp: 0,
        isCompanion: false,
      });

      if (starterPet[0]) {
        await db
          .update(users)
          .set({ activePetId: starterPet[0].id })
          .where(eq(users.uid, uid));
        userRecord.activePetId = starterPet[0].id;
      }

      await db.insert(userInventory).values([
        {
          userUid: uid,
          itemCode: 'egg_common_nature',
          itemName: 'Trứng Mầm Nguyên Tố',
          itemType: 'egg',
          rarity: 'Common',
          quantity: 1,
        },
        {
          userUid: uid,
          itemCode: 'food_star_berry',
          itemName: 'Quả Sao Trí Tuệ (+50 XP Pet)',
          itemType: 'food',
          rarity: 'Common',
          quantity: 2,
        },
        {
          userUid: uid,
          itemCode: 'acc_scholar_glasses',
          itemName: 'Kính Học Giả Thông Thái',
          itemType: 'accessory',
          rarity: 'Rare',
          quantity: 1,
        },
      ]);
    }

    return userRecord;
  } catch (error) {
    console.error('Failed to getOrCreateUserProfile:', error);
    throw new Error('Không thể tải hồ sơ người dùng.', { cause: error });
  }
}

export async function updateUserProfileSettings(
  uid: string,
  updates: {
    displayName?: string;
    gradeLevel?: number;
    roleSwitchForTesting?: 'student' | 'teacher';
  }
) {
  try {
    const current = await db.select().from(users).where(eq(users.uid, uid));
    if (!current[0]) throw new Error('Không tìm thấy tài khoản.');

    const nextGrade =
      updates.gradeLevel && updates.gradeLevel >= 1 && updates.gradeLevel <= 12
        ? updates.gradeLevel
        : current[0].gradeLevel;

    // Never allow self-elevation to admin from profile endpoint
    let nextRole = current[0].role;
    if (
      updates.roleSwitchForTesting &&
      (updates.roleSwitchForTesting === 'student' ||
        updates.roleSwitchForTesting === 'teacher') &&
      current[0].role !== 'admin'
    ) {
      nextRole = updates.roleSwitchForTesting;
    }

    const updated = await db
      .update(users)
      .set({
        displayName: updates.displayName?.trim() || current[0].displayName,
        gradeLevel: nextGrade,
        levelTier: getLevelTierForGrade(nextGrade),
        role: nextRole,
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();

    return updated[0];
  } catch (error) {
    console.error('Failed to updateUserProfileSettings:', error);
    throw new Error('Không thể cập nhật thông tin hồ sơ.', { cause: error });
  }
}

export async function getCurriculumTopics(gradeLevel?: number) {
  try {
    await ensureSeededDatabase();
    if (gradeLevel) {
      return await db
        .select()
        .from(mathTopics)
        .where(eq(mathTopics.gradeLevel, gradeLevel))
        .orderBy(asc(mathTopics.lessonOrder), asc(mathTopics.id));
    }
    return await db
      .select()
      .from(mathTopics)
      .orderBy(asc(mathTopics.gradeLevel), asc(mathTopics.lessonOrder));
  } catch (error) {
    console.error('Failed to getCurriculumTopics:', error);
    throw new Error('Không thể tải danh mục chủ đề Toán.', { cause: error });
  }
}

export async function createMathTopic(data: {
  code: string;
  title: string;
  gradeLevel: number;
  description: string;
  curriculumNote?: string;
}) {
  try {
    const inserted = await db
      .insert(mathTopics)
      .values({
        code: data.code.trim().toUpperCase(),
        title: data.title.trim(),
        gradeLevel: data.gradeLevel,
        levelTier: getLevelTierForGrade(data.gradeLevel),
        description: data.description.trim(),
        curriculumNote:
          data.curriculumNote || 'Chủ đề bổ sung bởi Giáo viên / Quản trị viên',
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Failed to createMathTopic:', error);
    throw new Error('Không thể tạo chủ đề Toán mới (Mã chủ đề có thể đã tồn tại).', {
      cause: error,
    });
  }
}

export async function getQuestionsBank(filters: {
  gradeLevel?: number;
  topicCode?: string;
  difficulty?: string;
  questionType?: string;
  approvalStatus?: string;
}) {
  try {
    await ensureSeededDatabase();
    let all = await db
      .select()
      .from(questions)
      .orderBy(asc(questions.gradeLevel), desc(questions.id));

    const filterFn = (q: (typeof all)[number]) => {
      if (filters.gradeLevel && q.gradeLevel !== filters.gradeLevel) return false;
      if (
        filters.topicCode &&
        filters.topicCode !== 'ALL' &&
        q.topicCode !== filters.topicCode
      )
        return false;
      if (
        filters.difficulty &&
        filters.difficulty !== 'ALL' &&
        q.difficulty !== filters.difficulty
      )
        return false;
      if (
        filters.questionType &&
        filters.questionType !== 'ALL' &&
        q.questionType !== filters.questionType
      )
        return false;
      if (
        filters.approvalStatus &&
        filters.approvalStatus !== 'ALL' &&
        q.approvalStatus !== filters.approvalStatus
      )
        return false;
      return true;
    };

    let filtered = all.filter(filterFn);

    // If no questions are found for the requested grade/topic/difficulty, automatically generate them!
    if (filtered.length === 0) {
      await autoGenerateQuestionsForFilter({
        gradeLevel: filters.gradeLevel || 5,
        topicCode: filters.topicCode || 'ALL',
        difficulty: filters.difficulty || 'ALL',
      });
      all = await db
        .select()
        .from(questions)
        .orderBy(asc(questions.gradeLevel), desc(questions.id));
      filtered = all.filter(filterFn);
    }

    // Strict non-duplication filter by normalized prompt
    const uniqueByPrompt: typeof filtered = [];
    const seenNormalizedPrompts = new Set<string>();
    for (const q of filtered) {
      const norm = normalizePromptForDedup(q.prompt);
      if (!seenNormalizedPrompts.has(norm)) {
        seenNormalizedPrompts.add(norm);
        uniqueByPrompt.push(q);
      }
    }
    return uniqueByPrompt;
  } catch (error) {
    console.error('Failed to getQuestionsBank:', error);
    throw new Error('Không thể tải ngân hàng câu hỏi.', { cause: error });
  }
}

export async function createOrUpdateQuestion(
  creatorUid: string,
  payload: {
    id?: number;
    topicCode: string;
    gradeLevel: number;
    lessonTitle: string;
    difficulty: string;
    questionType: string;
    prompt: string;
    optionsJson: string;
    correctAnswer: string;
    explanation: string;
    hintText?: string;
    basePoints?: number;
    suggestedSeconds?: number;
    approvalStatus?: string;
    sourceNote?: string;
  }
) {
  try {
    const levelTier = getLevelTierForGrade(payload.gradeLevel);
    const incomingNormPrompt = normalizePromptForDedup(payload.prompt);
    if (!incomingNormPrompt) {
      throw new Error('Nội dung câu hỏi không được để trống.');
    }

    const existingAll = await db.select().from(questions);
    const duplicate = existingAll.find(
      (q) =>
        normalizePromptForDedup(q.prompt) === incomingNormPrompt &&
        q.id !== payload.id
    );
    if (duplicate) {
      throw new Error(
        'Câu hỏi này đã tồn tại trong ngân hàng đề (Hệ thống không cho phép trùng lặp câu hỏi).'
      );
    }

    if (payload.id) {
      const updated = await db
        .update(questions)
        .set({
          topicCode: payload.topicCode,
          gradeLevel: payload.gradeLevel,
          levelTier,
          lessonTitle: payload.lessonTitle,
          difficulty: payload.difficulty,
          questionType: payload.questionType,
          prompt: payload.prompt.trim(),
          optionsJson: payload.optionsJson,
          correctAnswer: payload.correctAnswer,
          explanation: payload.explanation,
          hintText: payload.hintText || 'Đọc kỹ đề và tính toán cẩn thận.',
          basePoints: payload.basePoints || 25,
          suggestedSeconds: payload.suggestedSeconds || 30,
          approvalStatus: payload.approvalStatus || 'approved',
          sourceNote: payload.sourceNote || 'Biên soạn bởi Giáo viên',
          updatedAt: new Date(),
        })
        .where(eq(questions.id, payload.id))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(questions)
      .values({
        topicCode: payload.topicCode,
        gradeLevel: payload.gradeLevel,
        levelTier,
        lessonTitle: payload.lessonTitle || 'Bài tập tự luyện',
        difficulty: payload.difficulty || 'medium',
        questionType: payload.questionType || 'mcq',
        prompt: payload.prompt.trim(),
        optionsJson: payload.optionsJson || '[]',
        correctAnswer: payload.correctAnswer,
        explanation: payload.explanation,
        hintText: payload.hintText || 'Đọc kỹ đề và tính toán cẩn thận.',
        basePoints: payload.basePoints || 25,
        suggestedSeconds: payload.suggestedSeconds || 30,
        approvalStatus: payload.approvalStatus || 'approved',
        sourceNote: payload.sourceNote || 'Biên soạn bởi Giáo viên',
        creatorUid,
      })
      .returning();
    return inserted[0];
  } catch (error: any) {
    console.error('Failed to createOrUpdateQuestion:', error);
    throw new Error(error.message || 'Không thể lưu câu hỏi vào ngân hàng.', {
      cause: error,
    });
  }
}

export async function deleteQuestionById(id: number) {
  try {
    await db.delete(questions).where(eq(questions.id, id));
    return { deletedId: id };
  } catch (error) {
    console.error('Failed to deleteQuestionById:', error);
    throw new Error('Không thể xóa câu hỏi.', { cause: error });
  }
}

export function normalizeMathAnswer(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/,/g, '.')
    .toLowerCase();
}

export async function submitQuizSessionAndReward(
  uid: string,
  payload: {
    sessionKey: string;
    gradeLevel: number;
    topicCode: string;
    gameMode: string;
    roomCode?: string;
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
  }
) {
  try {
    // Check if sessionKey already exists to prevent duplicate XP/Coins
    const existingSession = await db
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.sessionKey, payload.sessionKey));
    if (existingSession.length > 0) {
      return {
        alreadySubmitted: true,
        session: existingSession[0],
      };
    }

    const userList = await db.select().from(users).where(eq(users.uid, uid));
    const userRecord = userList[0];
    if (!userRecord) throw new Error('Không tìm thấy người dùng.');

    const allQuestions = await db.select().from(questions);
    const questionMap = new Map(allQuestions.map((q) => [q.id, q]));

    let correctCount = 0;
    let totalScore = 0;
    const details: Array<{
      questionId: number;
      prompt: string;
      userAnswer: string;
      correctAnswer: string;
      isCorrect: boolean;
      explanation: string;
      pointsAwarded: number;
    }> = [];

    for (const sub of payload.submissions) {
      const dbQ = questionMap.get(sub.questionId);
      const qPrompt = dbQ?.prompt || sub.prompt || '';
      const qCorrectAnswer = dbQ?.correctAnswer || sub.correctAnswer || '';
      const qExplanation = dbQ?.explanation || sub.explanation || '';
      const qDifficulty = dbQ?.difficulty || sub.difficulty || 'easy';
      const qBasePoints = dbQ?.basePoints || sub.basePoints || 25;
      const qSuggestedSeconds = dbQ?.suggestedSeconds || sub.suggestedSeconds || 30;

      if (!qPrompt && !qCorrectAnswer) continue;

      const isCorrect =
        normalizeMathAnswer(sub.userAnswer) === normalizeMathAnswer(qCorrectAnswer);

      let pointsAwarded = 0;
      if (isCorrect) {
        correctCount += 1;
        const diffMultiplier =
          qDifficulty === 'hard' ? 1.4 : qDifficulty === 'medium' ? 1.15 : 1.0;
        // Balanced scoring: Accuracy & Difficulty account for 85%, reasonable time bonus max 15%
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

      // Automatically remove completed question from unanswered questions table
      if (dbQ) {
        await db.delete(questions).where(eq(questions.id, sub.questionId));
      }
    }

    const totalQuestions = Math.max(1, details.length);
    const accuracyRatio = correctCount / totalQuestions;
    // Balanced anti-spam reward calculation
    const xpEarned = Math.min(180, correctCount * 15 + (accuracyRatio >= 0.8 ? 25 : 10));
    const coinsEarned = Math.min(150, correctCount * 12 + (accuracyRatio === 1 ? 30 : 5));

    const insertedSession = await db
      .insert(gameSessions)
      .values({
        sessionKey: payload.sessionKey,
        userUid: uid,
        userName: userRecord.displayName,
        gradeLevel: payload.gradeLevel,
        topicCode: payload.topicCode,
        gameMode: payload.gameMode,
        roomCode: payload.roomCode || null,
        totalQuestions,
        correctCount,
        score: totalScore,
        xpEarned,
        coinsEarned,
        durationSeconds: Math.max(1, payload.durationSeconds || 10),
        detailsJson: JSON.stringify(details),
      })
      .returning();

    // Log transaction
    await db
      .insert(rewardTransactions)
      .values({
        txKey: `quiz_${payload.sessionKey}`,
        userUid: uid,
        reason: `Hoàn thành ${payload.gameMode} (Lớp ${payload.gradeLevel} - Đúng ${correctCount}/${totalQuestions})`,
        xpDelta: xpEarned,
        coinsDelta: coinsEarned,
      })
      .onConflictDoNothing();

    // Update user XP and MindCoins
    await db
      .update(users)
      .set({
        xp: userRecord.xp + xpEarned,
        mindCoins: userRecord.mindCoins + coinsEarned,
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid));

    // Also grant companion pet XP automatically from learning activity!
    const companionPets = await db
      .select()
      .from(userPets)
      .where(and(eq(userPets.userUid, uid), eq(userPets.isCompanion, true)));

    if (companionPets[0]) {
      const pet = companionPets[0];
      const nextPetXp = pet.xp + Math.round(xpEarned * 0.8);
      const nextPetLevel = Math.max(pet.level, Math.floor(nextPetXp / 100) + 1);
      await db
        .update(userPets)
        .set({
          xp: nextPetXp,
          level: nextPetLevel,
        })
        .where(eq(userPets.id, pet.id));
    }

    // If part of a Live Room, update participant score
    if (payload.roomCode) {
      const existingPart = await db
        .select()
        .from(roomParticipants)
        .where(
          and(
            eq(roomParticipants.roomCode, payload.roomCode),
            eq(roomParticipants.userUid, uid)
          )
        );
      if (existingPart[0]) {
        await db
          .update(roomParticipants)
          .set({
            score: totalScore,
            correctCount,
            answeredCount: totalQuestions,
            lastAnsweredIndex: totalQuestions - 1,
          })
          .where(eq(roomParticipants.id, existingPart[0].id));
      }
    }

    return {
      alreadySubmitted: false,
      session: insertedSession[0],
      details,
    };
  } catch (error) {
    console.error('Failed to submitQuizSessionAndReward:', error);
    throw new Error('Không thể ghi nhận kết quả bài làm.', { cause: error });
  }
}

export async function getUserDashboardData(uid: string) {
  try {
    const profile = await getOrCreateUserProfile(uid, `${uid}@playmind.edu.vn`);
    const pets = await db
      .select()
      .from(userPets)
      .where(eq(userPets.userUid, uid))
      .orderBy(desc(userPets.isCompanion), asc(userPets.id));

    const inventory = await db
      .select()
      .from(userInventory)
      .where(eq(userInventory.userUid, uid));

    const allUserSessions = await db
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.userUid, uid))
      .orderBy(desc(gameSessions.createdAt));

    const history = allUserSessions.slice(0, 15);

    const completedQuestionIdsSet = new Set<number>();
    for (const sess of allUserSessions) {
      try {
        const parsedDetails = JSON.parse(sess.detailsJson || '[]');
        if (Array.isArray(parsedDetails)) {
          for (const d of parsedDetails) {
            if (typeof d?.questionId === 'number') {
              completedQuestionIdsSet.add(d.questionId);
            }
          }
        }
      } catch {
        // ignore malformed json
      }
    }

    const transactions = await db
      .select()
      .from(rewardTransactions)
      .where(eq(rewardTransactions.userUid, uid))
      .orderBy(desc(rewardTransactions.createdAt))
      .limit(15);

    const memberships = await db
      .select()
      .from(classMembers)
      .where(eq(classMembers.studentUid, uid));

    const allClasses = await db.select().from(classes);
    const joinedClassIds = new Set(memberships.map((m) => m.classId));
    const studentClasses = allClasses.filter((c) => joinedClassIds.has(c.id));

    const allAssignments = await db
      .select()
      .from(assignments)
      .orderBy(desc(assignments.createdAt));
    const studentAssignments = allAssignments.filter(
      (a) => joinedClassIds.has(a.classId) || a.gradeLevel === profile.gradeLevel
    );

    return {
      profile,
      pets,
      inventory,
      history,
      completedQuestionIds: Array.from(completedQuestionIdsSet),
      transactions,
      studentClasses,
      studentAssignments,
    };
  } catch (error) {
    console.error('Failed to getUserDashboardData:', error);
    throw new Error('Không thể tải dữ liệu bảng điều khiển.', { cause: error });
  }
}

// PETS & SHOP OPERATIONS
export async function hatchOrEvolvePet(
  uid: string,
  action: 'hatch_pet' | 'feed_pet' | 'evolve_pet' | 'set_companion' | 'rename_pet' | 'equip_accessory',
  payload: {
    petId?: number;
    itemCode?: string;
    nickname?: string;
    accessoryName?: string;
  }
) {
  try {
    const userPetsList = await db
      .select()
      .from(userPets)
      .where(eq(userPets.userUid, uid));

    const targetPet = userPetsList.find((p) => p.id === payload.petId);

    if (action === 'set_companion' && targetPet) {
      await db
        .update(userPets)
        .set({ isCompanion: false })
        .where(eq(userPets.userUid, uid));
      await db
        .update(userPets)
        .set({ isCompanion: true })
        .where(eq(userPets.id, targetPet.id));
      await db
        .update(users)
        .set({ activePetId: targetPet.id })
        .where(eq(users.uid, uid));
      return { message: `Đã chọn ${targetPet.nickname} làm thú cưng đồng hành!` };
    }

    if (action === 'rename_pet' && targetPet && payload.nickname) {
      await db
        .update(userPets)
        .set({ nickname: payload.nickname.trim().slice(0, 30) })
        .where(eq(userPets.id, targetPet.id));
      return { message: 'Đã đổi tên thú cưng thành công!' };
    }

    if (action === 'equip_accessory' && targetPet) {
      await db
        .update(userPets)
        .set({ equippedAccessory: payload.accessoryName || '' })
        .where(eq(userPets.id, targetPet.id));
      return { message: 'Đã cập nhật phụ kiện cho thú cưng!' };
    }

    if (action === 'hatch_pet' && targetPet && targetPet.stage === 'Egg') {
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
          `Trứng ${targetPet.nickname} (Độ hiếm ${targetPet.rarity}) vẫn đang đếm ngược ấp nở. Còn ${
            mins > 0 ? `${mins} phút ` : ''
          }${secs} giây nữa mới nở (Thời gian offline vẫn được tính tự động)!`
        );
      }

      const species = PET_SPECIES_CATALOG.find(
        (s) => s.speciesCode === targetPet.speciesCode
      );
      const babyName = species?.stages.Baby || targetPet.nickname;

      await db
        .update(userPets)
        .set({
          stage: 'Baby',
          nickname: babyName,
          level: 1,
          xp: 25,
        })
        .where(eq(userPets.id, targetPet.id));
      return {
        message: `Chúc mừng! Trứng (${targetPet.rarity}) đã ấp đủ thời gian và nở thành ${babyName} (Giai đoạn Baby)!`,
      };
    }

    if (action === 'feed_pet' && targetPet) {
      if (targetPet.stage === 'Egg') {
        throw new Error(
          'Trứng đang trong quá trình ấp đếm ngược. Hãy chờ trứng nở thành thú cưng Baby rồi mới cho ăn nhé!'
        );
      }
      const foodCode = payload.itemCode || 'food_star_berry';
      const invItems = await db
        .select()
        .from(userInventory)
        .where(
          and(eq(userInventory.userUid, uid), eq(userInventory.itemCode, foodCode))
        );
      if (!invItems[0] || invItems[0].quantity <= 0) {
        throw new Error('Bạn chưa có thức ăn này trong túi đồ. Hãy đổi ở cửa hàng hoặc làm bài tập nhé!');
      }

      const shopInfo = SHOP_CATALOG.find((s) => s.itemCode === foodCode);
      const xpGain = shopInfo?.xpBoost || 50;
      const nextXp = targetPet.xp + xpGain;
      const nextLevel = Math.max(targetPet.level, Math.floor(nextXp / 100) + 1);

      await db
        .update(userInventory)
        .set({ quantity: invItems[0].quantity - 1 })
        .where(eq(userInventory.id, invItems[0].id));

      await db
        .update(userPets)
        .set({
          xp: nextXp,
          level: nextLevel,
        })
        .where(eq(userPets.id, targetPet.id));

      return {
        message: `${targetPet.nickname} đã nhận +${xpGain} XP (Cấp ${nextLevel})!`,
      };
    }

    if (action === 'evolve_pet' && targetPet) {
      const species = PET_SPECIES_CATALOG.find(
        (s) => s.speciesCode === targetPet.speciesCode
      );
      let nextStage = targetPet.stage;
      let nextNickname = targetPet.nickname;
      let nextLevel = targetPet.level;
      let nextXp = targetPet.xp;

      if (targetPet.stage === 'Egg') {
        nextStage = 'Baby';
        nextNickname = species?.stages.Baby || targetPet.nickname;
        nextLevel = Math.max(targetPet.level, 1);
        nextXp = Math.max(targetPet.xp, 50);
      } else if (targetPet.stage === 'Baby') {
        const reqLevel = species?.evolveLevels.Teen || 3;
        nextStage = 'Teen';
        nextNickname = species?.stages.Teen || targetPet.nickname;
        nextLevel = Math.max(targetPet.level, reqLevel);
        nextXp = Math.max(targetPet.xp, (reqLevel - 1) * 100);
      } else if (targetPet.stage === 'Teen') {
        const reqLevel = species?.evolveLevels.Legendary || 6;
        nextStage = 'Legendary';
        nextNickname = species?.stages.Legendary || targetPet.nickname;
        nextLevel = Math.max(targetPet.level, reqLevel);
        nextXp = Math.max(targetPet.xp, (reqLevel - 1) * 100);
      } else {
        // Already Legendary: grant +1 level breakthrough so the user can keep leveling up and triggering evolution ceremony
        nextStage = 'Legendary';
        nextNickname = species?.stages.Legendary || targetPet.nickname;
        nextLevel = targetPet.level + 1;
        nextXp = targetPet.xp + 100;
      }

      await db
        .update(userPets)
        .set({
          stage: nextStage,
          nickname: nextNickname,
          level: nextLevel,
          xp: nextXp,
        })
        .where(eq(userPets.id, targetPet.id));

      return {
        message: `Tiến hóa rực rỡ! ${targetPet.nickname} đã tiến hóa lên ${nextNickname} (${nextStage} · Cấp ${nextLevel})!`,
        evolvedPet: {
          ...targetPet,
          stage: nextStage,
          nickname: nextNickname,
          level: nextLevel,
          xp: nextXp,
        },
      };
    }

    throw new Error('Thao tác thú cưng không hợp lệ.');
  } catch (error: any) {
    throw new Error(error.message || 'Không thể thực hiện thao tác với thú cưng.', {
      cause: error,
    });
  }
}

export async function buyShopItemOrHatchInventoryEgg(
  uid: string,
  itemCode: string,
  mode: 'buy' | 'hatch_inventory_egg' | 'roll_random_egg_1000'
) {
  try {
    const userList = await db.select().from(users).where(eq(users.uid, uid));
    const user = userList[0];
    if (!user) throw new Error('Không tìm thấy tài khoản.');

    if (mode === 'roll_random_egg_1000') {
      if (user.mindCoins < RANDOM_EGG_PRICE_COINS) {
        throw new Error(
          `Bạn cần ${RANDOM_EGG_PRICE_COINS} MindCoins để quay Random Trứng (Hiện có ${user.mindCoins} MindCoins). Hãy luyện tập thêm các bài Toán để tích lũy đủ MindCoins nhé!`
        );
      }

      await db
        .update(users)
        .set({ mindCoins: user.mindCoins - RANDOM_EGG_PRICE_COINS })
        .where(eq(users.uid, uid));

      // Roll weighted rarity based on EGG_RARITY_RANKING (Legendary 7%, Epic 18%, Rare 30%, Common 45%)
      const roll = Math.random() * 100;
      let rolledRarity: 'Legendary' | 'Epic' | 'Rare' | 'Common' = 'Common';
      if (roll < 7) {
        rolledRarity = 'Legendary';
      } else if (roll < 25) {
        rolledRarity = 'Epic';
      } else if (roll < 55) {
        rolledRarity = 'Rare';
      } else {
        rolledRarity = 'Common';
      }

      const matchingSpeciesPool = PET_SPECIES_CATALOG.filter(
        (p) => p.rarity === rolledRarity
      );
      const chosenSpecies =
        matchingSpeciesPool[
          Math.floor(Math.random() * matchingSpeciesPool.length)
        ] || PET_SPECIES_CATALOG[0];

      const rankConfig = EGG_RARITY_RANKING.find(
        (r) => r.rarity === rolledRarity
      );

      await db.insert(rewardTransactions).values({
        txKey: `random_egg_1000_${uid}_${Date.now()}`,
        userUid: uid,
        reason: `Quay Random Trứng Kỳ Ảo (1.000 MindCoins) -> Nhận ${chosenSpecies.stages.Egg} (${rolledRarity})`,
        xpDelta: 0,
        coinsDelta: -RANDOM_EGG_PRICE_COINS,
      });

      const newEggPet = await db
        .insert(userPets)
        .values({
          userUid: uid,
          speciesCode: chosenSpecies.speciesCode,
          nickname: chosenSpecies.stages.Egg,
          element: chosenSpecies.element,
          rarity: rolledRarity,
          stage: 'Egg',
          level: 1,
          xp: 0,
          isCompanion: false,
          obtainedAt: new Date(),
        })
        .returning();

      return {
        message: `Quay thành công (-1.000 MindCoins)! Bạn nhận được ${chosenSpecies.stages.Egg} — Độ hiếm: ${
          rankConfig?.vietnameseTitle || rolledRarity
        } (Thời gian ấp đếm ngược: ${
          rankConfig?.hatchDurationLabel || '1 phút'
        }, tính cả khi offline)!`,
        newPet: newEggPet[0],
      };
    }

    if (mode === 'buy') {
      const item = SHOP_CATALOG.find((s) => s.itemCode === itemCode);
      if (!item) throw new Error('Vật phẩm không tồn tại.');
      if (user.mindCoins < item.priceCoins) {
        throw new Error(
          `Bạn cần ${item.priceCoins} MindCoins (Hiện có ${user.mindCoins} MindCoins). Hãy làm thêm bài tập Toán để nhận thưởng nhé!`
        );
      }

      await db
        .update(users)
        .set({ mindCoins: user.mindCoins - item.priceCoins })
        .where(eq(users.uid, uid));

      await db.insert(rewardTransactions).values({
        txKey: `shop_${uid}_${Date.now()}`,
        userUid: uid,
        reason: `Đổi vật phẩm: ${item.itemName}`,
        xpDelta: 0,
        coinsDelta: -item.priceCoins,
      });

      const existingInv = await db
        .select()
        .from(userInventory)
        .where(
          and(eq(userInventory.userUid, uid), eq(userInventory.itemCode, itemCode))
        );

      if (existingInv[0]) {
        await db
          .update(userInventory)
          .set({ quantity: existingInv[0].quantity + 1 })
          .where(eq(userInventory.id, existingInv[0].id));
      } else {
        await db.insert(userInventory).values({
          userUid: uid,
          itemCode: item.itemCode,
          itemName: item.itemName,
          itemType: item.itemType,
          rarity: item.rarity,
          quantity: 1,
        });
      }

      return { message: `Đã đổi thành công ${item.itemName}!` };
    }

    // Place an egg from inventory into the Incubator with rarity-based offline countdown
    const existingEgg = await db
      .select()
      .from(userInventory)
      .where(
        and(eq(userInventory.userUid, uid), eq(userInventory.itemCode, itemCode))
      );
    if (!existingEgg[0] || existingEgg[0].quantity <= 0) {
      throw new Error('Bạn không còn trứng này trong túi đồ.');
    }

    await db
      .update(userInventory)
      .set({ quantity: existingEgg[0].quantity - 1 })
      .where(eq(userInventory.id, existingEgg[0].id));

    const pool =
      itemCode === 'egg_cosmic_star'
        ? PET_SPECIES_CATALOG.filter(
            (p) =>
              p.rarity === 'Epic' ||
              p.rarity === 'Legendary' ||
              p.rarity === 'Rare'
          )
        : PET_SPECIES_CATALOG;
    const chosenSpecies = pool[Math.floor(Math.random() * pool.length)];
    const rankConfig = EGG_RARITY_RANKING.find(
      (r) => r.rarity === chosenSpecies.rarity
    );

    const newPet = await db
      .insert(userPets)
      .values({
        userUid: uid,
        speciesCode: chosenSpecies.speciesCode,
        nickname: chosenSpecies.stages.Egg,
        element: chosenSpecies.element,
        rarity: chosenSpecies.rarity,
        stage: 'Egg',
        level: 1,
        xp: 0,
        isCompanion: false,
        obtainedAt: new Date(),
      })
      .returning();

    return {
      message: `Đã đưa ${chosenSpecies.stages.Egg} (Độ hiếm ${chosenSpecies.rarity}) vào lồng ấp! Thời gian đếm ngược: ${
        rankConfig?.hatchDurationLabel || '1 phút'
      } (tính cả khi offline).`,
      newPet: newPet[0],
    };
  } catch (error: any) {
    console.error('Failed to buyShopItemOrHatchInventoryEgg:', error);
    throw new Error(error.message || 'Không thể giao dịch vật phẩm.', {
      cause: error,
    });
  }
}

// LIVE ROOM OPERATIONS
export async function createLiveRoom(
  hostUid: string,
  hostName: string,
  payload: {
    title: string;
    gradeLevel: number;
    topicCode: string;
    gameMode: string;
    questionCount: number;
    timePerQuestion: number;
  }
) {
  try {
    const roomCode = `PM${Math.floor(1000 + Math.random() * 9000)}`;
    const matchedQuestions = await getQuestionsBank({
      gradeLevel: payload.gradeLevel,
      topicCode: payload.topicCode === 'ALL' ? undefined : payload.topicCode,
    });

    const selectedQuestions = matchedQuestions.slice(
      0,
      Math.max(1, payload.questionCount || 5)
    );

    const inserted = await db
      .insert(gameRooms)
      .values({
        roomCode,
        title: payload.title || `Đấu Trường Toán Lớp ${payload.gradeLevel}`,
        hostUid,
        hostName,
        gradeLevel: payload.gradeLevel,
        topicCode: payload.topicCode || 'ALL',
        gameMode: payload.gameMode || 'live_room',
        questionCount: selectedQuestions.length,
        timePerQuestion: payload.timePerQuestion || 25,
        status: 'waiting',
        currentQuestionIndex: 0,
        questionsJson: JSON.stringify(selectedQuestions),
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Failed to createLiveRoom:', error);
    throw new Error('Không thể tạo phòng thi đấu trực tiếp.', { cause: error });
  }
}

export async function getLiveRoomState(roomCode: string) {
  try {
    await ensureSeededDatabase();
    const cleaned = roomCode.trim().toUpperCase();
    const rooms = await db
      .select()
      .from(gameRooms)
      .where(eq(gameRooms.roomCode, cleaned));
    if (!rooms[0]) {
      throw new Error(`Không tìm thấy phòng chơi có mã ${cleaned}.`);
    }

    const participants = await db
      .select()
      .from(roomParticipants)
      .where(eq(roomParticipants.roomCode, cleaned))
      .orderBy(desc(roomParticipants.score), asc(roomParticipants.joinedAt));

    return {
      room: rooms[0],
      participants,
    };
  } catch (error: any) {
    console.error('Failed to getLiveRoomState:', error);
    throw new Error(error.message || 'Không thể tải trạng thái phòng chơi.', {
      cause: error,
    });
  }
}

export async function joinLiveRoomByCode(
  uid: string,
  displayName: string,
  gradeLevel: number,
  roomCode: string
) {
  try {
    const cleaned = roomCode.trim().toUpperCase();
    const state = await getLiveRoomState(cleaned);

    if (state.room.status === 'finished') {
      throw new Error('Phòng thi đấu này đã kết thúc.');
    }

    const existing = state.participants.find((p) => p.userUid === uid);
    if (!existing) {
      const companion = await db
        .select()
        .from(userPets)
        .where(and(eq(userPets.userUid, uid), eq(userPets.isCompanion, true)));

      await db.insert(roomParticipants).values({
        roomCode: cleaned,
        userUid: uid,
        displayName,
        gradeLevel,
        petName: companion[0]?.nickname || 'MIMO Sao Mai',
        score: 0,
        correctCount: 0,
        answeredCount: 0,
        lastAnsweredIndex: -1,
        isReady: true,
      });
    }

    return await getLiveRoomState(cleaned);
  } catch (error: any) {
    console.error('Failed to joinLiveRoomByCode:', error);
    throw new Error(error.message || 'Không thể tham gia phòng chơi.', {
      cause: error,
    });
  }
}

export async function updateLiveRoomStatus(
  roomCode: string,
  status: 'waiting' | 'active' | 'paused' | 'finished',
  currentQuestionIndex?: number
) {
  try {
    const cleaned = roomCode.trim().toUpperCase();
    const updates: Record<string, any> = { status };
    if (typeof currentQuestionIndex === 'number') {
      updates.currentQuestionIndex = currentQuestionIndex;
    }

    await db
      .update(gameRooms)
      .set(updates)
      .where(eq(gameRooms.roomCode, cleaned));

    return await getLiveRoomState(cleaned);
  } catch (error) {
    console.error('Failed to updateLiveRoomStatus:', error);
    throw new Error('Không thể cập nhật trạng thái phòng chơi.', { cause: error });
  }
}

// TEACHER & ADMIN OPERATIONS
export async function getTeacherWorkspaceData(teacherUid: string, role: string) {
  try {
    await ensureSeededDatabase();
    const allClasses = await db
      .select()
      .from(classes)
      .orderBy(desc(classes.createdAt));

    // Teacher sees classes they own + demo class PM5A2026 for seamless evaluation
    const managedClasses =
      role === 'admin'
        ? allClasses
        : allClasses.filter(
            (c) =>
              c.teacherUid === teacherUid || c.teacherUid === 'demo-teacher-uid'
          );

    const allMembers = await db.select().from(classMembers);
    const allSessions = await db
      .select()
      .from(gameSessions)
      .orderBy(desc(gameSessions.createdAt));
    const allRooms = await db
      .select()
      .from(gameRooms)
      .orderBy(desc(gameRooms.createdAt));
    const allAssignments = await db
      .select()
      .from(assignments)
      .orderBy(desc(assignments.createdAt));

    // Analyze frequently missed questions across sessions
    const missedStatsMap = new Map<
      number,
      {
        questionId: number;
        prompt: string;
        totalAttempts: number;
        wrongCount: number;
        explanation: string;
      }
    >();

    for (const s of allSessions) {
      try {
        const parsed = JSON.parse(s.detailsJson || '[]');
        for (const item of parsed) {
          const prev = missedStatsMap.get(item.questionId) || {
            questionId: item.questionId,
            prompt: item.prompt,
            totalAttempts: 0,
            wrongCount: 0,
            explanation: item.explanation,
          };
          prev.totalAttempts += 1;
          if (!item.isCorrect) prev.wrongCount += 1;
          missedStatsMap.set(item.questionId, prev);
        }
      } catch {
        // Ignore malformed JSON
      }
    }

    const frequentlyMissedQuestions = Array.from(missedStatsMap.values())
      .filter((m) => m.wrongCount > 0)
      .sort((a, b) => b.wrongCount - a.wrongCount);

    return {
      classes: managedClasses,
      members: allMembers,
      sessions: allSessions,
      rooms: allRooms,
      assignments: allAssignments,
      frequentlyMissedQuestions,
    };
  } catch (error) {
    console.error('Failed to getTeacherWorkspaceData:', error);
    throw new Error('Không thể tải dữ liệu quản lý lớp học của giáo viên.', {
      cause: error,
    });
  }
}

export async function createTeacherClass(
  teacherUid: string,
  teacherName: string,
  payload: { name: string; gradeLevel: number; description: string }
) {
  try {
    const inviteCode = `PM${payload.gradeLevel}A${Math.floor(100 + Math.random() * 900)}`;
    const inserted = await db
      .insert(classes)
      .values({
        name: payload.name.trim(),
        gradeLevel: payload.gradeLevel,
        inviteCode,
        teacherUid,
        teacherName,
        description: payload.description || '',
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Failed to createTeacherClass:', error);
    throw new Error('Không thể tạo lớp học mới.', { cause: error });
  }
}

export async function joinClassByInviteCode(
  studentUid: string,
  studentName: string,
  inviteCode: string
) {
  try {
    const cleaned = inviteCode.trim().toUpperCase();
    const found = await db
      .select()
      .from(classes)
      .where(eq(classes.inviteCode, cleaned));
    if (!found[0]) {
      throw new Error(`Không tìm thấy lớp học với mã mời ${cleaned}.`);
    }

    const existing = await db
      .select()
      .from(classMembers)
      .where(
        and(
          eq(classMembers.classId, found[0].id),
          eq(classMembers.studentUid, studentUid)
        )
      );

    if (existing.length === 0) {
      await db.insert(classMembers).values({
        classId: found[0].id,
        studentUid,
        studentName,
      });
    }

    return found[0];
  } catch (error: any) {
    console.error('Failed to joinClassByInviteCode:', error);
    throw new Error(error.message || 'Không thể tham gia lớp học.', {
      cause: error,
    });
  }
}

export async function createClassAssignment(
  teacherUid: string,
  payload: {
    classId: number;
    title: string;
    topicCode: string;
    gradeLevel: number;
    difficulty: string;
    questionCount: number;
    dueDate: string;
  }
) {
  try {
    const inserted = await db
      .insert(assignments)
      .values({
        classId: payload.classId,
        title: payload.title.trim(),
        topicCode: payload.topicCode,
        gradeLevel: payload.gradeLevel,
        difficulty: payload.difficulty || 'medium',
        questionCount: payload.questionCount || 5,
        dueDate: payload.dueDate || '2026-12-30',
        teacherUid,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Failed to createClassAssignment:', error);
    throw new Error('Không thể giao bài tập cho lớp.', { cause: error });
  }
}

export async function getLeaderboardByGrade(gradeLevel?: number) {
  try {
    await ensureSeededDatabase();
    const allUsers = await db
      .select({
        id: users.id,
        displayName: users.displayName,
        gradeLevel: users.gradeLevel,
        levelTier: users.levelTier,
        xp: users.xp,
        streakDays: users.streakDays,
        role: users.role,
      })
      .from(users)
      .orderBy(desc(users.xp))
      .limit(50);

    // Filter out private info (never expose email) and optionally filter by gradeLevel
    const studentsOnly = allUsers.filter((u) =>
      gradeLevel ? u.gradeLevel === gradeLevel : true
    );

    return studentsOnly;
  } catch (error) {
    console.error('Failed to getLeaderboardByGrade:', error);
    throw new Error('Không thể tải bảng xếp hạng.', { cause: error });
  }
}

export async function getAdminSystemOverview() {
  try {
    await ensureSeededDatabase();
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allTopics = await db
      .select()
      .from(mathTopics)
      .orderBy(asc(mathTopics.gradeLevel));
    const allQuestions = await db
      .select()
      .from(questions)
      .orderBy(desc(questions.id));
    const allSessions = await db
      .select()
      .from(gameSessions)
      .orderBy(desc(gameSessions.createdAt))
      .limit(30);

    return {
      users: allUsers,
      topics: allTopics,
      questions: allQuestions,
      recentSessions: allSessions,
      petSpeciesCatalog: PET_SPECIES_CATALOG,
      shopCatalog: SHOP_CATALOG,
    };
  } catch (error) {
    console.error('Failed to getAdminSystemOverview:', error);
    throw new Error('Không thể tải dữ liệu quản trị hệ thống.', { cause: error });
  }
}

export async function adminUpdateUserRoleOrStatus(
  targetUserId: number,
  updates: { role?: string; status?: string }
) {
  try {
    const current = await db
      .select()
      .from(users)
      .where(eq(users.id, targetUserId));
    if (!current[0]) throw new Error('Không tìm thấy tài khoản.');

    const updated = await db
      .update(users)
      .set({
        role: updates.role || current[0].role,
        status: updates.status || current[0].status,
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetUserId))
      .returning();

    return updated[0];
  } catch (error) {
    console.error('Failed to adminUpdateUserRoleOrStatus:', error);
    throw new Error('Không thể cập nhật quyền tài khoản.', { cause: error });
  }
}

export async function registerUserAccount(payload: {
  displayName: string;
  email: string;
  passwordHash: string;
  role: 'student' | 'teacher';
  gradeLevel: number;
  starterSpeciesCode?: string;
  classInviteCode?: string;
}) {
  try {
    await ensureSeededDatabase();

    const normalizedEmail = payload.email.trim().toLowerCase();
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail));

    if (existing.length > 0) {
      throw new Error(
        'Email này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập hoặc dùng email khác.'
      );
    }

    const safeRole = payload.role === 'teacher' ? 'teacher' : 'student';
    const safeGrade =
      payload.gradeLevel >= 1 && payload.gradeLevel <= 12
        ? payload.gradeLevel
        : 5;
    const uid = `pmuser_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const insertedUsers = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        passwordHash: payload.passwordHash,
        displayName: payload.displayName.trim() || 'Học sinh PlayMind',
        role: safeRole,
        gradeLevel: safeGrade,
        levelTier: getLevelTierForGrade(safeGrade),
        xp: 150,
        mindCoins: 2300,
        streakDays: 1,
      })
      .returning();

    const newUser = insertedUsers[0];

    // Provision chosen starter companion pet + starter inventory
    const chosenSpecies =
      PET_SPECIES_CATALOG.find(
        (s) => s.speciesCode === payload.starterSpeciesCode
      ) || PET_SPECIES_CATALOG[0];

    const starterPet = await db
      .insert(userPets)
      .values({
        userUid: uid,
        speciesCode: chosenSpecies.speciesCode,
        nickname: chosenSpecies.name,
        element: chosenSpecies.element,
        rarity: chosenSpecies.rarity,
        stage: 'Baby',
        level: 1,
        xp: 50,
        equippedAccessory: 'Kính Học Giả Thông Thái',
        isCompanion: true,
      })
      .returning();

    if (starterPet[0]) {
      await db
        .update(users)
        .set({ activePetId: starterPet[0].id })
        .where(eq(users.uid, uid));
      newUser.activePetId = starterPet[0].id;
    }

    await db.insert(userInventory).values([
      {
        userUid: uid,
        itemCode: 'egg_common_nature',
        itemName: 'Trứng Mầm Nguyên Tố',
        itemType: 'egg',
        rarity: 'Common',
        quantity: 1,
      },
      {
        userUid: uid,
        itemCode: 'food_star_berry',
        itemName: 'Quả Sao Trí Tuệ (+50 XP Pet)',
        itemType: 'food',
        rarity: 'Common',
        quantity: 2,
      },
      {
        userUid: uid,
        itemCode: 'acc_scholar_glasses',
        itemName: 'Kính Học Giả Thông Thái',
        itemType: 'accessory',
        rarity: 'Rare',
        quantity: 1,
      },
    ]);

    await db.insert(rewardTransactions).values({
      txKey: `welcome_${uid}`,
      userUid: uid,
      reason: 'Quà tân thủ khi đăng ký tài khoản PLAYMIND MATH',
      xpDelta: 150,
      coinsDelta: 300,
    });

    // Optional automatic class join if invite code was supplied
    let joinedClassName = '';
    if (payload.classInviteCode && payload.classInviteCode.trim()) {
      try {
        const joined = await joinClassByInviteCode(
          uid,
          newUser.displayName,
          payload.classInviteCode.trim()
        );
        joinedClassName = joined.name;
      } catch {
        // Ignore invalid optional invite code during registration so account creation still succeeds
      }
    }

    return {
      user: newUser,
      joinedClassName,
    };
  } catch (error: any) {
    console.error('Failed to registerUserAccount:', error);
    throw new Error(error.message || 'Không thể đăng ký tài khoản mới.', {
      cause: error,
    });
  }
}

export async function findUserByEmailForAuth(email: string) {
  try {
    await ensureSeededDatabase();
    const normalizedEmail = email.trim().toLowerCase();
    const list = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail));
    return list[0] || null;
  } catch (error) {
    console.error('Failed to findUserByEmailForAuth:', error);
    throw new Error('Không thể tra cứu thông tin đăng nhập.', { cause: error });
  }
}

export async function autoGenerateMoreTopicsAndQuestions(
  gradeLevel: number,
  creatorUid: string
) {
  try {
    await ensureSeededDatabase();
    const cleanGrade =
      gradeLevel >= 1 && gradeLevel <= 12 ? Math.round(gradeLevel) : 5;

    const existingTopics = await db.select().from(mathTopics);
    const existingQuestions = await db.select().from(questions);

    const existingTopicCodes = new Set(existingTopics.map((t) => t.code));
    const existingNormalizedPrompts = new Set(
      existingQuestions.map((q) => normalizePromptForDedup(q.prompt))
    );

    const generated = generateDynamicUniqueTopicAndQuestions(
      cleanGrade,
      existingTopicCodes,
      existingNormalizedPrompts
    );

    const insertedTopic = await db
      .insert(mathTopics)
      .values(generated.newTopic)
      .returning();

    const insertedQuestions = [];
    for (const q of generated.newQuestions) {
      const norm = normalizePromptForDedup(q.prompt);
      if (!existingNormalizedPrompts.has(norm)) {
        const savedQ = await db
          .insert(questions)
          .values({
            ...q,
            sourceNote: 'Tự động sinh mới theo chuẩn kiến thức (Không trùng lặp)',
            creatorUid: creatorUid || 'system',
          })
          .returning();
        if (savedQ[0]) {
          insertedQuestions.push(savedQ[0]);
          existingNormalizedPrompts.add(norm);
        }
      }
    }

    return {
      topic: insertedTopic[0],
      questions: insertedQuestions,
    };
  } catch (error: any) {
    console.error('Failed to autoGenerateMoreTopicsAndQuestions:', error);
    throw new Error(
      error.message || 'Không thể tự động tạo thêm chủ đề và câu hỏi mới.',
      { cause: error }
    );
  }
}

export async function autoGenerateQuestionsForFilter(payload: {
  gradeLevel: number;
  topicCode?: string;
  difficulty?: string;
  count?: number;
  creatorUid?: string;
}) {
  try {
    await ensureSeededDatabase();
    const cleanGrade =
      payload.gradeLevel >= 1 && payload.gradeLevel <= 12
        ? Math.round(payload.gradeLevel)
        : 5;

    const allTopics = await db.select().from(mathTopics);
    const gradeTopics = allTopics.filter((t) => t.gradeLevel === cleanGrade);

    let targetTopic = gradeTopics.find((t) => t.code === payload.topicCode);
    if (!targetTopic) {
      if (
        payload.topicCode &&
        payload.topicCode !== 'ALL' &&
        !allTopics.some((t) => t.code === payload.topicCode)
      ) {
        // Create the requested topic if it does not exist yet
        const createdTopics = await db
          .insert(mathTopics)
          .values({
            code: payload.topicCode,
            title: `Chuyên đề Toán Lớp ${cleanGrade} (${payload.topicCode})`,
            gradeLevel: cleanGrade,
            levelTier: getLevelTierForGrade(cleanGrade),
            description: `Chuyên đề bài tập tự động khởi tạo cho học sinh Lớp ${cleanGrade}.`,
            lessonOrder: gradeTopics.length + 1,
          })
          .onConflictDoNothing()
          .returning();
        targetTopic = createdTopics[0];
      }
      if (!targetTopic) {
        targetTopic = gradeTopics[0];
      }
    }

    // If the grade still has no topics at all, generate a new topic first
    if (!targetTopic) {
      const genTopicResult = await autoGenerateMoreTopicsAndQuestions(
        cleanGrade,
        payload.creatorUid || 'system'
      );
      return {
        topic: genTopicResult.topic,
        questions: genTopicResult.questions,
      };
    }

    const existingQuestions = await db.select().from(questions);
    const existingNormalizedPrompts = new Set(
      existingQuestions.map((q) => normalizePromptForDedup(q.prompt))
    );

    const requestedDiff = payload.difficulty;
    const diffsToGenerate: Array<'easy' | 'medium' | 'hard'> =
      requestedDiff === 'easy' ||
      requestedDiff === 'medium' ||
      requestedDiff === 'hard'
        ? [requestedDiff, requestedDiff, requestedDiff]
        : ['easy', 'medium', 'hard'];

    const insertedQuestions = [];
    for (let i = 0; i < diffsToGenerate.length; i++) {
      const diff = diffsToGenerate[i];
      const newQ = buildUniqueQuestionForTopicAndDifficulty(
        targetTopic.code,
        cleanGrade,
        targetTopic.title,
        diff,
        existingNormalizedPrompts,
        Date.now() % 10000 + i * 19 + cleanGrade * 7
      );
      const saved = await db
        .insert(questions)
        .values({
          ...newQ,
          sourceNote: 'Tự động tạo khi phát hiện thiếu câu hỏi (Không trùng lặp)',
          creatorUid: payload.creatorUid || 'system',
        })
        .returning();
      if (saved[0]) {
        insertedQuestions.push(saved[0]);
      }
    }

    return {
      topic: targetTopic,
      questions: insertedQuestions,
    };
  } catch (error: any) {
    console.error('Failed to autoGenerateQuestionsForFilter:', error);
    throw new Error(
      error.message || 'Không thể tự động tạo bổ sung câu hỏi.',
      { cause: error }
    );
  }
}



