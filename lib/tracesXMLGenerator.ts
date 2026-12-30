// lib/tracesXMLGenerator.ts — Deterministic EU TRACES NT XML, SOAP & GeoJSON generator

import {
  buildEudrGeoJSON,
  countGeoJsonVertices,
  isPlotEudrGeometryValid,
  type EUDRGeometry,
} from './geojsonUtils';
import { getSupplementaryUnitForHsCode, isLeatherOrHidesExcluded } from './eudrCatalog';

// ─── TRACES NT XML Data Interface ─────────────────────────────────────────────
export interface TracesXMLData {
  // Operator (exporter or supplier handoff)
  companyName: string;
  companyAddress: string;
  operatorEORI?: string;
  operatorRole?: 'Operator' | 'Supplier_Handoff';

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

  // Regulation (EU) 2025/2650 & 2025/1093: Upstream DDS Reference Chaining & Country Tier
  countryRiskTier?: 'Low' | 'Standard' | 'High';
  upstreamDdsReferences?: Array<{
    referenceNumber: string;
    verificationNumber?: string;
    netMassKg?: number;
  }>;

  // Farmer geolocation data
  farmers: {
    farmer_name?: string;
    gps_latitude: number;
    gps_longitude: number;
    land_area_hectares: number;
    survey_number?: string;
    plot_number?: string;
    satellite_status: string;
    satellite_checked_at?: string;
    deforestation_detected?: boolean;
    geometry_geojson?: EUDRGeometry | null;
    village?: string | null;
    district?: string | null;
    state?: string | null;
  }[];
}

export interface TracesValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/** Validate EUDR Article 9 & TRACES NT readiness before generating DDS */
export function validateTracesReadiness(data: TracesXMLData): TracesValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!data.companyName?.trim()) errors.push('Operator company name is required.');
  if (!data.operatorEORI?.trim()) warnings.push('Operator EORI number is missing (mandatory for EU customs clearance).');
  if (!data.hsCode?.trim()) {
    errors.push('Commodity HS code is required.');
  } else if (isLeatherOrHidesExcluded(data.hsCode)) {
    errors.push(`HS code ${data.hsCode} (cattle hides/skins/leather) was excluded from EUDR Annex I under Delegated Reg (EU) 2026/2102.`);
  }
  const cleanOrigin = String(data.originCountry || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(cleanOrigin)) {
    errors.push(`Origin country "${data.originCountry || ''}" must be a valid 2-letter ISO 3166-1 alpha-2 code (e.g. "IN").`);
  }
  const suppUnit = getSupplementaryUnitForHsCode(data.hsCode);
  if (suppUnit.requiredByTraces) {
    warnings.push(`Supplementary unit required for HS ${data.hsCode}: ${suppUnit.label} (${suppUnit.unitCode}). ${suppUnit.note}`);
  }
  if (!data.netMass || data.netMass <= 0) warnings.push('Net mass (kg) should be greater than 0.');
  if (!data.farmers || data.farmers.length === 0) errors.push('At least one verified farm plot is required.');

  data.farmers.forEach((f, idx) => {
    const label = f.farmer_name || `Plot #${idx + 1}`;
    const geomCheck = isPlotEudrGeometryValid(f);
    if (!geomCheck.valid) {
      errors.push(`${label}: ${geomCheck.reason}`);
    }
    if (f.satellite_status !== 'compliant' || f.deforestation_detected) {
      errors.push(`${label}: Not satellite-verified as deforestation-free.`);
    }
  });

  return { valid: errors.length === 0, errors, warnings };
}

/** Generate RFC 7946 GeoJSON FeatureCollection for EU TRACES NT */
export function generateTracesGeoJSON(data: TracesXMLData) {
  return buildEudrGeoJSON(data.farmers, data.originCountry || 'IN');
}

