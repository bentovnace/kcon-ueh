import type { AdminActivityPayload, AdminFormDraft } from '../types/kcon';
import { DEFAULT_REFERENCE_NOW_ISO, parseVnDatetimeInput, toVnDatetimeInput } from './time';

export function stripLeadingEmoji(text: string): string {
  return String(text || '').replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]+\s*/u, '');
}

export function isValidHttpUrl(url: string): boolean {
  return /^https?:\/\/\S+$/i.test(String(url || '').trim());
}

export function parseCsvCodes(input?: string): string[] | undefined {
  if (!input) return undefined;
  const arr = String(input)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return arr.length ? arr : undefined;
}

export function createEmptyAdminDraft(nowIso = DEFAULT_REFERENCE_NOW_ISO): AdminFormDraft {
  return {
    title: '',
    shortTitle: '',
    organizer: 'Đoàn - Hội KQM',
    topic: '',
    publishedAt: toVnDatetimeInput(nowIso),
    regOpenAt: '2026-12-10T15:00',
    regDeadlineAt: '2026-12-11T18:00',
    eventStartAt: '2026-12-12T14:00',
    durationMinutes: '150',
    location: '',
    regUrl: 'https://forms.gle/',
    description: '',
    benefits: '',
    drlGroupId: 'academic',
    drlPoints: '3',
    activityCode: '',
    semester: '2026 - HKC',
    unitCode: 'COB.KQM',
    drsStatus: 'Đang mở đăng ký',
    drsCriteriaCodes: '',
    greenCampusCodes: '',
  };
}

export function createSampleAdminDraft(nowIso = DEFAULT_REFERENCE_NOW_ISO): AdminFormDraft {
  return {
    title: 'KQM BRAND LAB: Workshop Định vị Thương hiệu Gen Z',
    shortTitle: 'Workshop Brand Lab',
    organizer: 'Ban Chuyên môn KQM',
    topic: 'Branding & Gen Z',
    publishedAt: toVnDatetimeInput(nowIso),
    regOpenAt: '2026-12-10T15:00',
    regDeadlineAt: '2026-12-11T20:00',
    eventStartAt: '2026-12-12T14:00',
    durationMinutes: '150',
    location: 'Phòng B1.403',
    regUrl: 'https://forms.gle/kcon-brand-lab-2026',
    description:
      'Thực hành xây dựng định vị thương hiệu cho sản phẩm Gen Z cùng Brand Manager tập đoàn đa quốc gia và nhận góp ý CV trực tiếp.',
    benefits: '+3đ nhóm Học thuật · Bộ Brand Kit mẫu · Chứng nhận KQM',
    drlGroupId: 'academic',
    drlPoints: '3',
    activityCode: '2026_HKC_COB.KQM_00005',
    semester: '2026 - HKC',
    unitCode: 'COB.KQM',
    drsStatus: 'Đang mở đăng ký',
    drsCriteriaCodes: '2.7.3.2, 3.4.2.4',
    greenCampusCodes: '',
  };
}

export function validateAdminDraft(
  draft: AdminFormDraft
): { ok: true; payload: AdminActivityPayload } | { ok: false; error: string } {
  const cleanDesc = String(draft.description || '')
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const manualBreaks = (cleanDesc.match(/\n/g) || []).length;

  if (!String(draft.title || '').trim()) {
    return { ok: false, error: 'Vui lòng nhập Tên hoạt động.' };
  }
  if (!String(draft.organizer || '').trim()) {
    return { ok: false, error: 'Vui lòng nhập Ban tổ chức / CLB trực thuộc KQM.' };
  }
  if (!String(draft.topic || '').trim()) {
    return { ok: false, error: 'Vui lòng nhập Chủ đề gợi ý.' };
  }

  const pubIso = parseVnDatetimeInput(draft.publishedAt);
  const openIso = parseVnDatetimeInput(draft.regOpenAt);
  const dlIso = parseVnDatetimeInput(draft.regDeadlineAt);
  const startIso = parseVnDatetimeInput(draft.eventStartAt);

  if (!pubIso || !openIso || !dlIso || !startIso) {
    return {
      ok: false,
      error: 'Vui lòng điền đầy đủ các mốc Thời gian (up bài, mở đơn, hạn đăng ký, diễn ra).',
    };
  }

  const openMs = new Date(openIso).getTime();
  const dlMs = new Date(dlIso).getTime();
  const startMs = new Date(startIso).getTime();

  if (openMs > dlMs) {
    return { ok: false, error: 'Hạn đăng ký phải sau hoặc bằng Thời gian mở đơn.' };
  }
  if (dlMs > startMs) {
    return { ok: false, error: 'Thời gian diễn ra phải sau hoặc bằng Hạn đăng ký.' };
  }

  const dur = Number(draft.durationMinutes);
  if (!Number.isInteger(dur) || dur < 15) {
    return { ok: false, error: 'Thời lượng phải là số nguyên tối thiểu 15 phút.' };
  }
  if (!String(draft.location || '').trim()) {
    return { ok: false, error: 'Vui lòng nhập Địa điểm tổ chức.' };
  }
  if (!isValidHttpUrl(draft.regUrl)) {
    return { ok: false, error: 'Link đăng ký phải bắt đầu bằng http:// hoặc https:// hợp lệ.' };
  }
  if (!cleanDesc) {
    return { ok: false, error: 'Vui lòng nhập Mô tả ngắn (≤ 3 dòng).' };
  }
  if (cleanDesc.length > 220 || manualBreaks > 2) {
    return {
      ok: false,
      error: 'Mô tả ngắn tối đa 220 ký tự và tối đa 2 lần xuống dòng (≤ 3 dòng).',
    };
  }
  if (!String(draft.benefits || '').trim()) {
    return { ok: false, error: 'Vui lòng nhập Quyền lợi cho sinh viên.' };
  }

  const pts = Number(draft.drlPoints);
  if (!Number.isInteger(pts) || pts < 1 || pts > 10) {
    return { ok: false, error: 'Điểm ĐRL phải là số nguyên từ 1 đến 10.' };
  }

  const shortTitle =
    String(draft.shortTitle || '').trim() || String(draft.title || '').trim().slice(0, 32);

  const activityCode = String(draft.activityCode || '').trim() || undefined;
  const semester = String(draft.semester || '').trim() || '2026 - HKC';
  const unitCode = String(draft.unitCode || '').trim() || undefined;
  const drsStatus = String(draft.drsStatus || '').trim() || 'Đang mở đăng ký';
  const drsCriteriaCodes = parseCsvCodes(draft.drsCriteriaCodes);
  const greenCampusCodes = parseCsvCodes(draft.greenCampusCodes);

  return {
    ok: true,
    payload: {
      title: String(draft.title).trim(),
      shortTitle,
      organizer: String(draft.organizer).trim(),
      topic: String(draft.topic).trim(),
      publishedAt: pubIso,
      regOpenAt: openIso,
      regDeadlineAt: dlIso,
      eventStartAt: startIso,
      durationMinutes: dur,
      location: String(draft.location).trim(),
      regUrl: String(draft.regUrl).trim(),
      description: cleanDesc,
      benefits: String(draft.benefits).trim(),
      drlGroupId: draft.drlGroupId,
      drlPoints: pts,
      ...(activityCode ? { activityCode } : {}),
      semester,
      ...(unitCode ? { unitCode } : {}),
      drsStatus,
      ...(drsCriteriaCodes ? { drsCriteriaCodes } : {}),
      ...(greenCampusCodes ? { greenCampusCodes } : {}),
    },
  };
}
