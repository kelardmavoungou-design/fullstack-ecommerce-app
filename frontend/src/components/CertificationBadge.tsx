import { CheckCircle } from "lucide-react";

interface CertificationBadgeProps {
  isCertified?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function CertificationBadge({ 
  isCertified = false, 
  size = 'md',
  showText = false,
  className = ''
}: CertificationBadgeProps) {
  if (!isCertified) return null;

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  const iconSizeClasses = {
    sm: 'h-2.5 w-2.5',
    md: 'h-3 w-3',
    lg: 'h-3.5 w-3.5'
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div 
        className={`flex items-center justify-center ${sizeClasses[size]} rounded-full bg-blue-500`}
        title="Boutique certifiée"
        aria-label="Boutique certifiée"
      >
        <CheckCircle className={`${iconSizeClasses[size]} text-white fill-white`} />
      </div>
      {showText && (
        <span className="text-sm text-gray-600">Boutique vérifiée</span>
      )}
    </div>
  );
}

