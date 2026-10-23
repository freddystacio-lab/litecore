import { Injectable } from '@nestjs/common';
import PDFDocument = require('pdfkit');
import { AttachmentsService } from '../attachments/attachments.service';
import {
  DocumentSectionKind,
  PrescriptionDocumentSnapshot,
  QuoteDocumentSnapshot,
} from './documents.types';
import {
  labelFor,
  productUnitLabels,
  quoteStatusLabels,
} from './document-labels';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const CONTENT_LEFT = 54;
const CONTENT_RIGHT = 54;
const CONTENT_WIDTH = PAGE_WIDTH - CONTENT_LEFT - CONTENT_RIGHT;
const CONTENT_BOTTOM = 54;

type DocumentImage = {
  buffer: Buffer;
  mimeType: 'image/jpeg' | 'image/png';
};

@Injectable()
export class DocumentPdfService {
  constructor(private readonly attachments: AttachmentsService) {}

  async renderPrescription(
    snapshot: PrescriptionDocumentSnapshot,
  ): Promise<Buffer> {
    const [background, logo] = await Promise.all([
      this.loadImage(snapshot.template.backgroundAttachmentId),
      this.loadImage(this.getLocalAttachmentId(snapshot.business.logoUrl)),
    ]);
    const primaryColor = this.toPdfColor(
      snapshot.business.primaryColor,
      '#2663eb',
    );
    const secondaryColor = this.toPdfColor(
      snapshot.business.secondaryColor,
      '#14b8a6',
    );
    const pdf = new PDFDocument({
      autoFirstPage: false,
      compress: true,
      info: {
        Author: snapshot.professional.name,
        Creator: snapshot.business.name,
        Subject: 'Receta veterinaria',
        Title: snapshot.template.definition.title,
      },
      margin: 0,
      size: [PAGE_WIDTH, PAGE_HEIGHT],
    });
    const chunks: Buffer[] = [];
    let y = PAGE_HEIGHT;

    pdf.on('data', (chunk: Buffer) => chunks.push(chunk));

    const addPage = (continued = false) => {
      pdf.addPage({ margin: 0, size: [PAGE_WIDTH, PAGE_HEIGHT] });
      this.drawPageSurface(pdf, background, primaryColor, secondaryColor);
      y = 68;

      if (continued) {
        pdf
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(primaryColor)
          .text(
            this.safeText(
              `${snapshot.template.definition.title} - continuacion`,
            ),
            CONTENT_LEFT,
            y,
            { lineBreak: false },
          );
        y += 24;
      }
    };

    const ensureSpace = (requiredHeight: number) => {
      if (y + requiredHeight > PAGE_HEIGHT - CONTENT_BOTTOM) {
        addPage(true);
      }
    };

    addPage();

    if (snapshot.template.definition.showBusinessHeader) {
      if (logo) {
        pdf.image(logo.buffer, PAGE_WIDTH - CONTENT_RIGHT - 62, y - 6, {
          fit: [62, 44],
          align: 'right',
        });
      }

      pdf
        .font('Helvetica-Bold')
        .fontSize(16)
        .fillColor(primaryColor)
        .text(this.safeText(snapshot.business.name), CONTENT_LEFT, y, {
          lineBreak: false,
        });
      y += 20;

      if (snapshot.business.contact) {
        pdf.font('Helvetica').fontSize(8.5).fillColor('#4d596b');
        const contact = this.safeText(snapshot.business.contact);
        const width = CONTENT_WIDTH - (logo ? 76 : 0);
        const height = pdf.heightOfString(contact, { width });
        pdf.text(contact, CONTENT_LEFT, y, { width });
        y += height;
      }

      y += 14;
    }

    pdf
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor('#1a2438')
      .text(
        this.safeText(snapshot.template.definition.title),
        CONTENT_LEFT,
        y,
        { width: CONTENT_WIDTH },
      );
    y += 35;

    for (const section of snapshot.template.definition.sections) {
      if (section.kind === DocumentSectionKind.LIST) {
        ensureSpace(46);
        y = this.drawSectionLabel(pdf, section.label, y, primaryColor);

        for (const item of this.resolveList(snapshot, section.variable)) {
          pdf.font('Helvetica').fontSize(10);
          const value = this.safeText(`- ${item}`);
          const height = pdf.heightOfString(value, {
            lineGap: 3,
            width: CONTENT_WIDTH - 12,
          });
          ensureSpace(height + 8);
          pdf
            .fillColor('#222b3d')
            .text(value, CONTENT_LEFT + 8, y, {
              lineGap: 3,
              width: CONTENT_WIDTH - 12,
            });
          y += height + 8;
        }

        y += 8;
        continue;
      }

      pdf.font('Helvetica').fontSize(10);
      const value = this.safeText(
        this.resolveText(snapshot, section.variable) || 'No informado',
      );
      const height = pdf.heightOfString(value, {
        lineGap: 3,
        width: CONTENT_WIDTH - 12,
      });
      ensureSpace(30 + height);
      y = this.drawSectionLabel(pdf, section.label, y, primaryColor);
      pdf
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#222b3d')
        .text(value, CONTENT_LEFT + 8, y, {
          lineGap: 3,
          width: CONTENT_WIDTH - 12,
        });
      y += height + 17;
    }

    ensureSpace(76);
    y += 18;
    pdf
      .moveTo(CONTENT_LEFT, y)
      .lineTo(CONTENT_LEFT + 220, y)
      .lineWidth(0.8)
      .strokeColor('#738096')
      .stroke();
    y += 8;
    pdf
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor('#222b3d')
      .text(this.safeText(snapshot.professional.name), CONTENT_LEFT, y, {
        lineBreak: false,
      });
    y += 13;
    pdf
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#667386')
      .text('Profesional responsable', CONTENT_LEFT, y, {
        lineBreak: false,
      });

    return new Promise<Buffer>((resolve, reject) => {
      pdf.once('end', () => resolve(Buffer.concat(chunks)));
      pdf.once('error', reject);
      pdf.end();
    });
  }

