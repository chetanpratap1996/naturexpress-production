'use client';

// Shared header for legal/marketing sub-pages (Terms, Privacy, About, etc.)
// Matches homepage navbar: white background, image logo, same font system.

const NAV_LINKS = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms',   href: '/terms' },
  { label: 'About',   href: '/about' },
];

export default function LegalHeader({ active }: { active: 'Privacy' | 'Terms' | 'About' | string }) {
  return (
    <header style={{
      background: 'rgba(255,255,255,0.98)',
      borderBottom: '1px solid #e2e8f0',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      boxShadow: '0 1px 4px rgba(10,22,40,0.06)',
    }}>
      <div style={{
        maxWidth: 1280,
        margin: '0 auto',
        padding: '0 clamp(16px,4vw,48px)',
        height: 68,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
      }}>

        {/* Logo — same image as homepage navbar */}
        <a href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <img
            src="/images/naturexpress-eudr-logo.png"
            alt="NatureXpress EUDR"
            width={160}
            height={39}
            style={{ height: 39, width: 'auto', objectFit: 'contain', display: 'block' }}
            onError={e => {
              const img = e.currentTarget as HTMLImageElement;
              img.style.display = 'none';
              const span = document.createElement('span');
              span.textContent = 'NatureXpress';
              span.style.cssText = 'font-size:17px;font-weight:800;letter-spacing:-0.03em;color:#0f172a;font-family:Outfit,sans-serif';
              img.parentNode?.appendChild(span);
            }}
          />
        </a>

        {/* Nav */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {NAV_LINKS.map(l => (
            <a
              key={l.label}
              href={l.href}
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: active === l.label ? '#1a56db' : '#374151',
                textDecoration: 'none',
                padding: '7px 14px',
                borderRadius: 8,
                background: active === l.label ? '#eff6ff' : 'transparent',
                border: active === l.label ? '1px solid #bfdbfe' : '1px solid transparent',
                transition: 'all 0.15s',
                fontFamily: 'Inter,sans-serif',
                whiteSpace: 'nowrap' as const,
              }}
              onMouseEnter={e => {
                if (active !== l.label) {
                  const el = e.currentTarget as HTMLElement;
                  el.style.color = '#1a56db';
                  el.style.background = '#f8faff';
                }
              }}
              onMouseLeave={e => {
                if (active !== l.label) {
                  const el = e.currentTarget as HTMLElement;
                  el.style.color = '#374151';
                  el.style.background = 'transparent';
                }
              }}
            >
              {l.label}
            </a>
          ))}

          <a
            href="/login"
            style={{
              marginLeft: 4,
              fontSize: 13,
              fontWeight: 600,
              color: '#1a56db',
              textDecoration: 'none',
              padding: '7px 16px',
              borderRadius: 8,
              border: '1px solid #bfdbfe',
              background: '#eff6ff',
              fontFamily: 'Inter,sans-serif',
              whiteSpace: 'nowrap' as const,
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#dbeafe'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#eff6ff'; }}
          >
            Log In
          </a>

          <a
            href="/signup"
            style={{
              marginLeft: 4,
              fontSize: 13,
              fontWeight: 700,
              color: '#fff',
              background: 'linear-gradient(135deg,#1a56db,#3b82f6)',
              padding: '8px 18px',
              borderRadius: 8,
              textDecoration: 'none',
              fontFamily: 'Inter,sans-serif',
              whiteSpace: 'nowrap' as const,
              boxShadow: '0 2px 10px rgba(26,86,219,0.32)',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-1px)'; el.style.boxShadow = '0 4px 16px rgba(26,86,219,0.45)'; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = '0 2px 10px rgba(26,86,219,0.32)'; }}
          >
            Start Free →
          </a>
        </nav>

      </div>
    </header>
  );
}
