import Link from 'next/link';
import {
  FileCode,
  MapPin,
  Broadcast,
  QrCode,
  DownloadSimple,
  DeviceMobile,
  ArrowRight,
  LockKey,
} from '@phosphor-icons/react/dist/ssr';

const DELIVERABLES = [
  {
    icon: FileCode,
    title: 'TRACES NT-Ready XML & GeoJSON',
    desc: 'Structured Due Diligence Statement files conforming to EU 2023/1115 and TRACES NT submission schemas.',
  },
  {
    icon: MapPin,
    title: 'Article 9 Geolocation Report',
    desc: 'Validated plot coordinates distinguishing <4 ha single GPS points from ≥4 ha closed WGS 84 polygons.',
  },
  {
    icon: Broadcast,
    title: 'Sentinel-2 Deforestation Evidence',
    desc: 'Timestamped parcel-level screening logs against the December 31, 2020 forest cover baseline.',
  },
  {
    icon: QrCode,
    title: 'EU Buyer Compliance Passport',
    desc: 'Shareable PDF certificate and live verification link with QR code for European importers and auditors.',
  },
];

export default function AuditPackageSection() {
  return (
    <section id="deliverables" className="bg-white py-16 sm:py-24 border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Deliverables List */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 mb-3">
              Audit-Ready Deliverables
            </p>
            <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
              What&apos;s inside every EUDR audit package
            </h2>
            <p className="text-base text-slate-600 mb-8 max-w-xl">
              Every shipment generates a complete, timestamped compliance dossier retained
              for the mandatory 5-year EUDR audit window.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DELIVERABLES.map((item) => {
                const ItemIcon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-5 rounded-xl border border-slate-200 bg-slate-50/60"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-800 mb-3">
                      <ItemIcon size={18} weight="duotone" />
                    </div>
                    <h3 className="font-[family-name:var(--font-outfit)] text-sm font-bold text-slate-900 mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Sample Report + Supplier Magic Link Spotlight */}
          <div className="lg:col-span-5 space-y-5">
            {/* Sample PDF Card */}
            <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Sample Output
                </span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  PDF Certificate
                </span>
              </div>
              <h3 className="font-[family-name:var(--font-outfit)] text-lg font-bold text-slate-900 mb-2">
                Inspect a real Compliance Certificate
              </h3>
              <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                Download a sample EUDR Due Diligence &amp; Satellite Verification report
                for an Indian coffee export batch before creating an account.
              </p>
              <a
                href="/sample_report.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
              >
                <DownloadSimple size={16} weight="duotone" />
                Download Sample PDF Report
              </a>
            </div>

            {/* Supplier Magic Link Spotlight */}
            <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700 mb-2">
                <DeviceMobile size={16} weight="duotone" />
                Field Collection
              </div>
              <h3 className="font-[family-name:var(--font-outfit)] text-lg font-bold text-slate-900 mb-2">
                No GPS on file? Use Supplier Magic Links.
              </h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Send a secure link to your field agents, FPOs, or estate managers. They
                capture plot coordinates directly from a mobile browser—no app download or
                login required.
              </p>
              <Link
                href="/supplier-portal"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                Preview Supplier Portal
                <ArrowRight size={16} weight="bold" />
              </Link>
            </div>

            {/* EU Buyer Passport & Security Note */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <QrCode size={17} weight="duotone" className="text-blue-700 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">EU Importer Verification:</strong>{' '}
                  Every shipment generates a live QR Compliance Passport so European buyers
                  and auditors can independently verify plot counts and satellite timestamps.
                </span>
              </div>
              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-100">
                <LockKey size={17} weight="duotone" className="text-slate-500 shrink-0 mt-0.5" />
                <span>
                  Full exporter data ownership · AES-256 encryption · EU 2023/1115
                  Art. 4, 9, 10 &amp; 11 aligned (5-year audit retention) · GST invoices
                  issued via Razorpay.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
