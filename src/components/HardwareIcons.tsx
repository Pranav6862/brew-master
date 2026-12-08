import React from 'react';

interface HardwareIconProps {
  className?: string;
  selected?: boolean;
  active?: boolean; // brewing or grinding right now
}

export const MachineAres90 = React.memo<HardwareIconProps>(({
  className = '',
  selected = false,
  active = false,
}) => (
  <svg viewBox="0 0 80 80" className={className} fill="none">
    <defs>
      <linearGradient id="metalA" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#E6E7E5" />
        <stop offset="50%" stopColor="#C8CAC7" />
        <stop offset="100%" stopColor="#A6A9A6" />
      </linearGradient>
    </defs>
    {/* Shadow */}
    <ellipse cx="40" cy="71" rx="18" ry="3.5" fill="rgba(0,0,0,0.09)" />
    {/* Base drip tray */}
    <rect x="23" y="62" width="34" height="8" rx="2" fill="#4B4F4D" />
    <rect x="25" y="62" width="30" height="2" rx="1" fill="#8A8E8B" />
    {/* Main column */}
    <rect x="25" y="14" width="30" height="48" rx="3" fill="url(#metalA)" stroke="#B7B9B6" strokeWidth="0.8" />
    {/* Top screen + animated status LEDs */}
    <rect x="30" y="18" width="20" height="9" rx="1.5" fill="#2A2D2B" />
    <circle cx="35" cy="22.5" r="1.2" fill={active ? '#FFFFFF' : '#9AC0AE'}>
      {(selected || active) && (
        <animate attributeName="opacity" values="0.35;1;0.35" dur={active ? '0.6s' : '1.8s'} repeatCount="indefinite" />
      )}
    </circle>
    <circle cx="39" cy="22.5" r="1.2" fill="#9AC0AE">
      {(selected || active) && (
        <animate attributeName="opacity" values="0.35;1;0.35" dur={active ? '0.6s' : '1.8s'} begin="0.2s" repeatCount="indefinite" />
      )}
    </circle>
    <circle cx="43" cy="22.5" r="1.2" fill={active ? '#E8C594' : '#9AC0AE'}>
      {(selected || active) && (
        <animate attributeName="opacity" values="0.35;1;0.35" dur={active ? '0.6s' : '1.8s'} begin="0.4s" repeatCount="indefinite" />
      )}
    </circle>

    {/* Group head */}
    <rect x="33" y="34" width="14" height="8" rx="1.5" fill="#8D918E" />
    <rect x="36" y="42" width="8" height="4" rx="1" fill="#3D403E" />
    {/* Portafilter handle (subtle tilt when active) */}
    <g>
      <rect x="44" y="42.5" width="15" height="3" rx="1.5" fill="#252726" />
      {selected && (
        <animateTransform
          attributeName="transform"
          type="translate"
          values="0 0; 1 0; 0 0"
          dur="2.2s"
          repeatCount="indefinite"
        />
      )}
    </g>

    {/* Live Espresso Pour Stream when active */}
    {active && (
      <g>
        <line x1="40" y1="46" x2="40" y2="54" stroke="#7A4F2B" strokeWidth="1.6" strokeDasharray="3 2">
          <animate attributeName="stroke-dashoffset" values="5;0" dur="0.35s" repeatCount="indefinite" />
        </line>
      </g>
    )}

    {/* Cup */}
    <path d="M35 53H45L43.5 62H36.5L35 53Z" fill="#F8F8F6" stroke="#D3D5D2" strokeWidth="0.6" />

    {/* Steam wand + rising steam wisps when selected or active */}
    <path d="M27 33V52L24 55" stroke="#999D9A" strokeWidth="1.8" strokeLinecap="round" />
    {(selected || active) && (
      <g stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.8">
        <path d="M23 52 Q21 48 23 44">
          <animate attributeName="opacity" values="0;0.85;0" dur={active ? '1s' : '2.2s'} repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values="0 2; 0 -4" dur={active ? '1s' : '2.2s'} repeatCount="indefinite" />
        </path>
      </g>
    )}
  </svg>
));
MachineAres90.displayName = 'MachineAres90';

