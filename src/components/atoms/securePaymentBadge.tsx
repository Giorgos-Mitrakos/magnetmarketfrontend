import Image from 'next/image';
import EpayIcon from "../../../public/epay_icons.png"
import TbiLogo from "../../../public/tbi-bank-logo.png"

// (2026-12-04) Κάρτες + tbi bank σε ενιαίο λευκό πλαίσιο, με διαχωριστική γραμμή
export default function PaymentSecurityBadges() {
  return (
    <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-4 text-center">
      <p className="text-sm text-gray-600 dark:text-slate-200 mb-3">
        Ασφαλής πληρωμή με
      </p>
      <div className="mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-x-5 gap-y-3 rounded-lg bg-white px-4 py-3 shadow-sm">
        <Image
          src={EpayIcon}
          alt="Secure payment methods: VISA, Mastercard ID Check, and VISA Secure"
          height={56}
          className="h-14 w-auto object-contain"
        />
        <span className="hidden h-10 w-px bg-gray-200 sm:block" aria-hidden="true" />
        <Image src={TbiLogo} alt="tbi bank" height={28} className="h-7 w-auto object-contain" />
      </div>
    </div>
  );
}
