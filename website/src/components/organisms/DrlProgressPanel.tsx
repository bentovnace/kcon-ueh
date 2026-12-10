import React from 'react';
import type { DrlGroup } from '../../types/kcon';
import { Icon, Pill } from '../atoms';
import { DrlTile } from '../molecules';

export interface DrlProgressPanelProps {
  drlGroups: DrlGroup[];
  totalScore: number;
  includeCompletedDrl: boolean;
  onToggleIncludeCompleted: () => void;
  onStepScore: (groupId: string, delta: number) => void;
  onCapScore: (groupId: string) => void;
}

export const DrlProgressPanel: React.FC<DrlProgressPanelProps> = ({
  drlGroups,
  totalScore,
  includeCompletedDrl,
  onToggleIncludeCompleted,
  onStepScore,
  onCapScore,
}) => {
  const missingCount = drlGroups.filter((g) => !g.done).length;

  return (
    <div className="bento-card" id="webStudentDrl">
      <div className="bento-card-head" style={{ alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ marginBottom: 4 }}>
            <Icon name="barChart" size={16} /> Tiến độ 5 Mục ĐRL (DRS)
          </h3>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Tổng dự kiến: <b>{totalScore}/100đ</b> ·{' '}
            {missingCount ? `Thiếu ${missingCount} mục` : 'Đủ 5/5 mục'}
          </div>
        </div>
        <Pill active={includeCompletedDrl} onClick={onToggleIncludeCompleted}>
          Hiện mục đã đủ ĐRL
        </Pill>
      </div>

      <div className="bento-drl-stack">
        {drlGroups.map((g) => (
          <DrlTile key={g.id} group={g} onStep={onStepScore} onCap={onCapScore} />
        ))}
      </div>
    </div>
  );
};
