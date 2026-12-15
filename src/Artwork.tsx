import { useId } from 'react'

// Two punched test cards on a calibrated isometric grid.
export function Artwork() {
  const id = useId().replaceAll(':', '')
  const ref = (key: string) => 'url(#' + id + key + ')'
  const plate =
    'M -98 0 Q -106 -5 -98 -10 L -15 -55 Q 0 -63 15 -55 L 98 -10 Q 106 -5 98 0 L 15 45 Q 0 53 -15 45 Z'
  const side =
    'M -102 -5 V 3 Q -102 6 -98 8 L -15 53 Q 0 61 15 53 L 98 8 Q 102 6 102 3 V -5 Q 102 -2 98 0 L 15 45 Q 0 53 -15 45 L -98 0 Q -102 -2 -102 -5Z'
  return (
    <svg
      viewBox="0 0 380 212"
      className="art"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={id + 'aura'}>
          <stop stopColor="#ff6822" stopOpacity=".43" />
          <stop offset=".55" stopColor="#d64716" stopOpacity=".15" />
          <stop offset="1" stopColor="#d23a10" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + 'rgb'}>
          <stop stopColor="#5259ec" stopOpacity=".23" />
          <stop offset="1" stopColor="#3132a0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + 'fade'}>
          <stop offset=".16" stopColor="white" />
          <stop offset="1" />
        </radialGradient>
        <mask id={id + 'mask'}>
          <ellipse cx="190" cy="113" rx="230" ry="118" fill={ref('fade')} />
        </mask>
        <linearGradient id={id + 'edge'}>
          <stop stopColor="#5f200f" />
          <stop offset=".11" stopColor="#ff7128" />
          <stop offset=".45" stopColor="#8e320f" />
          <stop offset=".51" stopColor="#ff9b49" />
          <stop offset=".59" stopColor="#c13b0d" />
          <stop offset=".92" stopColor="#581f0b" />
          <stop offset="1" stopColor="#ff7538" />
        </linearGradient>
        <linearGradient id={id + 'copper'} x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#ffb463" />
          <stop offset=".37" stopColor="#ff843a" />
          <stop offset=".79" stopColor="#ea500e" />
          <stop offset="1" stopColor="#ff9b46" />
        </linearGradient>
        <linearGradient id={id + 'iron'} x1=".8" y1="1" x2=".2" y2="0">
          <stop stopColor="#221615" />
          <stop offset=".5" stopColor="#532310" />
          <stop offset="1" stopColor="#120f10" />
        </linearGradient>
        <pattern
          id={id + 'grid'}
          width="36"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0L36 20M0 20L36 0"
            fill="none"
            stroke="#d48757"
            strokeWidth=".52"
            opacity=".4"
          />
          <circle cx="18" cy="10" r="1" fill="#ee8345" />
        </pattern>
        <pattern
          id={id + 'dots'}
          width="3.4"
          height="3.4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(27)"
        >
          <circle cx="1" cy="1" r=".55" fill="#411812" />
        </pattern>
      </defs>
      <ellipse cx="127" cy="102" rx="131" ry="105" fill={ref('rgb')} />
      <ellipse cx="208" cy="101" rx="181" ry="113" fill={ref('aura')} />
      <path d="M0 0H380V212H0Z" fill={ref('grid')} mask={ref('mask')} />
      <g fill="none" stroke="#e57838" strokeWidth=".75">
        <ellipse
          cx="190"
          cy="120"
          rx="160"
          ry="72"
          strokeDasharray="2.5 5"
          opacity=".54"
        />
        <path d="M37 100h9m-4.5 -4.5v9M315 43h9m-4.5 -4.5v9M300 166h9m-4.5 -4.5v9M98 34h7m-3.5 -3.5v7" />
        <path
          d="M87 76v57m206 -57v57m-103 -21v73M190 13V65"
          strokeDasharray="3 4"
        />
      </g>
      <g transform="translate(190 134)">
        <path d={side} fill={ref('edge')} stroke="#ff803e" strokeWidth=".65" />
        <path d={plate} fill={ref('iron')} stroke="#ff9b56" strokeWidth="1.3" />
        <g transform="matrix(.92 .5 -.92 .5 0 -5)" stroke="#db6c33" fill="none">
          <rect
            x="-48"
            y="-48"
            width="96"
            height="96"
            rx="8"
            strokeDasharray="3 3"
          />
          {Array.from({ length: 6 }, (_, n) => (
            <path
              key={n}
              d={'M-36 ' + (n * 12 - 30) + 'h72'}
              strokeWidth="1.3"
            />
          ))}
        </g>
      </g>
      <g transform="translate(190 103)" fill="none" stroke="#ff7938">
        <path d={plate} opacity=".75" strokeDasharray="5 4" />
        <path
          d={plate}
          transform="scale(.86)"
          opacity=".55"
          strokeDasharray="1 3"
        />
      </g>
      <g transform="translate(190 74)">
        <path d={side} fill={ref('edge')} stroke="#ffa05b" strokeWidth=".7" />
        <path
          d={plate}
          fill={ref('copper')}
          stroke="#ffc386"
          strokeWidth="1.2"
        />
        <path d={plate} fill={ref('dots')} opacity=".61" />
        <g transform="matrix(.92 .5 -.92 .5 0 -5)" stroke="#63220c" fill="none">
          <rect
            x="-48"
            y="-48"
            width="96"
            height="96"
            rx="8"
            strokeWidth=".85"
          />
          <circle r="32" fill="#391606" stroke="#ffd199" strokeWidth="1.5" />
          <circle r="38" strokeDasharray="1 3" strokeWidth="1.6" />
          <path
            d="M-16 0L-5 11 17 -12"
            stroke="#ff9145"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="rotate(-42)"
          />
          {[-40, 40].flatMap((x) =>
            [-40, 40].map((y) => (
              <circle key={x + ',' + y} cx={x} cy={y} r="2" fill="#4a1909" />
            )),
          )}
        </g>
      </g>
      <g fill="#ff9144">
        {[
          [42, 133],
          [70, 73],
          [293, 89],
          [340, 98],
          [243, 182],
          [134, 177],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="1.8" />
        ))}
      </g>
    </svg>
  )
}
