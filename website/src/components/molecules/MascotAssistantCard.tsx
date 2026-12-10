import React from 'react';
import { GCAL_CALENDAR_NAME } from '../../utils/time';
import { Button, Icon } from '../atoms';

export interface MascotAssistantCardProps {
  mascotSrc?: string;
  onFilterMissingDrl: () => void;
  onViewSkipped: () => void;
  onOpenDrs: () => void;
  onOpenCalendar: () => void;
}

export const MascotAssistantCard: React.FC<MascotAssistantCardProps> = ({
  mascotSrc = '/mascots/dino-teal-wave.png',
  onFilterMissingDrl,
  onViewSkipped,
  onOpenDrs,
  onOpenCalendar,
}) => (
  <div className="bento-card bento-assistant">
    <div className="assistant-orb">
      <img src={mascotSrc} alt="Trợ lý Rồng KCON" />
    </div>
    <h3 style={{ margin: '0 0 6px', fontSize: '15.5px', fontWeight: 700, letterSpacing: '-0.015em' }}>
      Trợ lý &amp; Thao tác nhanh
    </h3>
    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.45 }}>
      Rồng KCON đang theo dõi lịch Google Calendar và ưu tiên các cơ hội thiếu điểm ĐRL cho bạn.
    </p>
    <div className="bento-quick-actions">
      <Button variant="primary" onClick={onFilterMissingDrl}>
        <Icon name="target" size={14} /> Lọc kèo thiếu ĐRL
      </Button>
      <Button onClick={onViewSkipped}>
        <Icon name="archive" size={14} /> Xem mục Đã bỏ qua
      </Button>
      <Button onClick={onOpenDrs}>
        <Icon name="barChart" size={14} /> Cập nhật điểm DRS
      </Button>
      <Button variant="soft" onClick={onOpenCalendar}>
        <Icon name="calendar" size={14} /> Xem lịch &quot;{GCAL_CALENDAR_NAME}&quot;
      </Button>
    </div>
  </div>
);
