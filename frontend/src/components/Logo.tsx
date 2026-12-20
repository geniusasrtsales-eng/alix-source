import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  textClassName?: string;
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 36,
  showText = false,
  textClassName = 'text-2xl font-bold tracking-wider font-sans text-alix-navy dark:text-white',
}) => {
  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Official ALIX Blue-Green Orbiting A Symbol supplied by project owner */}
      <img
        src="/logo.png"
        alt="ALIX Official Logo"
        width={size}
        height={size}
        style={{ width: `${size}px`, height: `${size}px` }}
        className="flex-shrink-0 object-contain rounded-xl drop-shadow"
      />

      {showText && (
        <span className={textClassName}>
          ALIX
        </span>
      )}
    </div>
  );
};
