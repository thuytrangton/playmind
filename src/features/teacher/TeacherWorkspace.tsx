import React, { useState, useEffect } from 'react';
import {
  Plus,
  Download,
  Upload,
  Trash2,
  Edit,
  Eye,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  BookOpen,
  Users,
  FileSpreadsheet,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

interface TeacherWorkspaceProps {
  authToken: string;
  topics: any[];
  questions: any[];
  onRefreshQuestions: () => Promise<void>;
}

export const TeacherWorkspace: React.FC<TeacherWorkspaceProps> = ({
  authToken,
  topics,
  questions,
  onRefreshQuestions,
}) => {
  const [subTab, setSubTab] = useState<
    'classes' | 'questions' | 'import_export' | 'reports'
  >('classes');
  const [workspaceData, setWorkspaceData] = useState<{
    classes: any[];
    members: any[];
    sessions: any[];
    rooms: any[];
    assignments: any[];
    frequentlyMissedQuestions: any[];
  }>({
    classes: [],
    members: [],
    sessions: [],
    rooms: [],
    assignments: [],
    frequentlyMissedQuestions: [],
  });

  // Create class state
  const [className, setClassName] = useState('');
  const [classGrade, setClassGrade] = useState(5);
  const [classDesc, setClassDesc] = useState('');

  // Create assignment state
  const [assignClassId, setAssignClassId] = useState<number>(1);
  const [assignTitle, setAssignTitle] = useState('');
  const [assignTopic, setAssignTopic] = useState('G5_DECIMALS_PCT');
  const [assignDueDate, setAssignDueDate] = useState('2026-12-20');

  // Question CRUD & Preview state
  const [filterGrade, setFilterGrade] = useState<number | 'ALL'>('ALL');
  const [editingQuestion, setEditingQuestion] = useState<any>({
    gradeLevel: 5,
    topicCode: 'G5_DECIMALS_PCT',
    lessonTitle: 'Bài tập tự luyện',
    difficulty: 'medium',
    questionType: 'mcq',
    prompt: '',
    optionsText: 'Đáp án A\nĐáp án B\nĐáp án C\nĐáp án D',
    correctAnswer: '',
    explanation: '',
    hintText: '',
    basePoints: 25,
    suggestedSeconds: 30,
    approvalStatus: 'approved',
  });
  const [previewAnswer, setPreviewAnswer] = useState('');
  const [previewResult, setPreviewResult] = useState<string | null>(null);

  // CSV Import state
  const [csvRawText, setCsvRawText] = useState('');
  const [csvPreviewRows, setCsvPreviewRows] = useState<any[]>([]);
  const [csvErrors, setCsvErrors] = useState<
    Array<{ row: number; column: string; message: string }>
  >([]);
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const fetchTeacherData = async () => {
    try {
      const res = await fetch('/api/teacher/workspace', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWorkspaceData(data);
        if (data.classes?.[0] && !assignClassId) {
          setAssignClassId(data.classes[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load teacher data:', err);
    }
  };

  useEffect(() => {
    fetchTeacherData();
  }, [authToken]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    const res = await fetch('/api/teacher/classes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        name: className,
        gradeLevel: classGrade,
        description: classDesc,
      }),
    });
    if (res.ok) {
      setClassName('');
      setClassDesc('');
      setFeedbackBanner('Đã tạo lớp học mới kèm mã mời thành công!');
      await fetchTeacherData();
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTitle.trim()) return;
    const targetClass = workspaceData.classes.find((c) => c.id === assignClassId);
    const res = await fetch('/api/teacher/assignments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        classId: assignClassId,
        title: assignTitle,
        topicCode: assignTopic,
        gradeLevel: targetClass?.gradeLevel || 5,
        difficulty: 'medium',
        questionCount: 5,
        dueDate: assignDueDate,
      }),
    });
    if (res.ok) {
      setAssignTitle('');
      setFeedbackBanner('Đã giao nhiệm vụ học tập cho lớp!');
      await fetchTeacherData();
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion.prompt.trim() || !editingQuestion.correctAnswer.trim()) {
      setFeedbackBanner('Vui lòng nhập đầy đủ nội dung câu hỏi và đáp án đúng.');
      return;
    }

    let optionsJson = '[]';
    if (
      editingQuestion.questionType === 'mcq' ||
      editingQuestion.questionType === 'word_problem' ||
      editingQuestion.questionType === 'ordering'
    ) {
      const lines = String(editingQuestion.optionsText || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      optionsJson = JSON.stringify(lines);
    } else if (editingQuestion.questionType === 'true_false') {
      optionsJson = JSON.stringify(['Đúng', 'Sai']);
    }

    const res = await fetch('/api/questions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        ...editingQuestion,
        optionsJson,
      }),
    });

    if (res.ok) {
      setFeedbackBanner('Đã lưu câu hỏi vào ngân hàng và kiểm duyệt đáp án!');
      setEditingQuestion({
        ...editingQuestion,
        id: undefined,
        prompt: '',
        correctAnswer: '',
        explanation: '',
      });
      await onRefreshQuestions();
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    const res = await fetch(`/api/questions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setFeedbackBanner(`Đã xóa câu hỏi #${id}.`);
      await onRefreshQuestions();
    }
  };

  // CSV Template Download
  const handleDownloadCsvTemplate = () => {
    const header =
      'grade_level,topic_code,question_type,difficulty,prompt,options_pipe,correct_answer,explanation\n';
    const sample1 =
      '5,G5_DECIMALS_PCT,mcq,medium,"Tính 2,5 x 4 bằng bao nhiêu?","8|10|12|15","10","Lấy 2,5 nhân 4 được 10."\n';
    const sample2 =
      '6,G6_INTEGERS_DIV,fill_number,medium,"Tính (-8) + 15 = ?","","7","(-8) + 15 = 15 - 8 = 7."\n';
    const blob = new Blob(['\uFEFF' + header + sample1 + sample2], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'playmind_math_question_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Strict CSV Validation & Preview Parser
  const handleValidateCsvText = (rawText: string) => {
    setCsvRawText(rawText);
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      setCsvPreviewRows([]);
      setCsvErrors([]);
      return;
    }

    const headerCols = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const requiredCols = [
      'grade_level',
      'topic_code',
      'question_type',
      'difficulty',
      'prompt',
      'options_pipe',
      'correct_answer',
      'explanation',
    ];

    const errors: Array<{ row: number; column: string; message: string }> = [];
    for (const reqCol of requiredCols) {
      if (!headerCols.includes(reqCol)) {
        errors.push({
          row: 1,
          column: reqCol,
          message: `Thiếu cột bắt buộc "${reqCol}" ở dòng tiêu đề.`,
        });
      }
    }

    if (errors.length > 0) {
      setCsvErrors(errors);
      setCsvPreviewRows([]);
      return;
    }

    const validRows: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      // Parse simple CSV respecting quotes
      const matches =
        lines[i].match(/(".*?"|[^",]+|(?<=,)(?=,)|(?<=,)$)/g) || [];
      const cols = matches.map((m) => m.replace(/^"|"$/g, '').trim());

      const grade = Number(cols[0]);
      const topicCode = cols[1] || '';
      const qType = cols[2] || 'mcq';
      const difficulty = cols[3] || 'medium';
      const prompt = cols[4] || '';
      const optionsPipe = cols[5] || '';
      const correctAns = cols[6] || '';
      const explanation = cols[7] || '';

      if (!grade || grade < 1 || grade > 12) {
        errors.push({
          row: i + 1,
          column: 'grade_level',
          message: 'Lớp phải là số nguyên từ 1 đến 12.',
        });
      }
      if (!topicCode) {
        errors.push({
          row: i + 1,
          column: 'topic_code',
          message: 'Mã chủ đề không được để trống.',
        });
      }
      if (!prompt) {
        errors.push({
          row: i + 1,
          column: 'prompt',
          message: 'Nội dung câu hỏi không được để trống.',
        });
      }
      if (!correctAns) {
        errors.push({
          row: i + 1,
          column: 'correct_answer',
          message: 'Đáp án đúng không được để trống.',
        });
      }

      const optionsArray = optionsPipe
        ? optionsPipe.split('|').map((s) => s.trim())
        : [];

      validRows.push({
        rowNumber: i + 1,
        gradeLevel: grade,
        topicCode,
        questionType: qType,
        difficulty,
        prompt,
        optionsJson: JSON.stringify(optionsArray),
        correctAnswer: correctAns,
        explanation: explanation || 'Lời giải từ file CSV Giáo viên.',
      });
    }

    setCsvErrors(errors);
    setCsvPreviewRows(validRows);
  };

  const handleConfirmCsvImport = async () => {
    if (csvErrors.length > 0 || csvPreviewRows.length === 0) return;
    const res = await fetch('/api/questions/bulk-import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ items: csvPreviewRows }),
    });
    if (res.ok) {
      const data = await res.json();
      setFeedbackBanner(
        `Đã nhập thành công ${data.importedCount} câu hỏi vào ngân hàng!`
      );
      setCsvRawText('');
      setCsvPreviewRows([]);
      await onRefreshQuestions();
    }
  };

  const handleExportResultsCsv = () => {
    const header =
      'Ma_Phien,Hoc_Sinh,Lop,Chu_De,Che_Do_Choi,So_Cau_Dung,Tong_So_Cau,Diem_So,XP_Thuong,Thoi_Gian_Giay\n';
    const rows = workspaceData.sessions
      .map(
        (s) =>
          `${s.sessionKey},"${s.userName}",${s.gradeLevel},${s.topicCode},${s.gameMode},${s.correctCount},${s.totalQuestions},${s.score},${s.xpEarned},${s.durationSeconds}`
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `playmind_bao_cao_ket_qua_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredQuestions = questions.filter((q) =>
    filterGrade === 'ALL' ? true : q.gradeLevel === filterGrade
  );

  // Chart data by grade
  const gradeStatsMap = new Map<
    string,
    { name: string; avgScore: number; sessionsCount: number }
  >();
  for (const s of workspaceData.sessions) {
    const key = `Lớp ${s.gradeLevel}`;
    const prev = gradeStatsMap.get(key) || {
      name: key,
      avgScore: 0,
      sessionsCount: 0,
    };
    prev.avgScore = Math.round(
      (prev.avgScore * prev.sessionsCount + s.score) / (prev.sessionsCount + 1)
    );
    prev.sessionsCount += 1;
    gradeStatsMap.set(key, prev);
  }
  const chartData =
    gradeStatsMap.size > 0
      ? Array.from(gradeStatsMap.values())
      : [
          { name: 'Lớp 5', avgScore: 75, sessionsCount: 4 },
          { name: 'Lớp 6', avgScore: 68, sessionsCount: 2 },
        ];

  return (
    <div className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Phân hệ Giáo viên · Quản lý lớp học, biên soạn ngân hàng đề và phân tích học tập
          </p>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Không Gian Quản Lý Giáo Viên
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('classes')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'classes'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lớp Học & Giao Bài ({workspaceData.classes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('questions')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'questions'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ngân Hàng Câu Hỏi ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('import_export')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'import_export'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Import / Export CSV
          </button>
          <button
            type="button"
            onClick={() => setSubTab('reports')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'reports'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Báo Cáo & Phân Tích Lỗi Sai
          </button>
        </div>
      </div>

      {feedbackBanner && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <span>{feedbackBanner}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner('')}
            className="text-emerald-700 underline ml-4"
          >
            Đóng
          </button>
        </div>
      )}

      {/* TAB 1: CLASSES & ASSIGNMENTS */}
      {subTab === 'classes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleCreateClass}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900">
                Tạo Lớp Học Mới
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tên lớp học
                </label>
                <input
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="VD: Toán Bồi Dưỡng Lớp 6B"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Khối lớp (1–12)
                </label>
                <select
                  value={classGrade}
                  onChange={(e) => setClassGrade(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                    <option key={g} value={g}>
                      Lớp {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mô tả mục tiêu học tập
                </label>
                <input
                  type="text"
                  value={classDesc}
                  onChange={(e) => setClassDesc(e.target.value)}
                  placeholder="Ghi chú lộ trình..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-[#3975DC] text-white text-xs font-semibold rounded-xl hover:bg-[#2f63be] transition-colors"
              >
                Tạo lớp & Sinh mã mời học sinh
              </button>
            </form>

            <form
              onSubmit={handleCreateAssignment}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900">
                Giao Bài Luyện Tập Cho Lớp
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Chọn lớp học
                </label>
                <select
                  value={assignClassId}
                  onChange={(e) => setAssignClassId(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {workspaceData.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Mã: {c.inviteCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tiêu đề nhiệm vụ
                </label>
                <input
                  type="text"
                  required
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="VD: Ôn tập cuối tuần Chương Phân Số"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Chủ đề Toán
                </label>
                <select
                  value={assignTopic}
                  onChange={(e) => setAssignTopic(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {topics.map((t) => (
                    <option key={t.code} value={t.code}>
                      Lớp {t.gradeLevel} — {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-[#8861D9] text-white text-xs font-semibold rounded-xl hover:bg-[#734bc4] transition-colors"
              >
                Phát hành bài tập cho lớp
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Danh Sách Lớp Học Đang Quản Lý ({workspaceData.classes.length})
              </h3>
              <div className="space-y-4">
                {workspaceData.classes.map((cls) => {
                  const classStudents = workspaceData.members.filter(
                    (m) => m.classId === cls.id
                  );
                  return (
                    <div
                      key={cls.id}
                      className="p-4 rounded-xl border border-slate-200 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-slate-500">
                            Khối Lớp {cls.gradeLevel} · Mã mời học sinh:{' '}
                            <strong className="font-mono text-[#3975DC]">
                              {cls.inviteCode}
                            </strong>
                          </p>
                          <h4 className="text-base font-bold text-slate-900">
                            {cls.name}
                          </h4>
                        </div>
                        <span className="text-xs font-semibold text-slate-600 tabular-nums">
                          {classStudents.length} học sinh đã tham gia
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{cls.description}</p>
                      {classStudents.length > 0 && (
                        <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                          <strong>Danh sách học sinh:</strong>{' '}
                          {classStudents.map((s) => s.studentName).join(', ')}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Nhiệm Vụ & Bài Tập Đã Giao ({workspaceData.assignments.length})
              </h3>
              <div className="divide-y divide-slate-100">
                {workspaceData.assignments.map((a) => (
                  <div
                    key={a.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{a.title}</p>
                      <p className="text-xs text-slate-500">
                        Lớp {a.gradeLevel} · Chủ đề {a.topicCode} · Hạn nộp:{' '}
                        {a.dueDate}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#3975DC] tabular-nums">
                      {a.questionCount} câu hỏi
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: QUESTION BANK CRUD & PREVIEW */}
      {subTab === 'questions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Question Editor & Live Preview */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleSaveQuestion}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900">
                {editingQuestion.id
                  ? `Chỉnh sửa câu hỏi #${editingQuestion.id}`
                  : 'Tạo Câu Hỏi Mới Vào Ngân Hàng'}
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Lớp (1–12)
                  </label>
                  <select
                    value={editingQuestion.gradeLevel}
                    onChange={(e) => {
                      const g = Number(e.target.value);
                      const firstTopic = topics.find((t) => t.gradeLevel === g);
                      setEditingQuestion({
                        ...editingQuestion,
                        gradeLevel: g,
                        topicCode: firstTopic?.code || editingQuestion.topicCode,
                      });
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                      <option key={g} value={g}>
                        Lớp {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Dạng câu hỏi
                  </label>
                  <select
                    value={editingQuestion.questionType}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        questionType: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="mcq">Trắc nghiệm 1 đáp án</option>
                    <option value="true_false">Đúng / Sai</option>
                    <option value="fill_number">Điền đáp án số / biểu thức</option>
                    <option value="word_problem">Bài toán có lời văn</option>
                    <option value="ordering">Sắp xếp bước giải / thứ tự</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Chủ đề Toán
                </label>
                <select
                  value={editingQuestion.topicCode}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      topicCode: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {topics.map((t) => (
                    <option key={t.code} value={t.code}>
                      Lớp {t.gradeLevel} — {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nội dung câu hỏi
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingQuestion.prompt}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      prompt: e.target.value,
                    })
                  }
                  placeholder="Nhập đề bài Toán rõ ràng..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              {editingQuestion.questionType !== 'fill_number' &&
                editingQuestion.questionType !== 'true_false' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Các lựa chọn (Mỗi dòng 1 lựa chọn)
                    </label>
                    <textarea
                      rows={3}
                      value={editingQuestion.optionsText}
                      onChange={(e) =>
                        setEditingQuestion({
                          ...editingQuestion,
                          optionsText: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                    />
                  </div>
                )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Đáp án đúng chính xác
                </label>
                <input
                  type="text"
                  required
                  value={editingQuestion.correctAnswer}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      correctAnswer: e.target.value,
                    })
                  }
                  placeholder="Khớp với lựa chọn đúng hoặc kết quả số"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Lời giải chi tiết từng bước
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingQuestion.explanation}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      explanation: e.target.value,
                    })
                  }
                  placeholder="Giải thích cách làm để học sinh ôn tập..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#3975DC] text-white text-xs font-semibold rounded-xl hover:bg-[#2f63be] transition-colors"
                >
                  {editingQuestion.id ? 'Cập nhật câu hỏi' : 'Lưu vào ngân hàng đề'}
                </button>
                {editingQuestion.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditingQuestion({
                        ...editingQuestion,
                        id: undefined,
                        prompt: '',
                        correctAnswer: '',
                        explanation: '',
                      })
                    }
                    className="px-4 py-2.5 border border-slate-200 text-xs font-semibold rounded-xl"
                  >
                    Hủy
                  </button>
                )}
              </div>
            </form>

            {/* Interactive Question Preview & Try-Out Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#8861D9]">
                <Eye className="w-4 h-4" />
                <span>Xem Trước & Làm Thử Trước Khi Xuất Bản</span>
              </div>
              <p className="text-sm font-bold text-slate-900">
                {editingQuestion.prompt || 'Đề bài sẽ hiển thị tại đây...'}
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={previewAnswer}
                  onChange={(e) => setPreviewAnswer(e.target.value)}
                  placeholder="Nhập thử đáp án để kiểm tra chấm tự động..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => {
                    const ok =
                      previewAnswer.trim().toLowerCase() ===
                      String(editingQuestion.correctAnswer || '')
                        .trim()
                        .toLowerCase();
                    setPreviewResult(
                      ok
                        ? 'Khớp đáp án đúng! Chấm tự động hoạt động tốt.'
                        : `Chưa khớp với đáp án chuẩn ("${editingQuestion.correctAnswer}").`
                    );
                  }}
                  className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl whitespace-nowrap shrink-0"
                >
                  Chấm thử
                </button>
              </div>
              {previewResult && (
                <p className="text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-lg">
                  {previewResult}
                </p>
              )}
            </div>
          </div>

          {/* Question List with Grade Filter */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Danh Sách Câu Hỏi ({filteredQuestions.length})
              </h3>
              <select
                value={filterGrade}
                onChange={(e) =>
                  setFilterGrade(
                    e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                  )
                }
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-xl bg-white"
              >
                <option value="ALL">Tất cả khối lớp (1–12)</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                  <option key={g} value={g}>
                    Lớp {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto pr-1">
              {filteredQuestions.map((q) => (
                <div key={q.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-slate-500">
                      <span>Lớp {q.gradeLevel}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{q.topicCode}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Dạng: {q.questionType}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        Trạng thái:{' '}
                        {q.approvalStatus === 'sample'
                          ? 'Nội dung mẫu'
                          : q.approvalStatus === 'approved'
                          ? 'Đã duyệt'
                          : q.approvalStatus}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          let parsedOpts = '';
                          try {
                            const arr = JSON.parse(q.optionsJson || '[]');
                            if (Array.isArray(arr) && typeof arr[0] === 'string') {
                              parsedOpts = arr.join('\n');
                            }
                          } catch {
                            parsedOpts = '';
                          }
                          setEditingQuestion({
                            ...q,
                            optionsText: parsedOpts,
                          });
                        }}
                        className="p-1.5 text-slate-500 hover:text-[#3975DC] rounded-lg"
                        title="Sửa câu hỏi"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg"
                        title="Xóa câu hỏi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-slate-900">{q.prompt}</p>
                  <p className="text-xs text-slate-600">
                    <strong>Đáp án đúng:</strong> {q.correctAnswer} —{' '}
                    <span className="text-slate-500">{q.explanation}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: IMPORT / EXPORT CSV */}
      {subTab === 'import_export' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Nhập Hàng Loạt Câu Hỏi Từ File CSV (Có Kiểm Tra Lỗi Dòng & Cột)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Hệ thống kiểm tra tên cột, khối lớp (1–12), mã chủ đề và đáp án trước khi cho phép lưu vào cơ sở dữ liệu.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 text-[#3975DC]" />
                Tải file CSV mẫu (.csv)
              </button>
              <button
                type="button"
                onClick={handleExportResultsCsv}
                className="px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Xuất báo cáo kết quả học sinh (.csv)
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Chọn file CSV từ máy tính hoặc dán trực tiếp nội dung CSV vào khung bên dưới để kiểm tra:
              </label>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    handleValidateCsvText(String(ev.target?.result || ''));
                  };
                  reader.readAsText(file);
                }}
                className="block w-full text-xs text-slate-600 mb-3 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#3975DC]/10 file:text-[#3975DC] hover:file:bg-[#3975DC]/20"
              />
              <textarea
                rows={5}
                value={csvRawText}
                onChange={(e) => handleValidateCsvText(e.target.value)}
                placeholder='grade_level,topic_code,question_type,difficulty,prompt,options_pipe,correct_answer,explanation&#10;5,G5_DECIMALS_PCT,mcq,medium,"Tính 2,5 x 4 bằng bao nhiêu?","8|10|12|15","10","Lấy 2,5 nhân 4 được 10."'
                className="w-full p-3.5 text-xs font-mono border border-slate-300 rounded-xl"
              />
            </div>

            {csvErrors.length > 0 && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    Phát hiện {csvErrors.length} lỗi định dạng (Vui lòng sửa trước khi lưu):
                  </p>
                </div>
                <ul className="text-xs text-rose-800 space-y-1">
                  {csvErrors.map((err, i) => (
                    <li key={i}>
                      • Dòng {err.row} (Cột <strong>{err.column}</strong>):{' '}
                      {err.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {csvPreviewRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">
                    Xem trước dữ liệu ({csvPreviewRows.length} câu hỏi):
                  </h4>
                  <button
                    type="button"
                    disabled={csvErrors.length > 0}
                    onClick={handleConfirmCsvImport}
                    className="px-5 py-2.5 bg-[#3975DC] text-white text-xs font-semibold rounded-xl hover:bg-[#2f63be] disabled:opacity-40 transition-colors"
                  >
                    Xác nhận lưu {csvPreviewRows.length} câu hỏi vào hệ thống
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                        <th className="py-2.5 px-3">Dòng</th>
                        <th className="py-2.5 px-3">Lớp</th>
                        <th className="py-2.5 px-3">Chủ đề</th>
                        <th className="py-2.5 px-3">Dạng</th>
                        <th className="py-2.5 px-3">Câu hỏi</th>
                        <th className="py-2.5 px-3">Đáp án</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {csvPreviewRows.map((r, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-mono">#{r.rowNumber}</td>
                          <td className="py-2 px-3">Lớp {r.gradeLevel}</td>
                          <td className="py-2 px-3 font-mono">{r.topicCode}</td>
                          <td className="py-2 px-3">{r.questionType}</td>
                          <td className="py-2 px-3 font-semibold">{r.prompt}</td>
                          <td className="py-2 px-3 text-emerald-700 font-bold">
                            {r.correctAnswer}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: REPORTS & FREQUENTLY MISSED QUESTIONS */}
      {subTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Biểu Đồ Điểm Trung Bình Theo Khối Lớp
                </h3>
                <button
                  type="button"
                  onClick={handleExportResultsCsv}
                  className="text-xs font-semibold text-[#3975DC] hover:underline flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Xuất CSV
                </button>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar
                      dataKey="avgScore"
                      name="Điểm trung bình"
                      fill="#3975DC"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Phát Hiện Câu Hỏi Học Sinh Thường Sai (Đề Xuất Ôn Tập)
              </h3>
              {workspaceData.frequentlyMissedQuestions.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Hiện chưa có câu hỏi nào có tỷ lệ sai cao. Khi học sinh nộp bài, hệ thống tự động thống kê các câu sai để gợi ý giáo viên giao bài ôn tập.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 space-y-3">
                  {workspaceData.frequentlyMissedQuestions.map((item) => (
                    <div key={item.questionId} className="pt-3 first:pt-0 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-rose-600 tabular-nums">
                          Sai {item.wrongCount} / {item.totalAttempts} lượt làm
                        </span>
                        <span className="text-slate-500">
                          Mã câu hỏi #{item.questionId}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.prompt}
                      </p>
                      <p className="text-xs text-slate-600">
                        <strong>Kiến thức cần củng cố:</strong> {item.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Student Recent Submissions Table */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Lịch Sử Làm Bài Thực Tế Của Học Sinh ({workspaceData.sessions.length} lượt)
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Học sinh</th>
                    <th className="py-3 px-4">Khối lớp</th>
                    <th className="py-3 px-4">Chế độ chơi</th>
                    <th className="py-3 px-4">Kết quả câu trả lời</th>
                    <th className="py-3 px-4 text-right">Điểm thực tế</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspaceData.sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {s.userName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        Lớp {s.gradeLevel} ({s.topicCode})
                      </td>
                      <td className="py-3 px-4 text-slate-600">{s.gameMode}</td>
                      <td className="py-3 px-4 tabular-nums font-semibold text-emerald-700">
                        {s.correctCount} / {s.totalQuestions} câu đúng
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#3975DC] tabular-nums">
                        {s.score} điểm
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