  async renderQuote(snapshot: QuoteDocumentSnapshot): Promise<Buffer> {
    const logo = await this.loadImage(
      this.getLocalAttachmentId(snapshot.business.logoUrl),
    );
    const primaryColor = this.toPdfColor(
      snapshot.business.primaryColor,
      '#2663eb',
    );
    const secondaryColor = this.toPdfColor(
      snapshot.business.secondaryColor,
      '#14b8a6',
    );
    const pdf = new PDFDocument({
      autoFirstPage: false,
      compress: true,
      info: {
        Author: snapshot.quote.professionalNameSnapshot,
        Creator: snapshot.business.name,
        Subject: 'Cotizacion no tributaria',
        Title: `Cotizacion ${snapshot.quote.number}`,
      },
      margin: 0,
      size: [PAGE_WIDTH, PAGE_HEIGHT],
    });
    const chunks: Buffer[] = [];
    let y = PAGE_HEIGHT;

    pdf.on('data', (chunk: Buffer) => chunks.push(chunk));

    const addPage = (continued = false) => {
      pdf.addPage({ margin: 0, size: [PAGE_WIDTH, PAGE_HEIGHT] });
      this.drawPageSurface(pdf, null, primaryColor, secondaryColor);
      y = 68;

      if (continued) {
        pdf
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(primaryColor)
          .text(
            this.safeText(`Cotizacion ${snapshot.quote.number} - continuacion`),
            CONTENT_LEFT,
            y,
            { lineBreak: false },
          );
        y += 24;
      }
    };

    const ensureSpace = (requiredHeight: number) => {
      if (y + requiredHeight > PAGE_HEIGHT - CONTENT_BOTTOM) {
        addPage(true);
      }
    };

    addPage();

    if (logo) {
      pdf.image(logo.buffer, PAGE_WIDTH - CONTENT_RIGHT - 62, y - 6, {
        fit: [62, 44],
        align: 'right',
      });
    }

    pdf
      .font('Helvetica-Bold')
      .fontSize(16)
      .fillColor(primaryColor)
      .text(this.safeText(snapshot.business.name), CONTENT_LEFT, y, {
        lineBreak: false,
      });
    y += 20;

    if (snapshot.business.contact) {
      pdf.font('Helvetica').fontSize(8.5).fillColor('#4d596b');
      const width = CONTENT_WIDTH - (logo ? 76 : 0);
      const height = pdf.heightOfString(
        this.safeText(snapshot.business.contact),
        { width },
      );
      pdf.text(this.safeText(snapshot.business.contact), CONTENT_LEFT, y, {
        width,
      });
      y += height;
    }

    y += 20;
    pdf
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor('#1a2438')
      .text(this.safeText(`Cotizacion ${snapshot.quote.number}`), CONTENT_LEFT, y, {
        width: CONTENT_WIDTH,
      });
    y += 32;

    y = this.drawQuoteLegend(pdf, snapshot.legend, y, primaryColor);
    y += 18;

    y = this.drawQuoteMetaGrid(pdf, snapshot, y, primaryColor);
    y += 24;

    ensureSpace(70);
    y = this.drawSectionLabel(pdf, 'Items cotizados', y, primaryColor);
    y = this.drawQuoteTableHeader(pdf, y);

    for (const item of snapshot.quote.items) {
      const description = this.safeText(this.getQuoteItemDescription(item));
      const descriptionHeight = pdf.heightOfString(description, {
        lineGap: 2,
        width: 238,
      });
      const rowHeight = Math.max(34, descriptionHeight + 15);
      ensureSpace(rowHeight + 4);
      y = this.drawQuoteItemRow(pdf, snapshot, item, y, rowHeight);
    }

    y += 14;
    ensureSpace(92);
    y = this.drawQuoteTotals(pdf, snapshot, y, primaryColor);

    if (snapshot.quote.notes || snapshot.quote.terms) {
      y += 20;
      if (snapshot.quote.notes) {
        y = this.drawFreeTextBlock(
          pdf,
          'Observaciones',
          snapshot.quote.notes,
          y,
          primaryColor,
          ensureSpace,
        );
      }
      if (snapshot.quote.terms) {
        y = this.drawFreeTextBlock(
          pdf,
          'Terminos',
          snapshot.quote.terms,
          y,
          primaryColor,
          ensureSpace,
        );
      }
    }

    return new Promise<Buffer>((resolve, reject) => {
      pdf.once('end', () => resolve(Buffer.concat(chunks)));
      pdf.once('error', reject);
      pdf.end();
    });
  }

