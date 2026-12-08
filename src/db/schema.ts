import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. Users & Profiles (Roles: 'student' | 'teacher' | 'admin')
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  passwordHash: text('password_hash'),
  displayName: text('display_name').notNull().default('Học sinh PlayMind'),
  role: text('role').notNull().default('student'), // 'student' | 'teacher' | 'admin'
  gradeLevel: integer('grade_level').notNull().default(5), // 1..12
  levelTier: text('level_tier').notNull().default('Tiểu học'), // 'Tiểu học' | 'THCS' | 'THPT'
  xp: integer('xp').notNull().default(120),
  mindCoins: integer('mind_coins').notNull().default(250),
  streakDays: integer('streak_days').notNull().default(3),
  activePetId: integer('active_pet_id'),
  status: text('status').notNull().default('active'), // 'active' | 'locked'
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 2. Classes & Memberships
export const classes = pgTable('classes', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  gradeLevel: integer('grade_level').notNull(),
  inviteCode: text('invite_code').notNull().unique(),
  teacherUid: text('teacher_uid').notNull(),
  teacherName: text('teacher_name').notNull(),
  description: text('description').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const classMembers = pgTable('class_members', {
  id: serial('id').primaryKey(),
  classId: integer('class_id')
    .references(() => classes.id)
    .notNull(),
  studentUid: text('student_uid').notNull(),
  studentName: text('student_name').notNull(),
  joinedAt: timestamp('joined_at').defaultNow(),
});

// 3. Math Topics & Lessons (Grades 1..12)
export const mathTopics = pgTable('math_topics', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  gradeLevel: integer('grade_level').notNull(), // 1..12
  levelTier: text('level_tier').notNull(), // 'Tiểu học' | 'THCS' | 'THPT'
  description: text('description').notNull(),
  lessonOrder: integer('lesson_order').notNull().default(1),
  curriculumNote: text('curriculum_note').notNull().default('Nội dung định hướng mẫu - có thể cấu hình theo bộ sách'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// 4. Question Bank (Supports mcq, true_false, fill_number, matching, ordering, word_problem)
export const questions = pgTable('questions', {
  id: serial('id').primaryKey(),
  topicCode: text('topic_code').notNull(),
  gradeLevel: integer('grade_level').notNull(),
  levelTier: text('level_tier').notNull(),
  lessonTitle: text('lesson_title').notNull().default('Bài luyện tập cơ bản'),
  difficulty: text('difficulty').notNull().default('medium'), // 'easy' | 'medium' | 'hard'
  questionType: text('question_type').notNull().default('mcq'), // 'mcq' | 'true_false' | 'fill_number' | 'matching' | 'ordering' | 'word_problem'
  prompt: text('prompt').notNull(),
  optionsJson: text('options_json').notNull().default('[]'), // JSON string of choices or matching pairs
  correctAnswer: text('correct_answer').notNull(),
  explanation: text('explanation').notNull(),
  hintText: text('hint_text').notNull().default('Hãy đọc kỹ dữ kiện và thử tính từng bước nhé!'),
  basePoints: integer('base_points').notNull().default(20),
  suggestedSeconds: integer('suggested_seconds').notNull().default(30),
  approvalStatus: text('approval_status').notNull().default('sample'), // 'sample' | 'draft' | 'pending' | 'approved' | 'hidden'
  sourceNote: text('source_note').notNull().default('Nội dung mẫu minh họa (Chưa đối chiếu SGK chính thức)'),
  creatorUid: text('creator_uid').notNull().default('system'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 5. Assignments & Submissions
export const assignments = pgTable('assignments', {
  id: serial('id').primaryKey(),
  classId: integer('class_id').notNull(),
  title: text('title').notNull(),
  topicCode: text('topic_code').notNull(),
  gradeLevel: integer('grade_level').notNull(),
  difficulty: text('difficulty').notNull().default('medium'),
  questionCount: integer('question_count').notNull().default(5),
  dueDate: text('due_date').notNull(),
  teacherUid: text('teacher_uid').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 6. Quiz Practice Sessions & Answer Logs
export const gameSessions = pgTable('game_sessions', {
  id: serial('id').primaryKey(),
  sessionKey: text('session_key').notNull().unique(), // Prevents duplicate reward claims
  userUid: text('user_uid').notNull(),
  userName: text('user_name').notNull(),
  gradeLevel: integer('grade_level').notNull(),
  topicCode: text('topic_code').notNull(),
  gameMode: text('game_mode').notNull(), // 'quick_math' | 'math_battle' | 'number_puzzle' | 'math_matching' | 'math_challenge' | 'live_room'
  roomCode: text('room_code'),
  totalQuestions: integer('total_questions').notNull(),
  correctCount: integer('correct_count').notNull(),
  score: integer('score').notNull(),
  xpEarned: integer('xp_earned').notNull(),
  coinsEarned: integer('coins_earned').notNull(),
  durationSeconds: integer('duration_seconds').notNull(),
  detailsJson: text('details_json').notNull().default('[]'), // Step-by-step question & answer results
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. Live Rooms & Participants
export const gameRooms = pgTable('game_rooms', {
  id: serial('id').primaryKey(),
  roomCode: text('room_code').notNull().unique(),
  title: text('title').notNull(),
  hostUid: text('host_uid').notNull(),
  hostName: text('host_name').notNull(),
  gradeLevel: integer('grade_level').notNull(),
  topicCode: text('topic_code').notNull(),
  gameMode: text('game_mode').notNull().default('quick_math'),
  questionCount: integer('question_count').notNull().default(5),
  timePerQuestion: integer('time_per_question').notNull().default(25),
  status: text('status').notNull().default('waiting'), // 'waiting' | 'active' | 'paused' | 'finished'
  currentQuestionIndex: integer('current_question_index').notNull().default(0),
  questionsJson: text('questions_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const roomParticipants = pgTable('room_participants', {
  id: serial('id').primaryKey(),
  roomCode: text('room_code').notNull(),
  userUid: text('user_uid').notNull(),
  displayName: text('display_name').notNull(),
  gradeLevel: integer('grade_level').notNull(),
  petName: text('pet_name').notNull().default('MIMO'),
  score: integer('score').notNull().default(0),
  correctCount: integer('correct_count').notNull().default(0),
  answeredCount: integer('answered_count').notNull().default(0),
  lastAnsweredIndex: integer('last_answered_index').notNull().default(-1),
  isReady: boolean('is_ready').notNull().default(true),
  joinedAt: timestamp('joined_at').defaultNow(),
});

// 8. PlayMind Pets, Eggs, Inventory & Reward Transactions
export const userPets = pgTable('user_pets', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  speciesCode: text('species_code').notNull(), // 'mimo_star' | 'aqua_fin' | 'flame_kit' | 'nature_hoot' | 'cosmic_drake'
  nickname: text('nickname').notNull(),
  element: text('element').notNull(), // 'Aqua' | 'Flame' | 'Nature' | 'Cosmic'
  rarity: text('rarity').notNull(), // 'Common' | 'Rare' | 'Epic' | 'Legendary'
  stage: text('stage').notNull().default('Baby'), // 'Egg' | 'Baby' | 'Teen' | 'Legendary'
  level: integer('level').notNull().default(1),
  xp: integer('xp').notNull().default(0),
  equippedAccessory: text('equipped_accessory').notNull().default(''),
  isCompanion: boolean('is_companion').notNull().default(false),
  obtainedAt: timestamp('obtained_at').defaultNow(),
});

export const userInventory = pgTable('user_inventory', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  itemCode: text('item_code').notNull(),
  itemName: text('item_name').notNull(),
  itemType: text('item_type').notNull(), // 'egg' | 'accessory' | 'food'
  rarity: text('rarity').notNull().default('Common'),
  quantity: integer('quantity').notNull().default(1),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const rewardTransactions = pgTable('reward_transactions', {
  id: serial('id').primaryKey(),
  txKey: text('tx_key').notNull().unique(),
  userUid: text('user_uid').notNull(),
  reason: text('reason').notNull(),
  xpDelta: integer('xp_delta').notNull().default(0),
  coinsDelta: integer('coins_delta').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const classesRelations = relations(classes, ({ many }) => ({
  members: many(classMembers),
}));

export const classMembersRelations = relations(classMembers, ({ one }) => ({
  classObj: one(classes, {
    fields: [classMembers.classId],
    references: [classes.id],
  }),
}));
