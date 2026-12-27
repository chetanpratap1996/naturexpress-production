// scripts/test-traces-acceptance.mjs
// Real EU TRACES NT V4 Acceptance round-trip verifier (synthetic polygon — no farmer data needed!)
//
// Usage (PowerShell):
//   $env:TRACES_USERNAME="your-eu-login-username"
//   $env:TRACES_WEB_SERVICE_KEY="your-acceptance-ws-key"
//   $env:TRACES_WS_CLIENT_ID="eudr-test"
//   $env:TRACES_EU_COUNTRY="DE"
//   node scripts/test-traces-acceptance.mjs
//
// Optional flags:
//   --echo-only     Only run EudrEchoService healthcheck
//   --operator-id   Optional 16-char OperatorAccessIdentifier for BodyIdentity header

import { createHash, randomBytes } from 'crypto';

const ECHO_URL = 'https://acceptance.eudr.webcloud.ec.europa.eu/tracesnt/ws/EudrEchoService';
const DDS_V4_URL =
  'https://acceptance.eudr.webcloud.ec.europa.eu/tracesnt/ws/EUDRDueDiligenceStatementServiceV4';

const username = process.env.TRACES_USERNAME?.trim();
const wsKey = process.env.TRACES_WEB_SERVICE_KEY?.trim();
const clientId = (process.env.TRACES_WS_CLIENT_ID || 'eudr-test').trim();
const operatorAccessId = process.env.TRACES_OPERATOR_ACCESS_ID?.trim() || '';
const euCountry = (process.env.TRACES_EU_COUNTRY || 'DE').toUpperCase().slice(0, 2);
const echoOnly = process.argv.includes('--echo-only');

if (!username || !wsKey) {
  console.error('Missing TRACES_USERNAME or TRACES_WEB_SERVICE_KEY env vars.');
  console.error('Example:');
  console.error('  $env:TRACES_USERNAME="your-user"');
  console.error('  $env:TRACES_WEB_SERVICE_KEY="your-key"');
  console.error('  $env:TRACES_WS_CLIENT_ID="eudr-test"');
  console.error('  node scripts/test-traces-acceptance.mjs');
  process.exit(1);
}

const esc = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

function buildHeader() {
  const nonceBytes = randomBytes(16);
  const nonceB64 = nonceBytes.toString('base64');
  const now = Date.now();
  const created = new Date(now).toISOString();
  const expires = new Date(now + 55_000).toISOString();
  const sha1 = createHash('sha1');
  sha1.update(nonceBytes);
  sha1.update(created, 'utf-8');
  sha1.update(wsKey, 'utf-8');
  const digest = sha1.digest('base64');

  const bodyId = operatorAccessId
    ? `\n    <body:BodyIdentity><body:OperatorAccessIdentifier>${esc(operatorAccessId.slice(0, 16))}</body:OperatorAccessIdentifier></body:BodyIdentity>`
    : '';

  return `<soapenv:Header>
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd"
                   xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">
      <wsu:Timestamp wsu:Id="TS-1">
        <wsu:Created>${created}</wsu:Created>
        <wsu:Expires>${expires}</wsu:Expires>
      </wsu:Timestamp>
      <wsse:UsernameToken wsu:Id="UT-1">
        <wsse:Username>${esc(username)}</wsse:Username>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${digest}</wsse:Password>
        <wsse:Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonceB64}</wsse:Nonce>
        <wsu:Created>${created}</wsu:Created>
      </wsse:UsernameToken>
    </wsse:Security>
    <base:WebServiceClientId>${esc(clientId)}</base:WebServiceClientId>${bodyId}
  </soapenv:Header>`;
}

const extract = (xml, tag) => {
  const m = xml.match(new RegExp(`<(?:[\\w-]+:)?${tag}[^>]*>([\\s\\S]*?)<\\/(?:[\\w-]+:)?${tag}>`, 'i'));
  return m ? m[1].trim() : null;
};

async function soapPost(url, action, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `"${action}"` },
    body,
  });
  const text = await res.text();
  return { status: res.status, ok: res.ok, text };
}

