import React, {useEffect, useState} from 'react';
import {getUIStrings, type Language} from '../game/i18n';

interface DicePairProps {
  dice: [number, number] | null;
  rollKey: number;
  isRolling: boolean;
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

const SingleDie: React.FC<{
  value: number;
  rolling: boolean;
  variant: 'left' | 'right';
}> = ({value, rolling, variant}) => {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const animClass = rolling
    ? variant === 'left'
      ? 'animate-dice-tumble-a'
      : 'animate-dice-tumble-b'
    : 'animate-dice-settle';

  return (
    <svg
      viewBox="0 0 100 100"
      className={`w-11 h-11 sm:w-12 sm:h-12 drop-shadow-sm select-none will-change-transform ${animClass}`}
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

export const DicePair: React.FC<DicePairProps> = ({dice, rollKey, isRolling, lang}) => {
  const [displayFaces, setDisplayFaces] = useState<[number, number]>(dice ?? [1, 6]);
  const t = getUIStrings(lang);

  useEffect(() => {
    if (!isRolling) {
      setDisplayFaces(dice ?? [1, 6]);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayFaces(dice ?? [1, 6]);
      return;
    }

    // Rapidly tumble intermediate faces while rolling
    const interval = window.setInterval(() => {
      setDisplayFaces([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 65);

    return () => window.clearInterval(interval);
  }, [isRolling, dice, rollKey]);

  const [d1, d2] = isRolling ? displayFaces : (dice ?? [1, 6]);
  const isDoubles = !isRolling && dice !== null && dice[0] === dice[1];

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        key={`${rollKey}-${isRolling ? 'r' : 's'}`}
        className={`flex items-center gap-2.5 ${dice || isRolling ? '' : 'opacity-55'}`}
      >
        <SingleDie value={d1} rolling={isRolling} variant="left" />
        <SingleDie value={d2} rolling={isRolling} variant="right" />
      </div>
      <div className="text-xs font-medium text-[#13261E]/80 font-num min-h-[16px]">
        {isRolling ? (
          <span>{t.rollingDice}</span>
        ) : dice ? (
          <span>
            {t.totalLabel} {dice[0] + dice[1]}
            {isDoubles ? ` · ${t.doublesLabel}` : ''}
          </span>
        ) : (
          <span className="text-[#13261E]/55">{t.readyToRoll}</span>
        )}
      </div>
    </div>
  );
};
