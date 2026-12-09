import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  requireAuth,
  AuthRequest,
  hashPasswordScrypt,
  verifyPasswordScrypt,
  issueCustomSessionToken,
} from './src/middleware/auth.ts';
import {
  getOrCreateUserProfile,
  updateUserProfileSettings,
  getCurriculumTopics,
  createMathTopic,
  getQuestionsBank,
  createOrUpdateQuestion,
  deleteQuestionById,
  submitQuizSessionAndReward,
  getUserDashboardData,
  hatchOrEvolvePet,
  buyShopItemOrHatchInventoryEgg,
  createLiveRoom,
  getLiveRoomState,
  joinLiveRoomByCode,
  updateLiveRoomStatus,
  getTeacherWorkspaceData,
  createTeacherClass,
  joinClassByInviteCode,
  createClassAssignment,
  getLeaderboardByGrade,
  getAdminSystemOverview,
  adminUpdateUserRoleOrStatus,
  registerUserAccount,
  findUserByEmailForAuth,
  autoGenerateMoreTopicsAndQuestions,
  autoGenerateQuestionsForFilter,
} from './src/db/repository.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '5mb' }));

  // Custom Account Registration (Sign Up) & Email/Password Sign In
  app.post('/api/auth/register', async (req, res) => {
    try {
      const {
        displayName,
        email,
        password,
        role,
        gradeLevel,
        starterSpeciesCode,
        classInviteCode,
      } = req.body || {};

      if (!displayName || String(displayName).trim().length < 2) {
        return res
          .status(400)
          .json({ error: 'Vui lòng nhập họ tên hoặc biệt danh từ 2 ký tự trở lên.' });
      }
      if (!email || !String(email).includes('@')) {
        return res.status(400).json({ error: 'Vui lòng nhập địa chỉ email hợp lệ.' });
      }
      if (!password || String(password).length < 6) {
        return res
          .status(400)
          .json({ error: 'Mật khẩu cần có tối thiểu 6 ký tự.' });
      }

      const passwordHash = hashPasswordScrypt(String(password));
      const result = await registerUserAccount({
        displayName: String(displayName),
        email: String(email),
        passwordHash,
        role: role === 'teacher' ? 'teacher' : 'student',
        gradeLevel: Number(gradeLevel) || 5,
        starterSpeciesCode: String(starterSpeciesCode || 'mimo_star'),
        classInviteCode: classInviteCode ? String(classInviteCode) : undefined,
      });

      const token = issueCustomSessionToken({
        uid: result.user.uid,
        email: result.user.email,
        name: result.user.displayName,
      });

      res.status(201).json({
        token,
        user: {
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.displayName,
          role: result.user.role,
          gradeLevel: result.user.gradeLevel,
        },
        joinedClassName: result.joinedClassName,
      });
    } catch (error: any) {
      res
        .status(400)
        .json({ error: error.message || 'Không thể đăng ký tài khoản.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body || {};
      if (!email || !password) {
        return res
          .status(400)
          .json({ error: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
      }

      const foundUser = await findUserByEmailForAuth(String(email));
      if (!foundUser || !foundUser.passwordHash) {
        return res.status(401).json({
          error:
            'Email chưa được đăng ký mật khẩu hoặc thông tin đăng nhập không đúng.',
        });
      }

      if (foundUser.status === 'locked') {
        return res
          .status(403)
          .json({ error: 'Tài khoản này đang bị tạm khóa bởi Quản trị viên.' });
      }

      const isValid = verifyPasswordScrypt(
        String(password),
        foundUser.passwordHash
      );
      if (!isValid) {
        return res
          .status(401)
          .json({ error: 'Email hoặc mật khẩu không chính xác.' });
      }

      const token = issueCustomSessionToken({
        uid: foundUser.uid,
        email: foundUser.email,
        name: foundUser.displayName,
      });

      res.json({
        token,
        user: {
          uid: foundUser.uid,
          email: foundUser.email,
          displayName: foundUser.displayName,
          role: foundUser.role,
          gradeLevel: foundUser.gradeLevel,
        },
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi đăng nhập.' });
    }
  });

  // Public curriculum & leaderboard overview endpoints
  app.get('/api/public/curriculum', async (req, res) => {
    try {
      const grade = req.query.grade ? Number(req.query.grade) : undefined;
      const topics = await getCurriculumTopics(grade);
      res.json({ topics });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Lỗi tải khung chương trình.' });
    }
  });

  app.post(
    '/api/curriculum/auto-generate',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const gradeLevel = Number(req.body?.gradeLevel) || 5;
        const result = await autoGenerateMoreTopicsAndQuestions(
          gradeLevel,
          req.user!.uid
        );
        res.status(201).json(result);
      } catch (error: any) {
        res.status(400).json({
          error:
            error.message || 'Không thể tự động tạo thêm chủ đề và câu hỏi.',
        });
      }
    }
  );

  app.post(
    '/api/questions/auto-generate-missing',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const gradeLevel = Number(req.body?.gradeLevel) || 5;
        const topicCode = String(req.body?.topicCode || 'ALL');
        const difficulty = String(req.body?.difficulty || 'ALL');
        const result = await autoGenerateQuestionsForFilter({
          gradeLevel,
          topicCode,
          difficulty,
          creatorUid: req.user!.uid,
        });
        res.status(201).json(result);
      } catch (error: any) {
        res.status(400).json({
          error: error.message || 'Không thể tự động tạo câu hỏi mới.',
        });
      }
    }
  );

  app.get('/api/public/leaderboard', async (req, res) => {
    try {
      const grade = req.query.grade ? Number(req.query.grade) : undefined;
      const entries = await getLeaderboardByGrade(grade);
      res.json({ entries });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Lỗi tải bảng xếp hạng.' });
    }
  });

  // Authenticated Dashboard & Profile
  app.get('/api/me/dashboard', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      await getOrCreateUserProfile(uid, req.user!.email, req.user!.name);
      const data = await getUserDashboardData(uid);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Lỗi tải dữ liệu cá nhân.' });
    }
  });

  app.patch('/api/me/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const updated = await updateUserProfileSettings(uid, req.body);
      res.json({ profile: updated });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Lỗi cập nhật hồ sơ.' });
    }
  });

  // Join class by invite code
  app.post('/api/classes/join', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const profile = await getOrCreateUserProfile(uid, req.user!.email, req.user!.name);
      const joinedClass = await joinClassByInviteCode(
        uid,
        profile.displayName,
        req.body.inviteCode || ''
      );
      res.json({ classObj: joinedClass });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Không thể tham gia lớp.' });
    }
  });

  // Questions Bank & Practice Quiz Fetch
  app.get('/api/questions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const list = await getQuestionsBank({
        gradeLevel: req.query.grade ? Number(req.query.grade) : undefined,
        topicCode: req.query.topicCode ? String(req.query.topicCode) : undefined,
        difficulty: req.query.difficulty ? String(req.query.difficulty) : undefined,
        questionType: req.query.questionType ? String(req.query.questionType) : undefined,
        approvalStatus: req.query.approvalStatus
          ? String(req.query.approvalStatus)
          : undefined,
      });
      res.json({ questions: list });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Lỗi tải câu hỏi.' });
    }
  });

  app.post('/api/questions', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const saved = await createOrUpdateQuestion(uid, req.body);
      res.json({ question: saved });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi lưu câu hỏi.' });
    }
  });

  app.post('/api/questions/bulk-import', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const items = Array.isArray(req.body.items) ? req.body.items : [];
      const created = [];
      for (const item of items) {
        const q = await createOrUpdateQuestion(uid, item);
        created.push(q);
      }
      res.json({ importedCount: created.length, questions: created });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi import danh sách câu hỏi.' });
    }
  });

  app.delete('/api/questions/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const result = await deleteQuestionById(id);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi xóa câu hỏi.' });
    }
  });

  // Quiz Submission & Server-Validated Rewards
  app.post('/api/quiz/submit', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const result = await submitQuizSessionAndReward(uid, req.body);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi nộp bài.' });
    }
  });

  // Pets & Shop Endpoints
  app.post('/api/pets/action', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const result = await hatchOrEvolvePet(uid, req.body.action, req.body);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi thao tác thú cưng.' });
    }
  });

  app.post('/api/shop/transaction', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const result = await buyShopItemOrHatchInventoryEgg(
        uid,
        req.body.itemCode,
        req.body.mode
      );
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi giao dịch cửa hàng.' });
    }
  });

  // Live Room Endpoints
  app.post('/api/live-rooms', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const profile = await getOrCreateUserProfile(uid, req.user!.email, req.user!.name);
      const room = await createLiveRoom(uid, profile.displayName, req.body);
      res.json({ room });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi tạo phòng chơi.' });
    }
  });

  app.get('/api/live-rooms/:code', requireAuth, async (req: AuthRequest, res) => {
    try {
      const state = await getLiveRoomState(req.params.code);
      res.json(state);
    } catch (error: any) {
      res.status(404).json({ error: error.message || 'Không tìm thấy phòng chơi.' });
    }
  });

  app.post('/api/live-rooms/:code/join', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const profile = await getOrCreateUserProfile(uid, req.user!.email, req.user!.name);
      const state = await joinLiveRoomByCode(
        uid,
        profile.displayName,
        profile.gradeLevel,
        req.params.code
      );
      res.json(state);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Không thể vào phòng chơi.' });
    }
  });

  app.patch('/api/live-rooms/:code/status', requireAuth, async (req: AuthRequest, res) => {
    try {
      const state = await updateLiveRoomStatus(
        req.params.code,
        req.body.status,
        req.body.currentQuestionIndex
      );
      res.json(state);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Không thể điều khiển phòng chơi.' });
    }
  });

  // Teacher Workspace Endpoints
  app.get('/api/teacher/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const profile = await getOrCreateUserProfile(uid, req.user!.email, req.user!.name);
      const data = await getTeacherWorkspaceData(uid, profile.role);
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Lỗi tải không gian giáo viên.' });
    }
  });

  app.post('/api/teacher/classes', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const profile = await getOrCreateUserProfile(uid, req.user!.email, req.user!.name);
      const created = await createTeacherClass(uid, profile.displayName, req.body);
      res.json({ classObj: created });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi tạo lớp học.' });
    }
  });

  app.post('/api/teacher/assignments', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const created = await createClassAssignment(uid, req.body);
      res.json({ assignment: created });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi giao bài tập.' });
    }
  });

  // Admin System Endpoints
  app.get('/api/admin/overview', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = await getAdminSystemOverview();
      res.json(data);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Lỗi tải trang quản trị.' });
    }
  });

  app.post('/api/admin/topics', requireAuth, async (req: AuthRequest, res) => {
    try {
      const topic = await createMathTopic(req.body);
      res.json({ topic });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi tạo chủ đề Toán.' });
    }
  });

  app.patch('/api/admin/users/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const updated = await adminUpdateUserRoleOrStatus(
        Number(req.params.id),
        req.body
      );
      res.json({ user: updated });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Lỗi cập nhật tài khoản.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PLAYMIND MATH Server running on http://localhost:${PORT}`);
  });
}

startServer();
