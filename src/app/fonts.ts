import localFont from 'next/font/local'

export const workSans = localFont({
  src: '../styles/fonts/WorkSans-Variable.woff2',
  variable: '--font-work-sans',
  weight: '100 900',
  display: 'swap',
})

export const notoSinhala = localFont({
  src: '../styles/fonts/NotoSansSinhala-Variable.woff2',
  variable: '--font-noto-sinhala',
  weight: '100 900',
  display: 'swap',
  preload: false,
})
