interface LogoProps {
  size?: 'small' | 'large' | 'xl'
  className?: string
  alt?: string
  loading?: 'lazy' | 'eager'
}

/**
 * The real logo (orange circular mark with the letters "LESUA"). The app name
 * is Lesua (English) / ለሷ (Amharic), so the accessible name is Lesua.
 */
export function Logo({ size = 'small', className = '', alt = 'Lesua', loading = 'lazy' }: LogoProps) {
  const dimensions = size === 'xl' ? 128 : size === 'large' ? 96 : 40
  const sizeClass =
    size === 'xl'
      ? 'h-[clamp(64px,11vh,112px)] w-[clamp(64px,11vh,112px)]'
      : size === 'large'
        ? 'h-24 w-24'
        : 'h-10 w-10'
  return (
    <img
      src="/logo.webp"
      alt={alt}
      width={dimensions}
      height={dimensions}
      loading={loading}
      decoding="async"
      className={`${sizeClass} shrink-0 rounded-full object-cover ${className}`}
    />
  )
}
