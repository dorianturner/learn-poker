'use client';
import { useEffect, useState } from 'react';
import { Icon } from './Icon';
export type Theme = 'light' | 'dark';
import { THEME_KEY as KEY } from '@/lib/theme';

function apply(t: Theme) {
  if (t === 'dark') document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#111111' : '#ffffff');
}

/** Light/dark switch. Light is the default; the choice is kept on this device. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    const t = (localStorage.getItem(KEY) as Theme) === 'dark' ? 'dark' : 'light';
    setTheme(t);
    apply(t);
  }, []);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="icon-btn theme-btn"
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={() => {
        localStorage.setItem(KEY, next);
        setTheme(next);
        apply(next);
      }}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
}
