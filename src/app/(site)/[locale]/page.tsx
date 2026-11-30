import { redirect } from 'next/navigation'

/** The site is the museum walkthrough (design/walkthrough, copied to public/walkthrough by scripts/sync-walkthrough.mjs). */
export default function Home() {
  redirect('/walkthrough/index.html')
}
