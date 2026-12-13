import React, { useEffect, useState } from 'react';
import { getInitials } from '../utils/pinUtils';

interface AvatarProps {
  name: string;
  color?: string;
  photoURL?: string | null;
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
  photoURL = null,
  size = 'md',
  isOnline = false,
  showOnlineIndicator = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoURL]);

  const showImage = Boolean(photoURL && !imgFailed);

  return (
    <div className="relative inline-flex shrink-0 select-none">
      <div
        className={`${SIZE_MAP[size]} rounded-full flex items-center justify-center font-display font-semibold text-white tracking-tight shadow-xs overflow-hidden`}
        style={{ backgroundColor: color }}
        aria-hidden="true"
      >
        {showImage ? (
          <img
            src={photoURL!}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          getInitials(name)
        )}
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
