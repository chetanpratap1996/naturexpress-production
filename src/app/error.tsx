'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    // Log to console in dev; swap for Sentry/PostHog in prod
    console.error('[NatureXpress Error]', error);
  }, [error]);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f8faff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: "'Inter','DM Sans',system-ui,sans-serif",
      }}
    >
      <div
        style={{
          background: '#fff',
          border: '1px solid #fecaca',
          borderRadius: 20,
          padding: '40px 36px',
          maxWidth: 480,
          width: '100%',
          textAlign: 'center',
          animation: 'nx-shake 0.45s ease',
          boxShadow: '0 4px 32px rgba(239,68,68,0.08)',
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: 64,
            height: 64,
            background: '#fef2f2',
            borderRadius: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}
        >
          <svg
            width="28"
            height="28"
            fill="none"
            viewBox="0 0 24 24"
            stroke="#ef4444"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>

        {/* Heading */}
        <h1
          style={{
            fontSize: 20,
            fontWeight: 800,
            color: '#0f172a',
            margin: '0 0 8px',
            letterSpacing: '-0.02em',
          }}
        >
          Something went wrong
        </h1>
        <p
          style={{
            fontSize: 14,
            color: '#64748b',
            margin: '0 0 6px',
            lineHeight: 1.6,
          }}
        >
          An unexpected error occurred. Your data is safe — this is likely a
          temporary network or server issue.
        </p>

        {/* Error message (dev-friendly) */}
        {error?.message && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 10,
              padding: '10px 14px',
              margin: '14px 0 0',
              textAlign: 'left',
            }}
          >
            <p
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#b91c1c',
                margin: '0 0 3px',
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
              }}
            >
              Error detail
            </p>
            <p
              style={{
                fontSize: 12,
                color: '#7f1d1d',
                margin: 0,
                fontFamily: 'monospace',
                wordBreak: 'break-word',
                lineHeight: 1.5,
              }}
            >
              {error.message}
            </p>
          </div>
        )}

        {/* Actions */}
        <div
          style={{
            display: 'flex',
            gap: 10,
            marginTop: 24,
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <button
            onClick={() => reset()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '11px 22px',
              background: 'linear-gradient(135deg,#1a56db,#3b82f6)',
              color: '#fff',
              border: 'none',
              borderRadius: 11,
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'inherit',
              boxShadow: '0 3px 14px rgba(26,86,219,0.35)',
              transition: 'transform 0.15s',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform =
                'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = '';
            }}
          >
            <svg
              width="14"
              height="14"
              fill="none"
              viewBox="0 0 24 24"
              stroke="#fff"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            Try again
          </button>

          <button
            onClick={() => router.push('/dashboard')}
            style={{
              padding: '11px 20px',
              background: '#f8fafc',
              border: '1.5px solid #e2e8f0',
              borderRadius: 11,
              fontSize: 14,
              fontWeight: 600,
              color: '#374151',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Go to dashboard
          </button>
        </div>

        {/* Support link */}
        <p
          style={{
            fontSize: 12,
            color: '#94a3b8',
            margin: '18px 0 0',
            lineHeight: 1.6,
          }}
        >
          If this keeps happening, email us at{' '}
          <a
            href="mailto:support@naturexpress.in"
            style={{ color: '#1a56db', textDecoration: 'none', fontWeight: 600 }}
          >
            support@naturexpress.in
          </a>
        </p>

        {/* Digest (for support tracing) */}
        {error?.digest && (
          <p
            style={{
              fontSize: 10,
              color: '#cbd5e1',
              margin: '8px 0 0',
              fontFamily: 'monospace',
            }}
          >
            Error ID: {error.digest}
          </p>
        )}
      </div>

      <style>{`
        @keyframes nx-shake {
          0%,100% { transform: translateX(0); }
          15%      { transform: translateX(-6px); }
          30%      { transform: translateX(5px); }
          45%      { transform: translateX(-4px); }
          60%      { transform: translateX(3px); }
          75%      { transform: translateX(-2px); }
        }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
