import React from "react";

const shapes = {
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  location: (
    <>
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
    </>
  ),
  moon: <path d="M20.2 15.4A8.4 8.4 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" />,
  sunrise: (
    <>
      <path d="M3 18h18M5 22h14M7 14a5 5 0 0 1 10 0M12 2v2m-7 2 1.5 1.5M19 6l-1.5 1.5M2 12h2m16 0h2" />
    </>
  ),
  sunset: (
    <>
      <path d="M3 18h18M5 22h14M7 18a5 5 0 0 1 10 0M12 2v2m-7 2 1.5 1.5M19 6l-1.5 1.5M2 12h2m16 0h2" />
    </>
  ),
  droplet: (
    <path d="M12 22a7 7 0 0 0 7-7c0-4-7-13-7-13S5 11 5 15a7 7 0 0 0 7 7Z" />
  ),
  wind: (
    <>
      <path d="M3 8h12a3 3 0 1 0-3-3M2 12h16a3 3 0 1 1-3 3M4 16h6a3 3 0 1 1-3 3" />
    </>
  ),
  pressure: (
    <>
      <path d="M4.9 19a9 9 0 1 1 14.2 0M12 13l4-4M7 19h10" />
      <circle cx="12" cy="13" r="1" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  cloud: (
    <path d="M20 16.2A4.5 4.5 0 0 0 18.5 7.5 6.5 6.5 0 0 0 6 9a4 4 0 0 0 .5 8H19" />
  ),
  cloudSun: (
    <>
      <path d="M12 4V2m-5 4L5.5 4.5M4 11H2m10 1a5 5 0 0 1 5 5H7a5 5 0 0 1 5-5Z" />
      <path d="M19 18.2a3.7 3.7 0 0 0-1.7-7 5.3 5.3 0 0 0-10.2.7A3.1 3.1 0 0 0 7.5 18H19Z" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  thermometer: <path d="M14 14.8V5a3 3 0 0 0-6 0v9.8a5 5 0 1 0 6 0Z" />,
  rain: (
    <>
      <path d="M20 15.5a4.5 4.5 0 0 0-1.5-8.8A6.5 6.5 0 0 0 6 8a4 4 0 0 0 .5 8H19" />
      <path d="m8 19-1 2m6-2-1 2m6-2-1 2" />
    </>
  ),
  arrowUp: <path d="M12 19V5m-6 6 6-6 6 6" />,
  arrowDown: <path d="M12 5v14m6-6-6 6-6-6" />,
};

const Icon = ({ name, size = 18, className }) => (
  <svg
    aria-hidden="true"
    className={className}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {shapes[name] || shapes.cloud}
  </svg>
);

export default Icon;
