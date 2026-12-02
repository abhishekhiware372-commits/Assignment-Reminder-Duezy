export function AmbientWaveBackground() {
  return (
    <div
      id="duezy-ambient-bg"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#03060D]"
      aria-hidden="true"
    >
      {/* Slowly drifting blurred gradient light fields (electric blue, cyan, violet) */}
      <div
        className="animate-ambient-drift-a absolute -top-[16%] -left-[12%] w-[58vw] h-[58vw] min-w-[380px] min-h-[380px] rounded-full blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.30) 0%, rgba(29, 78, 216, 0.14) 45%, rgba(3, 6, 13, 0) 72%)',
        }}
      />
      <div
        className="animate-ambient-drift-b absolute top-[12%] -right-[14%] w-[54vw] h-[54vw] min-w-[360px] min-h-[360px] rounded-full blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(14, 165, 233, 0.10) 48%, rgba(3, 6, 13, 0) 74%)',
        }}
      />
      <div
        className="animate-ambient-drift-c absolute -bottom-[20%] left-[10%] w-[64vw] h-[48vw] min-w-[400px] min-h-[320px] rounded-full blur-[120px]"
        style={{
          background:
            'radial-gradient(circle, rgba(124, 58, 237, 0.20) 0%, rgba(37, 99, 235, 0.18) 42%, rgba(3, 6, 13, 0) 74%)',
        }}
      />
      <div
        className="animate-ambient-drift-a absolute top-[34%] left-[24%] w-[46vw] h-[42vw] min-w-[320px] min-h-[300px] rounded-full blur-[130px]"
        style={{
          animationDelay: '-8s',
          background:
            'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, rgba(56, 189, 248, 0.11) 44%, rgba(3, 6, 13, 0) 75%)',
        }}
      />

      {/* Layer 1: Deep translucent silk wave fill + primary luminous crest */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="animate-wave-a absolute inset-0 w-[116%] h-[116%] -left-[8%] -top-[4%] opacity-80"
        fill="none"
      >
        <defs>
          <linearGradient id="duezy-silk-fill-1" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.12" />
            <stop offset="45%" stopColor="#1D4ED8" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#03060D" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="duezy-wave-grad-1" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0" />
            <stop offset="28%" stopColor="#2563EB" stopOpacity="0.38" />
            <stop offset="62%" stopColor="#38BDF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="duezy-wave-grad-2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
            <stop offset="45%" stopColor="#60A5FA" stopOpacity="0.24" />
            <stop offset="80%" stopColor="#2563EB" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M-120 715 C 200 580, 520 845, 860 695 C 1180 555, 1340 760, 1560 650 L 1560 940 L -120 940 Z"
          fill="url(#duezy-silk-fill-1)"
        />
        <path
          d="M-120 715 C 200 580, 520 845, 860 695 C 1180 555, 1340 760, 1560 650"
          stroke="url(#duezy-wave-grad-1)"
          strokeWidth="2.5"
        />
        <path
          d="M-80 260 C 240 160, 480 420, 820 310 C 1140 205, 1320 380, 1540 260"
          stroke="url(#duezy-wave-grad-2)"
          strokeWidth="2"
        />
      </svg>

      {/* Layer 2: Mid-depth counter-drifting wave ribbon */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="animate-wave-b absolute inset-0 w-[118%] h-[118%] -left-[9%] -bottom-[6%] opacity-65"
        fill="none"
      >
        <defs>
          <linearGradient id="duezy-wave-fill-2" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
            <stop offset="55%" stopColor="#1D4ED8" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#03060D" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M-100 785 C 220 675, 490 865, 820 735 C 1120 615, 1310 775, 1560 685 L 1560 940 L -100 940 Z"
          fill="url(#duezy-wave-fill-2)"
        />
        <path
          d="M-100 785 C 220 675, 490 865, 820 735 C 1120 615, 1310 775, 1560 685"
          stroke="#60A5FA"
          strokeOpacity="0.28"
          strokeWidth="1.8"
        />
        <path
          d="M-100 660 C 200 790, 520 580, 860 720 C 1140 835, 1320 660, 1560 740"
          stroke="#38BDF8"
          strokeOpacity="0.18"
          strokeWidth="1.4"
        />
      </svg>

      {/* Layer 3: Subtle high-altitude icy-blue whisper wave */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="animate-wave-c absolute inset-0 w-[114%] h-[114%] -left-[7%] -top-[2%] opacity-45"
        fill="none"
      >
        <path
          d="M-100 825 C 260 730, 560 885, 920 765 C 1220 665, 1380 805, 1560 725"
          stroke="#BAE6FD"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
        <path
          d="M-60 490 C 180 410, 420 560, 740 465 C 1060 370, 1280 510, 1520 420"
          stroke="#3B82F6"
          strokeOpacity="0.14"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  )
}
