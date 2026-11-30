import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement>;

function icon(children: React.ReactNode) {
  return function Icon(props: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
        {...props}
      >
        {children}
      </svg>
    );
  };
}

export const Compass = icon(<><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2Z" /></>);
export const Moon = icon(<path d="M20.5 15.4A8.6 8.6 0 0 1 8.6 3.5 8.7 8.7 0 1 0 20.5 15.4Z" />);
export const Plus = icon(<path d="M12 5v14M5 12h14" />);
export const Sun = icon(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>);
export const Check = icon(<path d="m5 12 4 4L19 6" />);
export const ChevronDown = icon(<path d="m6 9 6 6 6-6" />);
export const Filter = icon(<path d="M4 5h16l-6.5 7.5V19l-3 1v-7.5L4 5Z" />);
export const RotateCcw = icon(<><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8" /><path d="M3 3v5h5" /></>);
export const Sparkles = icon(<><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z" /><path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14ZM5 14l.7 1.8L7.5 16.5l-1.8.7L5 19l-.7-1.8-1.8-.7 1.8-.7L5 14Z" /></>);
export const X = icon(<path d="m18 6-12 12M6 6l12 12" />);
export const Eye = icon(<><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>);
export const Instagram = icon(<><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>);
export const User = icon(<><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-1.5a7 7 0 0 1 14 0V21" /></>);
export const Database = icon(<><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>);
export const ExternalLink = icon(<><path d="M14 4h6v6m0-6-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></>);
export const Hash = icon(<><path d="M5 9h14M4 15h14M10 3 8 21m8-18-2 18" /></>);
export const ImageIcon = icon(<><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>);
export const Search = icon(<><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>);
export const AlertCircle = icon(<><circle cx="12" cy="12" r="9" /><path d="M12 8v5m0 3h.01" /></>);
export const ArrowRight = icon(<><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>);
export const CheckCircle2 = icon(<><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16.5 9" /></>);
export const Clipboard = icon(<><rect x="5" y="5" width="14" height="16" rx="2" /><path d="M9 5.5V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M9 11h6m-6 4h6" /></>);
export const ImagePlus = icon(<><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21m12-12v6m-3-3h6" /></>);
export const LoaderCircle = icon(<><path d="M21 12a9 9 0 0 1-9 9" /><path d="M12 3a9 9 0 0 1 9 9" /></>);
export const Trash2 = icon(<><path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6" /></>);
