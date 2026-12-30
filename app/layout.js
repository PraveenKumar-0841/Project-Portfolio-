import { Inter } from 'next/font/google'
import './globals.css'
import { SITE_URL, SERVER_API_URL, getPortfolio } from '@/lib/site'
import Analytics from '@/components/site/Analytics'
import Tracker from '@/components/site/Tracker'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

const TITLE = 'Praveen Kumar S | AI, Computer Vision & Full-Stack Developer'
const DESCRIPTION =
  'Portfolio of Praveen Kumar S, an Electronics and Communication engineer building real-time computer vision, machine learning and full-stack AI systems. Research Intern at Acrophase, IIT Madras.'

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: '%s | Praveen Kumar S' },
  description: DESCRIPTION,
  keywords: ['Praveen Kumar S', 'Praveen Kumar', 'Praveen Kumar portfolio', 'computer vision', 'MediaPipe', 'pose estimation', 'machine learning', 'FastAPI', 'React', 'ECE', 'antenna design', 'IIT Madras', 'portfolio'],
  authors: [{ name: 'Praveen Kumar S', url: SITE_URL }],
  creator: 'Praveen Kumar S',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: '/',
    siteName: 'Praveen Kumar S',
    locale: 'en_IN',
    images: [{ url: '/avatar.svg', alt: 'Praveen Kumar S' }],
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['/avatar.svg'] },
  icons: { icon: '/favicon.svg' },
}

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#F1F5F9' }

// Built from the admin-edited data, so profile changes reach Google too.
function structuredData(data) {
  const p = data.profile || {}
  const job = (data.experience || [])[0]
  const school = (data.education || [])[0]
  const photo = p.photo ? (p.photo.startsWith('/api/') ? SERVER_API_URL + p.photo : new URL(p.photo, SITE_URL).href) : `${SITE_URL}/avatar.svg`
  const personLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: p.name || 'Praveen Kumar S',
    alternateName: ['Praveen Kumar', p.shortName].filter(Boolean),
    email: p.email ? `mailto:${p.email}` : undefined,
    homeLocation: p.location ? { '@type': 'Place', name: p.location } : undefined,
    worksFor: job?.company ? { '@type': 'Organization', name: job.company } : undefined,
    alumniOf: school?.institution ? { '@type': 'CollegeOrUniversity', name: school.institution } : undefined,
    knowsAbout: ['Computer Vision', 'Machine Learning', 'Pose Estimation', 'Electronics and Communication Engineering', 'RF & Antenna Design', 'Full-Stack Development'],
    url: SITE_URL,
    image: photo,
    jobTitle: p.title || undefined,
    description: DESCRIPTION,
    sameAs: [p.linkedin, p.github].filter((u) => typeof u === 'string' && /^https?:\/\//.test(u)),
  }
  const websiteLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'Praveen Kumar S',
    alternateName: ['Praveen Kumar Portfolio', 'Praveen Kumar'],
    url: SITE_URL,
    author: { '@id': `${SITE_URL}/#person` },
  }
  return [personLd, websiteLd]
}

export default async function RootLayout({ children }) {
  const { data } = await getPortfolio()
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-[#F1F5F9] text-zinc-900" style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif' }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(data)).replace(/</g, '\\u003c') }} />
        {children}
        <Analytics />
        <Tracker />
      </body>
    </html>
  )
}
