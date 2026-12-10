# KCON UEH — Cổng Cơ Hội & Quản Lý Điểm Rèn Luyện

KCON là hệ sinh thái hỗ trợ sinh viên UEH (Khoa Kinh doanh Quốc tế - Marketing / KQM) theo dõi cơ hội hoạt động ngoại khóa theo taxonomy **UEH DRS `2026 - HKC`**, kiểm tra xung đột lịch học `.ics`, đồng bộ Google Calendar và theo dõi tiến độ 5 nhóm Điểm Rèn Luyện (ĐRL).

## Cấu trúc Monorepo

- `backend/` — Express + TypeScript + `node:sqlite` + SSE API + OpenAPI 3.1 (`/api/docs`)
- `website/` — React 19 + TypeScript + Vite + Tailwind CSS (Atomic Design, Bento / Liquid Glass, Student Portal & BTC Admin)
- `mobile-app/` — React Native + Expo SDK 54 + Expo Router + Zustand + Android Widget R4 (Atomic Design)
- `docs/` — Tài liệu thiết kế `KCON_DESIGN_BLUEPRINT.md`
- `sample/` — Nguyên mẫu thiết kế `widget-showcase.html` & bộ mascot KCON

## Chạy cục bộ (Local Development)

### 1. Backend API (`http://localhost:4000`)
```bash
cd backend
npm install
npm run build
npm test
npm start
```
Tài liệu API tương tác: `http://localhost:4000/api/docs` · OpenAPI 3.1: `http://localhost:4000/api/openapi.json`

### 2. Website (`http://localhost:5173`)
```bash
cd website
npm install
npm run dev
```
Cấu hình biến môi trường `VITE_API_BASE_URL` nếu kết nối tới backend từ xa.

### 3. Mobile App & Web Export
```bash
cd mobile-app
npm install
npm test
npx expo start
# Xuất bản web tĩnh:
npm run export:web
```
Cấu hình biến môi trường `EXPO_PUBLIC_API_URL` nếu kết nối tới backend từ xa.

## Triển khai trên Render

Xem cấu hình tại [`render.yaml`](./render.yaml) gồm 3 service:
1. `kcon-backend` (Node Web Service, `rootDir: backend`, Node `22.14.0`, health check `/api/health`)
2. `kcon-website` (Static Site, `rootDir: website`, build `dist`, biến `VITE_API_BASE_URL`)
3. `kcon-mobile-web` (Static Site, `rootDir: mobile-app`, build `dist` qua `expo export`, biến `EXPO_PUBLIC_API_URL`)
