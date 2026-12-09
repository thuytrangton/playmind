import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRight,
  RotateCcw,
  Clock,
  ArrowUp,
  ArrowDown,
  Trophy,
  Swords,
  Lightbulb,
} from 'lucide-react';
import { ResilientImage } from '../../components/ResilientImage.tsx';
import { MASCOT_MIMO_URL } from '../../data/seedData.ts';

export interface QuestionItem {
  id: number;
  topicCode: string;
  gradeLevel: number;
  levelTier: string;
  lessonTitle: string;
  difficulty: string;
  questionType: string;
  prompt: string;
  optionsJson: string;
  correctAnswer: string;
  explanation: string;
  hintText: string;
  basePoints: number;
  suggestedSeconds: number;
  approvalStatus: string;
  sourceNote: string;
}

interface QuizArenaProps {
  questions: QuestionItem[];
  gradeLevel: number;
  topicCode: string;
  selectedDifficulty?: string;
  gameMode:
    | 'quick_math'
    | 'math_battle'
    | 'number_puzzle'
    | 'math_matching'
    | 'math_challenge';
  onSubmitSession: (payload: {
    sessionKey: string;
    gradeLevel: number;
    topicCode: string;
    gameMode: string;
    durationSeconds: number;
    untimedMode: boolean;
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
  }) => Promise<any>;
  onQuestionCompleted?: (questionId: number) => void;
  onExit: () => void;
  onAutoGenerateMissingQuestions?: () => Promise<void>;
}

const GAME_MODE_TITLES: Record<string, { title: string; subtitle: string }> = {
  quick_math: {
    title: 'Quick Math — Phản Xạ Toán Học',
    subtitle: 'Tính điểm cân bằng giữa độ chính xác, độ khó và thời gian hợp lý. Có thể tắt đồng hồ để luyện tập thư giãn.',
  },
  math_battle: {
    title: 'Math Battle — Đấu Trí Cùng Khối Lớp',
    subtitle: 'Thi đấu theo lượt với đối thủ cùng lớp học. Độ chính xác quyết định chiến thắng.',
  },
  number_puzzle: {
    title: 'Number Puzzle — Giải Mã Quy Luật',
    subtitle: 'Khám phá quy luật số học, điền đáp án và sắp xếp các bước giải logic.',
  },
  math_matching: {
    title: 'Math Matching — Ghép Đôi Biểu Thức',
    subtitle: 'Kết nối phép tính với kết quả hoặc khái niệm tương ứng, tối ưu thao tác chạm trên mọi thiết bị.',
  },
  math_challenge: {
    title: 'Math Challenge — Chinh Phục Lộ Trình',
    subtitle: 'Vượt qua chuỗi thử thách theo 3 chặng: Khởi Động → Tăng Tốc → Về Đích.',
  },
};

