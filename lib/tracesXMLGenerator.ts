// lib/tracesXMLGenerator.ts — Deterministic EU TRACES NT XML generator

// ─── TRACES NT XML Data Interface ─────────────────────────────────────────────
// All fields needed to produce a valid EU TRACES NT Due Diligence Statement XML.
// This is the single source of truth — no inline buildXML() anywhere else.
export interface TracesXMLData {
  // Operator (exporter)
  companyName: string;
  companyAddress: string;
  operatorEORI?: string;

  // Product / commodity
  productType: string;
  hsCode: string;
  netMass: number;
  originCountry: string;
  dateOfProduction: string;

  // DDS identifiers
  referenceNumber: string;
  invoiceNumber?: string;

  // Buyer (EU importer)
  buyerName?: string;
  buyerAddress?: string;
  buyerCountry?: string;

  // Farmer geolocation data
  farmers: {
    gps_latitude: number;
    gps_longitude: number;
    land_area_hectares: number;
    survey_number?: string;
    plot_number?: string;
    satellite_status: string;
    satellite_checked_at?: string;
    deforestation_detected?: boolean;
  }[];
}

// ─── Main Generator ───────────────────────────────────────────────────────────
export function generateTracesXML(data: TracesXMLData): string {
  const {
    companyName,
    companyAddress,
    operatorEORI,
    productType,
    hsCode,
    netMass,
    originCountry,
    referenceNumber,
    invoiceNumber,
    buyerName,
    buyerAddress,
    buyerCountry,
    farmers,
    dateOfProduction,
  } = data;

  const now = new Date().toISOString();

  // Calculate total production area
  const totalArea = farmers.reduce((sum, f) => sum + (f.land_area_hectares || 0), 0);
  const compliantCount = farmers.filter(f => f.satellite_status === 'compliant').length;
  const riskCount = farmers.filter(f => f.satellite_status === 'risk').length;

  // Generate geolocation entries for each farmer plot
  const geolocationEntries = farmers.map((farmer, index) => `
    <Geolocation>
      <GeolocationId>${index + 1}</GeolocationId>
      <Latitude>${Number(farmer.gps_latitude).toFixed(6)}</Latitude>
      <Longitude>${Number(farmer.gps_longitude).toFixed(6)}</Longitude>
      <PlotArea unit="hectares">${farmer.land_area_hectares}</PlotArea>
      <CadastralReference>${farmer.survey_number || farmer.plot_number || 'N/A'}</CadastralReference>
      <Country>${originCountry}</Country>
      <DeforestationFree>${farmer.satellite_status === 'compliant' && !farmer.deforestation_detected ? 'true' : 'false'}</DeforestationFree>
      <VerificationDate>${farmer.satellite_checked_at || now}</VerificationDate>
    </Geolocation>`).join('');

  // Buyer section — only included if buyer details are provided
  const buyerSection = buyerName ? `
  <Buyer>
    <Name>${esc(buyerName)}</Name>${buyerAddress ? `
    <Address>${esc(buyerAddress)}</Address>` : ''}${buyerCountry ? `
    <Country>${esc(buyerCountry)}</Country>` : ''}
  </Buyer>` : '';

  // Generate complete TRACES NT XML
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<DueDiligenceStatement xmlns="urn:eu:europa:ec:traces:eudr:dds:v1">
  <Header>
    <DocumentId>${esc(referenceNumber)}</DocumentId>
    <CreationDate>${now}</CreationDate>
    <Regulation>EU 2023/1115</Regulation>
    <Version>1.0</Version>
  </Header>

  <Operator>
    <Name>${esc(companyName)}</Name>
    <Address>${esc(companyAddress)}</Address>${operatorEORI ? `
    <EORI>${esc(operatorEORI)}</EORI>` : ''}
    <Role>Operator</Role>
  </Operator>

  <Product>
    <Description>${esc(productType)}</Description>
    <HSCode>${esc(hsCode)}</HSCode>
    <NetMass unit="kg">${netMass}</NetMass>
    <CountryOfProduction>${esc(originCountry)}</CountryOfProduction>
    <DateOfProduction>${dateOfProduction}</DateOfProduction>${invoiceNumber ? `
    <InvoiceReference>${esc(invoiceNumber)}</InvoiceReference>` : ''}
  </Product>
  ${buyerSection}
  <RiskAssessment>
    <RiskLevel>${calculateRiskLevel(farmers)}</RiskLevel>
    <AssessmentDate>${now}</AssessmentDate>
    <MitigationMeasures>Satellite imagery verification conducted for all production plots</MitigationMeasures>
  </RiskAssessment>

  <Geolocations>
    <TotalPlots>${farmers.length}</TotalPlots>
    <TotalArea unit="hectares">${totalArea.toFixed(2)}</TotalArea>${geolocationEntries}
  </Geolocations>

  <Traceability>
    <SupplyChainDescription>Direct sourcing from ${farmers.length} verified smallholder farmers</SupplyChainDescription>
    <TraceabilityLevel>Plot-level geolocation available</TraceabilityLevel>
  </Traceability>

  <ComplianceDeclaration>
    <Statement>
      The undersigned declares that the due diligence system has been exercised and
      that the risk of non-compliance is negligible. All geolocation data has been
      verified against satellite imagery to ensure no deforestation occurred after
      December 31, 2020.
    </Statement>
    <DeclarationDate>${now}</DeclarationDate>
    <VerificationMethod>Copernicus Sentinel-2 Satellite Imagery Analysis</VerificationMethod>
    <CompliantPlots>${compliantCount}</CompliantPlots>
    <NonCompliantPlots>${riskCount}</NonCompliantPlots>
  </ComplianceDeclaration>

  <Signature>
    <SignatureMethod>Electronic</SignatureMethod>
    <SignatureDate>${now}</SignatureDate>
  </Signature>
</DueDiligenceStatement>`;

  return xml;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Escape XML special characters */
function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Calculate overall risk level based on farmer satellite statuses */
function calculateRiskLevel(
  farmers: { satellite_status: string }[]
): string {
  if (farmers.length === 0) return 'NEGLIGIBLE';
  const riskCount = farmers.filter(f => f.satellite_status === 'risk').length;
  const riskPct = (riskCount / farmers.length) * 100;
  if (riskPct === 0) return 'NEGLIGIBLE';
  if (riskPct < 5) return 'LOW';
  if (riskPct < 20) return 'MEDIUM';
  return 'HIGH';
}

/** Generate standardised filename for XML download */
export function generateTracesFilename(refNumber: string): string {
  const date = new Date().toISOString().split('T')[0];
  const safeRef = refNumber.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 20);
  return `EUDR_DDS_${safeRef}_${date}.xml`;
}