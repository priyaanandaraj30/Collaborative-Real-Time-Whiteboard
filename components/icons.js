// Dependency-free icon set, SF Symbols-style: rounded joins, consistent 1.6 stroke.
const base = {
  viewBox: '0 0 24 24',
  width: 19,
  height: 19,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export function IconPen(props) {
  return (
    <svg {...base} {...props}>
      <path d="M16.5 3.5l4 4L8 20H4v-4L16.5 3.5z" />
      <path d="M14 6l4 4" />
    </svg>
  );
}

export function IconEraser(props) {
  return (
    <svg {...base} {...props}>
      <path d="M8.5 19h11" />
      <path d="M11.4 4.6a2 2 0 012.9 0l4.1 4.1a2 2 0 010 2.9L11.6 18.4H7.2l-3-3v-1.2L11.4 4.6z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}

export function IconLine(props) {
  return (
    <svg {...base} {...props}>
      <circle cx="6" cy="18" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="18" cy="6" r="1.6" fill="currentColor" stroke="none" />
      <path d="M7.2 16.8L16.8 7.2" />
    </svg>
  );
}

export function IconRect(props) {
  return (
    <svg {...base} {...props}>
      <rect x="4.5" y="6" width="15" height="12" rx="2.2" />
    </svg>
  );
}

export function IconText(props) {
  return (
    <svg {...base} {...props}>
      <path d="M5.5 6.5h13M12 6.5V18" />
    </svg>
  );
}

export function IconUndo(props) {
  return (
    <svg {...base} {...props}>
      <path d="M6 10h8a4.5 4.5 0 010 9H9.5" />
      <path d="M9.5 6.5L6 10l3.5 3.5" />
    </svg>
  );
}

export function IconTrash(props) {
  return (
    <svg {...base} {...props}>
      <path d="M5 7h14M10 7V5.2a1 1 0 011-1h2a1 1 0 011 1V7M7.2 7l.7 11.4a1.4 1.4 0 001.4 1.3h5.4a1.4 1.4 0 001.4-1.3L17 7" />
    </svg>
  );
}

export function IconChat(props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 6.5A2.5 2.5 0 016.5 4h11A2.5 2.5 0 0120 6.5v6A2.5 2.5 0 0117.5 15H9l-4 4v-4H6.5A2.5 2.5 0 014 12.5v-6z" />
    </svg>
  );
}

export function IconShare(props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 4v11" />
      <path d="M8.2 7.8L12 4l3.8 3.8" />
      <path d="M5.5 12v6.2a1.8 1.8 0 001.8 1.8h9.4a1.8 1.8 0 001.8-1.8V12" />
    </svg>
  );
}

export function IconClose(props) {
  return (
    <svg {...base} {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function IconSend(props) {
  return (
    <svg {...base} {...props}>
      <path d="M4.5 12L19 5l-5.2 14.5-2.7-6.3L4.5 12z" />
      <path d="M11.1 13.2L19 5" />
    </svg>
  );
}

export function IconCircle(props) {
  return (
    <svg {...base} {...props}>
      <ellipse cx="12" cy="12" rx="7.5" ry="6" />
    </svg>
  );
}

export function IconTriangle(props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 5L19.5 18.5H4.5L12 5z" />
    </svg>
  );
}

export function IconArrowTool(props) {
  return (
    <svg {...base} {...props}>
      <path d="M6 18L18 6" />
      <path d="M9 6h9v9" />
    </svg>
  );
}

export function IconRedo(props) {
  return (
    <svg {...base} {...props}>
      <path d="M18 10h-8a4.5 4.5 0 000 9h4.5" />
      <path d="M14.5 6.5L18 10l-3.5 3.5" />
    </svg>
  );
}

export function IconPalette(props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3a9 9 0 100 18c1.1 0 2-.9 2-2 0-.5-.2-.95-.5-1.3-.3-.35-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.15A4.35 4.35 0 0021 10.35C21 6.3 16.97 3 12 3z" />
      <circle cx="7.5" cy="10.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="11.5" cy="7.3" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="15.8" cy="8.5" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconChevronDown(props) {
  return (
    <svg {...base} {...props}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function IconUsers(props) {
  return (
    <svg {...base} {...props}>
      <circle cx="9" cy="8.2" r="2.8" />
      <path d="M3.8 19c0-3 2.3-5 5.2-5s5.2 2 5.2 5" />
      <path d="M15.5 6a2.6 2.6 0 010 5.1" />
      <path d="M15.2 14.2c2.4.3 4.3 2 4.3 4.8" />
    </svg>
  );
}
