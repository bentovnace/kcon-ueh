# KCON — Bản Thiết Kế Hệ Thống & Widget (Android / iOS / Web)

> **Dự án:** KCON — *Chớp một Glance, Chốt từng Chance* (Đội thi ConnextGen · KQM UEH 2026)  
> **Nguồn tham chiếu:** `[KQM _ KYC 2026] Phác thảo ý tưởng mẫu ConnextGen.docx`, `REFINE KCON.pdf`, `SmartHome-App`, `Ecovia`  
> **Tài nguyên minh họa đã tạo:** [widget-showcase.html](../sample/widget-showcase.html), [kcon-android-clean.jpg](../sample/kcon-android-clean.jpg), [kcon-dino-mascots.jpg](../sample/kcon-dino-mascots.jpg)

---

## 1. Tổng quan kiến trúc & Phân vai 3 nền tảng

| Thành phần | Đối tượng sử dụng | Tech Stack đề xuất | Nhiệm vụ cốt lõi |
| :--- | :--- | :--- | :--- |
| **Home Screen Widget** (`mobile/`) | Chỉ Sinh viên | Android: `react-native-android-widget`<br>iOS: `WidgetKit` (`@bacons/apple-targets`) | **Siêu tối giản (Glanceable 1 giây):** Không chiếm màn hình, không nhồi mô tả dài/tab; hiển thị Mascot Rồng cảm xúc + Top 3 kèo hoặc Countdown gấp nhất + tiến độ ĐRL tóm tắt. Chạm vào để mở thẳng chi tiết trong App. |
| **Mobile App** (`mobile/`) | Chỉ Sinh viên | React Native + Expo (`expo-router`, `expo-notifications`, `zustand`, `@tanstack/react-query`, `lucide-react-native`) | **Single-Page Bento Glance Dashboard:** Hiển thị đầy đủ 5 mục ĐRL DRS, Week Strip (`T2–CN`) gộp lịch học Google Calendar + kèo KCON, mô tả ≤ 3 dòng, quyền lợi, nút `-` / `+` / `Đăng ký`, và Bottom Sheet chi tiết. |
| **Website** (`web/`) | Sinh viên (Laptop) + **BTC Admin** | Next.js / React + Tailwind | **Phân quyền 2 chế độ:** (1) Giao diện Sinh viên Web đồng bộ giống App cho người dùng laptop; (2) Cổng **BTC Admin** tạo/sửa hoạt động, kiểm tra đủ trường bắt buộc và bắn Push đồng bộ sang App & Widget. |
| **Backend** (`backend/`) | Phục vụ chung Web & App | REST API + WebSocket + Push (FCM / APNs / Expo Push) | Quản lý hoạt động BTC, đối chiếu lịch trùng Google Calendar + mục ĐRL còn thiếu, gửi Interactive Push Notification (`+`/`-`, `Giữ vẫn tham gia`/`Bận rồi`), hỗ trợ chế độ **Demo Offline** như `SmartHome-App`. |

---

## 2. Thiết kế Home Screen Widget (Chuẩn Android Material You & iOS WidgetKit)

### 2.1. Nguyên tắc "Clean Glance & Notify-First"
- **Tách bạch Widget và Notification:** Mọi ghi chú nhắc nhở, cảnh báo sắp hết hạn (`"Sắp đóng đơn rồi!"`, `"Đừng để lỡ kèo"`), thông báo đủ điểm ĐRL hay đổi lịch đều **đẩy lên Push Notification** (kèm action buttons `+`/`-`, `Giữ vẫn tham gia`/`Bận rồi`). **Không** đặt text nhắc nhở dài trên Widget.
- **Bố cục Mascot hiện đại (Edge-Bleed / Peeking / Layered):** Tuyệt đối **không** chia 2 ô cứng kiểu `[Ô Mascot | Ô nội dung]`. Mascot Rồng KCON được lồng ghép tự nhiên vào bố cục thẻ (ló nhẹ ở góc dưới-phải, tràn mép thẻ hoặc làm lớp chiều sâu nền), nhường trọn không gian chính thoáng sạch cho typography.
- **Bo góc chuẩn Android 12–16:** `24dp–28dp`, khoảng đệm rộng, chỉ giữ tối đa **2–3 lớp thông tin cốt lõi** (Tên ngắn, Giờ/Countdown, Tag ĐRL).
- **Tối ưu pin (giải quyết Risk 4):** Đếm ngược `< 24h` dùng component gốc OS (Android `Chronometer` / iOS `Text(date, style: .timer)`), chỉ cập nhật Widget khi BTC đăng/sửa bài hoặc người dùng thao tác trong App.

