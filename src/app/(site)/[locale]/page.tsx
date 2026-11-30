import { redirect } from 'next/navigation'

/** The site is the museum (design/museum, copied to public/museum by scripts/sync-walkthrough.mjs).
 *  The earlier guided walkthrough stays at /walkthrough/index.html. */
export default function Home() {
  redirect('/museum/index.html')
}
