# KCON Backend API Contract

> **Base URL:** `http://localhost:4000`  
> **Realtime SSE Stream:** `GET http://localhost:4000/api/events/stream`  
> **Database:** SQLite (`node:sqlite` built-in in Node.js v24)  
> **Default Reference Time (UEH Seed Week):** `2026-12-10T14:45:00+07:00` (`Asia/Ho_Chi_Minh`)

All JSON request and response bodies use `Content-Type: application/json; charset=utf-8`.  
CORS is enabled for local Web (`http://localhost:5173`, `http://localhost:4173`) and Mobile/Expo clients (`*`).

---

## 1. Core Data Models

### 1.1 `AuthState`
```ts
export interface AuthState {
  mode: 'ueh' | 'google';
  connected: boolean;
  kconCalendarId: string | null;
  kconCalendarName: string; // "KCON - Cơ hội KQM"
  lastSyncAt: string | null;
  syncing: boolean;
  syncStatusText: string; // e.g. "Sẵn sàng đồng bộ Google Calendar UEH"
  lastError: string | null;
  isSignedIn: boolean;
  role: 'student' | 'btc';
  userName: string;
  userEmail: string;
  studentId: string;
  btcDepartment: string;
}
```

### 1.2 `DrlGroup`
```ts
export interface DrlGroup {
  id: string; // 'academic' | 'volunteer' | 'skills' | 'union' | 'discipline'
  name: string;
  shortName: string;
  score: number;
  max: number;
  done: boolean; // true when score >= max
  overrideSuggest: boolean; // allow suggestions even when done === true
  color: string; // CSS token e.g. 'var(--coral)'
  pillMeta: string; // 'Đủ ✓' or `${score}/${max}đ`
}
```

### 1.3 `PersonalEvent`
```ts
export interface PersonalEvent {
  id: string;
  title: string;
  startAt: string; // ISO 8601 with +07:00 or Z
  endAt: string;   // ISO 8601 with +07:00 or Z
  source: 'ueh' | 'google';
}
```

### 1.4 `KconActivity`
```ts
export type ActivityUserStatus = 'suggested' | 'saved' | 'skipped';

export interface KconActivity {
  id: string;
  title: string;
  shortTitle: string;
  organizer: string;
  topic: string;
  publishedAt: string;
  regOpenAt: string;
  regDeadlineAt: string;
  eventStartAt: string;
  durationMinutes: number;
  eventEndAt: string;
  location: string;
  regUrl: string;
  description: string; // <= 220 chars, <= 3 lines
  benefits: string;
  drlGroupId: string;
  drlPoints: number;
  userStatus: ActivityUserStatus;
  registeredClicked: boolean;
  hasConflict: boolean;
  conflictSummary: string; // 'Trống lịch học' or 'Trùng <N>p: <event title>'
  gcalRegOpenEventId: string | null;
  gcalEventId: string | null;
  lastSyncedSig: string | null;
  lastSyncedRegOpenSig: string | null;
  previousScheduleText: string | null;
  activityCode?: string;
  semester?: string; // e.g. '2026 - HKC'
  unitCode?: string; // e.g. 'COB.KQM', 'Youth', 'UEH.DSA'
  drsStatus?: 'Đang mở đăng ký' | 'Đã duyệt' | 'Đang tổ chức' | 'Đã tổ chức' | 'Hoàn thành' | 'Đã kết thúc' | string;
  drsCriteriaCodes?: string[];
  greenCampusCodes?: string[];
}
```

### 1.5 `KconNotification`
```ts
export type NotificationType = 'new_open' | 'deadline' | 'schedule_change' | 'drl_cap';

export interface KconNotification {
  id: string;
  type: NotificationType;
  tabLabel: string;
  activityId: string | null;
  groupId: string | null;
  pendingStartAt: string | null;
  pendingLocation: string | null;
  dino: string; // '/mascots/dino-*.png'
  meta: string;
  title: string;
  desc: string;
  yesLabel: string;
  noLabel: string;
  timeLabel: string;
  resolved: string | null;
  createdAt: string;
}
```

### 1.6 `KconCalendarEvent`
```ts
export interface KconCalendarEvent {
  id: string;
  activityId: string;
  kind: 'reg_open' | 'event';
  summary: string; // '[Mở đơn KCON] ...' or '[Sự kiện KCON] ...'
  startAt: string;
  endAt: string;
  location: string;
  reminderText: string;
  source: 'ueh' | 'google';
}
```

