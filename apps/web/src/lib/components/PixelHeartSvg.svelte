<script lang="ts">
  interface Props {
    size?: number;
    className?: string;
  }
  let { size = 16, className = 'pixel-art brand-heart' }: Props = $props();
</script>

<svg class={className} viewBox="0 0 16 16" width={size} height={size} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="2" y="2" width="4" height="2" fill="#fbbf24"/>
  <rect x="1" y="4" width="6" height="3" fill="#fbbf24"/>
  <rect x="2" y="7" width="5" height="2" fill="#fbbf24"/>
  <rect x="3" y="9" width="4" height="2" fill="#fbbf24"/>
  <rect x="4" y="11" width="3" height="2" fill="#fbbf24"/>
  <rect x="5" y="13" width="2" height="1" fill="#fbbf24"/>
  <rect x="7" y="2" width="2" height="12" fill="#0c0c0e"/>
  <rect x="10" y="2" width="4" height="2" fill="#f43f5e"/>
  <rect x="9" y="4" width="6" height="3" fill="#f43f5e"/>
  <rect x="9" y="7" width="5" height="2" fill="#f43f5e"/>
  <rect x="9" y="9" width="4" height="2" fill="#f43f5e"/>
  <rect x="9" y="11" width="3" height="2" fill="#f43f5e"/>
  <rect x="9" y="13" width="2" height="1" fill="#f43f5e"/>
</svg>
