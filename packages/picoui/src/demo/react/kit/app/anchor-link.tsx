import { createLink } from '@tanstack/react-router';
import type { ComponentPropsWithRef } from 'react';

export { AnchorLink };

// A plain anchor in the root's look, as TanStack Router's docs make a link of their own.
function AnchorBase({ className, ...props }: ComponentPropsWithRef<'a'>) {
  return <a {...props} className={className === undefined ? 'app-kit__link' : `app-kit__link ${className}`} />;
}

/** A link of TanStack Router in the root's look (the accent): `<AnchorLink to="/projects/$id" params={{ id }}>`. */
const AnchorLink = /* @__PURE__ */ createLink(AnchorBase);
