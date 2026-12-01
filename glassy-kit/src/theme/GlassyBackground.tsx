/** Fond Glassy : 3 halos colorés, grain de texture et filtre du verre liquide.
 *  À placer une fois, juste sous <ThemeProvider>. */
export function GlassyBackground() {
  return (
    <>
      <div className="glassy-halos" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="glassy-grain" aria-hidden="true" />
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
        <filter id="glassyLiquid" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves={2} seed={11} result="noise" />
          <feGaussianBlur in="noise" stdDeviation={3} result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale={46} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
    </>
  );
}
