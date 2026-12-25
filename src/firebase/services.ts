import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './config';
import { FIRESTORE_COLLECTIONS } from './schema';
import { Project, ScheduleItem, WorkLog, WorkStatus } from '../types';
import { PASTEL_PALETTE } from '../constants/palette';
import { addDays, getTodayKey, getWeekDaysMondayStart } from '../utils/date';

const DEMO_STORAGE_KEY = 'worklog_demo_data_v1';

interface DemoStore {
  projects: Project[];
  schedules: ScheduleItem[];
  work_logs: WorkLog[];
}

type Listener = () => void;
const demoListeners = new Set<Listener>();

function notifyDemoListeners() {
  demoListeners.forEach((fn) => fn());
}

function createInitialDemoData(): DemoStore {
  const today = getTodayKey();
  const weekDays = getWeekDaysMondayStart(today);
  const mon = weekDays[0];
  const tue = weekDays[1];
  const wed = weekDays[2];
  const now = new Date().toISOString();

  const p1: Project = {
    id: 'demo-proj-1',
    userId: 'demo-user',
    name: '차세대 결제 API 고도화',
    color: PASTEL_PALETTE[0].bg,
    borderColor: PASTEL_PALETTE[0].border,
    dotColor: PASTEL_PALETTE[0].dot,
    textColor: PASTEL_PALETTE[0].text,
    description: '정산/결제 게이트웨이 리팩토링 및 성능 개선',
    createdAt: now,
    updatedAt: now,
  };

  const p2: Project = {
    id: 'demo-proj-2',
    userId: 'demo-user',
    name: '어드민 대시보드 리뉴얼',
    color: PASTEL_PALETTE[1].bg,
    borderColor: PASTEL_PALETTE[1].border,
    dotColor: PASTEL_PALETTE[1].dot,
    textColor: PASTEL_PALETTE[1].text,
    description: '디자인 시스템 적용 및 운영자 통계 화면 개편',
    createdAt: now,
    updatedAt: now,
  };

  const p3: Project = {
    id: 'demo-proj-3',
    userId: 'demo-user',
    name: '사내 보안 점검 대응',
    color: PASTEL_PALETTE[2].bg,
    borderColor: PASTEL_PALETTE[2].border,
    dotColor: PASTEL_PALETTE[2].dot,
    textColor: PASTEL_PALETTE[2].text,
    description: 'Q4 취약점 점검 및 권한 정책 정비',
    createdAt: now,
    updatedAt: now,
  };

  return {
    projects: [p1, p2, p3],
    schedules: [
      { id: 'demo-sch-1', userId: 'demo-user', date: mon, title: '주간 스프린트 미팅', createdAt: now, updatedAt: now },
      { id: 'demo-sch-2', userId: 'demo-user', date: wed, title: '팀 회식 (18:30)', createdAt: now, updatedAt: now },
      { id: 'demo-sch-3', userId: 'demo-user', date: addDays(today, 2), title: '반차 (오후)', createdAt: now, updatedAt: now },
    ],
    work_logs: [
      {
        id: 'demo-log-1',
        userId: 'demo-user',
        date: mon,
        projectId: p1.id,
        title: '결제 승인 타임아웃 재시도 로직 설계',
        content: '- PG사 응답 지연(3s 초과) 시 지수 백오프 적용\n- 멱등키(Idempotency-Key) 검증 미들웨어 초안 작성\n- QA 시나리오 5건 정리',
        status: 'completed',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'demo-log-2',
        userId: 'demo-user',
        date: mon,
        projectId: p2.id,
        title: '정산 내역 테이블 필터 UI 구현',
        content: '- 기간/상태별 필터 피드 연동\n- CSV 내보내기 버튼 상태 처리',
        status: 'completed',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'demo-log-3',
        userId: 'demo-user',
        date: tue,
        projectId: p1.id,
        title: '멱등키 검증 단위 테스트 및 스테이징 배포',
        content: '- 동시성 중복 결제 차단 테스트 통과\n- 스테이징 환경 모니터링 대시보드 확인',
        status: 'in_progress',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'demo-log-4',
        userId: 'demo-user',
        date: today,
        projectId: p3.id,
        title: 'Firestore 보안 규칙 및 세션 만료 정책 점검',
        content: '- 사용자별 uid 격리 규칙 리뷰\n- 관리자 권한 토큰 만료 시간 1시간으로 조정',
        status: 'in_progress',
        createdAt: now,
        updatedAt: now,
      },
    ],
  };
}

