import React, { useMemo, useState } from 'react';
import { Project, ScheduleItem, WorkLog } from '../types';
import { addMonths, getMonthGridDays, getTodayKey, parseDateKey } from '../utils/date';
import { STATUS_META } from '../constants/palette';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';

interface MonthlyViewProps {
  selectedDate: string;
  projects: Project[];
  schedules: ScheduleItem[];
  workLogs: WorkLog[];
  onSelectDateForDaily: (dateKey: string) => void;
  onCreateSchedule: (dateKey: string, title: string) => Promise<void>;
  onUpdateSchedule: (scheduleId: string, title: string) => Promise<void>;
  onDeleteSchedule: (scheduleId: string) => Promise<void>;
}

const WEEKDAY_HEADERS = ['일', '월', '화', '수', '목', '금', '토'];

export const MonthlyView: React.FC<MonthlyViewProps> = ({
  selectedDate,
  projects,
  schedules,
  workLogs,
  onSelectDateForDaily,
  onCreateSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
}) => {
  const initial = parseDateKey(selectedDate);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth()); // 0..11
  const [filterProjectId, setFilterProjectId] = useState<string>('all');

  // Inline schedule adding/editing state
  const [addingDateKey, setAddingDateKey] = useState<string | null>(null);
  const [newScheduleText, setNewScheduleText] = useState('');
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [editingScheduleText, setEditingScheduleText] = useState('');

  const todayKey = getTodayKey();
  const gridDays = useMemo(() => getMonthGridDays(viewYear, viewMonth), [viewYear, viewMonth]);

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const schedulesByDate = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    schedules.forEach((s) => {
      const list = map.get(s.date) || [];
      list.push(s);
      map.set(s.date, list);
    });
    return map;
  }, [schedules]);

  const logsByDate = useMemo(() => {
    const map = new Map<string, WorkLog[]>();
    workLogs.forEach((log) => {
      if (filterProjectId !== 'all' && log.projectId !== filterProjectId) return;
      const list = map.get(log.date) || [];
      list.push(log);
      map.set(log.date, list);
    });
    return map;
  }, [workLogs, filterProjectId]);

  // Month summary stats
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthLogs = workLogs.filter((l) => l.date.startsWith(monthPrefix));
  const monthCompleted = monthLogs.filter((l) => l.status === 'completed').length;

  const handlePrevMonth = () => {
    const next = addMonths(viewYear, viewMonth, -1);
    setViewYear(next.year);
    setViewMonth(next.month);
  };

  const handleNextMonth = () => {
    const next = addMonths(viewYear, viewMonth, 1);
    setViewYear(next.year);
    setViewMonth(next.month);
  };

  const handleToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  };

  const commitNewSchedule = async (dateKey: string) => {
    const trimmed = newScheduleText.trim();
    setAddingDateKey(null);
    setNewScheduleText('');
    if (!trimmed) return;
    await onCreateSchedule(dateKey, trimmed);
  };

  const commitEditSchedule = async (scheduleId: string) => {
    const trimmed = editingScheduleText.trim();
    setEditingScheduleId(null);
    if (!trimmed) {
      await onDeleteSchedule(scheduleId);
      return;
    }
    await onUpdateSchedule(scheduleId, trimmed);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-cb-canvas">
      {/* Header Controls */}
      <div className="px-4 sm:px-6 py-4 border-b border-cb-hairline flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-normal tracking-tight text-cb-ink cb-mono-num">
            {viewYear}.{String(viewMonth + 1).padStart(2, '0')}
          </h1>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="h-8 w-8 rounded-full border border-cb-hairline flex items-center justify-center text-cb-body hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
              title="이전 달"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="h-8 px-3 rounded-pill border border-cb-hairline text-xs font-semibold text-cb-ink hover:bg-cb-surface-strong transition-colors"
            >
              오늘
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="h-8 w-8 rounded-full border border-cb-hairline flex items-center justify-center text-cb-body hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
              title="다음 달"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Stats + Project Filter */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="hidden sm:flex items-center gap-3 text-xs text-cb-muted">
            <span>
              월간 업무 <strong className="cb-mono-num text-cb-ink">{monthLogs.length}</strong>건
            </span>
            <span className="h-3 w-px bg-cb-hairline" />
            <span>
              완료 <strong className="cb-mono-num text-cb-up">{monthCompleted}</strong>건
            </span>
          </div>

          <select
            value={filterProjectId}
            onChange={(e) => setFilterProjectId(e.target.value)}
            className="h-8 rounded-pill border border-cb-hairline bg-cb-surface-soft px-3 text-xs font-medium text-cb-ink focus:outline-none focus:border-cb-primary"
          >
            <option value="all">전체 프로젝트</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Weekday Header Row */}
      <div className="grid grid-cols-7 border-b border-cb-hairline bg-cb-surface-soft">
        {WEEKDAY_HEADERS.map((label, idx) => (
          <div
            key={label}
            className={`py-2 px-2 text-center text-xs font-semibold ${
              idx === 0 ? 'text-cb-down' : idx === 6 ? 'text-cb-primary' : 'text-cb-body'
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      {/* Calendar Grid (6 rows x 7 cols) */}
      <div className="flex-1 grid grid-cols-7 auto-rows-fr min-h-0 overflow-y-auto divide-x divide-y divide-cb-hairline-soft">
        {gridDays.map(({ dateKey, isCurrentMonth }) => {
          const dayNum = Number(dateKey.split('-')[2]);
          const dayOfWeek = parseDateKey(dateKey).getDay();
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;
          const daySchedules = schedulesByDate.get(dateKey) || [];
          const dayLogs = logsByDate.get(dateKey) || [];
          const isAddingHere = addingDateKey === dateKey;

          return (
            <div
              key={dateKey}
              onClick={() => onSelectDateForDaily(dateKey)}
              className={`group flex flex-col min-h-[124px] p-1.5 sm:p-2 cursor-pointer transition-colors ${
                !isCurrentMonth
                  ? 'bg-cb-surface-soft/70 text-cb-muted-soft'
                  : isSelected
                  ? 'bg-cb-primary/[0.03] ring-1 ring-inset ring-cb-primary/40'
                  : 'bg-cb-canvas hover:bg-cb-surface-soft/50'
              }`}
            >
              {/* Date Number + Quick Schedule Add */}
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
                  className={`cb-mono-num inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-medium ${
                    isToday
                      ? 'bg-cb-primary text-white font-semibold'
                      : dayOfWeek === 0 && isCurrentMonth
                      ? 'text-cb-down'
                      : dayOfWeek === 6 && isCurrentMonth
                      ? 'text-cb-primary'
                      : isCurrentMonth
                      ? 'text-cb-ink'
                      : 'text-cb-muted-soft'
                  }`}
                >
                  {dayNum}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAddingDateKey(dateKey);
                    setNewScheduleText('');
                  }}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-[10px] font-medium text-cb-muted hover:bg-cb-surface-strong hover:text-cb-ink transition-opacity"
                  title="단순 일정 인라인 추가"
                >
                  <Plus className="w-2.5 h-2.5" />
                  일정
                </button>
              </div>

              {/* Top Area: Inline Simple Schedules (입사, 회식, 연차 등) */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="space-y-1 mb-1.5 min-h-[18px]"
              >
                {daySchedules.map((sch) => {
                  const isEditingThis = editingScheduleId === sch.id;
                  if (isEditingThis) {
                    return (
                      <input
                        key={sch.id}
                        autoFocus
                        type="text"
                        value={editingScheduleText}
                        onChange={(e) => setEditingScheduleText(e.target.value)}
                        onBlur={() => commitEditSchedule(sch.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEditSchedule(sch.id);
                          if (e.key === 'Escape') setEditingScheduleId(null);
                        }}
                        className="w-full rounded-xs border border-cb-primary bg-cb-canvas px-1.5 py-0.5 text-[11px] text-cb-ink focus:outline-none"
                      />
                    );
                  }
                  return (
                    <div
                      key={sch.id}
                      onClick={() => {
                        setEditingScheduleId(sch.id);
                        setEditingScheduleText(sch.title);
                      }}
                      className="group/sch flex items-center justify-between gap-1 rounded-xs bg-cb-surface-strong px-1.5 py-0.5 text-[11px] font-medium text-cb-ink hover:bg-cb-hairline transition-colors"
                      title="클릭하여 일정 수정"
                    >
                      <span className="truncate">{sch.title}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSchedule(sch.id);
                        }}
                        className="opacity-0 group-hover/sch:opacity-100 text-cb-muted hover:text-cb-down shrink-0"
                        title="일정 삭제"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                })}

                {isAddingHere ? (
                  <input
                    autoFocus
                    type="text"
                    value={newScheduleText}
                    onChange={(e) => setNewScheduleText(e.target.value)}
                    onBlur={() => commitNewSchedule(dateKey)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitNewSchedule(dateKey);
                      if (e.key === 'Escape') {
                        setAddingDateKey(null);
                        setNewScheduleText('');
                      }
                    }}
                    placeholder="일정 입력 후 Enter"
                    className="w-full rounded-xs border border-cb-primary bg-cb-canvas px-1.5 py-0.5 text-[11px] text-cb-ink placeholder:text-cb-muted-soft focus:outline-none"
                  />
                ) : (
                  daySchedules.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingDateKey(dateKey);
                        setNewScheduleText('');
                      }}
                      className="w-full text-left text-[10px] text-cb-muted-soft opacity-0 group-hover:opacity-100 hover:text-cb-primary px-1 py-0.5 transition-opacity"
                    >
                      + 단순 일정
                    </button>
                  )
                )}
              </div>

              {/* Work Logs Summary: [프로젝트명] 제목 with Project Pastel Color */}
              <div className="space-y-1 flex-1 overflow-y-auto">
                {dayLogs.map((log) => {
                  const proj = projectMap.get(log.projectId);
                  const statusMeta = STATUS_META[log.status];
                  return (
                    <div
                      key={log.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDateForDaily(dateKey);
                      }}
                      className="rounded-xs px-1.5 py-1 text-[11px] leading-tight border flex items-center gap-1.5 transition-transform hover:translate-x-0.5"
                      style={{
                        backgroundColor: proj?.color || '#EEF0F3',
                        borderColor: proj?.borderColor || '#DEE1E6',
                        color: proj?.textColor || '#0A0B0D',
                      }}
                      title={`[${proj?.name || '미분류'}] ${log.title} (${statusMeta.label})`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: statusMeta.dotColor }}
                      />
                      <span className="truncate">
                        <strong className="font-semibold">[{proj?.name || '미분류'}]</strong> {log.title}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
