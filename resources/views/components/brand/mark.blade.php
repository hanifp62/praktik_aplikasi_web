@props(['class' => 'h-9 w-9'])

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" aria-hidden="true" {{ $attributes->merge(['class' => 'shrink-0 '.$class]) }}>
    <defs>
        <linearGradient id="memount-blade-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#173824" />
            <stop offset="100%" stop-color="#0D2115" />
        </linearGradient>
    </defs>
    <rect width="64" height="64" rx="14" fill="url(#memount-blade-bg)" />
    <g stroke="#C8AE6B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12.5 49 L24.5 17.5 L32 33.5 L39.5 17.5 L51.5 49" />
        <path d="M12.5 49 L24.5 49" />
        <path d="M39.5 49 L51.5 49" />
        <path d="M18.5 49 L24.5 31.5 L27.8 36.2" />
        <path d="M45.5 49 L39.5 31.5 L35.8 37.2" />
        <path d="M24.5 49 C33.2 48.2 33.6 43.4 28.8 41.2 C24.6 39.2 25.4 35.0 32 33.5" />
        <path d="M39.5 49 C40.2 45.2 37.8 41.8 33.8 39.8 C30.8 38.2 31.2 35.8 34.8 34.4" />
        <circle cx="46.2" cy="18.8" r="2.5" />
    </g>
</svg>
