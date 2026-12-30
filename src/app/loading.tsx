export default function GlobalLoading() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        background: '#f8faff',
        fontFamily: "'Inter','DM Sans',system-ui,sans-serif",
      }}
    >
      {/* ── Sidebar skeleton (desktop) ─────────────────────────────────────── */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 220,
          height: '100dvh',
          background: '#fff',
          borderRight: '1px solid #e2e8f0',
          padding: '20px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          zIndex: 20,
        }}
      >
        {/* Logo */}
        <div
          style={{
            height: 36,
            borderRadius: 10,
            background: '#f1f5f9',
            marginBottom: 16,
            animation: 'nx-shimmer 1.6s infinite',
          }}
        />
        {/* Nav items */}
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            style={{
              height: 38,
              borderRadius: 9,
              background: i === 1 ? '#eff6ff' : '#f8fafc',
              animation: 'nx-shimmer 1.6s infinite',
              animationDelay: `${i * 0.08}s`,
            }}
          />
        ))}
        {/* Spacer */}
        <div style={{ flex: 1 }} />
        {/* User profile at bottom */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: '#f1f5f9',
              flexShrink: 0,
              animation: 'nx-shimmer 1.6s infinite',
            }}
          />
          <div style={{ flex: 1 }}>
            <div
              style={{
                height: 11,
                borderRadius: 6,
                background: '#f1f5f9',
                marginBottom: 5,
                animation: 'nx-shimmer 1.6s infinite',
              }}
            />
            <div
              style={{
                height: 9,
                borderRadius: 5,
                background: '#f8fafc',
                width: '70%',
                animation: 'nx-shimmer 1.6s infinite',
              }}
            />
          </div>
        </div>
      </div>

      {/* ── Main content area ───────────────────────────────────────────────── */}
      <div
        style={{
          paddingLeft: 220,
          padding: '28px 32px 28px 252px',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        {/* Page title */}
        <div
          style={{
            height: 28,
            borderRadius: 8,
            background: '#e2e8f0',
            width: 220,
            animation: 'nx-shimmer 1.6s infinite',
          }}
        />

        {/* KPI cards row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 14,
          }}
        >
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{
                height: 88,
                borderRadius: 14,
                background: '#fff',
                border: '1px solid #e2e8f0',
                animation: 'nx-shimmer 1.6s infinite',
                animationDelay: `${i * 0.1}s`,
              }}
            />
          ))}
        </div>

        {/* Two-column content area */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16 }}>
          {/* Main card */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 16,
              overflow: 'hidden',
            }}
          >
            {/* Card header */}
            <div
              style={{
                height: 52,
                borderBottom: '1px solid #f1f5f9',
                background: '#f8faff',
                animation: 'nx-shimmer 1.6s infinite',
              }}
            />
            {/* Row skeletons */}
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                style={{
                  height: 52,
                  borderBottom: '1px solid #f8faff',
                  padding: '0 22px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: '#f1f5f9',
                    flexShrink: 0,
                    animation: 'nx-shimmer 1.6s infinite',
                    animationDelay: `${i * 0.07}s`,
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      height: 11,
                      borderRadius: 5,
                      background: '#f1f5f9',
                      marginBottom: 6,
                      width: `${55 + i * 8}%`,
                      animation: 'nx-shimmer 1.6s infinite',
                      animationDelay: `${i * 0.07 + 0.05}s`,
                    }}
                  />
                  <div
                    style={{
                      height: 9,
                      borderRadius: 4,
                      background: '#f8fafc',
                      width: '40%',
                      animation: 'nx-shimmer 1.6s infinite',
                      animationDelay: `${i * 0.07 + 0.1}s`,
                    }}
                  />
                </div>
                <div
                  style={{
                    width: 64,
                    height: 22,
                    borderRadius: 100,
                    background: '#f1f5f9',
                    animation: 'nx-shimmer 1.6s infinite',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Sidebar card */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 16,
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                height: 14,
                borderRadius: 6,
                background: '#e2e8f0',
                width: '60%',
                animation: 'nx-shimmer 1.6s infinite',
              }}
            />
            {[80, 60, 90, 45, 70].map((w, i) => (
              <div
                key={i}
                style={{
                  height: 44,
                  borderRadius: 10,
                  background: '#f8faff',
                  border: '1px solid #f1f5f9',
                  animation: 'nx-shimmer 1.6s infinite',
                  animationDelay: `${i * 0.08}s`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Mobile top bar (shown below 640px) ─────────────────────────────── */}
      <style>{`
        @keyframes nx-shimmer {
          0%   { opacity: 1; }
          50%  { opacity: 0.45; }
          100% { opacity: 1; }
        }
        @media (max-width: 640px) {
          #nx-sidebar { display: none !important; }
          #nx-main    { padding-left: 16px !important; padding-right: 16px !important; padding-top: 72px !important; }
        }
        * { box-sizing: border-box; }
        @media (prefers-reduced-motion: reduce) {
          * { animation-duration: 0.01ms !important; }
        }
      `}</style>
    </div>
  );
}