function readDemoStore(): DemoStore {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoStore;
    }
  } catch {
    // ignore parse error
  }
  const initial = createInitialDemoData();
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function writeDemoStore(store: DemoStore) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  notifyDemoListeners();
}

function makeDemoId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================================
// Subscriptions
// ============================================================================

export function subscribeProjects(
  userId: string,
  isDemo: boolean,
  onData: (items: Project[]) => void
): Unsubscribe {
  if (isDemo || !db) {
    const emit = () => {
      const data = readDemoStore().projects.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      onData(data);
    };
    emit();
    demoListeners.add(emit);
    return () => demoListeners.delete(emit);
  }

  const q = query(collection(db, FIRESTORE_COLLECTIONS.PROJECTS), where('userId', '==', userId));
  return onSnapshot(q, (snap) => {
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Project, 'id'>) }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    onData(items);
  });
}

export function subscribeSchedules(
  userId: string,
  isDemo: boolean,
  onData: (items: ScheduleItem[]) => void
): Unsubscribe {
  if (isDemo || !db) {
    const emit = () => {
      const data = readDemoStore().schedules.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      onData(data);
    };
    emit();
    demoListeners.add(emit);
    return () => demoListeners.delete(emit);
  }

  const q = query(collection(db, FIRESTORE_COLLECTIONS.SCHEDULES), where('userId', '==', userId));
  return onSnapshot(q, (snap) => {
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ScheduleItem, 'id'>) }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    onData(items);
  });
}

export function subscribeWorkLogs(
  userId: string,
  isDemo: boolean,
  onData: (items: WorkLog[]) => void
): Unsubscribe {
  if (isDemo || !db) {
    const emit = () => {
      const data = readDemoStore().work_logs.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      onData(data);
    };
    emit();
    demoListeners.add(emit);
    return () => demoListeners.delete(emit);
  }

  const q = query(collection(db, FIRESTORE_COLLECTIONS.WORK_LOGS), where('userId', '==', userId));
  return onSnapshot(q, (snap) => {
    const items = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<WorkLog, 'id'>) }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    onData(items);
  });
}

// ============================================================================
// CRUD Operations
// ============================================================================

export async function createProject(
  userId: string,
  isDemo: boolean,
  payload: Pick<Project, 'name' | 'color' | 'borderColor' | 'dotColor' | 'textColor' | 'description'>
): Promise<string> {
  const now = new Date().toISOString();
  const docData = {
    userId,
    name: payload.name.trim(),
    color: payload.color,
    borderColor: payload.borderColor,
    dotColor: payload.dotColor,
    textColor: payload.textColor,
    description: payload.description?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };

  if (isDemo || !db) {
    const store = readDemoStore();
    const id = makeDemoId('demo-proj');
    store.projects.push({ id, ...docData });
    writeDemoStore(store);
    return id;
  }

  const ref = await addDoc(collection(db, FIRESTORE_COLLECTIONS.PROJECTS), docData);
  return ref.id;
}

export async function updateProject(
  isDemo: boolean,
  projectId: string,
  payload: Partial<Pick<Project, 'name' | 'color' | 'borderColor' | 'dotColor' | 'textColor' | 'description'>>
): Promise<void> {
  const now = new Date().toISOString();
  if (isDemo || !db) {
    const store = readDemoStore();
    store.projects = store.projects.map((p) =>
      p.id === projectId ? { ...p, ...payload, updatedAt: now } : p
    );
    writeDemoStore(store);
    return;
  }

  await updateDoc(doc(db, FIRESTORE_COLLECTIONS.PROJECTS, projectId), {
    ...payload,
    updatedAt: now,
  });
}

