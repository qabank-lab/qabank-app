import { useId } from 'react';

interface QABankLogoProps {
  compact?: boolean;
}

export function QABankLogo({ compact = false }: QABankLogoProps) {
  const gradientId = useId();
  const checkGradientId = useId();

  return (
    <div className="inline-flex items-center gap-3 select-none whitespace-nowrap shrink-0">
      <svg
        width={compact ? 32 : 40}
        height={compact ? 32 : 40}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="4"
            y1="4"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
          <linearGradient
            id={checkGradientId}
            x1="13"
            y1="20"
            x2="35"
            y2="35"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>

        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10"
          fill="#1E293B"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.25"
          strokeOpacity="0.45"
        />

        <path
          d="M29.8 25.1C28.1 28.6 24.4 31 20 31C13.9 31 9 26.1 9 20C9 13.9 13.9 9 20 9C26.1 9 31 13.9 31 20C31 20.6 30.95 21.2 30.85 21.8"
          stroke={`url(#${gradientId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        <path
          d="M15.8 20.4L19.1 23.7L25.4 16.9"
          stroke={`url(#${checkGradientId})`}
          strokeWidth="2.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 25.5L31.4 31.4"
          stroke={`url(#${gradientId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>

      <span
        className={`font-bold tracking-[0.06em] text-white ${
          compact ? 'text-[15px]' : 'text-lg'
        }`}
      >
        QA BANK{' '}
        <span className="bg-gradient-to-r from-[#10B981] to-[#0EA5E9] bg-clip-text text-transparent">
          LAB
        </span>
      </span>
    </div>
  );
}
