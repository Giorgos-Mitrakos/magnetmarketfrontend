import Image from "next/image";
import EpayIcon from "../../../public/epay_icons.png"
import TbiLogo from "../../../public/tbi-bank-logo.png"

// (2026-12-04) + tbi bank (χρηματοδότηση έως 60 δόσεις)
const EpayIcons = () => {
  return (
    <div className="flex flex-col items-center">
      <span className="text-white font-bold text-sm mb-3">Ασφαλείς Μέθοδοι Πληρωμής</span>
      <div className="bg-white p-3 rounded-lg shadow flex flex-wrap items-center justify-center gap-4">
        <Image
          src={EpayIcon}
          alt="Visa, Mastercard ID Check, Visa Secure"
          height={48}
          className="h-12 w-auto object-contain"
        />
        <span className="hidden sm:block h-10 w-px bg-gray-200" aria-hidden="true" />
        <div className="flex flex-col items-center">
          <Image src={TbiLogo} alt="tbi bank" height={32} className="h-8 w-auto object-contain" />
          <span className="mt-1 text-[11px] font-medium text-gray-600">Χρηματοδότηση έως 60 δόσεις</span>
        </div>
      </div>
    </div>
  );
};

export default EpayIcons
