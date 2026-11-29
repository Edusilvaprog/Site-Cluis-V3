import {
  Document,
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
  getExecutiveBrandCardLayout,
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

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#FFFFFF',
    fontFamily: 'Helvetica',
    color: '#0D2534',
    paddingTop: 108,
    paddingBottom: 102,
    paddingHorizontal: 38,
    fontSize: 9.1,
    lineHeight: 1.45,
  },

  /* 1. True Fixed Dark Executive Header Band (Repeats cleanly on every page) */
  fixedHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  headerBand: {
    backgroundColor: '#0B2231',
    paddingTop: 18,
    paddingBottom: 17,
    paddingHorizontal: 38,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLogoPlate: {
    width: 98,
    height: 46,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D6E4EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerFallbackWordmark: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 11.5,
    color: '#0B2231',
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  headerEyebrow: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.3,
    letterSpacing: 1.4,
    color: '#9BCBE3',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  headerTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 15,
    color: '#FFFFFF',
  },
  headerMetaText: {
    fontSize: 8.1,
    color: '#C7DCE8',
    marginTop: 4,
  },
  headerAccentLine: {
    height: 3,
    backgroundColor: '#285E7B',
  },

  /* 2. Executive Summary Strip (Architectural hairline overview) */
  summaryStrip: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#DCE7F0',
    backgroundColor: '#F7FAFD',
    paddingVertical: 9,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  summaryCol: {
    flex: 1,
    paddingRight: 10,
  },
  summaryColDivider: {
    flex: 1,
    borderLeftWidth: 1,
    borderLeftColor: '#DCE7F0',
    paddingLeft: 12,
    paddingRight: 10,
  },
  summaryLabel: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 6.7,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: '#647987',
    marginBottom: 2,
  },
  summaryValue: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.8,
    color: '#0D2534',
  },

  /* Section Typography & Vertical Rhythm */
  section: {
    marginBottom: 18,
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  sectionEyebrow: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.6,
    letterSpacing: 1.1,
    color: '#285E7B',
    textTransform: 'uppercase',
  },
  sectionCount: {
    fontSize: 7.9,
    color: '#586B78',
  },

  /* 3. Minimalist Selected Brands Grid (Pure White Standardized Logo Stage) */
  brandGrid: {
    flexDirection: 'row',
    gap: 11,
  },
  brandGridCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#DCE7F0',
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  brandLogoStage: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8F0F6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  brandCardMeta: {
    backgroundColor: '#F9FCFE',
    paddingVertical: 8.5,
    paddingHorizontal: 10,
    flexGrow: 1,
  },
  /* Single-Brand Horizontal Executive Card */
  brandHorizontalCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#DCE7F0',
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  brandHorizontalLogoStage: {
    width: 174,
    minHeight: 58,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#E8F0F6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  brandHorizontalMeta: {
    flex: 1,
    backgroundColor: '#F9FCFE',
    paddingVertical: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  brandLogoFallback: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
    color: '#0D2534',
  },
  brandName: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9.3,
    color: '#0D2534',
  },
  brandSpecialty: {
    fontSize: 8,
    color: '#425663',
    marginTop: 2,
  },
  brandOrigin: {
    fontSize: 7.2,
    color: '#6A808E',
    marginTop: 2.5,
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: '#DCE7F0',
    borderRadius: 6,
    backgroundColor: '#F8FBFD',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  emptyText: {
    fontSize: 8.8,
    color: '#586B78',
  },

  /* 4. Clean Executive 2-Column Client Identification Block (Zero Form Remnants) */
  infoGrid: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#DCE7F0',
    paddingTop: 11,
    paddingBottom: 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  infoCell: {
    width: '50%',
    paddingRight: 18,
    marginBottom: 9,
  },
  infoLabel: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 6.9,
    letterSpacing: 0.75,
    textTransform: 'uppercase',
    color: '#647987',
    marginBottom: 2,
  },
  infoValue: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 9.1,
    color: '#0D2534',
  },
  infoValueMuted: {
    fontSize: 9,
    color: '#889BA8',
  },

  /* 5. Modern Minimalist Tabular Products Table */
  tableWrap: {
    borderWidth: 1,
    borderColor: '#DCE7F0',
    borderRadius: 6,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F2F7FB',
    borderBottomWidth: 1,
    borderBottomColor: '#DCE7F0',
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  tableHeaderNum: {
    width: 34,
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.1,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: '#285E7B',
  },
  tableHeaderDesc: {
    flex: 1,
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.1,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: '#285E7B',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 7.5,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF3F7',
    backgroundColor: '#FFFFFF',
  },
  tableRowAlt: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 7.5,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF3F7',
    backgroundColor: '#FAFDFE',
  },
  tableRowLast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 7.5,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  tableRowLastAlt: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 7.5,
    paddingHorizontal: 12,
    backgroundColor: '#FAFDFE',
  },
  tableNum: {
    width: 34,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.3,
    color: '#285E7B',
  },
  tableDesc: {
    flex: 1,
    fontSize: 9.1,
    color: '#0D2534',
  },

  /* 6. Executive Commercial Observations Block */
  notesCard: {
    borderWidth: 1,
    borderColor: '#DCE7F0',
    borderLeftWidth: 3,
    borderLeftColor: '#285E7B',
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
    backgroundColor: '#F8FBFD',
    paddingVertical: 10,
    paddingHorizontal: 13,
  },
  notesText: {
    fontSize: 8.9,
    color: '#1C2E3A',
    lineHeight: 1.55,
  },

  /* 7. True Fixed Executive Contact Footer with Clickable Links & Pagination */
  /* Uses explicit A4 top coordinate (752pt of 841.89pt) to avoid Yoga bottom offset bug on fixed nodes */
  footer: {
    position: 'absolute',
    top: 752,
    left: 38,
    right: 38,
    height: 68,
    borderTopWidth: 1.2,
    borderTopColor: '#C8DAE7',
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  footerLeft: {
    width: 320,
    paddingRight: 14,
  },
  footerBrand: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.6,
    color: '#0B2231',
  },
  footerNote: {
    fontSize: 7.4,
    color: '#586B78',
    marginTop: 2.5,
  },
  footerLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3.5,
  },
  footerContactLink: {
    fontSize: 7.6,
    color: '#285E7B',
    textDecoration: 'underline',
  },
  footerLinkDot: {
    fontSize: 7.6,
    color: '#8AA0AE',
    marginHorizontal: 5,
  },
  footerPageNum: {
    fontSize: 7.2,
    color: '#6A808E',
    marginTop: 4.5,
  },
  footerRight: {
    width: 196,
    alignItems: 'flex-end',
  },
  whatsappButtonBox: {
    backgroundColor: '#0B2231',
    borderRadius: 5,
    paddingVertical: 6.5,
    paddingHorizontal: 12,
  },
  whatsappButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.3,
    textDecoration: 'none',
  },
  whatsappSubLink: {
    fontSize: 7.4,
    color: '#285E7B',
    textDecoration: 'underline',
    marginTop: 4.5,
    textAlign: 'right',
  },
});

