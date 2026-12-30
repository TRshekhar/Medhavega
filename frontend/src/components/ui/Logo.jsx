import { Link } from 'react-router-dom';
import { site } from '../../config/site';
import { ROUTES } from '../../config/routes';

export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="6" fill="#101827" />
      <path
        d="M56 73V33L77 55L97 33L115 55V73"
        transform="translate(5.2 8.2) scale(0.3) translate(-56 -33)"
        fill="none"
        stroke="#72A2FF"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Logo({ to = ROUTES.landing }) {
  return (
    <Link
      to={to}
      aria-label={`${site.brand.name} home`}
      className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-ink no-underline"
    >
      <LogoMark />
      {site.brand.name}
    </Link>
  );
}
