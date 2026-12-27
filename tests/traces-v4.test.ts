import { describe, it, expect } from 'vitest';
import {
  buildAmendDdsV4SOAPEnvelope,
  buildEchoSOAPEnvelope,
  buildGetDdsByUuidSOAPEnvelope,
  buildRetrieveDdsSOAPEnvelope,
  buildSubmitDdsV4SOAPEnvelope,
  buildWithdrawDdsV4SOAPEnvelope,
  buildWSSecurityHeader,
  EU_COUNTRY_CODES,
  parseTracesSoapResponse,
  TRACES_NS,
  validateSubmitDdsV4Payload,
  validateTracesEnvironment,
} from '../lib/tracesSoapClient';
import {
  decryptTracesKey,
  encryptTracesKey,
  maskSecretHint,
} from '../lib/tracesCredentials';

describe('TRACES NT V4 official WSDL/XSD contract compliance', () => {
  const auth = {
    username: 'eu-operator@example.eu',
    webServiceKey: 'super-secret-ws-key-1234',
    webServiceClientId: 'eudr-test',
    operatorAccessIdentifier: 'OP12345678901234',
  };

  it('includes wsu:Timestamp (<60s TTL) and UsernameToken PasswordDigest', () => {
    const header = buildWSSecurityHeader(auth.username, auth.webServiceKey, 55);
    expect(header).toContain('<wsu:Timestamp');
    expect(header).toContain('<wsu:Created>');
    expect(header).toContain('<wsu:Expires>');
    expect(header).toContain('#PasswordDigest');
    expect(header).toContain('<wsse:Nonce');

    const createdMatch = header.match(/<wsu:Created>(.*?)<\/wsu:Created>/);
    const expiresMatch = header.match(/<wsu:Expires>(.*?)<\/wsu:Expires>/);
    expect(createdMatch?.[1]).toBeTruthy();
    expect(expiresMatch?.[1]).toBeTruthy();
    const diffMs = new Date(expiresMatch![1]).getTime() - new Date(createdMatch![1]).getTime();
    expect(diffMs).toBeGreaterThanOrEqual(10_000);
    expect(diffMs).toBeLessThanOrEqual(59_000);
  });

  it('builds official EudrEchoService envelope with base:WebServiceClientId and xmlns:body', () => {
    const xml = buildEchoSOAPEnvelope(auth, 'ping');
    expect(xml).toContain(`xmlns:echo="${TRACES_NS.echo}"`);
    expect(xml).toContain(`xmlns:body="${TRACES_NS.body}"`);
    expect(xml).toContain('<base:WebServiceClientId>eudr-test</base:WebServiceClientId>');
    expect(xml).toContain('<body:OperatorAccessIdentifier>OP12345678901234</body:OperatorAccessIdentifier>');
    expect(xml).toContain('<echo:EudrEchoRequest>');
    expect(xml).toContain('<echo:query>ping</echo:query>');
  });

  it('includes XI (Northern Ireland) in official EU country allowlist and validates environments strictly', () => {
    expect(EU_COUNTRY_CODES.has('XI')).toBe(true);
    expect(EU_COUNTRY_CODES.has('DE')).toBe(true);
    expect(EU_COUNTRY_CODES.has('IN')).toBe(false);

    expect(validateTracesEnvironment('acceptance')).toBe('acceptance');
    expect(validateTracesEnvironment('production')).toBe('production');
    expect(validateTracesEnvironment('staging')).toBeNull();
  });

  it('pre-flight validates V4 XSD payload constraints before hitting TRACES', () => {
    const bad = validateSubmitDdsV4Payload({
      operatorRole: 'REPRESENTATIVE_OPERATOR',
      internalReferenceNumber: 'X'.repeat(55),
      descriptionOfGoods: 'Coffee',
      hsHeading: 'ABC',
      netWeightKg: -5,
      countryOfActivity: 'US',
      producers: [{ country: 'IND', geometryGeojsonBase64: '' }],
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(5);
  });

  it('builds XSD-compliant SubmitDdsRequest V4 envelope (exact element order & namespaces)', () => {
    const xml = buildSubmitDdsV4SOAPEnvelope(
      {
        operatorRole: 'OPERATOR',
        internalReferenceNumber: 'NX-2026-001',
        activityType: 'IMPORT',
        countryOfActivity: 'XI',
        borderCrossCountry: 'XI',
        descriptionOfGoods: 'Green coffee beans',
        hsHeading: '0901.11',
        netWeightKg: 12500.5,
        producers: [
          { country: 'IN', name: 'Plot A', geometryGeojsonBase64: 'eyJ0eXBlIjoiUG9pbnQifQ==' },
        ],
        geoLocationConfidential: false,
      },
      auth
    );

    expect(xml).toContain('<base:WebServiceClientId>eudr-test</base:WebServiceClientId>');
    expect(xml).toContain('<body:OperatorAccessIdentifier>OP12345678901234</body:OperatorAccessIdentifier>');
    expect(xml).toContain('<dds:operatorRole>OPERATOR</dds:operatorRole>');
    expect(xml).toContain('<dds:countryOfActivity>XI</dds:countryOfActivity>');
    expect(xml).toContain('<dds:hsHeading>090111</dds:hsHeading>');
    expect(xml).toContain('<eudrCommon:descriptionOfGoods>Green coffee beans</eudrCommon:descriptionOfGoods>');
    expect(xml).toContain('<eudrCommon:netWeight>12500.5</eudrCommon:netWeight>');
    expect(xml).toContain('<dds:geoLocationConfidential>false</dds:geoLocationConfidential>');
    // Verify descriptors appears before hsHeading per XSD sequence
    expect(xml.indexOf('<dds:descriptors>')).toBeLessThan(xml.indexOf('<dds:hsHeading>'));
  });

  it('builds V4 AmendDdsRequest (omitting groupedDeclarations) and WithdrawDdsRequest', () => {
    const amendXml = buildAmendDdsV4SOAPEnvelope(
      '123e4567-e89b-12d3-a456-426614174000',
      {
        operatorRole: 'OPERATOR',
        internalReferenceNumber: 'NX-2026-001',
        descriptionOfGoods: 'Updated coffee lot',
        hsHeading: '090111',
        netWeightKg: 1000,
        producers: [{ country: 'IN', geometryGeojsonBase64: 'e30=' }],
        groupedDeclarations: ['26DE00000001'],
      },
      auth
    );
    expect(amendXml).toContain('<dds:AmendDdsRequest>');
    expect(amendXml).toContain('<dds:uuid>123e4567-e89b-12d3-a456-426614174000</dds:uuid>');
    expect(amendXml).not.toContain('groupedDeclarations');

    const withdrawXml = buildWithdrawDdsV4SOAPEnvelope('123e4567-e89b-12d3-a456-426614174000', auth);
    expect(withdrawXml).toContain('<dds:WithdrawDdsRequest>');
    expect(withdrawXml).toContain('<dds:uuid>123e4567-e89b-12d3-a456-426614174000</dds:uuid>');
  });

  it('uses getDds and getDdsByInternalReference instead of discontinued getDdsByIdentifiers', () => {
    const byUuid = buildGetDdsByUuidSOAPEnvelope(['123e4567-e89b-12d3-a456-426614174000'], auth);
    expect(byUuid).toContain('<dds:GetDdsRequest>');
    expect(byUuid).toContain('<dds:uuidList>123e4567-e89b-12d3-a456-426614174000</dds:uuidList>');

    const byRef = buildRetrieveDdsSOAPEnvelope('NX-2026-001', auth);
    expect(byRef).toContain('<dds:GetDdsByInternalReferenceRequest>');
    expect(byRef).toContain('<dds:internalReference>NX-2026-001</dds:internalReference>');
    expect(byRef).not.toContain('GetDdsByIdentifiers');
  });

  it('parses multi-item ddsOverviewList, EchoResponse, and specific V4 error codes', () => {
    const multiResp = `<soap:Envelope><soap:Body><dds:GetDdsByInternalReferenceResponse>
      <dds:ddsOverviewList>
        <uuid>11111111-1111-1111-1111-111111111111</uuid>
        <internalReferenceNumber>NX-1</internalReferenceNumber>
        <referenceNumber>26DE111111</referenceNumber>
        <referenceNumberInfo>Assigned (status AVAILABLE)</referenceNumberInfo>
        <verificationNumber>VER-111</verificationNumber>
        <status>AVAILABLE</status>
      </dds:ddsOverviewList>
      <dds:ddsOverviewList>
        <uuid>22222222-2222-2222-2222-222222222222</uuid>
        <internalReferenceNumber>NX-1</internalReferenceNumber>
        <status>WITHDRAWN</status>
      </dds:ddsOverviewList>
    </dds:GetDdsByInternalReferenceResponse></soap:Body></soap:Envelope>`;
    const parsedMulti = parseTracesSoapResponse(multiResp);
    expect(parsedMulti.success).toBe(true);
    expect(parsedMulti.overviews?.length).toBe(2);
    expect(parsedMulti.referenceNumberInfo).toContain('AVAILABLE');
    expect(parsedMulti.tracesReferenceNumber).toBe('26DE111111');
    expect(parsedMulti.verificationNumber).toBe('VER-111');

    const amendDeadlineFault = `<soap:Envelope><soap:Body><soap:Fault><faultcode>soap:Server</faultcode><faultstring>EUDR_API_AMEND_DEADLINE_ELAPSED</faultstring></soap:Fault></soap:Body></soap:Envelope>`;
    const parsedDeadline = parseTracesSoapResponse(amendDeadlineFault);
    expect(parsedDeadline.success).toBe(false);
    expect(parsedDeadline.actionableHint).toContain('72-hour');

    const echoResp = `<soap:Envelope><soap:Body><echo:EudrEchoResponse><echo:status>SUCCESS</echo:status></echo:EudrEchoResponse></soap:Body></soap:Envelope>`;
    const parsedEcho = parseTracesSoapResponse(echoResp);
    expect(parsedEcho.success).toBe(true);
    expect(parsedEcho.echoStatus).toBe('SUCCESS');

    const clientIdFault = `<soap:Envelope><soap:Body><soap:Fault><faultcode>soap:Client</faultcode><faultstring>Invalid WebServiceClientId</faultstring></soap:Fault></soap:Body></soap:Envelope>`;
    const parsedFault = parseTracesSoapResponse(clientIdFault);
    expect(parsedFault.success).toBe(false);
    expect(parsedFault.actionableHint).toContain('WebServiceClientId');
  });
});

describe('tracesCredentials — AES-256-GCM encryption & masking', () => {
  const testKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  it('encrypts and decrypts TRACES Web Service keys losslessly', () => {
    const plaintext = 'EU-WS-KEY-9988776655';
    const encrypted = encryptTracesKey(plaintext, testKey);
    expect(encrypted.ciphertext).not.toContain(plaintext);
    expect(decryptTracesKey(encrypted, testKey)).toBe(plaintext);
  });

  it('rejects tampered ciphertext via GCM auth tag', () => {
    const encrypted = encryptTracesKey('secret-key-abc', testKey);
    const tampered = { ...encrypted, ciphertext: Buffer.from('tampered-data').toString('base64') };
    expect(() => decryptTracesKey(tampered, testKey)).toThrow();
  });

  it('masks secrets safely for UI display', () => {
    expect(maskSecretHint('EU-WS-KEY-9988')).toBe('••••9988');
    expect(maskSecretHint('abc')).toBe('••••');
  });
});
