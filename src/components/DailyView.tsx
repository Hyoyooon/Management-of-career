import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Project, ScheduleItem, WorkLog, WorkStatus } from '../types';
import { addDays, formatKoreanDate, getNextWorkday, getTodayKey } from '../utils/date';
import { PASTEL_PALETTE, STATUS_META, pickNextPastelPreset } from '../constants/palette';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Link2,
  List,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

interface DailyViewProps {
  selectedDate: string;
  projects: Project[];
  schedules: ScheduleItem[];
  workLogs: WorkLog[];
  onChangeDate: (dateKey: string) => void;
  onCreateProject: (payload: {
    name: string;
    color: string;
    borderColor: string;
    dotColor: string;
    textColor: string;
  }) => Promise<string>;
  onCreateSchedule: (dateKey: string, title: string) => Promise<void>;
  onDeleteSchedule: (scheduleId: string) => Promise<void>;
  onCreateWorkLog: (payload: {
    date: string;
    projectId: string;
    title: string;
    content: string;
    status: WorkStatus;
    seriesId?: string;
  }) => Promise<void>;
  onUpdateWorkLog: (
    logId: string,
    payload: Partial<Pick<WorkLog, 'projectId' | 'title' | 'content' | 'status' | 'seriesId'>>
  ) => Promise<void>;
  onDeleteWorkLog: (logId: string) => Promise<void>;
}

