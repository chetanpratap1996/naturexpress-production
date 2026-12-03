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
    <section id="deliverables" className="bg-white py-16 sm:py-24 border-b border-[#e5e4de]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Deliverables List */}
          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0f4c3a] mb-3">
              Audit-Ready Deliverables
            </p>
            <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-[#0d1411] tracking-tight mb-4">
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
                    className="p-5 rounded-xl border border-[#e5e4de] bg-[#f7f7f4]/70"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#eaf2ee] border border-[#cce0d6] flex items-center justify-center text-[#0f4c3a] mb-3">
                      <ItemIcon size={18} weight="duotone" />
                    </div>
                    <h3 className="font-[family-name:var(--font-outfit)] text-sm font-bold text-[#0d1411] mb-1.5">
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
            <div className="p-6 rounded-2xl border border-[#e5e4de] bg-white shadow-2xs">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Sample Output
                </span>
                <span className="text-xs font-semibold text-[#0f4c3a] bg-[#eaf2ee] border border-[#cce0d6] px-2.5 py-0.5 rounded-full">
                  PDF Certificate
                </span>
              </div>
              <h3 className="font-[family-name:var(--font-outfit)] text-lg font-bold text-[#0d1411] mb-2">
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
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0d1411] hover:bg-[#192621] text-white text-sm font-semibold transition-colors"
              >
                <DownloadSimple size={16} weight="duotone" />
                Download Sample PDF Report
              </a>
            </div>

            {/* Supplier Magic Link Spotlight */}
            <div className="p-6 rounded-2xl border border-[#e5e4de] bg-[#f7f7f4]">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0f4c3a] mb-2">
                <DeviceMobile size={16} weight="duotone" />
                Field Collection
              </div>
              <h3 className="font-[family-name:var(--font-outfit)] text-lg font-bold text-[#0d1411] mb-2">
                No GPS on file? Use Supplier Magic Links.
              </h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                Send a secure link to your field agents, FPOs, or estate managers. They
                capture plot coordinates directly from a mobile browser—no app download or
                login required.
              </p>
              <Link
                href="/supplier-portal"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f4c3a] hover:text-[#0b3b2d]"
              >
                Preview Supplier Portal
                <ArrowRight size={16} weight="bold" />
              </Link>
            </div>

            {/* EU Buyer Passport & Security Note */}
            <div className="p-4 rounded-xl border border-[#e5e4de] bg-white space-y-2 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <QrCode size={17} weight="duotone" className="text-[#0f4c3a] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#0d1411]">EU Importer Verification:</strong>{' '}
                  Every shipment generates a live QR Compliance Passport so European buyers
                  and auditors can independently verify plot counts and satellite timestamps.
                </span>
              </div>
              <div className="flex items-start gap-2.5 pt-2 border-t border-[#e5e4de]">
                <LockKey size={17} weight="duotone" className="text-[#0f4c3a] shrink-0 mt-0.5" />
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