### 2.2. Kiến trúc Auto-Sliding Card Widget (`4×2`) trong [widget-showcase.html](../sample/widget-showcase.html)
Thay vì hiển thị cố định một màn hình duy nhất, **1 Widget `4×2` hoạt động như thẻ trượt tự động (Card Carousel)** lướt mượt qua 3 mặt nội dung tinh gọn:
1. **Mặt 1 · Lịch 3 hoạt động gần nhất (`Warm Hairline Next 3`):** Nền kem ấm, 3 dòng phân tách bằng nét hairline mảnh, thanh màu ĐRL, pill giờ viền mảnh (`3h45`, `CN 07:00`, `T3 18:00`) + Rồng ló nhẹ góc phải.
2. **Mặt 2 · Đếm ngược & Nhóm ĐRL còn thiếu (`Gradient Countdown`):** Nền cam chuyển sắc ấm, số đếm ngược lớn (`03h 45m`), 1 dòng tên kèo, các pill tên nhóm ĐRL trực quan (VD: `Học thuật 2/3`, `Tình nguyện 0/2`, `Kỹ năng ✓`) — không dùng ký hiệu viết tắt khó hiểu + Rồng tràn góc phải tự nhiên.
3. **Mặt 3 · Kèo nổi bật nhất (`Editorial Spotlight`):** Thẻ sáng gọn hiển thị 1 hoạt động gấp nhất (countdown, điểm ĐRL, giờ & địa điểm, trạng thái trống lịch) + Rồng tràn góc phải.

**Kỹ thuật triển khai Native tối ưu pin:**
- **Android:** Dùng `AdapterViewFlipper` (component gốc của Android `RemoteViews` với `autoStart="true"`, `flipInterval="4000"` và animation trượt trái/phải mượt mà) — chạy hoàn toàn ở tầng Launcher OS, không cần đánh thức JS/React Native nền.
- **iOS (`WidgetKit`):** Dùng `TimelineProvider` chuyển mặt định kỳ kết hợp `AppIntent` (iOS 17+) cho chấm chuyển slide thủ công với `.transition(.push(from: .trailing))`.

*(Kèm thêm các mẫu đơn lẻ `4×2`, `4×1`, `2×2` và thanh minh họa **Android Push Notification** trong [widget-showcase.html](../sample/widget-showcase.html).)*

---

## 3. Luồng trải nghiệm bên trong App Sinh viên (`mobile/`)

### 3.1. Onboarding lần đầu (tối giản dữ liệu)
1. **1 bước Google Sign-In:** Đăng nhập bằng mail UEH/Gmail, cấp quyền Google Calendar (`calendar.events` + `calendar.readonly`) hoặc bấm **"Dùng thử Demo Offline"** (không cần tài khoản, phục vụ thuyết trình/BGK giống `SmartHome-App`).
2. **Tạo lịch phụ riêng:** App tự tạo (hoặc ánh xạ) 1 lịch phụ trên Google Calendar tên **`"KCON - Cơ hội KQM"`** để không làm rối lịch cá nhân chính của sinh viên.
3. **Khởi tạo bảng ĐRL DRS:** Đồng bộ hoặc nhập nhanh điểm hiện tại cho **5 mục ĐRL**, đánh dấu mục nào đã đủ/còn thiếu.

### 3.2. Single-Page Bento Glance Dashboard (1 trang cuộn dọc)
1. **Header + Thẻ Tiến độ ĐRL (kiểu Gamification `Ecovia`):**
   - Mascot Rồng phản ứng theo tổng quan tuần + 5 thanh tiến độ mục ĐRL (`M1`–`M5`).
   - Khi đủ điểm mục nào → hiện thông báo *"Bạn đã đủ mục này"* và tự động ngưng đề xuất hoạt động thuộc mục đó (vẫn mở lại được qua bộ lọc).
2. **Week Strip (`T2–CN`) + Lịch kết hợp (kiểu Ảnh 1):**
   - Chấm màu phân biệt **Lịch học / Lịch cá nhân (Google Calendar)** và **Hoạt động KCON**.
   - Chạm vào một ngày xem song song tiết học cá nhân lẫn cơ hội KCON trong ngày để cân đối thời gian ngay trong App.
