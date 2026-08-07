import { useRouter } from 'next/router';
import { useCallback, useEffect, useRef, useState } from 'react';
import Whiteboard from '../../components/Whiteboard';
import ChatPanel from '../../components/ChatPanel';
import IdentityBadge from '../../components/IdentityBadge';
import { useIsMobile } from '../../lib/useIsMobile';
import { IconChat, IconShare } from '../../components/icons';

export default function Room() {
  const router = useRouter();
  const { roomId } = router.query;
  const [copied, setCopied] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const chatOpenRef = useRef(chatOpen);
  const isMobile = useIsMobile();

  useEffect(() => {
    chatOpenRef.current = chatOpen;
    if (chatOpen) setUnreadCount(0);
  }, [chatOpen]);

  const handleIncomingMessage = useCallback(() => {
    if (!chatOpenRef.current) setUnreadCount((c) => Math.min(c + 1, 99));
  }, []);

  const copyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  if (!roomId) return null;

  return (
    <div className="rt-page" style={styles.page}>
      <div style={styles.ambientWrap} aria-hidden="true">
        <div className="ambient ambient-a" />
        <div className="ambient ambient-b" />
      </div>

      <header className="glass" style={{ ...styles.header, ...(isMobile ? styles.headerMobile : {}) }}>
        <div style={styles.left}>
          <a href="/" className="glow-text" style={styles.brandLink}>{isMobile ? 'WB' : 'Whiteboard'}</a>
          <span style={styles.roomTag}>
            {!isMobile && <span style={styles.roomLabel}>Room</span>}
            <span style={styles.roomCode}>{roomId}</span>
          </span>
        </div>
        <div style={styles.headerActions}>
          <button
            onClick={() => setChatOpen((v) => !v)}
            style={{ ...styles.chatBtn, ...(isMobile ? styles.iconOnlyBtn : {}), ...(chatOpen ? styles.chatBtnActive : {}) }}
          >
            <span style={{ position: 'relative', display: 'flex' }}>
              <IconChat width={16} height={16} strokeWidth={1.7} />
              {unreadCount > 0 && (
                <span style={styles.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </span>
            {!isMobile && (chatOpen ? 'Hide chat' : 'Chat')}
          </button>
          <button onClick={copyLink} style={{ ...styles.copyBtn, ...(isMobile ? styles.iconOnlyBtn : {}) }}>
            <IconShare width={16} height={16} strokeWidth={1.7} />
            {!isMobile && (copied ? 'Link copied' : 'Share')}
          </button>
          <IdentityBadge compact={isMobile} />
        </div>
      </header>

      <main style={{ ...styles.boardWrap, ...(isMobile ? styles.boardWrapMobile : {}) }}>
        <div style={styles.boardCard}>
          <div style={{ display: 'flex', height: '100%', width: '100%' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Whiteboard roomId={roomId} />
            </div>
            <ChatPanel
              roomId={roomId}
              open={chatOpen}
              onClose={() => setChatOpen(false)}
              onIncomingMessage={handleIncomingMessage}
            />
          </div>
        </div>
      </main>

      <style jsx>{`
        .rt-page {
          height: 100vh;
          height: 100dvh;
        }
        .ambient {
          position: absolute;
          border-radius: 50%;
          filter: blur(2px);
        }
        .ambient-a {
          top: -180px;
          left: 8%;
          width: 520px;
          height: 340px;
          background: radial-gradient(closest-side, rgba(124, 58, 237, 0.14), rgba(124, 58, 237, 0));
        }
        .ambient-b {
          top: -140px;
          right: 6%;
          width: 460px;
          height: 320px;
          background: radial-gradient(closest-side, rgba(236, 72, 153, 0.12), rgba(236, 72, 153, 0));
        }
      `}</style>
    </div>
  );
}

const styles = {
  page: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    background: 'var(--surface)',
    overflow: 'hidden',
  },
  ambientWrap: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
  },
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '13px 24px',
    paddingTop: 'max(13px, env(safe-area-inset-top))',
    borderBottom: '1px solid var(--border-soft)',
  },
  headerMobile: {
    gap: 8,
    padding: '10px 12px',
    paddingTop: 'max(10px, env(safe-area-inset-top))',
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  },
  brandLink: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 700,
    fontSize: 16,
    letterSpacing: '-0.01em',
    textDecoration: 'none',
  },
  roomTag: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    background: 'var(--accent-tint)',
    borderRadius: 999,
    padding: '5px 12px 5px 12px',
  },
  roomLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--accent-press)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  roomCode: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--accent-press)',
  },
  headerActions: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  chatBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    padding: '9px 16px',
    fontSize: 14,
    fontWeight: 600,
    color: 'var(--ink)',
    background: 'transparent',
    border: '1px solid var(--border)',
    borderRadius: 999,
    cursor: 'pointer',
    transition: 'background 0.15s ease, border-color 0.15s ease',
  },
  chatBtnActive: {
    background: 'var(--gradient-brand)',
    color: '#fff',
    borderColor: 'transparent',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -9,
    minWidth: 16,
    height: 16,
    padding: '0 4px',
    borderRadius: 999,
    background: 'var(--accent-2)',
    color: '#fff',
    fontSize: 10,
    fontWeight: 700,
    lineHeight: '16px',
    textAlign: 'center',
    boxShadow: '0 0 0 2px var(--card), var(--glow-pink)',
  },
  copyBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    padding: '9px 16px',
    fontSize: 14,
    fontWeight: 600,
    color: '#fff',
    background: 'var(--gradient-brand)',
    border: 'none',
    borderRadius: 999,
    cursor: 'pointer',
  },
  iconOnlyBtn: {
    width: 40,
    height: 40,
    padding: 0,
    justifyContent: 'center',
  },
  boardWrap: {
    position: 'relative',
    flex: 1,
    padding: 20,
    display: 'flex',
    minHeight: 0,
  },
  boardWrapMobile: {
    padding: 8,
  },
  boardCard: {
    flex: 1,
    background: 'var(--card)',
    borderRadius: 'var(--r-lg)',
    border: '1px solid var(--border-soft)',
    boxShadow: 'var(--shadow-md)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
};
