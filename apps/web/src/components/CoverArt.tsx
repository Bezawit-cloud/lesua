/**
 * Flat illustrations for the first screen, home, Binawkew, Opportunities and
 * the cover. They are local SVG files, never remote photos and never real
 * people. Each is well under 30 KB and loaded lazily with descriptive alt text.
 */

interface IllustrationProps {
  className?: string
  alt: string
}

function Illustration({
  file,
  alt,
  className = '',
}: IllustrationProps & { file: string }) {
  return (
    <img
      src={`/illustrations/${file}.svg`}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
    />
  )
}

export function LaptopWoman(props: IllustrationProps) {
  return <Illustration file="laptop-woman" {...props} />
}

export function SewingWorkshop(props: IllustrationProps) {
  return <Illustration file="sewing-workshop" {...props} />
}

export function MarketStall(props: IllustrationProps) {
  return <Illustration file="market-stall" {...props} />
}

export function SavingsNotebook(props: IllustrationProps) {
  return <Illustration file="savings-notebook" {...props} />
}

export function StudentBooks(props: IllustrationProps) {
  return <Illustration file="student-books" {...props} />
}
