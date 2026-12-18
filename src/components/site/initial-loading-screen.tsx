"use client";
import { useEffect, useState } from "react";
export function InitialLoadingScreen() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timeout = window.setTimeout(() => setVisible(false), reducedMotion ? 320 : 2780);
    return () => window.clearTimeout(timeout);
  }, []);
  if (!visible) return null;
  return (
    <div className="blue-home-loader-screen" role="status" aria-label="در حال آماده‌سازی فروشگاه بلو هوم">
      <div className="blue-home-loader-mark" aria-hidden="true">
        <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="blue-home-loader-blue" x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0" stopColor="#0878ef" /><stop offset="0.55" stopColor="#0750b6" /><stop offset="1" stopColor="#082f78" />
            </linearGradient>
            <linearGradient id="blue-home-loader-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#0b91fa" /><stop offset="1" stopColor="#062d80" />
            </linearGradient>
          </defs>
          <g fill="none" stroke="url(#blue-home-loader-blue)" strokeLinecap="round" strokeLinejoin="round">
            <path className="blue-home-loader-roof" d="M28 258 247 108q9-7 18 0l219 150" strokeWidth="34" />
            <path className="blue-home-loader-walls" d="M70 235v132M442 235v132" strokeWidth="22" />
          </g>
          <path className="blue-home-loader-chimney" d="M384 139h48q10 0 10 10v103l-58-39z" fill="url(#blue-home-loader-blue)" />
          <g className="blue-home-loader-fridge">
            <rect x="119" y="230" width="91" height="129" rx="8" fill="url(#blue-home-loader-blue)" />
            <path d="M164 232v125" stroke="#eaf4ff" strokeWidth="5" />
            <path d="M151 273v24M151 314v24M181 273v24M181 314v24" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          </g>
          <g className="blue-home-loader-washer">
            <rect x="218" y="258" width="101" height="102" rx="10" fill="url(#blue-home-loader-blue)" />
            <path d="M219 282h99" stroke="#fff" strokeWidth="6" />
            <circle cx="238" cy="271" r="4" fill="#fff" /><circle cx="289" cy="271" r="5" fill="#fff" /><circle cx="305" cy="271" r="5" fill="#fff" />
            <circle cx="269" cy="319" r="33" fill="url(#blue-home-loader-glass)" stroke="#fff" strokeWidth="9" />
            <circle cx="269" cy="319" r="23" fill="none" stroke="#78b8ff" strokeWidth="3" />
          </g>
          <g className="blue-home-loader-tv">
            <rect x="329" y="269" width="111" height="82" rx="8" fill="url(#blue-home-loader-glass)" stroke="#0750b6" strokeWidth="5" />
            <path d="M385 351v13M357 365h57" stroke="url(#blue-home-loader-blue)" strokeWidth="9" strokeLinecap="round" />
          </g>
          <path className="blue-home-loader-underline" d="M16 405c63-44 112-59 170-51 63 8 114 33 191 42 57 7 94-7 119-35-24 34-56 54-96 59-70 9-132-14-201-31-71-18-125-12-183 16z" fill="url(#blue-home-loader-blue)" />
        </svg>
        <span className="sr-only">BLUE HOME</span>
      </div>
    </div>
  );
}
