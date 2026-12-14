import React from 'react';

interface BrandEmblemProps {
  className?: string;
}

export const BrandEmblem: React.FC<BrandEmblemProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Outer hexagonal honeycomb crest */}
    <path
      d="M24 3L42.1865 13.5V34.5L24 45L5.81347 34.5V13.5L24 3Z"
      fill="#650D1B"
      stroke="#D4AF37"
      strokeWidth="2"
    />
    {/* Catering cloche dome */}
    <path
      d="M13.5 29.5C13.5 23.701 18.201 19 24 19C29.799 19 34.5 23.701 34.5 29.5H13.5Z"
      stroke="#D4AF37"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    {/* Cloche platter base */}
    <path
      d="M11 32.5H37"
      stroke="#D4AF37"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    {/* Golden honey drop finial atop cloche */}
    <path
      d="M24 10.5C24 10.5 27.2 14.3 27.2 16.4C27.2 18.1673 25.7673 19.6 24 19.6C22.2327 19.6 20.8 18.1673 20.8 16.4C20.8 14.3 24 10.5 24 10.5Z"
      fill="#D4AF37"
    />
    {/* Subtle honey shimmer line inside dome */}
    <path
      d="M17.5 26.5C18.3 24.4 20.1 22.8 22.3 22.3"
      stroke="#FFF8ED"
      strokeWidth="1.35"
      strokeLinecap="round"
      opacity="0.75"
    />
  </svg>
);