// ─── Main XML Generator ───────────────────────────────────────────────────────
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

  const suppUnit = getSupplementaryUnitForHsCode(hsCode);
  const now = new Date().toISOString();
  const totalArea = farmers.reduce((sum, f) => sum + (f.land_area_hectares || 0), 0);
  const compliantCount = farmers.filter(f => f.satellite_status === 'compliant').length;
  const riskCount = farmers.filter(f => f.satellite_status === 'risk').length;

  const geojson = generateTracesGeoJSON(data);
  const geojsonBase64 = typeof Buffer !== 'undefined'
    ? Buffer.from(JSON.stringify(geojson), 'utf-8').toString('base64')
    : btoa(unescape(encodeURIComponent(JSON.stringify(geojson))));

  const geolocationEntries = farmers.map((farmer, index) => {
    const geom = farmer.geometry_geojson;
    const isPoly = geom && (geom.type === 'Polygon' || geom.type === 'MultiPolygon');
    const outerRing =
      geom?.type === 'Polygon'
        ? geom.coordinates[0]
        : geom?.type === 'MultiPolygon'
        ? geom.coordinates[0]?.[0]
        : undefined;
    // RFC 7946 coordinate order: [lng, lat]
    const polyCoords = outerRing
      ? outerRing.map(([lng, lat]) => `${Number(lng).toFixed(6)},${Number(lat).toFixed(6)}`).join(' ')
      : '';

    return `
    <Geolocation>
      <GeolocationId>${index + 1}</GeolocationId>
      <GeometryType>${isPoly ? 'Polygon' : 'Point'}</GeometryType>
      <Latitude>${Number(farmer.gps_latitude).toFixed(6)}</Latitude>
      <Longitude>${Number(farmer.gps_longitude).toFixed(6)}</Longitude>${isPoly ? `
      <PolygonCoordinates>${polyCoords}</PolygonCoordinates>` : ''}
      <PlotArea unit="hectares">${farmer.land_area_hectares}</PlotArea>
      <CadastralReference>${esc(farmer.survey_number || farmer.plot_number || 'N/A')}</CadastralReference>
      <Country>${esc(originCountry)}</Country>
      <DeforestationFree>${farmer.satellite_status === 'compliant' && !farmer.deforestation_detected ? 'true' : 'false'}</DeforestationFree>
      <VerificationDate>${farmer.satellite_checked_at || now}</VerificationDate>
    </Geolocation>`;
  }).join('');

  const buyerSection = buyerName ? `
  <Buyer>
    <Name>${esc(buyerName)}</Name>${buyerAddress ? `
    <Address>${esc(buyerAddress)}</Address>` : ''}${buyerCountry ? `
    <Country>${esc(buyerCountry)}</Country>` : ''}
  </Buyer>` : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<DueDiligenceStatement xmlns="urn:eu:europa:ec:traces:eudr:dds:v1">
  <Header>
    <DocumentId>${esc(referenceNumber)}</DocumentId>
    <CreationDate>${now}</CreationDate>
    <Regulation>EU 2023/1115</Regulation>
    <Version>1.1</Version>
  </Header>

  <Operator>
    <Name>${esc(companyName)}</Name>
    <Address>${esc(companyAddress)}</Address>${operatorEORI ? `
    <EORI>${esc(operatorEORI)}</EORI>` : ''}
    <Role>${esc(data.operatorRole || (data.operatorEORI ? 'Operator' : 'Supplier_Handoff'))}</Role>
  </Operator>

  <Product>
    <Description>${esc(productType)}</Description>
    <HSCode>${esc(hsCode)}</HSCode>
    <NetMass unit="kg">${netMass}</NetMass>
    <SupplementaryUnit code="${suppUnit.unitCode}" required="${suppUnit.requiredByTraces ? 'true' : 'false'}">${esc(suppUnit.label)}</SupplementaryUnit>
    <CountryOfProduction>${esc(originCountry)}</CountryOfProduction>
    <DateOfProduction>${dateOfProduction}</DateOfProduction>${invoiceNumber ? `
    <InvoiceReference>${esc(invoiceNumber)}</InvoiceReference>` : ''}
  </Product>
  ${buyerSection}
  <RiskAssessment>
    <RiskLevel>${calculateRiskLevel(farmers)}</RiskLevel>
    <CountryRiskTier>${esc(data.countryRiskTier || 'Standard')}</CountryRiskTier>
    <Article13Simplified>${data.countryRiskTier === 'Low' ? 'true' : 'false'}</Article13Simplified>
    <AssessmentDate>${now}</AssessmentDate>
    <MitigationMeasures>Supporting multi-sensor Sentinel-2 + Sentinel-1 SAR screening &amp; polygon validation (not an official EU compliance certificate)</MitigationMeasures>
  </RiskAssessment>${
    data.upstreamDdsReferences && data.upstreamDdsReferences.length > 0
      ? `
  <UpstreamDDSReferences>${data.upstreamDdsReferences
    .map(
      (u) => `
    <AssociatedStatement>
      <ReferenceNumber>${esc(u.referenceNumber)}</ReferenceNumber>${
        u.verificationNumber ? `<VerificationNumber>${esc(u.verificationNumber)}</VerificationNumber>` : ''
      }${u.netMassKg ? `<AllocatedMassKg>${u.netMassKg}</AllocatedMassKg>` : ''}
    </AssociatedStatement>`
    )
    .join('')}
  </UpstreamDDSReferences>`
      : ''
  }

  <Geolocations>
    <TotalPlots>${farmers.length}</TotalPlots>
    <TotalArea unit="hectares">${totalArea.toFixed(2)}</TotalArea>
    <GeoJSONBase64>${geojsonBase64}</GeoJSONBase64>${geolocationEntries}
  </Geolocations>

  <Traceability>
    <SupplyChainDescription>${compliantCount} of ${farmers.length} production plot(s) satellite-screened as compliant</SupplyChainDescription>
    <TraceabilityLevel>${farmers.length > 0 ? 'Plot-level geolocation recorded' : 'No plots attached'}</TraceabilityLevel>
  </Traceability>

  <ComplianceDeclaration>
    <Statement>
      Supporting due diligence evidence summary generated by NatureXpress. Not an official
      EU compliance certificate or automatically accepted Due Diligence Statement.
      The responsible EU Operator must verify and submit via EU TRACES NT.
    </Statement>
    <DeclarationDate>${now}</DeclarationDate>
    <VerificationMethod>${compliantCount === farmers.length && farmers.length > 0 ? 'Sentinel-2/1 screening completed for all plots' : 'Incomplete screening — manual review required'}</VerificationMethod>
    <CompliantPlots>${compliantCount}</CompliantPlots>
    <NonCompliantPlots>${riskCount}</NonCompliantPlots>
  </ComplianceDeclaration>

  <Signature>
    <SignatureMethod>Electronic</SignatureMethod>
    <SignatureDate>${now}</SignatureDate>
  </Signature>
