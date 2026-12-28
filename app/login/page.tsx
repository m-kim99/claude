'use client';

import { FormEvent, useState } from 'react';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || !password) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        window.location.href = '/';
        return;
      }
      setError(res.status === 401 ? '비밀번호가 올바르지 않습니다' : `로그인 실패 (${res.status})`);
    } catch {
      setError('로그인 실패 (네트워크 오류)');
    }
    setLoading(false);
  };

  return (
    <div
      className="flex flex-col items-center justify-center h-screen px-4"
      style={{ height: '100dvh', backgroundColor: '#FCFAF8' }}
    >
      <form onSubmit={handleSubmit} className="w-full max-w-xs flex flex-col gap-3">
        <h1 className="font-semibold text-gray-800 text-base">Chat</h1>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="비밀번호"
          aria-label="비밀번호"
          autoComplete="current-password"
          autoFocus
          className="bg-white rounded-xl px-3 py-2.5 text-base text-gray-800 border border-gray-200 focus:outline-none focus:border-gray-400"
        />
        <button
          type="submit"
          disabled={loading || !password}
          className="rounded-xl px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          style={{ backgroundColor: '#b8a68e' }}
        >
          {loading ? '확인 중...' : '로그인'}
        </button>
        {error && (
          <p role="alert" className="text-xs text-red-500 px-1">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