export const DailyView: React.FC<DailyViewProps> = ({
  selectedDate,
  projects,
  schedules,
  workLogs,
  onChangeDate,
  onCreateProject,
  onCreateSchedule,
  onDeleteSchedule,
  onCreateWorkLog,
  onUpdateWorkLog,
  onDeleteWorkLog,
}) => {
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string>(projects[0]?.id || '');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<WorkStatus>('in_progress');
  const [seriesId, setSeriesId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pendingContinueRef = useRef<{ projectId: string; title: string; seriesId: string } | null>(null);

  // Inline quick project creation inside Daily Editor
  const [showQuickProject, setShowQuickProject] = useState(false);
  const [quickProjectName, setQuickProjectName] = useState('');

  // Inline schedule input for the selected day
  const [newSchedule, setNewSchedule] = useState('');

  useEffect(() => {
    if (!projectId && projects.length > 0) {
      setProjectId(projects[0].id);
    }
  }, [projects, projectId]);

  // Reset editing state when switching dates (or apply pending continuation)
  useEffect(() => {
    setEditingLogId(null);
    if (pendingContinueRef.current) {
      const pending = pendingContinueRef.current;
      pendingContinueRef.current = null;
      setProjectId(pending.projectId);
      setTitle(pending.title);
      setContent('');
      setStatus('in_progress');
      setSeriesId(pending.seriesId);
      return;
    }
    setTitle('');
    setContent('');
    setStatus('in_progress');
    setSeriesId(null);
  }, [selectedDate]);

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const daySchedules = useMemo(
    () => schedules.filter((s) => s.date === selectedDate),
    [schedules, selectedDate]
  );

  const dayLogs = useMemo(
    () => workLogs.filter((l) => l.date === selectedDate),
    [workLogs, selectedDate]
  );

  const handleQuickCreateProject = async () => {
    const trimmed = quickProjectName.trim();
    if (!trimmed) return;
    const preset = pickNextPastelPreset(projects.map((p) => p.color));
    const newId = await onCreateProject({
      name: trimmed,
      color: preset.bg,
      borderColor: preset.border,
      dotColor: preset.dot,
      textColor: preset.text,
    });
    setProjectId(newId);
    setQuickProjectName('');
    setShowQuickProject(false);
  };

  const handleInsertBullet = () => {
    setContent((prev) => {
      if (!prev) return '- ';
      return prev.endsWith('\n') ? `${prev}- ` : `${prev}\n- `;
    });
  };

  const handleSubmitWorkLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectId) return;
    setSaving(true);
    try {
      if (editingLogId) {
        await onUpdateWorkLog(editingLogId, {
          projectId,
          title: title.trim(),
          content,
          status,
        });
        setEditingLogId(null);
      } else {
        await onCreateWorkLog({
          date: selectedDate,
          projectId,
          title: title.trim(),
          content,
          status,
          seriesId: seriesId || undefined,
        });
      }
      setTitle('');
      setContent('');
      setStatus('in_progress');
      setSeriesId(null);
    } finally {
      setSaving(false);
    }
  };

  const startEditLog = (log: WorkLog) => {
    setEditingLogId(log.id);
    setProjectId(log.projectId);
    setTitle(log.title);
    setContent(log.content);
    setStatus(log.status);
  };

  const cancelEdit = () => {
    setEditingLogId(null);
    setTitle('');
    setContent('');
    setStatus('in_progress');
    setSeriesId(null);
  };

  const handleContinueLog = async (log: WorkLog) => {
    const sid = log.seriesId || `series-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (!log.seriesId) {
      await onUpdateWorkLog(log.id, { seriesId: sid });
    }
    const nextDate = getNextWorkday(log.date);
    pendingContinueRef.current = {
      projectId: log.projectId,
      title: log.title,
      seriesId: sid,
    };
    onChangeDate(nextDate);
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchedule.trim()) return;
    await onCreateSchedule(selectedDate, newSchedule.trim());
    setNewSchedule('');
  };

  const selectedProject = projectMap.get(projectId) || projects[0];
  const fallbackPreset = PASTEL_PALETTE[0];

  return (
    <div className="flex flex-col h-full min-h-0 bg-cb-canvas">
      {/* Header: Date Navigation */}
      <div className="px-4 sm:px-6 py-4 border-b border-cb-hairline flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-cb-ink">
            {formatKoreanDate(selectedDate)}
          </h1>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeDate(addDays(selectedDate, -1))}
              className="h-8 w-8 rounded-full border border-cb-hairline flex items-center justify-center text-cb-body hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
              title="이전 날"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(getTodayKey())}
              className="h-8 px-3 rounded-pill border border-cb-hairline text-xs font-semibold text-cb-ink hover:bg-cb-surface-strong transition-colors"
            >
              오늘
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(addDays(selectedDate, 1))}
              className="h-8 w-8 rounded-full border border-cb-hairline flex items-center justify-center text-cb-body hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
              title="다음 날"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 rounded-pill border border-cb-hairline bg-cb-surface-soft px-3 py-1.5 text-xs font-medium text-cb-ink cursor-pointer">
          <CalendarIcon className="w-3.5 h-3.5 text-cb-muted" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && onChangeDate(e.target.value)}
            className="bg-transparent cb-mono-num text-xs focus:outline-none cursor-pointer"
          />
        </label>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {/* Simple Schedules Strip */}
        <section className="rounded-lg border border-cb-hairline bg-cb-surface-soft p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-cb-ink">오늘의 단순 일정</span>
            <form onSubmit={handleAddSchedule} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newSchedule}
                onChange={(e) => setNewSchedule(e.target.value)}
                placeholder="연차, 회식 등 입력..."
                className="h-8 w-44 sm:w-56 rounded-pill border border-cb-hairline bg-cb-canvas px-3 text-xs text-cb-ink placeholder:text-cb-muted-soft focus:border-cb-primary focus:outline-none"
              />
              <button type="submit" className="cb-btn-secondary h-8 px-3 text-xs">
                <Plus className="w-3.5 h-3.5" />
                추가
              </button>
            </form>
          </div>

          {daySchedules.length === 0 ? (
            <p className="text-xs text-cb-muted">등록된 단순 일정이 없습니다.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {daySchedules.map((sch) => (
                <span
                  key={sch.id}
                  className="inline-flex items-center gap-1.5 rounded-pill bg-cb-canvas border border-cb-hairline px-3 py-1 text-xs font-medium text-cb-ink"
                >
                  {sch.title}
                  <button
                    type="button"
                    onClick={() => onDeleteSchedule(sch.id)}
                    className="text-cb-muted hover:text-cb-down"
                    title="삭제"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Work Log Editor Card */}
        <section className="rounded-xl border border-cb-hairline bg-cb-canvas p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-cb-ink">
              {editingLogId ? '업무 일지 수정' : '새 업무 일지 작성'}
            </h2>
            {editingLogId ? (
              <button type="button" onClick={cancelEdit} className="cb-btn-ghost text-xs">
                수정 취소
              </button>
            ) : seriesId ? (
              <div className="inline-flex items-center gap-2 rounded-pill bg-cb-primary/10 px-3 py-1 text-xs font-semibold text-cb-primary">
                <Link2 className="w-3.5 h-3.5" />
                <span>연속 업무 이어서 작성 중</span>
                <button
                  type="button"
                  onClick={() => {
                    setSeriesId(null);
                    setTitle('');
                  }}
                  className="text-cb-primary/70 hover:text-cb-primary"
                  title="연속 연결 해제"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : null}
          </div>

          <form onSubmit={handleSubmitWorkLog} className="space-y-4">
            {/* 1. Project Selection + Quick Add */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-cb-ink">1. 프로젝트 선택</label>
                <button
                  type="button"
                  onClick={() => setShowQuickProject((v) => !v)}
                  className="text-xs font-semibold text-cb-primary hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />새 프로젝트 즉시 추가
                </button>
              </div>

              {showQuickProject && (
                <div className="mb-2.5 flex items-center gap-2 rounded-md border border-cb-primary/30 bg-cb-surface-soft p-2.5">
                  <input
                    type="text"
                    value={quickProjectName}
                    onChange={(e) => setQuickProjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQuickCreateProject();
                      }
                    }}
                    placeholder="새 프로젝트명 입력 (자동 파스텔 컬러 배정)"
                    className="h-9 flex-1 rounded-md border border-cb-hairline bg-cb-canvas px-3 text-xs text-cb-ink focus:border-cb-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleQuickCreateProject}
                    className="cb-btn-primary h-9 px-3.5 text-xs"
                  >
                    등록
                  </button>
                </div>
              )}

              {projects.length === 0 ? (
                <div className="rounded-md border border-dashed border-cb-hairline p-3 text-xs text-cb-muted">
                  등록된 프로젝트가 없습니다. 위의 &lsquo;새 프로젝트 즉시 추가&rsquo;를 눌러 프로젝트를
                  먼저 생성해 주세요.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {projects.map((proj) => {
                    const isSelected = proj.id === projectId;
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => setProjectId(proj.id)}
                        className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-semibold border transition-all ${
                          isSelected ? 'ring-2 ring-cb-primary ring-offset-1' : 'opacity-80 hover:opacity-100'
                        }`}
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
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Title */}
            <div>
              <label className="block text-xs font-semibold text-cb-ink mb-1.5">
                2. 제목 (한 줄 요약)
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="오늘 진행한 핵심 업무를 한 줄로 요약하세요"
                className="cb-input text-sm"
              />
            </div>

            {/* 3. Detailed Content */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-cb-ink">
                  3. 세부 내용 (줄바꿈 및 리스트 작성)
                </label>
                <button
                  type="button"
                  onClick={handleInsertBullet}
                  className="inline-flex items-center gap-1 rounded-pill bg-cb-surface-strong px-2.5 py-1 text-[11px] font-medium text-cb-ink hover:bg-cb-hairline transition-colors"
                >
                  <List className="w-3 h-3" />
                  글머리 기호 추가
                </button>
              </div>
              <textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="- 작업 내용 1&#10;- 작업 내용 2&#10;- 이슈 및 메모"
                className="w-full rounded-md border border-cb-hairline bg-cb-canvas p-3.5 text-sm text-cb-ink leading-relaxed placeholder:text-cb-muted-soft focus:border-2 focus:border-cb-primary focus:outline-none resize-y"
              />
            </div>

            {/* 4. Status + Submit */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div>
                <span className="block text-xs font-semibold text-cb-ink mb-1.5">4. 진행 상태</span>
                <div className="inline-flex rounded-pill bg-cb-surface-soft p-1 border border-cb-hairline">
                  {(['in_progress', 'completed', 'on_hold'] as WorkStatus[]).map((st) => {
                    const meta = STATUS_META[st];
                    const active = status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatus(st)}
                        className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-semibold transition-all ${
                          active ? 'bg-cb-canvas shadow-cb-soft text-cb-ink' : 'text-cb-muted hover:text-cb-ink'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving || !title.trim() || !projectId}
                className="cb-btn-primary px-6"
              >
                <Check className="w-4 h-4" />
                {saving ? '저장 중...' : editingLogId ? '수정 저장' : '업무 일지 등록'}
              </button>
            </div>
          </form>
        </section>

        {/* Saved Work Logs for This Day */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-cb-ink">
              작성된 업무 일지 <span className="cb-mono-num text-cb-muted ml-1">({dayLogs.length})</span>
            </h2>
          </div>

          {dayLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-cb-hairline py-10 text-center text-sm text-cb-muted">
              이 날짜에 등록된 업무 일지가 아직 없습니다.
            </div>
          ) : (
            <div className="space-y-3">
              {dayLogs.map((log) => {
                const proj = projectMap.get(log.projectId) || selectedProject;
                const statusMeta = STATUS_META[log.status];
                return (
                  <article
                    key={log.id}
                    className="rounded-xl border p-4 sm:p-5 transition-shadow hover:shadow-cb-soft"
                    style={{
                      backgroundColor: proj?.color || fallbackPreset.bg,
                      borderColor: proj?.borderColor || fallbackPreset.border,
                    }}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-pill bg-cb-canvas/90 px-2.5 py-0.5 text-xs font-semibold text-cb-ink border border-cb-hairline">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: proj?.dotColor || fallbackPreset.dot }}
                          />
                          {proj?.name || '미분류'}
                        </span>
                        <span
                          className="inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-xs font-semibold"
                          style={{
                            backgroundColor: statusMeta.bgColor,
                            color: statusMeta.textColor,
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: statusMeta.dotColor }}
                          />
                          {statusMeta.label}
                        </span>
                        {log.seriesId && (
                          <span className="inline-flex items-center gap-1 rounded-pill bg-cb-canvas/90 px-2 py-0.5 text-[11px] font-medium text-cb-primary border border-cb-primary/25">
                            <Link2 className="w-3 h-3" />
                            연속 업무
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleContinueLog(log)}
                          className="h-8 rounded-pill bg-cb-canvas/90 px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-cb-primary border border-cb-primary/25 hover:bg-cb-canvas transition-colors"
                          title="다음 평일에 이 업무 이어서 작성"
                        >
                          <CornerDownRight className="w-3.5 h-3.5" />
                          <span>이어서 작성</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditLog(log)}
                          className="h-8 w-8 rounded-full bg-cb-canvas/80 flex items-center justify-center text-cb-body hover:bg-cb-canvas hover:text-cb-ink transition-colors"
                          title="수정"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteWorkLog(log.id)}
                          className="h-8 w-8 rounded-full bg-cb-canvas/80 flex items-center justify-center text-cb-body hover:bg-cb-canvas hover:text-cb-down transition-colors"
                          title="삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-semibold text-cb-ink mb-2">{log.title}</h3>
                    {log.content && (
                      <div className="rounded-lg bg-cb-canvas/75 p-3.5 text-sm text-cb-ink whitespace-pre-wrap leading-relaxed border border-cb-hairline/60">
                        {log.content}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
