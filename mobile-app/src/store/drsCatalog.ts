import { KconActivity } from '../types/kcon';

export const DRS_SEMESTER = '2026 - HKC';

/** DRS metadata layered on top of the 4 base KQM activities (ev0–ev3). */
export const BASE_ACTIVITY_DRS_META: Record<
  string,
  Pick<
    KconActivity,
    | 'activityCode'
    | 'semester'
    | 'unitCode'
    | 'drsStatus'
    | 'drsCriteriaCodes'
    | 'greenCampusCodes'
  >
> = {
  ev0: {
    activityCode: '2026_HKC_COB.KQM_00001',
    semester: DRS_SEMESTER,
    unitCode: 'COB.KQM',
    drsStatus: 'Đang mở đăng ký',
    drsCriteriaCodes: ['2.7.3.2'],
    greenCampusCodes: [],
  },
  ev1: {
    activityCode: '2026_HKC_COB.KQM_00002',
    semester: DRS_SEMESTER,
    unitCode: 'COB.KQM',
    drsStatus: 'Đang mở đăng ký',
    drsCriteriaCodes: ['3.5.2'],
    greenCampusCodes: ['1.1.1.G'],
  },
  ev2: {
    activityCode: '2026_HKC_COB.KQM_00003',
    semester: DRS_SEMESTER,
    unitCode: 'COB.KQM',
    drsStatus: 'Đang mở đăng ký',
    drsCriteriaCodes: ['3.4.2.2'],
    greenCampusCodes: [],
  },
  ev3: {
    activityCode: '2026_HKC_COB.KQM_00004',
    semester: DRS_SEMESTER,
    unitCode: 'COB.KQM',
    drsStatus: 'Đang mở đăng ký',
    drsCriteriaCodes: ['2.6'],
    greenCampusCodes: [],
  },
};

interface DrsRow {
  n: number;
  code: string;
  title: string;
  shortTitle: string;
  organizer: string;
  unitCode: string;
  topic: string;
  open: string;
  start: string;
  minutes: number;
  deadline: string;
  location: string;
  drlGroupId: string;
  points: number;
  status: string;
  criteria: string[];
  green?: string[];
}

