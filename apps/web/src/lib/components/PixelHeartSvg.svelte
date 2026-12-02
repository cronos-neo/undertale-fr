<script lang="ts">
  interface Props {
    size?: number;
    className?: string;
  }
  let { size = 16, className = 'pixel-art brand-heart' }: Props = $props();
</script>

<svg
  class={className}
  viewBox="0 0 18 16"
  width={size}
  height={size}
  fill="none"
  shape-rendering="crispEdges"
  xmlns="http://www.w3.org/2000/svg"
  aria-hidden="true"
>
  <path
    d="M3 1h4v1h1v1h2V2h1V1h4v1h2v2h1v4h-1v2h-1v2h-2v2h-2v1h-2v1H8v-1H6v-1H4v-2H2v-2H1V8H0V4h1V2h2V1z"
    fill="#09090b"
  />
  <path
    d="M3 2h4v1h1v1h1v11H8v-1H6v-1H4v-2H2V8H1V4h1V2h1z"
    fill="#fbbf24"
  />
  <rect x="3" y="3" width="2" height="2" fill="#fef08a" />
  <rect x="2" y="4" width="1" height="2" fill="#fef08a" />
  <rect x="7" y="13" width="2" height="1" fill="#d97706" />
  <rect x="4" y="11" width="2" height="1" fill="#d97706" />
  <path
    d="M11 2h4v2h1v4h-1v2h-2v2h-2v1h-2v1V4h1V3h1V2z"
    fill="#f43f5e"
  />
  <rect x="13" y="3" width="2" height="2" fill="#fda4af" />
  <rect x="9" y="13" width="2" height="1" fill="#be123c" />
  <rect x="12" y="11" width="2" height="1" fill="#be123c" />
  <rect x="8" y="4" width="1" height="10" fill="#09090b" fill-opacity="0.28" />
</svg>
