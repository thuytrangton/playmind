import React, { useState, useEffect } from 'react';
import {
  Users,
  Play,
  Pause,
  StopCircle,
  Trophy,
  RefreshCw,
  ArrowRight,
  Radio,
} from 'lucide-react';
import { QuizArena, QuestionItem } from '../quiz/QuizArena.tsx';

interface LiveRoomArenaProps {
  userRole: string;
  userGrade: number;
  authToken: string;
  onQuizSubmit: (payload: any) => Promise<any>;
}

export const LiveRoomArena: React.FC<LiveRoomArenaProps> = ({
  userRole,
  userGrade,
  authToken,
  onQuizSubmit,
}) => {
  const [roomCodeInput, setRoomCodeInput] = useState('PM8888');
  const [roomState, setRoomState] = useState<{
    room: any;
    participants: any[];
  } | null>(null);
  const [playingInRoom, setPlayingInRoom] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Teacher room creation state
  const [newRoomTitle, setNewRoomTitle] = useState(
    `Đấu Trường Toán Trực Tiếp Lớp ${userGrade}`
  );
  const [newRoomGrade, setNewRoomGrade] = useState(userGrade);
  const [newRoomTime, setNewRoomTime] = useState(25);

  const fetchRoomState = async (code: string) => {
    try {
      const res = await fetch(`/api/live-rooms/${code.trim().toUpperCase()}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không tìm thấy phòng.');
      setRoomState(data);
      setErrorMsg('');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  useEffect(() => {
    if (!roomState?.room?.roomCode || playingInRoom) return;
    const timer = setInterval(() => {
      fetchRoomState(roomState.room.roomCode);
    }, 4000);
    return () => clearInterval(timer);
  }, [roomState?.room?.roomCode, playingInRoom]);

  const handleJoinRoom = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!roomCodeInput.trim()) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `/api/live-rooms/${roomCodeInput.trim().toUpperCase()}/join`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể vào phòng.');
      setRoomState(data);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/live-rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: newRoomTitle,
          gradeLevel: newRoomGrade,
          topicCode: 'ALL',
          gameMode: 'live_room',
          questionCount: 5,
          timePerQuestion: newRoomTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi tạo phòng.');
      setRoomCodeInput(data.room.roomCode);
      await fetchRoomState(data.room.roomCode);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleHostStatusChange = async (
    status: 'waiting' | 'active' | 'paused' | 'finished'
  ) => {
    if (!roomState?.room?.roomCode) return;
    try {
      const res = await fetch(
        `/api/live-rooms/${roomState.room.roomCode}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status }),
        }
      );
      const data = await res.json();
      if (res.ok) setRoomState(data);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  if (playingInRoom && roomState?.room) {
    let parsedQuestions: QuestionItem[] = [];
    try {
      parsedQuestions = JSON.parse(roomState.room.questionsJson || '[]');
    } catch {
      parsedQuestions = [];
    }

    return (
      <QuizArena
        questions={parsedQuestions}
        gradeLevel={roomState.room.gradeLevel}
        topicCode={roomState.room.topicCode}
        gameMode="quick_math"
        onSubmitSession={async (payload) => {
          const res = await onQuizSubmit({
            ...payload,
            gameMode: 'live_room',
            roomCode: roomState.room.roomCode,
          });
          await fetchRoomState(roomState.room.roomCode);
          return res;
        }}
        onExit={() => {
          setPlayingInRoom(false);
          fetchRoomState(roomState.room.roomCode);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Join Room by Code Box */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div>
            <p className="text-xs text-slate-500">
              Tham gia thi đấu đồng bộ · Có sẵn phòng mẫu mã PM8888
            </p>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Vào Phòng Thi Đấu Live Room Bằng Mã
            </h2>
          </div>

          <form onSubmit={handleJoinRoom} className="flex items-center gap-3">
            <input
              type="text"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
              placeholder="Nhập mã phòng (VD: PM8888)"
              className="flex-1 px-4 py-3 text-base font-mono font-bold uppercase rounded-xl border border-slate-300 focus:outline-none focus:border-[#3975DC]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-3 bg-[#3975DC] text-white text-sm font-semibold rounded-xl hover:bg-[#2f63be] transition-colors whitespace-nowrap shrink-0"
            >
              {loading ? 'Đang kết nối...' : 'Tham gia phòng'}
            </button>
          </form>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Create Live Room (Available to Teachers/Admins or Quick Host Testing) */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div>
            <p className="text-xs text-slate-500">
              Dành cho Giáo viên tổ chức hoạt động trên lớp
            </p>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Tạo Phòng Live Quiz Mới
            </h2>
          </div>

          <form onSubmit={handleCreateRoom} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tên phòng thi đấu
                </label>
                <input
                  type="text"
                  value={newRoomTitle}
                  onChange={(e) => setNewRoomTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Khối lớp (1–12)
                </label>
                <select
                  value={newRoomGrade}
                  onChange={(e) => setNewRoomGrade(Number(e.target.value))}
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

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>Thời gian mỗi câu:</span>
                <select
                  value={newRoomTime}
                  onChange={(e) => setNewRoomTime(Number(e.target.value))}
                  className="px-2 py-1 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value={20}>20 giây</option>
                  <option value={25}>25 giây</option>
                  <option value={30}>30 giây</option>
                  <option value={45}>45 giây</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 bg-[#8861D9] text-white text-xs font-semibold rounded-xl hover:bg-[#734bc4] transition-colors whitespace-nowrap shrink-0"
              >
                Sinh mã phòng mới
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Active Lobby & Live Scoreboard */}
      {roomState?.room && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Mã phòng: {roomState.room.roomCode}</span>
                <span aria-hidden="true">·</span>
                <span>Khối Lớp {roomState.room.gradeLevel}</span>
                <span aria-hidden="true">·</span>
                <span>Giáo viên chủ trì: {roomState.room.hostName}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Trạng thái:{' '}
                  {roomState.room.status === 'active'
                    ? 'Đang diễn ra'
                    : roomState.room.status === 'waiting'
                    ? 'Phòng chờ'
                    : roomState.room.status === 'paused'
                    ? 'Tạm dừng'
                    : 'Đã kết thúc'}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">
                {roomState.room.title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fetchRoomState(roomState.room.roomCode)}
                className="px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Làm mới đồng bộ
              </button>

              {roomState.room.status !== 'finished' && (
                <button
                  type="button"
                  onClick={() => setPlayingInRoom(true)}
                  className="px-5 py-2.5 bg-[#3975DC] text-white text-sm font-semibold rounded-xl hover:bg-[#2f63be] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4" />
                  <span>Vào làm bài thi đấu ({roomState.room.questionCount} câu)</span>
                </button>
              )}
            </div>
          </div>

          {/* Host Controls Bar */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Radio className="w-4 h-4 text-[#8861D9]" />
              <span>Bảng điều khiển Giáo viên chủ phòng (Mã: {roomState.room.roomCode}):</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleHostStatusChange('active')}
                className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Bắt đầu trận
              </button>
              <button
                type="button"
                onClick={() => handleHostStatusChange('paused')}
                className="px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg hover:bg-amber-700 flex items-center gap-1"
              >
                <Pause className="w-3.5 h-3.5" /> Tạm dừng
              </button>
              <button
                type="button"
                onClick={() => handleHostStatusChange('finished')}
                className="px-3 py-1.5 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 flex items-center gap-1"
              >
                <StopCircle className="w-3.5 h-3.5" /> Kết thúc phòng
              </button>
            </div>
          </div>

          {/* Live Room Leaderboard Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span>
                  Bảng Xếp Hạng Người Tham Gia ({roomState.participants.length} học sinh)
                </span>
              </h4>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Hạng</th>
                    <th className="py-3 px-4">Học sinh</th>
                    <th className="py-3 px-4">Thú cưng đồng hành</th>
                    <th className="py-3 px-4">Số câu đúng</th>
                    <th className="py-3 px-4 text-right">Điểm số</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {roomState.participants.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {p.displayName} (Lớp {p.gradeLevel})
                      </td>
                      <td className="py-3 px-4 text-slate-600">{p.petName}</td>
                      <td className="py-3 px-4 tabular-nums text-slate-700">
                        {p.correctCount} / {roomState.room.questionCount}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#3975DC] tabular-nums">
                        {p.score} điểm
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