### 1.7 `KconStateSnapshot`
```ts
export interface KconStateSnapshot {
  auth: AuthState;
  drlGroups: DrlGroup[];
  personalEvents: PersonalEvent[];
  activities: KconActivity[];
  notifications: KconNotification[];
  kconCalendarEvents: KconCalendarEvent[];
  totalDrlScore: number;
  baseCompletedCount: number;
  referenceNow: string;
}
```

### 1.8 Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Mô tả lỗi tiếng Việt rõ ràng"
  }
}
```

---

## 2. REST API Endpoints

### 2.1 Health Check & Interactive API Docs
- **`GET /api/health`**
  - **200 OK:** `{ "ok": true, "service": "kcon-backend", "port": 4000, "timestamp": "..." }`
- **`GET /api/openapi.json`**
  - **200 OK:** Complete OpenAPI 3.1.0 JSON specification of all KCON & `UehProvider` endpoints.
- **`GET /api/docs`**
  - **200 OK (`text/html`):** Self-contained HTML API catalog page listing every endpoint, method, request/response schemas, and live `UehProvider` status.

---

### 2.2 Auth Endpoints
- **`POST /api/auth/ueh`** *(via `UehProvider.verifyStudentAuth`)*
  - **Request Body (optional):**
    ```json
    {
      "idToken": "eyJhbGciOi...",
      "email": "minhanh.31241023456@st.ueh.edu.vn",
      "fullName": "Minh Anh",
      "userName": "Minh Anh"
    }
    ```
    If both `idToken` and `email` are omitted/empty, defaults to `minhanh.31241023456@st.ueh.edu.vn`, `userName: "Minh Anh"`, `studentId: "31241023456"`.  
    If `idToken` is supplied, verifies via Google OIDC `tokeninfo` (`aud` when `GOOGLE_CLIENT_ID` is set, `email_verified === true`, and academic `.edu` / `ueh.edu.vn` domain).  
    If `email` is provided, enforces `@st.ueh.edu.vn` / `@ueh.edu.vn` / `.edu` domain and extracts MSSV (`studentId`) & display name unless `fullName`/`userName` is explicitly provided.
  - **200 OK:** `{ "auth": AuthState, "message": "Đã đăng nhập tài khoản sinh viên UEH" }`
  - **400 Bad Request:** Non-UEH/non-`.edu` domain (`@gmail.com`) or invalid `idToken`.
  - **501 Not Implemented (`NOT_CONFIGURED`):** Returned when `UEH_PROVIDER_MODE=official-ueh` without official UEH IT credentials configured.

- **`POST /api/auth/btc`**
  - **Request Body (optional):**
    ```json
    {
      "department": "Đoàn - Hội KQM"
    }
    ```
    Defaults to `"Đoàn - Hội KQM"` if omitted.
  - **200 OK:** `{ "auth": AuthState, "message": "Đã đăng nhập cổng Ban tổ chức KQM" }`

- **`POST /api/auth/logout`**
  - **200 OK:** `{ "auth": AuthState, "message": "Đã đăng xuất khỏi phiên KCON" }`

- **`GET /api/auth/me`**
  - **200 OK:** `{ "auth": AuthState }`

---

### 2.3 Full State Snapshot
- **`GET /api/state`**
  - **200 OK:** Returns `KconStateSnapshot`:
    `{ auth, drlGroups, personalEvents, activities, notifications, kconCalendarEvents, totalDrlScore, baseCompletedCount, referenceNow }`

---

### 2.4 Activities CRUD & Actions

- **`GET /api/activities`**
  - **Optional Query Params:**
    - `status`: `'suggested' | 'saved' | 'skipped' | 'all'`
    - `drlGroupId`: group id or `'all'`
    - `topic`: topic string or `'all'`
    - `includeCompletedDrl`: `'true' | 'false'` (when `'false'`, hides activities whose DRL group is `done && !overrideSuggest`)
    - `eligibleOnly`: `'true' | 'false'` (widget filter: `!skipped && !hasConflict && (!grp.done || grp.overrideSuggest)`)
    - `semester`: semester filter e.g. `'2026 - HKC'` or `'all'`
    - `drsStatus`: DRS status filter or `'all'`
    - `unitCode`: organizing unit code e.g. `'COB.KQM'`, `'Youth'`, `'UEH.DSA'`, or `'all'`
    - `criteriaCode`: matches `drsCriteriaCodes` or `greenCampusCodes`
    - `greenCampusOnly`: `'true'` to return only activities with `greenCampusCodes`
    - `search`: case-insensitive substring match across `title`, `shortTitle`, `activityCode`, `organizer`, `topic`, `drsCriteriaCodes`, `greenCampusCodes`
  - **200 OK:** `{ "activities": KconActivity[], "total": number }`

- **`POST /api/activities`** *(BTC Admin Create & Sync)*
  - **Request Body:**
    ```json
    {
      "title": "KQM BRAND LAB: Workshop Định vị Thương hiệu Gen Z",
      "shortTitle": "Workshop Brand Lab",
      "organizer": "Ban Chuyên môn KQM",
      "topic": "Branding & Gen Z",
      "publishedAt": "2026-12-10T14:45:00+07:00",
      "regOpenAt": "2026-12-10T15:00:00+07:00",
      "regDeadlineAt": "2026-12-11T20:00:00+07:00",
      "eventStartAt": "2026-12-12T14:00:00+07:00",
      "durationMinutes": 150,
      "location": "Phòng B1.403",
      "regUrl": "https://forms.gle/kcon-brand-lab-2026",
      "description": "Thực hành xây dựng định vị thương hiệu cho sản phẩm Gen Z...",
      "benefits": "+3đ nhóm Học thuật · Bộ Brand Kit mẫu · Chứng nhận KQM",
      "drlGroupId": "academic",
      "drlPoints": 3
    }
    ```
  - **Validation Rules:**
    - `title`, `organizer`, `topic`, `location`, `benefits`, `description` required
    - `regOpenAt <= regDeadlineAt <= eventStartAt`
    - `durationMinutes` integer `>= 15`
    - `regUrl` valid `http://` or `https://` URL
    - `description` `<= 220` chars and `<= 2` newline breaks (`<= 3` lines)
    - `drlGroupId` must exist in `drl_groups`
    - `drlPoints` integer `1..10`
  - **Side Effects:**
    - Computes conflict against `personalEvents`
    - Reconciles `kconCalendarEvents` (adds `[Mở đơn KCON]` if eligible)
    - If `!hasConflict` and DRL group is eligible (`!grp.done || grp.overrideSuggest`), emits a `new_open` push notification
    - Broadcasts SSE `activity_created`, `notification` (if emitted), and `state_updated`
  - **201 Created:** `{ "activity": KconActivity, "notification": KconNotification | null, "kconCalendarEvents": KconCalendarEvent[] }`

