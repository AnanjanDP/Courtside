export function CourtIllustration() {
  return (
    <svg className="court-art" viewBox="0 0 560 340" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="court-glow">
          <stop stopColor="#f4793b" stopOpacity=".26" />
          <stop offset="1" stopColor="#f4793b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ball-fill" cx=".32" cy=".24" r=".85">
          <stop stopColor="#ffab68" />
          <stop offset=".55" stopColor="#f4793b" />
          <stop offset="1" stopColor="#bc4824" />
        </radialGradient>
        <clipPath id="ball-clip"><circle cx="292" cy="155" r="70" /></clipPath>
        <pattern id="court-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" stroke="#a7b8c9" strokeOpacity=".1" />
        </pattern>
      </defs>
      <rect width="560" height="340" fill="url(#court-grid)" />
      <ellipse cx="300" cy="164" rx="250" ry="165" fill="url(#court-glow)" />
      <g transform="translate(58 85) matrix(1 .27 -.78 .58 140 0)" stroke="#fa874b" strokeWidth="2" opacity=".68">
        <rect width="300" height="200" rx="2" />
        <path d="M150 0V200 M0 62H62V138H0 M300 62H238V138H300" />
        <circle cx="150" cy="100" r="33" />
        <circle cx="62" cy="100" r="30" strokeDasharray="5 5" />
        <circle cx="238" cy="100" r="30" strokeDasharray="5 5" />
        <path d="M0 20H22C105 20 105 180 22 180H0 M300 20H278C195 20 195 180 278 180H300" />
        <path d="M12 82V118 M288 82V118" strokeWidth="4" />
      </g>
      <ellipse cx="294" cy="234" rx="74" ry="15" fill="#0a1726" opacity=".65" />
      <circle cx="292" cy="155" r="70" fill="url(#ball-fill)" />
      <g clipPath="url(#ball-clip)" stroke="#6e2d19" strokeWidth="3.4">
        <path d="M213 141C250 147 303 166 371 190 M263 77C293 121 317 181 326 232 M222 91C275 114 282 150 275 183C270 205 259 218 245 231 M352 95C314 121 311 151 321 178C330 199 345 212 361 218" />
      </g>
      <circle cx="292" cy="155" r="70" stroke="#ff9a57" strokeOpacity=".65" />
      <g stroke="#f68a50" strokeWidth="1" opacity=".6">
        <path d="M39 43h15m-7-7v14 M496 272h15m-7-7v14 M465 48h32 M481 40v16" />
      </g>
    </svg>
  );
}
