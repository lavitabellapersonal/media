import { CARD_WIDTH, CARD_HEIGHT } from '@/lib/types';

interface CardShellProps {
  bg: string;
  fontFamily?: string;
  padding?: string | number;
  children: React.ReactNode;
}

/**
 * Shared outer wrapper for all card components.
 * Provides consistent dimensions, overflow clipping, and positioning context.
 */
export default function CardShell({ bg, fontFamily, padding, children }: CardShellProps) {
  return (
    <div style={{
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      position: 'relative',
      overflow: 'hidden',
      background: bg,
      fontFamily,
      padding,
    }}>
      {children}
    </div>
  );
}