</DueDiligenceStatement>`;
}

/** Generate EU TRACES NT SOAP Envelope for EUDRSubmissionServiceV1 M2M API */
export function generateTracesSOAPEnvelope(data: TracesXMLData): string {
  const geojson = generateTracesGeoJSON(data);
  const geojsonBase64 = typeof Buffer !== 'undefined'
    ? Buffer.from(JSON.stringify(geojson), 'utf-8').toString('base64')
    : btoa(unescape(encodeURIComponent(JSON.stringify(geojson))));

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:eudr="http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4">
  <soapenv:Header/>
  <soapenv:Body>
    <eudr:SubmitDdsRequest>
      <eudr:operator>
        <eudr:name>${esc(data.companyName)}</eudr:name>
        ${data.operatorEORI ? `<eudr:identifierType>EORI</eudr:identifierType><eudr:identifierValue>${esc(data.operatorEORI)}</eudr:identifierValue>` : ''}
        <eudr:country>${esc(data.originCountry || 'IN')}</eudr:country>
      </eudr:operator>
      <eudr:statement>
        <eudr:internalReferenceNumber>${esc(data.referenceNumber)}</eudr:internalReferenceNumber>
        <eudr:activityType>EXPORT</eudr:activityType>
        <eudr:commodities>
          <eudr:descriptors>
            <eudr:descriptionOfGoods>${esc(data.productType)}</eudr:descriptionOfGoods>
            <eudr:hsHeading>${esc(data.hsCode.replace(/\./g, '').slice(0, 6))}</eudr:hsHeading>
            <eudr:goodsMeasure>
              <eudr:netWeight>${data.netMass}</eudr:netWeight>
            </eudr:goodsMeasure>
          </eudr:descriptors>
          <eudr:producers>
            <eudr:country>${esc(data.originCountry || 'IN')}</eudr:country>
            <eudr:geometryGeojson>${geojsonBase64}</eudr:geometryGeojson>
          </eudr:producers>
        </eudr:commodities>${
          data.upstreamDdsReferences && data.upstreamDdsReferences.length > 0
            ? `
        <eudr:associatedStatements>${data.upstreamDdsReferences
          .map(
            (u) => `
          <eudr:associatedStatement>
            <eudr:referenceNumber>${esc(u.referenceNumber)}</eudr:referenceNumber>${
              u.verificationNumber ? `<eudr:verificationNumber>${esc(u.verificationNumber)}</eudr:verificationNumber>` : ''
            }
          </eudr:associatedStatement>`
          )
          .join('')}
        </eudr:associatedStatements>`
            : ''
        }
      </eudr:statement>
    </eudr:SubmitDdsRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

function esc(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function calculateRiskLevel(farmers: { satellite_status: string; deforestation_detected?: boolean }[]): string {
  if (farmers.length === 0) return 'INSUFFICIENT_DATA';
  const isRiskPlot = (f: { satellite_status: string; deforestation_detected?: boolean }) =>
    f.satellite_status === 'risk' || f.deforestation_detected === true;
  const riskCount = farmers.filter(isRiskPlot).length;
  const unverifiedCount = farmers.filter(f => f.satellite_status !== 'compliant' && !isRiskPlot(f)).length;
  if (riskCount === 0 && unverifiedCount > 0) return 'PENDING_VERIFICATION';
  const riskPct = (riskCount / farmers.length) * 100;
  if (riskPct === 0) return 'NEGLIGIBLE';
  if (riskPct < 5) return 'LOW';
  if (riskPct < 20) return 'MEDIUM';
  return 'HIGH';
}

export function generateTracesFilename(refNumber: string, ext: 'xml' | 'geojson' = 'xml'): string {
  const date = new Date().toISOString().split('T')[0];
  const safeRef = refNumber.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 20);
  return `EUDR_DDS_${safeRef}_${date}.${ext}`;
}

/**
 * Split oversized GeoJSON FeatureCollections to stay strictly under EU TRACES NT's
 * 25 MB AND ~1,000,000 coordinate vertex ceilings.
 */
export function chunkGeoJSONForTraces(
  geojson: ReturnType<typeof generateTracesGeoJSON>,
  maxBytes = 24 * 1024 * 1024,
  maxVertices = 950_000
): Array<ReturnType<typeof generateTracesGeoJSON>> {
  const fullJson = JSON.stringify(geojson);
  const byteLen = typeof Buffer !== 'undefined'
    ? Buffer.byteLength(fullJson, 'utf-8')
    : new TextEncoder().encode(fullJson).length;
  const totalVerts = countGeoJsonVertices(geojson);

  if ((byteLen <= maxBytes && totalVerts <= maxVertices) || geojson.features.length <= 1) {
    return [geojson];
  }

  const chunks: Array<ReturnType<typeof generateTracesGeoJSON>> = [];
  let currentFeatures: typeof geojson.features = [];
  let currentBytes = 128;
  let currentVerts = 0;

  for (const feature of geojson.features) {
    const featStr = JSON.stringify(feature);
    const featBytes = typeof Buffer !== 'undefined'
      ? Buffer.byteLength(featStr, 'utf-8')
      : new TextEncoder().encode(featStr).length;
    const featVerts = countGeoJsonVertices({ features: [feature] });

    if (
      currentFeatures.length > 0 &&
      (currentBytes + featBytes + 2 > maxBytes || currentVerts + featVerts > maxVertices)
    ) {
      chunks.push({ type: 'FeatureCollection', features: currentFeatures });
      currentFeatures = [];
      currentBytes = 128;
      currentVerts = 0;
    }
    currentFeatures.push(feature);
    currentBytes += featBytes + 1;
    currentVerts += featVerts;
  }

  if (currentFeatures.length > 0) {
    chunks.push({ type: 'FeatureCollection', features: currentFeatures });
  }
  return chunks;
}
