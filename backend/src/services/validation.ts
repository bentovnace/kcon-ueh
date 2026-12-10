import type { CreateActivityInput, UpdateActivityInput } from '../types/kcon.js';

export type AppErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NOT_CONFIGURED'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: AppErrorCode;

  constructor(statusCode: number, code: AppErrorCode, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function assertPlainObject(
  value: unknown,
  fieldLabel = 'Dữ liệu yêu cầu',
): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldLabel} phải là một đối tượng JSON hợp lệ.`);
  }
  return value as Record<string, unknown>;
}

export function parseStrictFiniteNumber(value: unknown, fieldLabel: string): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new AppError(400, 'VALIDATION_ERROR', `${fieldLabel} phải là giá trị số hữu hạn hợp lệ.`);
    }
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length > 0) {
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }
  throw new AppError(400, 'VALIDATION_ERROR', `${fieldLabel} phải là giá trị số hợp lệ.`);
}

export function parseStrictInteger(value: unknown, fieldLabel: string): number {
  const num = parseStrictFiniteNumber(value, fieldLabel);
  if (!Number.isInteger(num)) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldLabel} phải là số nguyên hợp lệ.`);
  }
  return num;
}

export function isValidEduEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.edu(\.[a-z]{2,})?$/i.test(String(email || '').trim());
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(email || '').trim());
}

export function deriveStudentProfileFromEmail(email: string): {
  email: string;
  userName: string;
  studentId: string;
} {
  const clean = String(email || '').trim().toLowerCase();
  const local = clean.split('@')[0] || 'sinhvien';
  const parts = local.split(/[._-]+/).filter(Boolean);
  let studentId = '';
  const nameParts: string[] = [];

  for (const part of parts) {
    if (/^\d{4,}$/.test(part) && !studentId) {
      studentId = part;
    } else {
      const cleanPart = part.replace(/\d+$/g, '');
      if (cleanPart) {
        nameParts.push(cleanPart.charAt(0).toUpperCase() + cleanPart.slice(1));
      }
    }
  }

  const userName = nameParts.length > 0 ? nameParts.join(' ') : 'Sinh viên UEH';
  return {
    email: clean,
    userName,
    studentId: studentId || '31241023456',
  };
}

export function isValidHttpUrl(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(String(url || '').trim());
}

export function parseValidIsoTimestamp(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldLabel} phải là chuỗi thời gian ISO hợp lệ.`);
  }
  const raw = value.trim();
  if (!raw) {
    throw new AppError(400, 'VALIDATION_ERROR', `Vui lòng cung cấp ${fieldLabel}.`);
  }
  const hasTz = /[zZ]|[+\-]\d{2}:\d{2}$/.test(raw);
  const parsed = new Date(hasTz ? raw : `${raw}:00+07:00`);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldLabel} không đúng định dạng thời gian ISO.`);
  }
  return hasTz ? raw : parsed.toISOString();
}

function requireNonEmptyString(value: unknown, message: string): string {
  if (typeof value !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', message);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new AppError(400, 'VALIDATION_ERROR', message);
  }
  return trimmed;
}

const ALLOWED_DRS_STATUSES = new Set([
  'Đang mở đăng ký',
  'Đã duyệt',
  'Đang tổ chức',
  'Đã tổ chức',
  'Hoàn thành',
  'Đã kết thúc',
]);

function parseOptionalStringField(value: unknown, fieldLabel: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldLabel} phải là chuỗi ký tự.`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseOptionalDrsStatus(value: unknown): string | undefined {
  const status = parseOptionalStringField(value, 'Trạng thái DRS (drsStatus)');
  if (status !== undefined && !ALLOWED_DRS_STATUSES.has(status)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Trạng thái DRS (drsStatus) không hợp lệ.',
    );
  }
  return status;
}

function parseOptionalCodeArray(value: unknown, fieldLabel: string): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldLabel} phải là một mảng chuỗi mã tiêu chí.`);
  }
  const cleaned: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || !item.trim()) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        `Mỗi phần tử trong ${fieldLabel} phải là chuỗi ký tự không rỗng.`,
      );
    }
    cleaned.push(item.trim());
  }
  return cleaned;
}

function validateDescription(rawDesc: unknown): string {
  if (typeof rawDesc !== 'string') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Vui lòng nhập Mô tả ngắn (≤ 3 dòng).');
  }
  const cleanDesc = rawDesc
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!cleanDesc) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Vui lòng nhập Mô tả ngắn (≤ 3 dòng).');
  }
  const manualBreaks = (cleanDesc.match(/\n/g) || []).length;
  if (cleanDesc.length > 220 || manualBreaks > 2) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Mô tả ngắn tối đa 220 ký tự và tối đa 2 lần xuống dòng (≤ 3 dòng).',
    );
  }
  return cleanDesc;
}

