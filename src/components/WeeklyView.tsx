import React, { useMemo, useState } from 'react';
import { Project, ScheduleItem, WorkLog } from '../types';
import {
  addDays,
  getDayOfWeekLabel,
  getTodayKey,
  getWeekDaysMondayStart,
  isWeekend,
  parseDateKey,
} from '../utils/date';
import { STATUS_META } from '../constants/palette';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';

interface WeeklyViewProps {
  selectedDate: string;
  projects: Project[];
  schedules: ScheduleItem[];
  workLogs: WorkLog[];
  onSelectDateForDaily: (dateKey: string) => void;
}

export const WeeklyView: React.FC<WeeklyViewProps> = ({
  selectedDate,
  projects,
  schedules,
  workLogs,
  onSelectDateForDaily,
}) => {
  const [anchorDate, setAnchorDate] = useState(selectedDate);
  const [filterProjectId, setFilterProjectId] = useState<string>('all');

  const todayKey = getTodayKey();
  const weekDays = useMemo(() => getWeekDaysMondayStart(anchorDate), [anchorDate]);

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const weekStart = weekDays[0];
  const weekEnd = weekDays[6];

  const weekLogsCount = useMemo(
    () => workLogs.filter((l) => l.date >= weekStart && l.date <= weekEnd).length,
    [workLogs, weekStart, weekEnd]
  );

  return (
    <div className="flex flex-col h-full min-h-0 bg-cb-canvas">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-cb-hairline flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-lg sm:text-xl font-normal tracking-tight text-cb-ink cb-mono-num">
            {weekStart.replace(/-/g, '.')} — {weekEnd.replace(/-/g, '.')}
          </h1>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setAnchorDate(addDays(anchorDate, -7))}
              className="h-8 w-8 rounded-full border border-cb-hairline flex items-center justify-center text-cb-body hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
              title="이전 주"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(todayKey)}
              className="h-8 px-3 rounded-pill border border-cb-hairline text-xs font-semibold text-cb-ink hover:bg-cb-surface-strong transition-colors"
            >
              이번 주
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(addDays(anchorDate, 7))}
              className="h-8 w-8 rounded-full border border-cb-hairline flex items-center justify-center text-cb-body hover:bg-cb-surface-strong hover:text-cb-ink transition-colors"
              title="다음 주"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs text-cb-muted">
            주간 업무 <strong className="cb-mono-num text-cb-ink">{weekLogsCount}</strong>건
          </span>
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

      {/* Horizontal Matrix: Mon-Sun as Vertical Rows, Project Sub-rows & Full Content */}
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
            {weekDays.map((dateKey) => {
              const d = parseDateKey(dateKey);
              const mmdd = `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
              const dow = getDayOfWeekLabel(dateKey);
              const weekend = isWeekend(dateKey);
              const isToday = dateKey === todayKey;
              const isSelected = dateKey === selectedDate;

              const daySchedules = schedules.filter((s) => s.date === dateKey);
              const dayLogs = workLogs.filter((l) => {
                if (l.date !== dateKey) return false;
                if (filterProjectId !== 'all' && l.projectId !== filterProjectId) return false;
                return true;
              });

              // Group logs by projectId preserving order of appearance
              const projectGroups: { projectId: string; logs: WorkLog[] }[] = [];
              dayLogs.forEach((log) => {
                const existing = projectGroups.find((g) => g.projectId === log.projectId);
                if (existing) {
                  existing.logs.push(log);
                } else {
                  projectGroups.push({ projectId: log.projectId, logs: [log] });
                }
              });

              // Flatten into sub-rows per project (or 1 empty row if no logs)
              const totalSubRows = Math.max(1, projectGroups.length);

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
                      <div className="flex items-center justify-between gap-2">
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

              return projectGroups.map((group, groupIdx) => {
                const proj = projectMap.get(group.projectId);
                return (
                  <tr
                    key={`${dateKey}-${group.projectId}`}
                    onClick={() => onSelectDateForDaily(dateKey)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-cb-primary/[0.02]' : 'hover:bg-cb-surface-soft/40'
                    }`}
                  >
                    {/* Date + Simple Schedules cell (spanned across all project sub-rows for this day) */}
                    {groupIdx === 0 && (
                      <td
                        rowSpan={totalSubRows}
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

                    {/* Project Sub-row Column with Pastel Background */}
                    <td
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

                    {/* Full Title + Full Content (No Truncation) */}
                    <td
                      className="align-top p-3.5 border-r border-cb-hairline"
                      style={{ backgroundColor: proj?.color ? `${proj.color}66` : undefined }}
                    >
                      <div className="space-y-3">
                        {group.logs.map((log, logIdx) => (
                          <div
                            key={log.id}
                            className={logIdx > 0 ? 'pt-3 border-t border-cb-hairline/70' : ''}
                          >
                            <div className="text-sm font-semibold text-cb-ink mb-1">{log.title}</div>
                            {log.content && (
                              <div className="text-xs text-cb-body whitespace-pre-wrap leading-relaxed">
                                {log.content}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>

                    {/* Status Column */}
                    <td
                      className="align-top p-3.5 text-center"
                      style={{ backgroundColor: proj?.color ? `${proj.color}40` : undefined }}
                    >
                      <div className="space-y-3">
                        {group.logs.map((log) => {
                          const meta = STATUS_META[log.status];
                          return (
                            <div key={log.id} className="flex justify-center">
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
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
