'use client';

import { useRouter } from 'next/navigation';
import { LockKey, RocketLaunch } from '@phosphor-icons/react';

interface Props {
  /** If true, the feature is accessible — render children. */
  allowed: boolean;
  /** Feature display name shown in the lock overlay. */
  feature: string;
  /** Human-readable description of why it's locked. */
  description: string;
  /** Minimum required plan name shown on the CTA. */
  requiredPlan?: string;
  /** Optional children to blur-preview behind the gate. */
  children?: React.ReactNode;
}

const LockIcon = () => <LockKey size={22} weight="duotone" />;

const RocketIcon = () => <RocketLaunch size={15} weight="duotone" />;

/**
 * Wraps a feature section. If `allowed` is false, renders a blurred preview
 * with a lock overlay that routes to /plans.
 */
export default function PlanGate({ allowed, feature, description, requiredPlan = 'Pro', children }: Props) {
  const router = useRouter();

  if (allowed) return <>{children}</>;

  return (
    <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', border: '1px solid #e2e8f0', background: '#fff' }}>
      {/* Blurred preview of children */}
      {children && (
        <div style={{ filter: 'blur(3px)', opacity: 0.18, pointerEvents: 'none', userSelect: 'none', maxHeight: 140, overflow: 'hidden' }}>
          {children}
        </div>
      )}

      {/* Lock overlay */}
      <div style={{
        position: children ? 'absolute' : 'relative',
        inset: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '32px 24px', background: children ? 'rgba(248,250,255,0.94)' : '#f8faff', textAlign: 'center',
        minHeight: children ? 'auto' : 160,
      }}>
        <div style={{ width: 52, height: 52, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', margin: '0 auto 14px', boxShadow: '0 4px 16px rgba(26,86,219,0.3)' }}>
          <LockIcon />
        </div>
        <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>{feature}</h3>
        <p style={{ margin: '0 0 4px', fontSize: 13, color: '#475569', lineHeight: 1.5 }}>{description}</p>
        <p style={{ margin: '0 0 20px', fontSize: 12, color: '#94a3b8' }}>
          Available on <strong style={{ color: '#1a56db' }}>{requiredPlan}</strong> plan and above
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => router.push('/plans')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 22px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 3px 14px rgba(26,86,219,0.4)' }}>
            <RocketIcon /> Upgrade to {requiredPlan} →
          </button>
          <button
            onClick={() => router.push('/plans')}
            style={{ padding: '10px 18px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#1a56db', cursor: 'pointer', fontFamily: 'inherit' }}>
            View all plans
          </button>
        </div>
      </div>
    </div>
  );
}
