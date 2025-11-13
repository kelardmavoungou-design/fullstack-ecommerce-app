
interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  textColor?: string;
  className?: string;
  onClick?: () => void;
}

const sizeClasses = {
  sm: 'h-16 w-auto',
  md: 'h-24 w-auto', 
  lg: 'h-32 w-auto',
  xl: 'h-40 w-auto'
};

export function Logo({ 
  size = 'md', 
  showText = false, 
  textColor = 'text-somba-primary',
  className = '',
  onClick 
}: LogoProps) {
  const logoElement = (
    <div className={`flex items-center ${className}`}>
      <img 
        src="/src/img/logos.png" 
        alt="SOMBA Logo" 
        className={sizeClasses[size]}
      />
      {showText && (
        <span className={`text-3xl font-bold ${textColor}`}>
          SOMBA
        </span>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button onClick={onClick} className="hover:opacity-80 transition-opacity">
        {logoElement}
      </button>
    );
  }

  return logoElement;
}