export async function deleteProject(isDemo: boolean, projectId: string): Promise<void> {
  if (isDemo || !db) {
    const store = readDemoStore();
    store.projects = store.projects.filter((p) => p.id !== projectId);
    writeDemoStore(store);
    return;
  }

  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.PROJECTS, projectId));
}

export async function createSchedule(
  userId: string,
  isDemo: boolean,
  date: string,
  title: string
): Promise<string> {
  const now = new Date().toISOString();
  const docData = {
    userId,
    date,
    title: title.trim(),
    createdAt: now,
    updatedAt: now,
  };

  if (isDemo || !db) {
    const store = readDemoStore();
    const id = makeDemoId('demo-sch');
    store.schedules.push({ id, ...docData });
    writeDemoStore(store);
    return id;
  }

  const ref = await addDoc(collection(db, FIRESTORE_COLLECTIONS.SCHEDULES), docData);
  return ref.id;
}

export async function updateSchedule(
  isDemo: boolean,
  scheduleId: string,
  title: string
): Promise<void> {
  const now = new Date().toISOString();
  if (isDemo || !db) {
    const store = readDemoStore();
    store.schedules = store.schedules.map((s) =>
      s.id === scheduleId ? { ...s, title: title.trim(), updatedAt: now } : s
    );
    writeDemoStore(store);
    return;
  }

  await updateDoc(doc(db, FIRESTORE_COLLECTIONS.SCHEDULES, scheduleId), {
    title: title.trim(),
    updatedAt: now,
  });
}

export async function deleteSchedule(isDemo: boolean, scheduleId: string): Promise<void> {
  if (isDemo || !db) {
    const store = readDemoStore();
    store.schedules = store.schedules.filter((s) => s.id !== scheduleId);
    writeDemoStore(store);
    return;
  }

  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.SCHEDULES, scheduleId));
}

export async function createWorkLog(
  userId: string,
  isDemo: boolean,
  payload: {
    date: string;
    projectId: string;
    title: string;
    content: string;
    status: WorkStatus;
    seriesId?: string;
  }
): Promise<string> {
  const now = new Date().toISOString();
  const docData: Omit<WorkLog, 'id'> = {
    userId,
    date: payload.date,
    projectId: payload.projectId,
    title: payload.title.trim(),
    content: payload.content,
    status: payload.status,
    ...(payload.seriesId ? { seriesId: payload.seriesId } : {}),
    createdAt: now,
    updatedAt: now,
  };

  if (isDemo || !db) {
    const store = readDemoStore();
    const id = makeDemoId('demo-log');
    store.work_logs.push({ id, ...docData });
    writeDemoStore(store);
    return id;
  }

  const ref = await addDoc(collection(db, FIRESTORE_COLLECTIONS.WORK_LOGS), docData);
  return ref.id;
}

export async function updateWorkLog(
  isDemo: boolean,
  logId: string,
  payload: Partial<Pick<WorkLog, 'date' | 'projectId' | 'title' | 'content' | 'status' | 'seriesId'>>
): Promise<void> {
  const now = new Date().toISOString();
  if (isDemo || !db) {
    const store = readDemoStore();
    store.work_logs = store.work_logs.map((l) =>
      l.id === logId ? { ...l, ...payload, updatedAt: now } : l
    );
    writeDemoStore(store);
    return;
  }

  await updateDoc(doc(db, FIRESTORE_COLLECTIONS.WORK_LOGS, logId), {
    ...payload,
    updatedAt: now,
  });
}

export async function deleteWorkLog(isDemo: boolean, logId: string): Promise<void> {
  if (isDemo || !db) {
    const store = readDemoStore();
    store.work_logs = store.work_logs.filter((l) => l.id !== logId);
    writeDemoStore(store);
    return;
  }

  await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.WORK_LOGS, logId));
}
