// Settings are sent by DM on X, not through a form: the editors can check the
// DM really comes from the player. Every "Send your settings" link uses this.
export const DM_HANDLE = '@Eaglemees';
export const DM_URL = 'https://twitter.com/Eaglemees';

export default function DmLink({
  className,
  children,
  ariaLabel,
}: {
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
}) {
  return (
    <a
      href={DM_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </a>
  );
}
