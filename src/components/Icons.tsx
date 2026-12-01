export type IconName =
  | 'store'
  | 'external'
  | 'menu'
  | 'sparkle'
  | 'check'
  | 'clock'
  | 'pin'
  | 'phone'
  | 'arrow'
  | 'eye'
  | 'desktop'
  | 'mobile'
  | 'image'
  | 'plus'
  | 'cup'
  | 'bowl'
  | 'heart'
  | 'map'
  | 'reset'
  | 'globe';

const ICON_PATHS: Record<IconName, string> = {
  store:
    'M3 9.5 4.5 4h15L21 9.5M5 10v10h14V10M9 20v-6h6v6M3 9.5c0 1.4 1 2.5 2.5 2.5S8 10.9 8 9.5c0 1.4 1 2.5 2.5 2.5S13 10.9 13 9.5c0 1.4 1 2.5 2.5 2.5S18 10.9 18 9.5c0 1.4 1 2.5 2.5 2.5S23 10.9 23 9.5',
  external: 'M14 4h6v6M20 4l-9 9M18 13v6H5V6h6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  sparkle: 'm12 3 1.6 6.4L20 11l-6.4 1.6L12 19l-1.6-6.4L4 11l6.4-1.6L12 3Z',
  check: 'm5 12 4 4L19 6',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  phone:
    'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  eye: 'M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  desktop: 'M3 4.5h18v13H3zM8 21h8M12 17.5V21',
  mobile: 'M7 2.5h10v19H7zM10 18.5h4',
  image: 'M3 4h18v16H3zM7 14l3-3 3 3 2-2 4 4M8 8h.01',
  plus: 'M12 5v14M5 12h14',
  cup: 'M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8ZM17 10h2a2 2 0 0 1 0 4h-2M7 3c0 1 1 1 1 2M12 3c0 1 1 1 1 2',
  bowl: 'M4 12h16a8 8 0 0 1-16 0ZM6 9h12M8 5l1-2M12 6V3M16 5l1-2',
  heart:
    'M20.8 8.8c0 5.2-8.8 10.2-8.8 10.2S3.2 14 3.2 8.8a4.6 4.6 0 0 1 8.8-1.9 4.6 4.6 0 0 1 8.8 1.9Z',
  map: 'M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5ZM9 4v13.5M15 6.5V20',
  reset: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z',
};

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}