export const QuizArena: React.FC<QuizArenaProps> = ({
  questions: rawQuestions,
  gradeLevel,
  topicCode,
  selectedDifficulty = 'easy',
  gameMode,
  onSubmitSession,
  onQuestionCompleted,
  onExit,
  onAutoGenerateMissingQuestions,
}) => {
  // Strictly filter by selectedDifficulty and guarantee zero duplicate questions
  const filteredIncomingQuestions = React.useMemo(() => {
    const seenPrompts = new Set<string>();
    const seenIds = new Set<number>();
    return (rawQuestions || []).filter((q) => {
      if (
        selectedDifficulty &&
        selectedDifficulty !== 'ALL' &&
        q.difficulty !== selectedDifficulty
      ) {
        return false;
      }
      const norm = String(q.prompt || '')
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
      if (!norm || seenPrompts.has(norm) || seenIds.has(q.id)) {
        return false;
      }
      seenPrompts.add(norm);
      seenIds.add(q.id);
      return true;
    });
  }, [rawQuestions, selectedDifficulty]);

  // Latch active session questions so removing a completed question from the parent's unanswered pool
  // immediately upon answering does not unmount the current explanation or final summary screen
  const [sessionQuestions, setSessionQuestions] = useState<QuestionItem[]>(
    () => filteredIncomingQuestions
  );

  useEffect(() => {
    if (sessionQuestions.length === 0 && filteredIncomingQuestions.length > 0) {
      setSessionQuestions(filteredIncomingQuestions);
    }
  }, [filteredIncomingQuestions, sessionQuestions.length]);

  const questions = sessionQuestions;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [untimedMode, setUntimedMode] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [questionTimer, setQuestionTimer] = useState(0);
  const [showHint, setShowHint] = useState(false);

  // User answer states across different question types
  const [selectedInput, setSelectedInput] = useState('');
  const [orderingItems, setOrderingItems] = useState<string[]>([]);
  const [matchingLeftSelected, setMatchingLeftSelected] = useState<string | null>(null);
  const [matchingPairsState, setMatchingPairsState] = useState<Record<string, string>>({});

  // Verification & round tracking
  const [isCurrentChecked, setIsCurrentChecked] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState(false);
  const [submissions, setSubmissions] = useState<
    Array<{
      questionId: number;
      userAnswer: string;
      timeSpentSeconds: number;
      prompt?: string;
      correctAnswer?: string;
      explanation?: string;
      difficulty?: string;
      basePoints?: number;
      suggestedSeconds?: number;
    }>
  >([]);

  // Math Battle same-grade opponent state
  const [botScore, setBotScore] = useState(0);
  const [playerLiveScore, setPlayerLiveScore] = useState(0);

  // Final result screen
  const [submitting, setSubmitting] = useState(false);
  const [finalResult, setFinalResult] = useState<any | null>(null);
  const [sessionKey] = useState(() => `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    if (!currentQuestion) return;
    setSelectedInput('');
    setShowHint(false);
    setIsCurrentChecked(false);
    setIsCurrentCorrect(false);
    setQuestionTimer(0);
    setMatchingLeftSelected(null);
    setMatchingPairsState({});

    if (currentQuestion.questionType === 'ordering') {
      try {
        const parsed = JSON.parse(currentQuestion.optionsJson || '[]');
        // Shuffle slightly for interaction if needed
        const copy = [...parsed];
        if (copy.length > 1) {
          const first = copy.shift()!;
          copy.push(first);
        }
        setOrderingItems(copy);
      } catch {
        setOrderingItems([]);
      }
    }
  }, [currentIndex, currentQuestion]);

  useEffect(() => {
    if (finalResult || untimedMode || isCurrentChecked) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setQuestionTimer((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [finalResult, untimedMode, isCurrentChecked]);

  useEffect(() => {
    if ((!questions || questions.length === 0) && onAutoGenerateMissingQuestions) {
      onAutoGenerateMissingQuestions();
    }
  }, [questions, onAutoGenerateMissingQuestions]);

  if (!questions || questions.length === 0) {
    const diffLabel =
      selectedDifficulty === 'hard'
        ? 'Nâng cao'
        : selectedDifficulty === 'medium'
        ? 'Trung bình'
        : 'Cơ bản';
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-2xl mx-auto space-y-4">
        <p className="text-base font-bold text-[#3975DC]">
          Đang tự động khởi tạo bộ câu hỏi mới (Mức độ: {diffLabel}) cho Lớp {gradeLevel}...
        </p>
        <p className="text-xs text-slate-600">
          Các câu hỏi trước đó đã được hoàn thành và xóa khỏi danh sách câu chưa làm. Hệ thống đang tự động sinh câu hỏi mới không trùng lặp đúng mức độ khó bạn chọn.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          {onAutoGenerateMissingQuestions && (
            <button
              type="button"
              onClick={() => onAutoGenerateMissingQuestions()}
              className="px-5 py-2.5 bg-[#8861D9] text-white text-xs font-bold rounded-xl hover:bg-[#734bc4] transition-colors whitespace-nowrap shrink-0"
            >
              Tạo câu hỏi mới ngay
            </button>
          )}
          <button
            type="button"
            onClick={onExit}
            className="px-5 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  const normalize = (val: string) =>
    String(val || '')
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/,/g, '.')
      .toLowerCase();

  const buildCurrentUserAnswer = (): string => {
    if (!currentQuestion) return '';
    if (currentQuestion.questionType === 'ordering') {
      return orderingItems.join(',');
    }
    if (currentQuestion.questionType === 'matching') {
      try {
        const pairs: Array<{ left: string; right: string }> = JSON.parse(
          currentQuestion.optionsJson || '[]'
        );
        return pairs
          .map((p) => `${p.left}=${matchingPairsState[p.left] || ''}`)
          .join('|');
      } catch {
        return '';
      }
    }
    return selectedInput;
  };

  const handleCheckAnswer = () => {
    if (!currentQuestion || isCurrentChecked) return;
    const answerStr = buildCurrentUserAnswer();
    if (!answerStr.trim()) return;

    const correct =
      normalize(answerStr) === normalize(currentQuestion.correctAnswer);
    setIsCurrentChecked(true);
    setIsCurrentCorrect(correct);

    if (correct) {
      setPlayerLiveScore((prev) => prev + currentQuestion.basePoints);
    }

    // In Math Battle mode, simulate same-grade bot turn with 75% accuracy
    if (gameMode === 'math_battle') {
      const botGotIt = (currentIndex + gradeLevel) % 4 !== 0;
      if (botGotIt) {
        setBotScore((prev) => prev + currentQuestion.basePoints);
      }
    }

    setSubmissions((prev) => [
      ...prev,
      {
        questionId: currentQuestion.id,
        userAnswer: answerStr,
        timeSpentSeconds: questionTimer,
        prompt: currentQuestion.prompt,
        correctAnswer: currentQuestion.correctAnswer,
        explanation: currentQuestion.explanation,
        difficulty: currentQuestion.difficulty,
        basePoints: currentQuestion.basePoints,
        suggestedSeconds: currentQuestion.suggestedSeconds,
      },
    ]);

    // Immediately remove this completed question from the unanswered questions pool
    if (onQuestionCompleted) {
      onQuestionCompleted(currentQuestion.id);
    }
  };

  const handleNextOrFinish = async () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmitSession({
        sessionKey,
        gradeLevel,
        topicCode,
        gameMode,
        durationSeconds: Math.max(5, elapsedSeconds),
        untimedMode,
        submissions,
      });
      setFinalResult(res);
    } finally {
      setSubmitting(false);
    }
  };

  const moveOrderingItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderingItems.length) return;
    const copy = [...orderingItems];
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    setOrderingItems(copy);
  };

  // RESULT SUMMARY VIEW
  if (finalResult) {
    const sess = finalResult.session;
    const details = finalResult.details || [];
    const accuracy = Math.round(
      ((sess?.correctCount || 0) / Math.max(1, sess?.totalQuestions || 1)) * 100
    );

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-200 shrink-0">
                <ResilientImage
                  src={MASCOT_MIMO_URL}
                  alt="MIMO chúc mừng kết quả"
                />
              </div>
              <div>
                <p className="text-xs text-slate-500">
                  Hoàn thành lượt luyện tập · Lớp {gradeLevel} ·{' '}
                  {GAME_MODE_TITLES[gameMode]?.title}
                </p>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">
                  {accuracy >= 80
                    ? 'Xuất sắc! Tư duy Toán học thật nhạy bén!'
                    : accuracy >= 50
                    ? 'Làm tốt lắm! Cùng xem lời giải để tiến bộ hơn nhé!'
                    : 'Đừng nản lòng! MIMO đã chuẩn bị lời giải chi tiết cho bạn!'}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={onExit}
                className="px-5 py-2.5 bg-[#3975DC] text-white text-sm font-semibold rounded-xl hover:bg-[#2f63be] transition-colors whitespace-nowrap shrink-0"
              >
                Về bảng điều khiển
              </button>
            </div>
          </div>

          {/* Balanced KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs text-slate-500">Độ chính xác</p>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {sess?.correctCount}/{sess?.totalQuestions} ({accuracy}%)
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs text-slate-500">Tổng điểm đạt được</p>
              <p className="text-2xl font-bold text-[#3975DC] tabular-nums mt-1">
                {sess?.score} điểm
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs text-slate-500">Thưởng Kinh Nghiệm (XP)</p>
              <p className="text-2xl font-bold text-[#8861D9] tabular-nums mt-1">
                +{sess?.xpEarned} XP
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs text-slate-500">Thưởng MindCoins</p>
              <p className="text-2xl font-bold text-amber-600 tabular-nums mt-1">
                +{sess?.coinsEarned} Coins
              </p>
            </div>
          </div>

          {gameMode === 'math_battle' && (
            <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Swords className="w-4 h-4 text-[#8861D9]" />
                <span>Kết quả Math Battle (Cùng khối Lớp {gradeLevel}):</span>
              </div>
              <div className="text-sm font-bold tabular-nums">
                Bạn: {playerLiveScore} điểm · Đối thủ AI Lớp {gradeLevel}: {botScore} điểm{' '}
                —{' '}
                <span className="text-[#3975DC]">
                  {playerLiveScore >= botScore ? 'CHIẾN THẮNG!' : 'HẸN PHỤC THÙ!'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Detailed Step-by-Step Solutions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">
            Chi tiết đáp án & Lời giải từng bước
          </h3>
          <div className="divide-y divide-slate-100">
            {details.map((item: any, idx: number) => (
              <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-semibold text-slate-900">
                    Câu {idx + 1}: {item.prompt}
                  </p>
                  <span
                    className={`flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                      item.isCorrect ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {item.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Đúng (+{item.pointsAwarded}đ)
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" /> Cần ôn tập
                      </>
                    )}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Câu trả lời của bạn:{' '}
                  <strong className="text-slate-900">{item.userAnswer}</strong> · Đáp án
                  đúng: <strong className="text-emerald-700">{item.correctAnswer}</strong>
                </p>
                <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700 leading-relaxed">
                  <strong>Giải thích chi tiết:</strong> {item.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Parse options for current question
  let parsedOptions: any[] = [];
  try {
    parsedOptions = JSON.parse(currentQuestion.optionsJson || '[]');
  } catch {
    parsedOptions = [];
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Quiz HUD Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Lớp {currentQuestion.gradeLevel}</span>
            <span aria-hidden="true">·</span>
            <span>{currentQuestion.lessonTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#8861D9]">
              Độ khó đang chọn:{' '}
              {currentQuestion.difficulty === 'hard'
                ? 'Nâng cao'
                : currentQuestion.difficulty === 'medium'
                ? 'Trung bình'
                : 'Cơ bản'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-emerald-700">
              Còn lại{' '}
              {Math.max(
                0,
                questions.length - currentIndex - (isCurrentChecked ? 1 : 0)
              )}{' '}
              câu chưa làm trong lượt này
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {GAME_MODE_TITLES[gameMode]?.title}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setUntimedMode((prev) => !prev)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Clock className="w-3.5 h-3.5 text-[#3975DC]" />
            {untimedMode
              ? 'Chế độ: Không giới hạn giờ'
              : `Thời gian: ${questionTimer}s / ${currentQuestion.suggestedSeconds}s`}
          </button>

          <div className="text-sm font-bold text-slate-900 tabular-nums">
            Câu {currentIndex + 1} / {questions.length}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            Thoát
          </button>
        </div>
      </div>

      {/* Math Challenge Stage Map or Math Battle Score Bar */}
      {gameMode === 'math_challenge' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-2">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className={`flex-1 py-2 px-3 rounded-xl text-center text-xs font-semibold transition-colors ${
                idx === currentIndex
                  ? 'bg-[#3975DC] text-white'
                  : idx < currentIndex
                  ? 'bg-[#63D6B2]/20 text-emerald-800'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              Chặng {idx + 1}
            </div>
          ))}
        </div>
      )}

      {gameMode === 'math_battle' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Trophy className="w-5 h-5 text-[#3975DC]" />
            <span className="text-sm font-bold text-slate-900 tabular-nums">
              Bạn (Lớp {gradeLevel}): {playerLiveScore} điểm
            </span>
          </div>
          <span className="text-xs font-bold text-slate-400">ĐẤU CÙNG KHỐI LỚP</span>
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-[#8861D9] tabular-nums">
              Đối thủ MimoBot (Lớp {gradeLevel}): {botScore} điểm
            </span>
          </div>
        </div>
      )}

      {/* Main Question Stage */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-xl md:text-2xl font-bold text-slate-900 leading-snug">
            {currentQuestion.prompt}
          </h3>
          <button
            type="button"
            onClick={() => setShowHint((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Lightbulb className="w-4 h-4 text-amber-600" />
            Gợi ý từ MIMO
          </button>
        </div>

        {showHint && (
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center gap-3 text-sm text-amber-900">
            <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-amber-200">
              <ResilientImage src={MASCOT_MIMO_URL} alt="MIMO gợi ý" />
            </div>
            <div>
              <strong className="font-semibold">MIMO mách nhỏ: </strong>
              {currentQuestion.hintText}
            </div>
          </div>
        )}

        {/* Render by Question Type */}
        {(currentQuestion.questionType === 'mcq' ||
          currentQuestion.questionType === 'word_problem' ||
          currentQuestion.questionType === 'true_false') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {parsedOptions.map((optionText: string, idx: number) => {
              const isSelected = selectedInput === optionText;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isCurrentChecked}
                  onClick={() => setSelectedInput(optionText)}
                  className={`min-h-[56px] p-4 rounded-xl border text-left text-base font-semibold transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'border-[#3975DC] bg-[#3975DC]/10 text-[#3975DC]'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>
                    <span className="inline-block w-6 text-slate-400 font-mono">
                      {String.fromCharCode(65 + idx)}.
                    </span>{' '}
                    {optionText}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.questionType === 'fill_number' && (
          <div className="max-w-md space-y-2">
            <label className="block text-xs font-semibold text-slate-600">
              Nhập đáp án số hoặc biểu thức của bạn (Hệ thống tự chuẩn hóa dấu phẩy/chấm thập phân):
            </label>
            <input
              type="text"
              disabled={isCurrentChecked}
              value={selectedInput}
              onChange={(e) => setSelectedInput(e.target.value)}
              placeholder="Ví dụ: 39 hoặc 12,5"
              className="w-full px-4 py-3.5 text-lg font-mono font-bold rounded-xl border border-slate-300 focus:outline-none focus:border-[#3975DC]"
            />
          </div>
        )}

        {currentQuestion.questionType === 'ordering' && (
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-slate-500">
              Sử dụng nút Lên / Xuống để sắp xếp các bước hoặc con số theo đúng thứ tự:
            </p>
            {orderingItems.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4"
              >
                <span className="text-sm font-semibold text-slate-800">
                  <span className="font-mono text-[#3975DC] mr-2">#{idx + 1}</span>
                  {item}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isCurrentChecked || idx === 0}
                    onClick={() => moveOrderingItem(idx, -1)}
                    className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
                    aria-label="Chuyển lên"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isCurrentChecked || idx === orderingItems.length - 1}
                    onClick={() => moveOrderingItem(idx, 1)}
                    className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
                    aria-label="Chuyển xuống"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {currentQuestion.questionType === 'matching' && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-slate-500">
              Chạm vào một phép tính bên trái, sau đó chạm vào kết quả tương ứng bên phải để ghép đôi:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-700">Cột Phép Tính</p>
                {parsedOptions.map((pair: { left: string; right: string }, idx: number) => {
                  const isActive = matchingLeftSelected === pair.left;
                  const matchedVal = matchingPairsState[pair.left];
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isCurrentChecked}
                      onClick={() => setMatchingLeftSelected(pair.left)}
                      className={`w-full min-h-[48px] p-3.5 rounded-xl border text-left text-sm font-semibold flex items-center justify-between transition-colors ${
                        isActive
                          ? 'border-[#3975DC] bg-[#3975DC]/10 text-[#3975DC]'
                          : 'border-slate-200 bg-white text-slate-800'
                      }`}
                    >
                      <span>{pair.left}</span>
                      {matchedVal && (
                        <span className="text-xs font-mono text-[#8861D9]">
                          → {matchedVal}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-700">Cột Kết Quả</p>
                {parsedOptions.map((pair: { left: string; right: string }, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isCurrentChecked || !matchingLeftSelected}
                    onClick={() => {
                      if (!matchingLeftSelected) return;
                      setMatchingPairsState((prev) => ({
                        ...prev,
                        [matchingLeftSelected]: pair.right,
                      }));
                      setMatchingLeftSelected(null);
                    }}
                    className="w-full min-h-[48px] p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#8861D9]/10 hover:border-[#8861D9] text-left text-sm font-mono font-bold text-slate-900 transition-colors"
                  >
                    {pair.right}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step-by-step Solution Feedback after Check */}
        {isCurrentChecked && (
          <div
            className={`p-5 rounded-xl border space-y-2 ${
              isCurrentCorrect
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : 'bg-rose-50/70 border-rose-200 text-rose-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-base">
                {isCurrentCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Chính xác! Bạn nhận được điểm thưởng!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-600" />
                    <span>
                      Chưa chính xác. Đáp án đúng là: {currentQuestion.correctAnswer}
                    </span>
                  </>
                )}
              </div>
              <span className="text-xs font-semibold text-emerald-800 bg-emerald-100/80 border border-emerald-200 px-2.5 py-1 rounded-lg">
                Đã làm xong · Đã tự động xóa khỏi danh sách câu hỏi chưa làm
              </span>
            </div>
            <p className="text-sm leading-relaxed">
              <strong>Lời giải từng bước:</strong> {currentQuestion.explanation}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            Điểm cơ bản: <strong className="tabular-nums">{currentQuestion.basePoints} điểm</strong>
          </div>

          {!isCurrentChecked ? (
            <button
              type="button"
              onClick={handleCheckAnswer}
              className="px-6 py-3 bg-[#3975DC] text-white text-sm font-semibold rounded-xl hover:bg-[#2f63be] transition-colors whitespace-nowrap shrink-0"
            >
              Kiểm tra đáp án
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleNextOrFinish}
              className="px-6 py-3 bg-[#8861D9] text-white text-sm font-semibold rounded-xl hover:bg-[#734bc4] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>
                {submitting
                  ? 'Đang lưu kết quả...'
                  : currentIndex + 1 < questions.length
                  ? 'Câu tiếp theo'
                  : 'Hoàn thành & Nhận thưởng'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