3. **Bộ lọc & Trạng thái nhanh:**
   - Chip lọc theo mục ĐRL / chủ đề gợi ý của BTC.
   - Tab trạng thái: `Gợi ý` · `Đã chốt (+)` · `Đã bỏ qua (-)`.
4. **Danh sách Thẻ Hoạt động đầy đủ + Bottom Sheet chi tiết:**
   - Kèo gấp nhất được làm nổi bật (Hero Card kiểu Ảnh 3).
   - Mỗi thẻ gồm: Tên hoạt động, thời gian đăng, thời gian diễn ra & thời lượng, địa điểm, hạn đăng ký + đồng hồ đếm ngược, mô tả ≤ 3 dòng, quyền lợi, badge kiểm tra trùng lịch cá nhân & mục ĐRL.
   - Cụm nút thao tác: **`- Bỏ qua`** | **`+ Lưu lịch`** | **`Đăng ký ↗`**. (Chạm từ Widget vào sẽ mở thẳng Bottom Sheet của hoạt động tương ứng).

---

## 4. Luồng Website (`web/`: Sinh viên Web + BTC Admin)

> **Nguyên tắc thiết kế UI Website:** Chỉ **tham khảo ngôn ngữ thiết kế** từ mẫu Bento Dashboard (nền sáng sạch, bo góc mềm `20–28px`, left slim icon rail, top pill nav, thẻ highlight nổi bật, progress pills gọn gàng) và **cải tiến hoàn toàn bố cục/nội dung cho đề tài KCON** — không tái sử dụng nguyên bản các module HR mẫu.

### 4.1. Phân hệ Sinh viên (Laptop View)
- **Top Navigation (Pill bar):** `Tổng quan` · `Cơ hội KQM` · `Bảng ĐRL` · nút `Đồng bộ Google Calendar`.
- **Khối trên — Lịch Tuần KCON (Timeline Grid):** Hiển thị trực quan các mốc *Ngày mở đơn* & *Ngày diễn ra* của hoạt động KQM song song với lịch học Google Calendar theo từng ngày `T2–CN`, gắn pill trạng thái (`Trống lịch` / `Trùng lịch` / `Đã chốt`).
- **3 Khối Bento phía dưới:**
  1. **`Sắp đóng đơn`:** Thẻ đầu highlight nổi bật nhất (countdown, giờ, địa điểm, `+ĐRL`, nút `+`/`Đăng ký`), các hoạt động tiếp theo xếp gọn bên dưới.
  2. **`Tiến độ 5 Mục ĐRL (DRS)`:** Grid các thẻ mini bo tròn hiển thị điểm `hiện có / tối đa` và badge `Đủ ✓` / `Thiếu Xđ` (mục đủ tự động tắt gợi ý).
  3. **`Thao tác nhanh & Trợ lý KCON`:** Mascot Rồng KCON + các nút 1 chạm (`Lọc kèo thiếu ĐRL`, `Xem mục Đã bỏ qua`, `Cập nhật điểm DRS`).

### 4.2. Phân hệ BTC Admin (`/admin`)
- Dùng chung hệ thống component & bo góc mềm mại, nhưng chuyển đổi hoàn toàn sang nghiệp vụ Đoàn - Hội KQM:
  - **Top bar:** `Tổng quan BTC` · `Quản lý hoạt động` · `Thống kê tương tác` · nút chính **`+ Tạo hoạt động mới`**.
  - **Khối trên — Lịch phát hành KQM:** Theo dõi lịch mở đơn & ngày diễn ra của các Ban trực thuộc KQM trên trục ngày để tránh trùng lịch sự kiện lớn.
  - **Form Tạo/Sửa hoạt động (KPI 100% đủ trường):** Tên hoạt động · Thời gian up · Thời gian diễn ra & thời lượng · Địa điểm · Hạn đăng ký · Link đăng ký · Mô tả ngắn (≤ 3 dòng) · Quyền lợi · Tag mục ĐRL + số điểm.
  - **Đồng bộ & Thông báo đẩy:** Bấm **"Đăng & Đồng bộ"** để đẩy tới Web/App/Widget và gửi **Push Notification** nhắc mở đơn; khi sửa giờ/địa điểm tự bắn thông báo 2 nút **`Giữ vẫn tham gia`** / **`Bận rồi`**.

---

## 5. Luồng Đồng bộ & Interactive Push Notification

