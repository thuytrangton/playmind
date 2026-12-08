# PLAYMIND MATH — Play Smart. Think Big.

Nền tảng game học Toán lớp 1–12 kết hợp thi đấu trực tiếp (Live Room) và sưu tập – chăm sóc – tiến hóa thú cưng kỳ ảo (PlayMind Pets).

---

## 1. Kiến trúc hệ thống & Công nghệ

- **Frontend**: Vite + React 19 + TypeScript + Tailwind CSS v4 + Lucide React + Recharts.
- **Backend**: Node.js + Express (`server.ts`) kết hợp Vite middleware và RESTful API bảo mật.
- **Cơ sở dữ liệu**: Cloud SQL for PostgreSQL quản lý qua **Drizzle ORM** (`src/db/schema.ts`, `src/db/index.ts`, `src/db/repository.ts`).
- **Xác thực & Phân quyền (RBAC)**:
  - Hỗ trợ đăng nhập **Google Sign-In** (Firebase Authentication).
  - Tích hợp sẵn **3 Tài khoản Demo an toàn** trên thanh công cụ (`Học sinh Demo`, `Giáo viên Demo`, `Quản trị viên Demo`) để giáo viên và hội đồng nghiệm thu trải nghiệm tức thì toàn bộ phân quyền.

---

## 2. Mô hình dữ liệu PostgreSQL (`src/db/schema.ts`)

1. `users`: Hồ sơ người dùng, vai trò (`student`, `teacher`, `admin`), khối lớp (`1..12`), cấp học (`Tiểu học`, `THCS`, `THPT`), `xp`, `mind_coins`, `streak_days`, `active_pet_id`.
2. `classes` & `class_members`: Quản lý lớp học, mã mời tham gia lớp (`PM5A2026`) và danh sách học sinh.
3. `math_topics`: Cây chủ đề Toán học từ Lớp 1 đến Lớp 12 (cho phép Giáo viên / Quản trị viên mở rộng).
4. `questions`: Ngân hàng câu hỏi đa định dạng (`mcq`, `true_false`, `fill_number`, `matching`, `ordering`, `word_problem`), gắn nhãn trạng thái duyệt (`sample`, `approved`, `hidden`).
5. `assignments`: Bài tập giáo viên giao cho từng lớp.
6. `game_sessions`: Lưu lịch sử làm bài chi tiết, chống cộng thưởng trùng bằng khóa `session_key`.
7. `game_rooms` & `room_participants`: Phòng thi đấu trực tiếp (`PM8888`), trạng thái đồng bộ và bảng xếp hạng phòng chơi.
8. `user_pets`, `user_inventory`, `reward_transactions`: Hệ thống thú cưng 4 nguyên tố (`Aqua`, `Flame`, `Nature`, `Cosmic`), 4 giai đoạn tiến hóa (`Egg → Baby → Teen → Legendary`), cửa hàng MindCoins và nhật ký giao dịch.

---

## 3. Hướng dẫn Giáo viên trải nghiệm nhanh

1. **Tạo lớp & Giao bài**:
   - Chuyển sang vai trò **Giáo viên Demo** trên thanh công cụ, mở mục **Giáo Viên & Admin**.
   - Tạo lớp học mới để hệ thống sinh mã mời học sinh, hoặc sử dụng lớp mẫu có mã `PM5A2026`.
2. **Tạo câu hỏi & Import/Export CSV**:
   - Trong tab **Ngân Hàng Câu Hỏi**, tạo câu hỏi mới và dùng khung **Xem Trước & Làm Thử** để kiểm tra chấm điểm tự động.
   - Trong tab **Import / Export CSV**, tải file `.csv` mẫu, chỉnh sửa và tải lên để hệ thống kiểm tra lỗi từng dòng/cột trước khi lưu.
3. **Tổ chức phòng chơi Live Room**:
   - Mở mục **Live Room**, tạo phòng mới hoặc vào phòng mẫu `PM8888`.
   - Sử dụng bảng điều khiển Giáo viên chủ phòng để **Bắt đầu trận**, **Tạm dừng**, hoặc **Kết thúc phòng**.

---

## 4. Cài đặt & Chạy dự án

```bash
# Cài đặt dependencies
npm install

# Cập nhật schema cơ sở dữ liệu PostgreSQL
npx drizzle-kit push --config=./src/db/drizzle.config.ts

# Chạy môi trường phát triển (Port 3000)
npm run dev

# Kiểm tra TypeScript và Build Production
npm run lint
npm run build
```
