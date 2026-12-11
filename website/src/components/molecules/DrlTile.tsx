import React from 'react';
import type { DrlGroup } from '../../types/kcon';
import { Badge, ProgressBar } from '../atoms';

export interface DrlTileProps {
  group: DrlGroup;
  onStep: (groupId: string, delta: number) => void;
  onCap: (groupId: string) => void;
}

export const DrlTile: React.FC<DrlTileProps> = ({ group, onCap }) => (
  <div className={`bento-drl-tile${group.done ? '' : ' is-missing'}`}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
      <b style={{ fontSize: '12.5px' }}>{group.name}</b>
      <Badge variant={group.done ? 'drl-done' : 'drl'}>
        {group.score}/{group.max}
      </Badge>
    </div>

    <ProgressBar value={group.score} max={group.max} done={group.done} style={{ marginBottom: 7 }} />

    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
      <small
        style={{
          fontSize: '11px',
          fontWeight: 700,
          color: group.done ? 'var(--drl-completed)' : 'var(--drl-missing)',
        }}
      >
        {group.done ? 'Đủ điểm ✓' : `Thiếu ${group.max - group.score}đ`}
      </small>
      <div className="drl-step-btns">
        {!group.done && (
          <button type="button" className="step-mini" onClick={() => onCap(group.id)}>
            Đạt
          </button>
        )}
      </div>
    </div>
  </div>
);
