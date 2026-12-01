import Link from 'next/link';

interface PaginationButtonProps {
  page: number | null;
  isDisabled: boolean;
  isActive?: boolean;
  url?: string;
  onClick?: (page: number) => void;
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}

export function PaginationButton({
  page,
  isDisabled,
  isActive = false,
  url,
  onClick,
  children,
  className = '',
  ariaLabel,
}: PaginationButtonProps) {
  const baseStyles =
    'rounded-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30';

  const getStyles = () => {
    if (isActive) {
      return `${baseStyles} px-4 py-2 bg-foreground text-background`;
    }

    if (isDisabled) {
      return `${baseStyles} glass-card p-2.5 text-muted-foreground cursor-not-allowed opacity-60`;
    }

    return `${baseStyles} glass-card p-2.5 text-foreground hover:bg-muted/60`;
  };

  const styles = `${getStyles()} ${className}`;

  // onClick 핸들러가 있으면 button
  if (onClick && page) {
    return (
      <button onClick={() => onClick(page)} disabled={isDisabled} className={styles} aria-label={ariaLabel}>
        {children}
      </button>
    );
  }

  // URL이 있고 disabled가 아니면 Link
  if (url && !isDisabled) {
    return (
      <Link href={url} prefetch={false} className={styles} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }

  // disabled 상태면 button
  return (
    <button disabled className={styles} aria-label={ariaLabel}>
      {children}
    </button>
  );
}