export function QuotePdfDocument({
  report,
  quoteDraft,
  cluisLogo,
  brandLogos,
}: QuotePdfDocumentProps) {
  const resolvedProposal =
    report ?? (quoteDraft ? buildExecutiveProposalFromDraft(quoteDraft) : null);

  if (!resolvedProposal) {
    return (
      <Document title="Proposta Executiva — Cluis Representações">
        <Page size="A4" style={styles.page}>
          <Text>Nenhum dado de proposta disponível.</Text>
        </Page>
      </Document>
    );
  }

  // Strictly extract ONLY the selected brands from quoteDraft (or proposal fallback)
  const selectedBrands = quoteDraft
    ? extractSelectedBrandsFromDraft(quoteDraft)
    : extractSelectedBrandsFromReport(resolvedProposal);

  const brandLayout = getExecutiveBrandCardLayout(selectedBrands.length);
  const clientGrid = buildExecutiveClientGrid(resolvedProposal);

  const footerLinks = buildPdfWhatsAppFooterLinks({
    protocol: resolvedProposal.protocol,
    companyName: resolvedProposal.companyName,
    brands: selectedBrands.map((b) => b.name),
  });

  // Standardized executive Cluis logo proportions inside fixed white header plate
  const cluisLogoDims = cluisLogo
    ? fitPdfImageDimensions(
        cluisLogo.width,
        cluisLogo.height,
        STANDARDIZED_CLUIS_LOGO_PDF_BOX.maxW,
        STANDARDIZED_CLUIS_LOGO_PDF_BOX.maxH,
      )
    : null;

  return (
    <Document
      title={`Proposta Executiva Cluis ${resolvedProposal.protocol}`}
      author="Cluis Representações"
      subject="Proposta Executiva de Cotação B2B"
      creator="Cluis Representações"
    >
      <Page size="A4" style={styles.page}>
        {/* 1. True Fixed Dark Executive Header Band with Standardized Cluis Logo */}
        <View style={styles.fixedHeader} fixed>
          <View style={styles.headerBand}>
            <View style={styles.headerLogoPlate}>
              {cluisLogo && cluisLogoDims ? (
                <Image
                  src={cluisLogo.dataUrl}
                  style={{
                    width: cluisLogoDims.width,
                    height: cluisLogoDims.height,
                  }}
                />
              ) : (
                <Text style={styles.headerFallbackWordmark}>
                  Cluis Representações
                </Text>
              )}
            </View>

            <View style={styles.headerRight}>
              <Text style={styles.headerEyebrow}>
                Proposta Executiva · B2B
              </Text>
              <Text style={styles.headerTitle}>
                Proposta de Cotação Comercial
              </Text>
              <Text style={styles.headerMetaText}>
                Protocolo {resolvedProposal.protocol} · Emitida em{' '}
                {resolvedProposal.createdAtDisplay}
              </Text>
            </View>
          </View>
          <View style={styles.headerAccentLine} />
        </View>

        {/* 2. Compact Executive Overview Strip */}
        <View style={styles.summaryStrip} wrap={false}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Fábricas no escopo</Text>
            <Text style={styles.summaryValue}>
              {selectedBrands.length > 0
                ? `${selectedBrands.length} ${selectedBrands.length === 1 ? 'indústria selecionada' : 'indústrias selecionadas'}`
                : 'Portfólio geral Cluis'}
            </Text>
          </View>
          <View style={styles.summaryColDivider}>
            <Text style={styles.summaryLabel}>Linhas / Produtos</Text>
            <Text style={styles.summaryValue}>
              {resolvedProposal.items.length > 0
                ? `${resolvedProposal.items.length} ${resolvedProposal.items.length === 1 ? 'item listado' : 'itens listados'}`
                : 'Cotação geral'}
            </Text>
          </View>
          <View style={styles.summaryColDivider}>
            <Text style={styles.summaryLabel}>Atendimento comercial</Text>
            <Text style={styles.summaryValue}>
              {PRIMARY_CONTACT.name} · {PRIMARY_CONTACT.phoneDisplay}
            </Text>
          </View>
        </View>

        {/* 3. Minimalist Selected Brands Grid (Pure White Standardized Logo Stage) */}
        <View style={styles.section} wrap={false}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionEyebrow}>
              {selectedBrands.length === 1
                ? 'Marca selecionada'
                : 'Marcas selecionadas'}
            </Text>
            {selectedBrands.length > 0 && (
              <Text style={styles.sectionCount}>
                {selectedBrands.length}{' '}
                {selectedBrands.length === 1 ? 'indústria' : 'indústrias'}
              </Text>
            )}
          </View>

          {selectedBrands.length > 0 ? (
            brandLayout === 'horizontal' ? (
              (() => {
                const brand = selectedBrands[0];
                const logoAsset = brandLogos[brand.id] ?? null;
                const box = STANDARDIZED_BRAND_LOGO_PDF_BOX[brand.id];
                const fitted = logoAsset
                  ? fitPdfImageDimensions(
                      logoAsset.width,
                      logoAsset.height,
                      box.maxW,
                      box.maxH,
                    )
                  : null;

                return (
                  <View style={styles.brandHorizontalCard}>
                    <View style={styles.brandHorizontalLogoStage}>
                      {logoAsset && fitted ? (
                        <Image
                          src={logoAsset.dataUrl}
                          style={{
                            width: fitted.width,
                            height: fitted.height,
                          }}
                        />
                      ) : (
                        <Text style={styles.brandLogoFallback}>
                          {brand.name}
                        </Text>
                      )}
                    </View>
                    <View style={styles.brandHorizontalMeta}>
                      <Text style={styles.brandName}>{brand.name}</Text>
                      <Text style={styles.brandSpecialty}>
                        {brand.specialty}
                      </Text>
                      <Text style={styles.brandOrigin}>
                        {brand.origin} · Desde {brand.since}
                      </Text>
                    </View>
                  </View>
                );
              })()
            ) : (
              <View style={styles.brandGrid}>
                {selectedBrands.map((brand) => {
                  const logoAsset = brandLogos[brand.id] ?? null;
                  const box = STANDARDIZED_BRAND_LOGO_PDF_BOX[brand.id];
                  const fitted = logoAsset
                    ? fitPdfImageDimensions(
                        logoAsset.width,
                        logoAsset.height,
                        box.maxW,
                        box.maxH,
                      )
                    : null;

                  return (
                    <View key={brand.id} style={styles.brandGridCard}>
                      <View style={styles.brandLogoStage}>
                        {logoAsset && fitted ? (
                          <Image
                            src={logoAsset.dataUrl}
                            style={{
                              width: fitted.width,
                              height: fitted.height,
                            }}
                          />
                        ) : (
                          <Text style={styles.brandLogoFallback}>
                            {brand.name}
                          </Text>
                        )}
                      </View>
                      <View style={styles.brandCardMeta}>
                        <Text style={styles.brandName}>{brand.name}</Text>
                        <Text style={styles.brandSpecialty}>
                          {brand.specialty}
                        </Text>
                        <Text style={styles.brandOrigin}>
                          {brand.origin} · Desde {brand.since}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Consulta comercial geral do portfólio Cluis Representações.
              </Text>
            </View>
          )}
        </View>

        {/* 4. Clean 2-Column Executive Client Identification Grid (Zero Form Remnants) */}
        <View style={styles.section} wrap={false}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionEyebrow}>
              Identificação do solicitante
            </Text>
          </View>

          <View style={styles.infoGrid}>
            {clientGrid.map((field) => (
              <View key={field.id} style={styles.infoCell}>
                <Text style={styles.infoLabel}>{field.label}</Text>
                <Text
                  style={
                    field.isEmpty ? styles.infoValueMuted : styles.infoValue
                  }
                >
                  {field.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* 5. Minimalist Tabular Products & Lines Table */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionEyebrow}>
              Produtos e linhas solicitadas
            </Text>
            {resolvedProposal.items.length > 0 && (
              <Text style={styles.sectionCount}>
                {resolvedProposal.items.length}{' '}
                {resolvedProposal.items.length === 1 ? 'item' : 'itens'}
              </Text>
            )}
          </View>

          {resolvedProposal.items.length > 0 ? (
            <View style={styles.tableWrap}>
              <View style={styles.tableHeader}>
                <Text style={styles.tableHeaderNum}>Item</Text>
                <Text style={styles.tableHeaderDesc}>
                  Linha ou produto solicitado
                </Text>
              </View>

              {resolvedProposal.items.map((item, idx) => {
                const isLast = idx === resolvedProposal.items.length - 1;
                const isAlt = idx % 2 === 1;
                const rowStyle = isLast
                  ? isAlt
                    ? styles.tableRowLastAlt
                    : styles.tableRowLast
                  : isAlt
                    ? styles.tableRowAlt
                    : styles.tableRow;

                return (
                  <View key={`${item}-${idx}`} style={rowStyle} wrap={false}>
                    <Text style={styles.tableNum}>
                      {String(idx + 1).padStart(2, '0')}
                    </Text>
                    <Text style={styles.tableDesc}>{item}</Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Cotação comercial geral para as indústrias selecionadas.
              </Text>
            </View>
          )}
        </View>

        {/* 6. Optional Commercial Observations */}
        {resolvedProposal.notes ? (
          <View style={styles.section} wrap={false}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionEyebrow}>
                Observações comerciais
              </Text>
            </View>
            <View style={styles.notesCard}>
              <Text style={styles.notesText}>{resolvedProposal.notes}</Text>
            </View>
          </View>
        ) : null}

        {/* 7. True Fixed Executive Commercial Footer with Direct Contacts & Pagination */}
        <View style={styles.footer} fixed>
          <View style={styles.footerLeft}>
            <Text style={styles.footerBrand}>
              Cluis Representações · {COMPANY_CONTACT.baseCity}
            </Text>
            <Text style={styles.footerNote}>
              Representação comercial B2B em todo o Brasil ·{' '}
              {footerLinks.serviceHours}
            </Text>
            <View style={styles.footerLinksRow}>
              <Link
                src={footerLinks.emailUrl}
                style={styles.footerContactLink}
              >
                {footerLinks.email}
              </Link>
              <Text style={styles.footerLinkDot}>·</Text>
              <Link
                src={footerLinks.instagramUrl}
                style={styles.footerContactLink}
              >
                Instagram {footerLinks.instagramHandle}
              </Link>
            </View>
          </View>

          <View style={styles.footerRight}>
            <View style={styles.whatsappButtonBox}>
              <Link
                src={footerLinks.directWhatsAppUrl}
                style={styles.whatsappButtonText}
              >
                WhatsApp: {footerLinks.phoneDisplay}
              </Link>
            </View>
            <Link
              src={footerLinks.quickWhatsAppUrl}
              style={styles.whatsappSubLink}
            >
              Falar com {footerLinks.attendantName} no WhatsApp
            </Link>
            <Text
              style={styles.footerPageNum}
              render={({ pageNumber, totalPages }) =>
                `Página ${pageNumber} de ${totalPages}`
              }
            />
          </View>
        </View>
      </Page>
    </Document>
  );
}