- **`PATCH /api/activities/:id`** *(BTC Admin Edit)*
  - **Request Body:** Partial or full activity fields (`title`, `shortTitle`, `organizer`, `topic`, `publishedAt`, `regOpenAt`, `regDeadlineAt`, `eventStartAt`, `durationMinutes`, `location`, `regUrl`, `description`, `benefits`, `drlGroupId`, `drlPoints`).
  - **Side Effects:**
    - Recomputes `eventEndAt` & schedule conflicts
    - If activity had `userStatus === 'saved'` and schedule (`eventStartAt`, `durationMinutes`, `location`) changed, sets `previousScheduleText` and emits a 2-button `schedule_change` push notification (`Giữ vẫn tham gia` / `Bận rồi`)
    - Reconciles `kconCalendarEvents`
    - Broadcasts SSE `activity_updated`, `notification` (if emitted), and `state_updated`
  - **200 OK:** `{ "activity": KconActivity, "notification": KconNotification | null, "kconCalendarEvents": KconCalendarEvent[] }`
  - **404 Not Found:** Activity not found.

- **`DELETE /api/activities/:id`**
  - **200 OK:** `{ "deletedId": string, "kconCalendarEvents": KconCalendarEvent[] }`
  - Broadcasts SSE `activity_deleted` and `state_updated`.

- **`POST /api/activities/:id/commit`** *(Student `+` button)*
  - Sets `userStatus = 'saved'`, reconciles `kconCalendarEvents` (creates `[Sự kiện KCON]` event with 1-day reminder), broadcasts SSE `activity_updated` & `state_updated`.
  - **200 OK:** `{ "activity": KconActivity, "kconCalendarEvents": KconCalendarEvent[] }`

- **`POST /api/activities/:id/skip`** *(Student `-` button)*
  - Sets `userStatus = 'skipped'`, removes its `kconCalendarEvents`, clears `gcalEventId`/`gcalRegOpenEventId`, broadcasts SSE `activity_updated` & `state_updated`.
  - **200 OK:** `{ "activity": KconActivity, "kconCalendarEvents": KconCalendarEvent[] }`