```
[BTC Admin đăng HĐ mới]
   │
   ├─► Lọc cho từng SV: (Không trùng lịch Google Calendar) AND (Thuộc mục ĐRL còn thiếu)
   │        │
   │        ├─► Đạt điều kiện:
   │        │     1. Ghi [Ngày bắt đầu mở đơn] vào lịch phụ "KCON - Cơ hội KQM"
   │        │     2. Đẩy lên Widget & App
   │        │     3. Gửi Push Notification (Mô tả ngắn + Link ĐK + Nút [+] & [-])
   │        │
   │        └─► Không đạt (trùng lịch / đã đủ ĐRL):
   │              Ẩn khỏi Widget & Calendar (vẫn xem được trong App nếu bật lọc "Tất cả")
   │
   ├─► SV bấm [+] (trên Notification hoặc trong App):
   │     → Thêm [Ngày diễn ra sự kiện] vào "KCON - Cơ hội KQM" (nhắc mặc định trước 1 ngày)
   │     → Mở trang chi tiết kèm Link đăng ký, đổi status = "Đã chốt"
   │
   └─► SV bấm [-] (hoặc tự xóa sự kiện trong Google Calendar):
         → Đổi status = "Đã bỏ qua" (vẫn khôi phục lại được trong App)

[BTC Admin sửa giờ / địa điểm HĐ đã chốt]
   └─► Gửi Push Notification với 2 nút:
         ├─► [Giữ vẫn tham gia] → Cập nhật giờ/địa điểm mới trên Google Calendar
         └─► [Bận rồi]          → Xóa khỏi Google Calendar + đổi status = "Đã bỏ qua"
```

---

## 6. Kiến trúc Design Tokens 2 lớp & Data Schema

### 6.1. Typography & Design Tokens (học từ `Ecovia/src/theme/tokens.ts` + `SmartHome-App/useColors.ts`)
- **Typography chuẩn tiếng Việt:** Dùng **`Be Vietnam Pro`** (dấu tiếng Việt cân đối, hiện đại cho tiêu đề & nội dung) kết hợp **`Plus Jakarta Sans`** (`tabular-nums` cho đồng hồ đếm ngược, giờ & điểm ĐRL).
- Tách riêng `primitives` (bảng màu gốc — sẽ thay khi bạn chốt màu chính thức) và `roles`:
  - Surface: `surfaceCanvas`, `surfaceCard`, `surfaceTonalWidget`, `surfaceHeroCard`
  - Text: `textPrimary`, `textSecondary`, `textOnBrand`
  - Semantic / Status: `urgencyHot`, `urgencySoon`, `drlCompleted`, `drlMissing`, `scheduleFree`, `scheduleConflict`
- Áp dụng đồng bộ cho cả React Native App, Next.js Web và Android/iOS Widget config.

### 6.2. Core TypeScript Interfaces (rút gọn)
```ts
export type DrlCategoryCode = 'M1' | 'M2' | 'M3' | 'M4' | 'M5';

export interface DrlProgressItem {
  code: DrlCategoryCode;
  label: string;
  currentScore: number;
  maxScore: number;
  isCompleted: boolean; // currentScore >= maxScore -> ngưng gợi ý
}

export type ActivityUserStatus = 'suggested' | 'saved' | 'registered' | 'skipped';

export interface KconActivity {
  id: string;
  title: string;
  publishedAt: string;       // ISO timestamp
  regOpenAt: string;         // Đồng bộ lần đầu vào Google Calendar
  regDeadlineAt: string;     // Nguồn cho Smart Countdown
  eventStartAt: string;      // Đồng bộ khi bấm [+]
  eventEndAt: string;
  location: string;
  description: string;       // Giới hạn <= 3 dòng
  benefits: string;
  regUrl: string;
  drlCategory: DrlCategoryCode;
  drlPoints: number;
  hasScheduleConflict?: boolean;
  conflictSummary?: string;
  userStatus: ActivityUserStatus;
  googleCalendarEventId?: string;
}

export interface WidgetSnapshotPayload {
  updatedAt: string;
  dinoMood: 'urgent' | 'celebrate' | 'flex' | 'fomo';
  headline: string;
  drlDots: { code: DrlCategoryCode; completed: boolean }[];
  topOpportunities: Pick<
    KconActivity,
    'id' | 'title' | 'regDeadlineAt' | 'eventStartAt' | 'location' | 'drlCategory' | 'drlPoints' | 'userStatus'
  >[];
}
```

---

## 7. Bảng Toàn Bộ Widget & Điểm Chạm Bám Sát Plan (`.docx` & `REFINE KCON.pdf`)

