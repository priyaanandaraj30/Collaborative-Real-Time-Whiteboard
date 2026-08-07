import { useState } from 'react';
import { useRouter } from 'next/router';
import { IconUsers, IconChat, IconPen } from '../components/icons';

function randomRoomId() {
  return Math.random().toString(36).slice(2, 8);
}

const FEATURES = [
  { Icon: IconPen, label: 'Vivid colors', color: '#7c3aed' },
  { Icon: IconChat, label: 'Live chat', color: '#ec4899' },
  { Icon: IconUsers, label: 'Custom names', color: '#06b6d4' },
];

export default function Home() {
  const router = useRouter();
  const [roomInput, setRoomInput] = useState('');
  const [pressed, setPressed] = useState(false);

  const createRoom = () => {
    router.push(`/room/${randomRoomId()}`);
  };

  const joinRoom = (e) => {
    e.preventDefault();
    if (roomInput.trim()) {
      router.push(`/room/${roomInput.trim().toLowerCase()}`);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.glowWrap} aria-hidden="true">
        <div className="glow glow-a" />
        <div className="glow glow-b" />
        <div className="glow glow-c" />
      </div>

      <nav className="reveal r0" style={styles.nav}>
        <span className="glow-text" style={styles.navMark}>Whiteboard</span>
      </nav>

      <main style={styles.hero}>
        <span className="reveal r1" style={styles.eyebrow}>
          <IconUsers width={13} height={13} strokeWidth={1.8} />
          Live, together
        </span>

        <h1 className="reveal r2 glow-text" style={styles.heading}>
          One canvas.
          <br />
          Every cursor, in sync.
        </h1>

        <p className="reveal r3" style={styles.sub}>
          Open a room, share the link, and watch every stroke land instantly
          on every screen. No sign‑up. No install. Just draw.
        </p>

        <div className="reveal r3b" style={styles.featureRow}>
          {FEATURES.map(({ Icon, label, color }) => (
            <span key={label} style={{ ...styles.featureChip, borderColor: `${color}33`, background: `${color}14` }}>
              <Icon width={13} height={13} strokeWidth={1.8} style={{ color }} />
              <span style={{ color }}>{label}</span>
            </span>
          ))}
        </div>

        <div className="reveal r4" style={styles.card}>
          <button
            onClick={createRoom}
            onMouseDown={() => setPressed(true)}
            onMouseUp={() => setPressed(false)}
            onMouseLeave={() => setPressed(false)}
            className="primary-btn"
            style={{ ...styles.primaryBtn, transform: pressed ? 'scale(0.98)' : 'scale(1)' }}
          >
            Create a new room
          </button>

          <div style={styles.divider}>
            <span style={styles.dividerLine} />
            <span style={styles.dividerText}>or join with a code</span>
            <span style={styles.dividerLine} />
          </div>

          <form onSubmit={joinRoom} style={styles.joinRow}>
            <input
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value)}
              placeholder="Room code"
              className="join-input"
              style={styles.input}
            />
            <button type="submit" style={styles.secondaryBtn}>
              Join
            </button>
          </form>
        </div>
      </main>

      <footer className="reveal r5" style={styles.footer}>
        Draws instantly across every device in the room.
      </footer>

      <style jsx>{`
        @media (prefers-reduced-motion: no-preference) {
          .reveal {
            opacity: 0;
            transform: translateY(14px);
            animation: reveal 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          .r0 { animation-delay: 0.02s; }
          .r1 { animation-delay: 0.08s; }
          .r2 { animation-delay: 0.16s; }
          .r3 { animation-delay: 0.26s; }
          .r3b { animation-delay: 0.3s; }
          .r4 { animation-delay: 0.34s; }
          .r5 { animation-delay: 0.5s; }
        }

        @keyframes reveal {
          to { opacity: 1; transform: translateY(0); }
        }

        .glow {
          position: absolute;
          border-radius: 50%;
          filter: blur(2px);
        }
        .glow-a {
          top: -220px;
          left: 46%;
          width: 900px;
          height: 520px;
          background: radial-gradient(closest-side, rgba(124, 58, 237, 0.22), rgba(124, 58, 237, 0));
          animation: drift-a 16s ease-in-out infinite;
        }
        .glow-b {
          top: -80px;
          left: 66%;
          width: 560px;
          height: 380px;
          background: radial-gradient(closest-side, rgba(236, 72, 153, 0.18), rgba(236, 72, 153, 0));
          animation: drift-b 20s ease-in-out infinite;
        }
        .glow-c {
          top: 40px;
          left: 18%;
          width: 480px;
          height: 320px;
          background: radial-gradient(closest-side, rgba(6, 182, 212, 0.14), rgba(6, 182, 212, 0));
          animation: drift-c 24s ease-in-out infinite;
        }
        @keyframes drift-a {
          0%, 100% { transform: translate(-50%, 0) scale(1); }
          50% { transform: translate(-46%, 24px) scale(1.06); }
        }
        @keyframes drift-b {
          0%, 100% { transform: translate(-50%, 0) scale(1); }
          50% { transform: translate(-54%, -18px) scale(0.94); }
        }
        @keyframes drift-c {
          0%, 100% { transform: translate(-50%, 0) scale(1); }
          50% { transform: translate(-44%, 16px) scale(1.05); }
        }

        .primary-btn {
          transition: transform 0.12s ease, box-shadow 0.2s ease, filter 0.2s ease;
        }
        .primary-btn:hover {
          box-shadow: 0 10px 28px rgba(124, 58, 237, 0.38), 0 0 0 1px rgba(124, 58, 237, 0.15);
          filter: brightness(1.05);
        }
        .join-input {
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .join-input:focus {
          border-color: var(--accent) !important;
          box-shadow: 0 0 0 4px var(--accent-tint);
        }
      `}</style>
    </div>
  );
}

