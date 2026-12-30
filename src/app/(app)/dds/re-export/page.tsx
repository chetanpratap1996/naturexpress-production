import ReExportWorkbench from '@/components/reexport/ReExportWorkbench';

export default function AuthenticatedReExportPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">
          Re-Export Desk Workspace
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#0d1411] tracking-tight mt-1">
          EUDR Allocation Ledger &amp; Customs Code Router
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage downstream splits, check TARIC codes (`C716`, `Y188`, `Y196`, `C725`, `C720`, `C718`), prevent ghost-tonnage over-allocation, and export zero-leak Broker Sheet PDFs.
        </p>
      </div>
      <ReExportWorkbench isWorkspace />
    </div>
  );
}
