import {
  Document,
  Font,
  Image,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from '@react-pdf/renderer';
import {
  COMPANY_CONTACT,
  PRIMARY_CONTACT,
  type BrandId,
} from '../data/cluisData';
import {
  STANDARDIZED_BRAND_LOGO_PDF_BOX,
  STANDARDIZED_CLUIS_LOGO_PDF_BOX,
  buildExecutiveClientGrid,
  buildExecutiveProposalFromDraft,
  buildPdfWhatsAppFooterLinks,
  extractSelectedBrandsFromDraft,
  extractSelectedBrandsFromReport,
  fitPdfImageDimensions,
  type ExecutiveProposalData,
  type PdfLoadedImageAsset,
} from '../utils/pdfDocumentData';
import type { B2BQuoteDraft } from '../utils/quoteLogic';

export interface QuotePdfDocumentProps {
  report?: ExecutiveProposalData;
  quoteDraft?: B2BQuoteDraft;
  cluisLogo: PdfLoadedImageAsset | null;
  brandLogos: Partial<Record<BrandId, PdfLoadedImageAsset | null>>;
}

// Sem hifenização automática (evita "fer-ragens")
Font.registerHyphenationCallback((word) => [word]);

const NAVY = '#0B2231';
const BLUE = '#285E7B';
const SKY = '#A8D1E7';
const INK = '#14273A';
const MUTED = '#4A6070';
const LINE = '#C9DAE6';
const ICE = '#EEF5FA';
const ZEBRA = '#F6FAFD';

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#FFFFFF',
    fontFamily: 'Helvetica',
    color: INK,
    paddingTop: 122,
    paddingBottom: 76,
    paddingHorizontal: 42,
    fontSize: 9.6,
    lineHeight: 1.45,
  },

  /* Cabeçalho em faixa azul-clara de ponta a ponta, com filete azul-marinho */
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
    paddingHorizontal: 42,
    paddingBottom: 16,
    backgroundColor: ICE,
    borderBottomWidth: 3,
    borderBottomColor: NAVY,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  headerWordmark: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 14,
    color: NAVY,
  },
  headerRight: { alignItems: 'flex-end' },
  headerEyebrow: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.4,
    letterSpacing: 1.4,
    color: BLUE,
    marginBottom: 3,
  },
  headerTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 19,
    lineHeight: 1.15,
    color: NAVY,
  },
  headerMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 7 },
  headerChip: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.2,
    color: '#FFFFFF',
    backgroundColor: NAVY,
    borderRadius: 3,
    paddingTop: 3,
    paddingBottom: 2,
    paddingHorizontal: 6,
    marginRight: 7,
  },
  headerMeta: { fontSize: 8.6, color: MUTED },

  section: { marginBottom: 16 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 9,
  },
  sectionBar: {
    width: 3,
    height: 12,
    backgroundColor: BLUE,
    borderRadius: 1.5,
    marginRight: 7,
  },
  sectionTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10.8,
    color: NAVY,
  },
  sectionCount: { fontSize: 8.6, color: MUTED, marginLeft: 6 },

  /* Dados da empresa em cartão azul-claro */
  infoCard: {
    backgroundColor: ICE,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 8,
    paddingTop: 12,
    paddingBottom: 3,
    paddingHorizontal: 14,
  },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  infoCell: { width: '50%', paddingRight: 16, marginBottom: 10 },
  infoLabel: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.2,
    letterSpacing: 0.6,
    color: BLUE,
    marginBottom: 2,
  },
  infoValue: { fontFamily: 'Helvetica-Bold', fontSize: 10, color: INK },
  infoValueMuted: { fontSize: 10, color: '#7D919F' },

  /* Fábricas: logos lado a lado, mesmo tamanho de caixa */
  brandRow: { flexDirection: 'row', gap: 8 },
  brandCell: {
    flex: 1,
    borderWidth: 1,
    borderColor: LINE,
    borderTopWidth: 3,
    borderTopColor: NAVY,
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  brandLogoBox: {
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandLogoFallback: { fontFamily: 'Helvetica-Bold', fontSize: 10, color: NAVY },
  brandSpecialty: {
    fontSize: 8,
    color: MUTED,
    marginTop: 7,
    textAlign: 'center',
  },

  /* Produtos: tabela listrada com número em selo */
  table: {
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 6,
  },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: NAVY,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  tableHeadText: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.6,
    letterSpacing: 0.8,
    color: SKY,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderTopColor: '#E1EAF1',
  },
  rowZebra: { backgroundColor: ZEBRA },
  rowNumWrap: { width: 30 },
  rowNum: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: ICE,
    borderWidth: 1,
    borderColor: LINE,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
    color: NAVY,
    textAlign: 'center',
    paddingTop: 4,
  },
  rowText: { flex: 1, fontSize: 10, color: INK },
  empty: { fontSize: 9.6, color: MUTED },

  notes: {
    backgroundColor: ICE,
    borderLeftWidth: 3,
    borderLeftColor: BLUE,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 9.8,
    color: INK,
    lineHeight: 1.55,
  },

  /* Rodapé em faixa azul-marinho */
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 64,
    backgroundColor: NAVY,
    paddingHorizontal: 42,
    paddingTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  footerText: { fontSize: 8, color: '#BCD3E1' },
  footerStrong: { fontFamily: 'Helvetica-Bold', fontSize: 9, color: '#FFFFFF', marginBottom: 2 },
  footerLink: { fontSize: 8.4, color: SKY, textDecoration: 'none' },
  footerRight: { alignItems: 'flex-end' },
});

