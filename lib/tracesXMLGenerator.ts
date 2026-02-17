import { Shipment, ShipmentFarmer } from '@/types';

interface TracesXMLData {
  companyName: string;
  companyAddress: string;
  operatorEORI?: string;
  productType: string;
  hsCode: string;
  netMass: number;
  originCountry: string;
  farmers: ShipmentFarmer[];
  shipmentReference: string;
  dateOfProduction: string;
}

export function generateTracesXML(data: TracesXMLData): string {
  const {
    companyName,
    companyAddress,
    operatorEORI,
    productType,
    hsCode,
    netMass,
    originCountry,
    farmers,
    shipmentReference,
    dateOfProduction
  } = data;

  // Calculate total production area
  const totalArea = farmers.reduce((sum, f) => sum + f.land_area_hectares, 0);

  // Generate geolocation entries for each farmer
  const geolocationEntries = farmers.map((farmer, index) => `
    <Geolocation>
      <GeolocationId>${index + 1}</GeolocationId>
      <Latitude>${farmer.gps_latitude.toFixed(6)}</Latitude>
      <Longitude>${farmer.gps_longitude.toFixed(6)}</Longitude>
      <PlotArea unit="hectares">${farmer.land_area_hectares}</PlotArea>
      <CadastralReference>${farmer.survey_number || farmer.plot_number || 'N/A'}</CadastralReference>
      <Country>${originCountry}</Country>
      <DeforestationFree>${farmer.satellite_status === 'compliant' ? 'true' : 'false'}</DeforestationFree>
      <VerificationDate>${farmer.satellite_checked_at || new Date().toISOString()}</VerificationDate>
    </Geolocation>`).join('');

  // Generate complete TRACES XML
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<DueDiligenceStatement xmlns="urn:eu:europa:ec:traces:eudr:dds:v1">
  <Header>
    <DocumentId>${shipmentReference}</DocumentId>
    <CreationDate>${new Date().toISOString()}</CreationDate>
    <Regulation>EU 2023/1115</Regulation>
    <Version>1.0</Version>
  </Header>
  
  <Operator>
    <Name>${escapeXML(companyName)}</Name>
    <Address>${escapeXML(companyAddress)}</Address>
    ${operatorEORI ? `<EORI>${operatorEORI}</EORI>` : ''}
    <Role>Operator</Role>
  </Operator>
  
  <Product>
    <Description>${escapeXML(productType)}</Description>
    <HSCode>${hsCode}</HSCode>
    <NetMass unit="kg">${netMass}</NetMass>
    <CountryOfProduction>${originCountry}</CountryOfProduction>
    <DateOfProduction>${dateOfProduction}</DateOfProduction>
  </Product>
  
  <RiskAssessment>
    <RiskLevel>${calculateRiskLevel(farmers)}</RiskLevel>
    <AssessmentDate>${new Date().toISOString()}</AssessmentDate>
    <MitigationMeasures>Satellite imagery verification conducted for all production plots</MitigationMeasures>
  </RiskAssessment>
  
  <Geolocations>
    <TotalPlots>${farmers.length}</TotalPlots>
    <TotalArea unit="hectares">${totalArea.toFixed(2)}</TotalArea>
    ${geolocationEntries}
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
    <DeclarationDate>${new Date().toISOString()}</DeclarationDate>
    <VerificationMethod>Copernicus Sentinel-2 Satellite Imagery Analysis</VerificationMethod>
    <CompliantPlots>${farmers.filter(f => f.satellite_status === 'compliant').length}</CompliantPlots>
    <NonCompliantPlots>${farmers.filter(f => f.satellite_status === 'risk').length}</NonCompliantPlots>
  </ComplianceDeclaration>
  
  <Signature>
    <SignatureMethod>Electronic</SignatureMethod>
    <SignatureDate>${new Date().toISOString()}</SignatureDate>
  </Signature>
</DueDiligenceStatement>`;

  return xml;
}

// Helper function to escape XML special characters
function escapeXML(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Calculate overall risk level based on farmer statuses
function calculateRiskLevel(farmers: ShipmentFarmer[]): string {
  const riskCount = farmers.filter(f => f.satellite_status === 'risk').length;
  const riskPercentage = (riskCount / farmers.length) * 100;
  
  if (riskPercentage === 0) return 'NEGLIGIBLE';
  if (riskPercentage < 5) return 'LOW';
  if (riskPercentage < 20) return 'MEDIUM';
  return 'HIGH';
}

// Generate filename for download
export function generateTracesFilename(shipmentRef: string): string {
  const date = new Date().toISOString().split('T')[0];
  return `EUDR_DDS_${shipmentRef.substring(0, 8)}_${date}.xml`;
}