### 7.1. Các Mặt Trượt (Slides) bên trong Auto-Sliding Widget `4×2` (Màn hình chính Android/iOS)

| Mặt Widget | Tên & Vai trò | Nội dung hiển thị tối giản (Glanceable 1s) | Nguồn bám sát trong Plan | Tương tác khi chạm |
| :--- | :--- | :--- | :--- | :--- |
| **Slide 1** | **Your Next 3 Opportunities** *(Lịch 3 hoạt động gần nhất)* | • Header: `Hôm nay · 3 hoạt động` + pill `Thiếu 2 nhóm ĐRL`<br>• Đúng **3 dòng** (lọc không trùng lịch cá nhân + thuộc nhóm ĐRL thiếu): Thanh màu nhóm hoạt động + Tên ngắn + Pill giờ/đếm ngược (`3h45`, `CN 07:00`, `T3 18:00`)<br>• Mascot Rồng ló nhẹ góc dưới-phải | `.docx` (2.3.2 *Your Next 3 Opportunities*, Risk 3 giới hạn 3 HĐ)<br>`REFINE KCON.pdf` (mục 1: học theo Widget Google Calendar trên Samsung — hôm nay + 2 sự kiện gần nhất) | Chạm từng dòng → Deep link mở thẳng Bottom Sheet chi tiết & link đăng ký của HĐ đó trong App |
| **Slide 2** | **Smart Countdown & Tiến độ Nhóm ĐRL (DRS)** | • Số đếm ngược lớn (`03h 45m` khi `<24h`, `Còn X ngày` khi `>24h`)<br>• 1 dòng tên hoạt động sắp hết hạn + nhóm hoạt động<br>• Các pill tên nhóm ĐRL trực quan (VD: `Học thuật 2/3`, `Tình nguyện 0/2`, `Kỹ năng ✓` — không viết tắt `M1–M5`)<br>• Mascot Rồng đổi biểu cảm theo trạng thái (tràn góc phải) | `.docx` (2.3.2 *Smart Countdown*, *Emotional Motivation*)<br>`REFINE KCON.pdf` (mục 1: tích hợp bảng các mục ĐRL trên DRS, báo trạng thái đủ/thiếu từng mục) | Chạm thẻ → Mở App ngay tại khối Bảng ĐRL & danh sách kèo còn thiếu |
| **Slide 3** | **One-Glance Spotlight** *(Kèo gấp / phù hợp nhất)* | • Pill Countdown (`03h 45m`) + Pill nhóm ĐRL (`Học thuật · +3đ`)<br>• Tên hoạt động nổi bật nhất<br>• 1 dòng thời gian, thời lượng & địa điểm (`T7, 12/12 · 08:30 · B1.302`)<br>• Badge đối chiếu lịch (`Trống lịch`) + `+2 hoạt động` | `.docx` (2.3.2 *One-glance Information*: tên, thời gian, thời lượng, hạn ĐK; *Smart Motivation*)<br>`REFINE KCON.pdf` (đối chiếu lịch cá nhân & mục ĐRL) | Chạm thẻ → Mở thẳng Bottom Sheet chi tiết (mô tả ≤ 3 dòng, quyền lợi, nút `-`/`+`/`Đăng ký`) |
| **Slide 4** *(Mở rộng — Phase 2)* | **Personal Achievement** *(Hành trình tham gia)* | • Tổng số hoạt động đã tham gia trong kỳ (`Đã đi 6 HĐ`)<br>• Tổng ĐRL dự kiến (`83/100đ`) + mốc thành tích gần nhất<br>• Mascot Rồng đeo kính ăn mừng | `.docx` (2.3.2 *Personal Achievement* — giai đoạn mở rộng sau MVP)<br>`REFINE KCON.pdf` (mục 1: checking số lượng hoạt động tiến độ đã tham gia) | Chạm thẻ → Mở mục Lịch sử tham gia & Tiến độ cá nhân trong App |

### 7.2. Các biến thể Kích thước phụ (tùy chọn ghim thêm trên màn hình chính)

