import React from 'react';
import { useColorScheme } from 'react-native';
type SFSymbol = string;
import {
  ArrowUpDown,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  CirclePlus,
  CircleUserRound,
  CircleX,
  Clock,
  Ellipsis,
  FileDown,
  FileText,
  Pencil,
  Phone,
  Plus,
  Scissors,
  Search,
  Settings,
  Share,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  UserRoundPlus,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { today } from './model';
import { isApplePhone } from './offline';
const icons: Record<string, LucideIcon> = {
  'person.2': UsersRound,
  'person.2.fill': UsersRound,
  calendar: CalendarDays,
  gearshape: Settings,
  'gearshape.fill': Settings,
  'slider.horizontal.3': SlidersHorizontal,
  magnifyingglass: Search,
  plus: Plus,
  checkmark: Check,
  'xmark.circle.fill': CircleX,
  'person.crop.circle.badge.plus': UserRoundPlus,
  'magnifyingglass.circle': Search,
  'chevron.left': ChevronLeft,
  'chevron.right': ChevronRight,
  'chevron.down': ChevronDown,
  'chevron.up': ChevronUp,
  scissors: Scissors,
  'phone.fill': Phone,
  'square.and.arrow.up': Share,
  'arrow.down.doc': FileDown,
  trash: Trash2,
  pencil: Pencil,
  'person.badge.plus': UserRoundPlus,
  clock: Clock,
  'checkmark.circle.fill': CircleCheck,
  'calendar.badge.plus': CalendarPlus,
  'doc.text': FileText,
  'exclamationmark.triangle': TriangleAlert,
  'person.crop.circle': CircleUserRound,
  ellipsis: Ellipsis,
  'plus.circle': CirclePlus,
  'arrow.up.arrow.down': ArrowUpDown,
};

export function Icon({
  name,
  size = 21,
  color,
  heavy = false,
}: {
  name: SFSymbol;
  size?: number;
  color: string;
  heavy?: boolean;
}) {
  const Symbol = icons[name] ?? Ellipsis;
  return (
    <Symbol
      size={size}
      color={color}
      strokeWidth={heavy ? 2.45 : 1.9}
      fill={name === 'person.2.fill' || name === 'phone.fill' ? color : 'none'}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0, padding: 1.5, boxSizing: 'content-box' }}
    />
  );
}

export function CalendarInput({ day, onChange }: { day: string; onChange: (day: string) => void }) {
  const dark = useColorScheme() === 'dark';
  return (
    <input
      type="date"
      lang="it"
      aria-label="Data della visita"
      value={day}
      min="0001-01-01"
      max={today()}
      onChange={(event) => {
        const { value, validity } = event.currentTarget;
        if (value && validity.valid) onChange(value);
      }}
      style={{
        colorScheme: dark ? 'dark' : 'light',
        cursor: 'pointer',
        fontFamily: 'inherit',
        fontSize: 16,
        lineHeight: '24px',
        padding: '7px 10px',
        borderRadius: 9,
        border: 0,
        minWidth: 0,
        maxWidth: '100%',
        background: dark ? '#2c2c2e' : '#efeff1',
        color: dark ? '#fff' : '#111',
      }}
    />
  );
}

export function Toggle({
  value,
  change,
  label,
}: {
  value: boolean;
  change: (v: boolean) => void;
  label: string;
}) {
  const dark = useColorScheme() === 'dark';
  return (
    <button
      type="button"
      aria-label={label}
      role="switch"
      aria-checked={value}
      onClick={() => change(!value)}
      style={{
        border: 0,
        background: 'transparent',
        padding: '7px 0',
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          display: 'block',
          boxSizing: 'border-box',
          width: 51,
          height: 31,
          padding: 2,
          borderRadius: 16,
          background: value ? '#308057' : dark ? '#48484a' : '#d7d7dc',
        }}
      >
        <span
          style={{
            display: 'block',
            width: 27,
            height: 27,
            borderRadius: '50%',
            background: '#fff',
            boxShadow: '0 1px 3px #0003',
            marginLeft: value ? 20 : 0,
          }}
        />
      </span>
    </button>
  );
}

export function Period({ index, change }: { index: number; change: (i: number) => void }) {
  const dark = useColorScheme() === 'dark';
  return (
    <div
      role="group"
      aria-label="Periodo"
      style={{
        display: 'flex',
        background: dark ? '#29292b' : '#efeff1',
        borderRadius: 11,
        boxSizing: 'border-box',
        padding: 3,
        minHeight: 39,
      }}
    >
      {['Tutte', 'Per mese'].map((label, i) => (
        <button
          key={label}
          type="button"
          aria-pressed={i === index}
          onClick={() => change(i)}
          style={{
            fontFamily: 'inherit',
            fontSize: 15,
            fontWeight: index === i ? 600 : 400,
            border: 0,
            flex: 1,
            borderRadius: 8,
            cursor: 'pointer',
            color: dark ? 'white' : 'black',
            boxShadow: i === index ? '0 1px 3px #0002' : 'none',
            background: i === index ? (dark ? '#55555a' : 'white') : 'transparent',
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function notify(title: string, body: string) {
  window.alert([title, body].filter(Boolean).join('\n\n'));
}

export async function ask(
  title: string,
  body: string,
  action: string,
  _danger = false,
): Promise<boolean> {
  return window.confirm(
    [title, body, 'OK per confermare «' + action + '».'].filter(Boolean).join('\n\n'),
  );
}

export async function exportFile(value: string) {
  const name = 'AV-Barber-' + today() + '-' + Date.now() + '.json';
  const file = new File([value], name, { type: 'application/json' });
  if (isApplePhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.download = name;
  link.href = url;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

export async function importFile(): Promise<string | null> {
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'application/json,.json';
  picker.hidden = true;
  document.body.append(picker);
  try {
    const file = await new Promise<File | null>((resolve) => {
      picker.onchange = () => resolve(picker.files?.[0] ?? null);
      picker.oncancel = () => resolve(null);
      picker.click();
    });
    if (!file) return null;
    if (file.size > 25 * 1024 * 1024) throw new Error('Scegli un file di backup fino a 25 MB.');
    return await file.text();
  } finally {
    picker.remove();
  }
}