- **`POST /api/activities/:id/restore`** *(Restore skipped activity)*
  - Sets `userStatus = 'suggested'`, reconciles `kconCalendarEvents`, broadcasts SSE `activity_updated` & `state_updated`.
  - **200 OK:** `{ "activity": KconActivity, "kconCalendarEvents": KconCalendarEvent[] }`

- **`POST /api/activities/:id/register`** *(Track registration link click)*
  - Sets `registeredClicked = true`, broadcasts SSE `activity_updated` & `state_updated`.
  - **200 OK:** `{ "activity": KconActivity, "regUrl": string }`

- **`POST /api/activities/:id/deadline-push`** *(BTC Admin emit deadline alert)*
  - Creates a `deadline` push notification for the activity, broadcasts SSE `notification` & `state_updated`.
  - **201 Created:** `{ "notification": KconNotification }`

---

### 2.5 ĐRL DRS Endpoints

- **`PATCH /api/drl/:groupId`**
  - **Request Body:**
    ```json
    {
      "score": 20,
      "overrideSuggest": false
    }
    ```
    At least one of `score` or `overrideSuggest` must be provided. `score` is clamped to `[0, group.max]`.
  - **Side Effects:**
    - Recomputes `done = score >= max` and `pillMeta` (`'Đủ ✓'` or `'${score}/${max}đ'`)
    - If `!prevDone && grp.done`, emits a `drl_cap` push notification
    - Reconciles `kconCalendarEvents` (removes `[Mở đơn KCON]` for newly capped group unless `overrideSuggest`)
    - Computes `eligibleActivityIds` (activities matching `!skipped && !hasConflict && (!grp.done || grp.overrideSuggest)`)
    - Broadcasts SSE `drl_updated`, `notification` (if emitted), and `state_updated`
  - **200 OK:**
    ```json
    {
      "group": DrlGroup,
      "drlGroups": DrlGroup[],
      "totalDrlScore": 86,
      "eligibleActivityIds": ["ev1"],
      "notification": null,
      "kconCalendarEvents": []
    }
    ```

---

### 2.6 Google Calendar Sync Endpoints

- **`POST /api/calendar/sync`**
  - **Request Body (optional):**
    ```json
    {
      "mode": "ueh",
      "connected": true,
      "personalEvents": []
    }
    ```
    If `personalEvents` array is provided, replaces/imports personal calendar events and recomputes conflicts for all activities. Reconciles `kconCalendarEvents`, updates `auth.lastSyncAt` and `auth.syncStatusText` (`Đã đồng bộ Google Calendar ("KCON - Cơ hội KQM")`).
  - **200 OK:**
    ```json
    {
      "auth": AuthState,
      "personalEvents": PersonalEvent[],
      "activities": KconActivity[],
      "kconCalendarEvents": KconCalendarEvent[]
    }
    ```

- **`DELETE /api/calendar/events/:id`**
  - Removes calendar event `id` from `kconCalendarEvents` (mirrors external Google Calendar deletion). Marks the linked activity as `userStatus = 'skipped'`, clears its `gcalEventId`/`gcalRegOpenEventId`, reconciles calendar, broadcasts SSE `activity_updated`, `calendar_synced`, and `state_updated`.
  - **200 OK:** `{ "deletedEventId": string, "activity": KconActivity | null, "kconCalendarEvents": KconCalendarEvent[] }`
  - **404 Not Found:** Calendar event not found.

---

### 2.7 Interactive Push Notifications Endpoints

- **`GET /api/notifications`**
  - **200 OK:** `{ "notifications": KconNotification[] }`

- **`POST /api/notifications/:id/action`**
  - **Request Body:** `{ "choice": "yes" | "no" }`
  - **Behavior by `notification.type`:**
    - `new_open`:
      - `yes`: `resolved = "Đã chốt (+)"`, commits linked activity (`userStatus = 'saved'`), reconciles calendar.
      - `no`: `resolved = "Đã bỏ qua (−)"`, skips linked activity (`userStatus = 'skipped'`), reconciles calendar.
    - `deadline`:
      - `yes`: `resolved = "Đã mở ĐK"`, marks `registeredClicked = true` on linked activity.
      - `no`: `resolved = "Để sau"`.
    - `schedule_change`:
      - `yes`: `resolved = "Giữ vẫn tham gia ✓"`, applies `pendingStartAt`/`pendingLocation` if present, sets `userStatus = 'saved'`, recomputes conflicts & calendar.
      - `no`: `resolved = "Bận rồi (−)"`, sets `userStatus = 'skipped'`, clears from calendar.
    - `drl_cap`:
      - `yes`: `resolved = "Đã xem ĐRL"`.
      - `no`: `resolved = "Vẫn nhận gợi ý"`, sets `overrideSuggest = true` on `groupId`, reconciles calendar.
  - Broadcasts SSE `notification_resolved`, `activity_updated` / `drl_updated` (as applicable), and `state_updated`.
  - **200 OK:**
    ```json
    {
      "notification": KconNotification,
      "activity": KconActivity | null,
      "group": DrlGroup | null,
      "kconCalendarEvents": KconCalendarEvent[]
    }
    ```