| Kích thước | Tên biến thể | Nội dung hiển thị | Nguồn bám sát trong Plan | Tương tác |
| :--- | :--- | :--- | :--- | :--- |
| **`4×1` Pill** | **At-a-Glance Bar** | Mascot Rồng tràn mép trái + Tên hoạt động gấp nhất + Giờ/địa điểm 1 dòng + Pill countdown (`3h45`) | `.docx` (*Always-on Opportunity*, Risk 4 gọn nhẹ không chiếm màn hình) | Chạm thanh → Mở thẳng chi tiết hoạt động trong App |
| **`2×2` Tile** | **Mini Countdown Tile** | Số đếm ngược lớn (`03h 45m`) + Tên ngắn + Tag `Mục 1 · +3đ` + Mascot Rồng góc dưới-phải | `.docx` (*Smart Countdown*, *Emotional Motivation*) | Chạm ô → Mở App KCON |

### 7.3. Phần Nhắc nhở & Thao tác nhanh tách riêng lên Push Notification (không làm rối Widget)

| Loại Notification | Thời điểm kích hoạt | Nội dung hiển thị trên Notification | Nút hành động (Action Buttons) | Nguồn bám sát trong Plan |
| :--- | :--- | :--- | :--- | :--- |
| **1. Mở đơn đăng ký mới** | Khi BTC đăng HĐ mới đáp ứng: không trùng lịch cá nhân + thuộc mục ĐRL còn thiếu (đồng thời sync *Ngày mở đơn* vào lịch phụ `"KCON - Cơ hội KQM"`) | Tên HĐ + Mục ĐRL/Điểm + Mô tả rút gọn + Trạng thái trống lịch | **`+ Tham gia`** (sync *Ngày diễn ra* vào Google Calendar + remind trước 1 ngày + mở App/link ĐK)<br>**`− Bỏ qua`** (đổi status thành *Đã bỏ qua*) | `REFINE KCON.pdf` (mục 3: Flow mở đơn, nút `+` và `-`) |
| **2. Nhắc hạn đăng ký (Deadline Alert)** | Trước hạn đóng form (`24h` / `3h`) cho HĐ đang mở hoặc đã lưu | Tên HĐ + Thời gian còn lại + Link đăng ký nhanh | **`Đăng ký ngay`** / **`Để sau`** | `.docx` (*Countdown & Reminder*, Risk 2 & Risk 3) |
| **3. BTC đổi lịch / địa điểm** | Khi BTC chỉnh sửa ngày giờ hoặc địa điểm của HĐ sinh viên đã chốt (`+`) | Tên HĐ + Giờ/địa điểm mới so với cũ | **`Giữ vẫn tham gia`** (cập nhật Google Calendar giờ mới)<br>**`Bận rồi`** (xóa khỏi Google Calendar + đổi status *Đã bỏ qua*) | `REFINE KCON.pdf` (mục 3: Flow BTC chỉnh sửa giờ/địa điểm) |
| **4. Đủ điểm mục ĐRL** | Khi điểm mục ĐRL trên DRS chạm mức trần (`currentScore >= maxScore`) | *"Bạn đã đủ điểm Mục X! KCON tạm ngưng gợi ý hoạt động mục này."* | **`Xem bảng ĐRL`** / **`Vẫn nhận gợi ý`** | `REFINE KCON.pdf` (mục 1: đủ điểm mục nào → thông báo + ngưng đề xuất) |

### 7.4. Chi tiết đầy đủ & Quản trị nằm trong App Sinh viên và Website (bổ trợ cho Widget)

| Nền tảng | Khối chức năng | Trường dữ liệu đầy đủ | Nguồn bám sát trong Plan |
| :--- | :--- | :--- | :--- |
| **App Sinh viên** *(1 trang cuộn dọc + Bottom Sheet)* | Chi tiết hoạt động, Bảng ĐRL, Lịch tuần Google Calendar, Bộ lọc & Trạng thái | Tên HĐ · Thời gian up · Thời gian diễn ra & thời lượng · Địa điểm · Hạn ĐK + Countdown · Mô tả ≤ 3 dòng · Quyền lợi · Link ĐK · Trạng thái (`Gợi ý` / `Đã chốt` / `Đã bỏ qua`) · Lịch học Google Calendar theo ngày | `.docx` (2.3.1 *Opportunity Dashboard*, *Save & Quick Access*)<br>`REFINE KCON.pdf` (mục 1 & 2) |
| **Website (SV + BTC Admin)** | Sinh viên xem trên laptop & BTC Admin tạo/sửa hoạt động | Form BTC đủ 100% trường bắt buộc (KPI chất lượng dữ liệu) + Timeline quản lý lịch KQM + Nút đẩy đồng bộ & bắn Notification tới Sinh viên | `.docx` (2.3.4 KPI 100% đủ trường)<br>`REFINE KCON.pdf` (mục 2: Giao diện cho BTC) |

