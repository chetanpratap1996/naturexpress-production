// lib/tracesSoapClient.ts — Server-only EU TRACES NT V4 WS-Security SOAP 1.1 Client & Fault Parser
// Contract verified directly against official Acceptance WSDLs/XSDs in docs/traces-wsdl/v4/

import { createHash, randomBytes } from 'crypto';

// ─── Official TRACES NT V4 Namespaces ─────────────────────────────────────────
export const TRACES_NS = {
  soapenv: 'http://schemas.xmlsoap.org/soap/envelope/',
  wsse: 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd',
  wsu: 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd',
  base: 'http://ec.europa.eu/sanco/tracesnt/base/v4',
  body: 'http://ec.europa.eu/tracesnt/body/v4',
  dds: 'http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4',
  eudrCommon: 'http://ec.europa.eu/tracesnt/certificate/eudr/common/v4',
  echo: 'http://ec.europa.eu/tracesnt/eudr/echo',
} as const;

export const TRACES_ENDPOINTS = {
  acceptance: {
    portal: 'https://acceptance.eudr.webcloud.ec.europa.eu/tracesnt/',
    echo: 'https://acceptance.eudr.webcloud.ec.europa.eu/tracesnt/ws/EudrEchoService',
    ddsV4: 'https://acceptance.eudr.webcloud.ec.europa.eu/tracesnt/ws/EUDRDueDiligenceStatementServiceV4',
    verifyV4: 'https://acceptance.eudr.webcloud.ec.europa.eu/tracesnt/ws/EUDRVerifyDeclarationServiceV4',
  },
  production: {
    portal: 'https://eudr.webcloud.ec.europa.eu/tracesnt/',
    echo: 'https://eudr.webcloud.ec.europa.eu/tracesnt/ws/EudrEchoService',
    ddsV4: 'https://eudr.webcloud.ec.europa.eu/tracesnt/ws/EUDRDueDiligenceStatementServiceV4',
    verifyV4: 'https://eudr.webcloud.ec.europa.eu/tracesnt/ws/EUDRVerifyDeclarationServiceV4',
  },
} as const;

export const TRACES_SOAP_ACTIONS = {
  echo: 'http://ec.europa.eu/tracesnt/eudr/echo',
  submitDds: 'http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4/submitDds',
  amendDds: 'http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4/amendDds',
  withdrawDds: 'http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4/withdrawDds',
  getDds: 'http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4/getDds',
  getDdsByInternalReference:
    'http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4/getDdsByInternalReference',
} as const;

// Official EuropeanCountryType from eudr_common_v4.xsd (EU-27 + XI Northern Ireland)
export const EU_COUNTRY_CODES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'XI',
]);

export type TracesEnvironment = 'acceptance' | 'production';
export type TracesOperatorRole = 'OPERATOR' | 'REPRESENTATIVE_OPERATOR';
export type TracesActivityType = 'IMPORT' | 'EXPORT' | 'DOMESTIC';

export interface TracesAuthOptions {
  username: string;
  webServiceKey: string;
  /** Mandatory WebServiceClientId from TRACES NT profile (e.g. "eudr-test" on Acceptance) */
  webServiceClientId?: string;
  /** Optional OperatorAccessIdentifier (max 16 chars) for body:BodyIdentity header */
  operatorAccessIdentifier?: string;
  /** Optional timestamp TTL in seconds (default 55s, strictly under TRACES 60s window) */
  timestampTtlSeconds?: number;
}

export interface TracesDdsOverviewItem {
  uuid?: string;
  internalReferenceNumber?: string;
  referenceNumber?: string;
  referenceNumberInfo?: string;
  verificationNumber?: string;
  status?: string;
  rejectionReason?: string;
  communicationToOperator?: string;
  date?: string;
  updatedBy?: string;
  version?: string;
}

export interface TracesSoapParsedResponse {
  success: boolean;
  /** UUID returned by submitDds / amendDds / withdrawDds */
  ddsUuid?: string;
  /** Backwards-compatible alias for ddsUuid / legacy ddsIdentifier */
  ddsIdentifier?: string;
  internalReferenceNumber?: string;
  tracesReferenceNumber?: string;
  referenceNumberInfo?: string;
  verificationNumber?: string;
  status?: string;
  rejectionReason?: string;
  communicationToOperator?: string;
  /** Full list of overview records returned by getDds / getDdsByInternalReference (max 100) */
  overviews?: TracesDdsOverviewItem[];
  echoStatus?: string;
  faultCode?: string;
  faultString?: string;
  actionableHint?: string;
}