const ROWS: DrsRow[] = [
  {
    n: 1,
    code: '2026_HKC_UEH.DSA_01824_00250',
    title: '[ONLINE] Chương trình tại Công viên tiếng Anh trực tuyến chủ đề "What a year!"',
    shortTitle: 'English Park: What a year!',
    organizer: 'Ban Chăm sóc người học UEH.DSA',
    unitCode: 'UEH.DSA',
    topic: 'Ngoại ngữ & Hội nhập',
    open: '2026-12-18T08:00:00+07:00',
    start: '2026-12-29T19:00:00+07:00',
    minutes: 120,
    deadline: '2026-12-28T23:59:00+07:00',
    location: 'Online · UEH English Zone',
    drlGroupId: 'skills',
    points: 2,
    status: 'Đã duyệt',
    criteria: ['3.4.2.2', '3.4.2.4'],
  },
  {
    n: 2,
    code: '2026_HKC_Youth_01591_00928',
    title: 'Hội trại truyền thống Chào đón Tân sinh viên Khoa Kế Toán 2026 - "NATURAL FLOW"',
    shortTitle: 'Hội trại NATURAL FLOW',
    organizer: 'Đoàn - Hội Khoa Kế Toán',
    unitCode: 'Youth',
    topic: 'Đoàn - Hội & Kết nối',
    open: '2026-12-17T08:00:00+07:00',
    start: '2026-12-26T07:30:00+07:00',
    minutes: 480,
    deadline: '2026-12-24T23:59:00+07:00',
    location: 'Khu du lịch sinh thái',
    drlGroupId: 'union',
    points: 4,
    status: 'Đã duyệt',
    criteria: ['3.4.2.4', '3.4.2.2'],
  },
  {
    n: 3,
    code: '2026_HKC_Youth_01859_01078',
    title: 'Guitar show: Nơi bắt đầu 2026 - Loverse (CLB Guitar - UEHG)',
    shortTitle: 'Guitar Show: Loverse',
    organizer: 'CLB Guitar UEHG · Đoàn - Hội',
    unitCode: 'Youth',
    topic: 'Văn hóa & Nghệ thuật',
    open: '2026-12-16T08:00:00+07:00',
    start: '2026-12-26T18:00:00+07:00',
    minutes: 180,
    deadline: '2026-12-25T23:59:00+07:00',
    location: 'Hội trường A.116',
    drlGroupId: 'union',
    points: 2,
    status: 'Đang mở đăng ký',
    criteria: ['3.4.2.2'],
  },
  {
    n: 4,
    code: '2026_HKC_UEH.DSA_01823_00249',
    title: '[ONLINE] Công viên tiếng Anh trực tuyến chủ đề "Got any hobbies?"',
    shortTitle: 'English Park: Hobbies',
    organizer: 'Ban Chăm sóc người học UEH.DSA',
    unitCode: 'UEH.DSA',
    topic: 'Ngoại ngữ & Hội nhập',
    open: '2026-12-15T08:00:00+07:00',
    start: '2026-12-22T19:00:00+07:00',
    minutes: 120,
    deadline: '2026-12-21T23:59:00+07:00',
    location: 'Online · UEH English Zone',
    drlGroupId: 'skills',
    points: 2,
    status: 'Đã duyệt',
    criteria: ['3.4.2.2', '3.4.2.4'],
  },
  {
    n: 5,
    code: '2026_HKC_Youth_01393_00810',
    title: 'Đêm nhạc nghệ thuật truyền thống Việt Nam 2026 (Đoàn - Hội Khoa Quản trị)',
    shortTitle: 'Đêm nhạc Truyền thống',
    organizer: 'Đoàn - Hội Khoa Quản trị',
    unitCode: 'Youth',
    topic: 'Văn hóa & Nghệ thuật',
    open: '2026-12-14T09:00:00+07:00',
    start: '2026-12-21T18:00:00+07:00',
    minutes: 150,
    deadline: '2026-12-20T23:59:00+07:00',
    location: 'Hội trường A.116',
    drlGroupId: 'union',
    points: 2,
    status: 'Đang mở đăng ký',
    criteria: ['3.4.2.2'],
  },
  {
    n: 6,
    code: '2026_HKC_Youth_01810_01053',
    title: 'Tuần lễ Hiến máu tình nguyện lần thứ 63',
    shortTitle: 'Hiến máu lần 63',
    organizer: 'Đoàn Thanh niên - Hội Sinh viên UEH',
    unitCode: 'Youth',
    topic: 'Cộng đồng & Xanh',
    open: '2026-12-14T08:00:00+07:00',
    start: '2026-12-21T07:30:00+07:00',
    minutes: 240,
    deadline: '2026-12-20T18:00:00+07:00',
    location: 'Cơ sở B · 279 Nguyễn Tri Phương',
    drlGroupId: 'volunteer',
    points: 5,
    status: 'Đang mở đăng ký',
    criteria: ['3.5.2', '3.4.2.3'],
    green: ['1.1.1.G', '1.1.3.G'],
  },
  {
    n: 7,
    code: '2026_HKC_Youth_01539_00896',
    title: 'Tổng kết & Tuyên dương Cán bộ Đoàn - Hội xuất sắc Khoa Du lịch 2026 - "SÓNG VANG"',
    shortTitle: 'Tuyên dương SÓNG VANG',
    organizer: 'Đoàn - Hội Khoa Du lịch',
    unitCode: 'Youth',
    topic: 'Đoàn - Hội & Kết nối',
    open: '2026-12-13T08:00:00+07:00',
    start: '2026-12-18T17:30:00+07:00',
    minutes: 150,
    deadline: '2026-12-17T23:59:00+07:00',
    location: 'Hội trường B1.302',
    drlGroupId: 'union',
    points: 3,
    status: 'Đang mở đăng ký',
    criteria: ['3.4.2.2', '3.4.2.4'],
  },
  {
    n: 8,
    code: '2026_HKC_Youth_01826_01058',
    title: 'Talkshow "PRESS ON" (Đoàn - Hội Khoa Ngân hàng)',
    shortTitle: 'Talkshow PRESS ON',
    organizer: 'Đoàn - Hội Khoa Ngân hàng',
    unitCode: 'Youth',
    topic: 'Cộng đồng & Xanh',
    open: '2026-12-12T09:00:00+07:00',
    start: '2026-12-18T13:30:00+07:00',
    minutes: 150,
    deadline: '2026-12-17T18:00:00+07:00',
    location: 'Hội trường B1.302',
    drlGroupId: 'volunteer',
    points: 3,
    status: 'Đang mở đăng ký',
    criteria: ['3.4.2.2', '3.4.2.4'],
    green: ['4.2.2.2.2.G', '4.2.2.2.4.G'],
  },
  {
    n: 9,
    code: '2026_HKC_UEH.DSA_01822_00248',
    title: '[ONLINE] Công viên tiếng Anh trực tuyến chủ đề "The Art of Giving"',
    shortTitle: 'English Park: Giving',
    organizer: 'Ban Chăm sóc người học UEH.DSA',
    unitCode: 'UEH.DSA',
    topic: 'Ngoại ngữ & Hội nhập',
    open: '2026-12-12T08:00:00+07:00',
    start: '2026-12-15T19:00:00+07:00',
    minutes: 120,
    deadline: '2026-12-14T23:59:00+07:00',
    location: 'Online · UEH English Zone',
    drlGroupId: 'skills',
    points: 2,
    status: 'Đã duyệt',
    criteria: ['3.4.2.2', '3.4.2.4'],
  },
  {
    n: 10,
    code: '2026_HKC_Youth_01856_01075',
    title: 'Đánh giá thành viên CLB Tư duy phản biện - Học Kỳ Cuối 2026',
    shortTitle: 'Đánh giá CLB Tư duy',
    organizer: 'CLB Tư duy phản biện UEH',
    unitCode: 'Youth',
    topic: 'Học thuật & Tư duy',
    open: '2026-12-04T08:00:00+07:00',
    start: '2026-12-15T18:00:00+07:00',
    minutes: 120,
    deadline: '2026-12-09T23:59:00+07:00',
    location: 'Phòng B1.205',
    drlGroupId: 'academic',
    points: 2,
    status: 'Hoàn thành',
    criteria: ['3.4.1'],
  },
  {
    n: 11,
    code: '2026_HKC_Youth_01559_00906',
    title:
      'Talkshow "Nâng cấp tư duy, chinh phục ngoại ngữ cùng Linearthinking" - SWITCH YOUR MODE (Khoa Tài chính công)',
    shortTitle: 'SWITCH YOUR MODE',
    organizer: 'Đoàn - Hội Khoa Tài chính công',
    unitCode: 'Youth',
    topic: 'Ngoại ngữ & Hội nhập',
    open: '2026-12-11T10:00:00+07:00',
    start: '2026-12-15T18:00:00+07:00',
    minutes: 150,
    deadline: '2026-12-14T23:59:00+07:00',
    location: 'Hội trường B1.302',
    drlGroupId: 'academic',
    points: 3,
    status: 'Đang mở đăng ký',
    criteria: ['3.4.2.4', '3.4.2.2'],
  },
  {
    n: 12,
    code: '2026_HKC_Youth_01677_00984',
    title: 'Đêm Chung kết Cuộc thi GLogistics 2026 (IBC)',
    shortTitle: 'Chung kết GLogistics',
    organizer: 'CLB Kinh doanh Quốc tế IBC',
    unitCode: 'Youth',
    topic: 'Học thuật & Cuộc thi',
    open: '2026-12-11T08:00:00+07:00',
    start: '2026-12-14T18:00:00+07:00',
    minutes: 180,
    deadline: '2026-12-13T23:59:00+07:00',
    location: 'Hội trường A.116',
    drlGroupId: 'academic',
    points: 4,
    status: 'Đang mở đăng ký',
    criteria: ['2.7.3.2', '2.7.3.4'],
  },
];

function addMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60000).toISOString();
}

export function buildDrsCatalogActivities(): KconActivity[] {
  return ROWS.map((r) => ({
    id: `ev-drs-${r.n}`,
    title: r.title,
    shortTitle: r.shortTitle,
    organizer: r.organizer,
    topic: r.topic,
    publishedAt: r.open,
    regOpenAt: r.open,
    regDeadlineAt: r.deadline,
    eventStartAt: r.start,
    durationMinutes: r.minutes,
    eventEndAt: addMinutes(r.start, r.minutes),
    location: r.location,
    regUrl:
      r.unitCode === 'UEH.DSA'
        ? `https://dsa.ueh.edu.vn/hoat-dong/${r.n}`
        : `https://youth.ueh.edu.vn/hoat-dong/${r.n}`,
    description: `${r.shortTitle} do ${r.organizer} tổ chức trong học kỳ ${DRS_SEMESTER}. Tham gia để tích lũy điểm rèn luyện nhóm tương ứng.`,
    benefits: `+${r.points}đ điểm rèn luyện · Mã ${r.code}`,
    drlGroupId: r.drlGroupId,
    drlPoints: r.points,
    userStatus: 'suggested',
    registeredClicked: false,
    hasConflict: false,
    conflictSummary: 'Trống lịch học',
    gcalRegOpenEventId: null,
    gcalEventId: null,
    lastSyncedSig: null,
    lastSyncedRegOpenSig: null,
    previousScheduleText: null,
    activityCode: r.code,
    semester: DRS_SEMESTER,
    unitCode: r.unitCode,
    drsStatus: r.status,
    drsCriteriaCodes: r.criteria,
    greenCampusCodes: r.green ?? [],
  }));
}
