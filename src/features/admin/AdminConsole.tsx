import React, { useState, useEffect } from 'react';
import { ShieldCheck, Users, BookOpen, CheckCircle, EyeOff } from 'lucide-react';

interface AdminConsoleProps {
  authToken: string;
  onRefreshCurriculum: () => Promise<void>;
}

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  authToken,
  onRefreshCurriculum,
}) => {
  const [adminData, setAdminData] = useState<{
    users: any[];
    topics: any[];
    questions: any[];
    recentSessions: any[];
  }>({
    users: [],
    topics: [],
    questions: [],
    recentSessions: [],
  });
  const [newTopicCode, setNewTopicCode] = useState('');
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicGrade, setNewTopicGrade] = useState(5);
  const [newTopicDesc, setNewTopicDesc] = useState('');
  const [banner, setBanner] = useState('');

  const fetchAdminOverview = async () => {
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setAdminData(data);
    }
  };

  useEffect(() => {
    fetchAdminOverview();
  }, [authToken]);

  const handleUpdateUserRole = async (userId: number, role: string) => {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      setBanner(`Đã cập nhật vai trò tài khoản #${userId} thành ${role}.`);
      await fetchAdminOverview();
    }
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicCode.trim() || !newTopicTitle.trim()) return;
    const res = await fetch('/api/admin/topics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        code: newTopicCode,
        title: newTopicTitle,
        gradeLevel: newTopicGrade,
        description: newTopicDesc || 'Chủ đề Toán học chuẩn hóa',
      }),
    });
    if (res.ok) {
      setNewTopicCode('');
      setNewTopicTitle('');
      setNewTopicDesc('');
      setBanner('Đã thêm chủ đề Toán mới vào cây chương trình!');
      await fetchAdminOverview();
      await onRefreshCurriculum();
    }
  };

  const handleApproveQuestion = async (q: any, nextStatus: string) => {
    const res = await fetch('/api/questions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        ...q,
        approvalStatus: nextStatus,
        sourceNote:
          nextStatus === 'approved'
            ? 'Đã được Quản trị viên kiểm duyệt nội dung'
            : q.sourceNote,
      }),
    });
    if (res.ok) {
      setBanner(`Đã chuyển trạng thái câu hỏi #${q.id} sang "${nextStatus}".`);
      await fetchAdminOverview();
      await onRefreshCurriculum();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Phân hệ Quản trị viên · Kiểm soát phân quyền RBAC, cây chương trình Lớp 1–12 và duyệt ngân hàng câu hỏi
          </p>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Trung Tâm Quản Trị Hệ Thống PLAYMIND MATH
          </h2>
        </div>
      </div>

      {banner && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
          {banner}
        </div>
      )}

      {/* User Accounts & Role Management */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          Quản Lý Tài Khoản & Phân Quyền ({adminData.users.length} tài khoản)
        </h3>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Tên hiển thị</th>
                <th className="py-3 px-4">Khối lớp</th>
                <th className="py-3 px-4">XP / MindCoins</th>
                <th className="py-3 px-4">Vai trò hiện tại</th>
                <th className="py-3 px-4 text-right">Cấp quyền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adminData.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-mono text-xs">#{u.id}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {u.displayName}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    Lớp {u.gradeLevel} ({u.levelTier})
                  </td>
                  <td className="py-3 px-4 tabular-nums text-xs">
                    {u.xp} XP · {u.mindCoins} Coins
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#3975DC]">
                    {u.role}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5">
                    {(['student', 'teacher', 'admin'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleUpdateUserRole(u.id, r)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-lg border ${
                          u.role === r
                            ? 'bg-[#3975DC] text-white border-[#3975DC]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Curriculum Topic & Question Content Moderation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddTopic}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900">
            Bổ Sung Chủ Đề Toán Học (Lớp 1–12)
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mã chủ đề
              </label>
              <input
                type="text"
                required
                value={newTopicCode}
                onChange={(e) => setNewTopicCode(e.target.value.toUpperCase())}
                placeholder="VD: G5_GEOMETRY_2"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Khối lớp
              </label>
              <select
                value={newTopicGrade}
                onChange={(e) => setNewTopicGrade(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                  <option key={g} value={g}>
                    Lớp {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Tên chủ đề
            </label>
            <input
              type="text"
              required
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder="Tên chương hoặc chủ đề kiến thức..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Mô tả chuẩn kiến thức
            </label>
            <textarea
              rows={2}
              value={newTopicDesc}
              onChange={(e) => setNewTopicDesc(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-[#3975DC] text-white text-xs font-semibold rounded-xl hover:bg-[#2f63be] transition-colors"
          >
            Thêm chủ đề vào khung chương trình
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            Kiểm Duyệt Ngân Hàng Câu Hỏi ({adminData.questions.length} câu)
          </h3>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
            {adminData.questions.map((q) => (
              <div
                key={q.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    Lớp {q.gradeLevel} · {q.topicCode} · Trạng thái:{' '}
                    <strong>{q.approvalStatus}</strong>
                  </p>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {q.prompt}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApproveQuestion(q, 'approved')}
                    className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700"
                  >
                    Duyệt chính thức
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApproveQuestion(q, 'hidden')}
                    className="px-3 py-1.5 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-50"
                  >
                    Ẩn
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
