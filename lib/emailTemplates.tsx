import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';

interface PaymentReceiptEmailProps {
  companyName: string;
  invoiceNumber: string;
  amount: number;
  paymentId: string;
  shipmentName: string;
  farmerCount: number;
}

export function PaymentReceiptEmail({
  companyName,
  invoiceNumber,
  amount,
  paymentId,
  shipmentName,
  farmerCount,
}: PaymentReceiptEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Payment Successful - Invoice {invoiceNumber}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Heading style={headerTitle}>NatureXpress</Heading>
            <Text style={headerSubtitle}>EUDR Compliance Solutions</Text>
          </Section>

          {/* Success Message */}
          <Section style={successBox}>
            <Text style={successIcon}>✓</Text>
            <Heading style={successHeading}>Payment Successful!</Heading>
            <Text style={successText}>
              Your payment has been processed successfully.
            </Text>
          </Section>

          {/* Payment Details */}
          <Section style={detailsBox}>
            <Heading style={sectionHeading}>Payment Details</Heading>
            
            <table style={detailsTable}>
              <tr>
                <td style={detailLabel}>Company:</td>
                <td style={detailValue}>{companyName}</td>
              </tr>
              <tr>
                <td style={detailLabel}>Invoice Number:</td>
                <td style={detailValue}>{invoiceNumber}</td>
              </tr>
              <tr>
                <td style={detailLabel}>Amount Paid:</td>
                <td style={detailValue}>₹{amount.toLocaleString('en-IN')}</td>
              </tr>
              <tr>
                <td style={detailLabel}>Payment ID:</td>
                <td style={detailValue}>{paymentId}</td>
              </tr>
              <tr>
                <td style={detailLabel}>Shipment:</td>
                <td style={detailValue}>{shipmentName}</td>
              </tr>
              <tr>
                <td style={detailLabel}>Farmers Verified:</td>
                <td style={detailValue}>{farmerCount}</td>
              </tr>
            </table>
          </Section>

          {/* What's Next */}
          <Section style={nextStepsBox}>
            <Heading style={sectionHeading}>What&apos;s Next?</Heading>
            <Text style={listItem}>✓ Your invoice is attached to this email</Text>
            <Text style={listItem}>✓ Your compliance package is ready to download</Text>
            <Text style={listItem}>✓ Access your shipment anytime from the dashboard</Text>
          </Section>

          {/* CTA Button */}
          <Section style={buttonSection}>
            <Link href="https://eudr.naturexpress.in/shipments/list" style={button}>
              View My Shipments
            </Link>
          </Section>

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              If you have any questions, contact us at{' '}
              <Link href="mailto:support@eudr.naturexpress.in" style={footerLink}>
                support@eudr.naturexpress.in
              </Link>
            </Text>
            <Text style={footerCopyright}>
              © 2026 NatureXpress. All rights reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Shipment Ready Email
interface ShipmentReadyEmailProps {
  companyName: string;
  shipmentName: string;
  farmerCount: number;
  compliantCount: number;
  shipmentId: string;
}

export function ShipmentReadyEmail({
  companyName,
  shipmentName,
  farmerCount,
  compliantCount,
  shipmentId,
}: ShipmentReadyEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your shipment {shipmentName} is ready!</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Heading style={headerTitle}>NatureXpress</Heading>
            <Text style={headerSubtitle}>EUDR Compliance Solutions</Text>
          </Section>

          {/* Main Content */}
          <Section style={contentBox}>
            <Heading style={mainHeading}>
              Your Shipment is Ready! 🎉
            </Heading>
            <Text style={bodyText}>
              Hi {companyName},
            </Text>
            <Text style={bodyText}>
              Great news! Your shipment &ldquo;{shipmentName}&rdquo; has been processed and 
              satellite verification is complete.
            </Text>
          </Section>

          {/* Stats Box */}
          <Section style={statsBox}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tr>
                <td style={statItem}>
                  <Text style={statNumber}>{farmerCount}</Text>
                  <Text style={statLabel}>Farmers</Text>
                </td>
                <td style={statItem}>
                  <Text style={statNumber}>{compliantCount}</Text>
                  <Text style={statLabel}>Compliant</Text>
                </td>
                <td style={statItem}>
                  <Text style={statNumber}>{farmerCount - compliantCount}</Text>
                  <Text style={statLabel}>Pending</Text>
                </td>
              </tr>
            </table>
          </Section>

          {/* CTA */}
          <Section style={buttonSection}>
            <Text style={bodyText}>
              Complete payment to download your compliance package:
            </Text>
            <Link 
              href={`https://eudr.naturexpress.in/shipments/${shipmentId}`} 
              style={button}
            >
              Pay & Download Package
            </Link>
          </Section>

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              Need help? Contact us at{' '}
              <Link href="mailto:support@eudr.naturexpress.in" style={footerLink}>
                support@eudr.naturexpress.in
              </Link>
            </Text>
            <Text style={footerCopyright}>
              © 2026 NatureXpress. All rights reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Styles
const main = {
  backgroundColor: '#f6f9fc',
  fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0',
  marginBottom: '64px',
  maxWidth: '600px',
};

const header = {
  backgroundColor: '#16a34a',
  padding: '30px 40px',
  textAlign: 'center' as const,
};

const headerTitle = {
  color: '#ffffff',
  fontSize: '32px',
  fontWeight: 'bold',
  margin: '0',
};

const headerSubtitle = {
  color: '#ffffff',
  fontSize: '14px',
  margin: '8px 0 0 0',
};

const successBox = {
  backgroundColor: '#f0fdf4',
  border: '2px solid #22c55e',
  borderRadius: '8px',
  margin: '30px 40px',
  padding: '30px',
  textAlign: 'center' as const,
};

const successIcon = {
  fontSize: '48px',
  margin: '0 0 10px 0',
  color: '#22c55e',
};

const successHeading = {
  color: '#166534',
  fontSize: '24px',
  fontWeight: 'bold',
  margin: '0 0 10px 0',
};

const successText = {
  color: '#166534',
  fontSize: '16px',
  margin: '0',
};

const detailsBox = {
  margin: '30px 40px',
  padding: '20px',
  backgroundColor: '#f9fafb',
  borderRadius: '8px',
};

const sectionHeading = {
  color: '#111827',
  fontSize: '18px',
  fontWeight: 'bold',
  margin: '0 0 15px 0',
};

const detailsTable = {
  width: '100%',
  borderCollapse: 'collapse' as const,
};

const detailLabel = {
  color: '#6b7280',
  fontSize: '14px',
  padding: '8px 0',
  fontWeight: '500',
};

const detailValue = {
  color: '#111827',
  fontSize: '14px',
  padding: '8px 0',
  fontWeight: '600',
  textAlign: 'right' as const,
};

const nextStepsBox = {
  margin: '30px 40px',
};

const listItem = {
  color: '#374151',
  fontSize: '14px',
  margin: '8px 0',
  lineHeight: '1.5',
};

const buttonSection = {
  margin: '30px 40px',
  textAlign: 'center' as const,
};

const button = {
  backgroundColor: '#16a34a',
  borderRadius: '8px',
  color: '#ffffff',
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '14px 40px',
};

const footer = {
  margin: '30px 40px',
  paddingTop: '20px',
  borderTop: '1px solid #e5e7eb',
  textAlign: 'center' as const,
};

const footerText = {
  color: '#6b7280',
  fontSize: '12px',
  lineHeight: '1.5',
  margin: '8px 0',
};

const footerLink = {
  color: '#16a34a',
  textDecoration: 'none',
};

const footerCopyright = {
  color: '#9ca3af',
  fontSize: '11px',
  margin: '8px 0',
};

const contentBox = {
  margin: '30px 40px',
};

const mainHeading = {
  color: '#111827',
  fontSize: '24px',
  fontWeight: 'bold',
  margin: '0 0 20px 0',
};

const bodyText = {
  color: '#374151',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '12px 0',
};

const statsBox = {
  backgroundColor: '#f0fdf4',
  border: '1px solid #bbf7d0',
  borderRadius: '8px',
  margin: '30px 40px',
  padding: '20px',
};

const statItem = {
  textAlign: 'center' as const,
  padding: '10px',
};

const statNumber = {
  color: '#16a34a',
  fontSize: '32px',
  fontWeight: 'bold',
  margin: '0',
  display: 'block',
};

const statLabel = {
  color: '#6b7280',
  fontSize: '13px',
  margin: '4px 0 0 0',
  display: 'block',
};