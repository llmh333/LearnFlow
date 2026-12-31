const NUMBER = new Intl.NumberFormat('vi-VN')

export const count = (n: number) => NUMBER.format(n)
export const vnd = (n: number) => `${NUMBER.format(n)}đ`

/** A date or an instant as 31/12/2026, in the browser's time zone. */
export const day = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T00:00` : iso).toLocaleDateString('en-GB')
