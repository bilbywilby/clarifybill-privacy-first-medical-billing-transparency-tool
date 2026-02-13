import React from 'react';
import { cn } from '@/lib/utils';
interface HuskyLogoProps {
  className?: string;
  size?: number | string;
}
export function HuskyLogo({ className, size = 24 }: HuskyLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("transition-all duration-300", className)}
    >
      {/* Ear Silhouettes */}
      <path
        d="M25 35 L35 10 L45 32 Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M75 35 L65 10 L55 32 Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
      />
      {/* Head Body */}
      <path
        d="M50 25 C30 25 20 40 20 60 C20 80 35 90 50 90 C65 90 80 80 80 60 C80 40 70 25 50 25Z"
        fill="currentColor"
      />
      {/* Eyes - cutout */}
      <circle cx="38" cy="55" r="4" fill="white" className="dark:fill-slate-900" />
      <circle cx="62" cy="55" r="4" fill="white" className="dark:fill-slate-900" />
      {/* Smiling Mouth - cutout */}
      <path
        d="M40 75 Q50 82 60 75"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        className="dark:stroke-slate-900"
      />
      {/* Nose */}
      <path
        d="M47 68 L53 68 L50 72 Z"
        fill="white"
        className="dark:fill-slate-900"
      />
      {/* Collar */}
      <path
        d="M25 80 L75 80 L72 85 L28 85 Z"
        fill="#0F766E" 
      />
      {/* 'D' Tag */}
      <path
        d="M50 82 L58 92 L42 92 Z"
        fill="#F59E0B"
      />
      <text
        x="50"
        y="90"
        fontSize="6"
        fontWeight="bold"
        fill="white"
        textAnchor="middle"
        style={{ pointerEvents: 'none' }}
      >
        D
      </text>
    </svg>
  );
}