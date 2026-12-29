// components/organisms/study/StudyTypeView.tsx — (2026-12-29) η σελίδα ενός τύπου μελέτης
// Κοινή για /meleti/{slug} και για την προεπισκόπηση (/meleti/{slug}/preview/{κλειδί}) όσο ο τύπος είναι ανενεργός.
import Link from 'next/link'
import { MdCheck } from 'react-icons/md'
import Breadcrumb from '@/components/molecules/breadcrumb'
import StudyWizard from './StudyWizard'
import StudyIcon from './StudyIcon'
import { IStudyType } from './studyShared'

export default function StudyTypeView({ type, preview }: { type: IStudyType; preview?: string }) {
  return (
    <>
      {preview && (
        <div className="mx-4 mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-100">
          <b>Προεπισκόπηση.</b> Η μελέτη είναι ανενεργή και δεν φαίνεται στους πελάτες. Μπορείτε να στείλετε δοκιμαστικό αίτημα. Ενεργοποιήστε τη από το
          admin όταν είναι έτοιμη.
        </div>
      )}
      <div className="mx-4">
        <Breadcrumb
          breadcrumbs={[
            { title: 'Home', slug: '/' },
            { title: 'Δωρεάν μελέτη', slug: '/meleti' },
            { title: type.name, slug: `/meleti/${type.slug}` },
          ]}
        />
      </div>
      <section className="mx-4 mb-10">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              <StudyIcon name={type.icon} className="h-5 w-5" /> Δωρεάν μελέτη
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">{type.title}</h1>
            {type.intro && <p className="mt-3 whitespace-pre-line text-slate-700 dark:text-slate-200">{type.intro}</p>}
            {type.bullets.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {type.bullets.map((b) => (
                  <li key={b} className="flex gap-2">
                    <MdCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    {b}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600 dark:border-slate-600 dark:text-slate-300">
              Χωρίς χρέωση και χωρίς υποχρέωση αγοράς. Ψάχνετε κάτι άλλο;{' '}
              <Link href="/meleti" className="font-medium text-siteColors-purple underline">
                Όλες οι μελέτες
              </Link>
            </p>
          </div>
          <div>
            <StudyWizard type={type} preview={preview} />
          </div>
        </div>
      </section>
    </>
  )
}
