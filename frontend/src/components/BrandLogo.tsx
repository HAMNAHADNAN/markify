type BrandLogoProps = {
  variant?: 'icon' | 'full';
  className?: string;
  alt?: string;
};

export default function BrandLogo({
  variant = 'icon',
  className = '',
  alt,
}: BrandLogoProps) {
  const src = variant === 'full' ? '/markify-logo.png' : '/markify-logo-icon.png';
  const fallbackAlt = variant === 'full' ? 'Markify logo' : 'Markify icon';

  return <img src={src} alt={alt || fallbackAlt} className={className} />;
}