export function validateCreateActivityInput(
  rawBody: unknown,
  validGroupIds: Set<string>,
  fallbackPublishedAt: string,
): CreateActivityInput {
  const body = assertPlainObject(rawBody);

  const title = requireNonEmptyString(body.title, 'Vui lòng nhập Tên hoạt động.');
  const organizer = requireNonEmptyString(
    body.organizer,
    'Vui lòng nhập Ban tổ chức / CLB trực thuộc KQM.',
  );
  const topic = requireNonEmptyString(body.topic, 'Vui lòng nhập Chủ đề gợi ý.');

  const publishedAt =
    body.publishedAt !== undefined
      ? parseValidIsoTimestamp(body.publishedAt, 'Thời gian up bài')
      : fallbackPublishedAt;
  const regOpenAt = parseValidIsoTimestamp(body.regOpenAt, 'Thời gian mở đơn');
  const regDeadlineAt = parseValidIsoTimestamp(body.regDeadlineAt, 'Hạn đăng ký');
  const eventStartAt = parseValidIsoTimestamp(body.eventStartAt, 'Thời gian diễn ra');

  const openMs = new Date(regOpenAt).getTime();
  const dlMs = new Date(regDeadlineAt).getTime();
  const startMs = new Date(eventStartAt).getTime();

  if (openMs > dlMs) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Hạn đăng ký phải sau hoặc bằng Thời gian mở đơn.',
    );
  }
  if (dlMs > startMs) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Thời gian diễn ra phải sau hoặc bằng Hạn đăng ký.',
    );
  }

  const durationMinutes = parseStrictInteger(body.durationMinutes, 'Thời lượng');
  if (durationMinutes < 15) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Thời lượng phải là số nguyên tối thiểu 15 phút.',
    );
  }

  const location = requireNonEmptyString(body.location, 'Vui lòng nhập Địa điểm tổ chức.');

  const regUrl = requireNonEmptyString(
    body.regUrl,
    'Link đăng ký phải bắt đầu bằng http:// hoặc https:// hợp lệ.',
  );
  if (!isValidHttpUrl(regUrl)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Link đăng ký phải bắt đầu bằng http:// hoặc https:// hợp lệ.',
    );
  }

  const description = validateDescription(body.description);
  const benefits = requireNonEmptyString(
    body.benefits,
    'Vui lòng nhập Quyền lợi cho sinh viên.',
  );

  const drlGroupId = requireNonEmptyString(body.drlGroupId, 'Mục ĐRL trên DRS không hợp lệ.');
  if (!validGroupIds.has(drlGroupId)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Mục ĐRL trên DRS không hợp lệ.');
  }

  const drlPoints = parseStrictInteger(body.drlPoints, 'Điểm ĐRL');
  if (drlPoints < 1 || drlPoints > 10) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Điểm ĐRL phải là số nguyên từ 1 đến 10.',
    );
  }

  let shortTitle = title.slice(0, 32);
  if (body.shortTitle !== undefined) {
    if (typeof body.shortTitle !== 'string') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Tên ngắn Widget phải là chuỗi ký tự.');
    }
    const trimmedShort = body.shortTitle.trim();
    if (trimmedShort) shortTitle = trimmedShort;
  }

  const activityCode = parseOptionalStringField(body.activityCode, 'Mã hoạt động (activityCode)');
  const semester = parseOptionalStringField(body.semester, 'Học kỳ (semester)');
  const unitCode = parseOptionalStringField(body.unitCode, 'Đơn vị tổ chức (unitCode)');
  const drsStatus = parseOptionalDrsStatus(body.drsStatus);
  const drsCriteriaCodes = parseOptionalCodeArray(
    body.drsCriteriaCodes,
    'Tiêu chí ĐRL (drsCriteriaCodes)',
  );
  const greenCampusCodes = parseOptionalCodeArray(
    body.greenCampusCodes,
    'Tiêu chí Green Campus (greenCampusCodes)',
  );

  return {
    title,
    shortTitle,
    organizer,
    topic,
    publishedAt,
    regOpenAt,
    regDeadlineAt,
    eventStartAt,
    durationMinutes,
    location,
    regUrl,
    description,
    benefits,
    drlGroupId,
    drlPoints,
    ...(activityCode !== undefined ? { activityCode } : {}),
    ...(semester !== undefined ? { semester } : {}),
    ...(unitCode !== undefined ? { unitCode } : {}),
    ...(drsStatus !== undefined ? { drsStatus } : {}),
    ...(drsCriteriaCodes !== undefined ? { drsCriteriaCodes } : {}),
    ...(greenCampusCodes !== undefined ? { greenCampusCodes } : {}),
  };
}

