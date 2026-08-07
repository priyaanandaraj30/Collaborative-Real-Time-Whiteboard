import { useEffect, useRef, useState } from 'react';
import { useIdentity } from '../lib/useIdentity';
import { IDENTITY_COLORS, initials } from '../lib/identity';
import { IconChevronDown } from './icons';

export default function IdentityBadge({ compact = false }) {
  const [identity, updateIdentity] = useIdentity();
  const [open, setOpen] = useState(false);
  const [draftName, setDraftName] = useState(identity.name);
  const popRef = useRef(null);
  const nameInputRef = useRef(null);

  useEffect(() => setDraftName(identity.name), [identity.name]);

  useEffect(() => {
    if (!open) return;
    nameInputRef.current?.focus();
    nameInputRef.current?.select();
    const onClick = (e) => {
      if (popRef.current && !popRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const commitName = () => {
    const trimmed = draftName.trim();
    if (trimmed) updateIdentity({ name: trimmed.slice(0, 24) });
    else setDraftName(identity.name);
  };

  const isDefaultName = /^Guest \d{4}$/.test(identity.name);

  return (
    <div style={styles.wrap} ref={popRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={isDefaultName ? 'identity-pulse' : undefined}
        style={{
          ...styles.chipBtn,
          ...(compact ? styles.chipBtnCompact : {}),
          ...(open ? styles.chipBtnOpen : {}),
        }}
        aria-label="Set your display name and color"
        title={compact ? identity.name : 'Set your display name and color'}
      >
        <span style={{ ...styles.avatar, background: identity.color, boxShadow: `0 0 0 2px var(--card), 0 0 0 1px ${identity.color}55, 0 0 14px ${identity.color}77` }}>
          {initials(identity.name)}
        </span>
        {!compact && <span style={styles.name}>{identity.name}</span>}
        {!compact && <IconChevronDown width={13} height={13} strokeWidth={2} />}
      </button>

      {open && (
        <div className="glass" style={{ ...styles.popover, ...(compact ? styles.popoverCompact : {}) }}>
          {isDefaultName && (
            <p style={styles.hint}>You're showing up as a guest — pick a name so others recognize you.</p>
          )}
          <label style={styles.label}>Your name</label>
          <input
            ref={nameInputRef}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => { if (e.key === 'Enter') { commitName(); setOpen(false); } }}
            style={styles.input}
            maxLength={24}
            placeholder="Enter your name"
          />

          <label style={{ ...styles.label, marginTop: 14 }}>Your color</label>
          <div style={styles.swatchRow}>
            {IDENTITY_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => updateIdentity({ color: c })}
                aria-label={`color ${c}`}
                style={{
                  ...styles.swatch,
                  background: c,
                  boxShadow: identity.color === c
                    ? `0 0 0 2px #fff, 0 0 0 4px ${c}, 0 0 10px ${c}99`
                    : '0 0 0 1px rgba(0,0,0,0.08)',
                }}
              />
            ))}
          </div>
        </div>
      )}

      <style jsx>{`
        .identity-pulse {
          animation: identity-pulse 2.2s ease-in-out infinite;
        }
        @keyframes identity-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(124, 58, 237, 0.35); }
          50% { box-shadow: 0 0 0 6px rgba(124, 58, 237, 0); }
        }
      `}</style>
    </div>
  );
}

const styles = {
  wrap: {
    position: 'relative',
  },
  chipBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '5px 12px 5px 5px',
    background: 'var(--card)',
    border: '1px solid var(--border-soft)',
    borderRadius: 999,
    cursor: 'pointer',
    color: 'var(--ink)',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  },
  chipBtnOpen: {
    borderColor: 'var(--accent)',
    boxShadow: 'var(--shadow-focus)',
  },
  chipBtnCompact: {
    padding: 2,
    gap: 0,
  },
  avatar: {
    width: 28,
    height: 28,
    flexShrink: 0,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontSize: 11.5,
    fontWeight: 700,
    letterSpacing: '0.01em',
  },
  name: {
    fontSize: 13.5,
    fontWeight: 600,
    color: 'var(--ink)',
    maxWidth: 120,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  popover: {
    position: 'absolute',
    top: 46,
    right: 0,
    width: 240,
    padding: '16px 16px 18px',
    borderRadius: 'var(--r-md)',
    border: '1px solid var(--glass-border)',
    boxShadow: 'var(--shadow-lg)',
    zIndex: 30,
  },
  popoverCompact: {
    top: 40,
    width: 220,
  },
  hint: {
    fontSize: 12.5,
    lineHeight: 1.45,
    color: 'var(--ink-soft)',
    background: 'var(--accent-tint)',
    borderRadius: 10,
    padding: '9px 11px',
    marginBottom: 14,
  },
  label: {
    display: 'block',
    fontSize: 11.5,
    fontWeight: 600,
    color: 'var(--ink-faint)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    padding: '9px 12px',
    fontSize: 14,
    border: '1px solid var(--border)',
    borderRadius: 10,
    background: 'var(--surface)',
    color: 'var(--ink)',
  },
  swatchRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  },
  swatch: {
    width: 20,
    height: 20,
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
  },
};
