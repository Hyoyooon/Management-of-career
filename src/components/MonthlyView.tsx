import React, { useMemo, useState } from 'react';
import { Project, ScheduleItem, WorkLog, WorkStatus } from '../types';
import {
  addMonths,
  getDayOfWeekLabel,
  getMonthGridDays,
  getTodayKey,
  isWeekend,
  parseDateKey,
  toDateKey,
} from '../utils/date';
import { STATUS_META } from '../constants/palette';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  TableProperties,
  X,
} from 'lucide-react';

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
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [filterProjectId, setFilterProjectId] = useState<string>('all');

  // Inline schedule adding/editing state
  const [addingDateKey, setAddingDateKey] = useState<string | null>(null);
  const [newScheduleText, setNewScheduleText] = useState('');
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [editingScheduleText, setEditingScheduleText] = useState('');

  const todayKey = getTodayKey();
  const gridDays = useMemo(() => getMonthGridDays(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthDays = useMemo(() => {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) =>
      toDateKey(new Date(viewYear, viewMonth, i + 1))
    );
  }, [viewYear, viewMonth]);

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

  const logCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    workLogs.forEach((log) => {
      if (filterProjectId !== 'all' && log.projectId !== filterProjectId) return;
      map.set(log.date, (map.get(log.date) || 0) + 1);
    });
    return map;
  }, [workLogs, filterProjectId]);

  // Series metadata: final status (from the latest date in the series) & date bounds
  const seriesMetaMap = useMemo(() => {
    const grouped = new Map<string, WorkLog[]>();
    workLogs.forEach((log) => {
      if (!log.seriesId) return;
      const list = grouped.get(log.seriesId) || [];
      list.push(log);
      grouped.set(log.seriesId, list);
    });

    const meta = new Map<
      string,
      { finalStatus: WorkStatus; firstDate: string; lastDate: string }
    >();
    grouped.forEach((list, sid) => {
      const sorted = [...list].sort(
        (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
      );
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      meta.set(sid, {
        finalStatus: last.status,
        firstDate: first.date,
        lastDate: last.date,
      });
    });
    return meta;
  }, [workLogs]);

  const getDisplayStatus = (log: WorkLog): WorkStatus => {
    if (log.seriesId) {
      const meta = seriesMetaMap.get(log.seriesId);
      if (meta) return meta.finalStatus;
    }
    return log.status;
  };

  // Month summary stats
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthLogs = workLogs.filter((l) => l.date.startsWith(monthPrefix));
  const monthCompleted = monthLogs.filter((l) => getDisplayStatus(l) === 'completed').length;

  // Group 42 grid days into 6 weeks and compute continuous bar segments per week
  const weeks = useMemo(() => {
    type WeekSegment = {
      key: string;
      startCol: number;
      span: number;
      lane: number;
      repLog: WorkLog;
      endDate: string;
      continuesPrev: boolean;
      continuesNext: boolean;
    };

    const filteredLogs = workLogs.filter(
      (l) => filterProjectId === 'all' || l.projectId === filterProjectId
    );

    const result: {
      days: { dateKey: string; isCurrentMonth: boolean }[];
      segments: WeekSegment[];
    }[] = [];

    for (let w = 0; w < 6; w++) {
      const days = gridDays.slice(w * 7, w * 7 + 7);
      const colByDate = new Map<string, number>();
      days.forEach((d, idx) => colByDate.set(d.dateKey, idx));

      const weekLogs = filteredLogs.filter((l) => colByDate.has(l.date));
      const rawSegments: Omit<WeekSegment, 'lane'>[] = [];

      // 1) Series logs: group by seriesId, merge consecutive columns in this week
      const seriesInWeek = new Map<string, { col: number; log: WorkLog }[]>();
      weekLogs.forEach((log) => {
        if (!log.seriesId) {
          const col = colByDate.get(log.date)!;
          rawSegments.push({
            key: log.id,
            startCol: col,
            span: 1,
            repLog: log,
            endDate: log.date,
            continuesPrev: false,
            continuesNext: false,
          });
          return;
        }
        const list = seriesInWeek.get(log.seriesId) || [];
        list.push({ col: colByDate.get(log.date)!, log });
        seriesInWeek.set(log.seriesId, list);
      });

      seriesInWeek.forEach((entries, sid) => {
        entries.sort((a, b) => a.col - b.col || a.log.createdAt.localeCompare(b.log.createdAt));
        // Deduplicate same-day logs in same series if any (keep latest)
        const byCol = new Map<number, WorkLog>();
        entries.forEach((e) => byCol.set(e.col, e.log));
        const uniqueCols = Array.from(byCol.entries()).sort((a, b) => a[0] - b[0]);

        const sMeta = seriesMetaMap.get(sid);
        let runStart = uniqueCols[0][0];
        let runEnd = uniqueCols[0][0];
        let runFirstLog = uniqueCols[0][1];
        let runLastLog = uniqueCols[0][1];

        const flushRun = () => {
          const startDate = days[runStart].dateKey;
          const endDate = days[runEnd].dateKey;
          rawSegments.push({
            key: `${sid}-${runStart}`,
            startCol: runStart,
            span: runEnd - runStart + 1,
            repLog: runLastLog,
            endDate,
            continuesPrev: Boolean(sMeta && sMeta.firstDate < startDate),
            continuesNext: Boolean(sMeta && sMeta.lastDate > endDate),
          });
        };

        for (let i = 1; i < uniqueCols.length; i++) {
          const [col, log] = uniqueCols[i];
          if (col === runEnd + 1) {
            runEnd = col;
            runLastLog = log;
          } else {
            flushRun();
            runStart = col;
            runEnd = col;
            runFirstLog = log;
            runLastLog = log;
          }
        }
        void runFirstLog;
        flushRun();
      });

      rawSegments.sort(
        (a, b) =>
          a.startCol - b.startCol ||
          b.span - a.span ||
          a.repLog.createdAt.localeCompare(b.repLog.createdAt)
      );

      // Pack into non-overlapping lanes
      const laneEndCol: number[] = [];
      const segments: WeekSegment[] = rawSegments.map((seg) => {
        let assignedLane = laneEndCol.findIndex((endCol) => endCol < seg.startCol);
        if (assignedLane === -1) {
          assignedLane = laneEndCol.length;
          laneEndCol.push(seg.startCol + seg.span - 1);
        } else {
          laneEndCol[assignedLane] = seg.startCol + seg.span - 1;
        }
        return { ...seg, lane: assignedLane };
      });

      result.push({ days, segments });
    }

    return result;
  }, [gridDays, workLogs, filterProjectId, seriesMetaMap]);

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

          <button
            type="button"
            onClick={() => setViewMode((prev) => (prev === 'calendar' ? 'list' : 'calendar'))}
            className="h-8 px-3 rounded-pill border border-cb-hairline bg-cb-surface-soft inline-flex items-center gap-1.5 text-xs font-semibold text-cb-ink hover:bg-cb-surface-strong transition-colors"
            title={viewMode === 'calendar' ? '주별 달력 형태(월 전체)로 전환' : '달력형으로 전환'}
          >
            {viewMode === 'calendar' ? (
              <TableProperties className="w-3.5 h-3.5 text-cb-primary" />
            ) : (
              <CalendarDays className="w-3.5 h-3.5 text-cb-primary" />
            )}
            <span>모드 변경</span>
            <span className="text-[11px] font-medium text-cb-muted">
              ({viewMode === 'calendar' ? '달력형' : '주별형'})
            </span>
          </button>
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

      {viewMode === 'calendar' ? (
        <>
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

          {/* Calendar Grid (6 week rows x 7 cols) */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto divide-y divide-cb-hairline-soft">
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className="relative flex-1 min-h-[124px] flex flex-col">
            {/* Background 7-column cells (clickable empty space + vertical borders) */}
            <div className="absolute inset-0 grid grid-cols-7 divide-x divide-cb-hairline-soft">
              {week.days.map(({ dateKey, isCurrentMonth }) => {
                const isSelected = dateKey === selectedDate;
                return (
                  <div
                    key={dateKey}
                    onClick={() => onSelectDateForDaily(dateKey)}
                    className={`cursor-pointer transition-colors ${
                      !isCurrentMonth
                        ? 'bg-cb-surface-soft/70'
                        : isSelected
                        ? 'bg-cb-primary/[0.03] ring-1 ring-inset ring-cb-primary/40'
                        : 'bg-cb-canvas hover:bg-cb-surface-soft/50'
                    }`}
                  />
                );
              })}
            </div>

            {/* Top Row: Date Numbers + Inline Simple Schedules */}
            <div className="relative z-[1] grid grid-cols-7 pointer-events-none">
              {week.days.map(({ dateKey, isCurrentMonth }) => {
                const dayNum = Number(dateKey.split('-')[2]);
                const dayOfWeek = parseDateKey(dateKey).getDay();
                const isToday = dateKey === todayKey;
                const daySchedules = schedulesByDate.get(dateKey) || [];
                const dayLogCount = logCountByDate.get(dateKey) || 0;
                const isAddingHere = addingDateKey === dateKey;

                return (
                  <div
                    key={dateKey}
                    onClick={() => onSelectDateForDaily(dateKey)}
                    className="group pointer-events-auto p-1.5 sm:p-2 pb-1 cursor-pointer"
                  >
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

                      {dayLogCount > 0 && (
                        <span
                          className="cb-mono-num inline-flex items-center rounded-pill bg-cb-surface-strong px-1.5 py-0.5 text-[10px] font-semibold text-cb-body"
                          title={`작성된 업무 ${dayLogCount}건`}
                        >
                          +{dayLogCount}
                        </span>
                      )}
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="space-y-1 min-h-[18px]"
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
                  </div>
                );
              })}
            </div>

            {/* Bottom Area: Continuous & Single Work Log Bars */}
            {week.segments.length > 0 && (
              <div className="relative z-[1] grid grid-cols-7 gap-y-1 px-1 pb-2 pointer-events-none">
                {week.segments.map((seg) => {
                  const proj = projectMap.get(seg.repLog.projectId);
                  const displayStatus = getDisplayStatus(seg.repLog);
                  const statusMeta = STATUS_META[displayStatus];
                  const isSeries = Boolean(seg.repLog.seriesId);
                  const radiusClass =
                    seg.continuesPrev && seg.continuesNext
                      ? 'rounded-none'
                      : seg.continuesPrev
                      ? 'rounded-r-xs rounded-l-none border-l-2'
                      : seg.continuesNext
                      ? 'rounded-l-xs rounded-r-none'
                      : 'rounded-xs';

                  return (
                    <div
                      key={seg.key}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDateForDaily(seg.endDate);
                      }}
                      style={{
                        gridColumn: `${seg.startCol + 1} / span ${seg.span}`,
                        gridRow: seg.lane + 1,
                        backgroundColor: proj?.color || '#EEF0F3',
                        borderColor: proj?.borderColor || '#DEE1E6',
                        color: proj?.textColor || '#0A0B0D',
                      }}
                      className={`pointer-events-auto mx-0.5 px-1.5 py-1 text-[11px] leading-tight border flex items-center justify-between gap-1.5 cursor-pointer transition-transform hover:translate-y-[-1px] ${radiusClass}`}
                      title={`[${proj?.name || '미분류'}] ${seg.repLog.title} (${statusMeta.label})`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {seg.continuesPrev && (
                          <span className="text-[10px] font-bold opacity-60 shrink-0" title="이전 주에서 이어짐">
                            ↳
                          </span>
                        )}
                        <span
                          className="h-1.5 w-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: statusMeta.dotColor }}
                        />
                        <span className="truncate">
                          <strong className="font-semibold">[{proj?.name || '미분류'}]</strong>{' '}
                          {seg.repLog.title}
                        </span>
                      </div>

                      {seg.continuesNext ? (
                        <ArrowRight
                          className="w-3 h-3 shrink-0 opacity-60"
                          aria-label="다음 날짜로 이어짐"
                        />
                      ) : isSeries ? (
                        <span
                          className="inline-flex items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-[10px] font-semibold shrink-0"
                          style={{
                            backgroundColor: statusMeta.bgColor,
                            color: statusMeta.textColor,
                          }}
                        >
                          {displayStatus === 'completed' && <Check className="w-2.5 h-2.5" />}
                          {statusMeta.label}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
        </>
      ) : (
        /* Month-wide List Table (WeeklyView layout for the entire month) */
        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-left min-w-[720px]">
            <thead className="sticky top-0 z-10 bg-cb-surface-soft border-b border-cb-hairline">
              <tr>
                <th className="w-44 py-2.5 px-4 text-xs font-semibold text-cb-body border-r border-cb-hairline">
                  날짜 / 단순 일정
                </th>
                <th className="w-48 py-2.5 px-4 text-xs font-semibold text-cb-body border-r border-cb-hairline">
                  프로젝트
                </th>
                <th className="py-2.5 px-4 text-xs font-semibold text-cb-body border-r border-cb-hairline">
                  업무 제목 및 세부 내용 (전체)
                </th>
                <th className="w-28 py-2.5 px-4 text-xs font-semibold text-cb-body text-center">
                  진행 상태
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cb-hairline">
              {monthDays.map((dateKey) => {
                const d = parseDateKey(dateKey);
                const mmdd = `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
                const dow = getDayOfWeekLabel(dateKey);
                const weekend = isWeekend(dateKey);
                const isToday = dateKey === todayKey;
                const isSelected = dateKey === selectedDate;

                const daySchedules = schedulesByDate.get(dateKey) || [];
                const dayLogs = workLogs.filter((l) => {
                  if (l.date !== dateKey) return false;
                  if (filterProjectId !== 'all' && l.projectId !== filterProjectId) return false;
                  return true;
                });

                const projectGroups: { projectId: string; logs: WorkLog[] }[] = [];
                dayLogs.forEach((log) => {
                  const existing = projectGroups.find((g) => g.projectId === log.projectId);
                  if (existing) {
                    existing.logs.push(log);
                  } else {
                    projectGroups.push({ projectId: log.projectId, logs: [log] });
                  }
                });

                const totalDayRows = dayLogs.length;

                if (projectGroups.length === 0) {
                  return (
                    <tr
                      key={dateKey}
                      onClick={() => onSelectDateForDaily(dateKey)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-cb-primary/[0.03]'
                          : weekend
                          ? 'bg-cb-surface-soft/50 hover:bg-cb-surface-soft'
                          : 'hover:bg-cb-surface-soft/50'
                      }`}
                    >
                      <td className="align-top p-3.5 border-r border-cb-hairline">
                        <div className="flex items-center gap-2">
                          <span
                            className={`cb-mono-num text-sm font-semibold ${
                              isToday ? 'text-cb-primary' : weekend ? 'text-cb-muted' : 'text-cb-ink'
                            }`}
                          >
                            {mmdd}
                          </span>
                          <span
                            className={`text-xs font-semibold px-1.5 py-0.5 rounded-pill ${
                              isToday
                                ? 'bg-cb-primary text-white'
                                : d.getDay() === 0
                                ? 'text-cb-down bg-cb-down/10'
                                : d.getDay() === 6
                                ? 'text-cb-primary bg-cb-primary/10'
                                : 'text-cb-body bg-cb-surface-strong'
                            }`}
                          >
                            {dow}
                          </span>
                        </div>
                        {daySchedules.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {daySchedules.map((sch) => (
                              <span
                                key={sch.id}
                                className="inline-block rounded-xs bg-cb-surface-strong px-1.5 py-0.5 text-[11px] font-medium text-cb-ink"
                              >
                                {sch.title}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td colSpan={3} className="p-3.5 text-xs text-cb-muted">
                        <div className="flex items-center justify-between">
                          <span>작성된 업무 일지가 없습니다.</span>
                          <span className="inline-flex items-center gap-1 text-cb-primary font-semibold">
                            <Plus className="w-3.5 h-3.5" />
                            일지 작성
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return projectGroups.flatMap((group, groupIdx) => {
                  const proj = projectMap.get(group.projectId);
                  return group.logs.map((log, logIdx) => {
                    const meta = STATUS_META[log.status];
                    return (
                      <tr
                        key={log.id}
                        onClick={() => onSelectDateForDaily(dateKey)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-cb-primary/[0.02]' : 'hover:bg-cb-surface-soft/40'
                        }`}
                      >
                        {groupIdx === 0 && logIdx === 0 && (
                          <td
                            rowSpan={totalDayRows}
                            className={`align-top p-3.5 border-r border-cb-hairline ${
                              weekend ? 'bg-cb-surface-soft/50' : 'bg-cb-canvas'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`cb-mono-num text-sm font-semibold ${
                                  isToday ? 'text-cb-primary' : weekend ? 'text-cb-muted' : 'text-cb-ink'
                                }`}
                              >
                                {mmdd}
                              </span>
                              <span
                                className={`text-xs font-semibold px-1.5 py-0.5 rounded-pill ${
                                  isToday
                                    ? 'bg-cb-primary text-white'
                                    : d.getDay() === 0
                                    ? 'text-cb-down bg-cb-down/10'
                                    : d.getDay() === 6
                                    ? 'text-cb-primary bg-cb-primary/10'
                                    : 'text-cb-body bg-cb-surface-strong'
                                }`}
                              >
                                {dow}
                              </span>
                            </div>
                            {daySchedules.length > 0 && (
                              <div className="mt-2.5 flex flex-wrap gap-1">
                                {daySchedules.map((sch) => (
                                  <span
                                    key={sch.id}
                                    className="inline-block rounded-xs bg-cb-surface-strong px-1.5 py-0.5 text-[11px] font-medium text-cb-ink"
                                  >
                                    {sch.title}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                        )}

                        {logIdx === 0 && (
                          <td
                            rowSpan={group.logs.length}
                            className="align-top p-3.5 border-r border-cb-hairline"
                            style={{ backgroundColor: proj?.color || '#F7F7F7' }}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: proj?.dotColor || '#7C828A' }}
                              />
                              <span className="text-xs font-semibold text-cb-ink break-words">
                                {proj?.name || '미분류 프로젝트'}
                              </span>
                            </div>
                          </td>
                        )}

                        <td
                          className="align-top p-3.5 border-r border-cb-hairline"
                          style={{ backgroundColor: proj?.color ? `${proj.color}66` : undefined }}
                        >
                          <div className="text-sm font-semibold text-cb-ink mb-1">{log.title}</div>
                          {log.content && (
                            <div className="text-xs text-cb-body whitespace-pre-wrap leading-relaxed">
                              {log.content}
                            </div>
                          )}
                        </td>

                        <td
                          className="align-top p-3.5 text-center"
                          style={{ backgroundColor: proj?.color ? `${proj.color}40` : undefined }}
                        >
                          <div className="flex justify-center">
                            <span
                              className="inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[11px] font-semibold"
                              style={{
                                backgroundColor: meta.bgColor,
                                color: meta.textColor,
                              }}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: meta.dotColor }}
                              />
                              {meta.label}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  });
                });
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
