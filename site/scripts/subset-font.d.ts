// subset-font ships no types. This declares the one call the build makes.
declare module 'subset-font' {
  interface AxisRange {
    min: number
    max: number
  }

  interface SubsetOptions {
    targetFormat?: 'sfnt' | 'woff' | 'woff2' | 'truetype'
    /** Limits a variable font's axes, by axis tag. */
    variationAxes?: Record<string, number | AxisRange>
  }

  export default function subsetFont(font: Buffer, text: string, options?: SubsetOptions): Promise<Buffer>
}
