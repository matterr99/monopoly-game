import React from 'react';
import type {TokenId} from '../game/types';

interface TokenIconProps {
  token: TokenId;
  color: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  ring?: boolean;
  title?: string;
}

const SIZE_MAP = {
  xs: 'w-4 h-4 p-0.5',
  sm: 'w-5 h-5 p-0.5',
  md: 'w-7 h-7 p-1',
  lg: 'w-9 h-9 p-1.5',
};

function renderGlyph(token: TokenId) {
  switch (token) {
    case 'top_hat':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full fill-current">
          <rect x="6" y="4" width="12" height="12" rx="1.5" />
          <rect x="6" y="13" width="12" height="2" fill="rgba(0,0,0,0.28)" />
          <rect x="3" y="16" width="18" height="3.2" rx="1.6" />
        </svg>
      );
    case 'dog':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full fill-current">
          <path d="M5 10l2-4 2 3h6l2-2 2 2-1.5 3.5V19h-2.5v-3.5H10V19H7.5v-4.5L5 13.5V10z" />
        </svg>
      );
    case 'car':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full fill-current">
          <path d="M4 13l2-5h10l3 5v4h-2a2 2 0 11-4 0H9a2 2 0 11-4 0H3v-4h1zm3.5-3.2L6.4 13h10.2l-1.6-3.2H7.5z" />
        </svg>
      );
    case 'ship':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full fill-current">
          <path d="M10 4h4v3h2v4H8V7h2V4zm-7 9h18l-2.5 5.5H5.5L3 13z" />
        </svg>
      );
    case 'thimble':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full fill-current">
          <path d="M8 5a4 4 0 018 0l2 12H6L8 5zm-3 13h14v2H5v-2z" />
        </svg>
      );
    case 'boot':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full fill-current">
          <path d="M7 4h6v8.5l4.8 1.8a2 2 0 011.2 1.9V19H5v-2.5h2V4z" />
        </svg>
      );
  }
}

export const TokenIcon: React.FC<TokenIconProps> = ({
  token,
  color,
  size = 'md',
  ring = true,
  title,
}) => {
  return (
    <span
      title={title}
      className={`inline-flex items-center justify-center rounded-full text-white shrink-0 shadow-sm ${
        SIZE_MAP[size]
      } ${ring ? 'ring-2 ring-white/90' : ''}`}
      style={{backgroundColor: color}}
    >
      {renderGlyph(token)}
    </span>
  );
};
