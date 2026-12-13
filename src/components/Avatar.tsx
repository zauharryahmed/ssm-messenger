import React from 'react';
import { getInitials } from '../utils/pinUtils';

interface AvatarProps {
  name: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  showOnlineIndicator?: boolean;
}

const SIZE_MAP = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-2xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  color = '#008069',
  size = 'md',
  isOnline = false,
  showOnlineIndicator = false,
}) => {
  return (
    <div className="relative inline-flex shrink-0 select-none">
      <div
        className={`${SIZE_MAP[size]} rounded-full flex items-center justify-center font-display font-semibold text-white tracking-tight shadow-xs`}
        style={{ backgroundColor: color }}
        aria-hidden="true"
      >
        {getInitials(name)}
      </div>
      {showOnlineIndicator && isOnline && (
        <span
          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#25D366] ring-2 ring-white"
          title="Online"
        />
      )}
    </div>
  );
};
