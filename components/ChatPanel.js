import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useIdentity } from '../lib/useIdentity';
import { colorForName } from '../lib/identity';
import { useIsMobile } from '../lib/useIsMobile';
import { IconSend, IconClose } from './icons';

export default function ChatPanel({ roomId, open, onClose, onIncomingMessage }) {
  const [identity] = useIdentity();
  const isMobile = useIsMobile();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [flashTick, setFlashTick] = useState(0);
  const channelRef = useRef(null);
  const listEndRef = useRef(null);
  const onIncomingRef = useRef(onIncomingMessage);
  onIncomingRef.current = onIncomingMessage;

  useEffect(() => {
    let isMounted = true;

    async function loadHistory() {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })
        .limit(200);
      if (!error && data && isMounted) setMessages(data);
    }
    loadHistory();

    const channel = supabase.channel(`chat:${roomId}`, {
      config: { broadcast: { self: false } },
    });
    channel.on('broadcast', { event: 'message' }, ({ payload }) => {
      setMessages((prev) => [...prev, payload]);
      setFlashTick((t) => t + 1);
      onIncomingRef.current?.(payload);
    });
    channel.subscribe();
    channelRef.current = channel;

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  useEffect(() => {
    if (open) listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);



  const sendMessage = async (e) => {
    e.preventDefault();
    const content = input.trim();
    if (!content) return;
    setInput('');

    // color rides along on the live broadcast payload only — the messages
    // table doesn't have a color column, so history falls back to a
    // deterministic color derived from the sender's name (colorForName).
    const payload = { room_id: roomId, sender: identity.name, content, color: identity.color };
    channelRef.current?.send({ type: 'broadcast', event: 'message', payload });
    setMessages((prev) => [...prev, payload]);
    await supabase.from('messages').insert({ room_id: roomId, sender: identity.name, content });
  };

  return (
    <>
      {isMobile && (
        <div
          onClick={onClose}
          style={{ ...styles.backdrop, ...(open ? styles.backdropOpen : styles.backdropClosed) }}
          aria-hidden="true"
        />
      )}
      <div
        style={{
          ...styles.panel,
          ...(isMobile
            ? (open ? styles.panelOpenMobile : styles.panelClosedMobile)
            : (open ? styles.panelOpen : styles.panelClosed)),
        }}
      >
        <div style={{ ...styles.inner, ...(isMobile ? styles.innerMobile : {}) }}>
          <div style={styles.header}>
            <span style={styles.headerTitle}>Room chat</span>
            <button onClick={onClose} aria-label="Close chat" style={styles.closeBtn}>
              <IconClose width={15} height={15} strokeWidth={1.8} />
            </button>
          </div>

          <div style={styles.messages}>
            {messages.length === 0 && (
              <p style={styles.emptyState}>No messages yet. Say hello.</p>
            )}
            {messages.map((m, i) => {
              const isLast = i === messages.length - 1;
              return (
                <div
                  key={isLast ? `${m.id || i}-${flashTick}` : (m.id || i)}
                  className={isLast && flashTick > 0 ? 'msg-flash' : undefined}
                  style={styles.messageRow}
                >
                  <span style={{ ...styles.sender, color: m.color || colorForName(m.sender) }}>
                    {m.sender}
                  </span>
                  <span style={styles.content}>{m.content}</span>
                </div>
              );
            })}
            <div ref={listEndRef} />
          </div>

          <form onSubmit={sendMessage} style={{ ...styles.inputRow, ...(isMobile ? styles.inputRowMobile : {}) }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message"
              style={styles.input}
            />
            <button type="submit" aria-label="Send message" className="send-btn" style={styles.sendBtn}>
              <IconSend width={16} height={16} strokeWidth={1.7} />
            </button>
          </form>
        </div>

        <style jsx>{`
          .msg-flash {
            animation: msg-flash 1.2s ease-out;
          }
          @keyframes msg-flash {
            0% { background: var(--accent-tint); box-shadow: 0 0 0 6px var(--accent-tint); border-radius: 10px; }
            100% { background: transparent; box-shadow: 0 0 0 0 transparent; border-radius: 10px; }
          }
          .send-btn {
            transition: transform 0.12s ease, box-shadow 0.15s ease;
          }
          .send-btn:hover {
            box-shadow: var(--glow-violet);
          }
          .send-btn:active {
            transform: scale(0.92);
          }
        `}</style>
      </div>
    </>
  );
}

const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 39,
    background: 'rgba(23, 16, 43, 0.42)',
    transition: 'opacity 0.22s ease',
  },
  backdropOpen: {
    opacity: 1,
    pointerEvents: 'auto',
  },
  backdropClosed: {
    opacity: 0,
    pointerEvents: 'none',
  },
  panel: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    overflow: 'hidden',
  },
  panelOpen: {
    width: 300,
    minWidth: 300,
    borderLeft: '1px solid var(--border-soft)',
    transition: 'width 0.22s ease, min-width 0.22s ease, border-color 0.22s ease',
  },
  panelClosed: {
    width: 0,
    minWidth: 0,
    borderLeft: '1px solid transparent',
    transition: 'width 0.22s ease, min-width 0.22s ease, border-color 0.22s ease',
  },
  panelOpenMobile: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    height: '78vh',
    zIndex: 40,
    transform: 'translateY(0)',
    transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
  },
  panelClosedMobile: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    height: '78vh',
    zIndex: 40,
    transform: 'translateY(100%)',
    transition: 'transform 0.22s ease',
    pointerEvents: 'none',
  },
  inner: {
    width: 300,
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    height: '100%',
    background: 'var(--card)',
  },
  innerMobile: {
    width: '100%',
    borderRadius: '20px 20px 0 0',
    boxShadow: 'var(--shadow-lg)',
    paddingBottom: 'env(safe-area-inset-bottom)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '15px 18px',
    borderBottom: '1px solid var(--border-soft)',
  },
  headerTitle: {
    fontWeight: 700,
    fontSize: 15,
    letterSpacing: '-0.01em',
    color: 'var(--ink)',
  },
  closeBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 26,
    height: 26,
    background: 'var(--surface)',
    border: 'none',
    borderRadius: '50%',
    color: 'var(--ink-soft)',
    cursor: 'pointer',
    padding: 0,
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  emptyState: {
    fontSize: 13,
    color: 'var(--ink-faint)',
    textAlign: 'center',
    marginTop: 20,
  },
  messageRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
    padding: '3px 6px',
    margin: '-3px -6px',
  },
  sender: {
    fontSize: 11.5,
    fontWeight: 700,
    letterSpacing: '0.01em',
  },
  content: {
    fontSize: 14,
    color: 'var(--ink)',
    lineHeight: 1.45,
    wordBreak: 'break-word',
  },
  inputRow: {
    display: 'flex',
    gap: 8,
    padding: 14,
    borderTop: '1px solid var(--border-soft)',
  },
  inputRowMobile: {},
  input: {
    flex: 1,
    padding: '10px 15px',
    fontSize: 14,
    border: '1px solid var(--border)',
    borderRadius: 999,
    background: 'var(--surface)',
    color: 'var(--ink)',
  },
  sendBtn: {
    width: 38,
    height: 38,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    background: 'var(--gradient-brand)',
    border: 'none',
    borderRadius: '50%',
    cursor: 'pointer',
  },
};
