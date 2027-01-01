import React from 'react';
import {getUIStrings, type Language} from '../game/i18n';

interface DicePairProps {
  dice: [number, number] | null;
  rollKey: number;
  lang: Language;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const SingleDie: React.FC<{value: number}> = ({value}) => {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  return (
    <svg
      viewBox="0 0 100 100"
      className="w-11 h-11 sm:w-12 sm:h-12 drop-shadow-sm select-none"
      aria-label={`${value}`}
    >
      <rect
        x="4"
        y="4"
        width="92"
        height="92"
        rx="18"
        fill="#FAFBF7"
        stroke="#13261E"
        strokeWidth="5"
      />
      <rect
        x="9"
        y="9"
        width="82"
        height="82"
        rx="14"
        fill="none"
        stroke="#D9E2D4"
        strokeWidth="2"
      />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r="9"
          fill={value === 1 ? '#B91C1C' : '#13261E'}
        />
      ))}
    </svg>
  );
};

export const DicePair: React.FC<DicePairProps> = ({dice, rollKey, lang}) => {
  const [d1, d2] = dice ?? [1, 6];
  const isDoubles = dice !== null && d1 === d2;
  const t = getUIStrings(lang);

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        key={rollKey}
        className={`flex items-center gap-2.5 ${dice ? 'animate-dice-pop' : 'opacity-65'}`}
      >
        <SingleDie value={d1} />
        <SingleDie value={d2} />
      </div>
      {dice && (
        <div className="text-xs font-medium text-[#13261E]/80 font-num">
          {t.totalLabel} {d1 + d2}
          {isDoubles ? ` · ${t.doublesLabel}` : ''}
        </div>
      )}
    </div>
  );
};
