const iconPaths = {
  home: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  back: <path d="M19 12H5m6-6-6 6 6 6"/>,
  star: <path d="m12 3 2.8 5.7 6.3.9-4.55 4.4 1.1 6.2L12 17.3l-5.65 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>,
  graduation: <><path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 12v5c3.5 3 8.5 3 12 0v-5M22 9v7"/></>,
  award: <><circle cx="12" cy="9" r="5"/><path d="m9 13-2 8 5-3 5 3-2-8"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  flag: <path d="M5 21V4m0 1c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>,
  upload: <path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></>,
  user: <><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
  hash: <><path d="M10 3 6 21M18 3l-4 18M4 9h17M3 15h17"/></>,
  calendar: <><rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v6m8-6v6M4 11h16"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></>,
  bookmark: <path d="M6 4h12v17l-6-4-6 4V4Z"/>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.1"/></>,

  certificate: <><path d="M7 3.75h7l4.25 4.5v8A2.75 2.75 0 0 1 15.5 19h-8A2.75 2.75 0 0 1 4.75 16.25v-9.75A2.75 2.75 0 0 1 7.5 3.75Z" /><path d="M14 4v5h4.5M8 12h7M8 15h5" /></>,
  check: <><path d="M12 3.5 19 6v5.25c0 4.35-2.95 7.3-7 9.25-4.05-1.95-7-4.9-7-9.25V6l7-2.5Z" /><path d="m8.75 11.75 2.1 2.1 4.4-4.45" /></>,
  coin: <><circle cx="12" cy="12" r="8.25" /><path d="M14.75 8.5c-.55-.65-1.4-1-2.55-1-1.4 0-2.3.7-2.3 1.75 0 2.75 5.2 1.2 5.2 4.35 0 1.2-1.05 2.05-2.75 2.05-1.2 0-2.2-.4-2.9-1.15M12 6v12" /></>,
  file: <><path d="M7 3.75h7l4.25 4.5v8A2.75 2.75 0 0 1 15.5 19h-8A2.75 2.75 0 0 1 4.75 16.25v-9.75A2.75 2.75 0 0 1 7.5 3.75Z" /><path d="M14 4v5h4.5M8 12h7M8 15h7" /></>,
  briefcase: <><rect x="3.75" y="7" width="16.5" height="12" rx="2" /><path d="M8.5 7V5.5A1.75 1.75 0 0 1 10.25 3.75h3.5A1.75 1.75 0 0 1 15.5 5.5V7M3.75 11.5h16.5M10 11.5v2h4v-2" /></>,
  refresh: <><path d="M19 8a7.5 7.5 0 0 0-13.25-2L4 8" /><path d="M4 4.5V8h3.5M5 16a7.5 7.5 0 0 0 13.25 2L20 16" /><path d="M20 19.5V16h-3.5" /></>,
  mail: <><rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="m4.5 7 7.5 5.5L19.5 7" /></>,
  move: <><path d="M4 8h12.5a3.5 3.5 0 0 1 0 7H7" /><path d="m10 5-3 3 3 3M14 12l3 3-3 3" /></>,
  collapse: <><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M9 5v14m7-10-3 3 3 3"/></>,
  expand: <><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M9 5v14m4-10 3 3-3 3"/></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  minus: <path d="M5 12h14"/>,
  fit: <><path d="M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5"/><rect x="9" y="7" width="6" height="10" rx="1"/></>,
  hand: <><path d="M8 12V6a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-4a1.5 1.5 0 0 1 3 0v6-2a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-3l-3-5a1.6 1.6 0 0 1 2.6-1.8Z"/></>,

};

export default function StudioIcon({ name, size = 20, className = "" }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name] || iconPaths.file}</svg>;
}
