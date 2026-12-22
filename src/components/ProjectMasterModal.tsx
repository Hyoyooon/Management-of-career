import React, { useState } from 'react';
import { PastelColorPreset, Project } from '../types';
import { PASTEL_PALETTE, pickNextPastelPreset } from '../constants/palette';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';

interface ProjectMasterModalProps {
  isOpen: boolean;
  projects: Project[];
  onClose: () => void;
  onCreateProject: (payload: {
    name: string;
    color: string;
    borderColor: string;
    dotColor: string;
    textColor: string;
    description?: string;
  }) => Promise<void>;
  onUpdateProject: (
    projectId: string,
    payload: Partial<Pick<Project, 'name' | 'color' | 'borderColor' | 'dotColor' | 'textColor' | 'description'>>
  ) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
}

export const ProjectMasterModal: React.FC<ProjectMasterModalProps> = ({
  isOpen,
  projects,
  onClose,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<PastelColorPreset>(() =>
    pickNextPastelPreset(projects.map((p) => p.color))
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPreset, setEditPreset] = useState<PastelColorPreset>(PASTEL_PALETTE[0]);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onCreateProject({
        name: name.trim(),
        description: description.trim(),
        color: selectedPreset.bg,
        borderColor: selectedPreset.border,
        dotColor: selectedPreset.dot,
        textColor: selectedPreset.text,
      });
      setName('');
      setDescription('');
      setSelectedPreset(pickNextPastelPreset([...projects.map((p) => p.color), selectedPreset.bg]));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (proj: Project) => {
    setEditingId(proj.id);
    setEditName(proj.name);
    setEditDesc(proj.description || '');
    const matched =
      PASTEL_PALETTE.find((p) => p.bg.toLowerCase() === proj.color.toLowerCase()) || PASTEL_PALETTE[0];
    setEditPreset(matched);
  };

  const saveEdit = async (projectId: string) => {
    if (!editName.trim()) return;
    await onUpdateProject(projectId, {
      name: editName.trim(),
      description: editDesc.trim(),
      color: editPreset.bg,
      borderColor: editPreset.border,
      dotColor: editPreset.dot,
      textColor: editPreset.text,
    });
    setEditingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-cb-ink/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-2xl rounded-xl bg-cb-canvas border border-cb-hairline shadow-cb-soft overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-cb-hairline flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-cb-ink">프로젝트 마스터 관리</h2>
            <p className="text-xs text-cb-muted mt-0.5">
              프로젝트별 고유 파스텔톤 배경색이 월간·주간·일간 모든 뷰에 동일하게 적용됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full flex items-center justify-center text-cb-muted hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Create New Project Form */}
          <form
            onSubmit={handleCreate}
            className="rounded-lg border border-cb-hairline bg-cb-surface-soft p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-cb-ink">새 프로젝트 등록</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="프로젝트명 (예: 결제 API 고도화)"
                className="cb-input h-10 text-sm"
                required
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="간단한 설명 (선택)"
                className="cb-input h-10 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-cb-muted mr-1">배경색:</span>
                {PASTEL_PALETTE.map((preset) => {
                  const selected = preset.id === selectedPreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedPreset(preset)}
                      title={preset.name}
                      className={`h-6 w-6 rounded-full border flex items-center justify-center transition-transform ${
                        selected ? 'scale-110 ring-2 ring-cb-primary ring-offset-1' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.bg, borderColor: preset.border }}
                    >
                      {selected && <Check className="w-3 h-3" style={{ color: preset.dot }} />}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={submitting || !name.trim()}
                className="cb-btn-primary h-9 px-4 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                프로젝트 추가
              </button>
            </div>
          </form>

          {/* Existing Projects List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-cb-ink">등록된 프로젝트</span>
              <span className="cb-mono-num text-xs text-cb-muted">{projects.length}개</span>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-lg border border-dashed border-cb-hairline py-10 text-center text-sm text-cb-muted">
                아직 등록된 프로젝트가 없습니다. 위 폼에서 첫 프로젝트를 추가해 보세요.
              </div>
            ) : (
              <div className="space-y-2">
                {projects.map((proj) => {
                  const isEditing = editingId === proj.id;
                  return (
                    <div
                      key={proj.id}
                      className="rounded-lg border border-cb-hairline bg-cb-canvas p-3.5 transition-shadow hover:shadow-cb-soft"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="cb-input h-9 text-sm"
                            />
                            <input
                              type="text"
                              value={editDesc}
                              onChange={(e) => setEditDesc(e.target.value)}
                              placeholder="설명"
                              className="cb-input h-9 text-sm"
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {PASTEL_PALETTE.map((preset) => {
                                const selected = preset.id === editPreset.id;
                                return (
                                  <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => setEditPreset(preset)}
                                    className={`h-5 w-5 rounded-full border flex items-center justify-center ${
                                      selected ? 'ring-2 ring-cb-primary ring-offset-1' : ''
                                    }`}
                                    style={{ backgroundColor: preset.bg, borderColor: preset.border }}
                                  >
                                    {selected && <Check className="w-2.5 h-2.5" style={{ color: preset.dot }} />}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="cb-btn-ghost text-xs h-8"
                              >
                                취소
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEdit(proj.id)}
                                className="cb-btn-primary h-8 px-3.5 text-xs"
                              >
                                저장
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-semibold border shrink-0"
                              style={{
                                backgroundColor: proj.color,
                                borderColor: proj.borderColor,
                                color: proj.textColor,
                              }}
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: proj.dotColor }}
                              />
                              {proj.name}
                            </span>
                            {proj.description && (
                              <span className="text-xs text-cb-muted truncate">{proj.description}</span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEdit(proj)}
                              className="p-1.5 rounded-full text-cb-muted hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
                              title="수정"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProject(proj.id)}
                              className="p-1.5 rounded-full text-cb-muted hover:bg-cb-down/10 hover:text-cb-down transition-colors"
                              title="삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
