import { redirect } from 'next/navigation'

/** The site is the museum (design/museum, copied to public/museum by scripts/sync-museum.mjs). */
export default function Home() {
  redirect('/museum/index.html')
}