export const MachineSigmaLita = React.memo<HardwareIconProps>(({
  className = '',
  selected = false,
  active = false,
}) => (
  <svg viewBox="0 0 80 80" className={className} fill="none">
    <defs>
      <linearGradient id="ceramicBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="65%" stopColor="#ECECE9" />
        <stop offset="100%" stopColor="#D6D8D4" />
      </linearGradient>
    </defs>
    <ellipse cx="40" cy="67" rx="24" ry="4" fill="rgba(0,0,0,0.09)" />
    {/* Drip tray */}
    <rect x="17" y="57" width="44" height="8" rx="2.5" fill="#2B2D2C" />
    <rect x="20" y="57" width="38" height="2" rx="1" fill="#919692" />
    {/* White sculpted espresso body */}
    <path d="M18 24C18 20.686 20.686 18 24 18H56C59.314 18 62 20.686 62 24V57H36V42H18V24Z" fill="url(#ceramicBody)" stroke="#D4D6D2" strokeWidth="0.8" />
    {/* Top rail */}
    <rect x="22" y="16" width="36" height="3" rx="1.5" fill="#B5B8B4" />

    {/* Analog Pressure Gauge with sweeping needle */}
    <circle cx="29" cy="28" r="5" fill="#FFFFFF" stroke="#B6BBB7" strokeWidth="1" />
    <g>
      <line x1="29" y1="28" x2="32" y2="25" stroke={active ? '#5E8A74' : '#7A9D8C'} strokeWidth="1.3" strokeLinecap="round" />
      {(selected || active) && (
        <animateTransform
          attributeName="transform"
          type="rotate"
          values={active ? '-35 29 28; 45 29 28; 15 29 28; -35 29 28' : '-10 29 28; 15 29 28; -10 29 28'}
          dur={active ? '1.4s' : '3s'}
          repeatCount="indefinite"
        />
      )}
    </g>

    {/* Group & portafilter */}
    <rect x="23" y="42" width="12" height="5" rx="1" fill="#7D827F" />
    <rect x="20" y="44" width="14" height="3.2" rx="1.6" fill="#232524" />

    {/* Espresso drop stream when active */}
    {active && (
      <line x1="29.5" y1="47" x2="29.5" y2="51" stroke="#6E4423" strokeWidth="1.5" strokeDasharray="2 1.5">
        <animate attributeName="stroke-dashoffset" values="3.5;0" dur="0.3s" repeatCount="indefinite" />
      </line>
    )}

    {/* Cup + subtle aroma steam */}
    <rect x="25" y="50" width="9" height="7" rx="1.5" fill="#F4F5F2" stroke="#C8CCC8" strokeWidth="0.6" />
    {(selected || active) && (
      <path d="M29.5 49.5 Q31 46 29.5 43" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.7">
        <animate attributeName="opacity" values="0;0.7;0" dur="1.6s" repeatCount="indefinite" />
      </path>
    )}

    {/* Rotary PID knob with glowing indicator */}
    <circle cx="52" cy="30" r="3.5" fill="#323533" />
    <circle cx="52" cy="30" r="1.4" fill={active ? '#FFFFFF' : '#8AA99B'}>
      {(selected || active) && (
        <animate attributeName="r" values="1.1;1.7;1.1" dur="1.4s" repeatCount="indefinite" />
      )}
    </circle>
  </svg>
));
MachineSigmaLita.displayName = 'MachineSigmaLita';

export const GrinderAres = React.memo<HardwareIconProps>(({
  className = '',
  selected = false,
  active = false,
}) => (
  <svg viewBox="0 0 80 80" className={className} fill="none">
    <ellipse cx="40" cy="71" rx="16" ry="3" fill="rgba(0,0,0,0.09)" />
    {/* Hopper */}
    <path d="M29 12H51L47 28H33L29 12Z" fill="#3A3D3B" fillOpacity="0.82" stroke="#222423" strokeWidth="0.8" />
    <rect x="28" y="10" width="24" height="3" rx="1.5" fill="#222423" />

    {/* Animated Coffee Beans inside hopper */}
    <g fill="#7A5B43">
      <circle cx="36" cy="20" r="1.8">
        {(selected || active) && (
          <animate attributeName="cy" values="18;24;18" dur={active ? '0.35s' : '2.4s'} repeatCount="indefinite" />
        )}
      </circle>
      <circle cx="43" cy="22" r="1.8">
        {(selected || active) && (
          <animate attributeName="cy" values="23;17;23" dur={active ? '0.4s' : '2.4s'} repeatCount="indefinite" />
        )}
      </circle>
      <circle cx="40" cy="25" r="1.7">
        {active && (
          <animate attributeName="cx" values="38;42;38" dur="0.25s" repeatCount="indefinite" />
        )}
      </circle>
    </g>

    {/* Collar (pulses when grinding) */}
    <rect x="31" y="28" width="18" height="5" rx="1.5" fill={active ? '#A9C8B8' : '#8BA99B'} />
    {/* Tall body */}
    <g>
      <rect x="30" y="33" width="20" height="30" rx="2.5" fill="#2B2D2C" />
      {active && (
        <animateTransform
          attributeName="transform"
          type="translate"
          values="-0.6 0; 0.6 0; -0.6 0"
          dur="0.09s"
          repeatCount="indefinite"
        />
      )}
    </g>
    {/* Chute */}
    <path d="M37 42H43L44 49H36L37 42Z" fill="#B6BAB7" />

    {/* Falling ground particles when grinding */}
    {(selected || active) && (
      <g fill="#5C402B">
        <circle cx="39" cy="50" r="0.9">
          <animate attributeName="cy" values="49;54" dur={active ? '0.28s' : '1.4s'} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur={active ? '0.28s' : '1.4s'} repeatCount="indefinite" />
        </circle>
        <circle cx="41.5" cy="51" r="0.9">
          <animate attributeName="cy" values="49;54" dur={active ? '0.28s' : '1.4s'} begin="0.14s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur={active ? '0.28s' : '1.4s'} begin="0.14s" repeatCount="indefinite" />
        </circle>
      </g>
    )}

    {/* Dosing cup */}
    <rect x="34" y="54" width="12" height="9" rx="1.5" fill="#C9CCC9" />
    {/* Base */}
    <rect x="26" y="63" width="28" height="6" rx="2" fill="#1D1F1E" />
  </svg>
));
GrinderAres.displayName = 'GrinderAres';

