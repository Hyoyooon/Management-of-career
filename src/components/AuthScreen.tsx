import React, { useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase/config';
import { Calendar, Columns2, Layers, AlertCircle, ArrowRight } from 'lucide-react';

interface AuthScreenProps {
  onEnterDemo: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onEnterDemo }) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      setError('Firebase 설정이 완료되지 않았습니다. .env 또는 src/firebase/config.ts를 확인해 주세요.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '인증 중 오류가 발생했습니다.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!auth || !googleProvider) {
      setError('Firebase 설정이 완료되지 않았습니다.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google 로그인 중 오류가 발생했습니다.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-cb-canvas flex flex-col lg:flex-row">
      {/* Left: Dark Editorial Hero Band (#0a0b0d) per DESIGN-coinbase.md */}
      <div className="lg:w-1/2 bg-cb-surface-dark text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 mb-12">
            <span className="h-3 w-3 rounded-full bg-cb-primary inline-block" />
            <span className="text-lg font-semibold tracking-tight">WorkLog</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-normal tracking-tight leading-[1.08] mb-6">
            매일의 업무 흐름을
            <br />
            한눈에 연결하세요.
          </h1>
          <p className="text-base text-[#a8acb3] max-w-md leading-relaxed">
            단순 일정부터 프로젝트별 업무 일지까지. 월간·주간·일간 뷰와 크롬 스타일 분할 화면으로
            업무의 연속성을 끊김 없이 기록하고 추적합니다.
          </p>
        </div>

        {/* Product UI Mockup Cards inside Dark Hero */}
        <div className="mt-12 space-y-4">
          <div className="rounded-xl bg-cb-surface-dark-elevated p-6 border border-white/10">
            <div className="flex items-center justify-between mb-4">
              <span className="inline-flex items-center gap-2 rounded-pill bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white">
                <Layers className="w-3.5 h-3.5 text-cb-primary" />
                PROJECT CONTINUITY
              </span>
              <span className="cb-mono-num text-xs text-[#a8acb3]">MON — SUN MATRIX</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg bg-white/5 p-3.5 border border-white/10">
                <div className="flex items-center gap-2 mb-1.5">
                  <Calendar className="w-4 h-4 text-cb-primary" />
                  <span className="text-sm font-semibold">월·주·일 통합 뷰</span>
                </div>
                <p className="text-xs text-[#a8acb3] leading-relaxed">
                  프로젝트 고유 파스텔 컬러로 월간·주간·일간 일지를 직관적으로 연결합니다.
                </p>
              </div>
              <div className="rounded-lg bg-white/5 p-3.5 border border-white/10">
                <div className="flex items-center gap-2 mb-1.5">
                  <Columns2 className="w-4 h-4 text-cb-up" />
                  <span className="text-sm font-semibold">크롬 스타일 분할 화면</span>
                </div>
                <p className="text-xs text-[#a8acb3] leading-relaxed">
                  월별 달력과 일별 에디터를 좌우로 동시에 열어두고 즉시 작성하세요.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Clean White Sign-In Surface */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-cb-canvas">
        <div className="w-full max-w-[420px]">
          <div className="mb-8">
            <h2 className="text-3xl font-normal tracking-tight text-cb-ink mb-2">
              {mode === 'login' ? 'WorkLog 로그인' : '새 계정 만들기'}
            </h2>
            <p className="text-sm text-cb-body">
              개인 업무 일지는 Firebase 계정별로 안전하게 격리되어 저장됩니다.
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="mb-6 rounded-lg border border-cb-hairline bg-cb-surface-soft p-4">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-cb-primary shrink-0 mt-0.5" />
                <div className="text-xs text-cb-body leading-relaxed">
                  <p className="font-semibold text-cb-ink mb-1">Firebase 키가 아직 입력되지 않았습니다</p>
                  <p>
                    <code className="bg-cb-surface-strong px-1.5 py-0.5 rounded text-cb-ink">.env</code>{' '}
                    파일에 Firebase 설정을 입력하면 실시간 클라우드 동기화가 활성화됩니다. 그 전에도
                    아래 데모 모드로 모든 기능을 바로 사용해 볼 수 있습니다.
                  </p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-md border border-cb-down/30 bg-cb-down/5 px-4 py-3 text-sm text-cb-down">
              {error}
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-cb-ink mb-1.5">이메일</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="cb-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cb-ink mb-1.5">비밀번호</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6자 이상 입력"
                className="cb-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !isFirebaseConfigured}
              className="cb-btn-primary w-full h-12 text-base"
            >
              {loading ? '처리 중...' : mode === 'login' ? '이메일로 로그인' : '회원가입'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-cb-hairline" />
            <span className="text-xs text-cb-muted">또는</span>
            <div className="h-px flex-1 bg-cb-hairline" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading || !isFirebaseConfigured}
            className="cb-btn-secondary w-full h-12 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Google 계정으로 계속하기
          </button>

          <div className="mt-5 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError(null);
              }}
              className="font-semibold text-cb-primary hover:underline"
            >
              {mode === 'login' ? '계정이 없으신가요? 회원가입' : '이미 계정이 있나요? 로그인'}
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-cb-hairline">
            <button
              type="button"
              onClick={onEnterDemo}
              className="w-full flex items-center justify-between rounded-xl border border-cb-hairline bg-cb-surface-soft px-5 py-3.5 text-left transition-all hover:border-cb-primary hover:shadow-cb-soft"
            >
              <div>
                <div className="text-sm font-semibold text-cb-ink">로컬 데모 모드로 바로 체험하기</div>
                <div className="text-xs text-cb-muted mt-0.5">
                  Firebase 연동 전에도 브라우저에 저장하며 모든 뷰를 테스트할 수 있습니다.
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-cb-primary shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
