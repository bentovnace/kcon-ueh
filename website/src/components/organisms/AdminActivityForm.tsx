import React from 'react';
import type { AdminFormDraft, DrlGroup } from '../../types/kcon';
import { Button, Icon, Input, Select } from '../atoms';

export interface AdminActivityFormProps {
  draft: AdminFormDraft;
  drlGroups: DrlGroup[];
  isEditMode: boolean;
  error: string | null;
  titleInputRef?: React.RefObject<HTMLInputElement | null>;
  onChangeField: (field: keyof AdminFormDraft, value: string) => void;
  onFillSample: () => void;
  onCancelEdit: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const AdminActivityForm: React.FC<AdminActivityFormProps> = ({
  draft,
  drlGroups,
  isEditMode,
  error,
  titleInputRef,
  onChangeField,
  onFillSample,
  onCancelEdit,
  onSubmit,
}) => {
  const descLen = String(draft.description || '').length;

  return (
    <div className="bento-card" id="adminFormCard">
      <div className="bento-card-head">
        <div>
          <h3>
            <Icon name={isEditMode ? 'edit' : 'plus'} size={16} />
            {isEditMode ? 'Chỉnh sửa Hoạt động KQM' : 'Tạo Hoạt động KQM mới'}
          </h3>
          <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            {isEditMode
              ? 'Nếu đổi giờ hoặc địa điểm hoạt động Đã chốt (+), KCON tự bắn Push 2 nút sang Sinh viên.'
              : 'Đảm bảo đủ 100% trường Blueprint trước khi đồng bộ lên App, Website & Widget.'}
          </span>
        </div>
        <Button variant="soft" onClick={onFillSample}>
          <Icon name="sparkles" size={13} /> Điền mẫu nhanh
        </Button>
      </div>

      {error ? (
        <div className="admin-error-box" id="adminFormError">
          <Icon name="alert" size={14} /> {error}
        </div>
      ) : (
        <div id="adminFormError" />
      )}

      <form id="adminActivityForm" onSubmit={onSubmit} noValidate>
        <div className="admin-form-grid">
          <div className="admin-field is-full">
            <label htmlFor="adminFormTitle">
              Tên hoạt động * <small>bắt buộc</small>
            </label>
            <Input
              ref={titleInputRef as React.Ref<HTMLInputElement>}
              id="adminFormTitle"
              name="title"
              type="text"
              required
              value={draft.title}
              onChange={(e) => onChangeField('title', e.target.value)}
              placeholder="VD: KQM BRAND LAB: Workshop Định vị Thương hiệu Gen Z"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormShortTitle">
              Tên ngắn Widget <small>tự rút gọn</small>
            </label>
            <Input
              id="adminFormShortTitle"
              name="shortTitle"
              type="text"
              value={draft.shortTitle}
              onChange={(e) => onChangeField('shortTitle', e.target.value)}
              placeholder="VD: Workshop Brand Lab"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormOrganizer">
              Ban tổ chức / CLB * <small>bắt buộc</small>
            </label>
            <Input
              id="adminFormOrganizer"
              name="organizer"
              type="text"
              required
              value={draft.organizer}
              onChange={(e) => onChangeField('organizer', e.target.value)}
              placeholder="VD: Ban Chuyên môn KQM"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormTopic">
              Chủ đề gợi ý * <small>bắt buộc</small>
            </label>
            <Input
              id="adminFormTopic"
              name="topic"
              type="text"
              required
              value={draft.topic}
              onChange={(e) => onChangeField('topic', e.target.value)}
              placeholder="VD: Branding & Gen Z"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormLocation">
              Địa điểm * <small>bắt buộc</small>
            </label>
            <Input
              id="adminFormLocation"
              name="location"
              type="text"
              required
              value={draft.location}
              onChange={(e) => onChangeField('location', e.target.value)}
              placeholder="VD: Phòng B1.403"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormPublishedAt">
              Thời gian up bài * <small>UTC+7</small>
            </label>
            <Input
              id="adminFormPublishedAt"
              name="publishedAt"
              type="datetime-local"
              required
              value={draft.publishedAt}
              onChange={(e) => onChangeField('publishedAt', e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormRegOpenAt">
              Thời gian mở đơn * <small>sync lịch phụ</small>
            </label>
            <Input
              id="adminFormRegOpenAt"
              name="regOpenAt"
              type="datetime-local"
              required
              value={draft.regOpenAt}
              onChange={(e) => onChangeField('regOpenAt', e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormRegDeadlineAt">
              Hạn đăng ký * <small>≥ mở đơn</small>
            </label>
            <Input
              id="adminFormRegDeadlineAt"
              name="regDeadlineAt"
              type="datetime-local"
              required
              value={draft.regDeadlineAt}
              onChange={(e) => onChangeField('regDeadlineAt', e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormEventStartAt">
              Thời gian diễn ra * <small>≥ hạn ĐK</small>
            </label>
            <Input
              id="adminFormEventStartAt"
              name="eventStartAt"
              type="datetime-local"
              required
              value={draft.eventStartAt}
              onChange={(e) => onChangeField('eventStartAt', e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormDuration">
              Thời lượng (phút) * <small>≥ 15p</small>
            </label>
            <Input
              id="adminFormDuration"
              name="durationMinutes"
              type="number"
              min={15}
              step={15}
              required
              value={draft.durationMinutes}
              onChange={(e) => onChangeField('durationMinutes', e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormRegUrl">
              Link đăng ký * <small>https://</small>
            </label>
            <Input
              id="adminFormRegUrl"
              name="regUrl"
              type="url"
              required
              value={draft.regUrl}
              onChange={(e) => onChangeField('regUrl', e.target.value)}
              placeholder="https://forms.gle/..."
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormDrlGroup">Mục ĐRL trên DRS *</label>
            <Select
              id="adminFormDrlGroup"
              name="drlGroupId"
              required
              value={draft.drlGroupId}
              onChange={(e) => onChangeField('drlGroupId', e.target.value)}
            >
              {drlGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormDrlPoints">
              Điểm ĐRL cộng * <small>1–10đ</small>
            </label>
            <Input
              id="adminFormDrlPoints"
              name="drlPoints"
              type="number"
              min={1}
              max={10}
              required
              value={draft.drlPoints}
              onChange={(e) => onChangeField('drlPoints', e.target.value)}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormActivityCode">
              Mã hoạt động UEH <small>tùy chọn</small>
            </label>
            <Input
              id="adminFormActivityCode"
              name="activityCode"
              type="text"
              value={draft.activityCode || ''}
              onChange={(e) => onChangeField('activityCode', e.target.value)}
              placeholder="VD: 2026_HKC_COB.KQM_00005"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormUnitCode">
              Đơn vị tổ chức <small>tùy chọn</small>
            </label>
            <Input
              id="adminFormUnitCode"
              name="unitCode"
              type="text"
              value={draft.unitCode || ''}
              onChange={(e) => onChangeField('unitCode', e.target.value)}
              placeholder="VD: COB.KQM · Youth · UEH.DSA"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormDrsCriteria">
              Tiêu chí ĐRL <small>cách nhau dấu phẩy</small>
            </label>
            <Input
              id="adminFormDrsCriteria"
              name="drsCriteriaCodes"
              type="text"
              value={draft.drsCriteriaCodes || ''}
              onChange={(e) => onChangeField('drsCriteriaCodes', e.target.value)}
              placeholder="VD: 2.7.3.2, 3.4.2.4"
            />
          </div>

          <div className="admin-field">
            <label htmlFor="adminFormGreenCampus">
              Mã Green Campus <small>cách nhau dấu phẩy</small>
            </label>
            <Input
              id="adminFormGreenCampus"
              name="greenCampusCodes"
              type="text"
              value={draft.greenCampusCodes || ''}
              onChange={(e) => onChangeField('greenCampusCodes', e.target.value)}
              placeholder="VD: 1.1.1.G, 1.1.3.G"
            />
          </div>

          <div className="admin-field is-full">
            <label htmlFor="adminFormDescription">
              <span>Mô tả ngắn (≤ 3 dòng) *</span>
              <small id="adminDescCounter">{descLen}/220 ký tự</small>
            </label>
            <textarea
              id="adminFormDescription"
              name="description"
              className="kcon-input admin-textarea"
              maxLength={220}
              required
              value={draft.description}
              onChange={(e) => onChangeField('description', e.target.value)}
              placeholder="Tóm tắt ngắn gọn giá trị hoạt động (tối đa 3 dòng)..."
            />
          </div>

          <div className="admin-field is-full">
            <label htmlFor="adminFormBenefits">
              Quyền lợi sinh viên * <small>bắt buộc</small>
            </label>
            <Input
              id="adminFormBenefits"
              name="benefits"
              type="text"
              required
              value={draft.benefits}
              onChange={(e) => onChangeField('benefits', e.target.value)}
              placeholder="VD: +3đ Học thuật · Giấy chứng nhận · Tài liệu"
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          <Button type="submit" variant="primary" style={{ padding: '10px 18px' }}>
            <Icon name={isEditMode ? 'check' : 'send'} size={14} />
            {isEditMode
              ? 'Lưu chỉnh sửa & Gửi thông báo đổi lịch'
              : 'Đăng & Đồng bộ ngay'}
          </Button>
          {isEditMode && (
            <Button type="button" onClick={onCancelEdit}>
              Hủy chỉnh sửa
            </Button>
          )}
        </div>
      </form>
    </div>
  );
};