  private drawPageSurface(
    pdf: PDFKit.PDFDocument,
    background: DocumentImage | null,
    primaryColor: string,
    secondaryColor: string,
  ): void {
    if (background) {
      pdf
        .save()
        .opacity(0.22)
        .image(background.buffer, 0, 0, {
          align: 'center',
          cover: [PAGE_WIDTH, PAGE_HEIGHT],
          valign: 'center',
        })
        .restore();
    }

    pdf
      .save()
      .opacity(background ? 0.9 : 1)
      .fillColor('#ffffff')
      .rect(28, 28, PAGE_WIDTH - 56, PAGE_HEIGHT - 56)
      .fill()
      .restore();
    pdf
      .fillColor(primaryColor)
      .rect(28, 28, PAGE_WIDTH - 56, 12)
      .fill();
    pdf
      .fillColor(secondaryColor)
      .rect(28, PAGE_HEIGHT - 33, PAGE_WIDTH - 56, 5)
      .fill();
  }

  private drawSectionLabel(
    pdf: PDFKit.PDFDocument,
    label: string,
    y: number,
    color: string,
  ): number {
    pdf
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(color)
      .text(this.safeText(label), CONTENT_LEFT, y, { lineBreak: false });
    return y + 17;
  }

  private resolveText(
    snapshot: PrescriptionDocumentSnapshot,
    variable: string,
  ): string {
    const values: Record<string, string | null> = {
      'business.name': snapshot.business.name,
      'business.contact': snapshot.business.contact,
      'document.date': new Intl.DateTimeFormat('es-CL', {
        dateStyle: 'long',
        timeZone: snapshot.business.timeZone,
      }).format(new Date(snapshot.issuedAt)),
      'professional.name': snapshot.professional.name,
      'pet.name': snapshot.pet.name,
      'pet.species': snapshot.pet.species,
      'pet.breed': snapshot.pet.breed,
      'tutor.fullName': snapshot.tutor.fullName,
      'tutor.phone': snapshot.tutor.phone,
      'tutor.email': snapshot.tutor.email,
      'prescription.observations': snapshot.prescription.observations,
      'clinicalRecord.title': snapshot.clinicalRecord?.title ?? null,
    };

    return values[variable] ?? '';
  }

  private resolveList(
    snapshot: PrescriptionDocumentSnapshot,
    variable: string,
  ): string[] {
    if (variable !== 'prescription.items') {
      return [];
    }

    return snapshot.prescription.items.map((item) =>
      [
        item.name,
        item.dosage,
        item.frequency,
        item.duration,
        item.instructions,
      ]
        .filter(Boolean)
        .join(' | '),
    );
  }

