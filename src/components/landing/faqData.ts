export const LANDING_FAQS = [
  {
    q: 'What is EUDR and why does it affect Indian coffee and agri exporters?',
    a: 'The EU Deforestation Regulation (EU 2023/1115) requires operators and traders placing coffee, cocoa, soy, palm oil, timber, rubber, and cattle on the EU market to prove their products are deforestation-free after December 31, 2020. Indian exporters must supply farm-level geolocation data and a Due Diligence Statement (DDS) to their EU buyers.',
  },
  {
    q: 'How do the <4 hectare point and ≥4 hectare polygon rules work under EUDR Article 9?',
    a: 'Under EUDR Article 9, farm plots smaller than 4 hectares can be represented by a single GPS coordinate pair (latitude and longitude in WGS 84). Plots of 4 hectares or larger require a closed multi-vertex GeoJSON polygon tracing the perimeter. NatureXpress validates both rules automatically before you generate a DDS.',
  },
  {
    q: 'What is a DDS and how do I submit it in EU TRACES NT?',
    a: 'A Due Diligence Statement (DDS) is filed in the European Commission TRACES NT portal prior to customs clearance. NatureXpress generates the structured TRACES NT XML and GeoJSON files containing your farmer coordinates, commodity HS codes, and satellite screening evidence so you can upload them directly.',
  },
  {
    q: 'How accurate is the Sentinel-2 satellite deforestation check?',
    a: 'We screen each plot against ESA Copernicus Sentinel-2 imagery (10-meter resolution) and global forest cover baselines to detect tree cover loss since December 31, 2020. Each check produces timestamped, parcel-level evidence you can attach to your EU buyer audit package.',
  },
  {
    q: 'My farmers do not have GPS coordinates on file. Can I still use NatureXpress?',
    a: 'Yes. You can generate a Supplier Magic Link from the platform and share it with your field staff, FPOs, or estate managers. They can capture GPS points or plot boundaries directly from a mobile browser without installing an app or creating an account.',
  },
  {
    q: 'How do European buyers verify our compliance certificate?',
    a: 'Every completed shipment generates a Compliance Passport PDF and a unique verification link with a QR code. Your EU importer or auditor can scan the QR code to inspect the shipment summary, satellite screening timestamps, and compliance status.',
  },
  {
    q: 'How long are compliance records retained on the platform?',
    a: 'EUDR Article 4 requires operators and traders to retain due diligence records and supporting geolocation evidence for at least 5 years. NatureXpress archives your shipments, DDS XML files, and satellite logs in AES-256 encrypted storage.',
  },
  {
    q: 'Can I test the platform before subscribing, and how does billing work?',
    a: 'Yes — you can run a complimentary 5-plot Pre-Purchase Satellite Check on your own farm coordinates with no credit card required. Paid plans are Growth (₹24,999/quarter) and Pro Annual (₹89,000/year), payable via UPI, cards, and net banking through Razorpay with GST invoices issued on every payment.',
  },
];