export const GrinderMonolith = React.memo<HardwareIconProps>(({
  className = '',
  selected = false,
  active = false,
}) => (
  <svg viewBox="0 0 80 80" className={className} fill="none">
    <ellipse cx="40" cy="70" rx="19" ry="3.2" fill="rgba(0,0,0,0.09)" />
    {/* Single dose angled bellows (pumps down when active/selected) */}
    <g>
      <path d="M25 14L43 10L46 22L28 26L25 14Z" fill="#222423" />
      {(selected || active) && (
        <animateTransform
          attributeName="transform"
          type="translate"
          values="0 0; 0.8 2.4; 0 0"
          dur={active ? '0.45s' : '2.2s'}
          repeatCount="indefinite"
        />
      )}
    </g>

    {/* Tilted monolith body */}
    <path d="M28 24L47 20L52 60L33 60L28 24Z" fill="#1C1E1D" />

    {/* Spinning burr calibration dial */}
    <circle cx="38" cy="34" r="4.2" fill="#A6AAA7" />
    <g>
      <line x1="38" y1="34" x2="38" y2="30.5" stroke="#1C1E1D" strokeWidth="1.1" strokeLinecap="round" />
      {(selected || active) && (
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 38 34"
          to="360 38 34"
          dur={active ? '0.5s' : '4s'}
          repeatCount="indefinite"
        />
      )}
    </g>
    <circle cx="38" cy="34" r="1.4" fill="#8BA99B" />

    {/* Angled chute + falling grounds */}
    <path d="M44 43L57 48L55 52L43 47Z" fill="#C4C8C5" />
    {(selected || active) && (
      <circle cx="56" cy="52" r="1" fill="#63452E">
        <animate attributeName="cy" values="51;57" dur={active ? '0.26s' : '1.3s'} repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0" dur={active ? '0.26s' : '1.3s'} repeatCount="indefinite" />
      </circle>
    )}

    {/* Base & catch cup */}
    <rect x="25" y="60" width="30" height="8" rx="2.5" fill="#292B2A" />
    <rect x="35" y="54" width="10" height="6" rx="1" fill="#8D928F" />
  </svg>
));
GrinderMonolith.displayName = 'GrinderMonolith';

export const KettleKyoto = React.memo<HardwareIconProps>(({
  className = '',
  selected = false,
  active = false,
}) => (
  <svg viewBox="0 0 80 80" className={className} fill="none">
    <ellipse cx="40" cy="69" rx="21" ry="3.2" fill="rgba(0,0,0,0.09)" />
    {/* Base with glowing heating LED */}
    <rect x="24" y="60" width="34" height="6" rx="2" fill="#232524" />
    {(selected || active) && (
      <circle cx="41" cy="63" r="1.4" fill="#9DC4B0">
        <animate attributeName="opacity" values="0.4;1;0.4" dur="1.2s" repeatCount="indefinite" />
      </circle>
    )}

    {/* Kettle body */}
    <path d="M27 32H51L54 58H24L27 32Z" fill="#2A2C2B" />
    <rect x="31" y="29" width="16" height="3" rx="1.5" fill="#8BA99B" />
    <circle cx="39" cy="27" r="2.5" fill="#9A7B5C" />
    {/* Gooseneck spout */}
    <path d="M25 53C17 51 16 39 14 29" stroke="#2A2C2B" strokeWidth="3" strokeLinecap="round" />

    {/* Curly steam plumes rising from gooseneck spout */}
    {(selected || active) && (
      <g stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round">
        <path d="M14 26 Q11 22 14 18">
          <animate attributeName="opacity" values="0;0.85;0" dur={active ? '0.9s' : '2.1s'} repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values="0 2; 0 -4" dur={active ? '0.9s' : '2.1s'} repeatCount="indefinite" />
        </path>
      </g>
    )}

    {/* Handle */}
    <path d="M51 35C59 35 61 45 54 52" stroke="#9A7B5C" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
));
KettleKyoto.displayName = 'KettleKyoto';