  private drawQuoteLegend(
    pdf: PDFKit.PDFDocument,
    legend: string,
    y: number,
    color: string,
  ): number {
    const height = pdf
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .heightOfString(this.safeText(legend), {
        lineGap: 3,
        width: CONTENT_WIDTH - 24,
      });
    pdf
      .save()
      .roundedRect(CONTENT_LEFT, y, CONTENT_WIDTH, height + 18, 6)
      .fillColor('#f8fafc')
      .fill()
      .strokeColor(color)
      .lineWidth(0.8)
      .roundedRect(CONTENT_LEFT, y, CONTENT_WIDTH, height + 18, 6)
      .stroke()
      .restore();
    pdf
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#1a2438')
      .text(this.safeText(legend), CONTENT_LEFT + 12, y + 9, {
        lineGap: 3,
        width: CONTENT_WIDTH - 24,
      });

    return y + height + 18;
  }

  private drawQuoteMetaGrid(
    pdf: PDFKit.PDFDocument,
    snapshot: QuoteDocumentSnapshot,
    y: number,
    color: string,
  ): number {
    const rows = [
      [
        ['Fecha de emision', this.formatDate(snapshot.quote.issuedAt, snapshot.business.timeZone)],
        ['Estado', labelFor(quoteStatusLabels, snapshot.quote.status)],
      ],
      [
        ['Cliente', snapshot.quote.customerNameSnapshot ?? 'No informado'],
        ['Mascota/sujeto', snapshot.quote.subjectNameSnapshot ?? 'No informado'],
      ],
      [
        ['Profesional', snapshot.quote.professionalNameSnapshot],
        [
          'Vigencia',
          snapshot.quote.validUntil
            ? this.formatDate(snapshot.quote.validUntil, snapshot.business.timeZone)
            : 'No definida',
        ],
      ],
    ];
    const columnWidth = (CONTENT_WIDTH - 12) / 2;
    let nextY = y;

    for (const row of rows) {
      let rowHeight = 0;
      for (const [, value] of row) {
        rowHeight = Math.max(
          rowHeight,
          pdf.heightOfString(this.safeText(value), {
            width: columnWidth - 20,
          }) + 29,
        );
      }

      for (const [index, [label, value]] of row.entries()) {
        const x = CONTENT_LEFT + index * (columnWidth + 12);
        pdf
          .save()
          .roundedRect(x, nextY, columnWidth, rowHeight, 6)
          .fillColor('#f8fafc')
          .fill()
          .restore();
        pdf
          .font('Helvetica-Bold')
          .fontSize(8)
          .fillColor(color)
          .text(this.safeText(label), x + 10, nextY + 9, {
            lineBreak: false,
          });
        pdf
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#1f2937')
          .text(this.safeText(value), x + 10, nextY + 23, {
            width: columnWidth - 20,
          });
      }

      nextY += rowHeight + 8;
    }

    return nextY;
  }

  private drawQuoteTableHeader(pdf: PDFKit.PDFDocument, y: number): number {
    pdf
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor('#64748b')
      .text('Descripcion', CONTENT_LEFT, y, { width: 238 })
      .text('Cant.', CONTENT_LEFT + 248, y, { width: 50, align: 'right' })
      .text('Unitario', CONTENT_LEFT + 310, y, { width: 78, align: 'right' })
      .text('Total', CONTENT_LEFT + 400, y, { width: 87, align: 'right' });
    return y + 18;
  }

  private drawQuoteItemRow(
    pdf: PDFKit.PDFDocument,
    snapshot: QuoteDocumentSnapshot,
    item: QuoteDocumentSnapshot['quote']['items'][number],
    y: number,
    rowHeight: number,
  ): number {
    pdf
      .save()
      .rect(CONTENT_LEFT, y, CONTENT_WIDTH, rowHeight)
      .fillColor('#ffffff')
      .fill()
      .strokeColor('#e2e8f0')
      .lineWidth(0.6)
      .rect(CONTENT_LEFT, y, CONTENT_WIDTH, rowHeight)
      .stroke()
      .restore();
    pdf
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#1f2937')
      .text(this.safeText(this.getQuoteItemDescription(item)), CONTENT_LEFT + 8, y + 8, {
        lineGap: 2,
        width: 230,
      })
      .text(this.formatQuantity(item.quantity), CONTENT_LEFT + 248, y + 8, {
        width: 50,
        align: 'right',
      })
      .text(
        this.formatMoney(item.unitPriceCents, snapshot.quote.currencyCode),
        CONTENT_LEFT + 310,
        y + 8,
        { width: 78, align: 'right' },
      )
      .font('Helvetica-Bold')
      .text(
        this.formatMoney(item.lineTotalCents, snapshot.quote.currencyCode),
        CONTENT_LEFT + 400,
        y + 8,
        { width: 87, align: 'right' },
      );

    return y + rowHeight;
  }

