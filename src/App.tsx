import React, { useState, useEffect, useCallback } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import {
  BookOpen,
  Trophy,
  Sparkles,
  Radio,
  GraduationCap,
  Coins,
  Flame,
  Play,
  Swords,
  Puzzle,
  Grid,
  Map,
  CheckCircle2,
  LogOut,
  UserCheck,
  UserPlus,
  Shield,
  Users,
} from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase.ts';
import { ResilientImage } from './components/ResilientImage.tsx';
import { MASCOT_MIMO_URL, PET_SPECIES_CATALOG } from './data/seedData.ts';
import { QuizArena, QuestionItem } from './features/quiz/QuizArena.tsx';
import { PetsSanctuary } from './features/pets/PetsSanctuary.tsx';
import { LiveRoomArena } from './features/live-room/LiveRoomArena.tsx';
import { TeacherWorkspace } from './features/teacher/TeacherWorkspace.tsx';
import { AdminConsole } from './features/admin/AdminConsole.tsx';
import { AuthModal } from './features/auth/AuthModal.tsx';

type NavSection =
  | 'practice'
  | 'pets'
  | 'leaderboard'
  | 'management';

type GameModeOption =
  | 'quick_math'
  | 'math_battle'
  | 'number_puzzle'
  | 'math_matching'
  | 'math_challenge';