export interface TracesV4SubmitPayload {
  operatorRole?: TracesOperatorRole;
  internalReferenceNumber: string;
  activityType?: TracesActivityType;
  /** ISO 3166-1 alpha-2 EU Member State or XI where activity occurs (e.g. "DE", "NL", "XI") */
  countryOfActivity?: string;
  /** ISO 3166-1 alpha-2 EU entry/exit country */
  borderCrossCountry?: string;
  comment?: string;
  descriptionOfGoods: string;
  hsHeading: string;
  netWeightKg: number;
  producers: Array<{
    country: string;
    name?: string;
    geometryGeojsonBase64: string;
  }>;
  geoLocationConfidential?: boolean;
  groupedDeclarations?: string[];
  /** Required if operatorRole === 'REPRESENTATIVE_OPERATOR' */
  representedOperator?: {
    operatorName: string;
    eori?: string;
    email?: string;
    country?: string;
  };
}

export function validateTracesEnvironment(value: unknown): TracesEnvironment | null {
  if (value === 'acceptance' || value === 'production') return value;
  return null;
}

/** Strip RFC 2045 line breaks/whitespace from Base64 strings (prevents TRACES WS-Security InternalSystemException) */
export function stripBase64Whitespace(b64: string): string {
  return String(b64 || '').replace(/\s+/g, '');
}

const MAX_TRACES_GEOJSON_BYTES = 25 * 1024 * 1024;

/**
 * Pre-flight validator matching exact constraints in eudr_dds_v4.xsd & eudr_common_v4.xsd.
 */
