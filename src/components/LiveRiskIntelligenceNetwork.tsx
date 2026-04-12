'use client';
import { useEffect } from 'react';
import { motion, useMotionValue, useSpring, useMotionTemplate, useScroll, useTransform, animate } from 'motion/react';

const NODES = [
  { id: 1, x: 150, y: 300 },
  { id: 2, x: 250, y: 700 },
  { id: 3, x: 450, y: 400 },
  { id: 4, x: 550, y: 750 },
  { id: 5, x: 750, y: 300 },
  { id: 6, x: 880, y: 650 },
  { id: 7, x: 500, y: 550 }, // central hub
  { id: 8, x: 100, y: 800 },
  { id: 9, x: 300, y: 150 },
  { id: 10, x: 700, y: 850 }, // target node
  { id: 11, x: 900, y: 300 },
  { id: 12, x: 950, y: 800 },
];

const EDGES = [
  [1, 9], [1, 7], [2, 8], [2, 7], [3, 9], [3, 7], 
  [4, 7], [4, 10], [5, 11], [5, 7], [6, 11], [6, 10], [6, 12]
];

export default function LiveRiskIntelligenceNetwork() {
  const mouseX = useMotionValue(-1000);
  const mouseY = useMotionValue(-1000);

  // Smooth mouse movement for the radial block (Performance optimized tracking without rerenders)
  const smoothX = useSpring(mouseX, { stiffness: 50, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 50, damping: 20 });

  // Scroll tracking to expand network subtly
  const { scrollY } = useScroll();
  const svgScale = useTransform(scrollY, [0, 800], [1, 1.2]);
  const linesOpacity = useTransform(scrollY, [0, 800], [0.3, 0.7]);

  // Network intensity responds to CTA hover exclusively via motion value
  const ctaHoverOpacity = useMotionValue(1);
  const ctaHoverScale = useMotionValue(1);

  // Radial gradient cursor glow overlay
  const cursorGlow = useMotionTemplate`radial-gradient(600px circle at ${smoothX}px ${smoothY}px, rgba(59,130,246,0.15), transparent 80%)`;

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Avoid excessive spring thrashing by setting values normally, spring handles the rest
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    const cta = document.getElementById('hero-cta');
    const onEnter = () => {
      animate(ctaHoverOpacity, 1.4, { duration: 0.3 });
      animate(ctaHoverScale, 1.02, { duration: 0.3 });
    };
    const onLeave = () => {
      animate(ctaHoverOpacity, 1, { duration: 0.3 });
      animate(ctaHoverScale, 1, { duration: 0.3 });
    };

    if (cta) {
      cta.addEventListener('mouseenter', onEnter);
      cta.addEventListener('mouseleave', onLeave);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (cta) {
        cta.removeEventListener('mouseenter', onEnter);
        cta.removeEventListener('mouseleave', onLeave);
      }
    };
  }, [mouseX, mouseY, ctaHoverOpacity, ctaHoverScale]);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-[#0A0F1C]" style={{ pointerEvents: 'none' }}>
      {/* Dynamic Cursor Highlight - No React re-renders triggered, GPU accelerated blending */}
      <motion.div 
        className="absolute inset-0 pointer-events-none z-10 mix-blend-screen overflow-hidden"
        style={{ background: cursorGlow }} 
      />

      <motion.svg 
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        style={{ scale: useTransform(() => svgScale.get() * ctaHoverScale.get()), opacity: ctaHoverOpacity }}
      >
        <defs>
          <filter id="glow-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="node-red-glow">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComponentTransfer in="blur" result="boost">
              <feFuncA type="linear" slope="2" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode in="boost" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Navy Grid Matrix */}
        <g stroke="rgba(255,255,255,0.03)" strokeWidth="1">
           {[...Array(20)].map((_, i) => <line key={`h-${i}`} x1="0" y1={i * 50} x2="1000" y2={i * 50} />)}
           {[...Array(20)].map((_, i) => <line key={`v-${i}`} x1={i * 50} y1="0" x2={i * 50} y2="1000" />)}
        </g>

        {/* Network Infrastructure (Lines) */}
        <motion.g style={{ opacity: linesOpacity }}>
          {EDGES.map((edge, i) => {
            const n1 = NODES.find(n => n.id === edge[0])!;
            const n2 = NODES.find(n => n.id === edge[1])!;
            return (
              <line 
                key={`edge-${i}`} 
                x1={n1.x} y1={n1.y} 
                x2={n2.x} y2={n2.y} 
                stroke="rgba(148,163,184,0.15)" strokeWidth="1" 
              />
            );
          })}
        </motion.g>

        {/* Active Laser Trail. Path goes 1 -> 7 -> 4 -> 10 */}
        <g filter="url(#glow-blur)">
          <motion.path
            d="M 150 300 L 500 550 L 550 750 L 700 850"
            stroke="#1d4ed8"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
            strokeDasharray="180 1500"
            animate={{ strokeDashoffset: [816, -180] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
          />
          <motion.path
            d="M 150 300 L 500 550 L 550 750 L 700 850"
            stroke="#93c5fd"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            strokeDasharray="80 1500"
            animate={{ strokeDashoffset: [816, -180] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
          />
        </g>

        {/* Background Network Nodes */}
        {NODES.filter(n => n.id !== 10).map(node => (
           <g key={`node-${node.id}`}>
             <motion.circle
               cx={node.x} cy={node.y} r="3"
               fill="#64748b"
               animate={{ opacity: [0.3, 0.7, 0.3] }}
               transition={{ duration: 3 + (node.id % 3), repeat: Infinity, ease: 'easeInOut' }}
             />
             <motion.circle
               cx={node.x} cy={node.y} r="12"
               fill="rgba(148,163,184,0.05)"
               animate={{ scale: [1, 1.4, 1], opacity: [0.1, 0.4, 0.1] }}
               transition={{ duration: 4 + (node.id % 2), repeat: Infinity, ease: 'easeInOut', delay: node.id * 0.2 }}
             />
           </g>
        ))}

        {/* Dynamic Risk Node (ID: 10) */}
        {/* At exactly ~82% of the 4.5s animation (offset 0), the dash head arrives. */}
        <motion.circle
           cx="700" cy="850" r="7"
           animate={{ 
             fill: ["#334155", "#ef4444", "#ef4444", "#10b981", "#10b981", "#334155"],
             filter: [
               "none",
               "url(#node-red-glow)",
               "url(#node-red-glow)",
               "none",
               "none",
               "none"
             ]
           }}
           transition={{ 
             duration: 4.5, 
             repeat: Infinity, 
             times: [0, 0.81, 0.82, 0.86, 0.95, 1],
             ease: "linear"
           }}
        />
        
        {/* Tag text for the target node */}
        <motion.text
           x="716" y="854"
           fill="#fca5a5" fontSize="14" fontWeight="600"
           style={{ fontFamily: 'Inter,sans-serif' }}
           animate={{ opacity: [0, 1, 1, 0, 0] }}
           transition={{ duration: 4.5, repeat: Infinity, times: [0, 0.82, 0.85, 0.88, 1], ease: "linear" }}
        >
           Risk Detected
        </motion.text>

        <motion.text
           x="716" y="854"
           fill="#6ee7b7" fontSize="14" fontWeight="600"
           style={{ fontFamily: 'Inter,sans-serif' }}
           animate={{ opacity: [0, 0, 1, 1, 0] }}
           transition={{ duration: 4.5, repeat: Infinity, times: [0, 0.86, 0.88, 0.95, 1], ease: "linear" }}
        >
           Verified
        </motion.text>
      </motion.svg>
    </div>
  );
}