export default function App() {
  // Persistent Auth token in localStorage so user accounts never automatically log out when exiting/reloading
  const [authToken, setAuthTokenState] = useState<string>(() => {
    try {
      return localStorage.getItem('playmind_auth_token') || 'demo-student-token';
    } catch {
      return 'demo-student-token';
    }
  });
  const [firebaseUser, setFirebaseUser] = useState<any>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('practice');

  const setAuthToken = useCallback((nextToken: string) => {
    setAuthTokenState(nextToken);
    try {
      localStorage.setItem('playmind_auth_token', nextToken);
    } catch {
      // ignore storage errors in private mode
    }
  }, []);

  // Server state
  const [dashboard, setDashboard] = useState<any>(null);
  const [topics, setTopics] = useState<any[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [selectedGrade, setSelectedGrade] = useState<number>(5);
  const [selectedTopicCode, setSelectedTopicCode] = useState<string>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('ALL');
  const [selectedGameMode, setSelectedGameMode] =
    useState<GameModeOption>('quick_math');
  const [isPlayingQuiz, setIsPlayingQuiz] = useState<boolean>(false);

  // Class invite input & Auth modal state
  const [classInviteInput, setClassInviteInput] = useState('PM5A2026');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'register' | 'login'>(
    'register'
  );
  const [generatingTopic, setGeneratingTopic] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 4500);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser(user);
        const idToken = await user.getIdToken();
        setAuthToken(idToken);
      } else {
        setFirebaseUser(null);
      }
    });
    return () => unsub();
  }, [setAuthToken]);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [dashRes, curRes, qRes, lbRes] = await Promise.all([
        fetch('/api/me/dashboard', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch('/api/public/curriculum'),
        fetch('/api/questions', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch('/api/public/leaderboard'),
      ]);

      if (dashRes.ok) {
        const dashData = await dashRes.json();
        setDashboard(dashData);
        if (dashData.profile?.gradeLevel) {
          setSelectedGrade(dashData.profile.gradeLevel);
        }
      }
      if (curRes.ok) {
        const curData = await curRes.json();
        setTopics(curData.topics || []);
      }
      if (qRes.ok) {
        const qData = await qRes.json();
        setQuestions(qData.questions || []);
      }
      if (lbRes.ok) {
        const lbData = await lbRes.json();
        setLeaderboard(lbData.entries || []);
      }
    } catch (error) {
      console.error('Error loading application data:', error);
    } finally {
      setLoadingData(false);
    }
  }, [authToken]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleGoogleSignIn = async () => {
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const token = await cred.user.getIdToken();
      setAuthToken(token);
      showToast(`Xin chào ${cred.user.displayName || cred.user.email}!`);
    } catch (error: any) {
      showToast(
        'Đăng nhập Google bị hủy hoặc trình duyệt chặn popup. Bạn vẫn có thể dùng chế độ Tài khoản Demo bên dưới.'
      );
    }
  };

  const handleSignOutOrSwitchDemo = async (
    demoToken: 'demo-student-token' | 'demo-teacher-token' | 'demo-admin-token'
  ) => {
    if (firebaseUser) {
      await signOut(auth);
      setFirebaseUser(null);
    }
    setAuthToken(demoToken);
    setIsPlayingQuiz(false);
    if (demoToken === 'demo-teacher-token' || demoToken === 'demo-admin-token') {
      setActiveNav('management');
    } else {
      setActiveNav('practice');
    }
    showToast(
      demoToken === 'demo-student-token'
        ? 'Đã chuyển sang tài khoản Học sinh Demo (Minh Khôi - Lớp 5A)'
        : demoToken === 'demo-teacher-token'
        ? 'Đã chuyển sang tài khoản Giáo viên Demo (Cô Thuỳ Trang)'
        : 'Đã chuyển sang tài khoản Quản trị viên Hệ thống'
    );
  };

  const handleChangeGrade = async (nextGrade: number) => {
    setSelectedGrade(nextGrade);
    setSelectedTopicCode('ALL');
    setIsPlayingQuiz(false);
    try {
      await fetch('/api/me/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ gradeLevel: nextGrade }),
      });
      await loadAllData();
      showToast(`Đã chuyển chương trình học sang Khối Lớp ${nextGrade}.`);
    } catch {
      // fallback locally
    }
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classInviteInput.trim()) return;
    try {
      const res = await fetch('/api/classes/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ inviteCode: classInviteInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(`Đã tham gia lớp "${data.classObj.name}" thành công!`);
      await loadAllData();
    } catch (err: any) {
      showToast(err.message || 'Không thể tham gia lớp.');
    }
  };

  const handleAutoGenerateTopicAndQuestions = async () => {
    if (generatingTopic) return;
    setGeneratingTopic(true);
    try {
      const res = await fetch('/api/curriculum/auto-generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ gradeLevel: selectedGrade }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await loadAllData();
      if (data.topic?.code) {
        setSelectedTopicCode(data.topic.code);
      }
      showToast(
        `Đã tự tạo chủ đề mới "${data.topic?.title}" cùng ${
          data.questions?.length || 3
        } câu hỏi mới hoàn toàn không trùng lặp cho Lớp ${selectedGrade}!`
      );
    } catch (err: any) {
      showToast(err.message || 'Không thể tự tạo thêm chủ đề mới.');
    } finally {
      setGeneratingTopic(false);
    }
  };

  const handleQuizSubmit = async (payload: any) => {
    const res = await fetch('/api/quiz/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Lỗi nộp bài.');
      throw new Error(data.error);
    }
    showToast(
      `Hoàn thành bài tập! Nhận +${data.session?.xpEarned || 0} XP và +${
        data.session?.coinsEarned || 0
      } MindCoins!`
    );
    await loadAllData();
    return data;
  };

  const handlePetAction = async (payload: any) => {
    const res = await fetch('/api/pets/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Không thể thực hiện thao tác thú cưng.');
      return;
    }
    showToast(data.message);
    await loadAllData();
  };

  const handleShopTransaction = async (payload: {
    itemCode: string;
    mode: 'buy' | 'hatch_inventory_egg' | 'roll_random_egg_1000';
  }) => {
    const res = await fetch('/api/shop/transaction', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Giao dịch chưa thành công.');
      return;
    }
    showToast(data.message);
    await loadAllData();
  };

  const profile = dashboard?.profile || {
    displayName: 'Minh Khôi (Lớp 5A)',
    role: 'student',
    gradeLevel: selectedGrade,
    levelTier:
      selectedGrade <= 5 ? 'Tiểu học' : selectedGrade <= 9 ? 'THCS' : 'THPT',
    xp: 340,
    mindCoins: 420,
    streakDays: 5,
  };

  const companionPet =
    dashboard?.pets?.find((p: any) => p.isCompanion) || dashboard?.pets?.[0];
  const companionSpecies = PET_SPECIES_CATALOG.find(
    (s) => s.speciesCode === companionPet?.speciesCode
  );

  // Strictly filter topics and questions by the selected grade level (never mix Grade 1 with Grade 9)
  // and guarantee zero duplicate question prompts
  const gradeTopics = topics.filter((t) => t.gradeLevel === selectedGrade);
  const rawGradeQuestions = questions.filter((q) => {
    if (q.gradeLevel !== selectedGrade) return false;
    if (selectedTopicCode !== 'ALL' && q.topicCode !== selectedTopicCode)
      return false;
    if (selectedDifficulty !== 'ALL' && q.difficulty !== selectedDifficulty)
      return false;
    if (q.approvalStatus === 'hidden') return false;
    return true;
  });

  const seenQuestionPrompts = new Set<string>();
  const gradeQuestions = rawGradeQuestions.filter((q) => {
    const normalizedPrompt = String(q.prompt || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
    if (!normalizedPrompt || seenQuestionPrompts.has(normalizedPrompt)) {
      return false;
    }
    seenQuestionPrompts.add(normalizedPrompt);
    return true;
  });

  // Automatically detect when no questions exist for the selected Grade / Topic / Difficulty and generate them!
  const handleAutoGenerateMissingQuestions = useCallback(async () => {
    if (generatingTopic) return;
    setGeneratingTopic(true);
    try {
      const res = await fetch('/api/questions/auto-generate-missing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          gradeLevel: selectedGrade,
          topicCode: selectedTopicCode,
          difficulty: selectedDifficulty,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        await loadAllData();
        showToast(
          `Hệ thống phát hiện chưa có câu hỏi nên đã tự động tạo mới ${
            data.questions?.length || 3
          } câu hỏi không trùng lặp cho Lớp ${selectedGrade}!`
        );
      }
    } catch {
      // ignore transient error
    } finally {
      setGeneratingTopic(false);
    }
  }, [
    authToken,
    generatingTopic,
    loadAllData,
    selectedDifficulty,
    selectedGrade,
    selectedTopicCode,
  ]);

  useEffect(() => {
    if (!loadingData && !generatingTopic && gradeQuestions.length === 0) {
      handleAutoGenerateMissingQuestions();
    }
  }, [
    loadingData,
    generatingTopic,
    gradeQuestions.length,
    handleAutoGenerateMissingQuestions,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-2.5 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setIsPlayingQuiz(false);
            setActiveNav('practice');
          }}
          className="text-lg font-extrabold tracking-tight text-[#3975DC] font-display whitespace-nowrap shrink-0"
        >
          PLAYMIND MATH
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
          <button
            type="button"
            onClick={() => {
              setIsPlayingQuiz(false);
              setActiveNav('practice');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'practice'
                ? 'text-[#3975DC] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Luyện Toán
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlayingQuiz(false);
              setActiveNav('pets');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'pets'
                ? 'text-[#3975DC] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Thú Cưng
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlayingQuiz(false);
              setActiveNav('leaderboard');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'leaderboard'
                ? 'text-[#3975DC] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Xếp Hạng
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlayingQuiz(false);
              setActiveNav('management');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'management'
                ? 'text-[#3975DC] underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Giáo Viên & Admin
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setAuthModalMode('register');
              setIsAuthModalOpen(true);
            }}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#3975DC] rounded-xl hover:bg-[#2f63be] transition-colors whitespace-nowrap shrink-0"
          >
            {authToken.startsWith('pmcustom.') || firebaseUser
              ? `Tài khoản: ${profile.displayName}`
              : 'Đăng ký / Đăng nhập'}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
        {(
          [
            { id: 'practice', label: 'Luyện Toán' },
            { id: 'pets', label: 'Thú Cưng' },
            { id: 'leaderboard', label: 'Xếp Hạng' },
            { id: 'management', label: 'Giáo Viên' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setIsPlayingQuiz(false);
              setActiveNav(tab.id);
            }}
            className={`px-3 py-1 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 ${
              activeNav === tab.id
                ? 'bg-[#3975DC] text-white'
                : 'text-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* WORKSPACE TOOLBAR (Role Switcher & User Telemetry) */}
      <div className="bg-white border-b border-slate-200/80 px-6 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Role Switcher for Instant Demo Evaluation */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              Vai trò trải nghiệm:
            </span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleSignOutOrSwitchDemo('demo-student-token')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  authToken === 'demo-student-token'
                    ? 'bg-white text-[#3975DC] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Học sinh Demo
              </button>
              <button
                type="button"
                onClick={() => handleSignOutOrSwitchDemo('demo-teacher-token')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  authToken === 'demo-teacher-token'
                    ? 'bg-white text-[#8861D9] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Giáo viên Demo
              </button>
              <button
                type="button"
                onClick={() => handleSignOutOrSwitchDemo('demo-admin-token')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  authToken === 'demo-admin-token'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Quản trị viên Demo
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setAuthModalMode('register');
                setIsAuthModalOpen(true);
              }}
              className="px-2.5 py-1 text-xs font-bold text-[#3975DC] bg-[#3975DC]/10 hover:bg-[#3975DC]/20 rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Đăng ký tài khoản mới</span>
            </button>
          </div>

          {/* Active Student Metrics */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-4 text-slate-700 tabular-nums">
              <span className="flex items-center gap-1 text-[#8861D9]">
                <Sparkles className="w-3.5 h-3.5" />
                {profile.xp} XP
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <Coins className="w-3.5 h-3.5" />
                {profile.mindCoins} MindCoins
              </span>
              <span className="flex items-center gap-1 text-rose-600">
                <Flame className="w-3.5 h-3.5" />
                Chuỗi {profile.streakDays} ngày
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Feedback Banner */}
      {toastMessage && (
        <div className="max-w-7xl mx-auto w-full px-6 pt-2">
          <div className="p-2.5 rounded-xl bg-[#3975DC] text-white text-xs font-semibold flex items-center justify-between shadow-sm">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage('')}
              className="underline ml-4"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-4">
        {isPlayingQuiz ? (
          <QuizArena
            questions={gradeQuestions}
            gradeLevel={selectedGrade}
            topicCode={
              selectedTopicCode === 'ALL'
                ? gradeTopics[0]?.code || `G${selectedGrade}_GENERAL`
                : selectedTopicCode
            }
            gameMode={selectedGameMode}
            onSubmitSession={handleQuizSubmit}
            onExit={() => setIsPlayingQuiz(false)}
            onAutoGenerateMissingQuestions={handleAutoGenerateMissingQuestions}
          />
        ) : activeNav === 'practice' ? (
          <div className="space-y-4">
            {/* COMPACT ALL-IN-ONE HERO + GRADE & TOPIC COMBOBOXES */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#3975DC]">
                    PLAYMIND MATH — Play Smart. Think Big. · Chương trình Toán Lớp {selectedGrade} ({profile.levelTier})
                  </p>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                    Chinh phục Toán Lớp {selectedGrade} cùng linh vật trí tuệ MIMO
                  </h1>
                  <p className="text-xs text-slate-600 max-w-3xl">
                    Chọn lớp, chọn chủ đề bài học và chế độ chơi ngay bên dưới để bắt đầu luyện Toán, tích lũy XP, nhận MindCoins và tiến hóa thú cưng.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={generatingTopic}
                    onClick={handleAutoGenerateTopicAndQuestions}
                    className="px-3.5 py-2.5 bg-[#8861D9] text-white text-xs font-bold rounded-xl hover:bg-[#734bc4] disabled:opacity-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {generatingTopic
                        ? 'Đang tạo chủ đề mới...'
                        : `+ Tự tạo chủ đề Lớp ${selectedGrade}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsPlayingQuiz(true)}
                    className="px-5 py-2.5 bg-[#3975DC] text-white text-xs sm:text-sm font-bold rounded-xl hover:bg-[#2f63be] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm"
                  >
                    <Play className="w-4 h-4" />
                    <span>Bắt đầu luyện Toán Lớp {selectedGrade}</span>
                  </button>
                </div>
              </div>

              {/* 3 COMBOBOX FILTERS IN ONE COMPACT ROW: GRADE, TOPIC, DIFFICULTY */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                {/* 1. Grade Combobox */}
                <div className="md:col-span-3 space-y-1">
                  <label
                    htmlFor="hero-single-grade-select"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    1. Chọn cấp học & lớp (Lớp 1 – 12):
                  </label>
                  <select
                    id="hero-single-grade-select"
                    value={selectedGrade}
                    onChange={(e) => handleChangeGrade(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-[#3975DC] focus:bg-white transition-colors"
                  >
                    <optgroup label="Tiểu học (Lớp 1 – Lớp 5)">
                      {[1, 2, 3, 4, 5].map((g) => (
                        <option key={g} value={g}>
                          Lớp {g} — Tiểu học
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="THCS (Lớp 6 – Lớp 9)">
                      {[6, 7, 8, 9].map((g) => (
                        <option key={g} value={g}>
                          Lớp {g} — THCS
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="THPT (Lớp 10 – Lớp 12)">
                      {[10, 11, 12].map((g) => (
                        <option key={g} value={g}>
                          Lớp {g} — THPT
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* 2. Topic Combobox (Displays question count of the currently selected difficulty) */}
                <div className="md:col-span-6 space-y-1">
                  <label
                    htmlFor="hero-topic-select"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    2. Chọn Chủ đề & Bài học Toán Lớp {selectedGrade} (Theo mức độ:{' '}
                    {selectedDifficulty === 'easy'
                      ? 'Cơ bản'
                      : selectedDifficulty === 'medium'
                      ? 'Trung bình'
                      : selectedDifficulty === 'hard'
                      ? 'Nâng cao'
                      : 'Tất cả mức độ'}
                    ):
                  </label>
                  <select
                    id="hero-topic-select"
                    value={selectedTopicCode}
                    onChange={(e) => setSelectedTopicCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-[#3975DC] focus:bg-white transition-colors"
                  >
                    {(() => {
                      const diffLabel =
                        selectedDifficulty === 'easy'
                          ? 'Mức Cơ bản'
                          : selectedDifficulty === 'medium'
                          ? 'Mức Trung bình'
                          : selectedDifficulty === 'hard'
                          ? 'Mức Nâng cao'
                          : 'Tất cả mức độ';

                      const allGradeDiffSeen = new Set<string>();
                      const allGradeDiffCount = questions.filter((q) => {
                        if (q.gradeLevel !== selectedGrade) return false;
                        if (q.approvalStatus === 'hidden') return false;
                        if (
                          selectedDifficulty !== 'ALL' &&
                          q.difficulty !== selectedDifficulty
                        )
                          return false;
                        const norm = String(q.prompt || '')
                          .trim()
                          .replace(/\s+/g, ' ')
                          .toLowerCase();
                        if (!norm || allGradeDiffSeen.has(norm)) return false;
                        allGradeDiffSeen.add(norm);
                        return true;
                      }).length;

                      return (
                        <>
                          <option value="ALL">
                            Tất cả chủ đề Toán Lớp {selectedGrade} — {allGradeDiffCount} câu hỏi ({diffLabel})
                          </option>
                          {gradeTopics.map((topic, index) => {
                            const topicSeen = new Set<string>();
                            const topicQCount = questions.filter((q) => {
                              if (
                                q.gradeLevel !== selectedGrade ||
                                q.topicCode !== topic.code
                              )
                                return false;
                              if (q.approvalStatus === 'hidden') return false;
                              if (
                                selectedDifficulty !== 'ALL' &&
                                q.difficulty !== selectedDifficulty
                              )
                                return false;
                              const norm = String(q.prompt || '')
                                .trim()
                                .replace(/\s+/g, ' ')
                                .toLowerCase();
                              if (!norm || topicSeen.has(norm)) return false;
                              topicSeen.add(norm);
                              return true;
                            }).length;

                            return (
                              <option key={topic.code} value={topic.code}>
                                {topic.title} — {topicQCount} câu hỏi ({diffLabel})
                              </option>
                            );
                          })}
                        </>
                      );
                    })()}
                  </select>
                </div>

                {/* 3. Difficulty Combobox */}
                <div className="md:col-span-3 space-y-1">
                  <label
                    htmlFor="hero-difficulty-select"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    3. Chọn mức độ câu hỏi:
                  </label>
                  <select
                    id="hero-difficulty-select"
                    value={selectedDifficulty}
                    onChange={(e) => {
                      const nextDiff = e.target.value;
                      setSelectedDifficulty(nextDiff);
                      const label =
                        nextDiff === 'easy'
                          ? 'Cơ bản'
                          : nextDiff === 'medium'
                          ? 'Trung bình'
                          : nextDiff === 'hard'
                          ? 'Nâng cao'
                          : 'Tất cả mức độ';
                      showToast(
                        `Đã chuyển sang bộ câu hỏi mức độ: ${label} (Lớp ${selectedGrade}).`
                      );
                    }}
                    className="w-full px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-[#3975DC] focus:bg-white transition-colors"
                  >
                    <option value="ALL">Tất cả mức độ (Cơ bản → Nâng cao)</option>
                    <option value="easy">Mức độ: Cơ bản</option>
                    <option value="medium">Mức độ: Trung bình</option>
                    <option value="hard">Mức độ: Nâng cao</option>
                  </select>
                </div>
              </div>

              {/* Active Topic & Difficulty Quick Summary Bar */}
              {(() => {
                const currentTopic = gradeTopics.find(
                  (t) => t.code === selectedTopicCode
                );
                const diffTitle =
                  selectedDifficulty === 'easy'
                    ? 'Cơ bản'
                    : selectedDifficulty === 'medium'
                    ? 'Trung bình'
                    : selectedDifficulty === 'hard'
                    ? 'Nâng cao'
                    : 'Tất cả mức độ';
                return (
                  <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="text-slate-700">
                      <span className="font-bold text-slate-900">
                        {currentTopic
                          ? `Đang chọn: ${currentTopic.title}`
                          : `Đang chọn: Tất cả ${gradeTopics.length} chủ đề Toán Lớp ${selectedGrade}`}
                      </span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className="font-semibold text-[#8861D9]">
                        Độ khó: {diffTitle}
                      </span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className="text-slate-600">
                        {currentTopic
                          ? currentTopic.description
                          : 'Hệ thống tự động cập nhật bộ câu hỏi tương ứng với mức độ khó đã chọn.'}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#3975DC] whitespace-nowrap shrink-0">
                      Có {gradeQuestions.length} câu hỏi mức &ldquo;{diffTitle}&rdquo;
                    </span>
                  </div>
                );
              })()}
            </section>
          </div>
        ) : activeNav === 'pets' ? (
          <PetsSanctuary
            pets={dashboard?.pets || []}
            inventory={dashboard?.inventory || []}
            mindCoins={profile.mindCoins}
            userXp={profile.xp}
            onPetAction={handlePetAction}
            onShopTransaction={handleShopTransaction}
          />
        ) : activeNav === 'leaderboard' ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">
                  Bảo mật dữ liệu học sinh: Chỉ hiển thị biệt danh học tập, ẩn hoàn toàn email và thông tin cá nhân
                </p>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">
                  Bảng Xếp Hạng Học Sinh Toàn Trường
                </h2>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Thứ hạng</th>
                    <th className="py-3 px-4">Biệt danh học sinh</th>
                    <th className="py-3 px-4">Khối lớp</th>
                    <th className="py-3 px-4">Chuỗi ngày học</th>
                    <th className="py-3 px-4 text-right">Tổng XP tích lũy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.map((entry, idx) => (
                    <tr key={entry.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {entry.displayName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        Lớp {entry.gradeLevel} ({entry.levelTier})
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-700">
                        {entry.streakDays} ngày liên tiếp
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#3975DC] tabular-nums">
                        {entry.xp} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* TEACHER & ADMIN MANAGEMENT PORTAL */
          <div className="space-y-10">
            <TeacherWorkspace
              authToken={authToken}
              topics={topics}
              questions={questions}
              onRefreshQuestions={loadAllData}
            />

            {profile.role === 'admin' && (
              <AdminConsole
                authToken={authToken}
                onRefreshCurriculum={loadAllData}
              />
            )}
          </div>
        )}
      </main>

      {/* CLEAN FOOTER */}
      <footer className="bg-white border-t border-slate-200 px-6 py-3 mt-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            <strong>PLAYMIND MATH</strong> — Play Smart. Think Big. Nền tảng học Toán Lớp 1–12 & Sưu tập thú cưng kỳ ảo.
          </div>
          <div>
            Ngân hàng câu hỏi mẫu minh họa · Cam kết môi trường giáo dục an toàn, không thu phí mở trứng.
          </div>
        </div>
      </footer>

      {/* REGISTRATION & LOGIN MODAL */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        onClose={() => setIsAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onSuccessAuth={({ token, user, message }) => {
          setAuthToken(token);
          setSelectedGrade(user.gradeLevel || 5);
          if (user.role === 'teacher' || user.role === 'admin') {
            setActiveNav('management');
          } else {
            setActiveNav('practice');
          }
          showToast(message);
        }}
      />
    </div>
  );
}