export function validateSubmitDdsV4Payload(payload: TracesV4SubmitPayload): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const role: TracesOperatorRole = payload.operatorRole || 'OPERATOR';
  const cleanHs = (payload.hsHeading || '').replace(/[^0-9]/g, '');

  if (!/^[0-9]{2,10}$/.test(cleanHs)) {
    errors.push('hsHeading must be 2 to 10 numeric digits per TRACES V4 HSHeadingType.');
  }
  if (!payload.descriptionOfGoods?.trim()) {
    errors.push('descriptionOfGoods is required.');
  } else if (payload.descriptionOfGoods.trim().length > 150) {
    errors.push('descriptionOfGoods exceeds TRACES V4 max length of 150 characters.');
  }
  if (payload.internalReferenceNumber && payload.internalReferenceNumber.trim().length > 50) {
    errors.push('internalReferenceNumber exceeds TRACES V4 max length of 50 characters.');
  }
  if (!Number.isFinite(payload.netWeightKg) || payload.netWeightKg <= 0) {
    errors.push('netWeightKg must be greater than 0.');
  } else if (payload.netWeightKg > 9999999999.999999) {
    errors.push('netWeightKg exceeds TRACES V4 maxInclusive (9999999999.999999 kg).');
  }
  if (!payload.producers || payload.producers.length === 0) {
    errors.push('At least one producer with GeoJSON geometry is required.');
  } else {
    let totalGeoBytes = 0;
    payload.producers.forEach((p, idx) => {
      if (!/^[a-zA-Z]{2}$/.test((p.country || '').trim())) {
        errors.push(`Producer #${idx + 1}: country must be an ISO 3166-1 alpha-2 code.`);
      }
      const cleanB64 = stripBase64Whitespace(p.geometryGeojsonBase64 || '');
      if (!cleanB64) {
        errors.push(`Producer #${idx + 1}: geometryGeojson is empty (EUDR-COMMODITIES-PRODUCER-GEO-EMPTY).`);
      } else {
        const estimatedBytes = Math.floor((cleanB64.length * 3) / 4);
        totalGeoBytes += estimatedBytes;
        if (estimatedBytes > MAX_TRACES_GEOJSON_BYTES) {
          errors.push(
            `Producer #${idx + 1}: geometryGeojson exceeds TRACES NT 25 MB limit (${(estimatedBytes / (1024 * 1024)).toFixed(2)} MB).`
          );
        }
      }
    });
    if (totalGeoBytes > MAX_TRACES_GEOJSON_BYTES) {
      errors.push(
        `Combined producer GeoJSON payload exceeds TRACES NT 25 MB limit (${(totalGeoBytes / (1024 * 1024)).toFixed(2)} MB). Split into multiple DDS filings.`
      );
    }
  }
  if (role === 'REPRESENTATIVE_OPERATOR' && !payload.representedOperator?.operatorName?.trim()) {
    errors.push('representedOperator.operatorName is required when operatorRole is REPRESENTATIVE_OPERATOR.');
  }
  if (payload.countryOfActivity && !EU_COUNTRY_CODES.has(payload.countryOfActivity.toUpperCase())) {
    errors.push(`countryOfActivity "${payload.countryOfActivity}" is not a valid EU-27 or XI country code.`);
  }
  if (payload.borderCrossCountry && !EU_COUNTRY_CODES.has(payload.borderCrossCountry.toUpperCase())) {
    errors.push(`borderCrossCountry "${payload.borderCrossCountry}" is not a valid EU-27 or XI country code.`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Generate OASIS WS-Security header with Timestamp (<60s TTL) + UsernameToken PasswordDigest:
 * PasswordDigest = Base64( SHA1( rawNonceBytes + CreatedUTF8 + WebServiceKeyUTF8 ) )
 */
export function buildWSSecurityHeader(
  username: string,
  webServiceKey: string,
  timestampTtlSeconds = 55
): string {
  const nonceBytes = randomBytes(16);
  const nonceB64 = stripBase64Whitespace(nonceBytes.toString('base64'));
  const nowMs = Date.now();
  const created = new Date(nowMs).toISOString();
  const expires = new Date(nowMs + Math.min(Math.max(timestampTtlSeconds, 10), 59) * 1000).toISOString();

  const sha1 = createHash('sha1');
  sha1.update(nonceBytes);
  sha1.update(created, 'utf-8');
  sha1.update(webServiceKey, 'utf-8');
  const passwordDigest = stripBase64Whitespace(sha1.digest('base64'));

  return `<wsse:Security xmlns:wsse="${TRACES_NS.wsse}" xmlns:wsu="${TRACES_NS.wsu}">
    <wsu:Timestamp wsu:Id="TS-1">
      <wsu:Created>${created}</wsu:Created>
      <wsu:Expires>${expires}</wsu:Expires>
    </wsu:Timestamp>
    <wsse:UsernameToken wsu:Id="UT-1">
      <wsse:Username>${escXml(username)}</wsse:Username>
      <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${passwordDigest}</wsse:Password>
      <wsse:Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonceB64}</wsse:Nonce>
      <wsu:Created>${created}</wsu:Created>
    </wsse:UsernameToken>
  </wsse:Security>`;
}

/**
 * Build the complete SOAP Header combining WS-Security, mandatory base:WebServiceClientId,
 * and optional body:BodyIdentity (OperatorAccessIdentifier).
 */
export function buildTracesSoapHeader(auth: TracesAuthOptions): string {
  const securityHeader = buildWSSecurityHeader(
    auth.username,
    auth.webServiceKey,
    auth.timestampTtlSeconds ?? 55
  );
  const clientIdHeader = auth.webServiceClientId?.trim()
    ? `\n    <base:WebServiceClientId>${escXml(auth.webServiceClientId.trim())}</base:WebServiceClientId>`
    : '';
  const bodyIdentityHeader = auth.operatorAccessIdentifier?.trim()
    ? `\n    <body:BodyIdentity><body:OperatorAccessIdentifier>${escXml(
        auth.operatorAccessIdentifier.trim().slice(0, 16)
      )}</body:OperatorAccessIdentifier></body:BodyIdentity>`
    : '';

  return `<soapenv:Header>
    ${securityHeader}${clientIdHeader}${bodyIdentityHeader}
  </soapenv:Header>`;
}

/**
 * Build official EudrEchoService SOAP 1.1 envelope to verify connectivity and credentials.
 * Always declares xmlns:body so optional BodyIdentity header is valid XML.
 */
export function buildEchoSOAPEnvelope(
  auth: TracesAuthOptions,
  query = 'NatureXpress-HealthCheck'
): string {
  const header = buildTracesSoapHeader(auth);
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="${TRACES_NS.soapenv}"
                  xmlns:base="${TRACES_NS.base}"
                  xmlns:body="${TRACES_NS.body}"
                  xmlns:echo="${TRACES_NS.echo}">
  ${header}
  <soapenv:Body>
    <echo:EudrEchoRequest>
      <echo:query>${escXml(query)}</echo:query>
    </echo:EudrEchoRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

function buildDdsStatementBodyXml(
  payload: TracesV4SubmitPayload,
  includeGroupedDeclarations = true
): string {
  const operatorRole: TracesOperatorRole = payload.operatorRole || 'OPERATOR';
  const activityType: TracesActivityType = payload.activityType || 'IMPORT';
  const cleanHs = payload.hsHeading.replace(/[^0-9]/g, '').slice(0, 10) || '090111';
  const internalRef = payload.internalReferenceNumber.trim().slice(0, 50);
  const description = payload.descriptionOfGoods.trim().slice(0, 150) || 'EUDR Commodity';
  const netWeight = formatDecimalMax6(payload.netWeightKg);
  const geoConfidential = payload.geoLocationConfidential ? 'true' : 'false';

  const representedXml =
    operatorRole === 'REPRESENTATIVE_OPERATOR' && payload.representedOperator
      ? `
        <dds:representedOperator>${
          payload.representedOperator.eori
            ? `
          <eudrCommon:operatorReferenceNumber>
            <eudrCommon:identifierType>eori</eudrCommon:identifierType>
            <eudrCommon:identifierValue>${escXml(payload.representedOperator.eori.trim().slice(0, 80))}</eudrCommon:identifierValue>
          </eudrCommon:operatorReferenceNumber>`
            : ''
        }${
          payload.representedOperator.email
            ? `
          <eudrCommon:operatorEmail>${escXml(payload.representedOperator.email.trim().slice(0, 200))}</eudrCommon:operatorEmail>`
            : ''
        }
          <eudrCommon:operatorName>${escXml(payload.representedOperator.operatorName.trim().slice(0, 200))}</eudrCommon:operatorName>
        </dds:representedOperator>`
      : '';

  const producersXml = payload.producers
    .filter((p) => p.geometryGeojsonBase64?.trim())
    .slice(0, 1000)
    .map(
      (p, idx) => `
          <dds:producers>
            <dds:position>${idx + 1}</dds:position>
            <dds:country>${escXml((p.country || 'IN').toUpperCase().slice(0, 2))}</dds:country>${
              p.name ? `\n            <dds:name>${escXml(p.name.trim().slice(0, 500))}</dds:name>` : ''
            }
            <dds:geometryGeojson>${stripBase64Whitespace(p.geometryGeojsonBase64)}</dds:geometryGeojson>
          </dds:producers>`
    )
    .join('');

  const groupedXml =
    includeGroupedDeclarations && payload.groupedDeclarations?.length
      ? payload.groupedDeclarations
          .filter(Boolean)
          .slice(0, 2000)
          .map(
            (ref) => `
        <dds:groupedDeclarations>
          <eudrCommon:groupedDeclaration>${escXml(ref.trim().slice(0, 14))}</eudrCommon:groupedDeclaration>
        </dds:groupedDeclarations>`
          )
          .join('')
      : '';

  return `<dds:statement>
        <dds:internalReferenceNumber>${escXml(internalRef)}</dds:internalReferenceNumber>
        <dds:activityType>${activityType}</dds:activityType>${representedXml}${
          payload.countryOfActivity
            ? `\n        <dds:countryOfActivity>${escXml(payload.countryOfActivity.toUpperCase().slice(0, 2))}</dds:countryOfActivity>`
            : ''
        }${
          payload.borderCrossCountry
            ? `\n        <dds:borderCrossCountry>${escXml(payload.borderCrossCountry.toUpperCase().slice(0, 2))}</dds:borderCrossCountry>`
            : ''
        }${
          payload.comment
            ? `\n        <dds:comment>${escXml(payload.comment.trim().slice(0, 2000))}</dds:comment>`
            : ''
        }
        <dds:commodities>
          <dds:position>1</dds:position>
          <dds:descriptors>
            <eudrCommon:descriptionOfGoods>${escXml(description)}</eudrCommon:descriptionOfGoods>
            <eudrCommon:goodsMeasure>
              <eudrCommon:netWeight>${netWeight}</eudrCommon:netWeight>
            </eudrCommon:goodsMeasure>
          </dds:descriptors>
          <dds:hsHeading>${escXml(cleanHs)}</dds:hsHeading>${producersXml}
        </dds:commodities>
        <dds:geoLocationConfidential>${geoConfidential}</dds:geoLocationConfidential>${groupedXml}
      </dds:statement>`;
}

/**
 * Build official XSD-compliant EUDRDueDiligenceStatementServiceV4 SubmitDdsRequest SOAP envelope.
 */
export function buildSubmitDdsV4SOAPEnvelope(
  payload: TracesV4SubmitPayload,
  auth: TracesAuthOptions
): string {
  const header = buildTracesSoapHeader(auth);
  const operatorRole: TracesOperatorRole = payload.operatorRole || 'OPERATOR';
  const statementXml = buildDdsStatementBodyXml(payload, true);

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="${TRACES_NS.soapenv}"
                  xmlns:base="${TRACES_NS.base}"
                  xmlns:body="${TRACES_NS.body}"
                  xmlns:dds="${TRACES_NS.dds}"
                  xmlns:eudrCommon="${TRACES_NS.eudrCommon}">
  ${header}
  <soapenv:Body>
    <dds:SubmitDdsRequest>
      <dds:operatorRole>${operatorRole}</dds:operatorRole>
      ${statementXml}
    </dds:SubmitDdsRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Build official V4 AmendDdsRequest SOAP envelope (valid within 72-hour amendment window).
 * Note: groupedDeclarations are omitted because TRACES rejects them on amend.
 */
export function buildAmendDdsV4SOAPEnvelope(
  uuid: string,
  payload: TracesV4SubmitPayload,
  auth: TracesAuthOptions
): string {
  const header = buildTracesSoapHeader(auth);
  const statementXml = buildDdsStatementBodyXml(payload, false);

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="${TRACES_NS.soapenv}"
                  xmlns:base="${TRACES_NS.base}"
                  xmlns:body="${TRACES_NS.body}"
                  xmlns:dds="${TRACES_NS.dds}"
                  xmlns:eudrCommon="${TRACES_NS.eudrCommon}">
  ${header}
  <soapenv:Body>
    <dds:AmendDdsRequest>
      <dds:uuid>${escXml(uuid.trim())}</dds:uuid>
      ${statementXml}
    </dds:AmendDdsRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Build official V4 WithdrawDdsRequest SOAP envelope.
 * Cancels a SUBMITTED DDS (CANCELLED) or withdraws an AVAILABLE DDS within 72h (WITHDRAWN).
 */
export function buildWithdrawDdsV4SOAPEnvelope(
  uuid: string,
  auth: TracesAuthOptions
): string {
  const header = buildTracesSoapHeader(auth);

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="${TRACES_NS.soapenv}"
                  xmlns:base="${TRACES_NS.base}"
                  xmlns:body="${TRACES_NS.body}"
                  xmlns:dds="${TRACES_NS.dds}">
  ${header}
  <soapenv:Body>
    <dds:WithdrawDdsRequest>
      <dds:uuid>${escXml(uuid.trim())}</dds:uuid>
    </dds:WithdrawDdsRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Extract structured V4 payload fields from NatureXpress internal DDS XML.
 */
export function extractV4PayloadFromDdsXml(
  soapOrXml: string,
  operatorRole: TracesOperatorRole = 'OPERATOR'
): TracesV4SubmitPayload {
  const refMatch = soapOrXml.match(/<DocumentId>([\s\S]*?)<\/DocumentId>/);
  const hsMatch = soapOrXml.match(/<HSCode>([\s\S]*?)<\/HSCode>/);
  const descMatch = soapOrXml.match(/<Description>([\s\S]*?)<\/Description>/);
  const massMatch = soapOrXml.match(/<NetMass[^>]*>([\s\S]*?)<\/NetMass>/);
  const countryMatch = soapOrXml.match(/<CountryOfProduction>([\s\S]*?)<\/CountryOfProduction>/);
  const buyerCountryMatch = soapOrXml.match(/<Buyer>[\s\S]*?<Country>([\s\S]*?)<\/Country>/);
  const buyerNameMatch = soapOrXml.match(/<Buyer>[\s\S]*?<Name>([\s\S]*?)<\/Name>/);
  const geoMatch = soapOrXml.match(/<GeoJSONBase64>([\s\S]*?)<\/GeoJSONBase64>/);
  const compMatch = soapOrXml.match(/<Operator>[\s\S]*?<Name>([\s\S]*?)<\/Name>/);
  const eoriMatch = soapOrXml.match(/<Operator>[\s\S]*?<EORI>([\s\S]*?)<\/EORI>/);

  const euCountry = normalizeEuCountry(buyerCountryMatch?.[1]);

  return {
    operatorRole,
    internalReferenceNumber: refMatch?.[1]?.trim() || `DDS-${Date.now()}`,
    activityType: 'IMPORT',
    countryOfActivity: euCountry,
    borderCrossCountry: euCountry,
    descriptionOfGoods: descMatch?.[1]?.trim() || 'Coffee',
    hsHeading: hsMatch?.[1]?.trim() || '090111',
    netWeightKg: Number(massMatch?.[1] || 1000),
    producers: [
      {
        country: countryMatch?.[1]?.trim() || 'IN',
        name: compMatch?.[1]?.trim(),
        geometryGeojsonBase64: geoMatch?.[1]?.trim() || '',
      },
    ],
    geoLocationConfidential: false,
    representedOperator:
      operatorRole === 'REPRESENTATIVE_OPERATOR' && (buyerNameMatch?.[1] || compMatch?.[1])
        ? {
            operatorName: (buyerNameMatch?.[1] || compMatch?.[1] || '').trim(),
            eori: eoriMatch?.[1]?.trim() || undefined,
            country: euCountry,
          }
        : undefined,
  };
}

/**
 * Inject WS-Security + WebServiceClientId headers into an existing SOAP Envelope,
 * OR convert a NatureXpress DDS XML string into a strict V4 SubmitDdsRequest SOAP envelope.
 */
export function injectWSSecurityIntoSoapEnvelope(
  soapOrXml: string,
  username: string,
  webServiceKey: string,
  webServiceClientId?: string,
  operatorAccessIdentifier?: string,
  operatorRole: TracesOperatorRole = 'OPERATOR'
): string {
  const auth: TracesAuthOptions = {
    username,
    webServiceKey,
    webServiceClientId,
    operatorAccessIdentifier,
  };
  const header = buildTracesSoapHeader(auth);

  if (soapOrXml.includes('<soapenv:Envelope') || soapOrXml.includes('<soap:Envelope')) {
    if (soapOrXml.includes('<soapenv:Header/>')) {
      return soapOrXml.replace('<soapenv:Header/>', header);
    }
    if (soapOrXml.includes('<soapenv:Header>')) {
      return soapOrXml.replace(/<soapenv:Header>[\s\S]*?<\/soapenv:Header>/, header);
    }
    return soapOrXml.replace('<soapenv:Body>', `${header}\n  <soapenv:Body>`);
  }

  return buildSubmitDdsV4SOAPEnvelope(extractV4PayloadFromDdsXml(soapOrXml, operatorRole), auth);
}

/**
 * Build V4 getDds SOAP envelope (lookup by TRACES-assigned UUID).
 * Note: getDdsByIdentifiers is discontinued in TRACES NT V4.
 */
export function buildGetDdsByUuidSOAPEnvelope(
  uuids: string[],
  auth: TracesAuthOptions
): string {
  const header = buildTracesSoapHeader(auth);
  const uuidNodes = uuids
    .filter(Boolean)
    .slice(0, 100)
    .map((u) => `      <dds:uuidList>${escXml(u.trim())}</dds:uuidList>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="${TRACES_NS.soapenv}"
                  xmlns:base="${TRACES_NS.base}"
                  xmlns:body="${TRACES_NS.body}"
                  xmlns:dds="${TRACES_NS.dds}">
  ${header}
  <soapenv:Body>
    <dds:GetDdsRequest>
${uuidNodes}
    </dds:GetDdsRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Build V4 getDdsByInternalReference SOAP envelope (lookup by operator internalReferenceNumber).
 * Replaces the discontinued getDdsByIdentifiers operation.
 */
export function buildRetrieveDdsSOAPEnvelope(
  internalReference: string,
  usernameOrAuth: string | TracesAuthOptions,
  webServiceKey?: string
): string {
  const auth: TracesAuthOptions =
    typeof usernameOrAuth === 'string'
      ? { username: usernameOrAuth, webServiceKey: webServiceKey || '' }
      : usernameOrAuth;
  const header = buildTracesSoapHeader(auth);

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="${TRACES_NS.soapenv}"
                  xmlns:base="${TRACES_NS.base}"
                  xmlns:body="${TRACES_NS.body}"
                  xmlns:dds="${TRACES_NS.dds}">
  ${header}
  <soapenv:Body>
    <dds:GetDdsByInternalReferenceRequest>
      <dds:internalReference>${escXml(internalReference.trim().slice(0, 50))}</dds:internalReference>
    </dds:GetDdsByInternalReferenceRequest>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Parse TRACES NT V4 SOAP response (Echo, SubmitDds, AmendDds, WithdrawDds, GetDds,
 * GetDdsByInternalReference) or SOAP Fault into structured actionable feedback.
 */
export function parseTracesSoapResponse(xmlText: string): TracesSoapParsedResponse {
  const faultCode = extractTag(xmlText, 'faultcode') || extractTag(xmlText, 'Code');
  const faultString =
    extractTag(xmlText, 'faultstring') ||
    extractTag(xmlText, 'Reason') ||
    extractTag(xmlText, 'errorMessage') ||
    extractTag(xmlText, 'message');

  if (
    xmlText.includes(':Fault') ||
    xmlText.includes('<Fault') ||
    xmlText.includes('ValidationException') ||
    xmlText.includes('PermissionDeniedException') ||
    xmlText.includes('NotFoundException') ||
    xmlText.includes('EudrEchoServiceFault') ||
    faultCode
  ) {
    const combinedFault = `${faultCode || ''} ${faultString || ''} ${xmlText.slice(0, 1200)}`;
    return {
      success: false,
      faultCode: faultCode || 'SOAP_FAULT',
      faultString: faultString || 'TRACES NT rejected the SOAP request.',
      actionableHint: mapTracesFaultToHint(combinedFault),
    };
  }

  // Parse all <ddsOverviewList> blocks (max 100 returned by V4 getDds / getDdsByInternalReference)
  const overviewBlocks = Array.from(
    xmlText.matchAll(/<(?:[a-zA-Z0-9_-]+:)?ddsOverviewList[^>]*>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?ddsOverviewList>/gi)
  ).map((m) => m[1]);

  const overviews: TracesDdsOverviewItem[] = overviewBlocks.map((block) => ({
    uuid: extractTag(block, 'uuid') || undefined,
    internalReferenceNumber: extractTag(block, 'internalReferenceNumber') || undefined,
    referenceNumber: extractTag(block, 'referenceNumber') || undefined,
    referenceNumberInfo: extractTag(block, 'referenceNumberInfo') || undefined,
    verificationNumber: extractTag(block, 'verificationNumber') || undefined,
    status: extractTag(block, 'status') || undefined,
    rejectionReason: extractTag(block, 'rejectionReason') || undefined,
    communicationToOperator: extractTag(block, 'content') || undefined,
    date: extractTag(block, 'date') || undefined,
    updatedBy: extractTag(block, 'updatedBy') || undefined,
    version: extractTag(block, 'version') || undefined,
  }));

  const primary = overviews[0];
  const ddsUuid = primary?.uuid || extractTag(xmlText, 'uuid') || undefined;
  const ddsIdentifier = extractTag(xmlText, 'ddsIdentifier') || ddsUuid;
  const internalReferenceNumber = primary?.internalReferenceNumber || extractTag(xmlText, 'internalReferenceNumber') || undefined;
  const tracesReferenceNumber = primary?.referenceNumber || extractTag(xmlText, 'referenceNumber') || undefined;
  const referenceNumberInfo = primary?.referenceNumberInfo || extractTag(xmlText, 'referenceNumberInfo') || undefined;
  const verificationNumber = primary?.verificationNumber || extractTag(xmlText, 'verificationNumber') || undefined;
  const rejectionReason = primary?.rejectionReason || extractTag(xmlText, 'rejectionReason') || undefined;
  const communicationToOperator = primary?.communicationToOperator || undefined;
  const status = primary?.status || extractTag(xmlText, 'status') || 'SUBMITTED';

  return {
    success: true,
    ddsUuid,
    ddsIdentifier,
    internalReferenceNumber,
    tracesReferenceNumber,
    referenceNumberInfo,
    verificationNumber,
    rejectionReason,
    communicationToOperator,
    overviews: overviews.length > 0 ? overviews : undefined,
    echoStatus: xmlText.includes('EudrEchoResponse') ? status : undefined,
    status,
  };
}

function mapTracesFaultToHint(fault: string): string {
  const f = fault.toLowerCase();
  if (f.includes('eudr_api_amend_deadline_elapsed')) {
    return 'The 72-hour amendment/withdrawal window has elapsed. Request an extension from your Competent Authority or submit a new DDS.';
  }
  if (f.includes('eudr-grouping-not-allowed-on-amend')) {
    return 'Grouped declarations cannot be added, changed, or removed on amend. Submit a new DDS instead.';
  }
  if (
    f.includes('security') ||
    f.includes('authentication') ||
    f.includes('password') ||
    f.includes('nonce') ||
    f.includes('timestamp')
  ) {
    return 'Verify TRACES_USERNAME and TRACES_WEB_SERVICE_KEY match the target environment (Acceptance vs Production) and server clock is NTP-synced.';
  }
  if (f.includes('clientid') || f.includes('webserviceclientid')) {
    return 'Provide a valid WebServiceClientId in Settings -> TRACES NT (e.g. "eudr-test" on Acceptance or your assigned ID from TRACES Web Services Access).';
  }
  if (f.includes('bodyidentity') || f.includes('operatoraccessidentifier')) {
    return 'Provide your 16-character OperatorAccessIdentifier in Settings -> TRACES NT if required by your TRACES operator profile.';
  }
  if (
    f.includes('eudr-commodities-producer-geo-empty') ||
    f.includes('geojson') ||
    f.includes('polygon') ||
    f.includes('self-intersect') ||
    f.includes('topology')
  ) {
    return 'Run the 1-Click Geometry Auto-Healer on your farm polygons to ensure every producer has valid closed RFC 7946 GeoJSON (>= 6 decimal digits).';
  }
  if (f.includes('size') || f.includes('25') || f.includes('limit')) {
    return 'Payload exceeded TRACES NT 25 MB limit. Enable automatic GeoJSON batch chunking or simplify polygon vertices.';
  }
  if (f.includes('eori')) {
    return 'Check the EU Operator EORI number format in Settings (must be a valid EU member state EORI).';
  }
  if (f.includes('discontinued') || f.includes('getddsbyidentifiers')) {
    return 'getDdsByIdentifiers is discontinued in TRACES NT V4. Use getDds (by UUID) or getDdsByInternalReference instead.';
  }
  return 'Inspect the SOAP fault details and validate all required Article 9 fields before resubmitting.';
}

function formatDecimalMax6(value: number): string {
  const safe = Number.isFinite(value) && value >= 0 ? value : 0;
  const fixed = safe.toFixed(6).replace(/\.?0+$/, '');
  return fixed.includes('.') ? fixed : `${fixed}.00`;
}

function normalizeEuCountry(code?: string): string {
  const clean = (code || '').trim().toUpperCase().slice(0, 2);
  return EU_COUNTRY_CODES.has(clean) ? clean : 'DE';
}

function unescXml(val: string): string {
  return val
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function extractTag(xml: string, tagName: string): string | null {
  const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tagName}[^>]*>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_-]+:)?${tagName}>`, 'i');
  const match = xml.match(re);
  return match ? unescXml(match[1].trim()) : null;
}

function escXml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