export function validateUpdateActivityInput(
  rawBody: unknown,
  existing: {
    regOpenAt: string;
    regDeadlineAt: string;
    eventStartAt: string;
    durationMinutes: number;
  },
  validGroupIds: Set<string>,
): UpdateActivityInput {
  const body = assertPlainObject(rawBody);
  const out: UpdateActivityInput = {};

  if (body.title !== undefined) {
    out.title = requireNonEmptyString(body.title, 'Vui lòng nhập Tên hoạt động.');
  }
  if (body.shortTitle !== undefined) {
    if (typeof body.shortTitle !== 'string') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Tên ngắn Widget phải là chuỗi ký tự.');
    }
    const shortTitle = body.shortTitle.trim();
    if (shortTitle) out.shortTitle = shortTitle;
  }
  if (body.organizer !== undefined) {
    out.organizer = requireNonEmptyString(
      body.organizer,
      'Vui lòng nhập Ban tổ chức / CLB trực thuộc KQM.',
    );
  }
  if (body.topic !== undefined) {
    out.topic = requireNonEmptyString(body.topic, 'Vui lòng nhập Chủ đề gợi ý.');
  }
  if (body.publishedAt !== undefined) {
    out.publishedAt = parseValidIsoTimestamp(body.publishedAt, 'Thời gian up bài');
  }
  if (body.regOpenAt !== undefined) {
    out.regOpenAt = parseValidIsoTimestamp(body.regOpenAt, 'Thời gian mở đơn');
  }
  if (body.regDeadlineAt !== undefined) {
    out.regDeadlineAt = parseValidIsoTimestamp(body.regDeadlineAt, 'Hạn đăng ký');
  }
  if (body.eventStartAt !== undefined) {
    out.eventStartAt = parseValidIsoTimestamp(body.eventStartAt, 'Thời gian diễn ra');
  }
  if (body.durationMinutes !== undefined) {
    const dur = parseStrictInteger(body.durationMinutes, 'Thời lượng');
    if (dur < 15) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Thời lượng phải là số nguyên tối thiểu 15 phút.',
      );
    }
    out.durationMinutes = dur;
  }
  if (body.location !== undefined) {
    out.location = requireNonEmptyString(body.location, 'Vui lòng nhập Địa điểm tổ chức.');
  }
  if (body.regUrl !== undefined) {
    const regUrl = requireNonEmptyString(
      body.regUrl,
      'Link đăng ký phải bắt đầu bằng http:// hoặc https:// hợp lệ.',
    );
    if (!isValidHttpUrl(regUrl)) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Link đăng ký phải bắt đầu bằng http:// hoặc https:// hợp lệ.',
      );
    }
    out.regUrl = regUrl;
  }
  if (body.description !== undefined) {
    out.description = validateDescription(body.description);
  }
  if (body.benefits !== undefined) {
    out.benefits = requireNonEmptyString(body.benefits, 'Vui lòng nhập Quyền lợi cho sinh viên.');
  }
  if (body.drlGroupId !== undefined) {
    const drlGroupId = requireNonEmptyString(body.drlGroupId, 'Mục ĐRL trên DRS không hợp lệ.');
    if (!validGroupIds.has(drlGroupId)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Mục ĐRL trên DRS không hợp lệ.');
    }
    out.drlGroupId = drlGroupId;
  }
  if (body.drlPoints !== undefined) {
    const pts = parseStrictInteger(body.drlPoints, 'Điểm ĐRL');
    if (pts < 1 || pts > 10) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Điểm ĐRL phải là số nguyên từ 1 đến 10.');
    }
    out.drlPoints = pts;
  }
  if (body.activityCode !== undefined) {
    out.activityCode = parseOptionalStringField(body.activityCode, 'Mã hoạt động (activityCode)');
  }
  if (body.semester !== undefined) {
    out.semester = parseOptionalStringField(body.semester, 'Học kỳ (semester)');
  }
  if (body.unitCode !== undefined) {
    out.unitCode = parseOptionalStringField(body.unitCode, 'Đơn vị tổ chức (unitCode)');
  }
  if (body.drsStatus !== undefined) {
    out.drsStatus = parseOptionalDrsStatus(body.drsStatus);
  }
  if (body.drsCriteriaCodes !== undefined) {
    out.drsCriteriaCodes = parseOptionalCodeArray(
      body.drsCriteriaCodes,
      'Tiêu chí ĐRL (drsCriteriaCodes)',
    );
  }
  if (body.greenCampusCodes !== undefined) {
    out.greenCampusCodes = parseOptionalCodeArray(
      body.greenCampusCodes,
      'Tiêu chí Green Campus (greenCampusCodes)',
    );
  }

  const finalOpenMs = new Date(out.regOpenAt ?? existing.regOpenAt).getTime();
  const finalDlMs = new Date(out.regDeadlineAt ?? existing.regDeadlineAt).getTime();
  const finalStartMs = new Date(out.eventStartAt ?? existing.eventStartAt).getTime();

  if (finalOpenMs > finalDlMs) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Hạn đăng ký phải sau hoặc bằng Thời gian mở đơn.');
  }
  if (finalDlMs > finalStartMs) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Thời gian diễn ra phải sau hoặc bằng Hạn đăng ký.');
  }

  return out;
}
