import React, { useState } from 'react';
import {
  X,
  UserPlus,
  LogIn,
  Sparkles,
  GraduationCap,
  BookOpen,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { ResilientImage } from '../../components/ResilientImage.tsx';
import { PET_SPECIES_CATALOG, MASCOT_MIMO_URL } from '../../data/seedData.ts';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'register' | 'login';
  onClose: () => void;
  onSuccessAuth: (payload: {
    token: string;
    user: {
      uid: string;
      email: string;
      displayName: string;
      role: string;
      gradeLevel: number;
    };
    message: string;
  }) => void;
  onGoogleSignIn: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  onSuccessAuth,
  onGoogleSignIn,
}) => {
  const [mode, setMode] = useState<'register' | 'login'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [gradeLevel, setGradeLevel] = useState<number>(5);
  const [starterSpeciesCode, setStarterSpeciesCode] = useState<string>('mimo_star');
  const [classInviteCode, setClassInviteCode] = useState<string>('PM5A2026');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'register') {
      if (password.length < 6) {
        setErrorMsg('Mật khẩu cần có tối thiểu 6 ký tự.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Mật khẩu xác nhận không khớp.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint =
        mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const bodyPayload =
        mode === 'register'
          ? {
              displayName,
              email,
              password,
              role,
              gradeLevel,
              starterSpeciesCode,
              classInviteCode,
            }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Thao tác không thành công.');
      }

      const welcomeMsg =
        mode === 'register'
          ? `Đăng ký thành công! Chào mừng ${data.user.displayName} đến với PLAYMIND MATH (+150 XP & +300 MindCoins quà tân thủ)${
              data.joinedClassName
                ? ` · Đã vào lớp "${data.joinedClassName}"`
                : ''
            }!`
          : `Đăng nhập thành công! Chào mừng ${data.user.displayName} quay trở lại!`;

      onSuccessAuth({
        token: data.token,
        user: data.user,
        message: welcomeMsg,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Đã có lỗi xảy ra.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 md:p-8 shadow-xl space-y-6 my-8">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl overflow-hidden border border-slate-200 shrink-0">
              <ResilientImage src={MASCOT_MIMO_URL} alt="MIMO" />
            </div>
            <div>
              <p className="text-xs text-slate-500">
                PLAYMIND MATH — Play Smart. Think Big.
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                {mode === 'register'
                  ? 'Đăng Ký Tài Khoản Học Tập Mới'
                  : 'Đăng Nhập Tài Khoản PLAYMIND'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-xl"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`py-2.5 px-4 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 ${
              mode === 'register'
                ? 'bg-white text-[#3975DC] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Đăng ký tài khoản mới</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`py-2.5 px-4 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 ${
              mode === 'login'
                ? 'bg-white text-[#3975DC] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>Đăng nhập bằng Email</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              {/* Role Selection: Student or Teacher (Never self-elevate to Admin) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Bạn đăng ký với vai trò:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      role === 'student'
                        ? 'border-[#3975DC] bg-[#3975DC]/5 text-[#3975DC]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <GraduationCap className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="text-sm font-bold">Học sinh (Lớp 1–12)</div>
                      <div className="text-[11px] text-slate-500">
                        Luyện Toán, đấu Live Room & nuôi thú cưng
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('teacher')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                      role === 'teacher'
                        ? 'border-[#8861D9] bg-[#8861D9]/5 text-[#8861D9]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <BookOpen className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="text-sm font-bold">Giáo viên</div>
                      <div className="text-[11px] text-slate-500">
                        Quản lý lớp, tạo bộ đề & mở phòng thi đấu
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Họ và tên / Biệt danh hiển thị *
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="VD: Nguyễn Hải Đăng"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#3975DC]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {role === 'student'
                      ? 'Chọn Lớp học hiện tại (1–12) *'
                      : 'Khối lớp giảng dạy chính (1–12)'}
                  </label>
                  <select
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white font-semibold focus:outline-none focus:border-[#3975DC]"
                  >
                    <optgroup label="Cấp Tiểu học (Lớp 1–5)">
                      {[1, 2, 3, 4, 5].map((g) => (
                        <option key={g} value={g}>
                          Lớp {g} (Tiểu học)
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Cấp THCS (Lớp 6–9)">
                      {[6, 7, 8, 9].map((g) => (
                        <option key={g} value={g}>
                          Lớp {g} (THCS)
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Cấp THPT (Lớp 10–12)">
                      {[10, 11, 12].map((g) => (
                        <option key={g} value={g}>
                          Lớp {g} (THPT)
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Email & Password Fields */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Địa chỉ Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hocsinh@playmind.edu.vn"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#3975DC]"
            />
          </div>

          <div
            className={`grid grid-cols-1 ${
              mode === 'register' ? 'sm:grid-cols-2' : ''
            } gap-4`}
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu (Tối thiểu 6 ký tự) *
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#3975DC]"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nhập lại mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#3975DC]"
                />
              </div>
            )}
          </div>

          {mode === 'register' && (
            <>
              {/* Starter Companion Pet Selection */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Chọn Thú Cưng Kỳ Ảo Đồng Hành Khởi Đầu (+150 XP & +300 MindCoins):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PET_SPECIES_CATALOG.slice(0, 4).map((pet) => {
                    const selected = starterSpeciesCode === pet.speciesCode;
                    return (
                      <button
                        key={pet.speciesCode}
                        type="button"
                        onClick={() => setStarterSpeciesCode(pet.speciesCode)}
                        className={`p-2.5 rounded-xl border text-left transition-all flex flex-col items-center text-center gap-1.5 ${
                          selected
                            ? 'border-[#3975DC] bg-[#3975DC]/10'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200">
                          <ResilientImage src={pet.imageUrl} alt={pet.name} />
                        </div>
                        <div className="text-xs font-bold text-slate-900 line-clamp-1">
                          {pet.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Hệ {pet.element}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {role === 'student' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mã mời vào lớp của Giáo viên (Tùy chọn — Có sẵn lớp mẫu PM5A2026)
                  </label>
                  <input
                    type="text"
                    value={classInviteCode}
                    onChange={(e) =>
                      setClassInviteCode(e.target.value.toUpperCase())
                    }
                    placeholder="VD: PM5A2026 (Để trống nếu tự học)"
                    className="w-full px-3.5 py-2 text-xs font-mono font-bold uppercase border border-slate-300 rounded-xl"
                  />
                </div>
              )}
            </>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:flex-1 py-3 px-6 bg-[#3975DC] text-white text-sm font-bold rounded-xl hover:bg-[#2f63be] disabled:opacity-50 transition-colors"
            >
              {submitting
                ? 'Đang xử lý...'
                : mode === 'register'
                ? 'Hoàn Tất Đăng Ký & Nhận Thú Cưng'
                : 'Đăng Nhập Ngay'}
            </button>

            <button
              type="button"
              onClick={async () => {
                onClose();
                await onGoogleSignIn();
              }}
              className="w-full sm:w-auto py-3 px-5 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Tiếp tục với Google
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