async function main() {
  console.log('1) Testing EudrEchoService...');
  const echoEnv = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:base="http://ec.europa.eu/sanco/tracesnt/base/v4"
                  xmlns:body="http://ec.europa.eu/tracesnt/body/v4"
                  xmlns:echo="http://ec.europa.eu/tracesnt/eudr/echo">
  ${buildHeader()}
  <soapenv:Body>
    <echo:EudrEchoRequest>
      <echo:query>NatureXpress-Acceptance-Test</echo:query>
    </echo:EudrEchoRequest>
  </soapenv:Body>
</soapenv:Envelope>`;

  const echoRes = await soapPost(ECHO_URL, 'http://ec.europa.eu/tracesnt/eudr/echo', echoEnv);
  console.log(`   HTTP ${echoRes.status}`);
  if (!echoRes.ok || echoRes.text.includes(':Fault')) {
    console.error('   Echo FAILED:\n', echoRes.text.slice(0, 1200));
    process.exit(1);
  }
  console.log('   Echo status:', extract(echoRes.text, 'status'));
  if (echoOnly) return;

  // Synthetic valid closed WGS 84 polygon (>4 ha coffee plot in Coorg, India — test fixture only)
  const syntheticGeoJson = {
    type: 'Polygon',
    coordinates: [
      [
        [75.738123, 12.424123],
        [75.741123, 12.424123],
        [75.741123, 12.427123],
        [75.738123, 12.427123],
        [75.738123, 12.424123],
      ],
    ],
  };
  const geoB64 = Buffer.from(JSON.stringify(syntheticGeoJson), 'utf-8').toString('base64');
  const internalRef = `NX-ACC-${Date.now()}`;

  console.log(`2) Submitting synthetic DDS (${internalRef}) to EUDRDueDiligenceStatementServiceV4...`);
  const submitEnv = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:base="http://ec.europa.eu/sanco/tracesnt/base/v4"
                  xmlns:body="http://ec.europa.eu/tracesnt/body/v4"
                  xmlns:dds="http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4"
                  xmlns:eudrCommon="http://ec.europa.eu/tracesnt/certificate/eudr/common/v4">
  ${buildHeader()}
  <soapenv:Body>
    <dds:SubmitDdsRequest>
      <dds:operatorRole>OPERATOR</dds:operatorRole>
      <dds:statement>
        <dds:internalReferenceNumber>${internalRef}</dds:internalReferenceNumber>
        <dds:activityType>IMPORT</dds:activityType>
        <dds:countryOfActivity>${euCountry}</dds:countryOfActivity>
        <dds:borderCrossCountry>${euCountry}</dds:borderCrossCountry>
        <dds:commodities>
          <dds:position>1</dds:position>
          <dds:descriptors>
            <eudrCommon:descriptionOfGoods>Green coffee beans (Acceptance synthetic test)</eudrCommon:descriptionOfGoods>
            <eudrCommon:goodsMeasure>
              <eudrCommon:netWeight>1000.00</eudrCommon:netWeight>
            </eudrCommon:goodsMeasure>
          </dds:descriptors>
          <dds:hsHeading>090111</dds:hsHeading>
          <dds:producers>
            <dds:position>1</dds:position>
            <dds:country>IN</dds:country>
            <dds:name>Synthetic Acceptance Test Plot</dds:name>
            <dds:geometryGeojson>${geoB64}</dds:geometryGeojson>
          </dds:producers>
        </dds:commodities>
        <dds:geoLocationConfidential>false</dds:geoLocationConfidential>
      </dds:statement>
    </dds:SubmitDdsRequest>
  </soapenv:Body>
</soapenv:Envelope>`;

  const submitRes = await soapPost(
    DDS_V4_URL,
    'http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4/submitDds',
    submitEnv
  );
  console.log(`   HTTP ${submitRes.status}`);
  if (!submitRes.ok || submitRes.text.includes(':Fault') || submitRes.text.includes('Exception')) {
    console.error('   Submit FAILED:\n', submitRes.text.slice(0, 2000));
    process.exit(1);
  }

  const uuid = extract(submitRes.text, 'uuid');
  console.log('   Assigned DDS UUID:', uuid);

  console.log('3) Retrieving DDS overview via getDds...');
  const getEnv = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
                  xmlns:base="http://ec.europa.eu/sanco/tracesnt/base/v4"
                  xmlns:body="http://ec.europa.eu/tracesnt/body/v4"
                  xmlns:dds="http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4">
  ${buildHeader()}
  <soapenv:Body>
    <dds:GetDdsRequest>
      <dds:uuidList>${uuid}</dds:uuidList>
    </dds:GetDdsRequest>
  </soapenv:Body>
</soapenv:Envelope>`;

  const getRes = await soapPost(
    DDS_V4_URL,
    'http://ec.europa.eu/tracesnt/certificate/eudr/due-diligence-statement/v4/getDds',
    getEnv
  );
  console.log(`   HTTP ${getRes.status}`);
  console.log('   status:', extract(getRes.text, 'status'));
  console.log('   referenceNumber:', extract(getRes.text, 'referenceNumber'));
  console.log('   verificationNumber:', extract(getRes.text, 'verificationNumber'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