  private getQuoteItemDescription(
    item: QuoteDocumentSnapshot['quote']['items'][number],
  ): string {
    if (item.itemType !== 'PRODUCT') {
      return item.description;
    }

    const identifiers = [
      item.productInternalCodeSnapshot
        ? `Cod. ${item.productInternalCodeSnapshot}`
        : null,
      item.productBarcodeSnapshot ? `Barcode ${item.productBarcodeSnapshot}` : null,
      item.productUnitOfMeasureSnapshot
        ? `Medida: ${labelFor(productUnitLabels, item.productUnitOfMeasureSnapshot)}`
        : null,
    ].filter(Boolean);

    return [
      item.productNameSnapshot ?? item.description,
      identifiers.length > 0 ? `Producto - ${identifiers.join(' | ')}` : 'Producto',
    ].join('\n');
  }

  private drawQuoteTotals(
    pdf: PDFKit.PDFDocument,
    snapshot: QuoteDocumentSnapshot,
    y: number,
    color: string,
  ): number {
    const x = CONTENT_LEFT + CONTENT_WIDTH - 210;
    // The discount row is shown only when a discount was applied (D9).
    const rows: Array<readonly [string, number]> = [
      ['Subtotal', snapshot.quote.subtotalCents],
      ...(snapshot.quote.discountCents > 0
        ? [['Descuento', -snapshot.quote.discountCents] as const]
        : []),
      ['Total', snapshot.quote.totalCents],
    ];

    for (const [index, [label, cents]] of rows.entries()) {
      const isTotal = index === rows.length - 1;
      pdf
        .font(isTotal ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(isTotal ? 12 : 10)
        .fillColor(isTotal ? color : '#1f2937')
        .text(label, x, y, { width: 95 })
        .text(this.formatMoney(cents, snapshot.quote.currencyCode), x + 95, y, {
          width: 115,
          align: 'right',
        });
      y += isTotal ? 20 : 17;
    }

    return y;
  }

  private drawFreeTextBlock(
    pdf: PDFKit.PDFDocument,
    label: string,
    value: string,
    y: number,
    color: string,
    ensureSpace: (requiredHeight: number) => void,
  ): number {
    const safeValue = this.safeText(value);
    const height = pdf.heightOfString(safeValue, {
      lineGap: 3,
      width: CONTENT_WIDTH - 16,
    });
    ensureSpace(height + 38);
    y = this.drawSectionLabel(pdf, label, y, color);
    pdf
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#1f2937')
      .text(safeValue, CONTENT_LEFT + 8, y, {
        lineGap: 3,
        width: CONTENT_WIDTH - 16,
      });
    return y + height + 17;
  }

  private async loadImage(
    attachmentId: string | null,
  ): Promise<DocumentImage | null> {
    return attachmentId
      ? this.attachments.getImageBuffer(attachmentId)
      : Promise.resolve(null);
  }

  private getLocalAttachmentId(value: string | null): string | null {
    const match = value?.match(/^\/attachments\/([^/]+)\/file$/);
    return match?.[1] ?? null;
  }

  private toPdfColor(value: string | null, fallback: string): string {
    return value && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  }

  private formatDate(value: string, timeZone: string): string {
    return new Intl.DateTimeFormat('es-CL', {
      dateStyle: 'medium',
      timeZone,
    }).format(new Date(value));
  }

  private formatMoney(cents: number, currencyCode: string): string {
    try {
      return new Intl.NumberFormat('es-CL', {
        currency: currencyCode,
        style: 'currency',
      }).format(cents / 100);
    } catch {
      return `${currencyCode} ${cents / 100}`;
    }
  }

  private formatQuantity(value: string): string {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? String(numberValue) : value;
  }

  private safeText(value: string): string {
    return value.replace(
      /[^\u0009\u000a\u000d\u0020-\u007e\u00a0-\u00ff]/g,
      '?',
    );
  }
}
