function Svg({ size = 18, strokeWidth = 1.7, children, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function PhoneIncoming(props) {
  return (
    <Svg {...props}>
      <path d="M4.5 6c0-.8.7-1.5 1.5-1.5h2l1.4 3.4-1.6 1.5a12.4 12.4 0 0 0 5.8 5.8l1.5-1.6 3.4 1.4v2c0 .8-.7 1.5-1.5 1.5C10.4 18.5 4.5 12.6 4.5 6Z" />
      <path d="M14.5 3.5H20.5V9.5" />
      <path d="M20.5 3.5 15.6 8.4" />
    </Svg>
  );
}

export function PhoneCall(props) {
  return (
    <Svg {...props}>
      <path d="M4.5 6c0-.8.7-1.5 1.5-1.5h2l1.4 3.4-1.6 1.5a12.4 12.4 0 0 0 5.8 5.8l1.5-1.6 3.4 1.4v2c0 .8-.7 1.5-1.5 1.5C10.4 18.5 4.5 12.6 4.5 6Z" />
      <path d="M15 9.5H20.5V4" />
      <path d="M20.5 9.5 15.2 4.2" />
    </Svg>
  );
}

export function PhoneOff(props) {
  return (
    <Svg {...props}>
      <path d="M4.5 6c0-.8.7-1.5 1.5-1.5h2l1.4 3.4-1.6 1.5a12.4 12.4 0 0 0 5.8 5.8l1.5-1.6 3.4 1.4v2c0 .8-.7 1.5-1.5 1.5C10.4 18.5 4.5 12.6 4.5 6Z" />
      <path d="M15 15 21 21" />
      <path d="M21 15 15 21" />
    </Svg>
  );
}

export function Volume2(props) {
  return (
    <Svg {...props}>
      <path d="M4 9.5h3L11 6v12l-4-3.5H4z" />
      <path d="M14.5 9.3a3.8 3.8 0 0 1 0 5.4" />
      <path d="M17 6.8a7.5 7.5 0 0 1 0 10.4" />
    </Svg>
  );
}

export function VolumeX(props) {
  return (
    <Svg {...props}>
      <path d="M4 9.5h3L11 6v12l-4-3.5H4z" />
      <path d="m15 9.5 5.5 5.5" />
      <path d="m20.5 9.5-5.5 5.5" />
    </Svg>
  );
}

export function Signal(props) {
  return (
    <Svg {...props}>
      <path d="M4 18v-3" />
      <path d="M9 18v-6" />
      <path d="M14 18V9" />
      <path d="M19 18V6" />
    </Svg>
  );
}

export function Battery(props) {
  return (
    <Svg {...props}>
      <rect x="3" y="8" width="15" height="8" rx="2.2" />
      <path d="M21 11v2" />
      <rect x="5" y="10" width="9" height="4" rx="1" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function Lock(props) {
  return (
    <Svg {...props}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      <path d="M12 14.5v2" />
    </Svg>
  );
}

export function ShieldCheck(props) {
  return (
    <Svg {...props}>
      <path d="M12 3l7 2.8v5.9c0 3.9-2.9 7.3-7 9.3-4.1-2-7-5.4-7-9.3V5.8L12 3Z" />
      <path d="m8.8 12 2.2 2.2 4.2-4.4" />
    </Svg>
  );
}

export function ClipboardList(props) {
  return (
    <Svg {...props}>
      <rect x="5" y="4" width="14" height="16.5" rx="2.6" />
      <path d="M9.5 4.5V3h5v1.5" />
      <path d="M9 9h6" />
      <path d="M9 13h6" />
      <path d="M9 17h3.5" />
    </Svg>
  );
}
