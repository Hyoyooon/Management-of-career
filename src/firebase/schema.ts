/**
 * Firestore 컬렉션 스키마 정의
 *
 * 1. `projects` (프로젝트 마스터)
 *    - userId: string          (소유자 UID)
 *    - name: string            (프로젝트명)
 *    - color: string           (파스텔 배경색 HEX, 예: #E8F1FF)
 *    - borderColor: string     (테두리 HEX)
 *    - dotColor: string        (포인트 도트 HEX)
 *    - textColor: string       (텍스트 HEX)
 *    - description?: string    (프로젝트 설명)
 *    - createdAt: string       (ISO 8601)
 *    - updatedAt: string       (ISO 8601)
 *
 * 2. `schedules` (단순 일정: 입사, 회식, 연차 등)
 *    - userId: string          (소유자 UID)
 *    - date: string            (YYYY-MM-DD)
 *    - title: string           (일정 텍스트)
 *    - createdAt: string       (ISO 8601)
 *    - updatedAt: string       (ISO 8601)
 *
 * 3. `work_logs` (매일 업무 일지)
 *    - userId: string          (소유자 UID)
 *    - date: string            (YYYY-MM-DD)
 *    - projectId: string       (projects 문서 ID)
 *    - title: string           (한 줄 요약 제목)
 *    - content: string         (세부 내용 - 줄바꿈 및 리스트 지원)
 *    - status: 'in_progress' | 'completed' | 'on_hold'
 *    - createdAt: string       (ISO 8601)
 *    - updatedAt: string       (ISO 8601)
 */

export const FIRESTORE_COLLECTIONS = {
  PROJECTS: 'projects',
  SCHEDULES: 'schedules',
  WORK_LOGS: 'work_logs',
} as const;
