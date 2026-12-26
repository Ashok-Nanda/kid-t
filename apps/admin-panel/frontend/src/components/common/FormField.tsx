'use client';

import React from 'react';

export function RequiredStar() {
  return (
    <span className="ml-0.5 font-bold text-rose-500" aria-hidden="true">
      *
    </span>
  );
}

export function FieldLabel({
  htmlFor,
  required = false,
  children,
  className = '',
}: {
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-1 block text-xs font-semibold text-slate-700 ${className}`}
    >
      {children}
      {required && <RequiredStar />}
    </label>
  );
}
