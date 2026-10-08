import type { AnchorHTMLAttributes, ReactNode } from 'react';

export function ExternalLink({
  children,
  href,
  ...props
}: {
  children: ReactNode;
  href: string;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  if (!isSafeExternalUrl(href)) {
    return <span>{children}</span>;
  }

  return (
    <a {...props} href={href} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}

function isSafeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
