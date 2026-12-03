// lib/tracesSoapClient.ts — Server-only EU TRACES NT WS-Security SOAP 1.1 Client & Fault Parser

import { createHash, randomBytes } from 'crypto';

export interface TracesSoapParsedResponse {
  success: boolean;
  ddsIdentifier?: string;
  tracesReferenceNumber?: string;
  verificationNumber?: string;
  status?: string;
  faultCode?: string;
  faultString?: string;
  actionableHint?: string;
}

/**
 * Generate OASIS WS-Security UsernameToken with PasswordDigest:
 * PasswordDigest = Base64( SHA1( NonceBytes + CreatedUTF8 + WebServiceKeyUTF8 ) )
 */
export function buildWSSecurityHeader(username: string, webServiceKey: string): string {
  const nonceBytes = randomBytes(16);
  const nonceB64 = nonceBytes.toString('base64');
  const created = new Date().toISOString();

  const sha1 = createHash('sha1');
  sha1.update(nonceBytes);
  sha1.update(created, 'utf-8');
  sha1.update(webServiceKey, 'utf-8');
  const passwordDigest = sha1.digest('base64');

  return `<wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd"
                 xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">
    <wsse:UsernameToken>
      <wsse:Username>${escXml(username)}</wsse:Username>
      <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${passwordDigest}</wsse:Password>
      <wsse:Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonceB64}</wsse:Nonce>
      <wsu:Created>${created}</wsu:Created>
    </wsse:UsernameToken>
  </wsse:Security>`;
}

/**
 * Inject WS-Security header into an existing SOAP Envelope or wrap raw DDS XML into SubmitDdsRequest.
 */
