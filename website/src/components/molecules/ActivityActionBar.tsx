import React from 'react';
import type { KconActivity } from '../../types/kcon';
import { Button, Icon } from '../atoms';

export interface ActivityActionBarProps {
  activity: KconActivity;
  onSkip: (id: string) => void;
  onCommit: (id: string) => void;
  onRestore: (id: string) => void;
  onRegister: (id: string) => void;
}

export const ActivityActionBar: React.FC<ActivityActionBarProps> = ({
  activity,
  onSkip,
  onCommit,
  onRestore,
  onRegister,
}) => {
  const isSaved = activity.userStatus === 'saved';
  const isSkipped = activity.userStatus === 'skipped';

  return (
    <div className="act-actions" onClick={(e) => e.stopPropagation()}>
      {isSkipped ? (
        <Button onClick={() => onRestore(activity.id)}>
          <Icon name="refresh" size={12} /> Hoàn tác
        </Button>
      ) : (
        <Button className="skip-btn" onClick={() => onSkip(activity.id)}>
          <Icon name="minus" size={12} /> Bỏ qua
        </Button>
      )}

      {isSaved ? (
        <Button variant="success" onClick={() => onRestore(activity.id)}>
          <Icon name="check" size={12} /> Đã chốt
        </Button>
      ) : (
        <Button variant="primary" onClick={() => onCommit(activity.id)}>
          <Icon name="plus" size={12} /> Lưu lịch
        </Button>
      )}

      <Button onClick={() => onRegister(activity.id)}>
        {activity.registeredClicked ? 'Đã mở ĐK' : 'Đăng ký'} <Icon name="external" size={12} />
      </Button>
    </div>
  );
};
