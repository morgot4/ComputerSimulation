export const decode = (q: number) => (q <= 0.04045 ? q / 12.92 : ((q + 0.055) / 1.055) ** 2.4)
export const encode = (v: number) =>
  Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