function SectionHead({ title, count }: { title: string; count?: string }) {
  return (
    <View style={styles.sectionHead}>
      <View style={styles.sectionBar} />
      <Text style={styles.sectionTitle}>{title}</Text>
      {count ? <Text style={styles.sectionCount}>{count}</Text> : null}
    </View>
  );
}

export function QuotePdfDocument({
  report,
  quoteDraft,
  cluisLogo,
  brandLogos,
}: QuotePdfDocumentProps) {
  const proposal =
    report ?? (quoteDraft ? buildExecutiveProposalFromDraft(quoteDraft) : null);

  if (!proposal) {
    return (
      <Document title="Pedido de orçamento, Cluis Representações">
        <Page size="A4" style={styles.page}>
          <Text>Nenhum dado de pedido disponível.</Text>
        </Page>
      </Document>
    );
  }

  const selectedBrands = quoteDraft
    ? extractSelectedBrandsFromDraft(quoteDraft)
    : extractSelectedBrandsFromReport(proposal);
  const clientGrid = buildExecutiveClientGrid(proposal);
  const links = buildPdfWhatsAppFooterLinks({
    protocol: proposal.protocol,
    companyName: proposal.companyName,
    brands: selectedBrands.map((b) => b.name),
  });

  const cluisDims = cluisLogo
    ? fitPdfImageDimensions(
        cluisLogo.width,
        cluisLogo.height,
        STANDARDIZED_CLUIS_LOGO_PDF_BOX.maxW,
        STANDARDIZED_CLUIS_LOGO_PDF_BOX.maxH,
      )
    : null;

  return (
    <Document
      title={`Pedido de orçamento ${proposal.protocol}`}
      author="Cluis Representações"
      subject="Pedido de orçamento"
      creator="Cluis Representações"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          {cluisLogo && cluisDims ? (
            <Image
              src={cluisLogo.dataUrl}
              style={{ width: cluisDims.width, height: cluisDims.height }}
            />
          ) : (
            <Text style={styles.headerWordmark}>Cluis Representações</Text>
          )}
          <View style={styles.headerRight}>
            <Text style={styles.headerEyebrow}>CLUIS REPRESENTAÇÕES</Text>
            <Text style={styles.headerTitle}>Pedido de orçamento</Text>
            <View style={styles.headerMetaRow}>
              <Text style={styles.headerChip}>Nº {proposal.protocol}</Text>
              <Text style={styles.headerMeta}>{proposal.createdAtDisplay}</Text>
            </View>
          </View>
        </View>

        {/* Empresa */}
        <View style={styles.section} wrap={false}>
          <SectionHead title="Empresa" />
          <View style={[styles.infoCard, styles.infoGrid]}>
            {clientGrid.map((field) => (
              <View key={field.id} style={styles.infoCell}>
                <Text style={styles.infoLabel}>{field.label}</Text>
                <Text
                  style={field.isEmpty ? styles.infoValueMuted : styles.infoValue}
                >
                  {field.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Fábricas */}
        {selectedBrands.length > 0 && (
          <View style={styles.section} wrap={false}>
            <SectionHead
              title="Fábricas"
              count={`${selectedBrands.length} ${selectedBrands.length === 1 ? 'selecionada' : 'selecionadas'}`}
            />
            <View style={styles.brandRow}>
              {selectedBrands.map((brand) => {
                const asset = brandLogos[brand.id] ?? null;
                const box = STANDARDIZED_BRAND_LOGO_PDF_BOX[brand.id];
                const fitted = asset
                  ? fitPdfImageDimensions(asset.width, asset.height, box.maxW, box.maxH)
                  : null;
                return (
                  <View key={brand.id} style={styles.brandCell}>
                    <View style={styles.brandLogoBox}>
                      {asset && fitted ? (
                        <Image
                          src={asset.dataUrl}
                          style={{ width: fitted.width, height: fitted.height }}
                        />
                      ) : (
                        <Text style={styles.brandLogoFallback}>{brand.name}</Text>
                      )}
                    </View>
                    <Text style={styles.brandSpecialty}>{brand.specialty}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Produtos */}
        <View style={styles.section}>
          <SectionHead
            title="Produtos"
            count={
              proposal.items.length > 0
                ? `${proposal.items.length} ${proposal.items.length === 1 ? 'item' : 'itens'}`
                : undefined
            }
          />
          {proposal.items.length > 0 ? (
            <View style={styles.table}>
              <View style={styles.tableHead}>
                <Text style={[styles.tableHeadText, { width: 30 }]}>Nº</Text>
                <Text style={styles.tableHeadText}>PRODUTO OU LINHA</Text>
              </View>
              {proposal.items.map((item, idx) => (
                <View
                  key={`${item}-${idx}`}
                  style={idx % 2 === 1 ? [styles.row, styles.rowZebra] : styles.row}
                  wrap={false}
                >
                  <View style={styles.rowNumWrap}>
                    <Text style={styles.rowNum}>{idx + 1}</Text>
                  </View>
                  <Text style={styles.rowText}>{item}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.empty}>
              Nenhum produto listado. O pedido vale para as fábricas marcadas.
            </Text>
          )}
        </View>

        {/* Observações */}
        {proposal.notes ? (
          <View style={styles.section} wrap={false}>
            <SectionHead title="Observações" />
            <Text style={styles.notes}>{proposal.notes}</Text>
          </View>
        ) : null}

        <View style={styles.footer} fixed>
          <View>
            <Text style={styles.footerStrong}>Cluis Representações</Text>
            <Text style={styles.footerText}>
              {COMPANY_CONTACT.baseCity}. {COMPANY_CONTACT.serviceHours}.
            </Text>
          </View>
          <View style={styles.footerRight}>
            <Link src={links.directWhatsAppUrl} style={styles.footerLink}>
              {PRIMARY_CONTACT.name}, WhatsApp {PRIMARY_CONTACT.phoneDisplay}
            </Link>
            <Link src={links.emailUrl} style={styles.footerLink}>
              {links.email}
            </Link>
            <Text
              style={styles.footerText}
              render={({ pageNumber, totalPages }) =>
                totalPages > 1 ? `Página ${pageNumber} de ${totalPages}` : ''
              }
            />
          </View>
        </View>
      </Page>
    </Document>
  );
}