const styles = {
  page: {
    position: 'relative',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    overflow: 'hidden',
    background:
      'radial-gradient(1200px 600px at 50% -10%, #f4edff 0%, var(--bg) 55%)',
  },
  glowWrap: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
  },
  nav: {
    width: '100%',
    maxWidth: 1000,
    padding: '28px 24px 0',
  },
  navMark: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 700,
    fontSize: 16,
    letterSpacing: '-0.01em',
  },
  hero: {
    position: 'relative',
    width: '100%',
    maxWidth: 620,
    padding: '64px 24px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  eyebrow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12.5,
    fontWeight: 600,
    letterSpacing: '0.01em',
    color: 'var(--accent-press)',
    background: 'var(--accent-tint)',
    padding: '6px 14px',
    borderRadius: 999,
    marginBottom: 22,
  },
  heading: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: 'clamp(32px, 8vw, 48px)',
    lineHeight: 1.08,
    letterSpacing: '-0.03em',
    marginBottom: 16,
  },
  sub: {
    fontSize: 'clamp(15px, 4vw, 17px)',
    lineHeight: 1.55,
    color: 'var(--ink-soft)',
    maxWidth: 460,
    margin: '0 0 20px',
  },
  featureRow: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 34,
  },
  featureChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12.5,
    fontWeight: 600,
    padding: '6px 12px',
    borderRadius: 999,
    border: '1px solid',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    background: 'var(--card)',
    border: '1px solid var(--border-soft)',
    borderRadius: 'var(--r-lg)',
    boxShadow: 'var(--shadow-md)',
    padding: '30px 28px',
  },
  primaryBtn: {
    width: '100%',
    padding: '14px 20px',
    fontSize: 16,
    fontWeight: 600,
    color: '#fff',
    background: 'var(--gradient-hero)',
    border: 'none',
    borderRadius: 'var(--r-pill)',
    cursor: 'pointer',
  },
  divider: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    margin: '22px 0',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    background: 'var(--border-soft)',
  },
  dividerText: {
    fontSize: 12.5,
    color: 'var(--ink-faint)',
  },
  joinRow: {
    display: 'flex',
    gap: 8,
  },
  input: {
    flex: 1,
    padding: '12px 16px',
    fontSize: 15,
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-pill)',
    background: 'var(--surface)',
    color: 'var(--ink)',
  },
  secondaryBtn: {
    padding: '12px 22px',
    fontSize: 15,
    fontWeight: 600,
    color: 'var(--accent)',
    background: 'var(--accent-tint)',
    border: 'none',
    borderRadius: 'var(--r-pill)',
    cursor: 'pointer',
  },
  footer: {
    marginTop: 'auto',
    padding: '32px 24px 40px',
    fontSize: 12.5,
    color: 'var(--ink-faint)',
  },
};