export function injectWSSecurityIntoSoapEnvelope(
  soapOrXml: string,
  username: string,
  webServiceKey: string
): string {
  const securityHeader = buildWSSecurityHeader(username, webServiceKey);

  if (soapOrXml.includes('<soapenv:Envelope') || soapOrXml.includes('<soap:Envelope')) {
    if (soapOrXml.includes('<soapenv:Header/>')) {
      return soapOrXml.replace('<soapenv:Header/>', `<soapenv:Header>${securityHeader}</soapenv:Header>`);
    }
    if (soapOrXml.includes('<soapenv:Header>')) {
      return soapOrXml.replace('<soapenv:Header>', `<soapenv:Header>${securityHeader}`);
    }
    return soapOrXml.replace('<soapenv:Body>', `<soapenv:Header>${securityHeader}</soapenv:Header><soapenv:Body>`);
  }

  // Fallback: wrap custom DDS XML into EUDRSubmissionServiceV1 SOAP envelope
  const refMatch = soapOrXml.match(/<DocumentId>([\s\S]*?)<\/DocumentId>/);
  const compMatch = soapOrXml.match(/<Operator>[\s\S]*?<Name>([\s\S]*?)<\/Name>/);
  const eoriMatch = soapOrXml.match(/<EORI>([\s\S]*?)<\/EORI>/);
  const hsMatch = soapOrXml.match(/<HSCode>([\s\S]*?)<\/HSCode>/);
  const descMatch = soapOrXml.match(/<Description>([\s\S]*?)<\/Description>/);
  const massMatch = soapOrXml.match(/<NetMass[^>]*>([\s\S]*?)<\/NetMass>/);
  const countryMatch = soapOrXml.match(/<CountryOfProduction>([\s\S]*?)<\/CountryOfProduction>/);
  const geoMatch = soapOrXml.match(/<GeoJSONBase64>([\s\S]*?)<\/GeoJSONBase64>/);

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:eudr="http://ec.europa.eu/sanco/tracesnt/eudr/submission/v1">
  <soapenv:Header>${securityHeader}</soapenv:Header>
  <soapenv:Body>
    <eudr:SubmitDdsRequest>
      <eudr:operator>
        <eudr:name>${escXml(compMatch?.[1] || 'Operator')}</eudr:name>
        ${eoriMatch?.[1] ? `<eudr:identifierType>EORI</eudr:identifierType><eudr:identifierValue>${escXml(eoriMatch[1])}</eudr:identifierValue>` : ''}
        <eudr:country>${escXml(countryMatch?.[1] || 'IN')}</eudr:country>
      </eudr:operator>
      <eudr:statement>
        <eudr:internalReferenceNumber>${escXml(refMatch?.[1] || `DDS-${Date.now()}`)}</eudr:internalReferenceNumber>
        <eudr:activityType>EXPORT</eudr:activityType>
        <eudr:commodities>
          <eudr:descriptors>
            <eudr:descriptionOfGoods>${escXml(descMatch?.[1] || 'Coffee')}</eudr:descriptionOfGoods>
            <eudr:hsHeading>${escXml((hsMatch?.[1] || '090111').replace(/\./g, '').slice(0, 6))}</eudr:hsHeading>
            <eudr:goodsMeasure>
              <eudr:netWeight>${escXml(massMatch?.[1] || '1000')}</eudr:netWeight>
            </eudr:goodsMeasure>
          </eudr:descriptors>
          <eudr:producers>
            <eudr:country>${escXml(countryMatch?.[1] || 'IN')}</eudr:country>
            <eudr:geometryGeojson>${geoMatch?.[1] || ''}</eudr:geometryGeojson>
          </eudr:producers>
        </eudr:commodities>
      </eudr:statement>
    </eudr:SubmitDdsRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Build EUDRRetrievalServiceV1 SOAP envelope to poll Reference & Verification Numbers.
 */
export function buildRetrieveDdsSOAPEnvelope(
  ddsIdentifierOrRef: string,
  username: string,
  webServiceKey: string
): string {
  const securityHeader = buildWSSecurityHeader(username, webServiceKey);
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:ret="http://ec.europa.eu/sanco/tracesnt/eudr/retrieval/v1">
  <soapenv:Header>${securityHeader}</soapenv:Header>
  <soapenv:Body>
    <ret:GetStatementByIdentifiersRequest>
      <ret:referenceNumber>${escXml(ddsIdentifierOrRef)}</ret:referenceNumber>
    </ret:GetStatementByIdentifiersRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Parse TRACES NT SOAP response or Fault into structured actionable feedback.
 */
export function parseTracesSoapResponse(xmlText: string): TracesSoapParsedResponse {
  const faultCode = extractTag(xmlText, 'faultcode') || extractTag(xmlText, 'Code');
  const faultString = extractTag(xmlText, 'faultstring') || extractTag(xmlText, 'Reason') || extractTag(xmlText, 'message');

  if (xmlText.includes(':Fault') || xmlText.includes('<Fault') || faultCode) {
    return {
      success: false,
      faultCode: faultCode || 'SOAP_FAULT',
      faultString: faultString || 'TRACES NT rejected the SOAP request.',
      actionableHint: mapTracesFaultToHint(faultString || ''),
    };
  }

  const ddsIdentifier = extractTag(xmlText, 'ddsIdentifier');
  const tracesReferenceNumber = extractTag(xmlText, 'referenceNumber');
  const verificationNumber = extractTag(xmlText, 'verificationNumber');
  const status = extractTag(xmlText, 'status') || 'SUBMITTED';

  return {
    success: true,
    ddsIdentifier: ddsIdentifier || undefined,
    tracesReferenceNumber: tracesReferenceNumber || undefined,
    verificationNumber: verificationNumber || undefined,
    status,
  };
}

function mapTracesFaultToHint(fault: string): string {
  const f = fault.toLowerCase();
  if (f.includes('security') || f.includes('authentication') || f.includes('password') || f.includes('nonce')) {
    return 'Verify TRACES_USERNAME and TRACES_WEB_SERVICE_KEY match the target environment (Acceptance vs Production) and server clock is NTP-synced.';
  }
  if (f.includes('geojson') || f.includes('polygon') || f.includes('self-intersect') || f.includes('topology')) {
    return 'Run the 1-Click Geometry Auto-Healer on your farm polygons to fix unclosed rings, self-intersections, or coordinate precision (<6 decimals).';
  }
  if (f.includes('size') || f.includes('25') || f.includes('limit')) {
    return 'Payload exceeded TRACES NT 25 MB limit. Enable automatic GeoJSON batch chunking or simplify polygon vertices.';
  }
  if (f.includes('eori')) {
    return 'Check the EU Operator EORI number format in Settings (must be a valid EU member state EORI).';
  }
  return 'Inspect the SOAP fault details and validate all required Article 9 fields before resubmitting.';
}

function extractTag(xml: string, tagName: string): string | null {
  const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tagName}[^>]*>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tagName}>`, 'i');
  const match = xml.match(re);
  return match ? match[1].trim() : null;
}

function escXml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