---

### 2.8 UEH Provider & `.ics` Timetable Endpoints

- **`GET /api/ueh/provider`**
  - **200 OK (`UehProviderStatus`):**
    ```json
    {
      "mode": "google-workspace",
      "ready": true,
      "supportedModes": ["google-workspace", "official-ueh"],
      "allowedDomains": ["st.ueh.edu.vn", "ueh.edu.vn", "*.edu.vn", "*.edu"],
      "googleOidcConfigured": false,
      "officialApiConfigured": false,
      "capabilities": {
        "studentSso": true,
        "icsTimetableImport": true,
        "liveOfficialTimetableApi": false,
        "liveOfficialDrlApi": false
      },
      "diagnostics": "Google Workspace UEH (.edu) và bộ đọc lịch .ics đã sẵn sàng."
    }
    ```

- **`POST /api/ueh/timetable/import-ics`**
  - **Request Body:**
    ```json
    {
      "icsText": "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\n..."
    }
    ```
    Parses RFC 5545 `VEVENT`s (supporting unfolded lines, `UID`, `SUMMARY`, `DTSTART`, `DTEND`, `LOCATION`, UTC `Z`, `TZID=Asia/Ho_Chi_Minh`, and local timestamps converted to `+07:00` ISO strings), replaces `personalEvents` in SQLite, recomputes schedule conflicts for all activities, reconciles `kconCalendarEvents`, and broadcasts SSE `calendar_synced`, `auth_updated`, and `state_updated`.
  - **200 OK:**
    ```json
    {
      "importedCount": 2,
      "personalEvents": PersonalEvent[],
      "activities": KconActivity[],
      "kconCalendarEvents": KconCalendarEvent[]
    }
    ```
  - **400 Bad Request:** Empty/invalid `.ics` or zero valid `VEVENT`s (`VALIDATION_ERROR`).
  - **501 Not Implemented (`NOT_CONFIGURED`):** When `UEH_PROVIDER_MODE=official-ueh` without official UEH credentials.

---

## 3. Server-Sent Events (SSE) Format

Connect via `EventSource('http://localhost:4000/api/events/stream')` (Web) or streaming fetch / `react-native-sse` (Mobile).

### Wire Format
Each SSE message follows standard `event:` + `data:` framing:
```text
event: <eventName>
data: <JSON payload>

```

### Event Types
1. **`connected`** (sent immediately on connection)
   ```json
   { "clientId": "sse-1", "connectedAt": "2026-12-10T14:45:00.000Z" }
   ```
2. **`heartbeat`** (sent every 25s as `: heartbeat` comment or event to keep connections alive)
3. **`activity_created`**
   ```json
   { "activity": KconActivity, "timestamp": "..." }
   ```
4. **`activity_updated`**
   ```json
   { "activity": KconActivity, "action": "commit|skip|restore|register|edit", "timestamp": "..." }
   ```
5. **`activity_deleted`**
   ```json
   { "id": "ev0", "timestamp": "..." }
   ```
6. **`notification`**
   ```json
   { "notification": KconNotification, "timestamp": "..." }
   ```
7. **`notification_resolved`**
   ```json
   { "notification": KconNotification, "choice": "yes|no", "timestamp": "..." }
   ```
8. **`drl_updated`**
   ```json
   { "group": DrlGroup, "drlGroups": DrlGroup[], "totalDrlScore": 86, "timestamp": "..." }
   ```
9. **`calendar_synced`**
   ```json
   { "auth": AuthState, "kconCalendarEvents": KconCalendarEvent[], "timestamp": "..." }
   ```
10. **`auth_updated`**
    ```json
    { "auth": AuthState, "timestamp": "..." }
    ```
11. **`state_updated`** *(emitted after any mutation so clients can either apply granular events or re-fetch/sync snapshot)*
    ```json
    { "reason": "activity_created|activity_updated|drl_updated|calendar_synced|notification_action|auth_updated", "timestamp": "..." }
    ```
