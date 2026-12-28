import type { ReactNode } from 'react'
import { PublicLayout } from './PublicLayout'
import { LEGAL_UPDATED_ON } from '@/lib/site'

export interface LegalSection {
  title: string
  body: ReactNode
}

/** A plain long-form page: title, last change, then titled sections. */
export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string
  intro: string
  sections: LegalSection[]
}) {
  return (
    <PublicLayout>
      <article className="mx-auto w-full max-w-2xl px-4 py-8 text-base leading-relaxed text-slate-700 dark:text-slate-200 [&_li]:mt-1.5 [&_p]:mt-2 [&_ul]:list-disc [&_ul]:pl-6">
        <h1 className="text-3xl font-black text-slate-900 dark:text-white">{title}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Cập nhật: {LEGAL_UPDATED_ON}</p>
        <p>{intro}</p>
        {sections.map((section) => (
          <section key={section.title} className="mt-7">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {section.title}
            </h2>
            {section.body}
          </section>
        ))}
      </article>
    </PublicLayout>
  )
}
