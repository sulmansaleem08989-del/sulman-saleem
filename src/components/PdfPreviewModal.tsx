import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, X, Loader2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { PdfExportPayload, StudentProfile } from '../types/study';
import { buildPdfFilename, detectTextDirection, formatDisplayDate, hasUrduScript, parseNoteBlocks } from '../utils/studyLogic';

interface PdfPreviewModalProps {
  open: boolean;
  payload: PdfExportPayload | null;
  profile: StudentProfile;
  onClose: () => void;
}

function PdfSheetDocument({
  payload,
  profile,
}: {
  payload: PdfExportPayload;
  profile: StudentProfile;
}) {
  // Uses strictly hex/rgb inline colors so html2canvas never encounters Tailwind v4 oklch() colors.
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        color: '#0f172a',
        fontFamily: '"DM Sans", "Noto Naskh Arabic", system-ui, sans-serif',
        padding: '36px 40px',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      {/* Document Header */}
      <div
        style={{
          borderBottom: '2px solid #0f172a',
          paddingBottom: '16px',
          marginBottom: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '28px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 280px' }}>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                color: '#2563eb',
                marginBottom: '6px',
              }}
            >
              STUDYDESK · ACADEMIC NOTES
            </div>
            <h1
              dir={detectTextDirection(payload.title)}
              style={{
                margin: 0,
                fontSize: '24px',
                fontWeight: 700,
                color: '#0f172a',
                lineHeight: hasUrduScript(payload.title) ? 1.9 : 1.25,
                fontFamily: hasUrduScript(payload.title)
                  ? '"Noto Nastaliq Urdu", "Noto Naskh Arabic", serif'
                  : '"Plus Jakarta Sans", "DM Sans", sans-serif',
                textAlign: 'left',
              }}
            >
              {payload.title}
            </h1>
            <div
              style={{
                marginTop: '6px',
                fontSize: '13px',
                color: '#334155',
              }}
            >
              <strong>{payload.courseCode}</strong> · {payload.courseName}
            </div>
          </div>

          <div
            style={{
              textAlign: 'right',
              fontSize: '12px',
              lineHeight: 1.65,
              color: '#334155',
              minWidth: '180px',
            }}
          >
            <div>
              <span style={{ color: '#64748b' }}>Student: </span>
              <strong style={{ color: '#0f172a' }}>{profile.name || 'Student'}</strong>
            </div>
            {profile.institute && (
              <div style={{ color: '#475569' }}>{profile.institute}</div>
            )}
            {(profile.program || profile.semester) && (
              <div style={{ color: '#64748b' }}>
                {[profile.program, profile.semester].filter(Boolean).join(' · ')}
              </div>
            )}
            <div>
              <span style={{ color: '#64748b' }}>Teacher: </span>
              <strong style={{ color: '#0f172a' }}>{payload.teacher}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b' }}>Date: </span>
              <span>{payload.dateLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes Body */}
      <div>
        {payload.notes.map((note, noteIndex) => {
          const blocks = parseNoteBlocks(note.content);
          const titleDir = detectTextDirection(note.title);
          const titleUrdu = hasUrduScript(note.title);
          const topicDir = detectTextDirection(note.topic);
          const topicUrdu = hasUrduScript(note.topic);

          return (
            <section
              key={noteIndex}
              className={noteIndex > 0 ? 'print-page-break' : undefined}
              style={{
                marginTop: noteIndex > 0 ? '28px' : '0',
                paddingTop: noteIndex > 0 ? '20px' : '0',
                borderTop: noteIndex > 0 ? '1px solid #cbd5e1' : 'none',
              }}
            >
              {payload.notes.length > 1 && (
                <div style={{ marginBottom: '14px' }}>
                  <div
                    style={{
                      fontSize: '11px',
                      color: '#64748b',
                      marginBottom: '4px',
                      fontFamily: '"IBM Plex Mono", monospace',
                    }}
                  >
                    Note {noteIndex + 1} of {payload.notes.length}
                  </div>
                  <h2
                    dir={titleDir}
                    style={{
                      margin: 0,
                      fontSize: '19px',
                      fontWeight: 700,
                      color: '#0f172a',
                      lineHeight: titleUrdu ? 1.9 : 1.3,
                      fontFamily: titleUrdu
                        ? '"Noto Nastaliq Urdu", "Noto Naskh Arabic", serif'
                        : '"Plus Jakarta Sans", "DM Sans", sans-serif',
                      textAlign: titleDir === 'rtl' ? 'right' : 'left',
                    }}
                  >
                    {note.title}
                  </h2>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  flexWrap: 'wrap',
                  gap: '12px',
                  fontSize: '13px',
                  color: '#475569',
                  marginBottom: '16px',
                  paddingBottom: '10px',
                  borderBottom: '1px solid #e2e8f0',
                }}
              >
                <span dir="ltr">
                  <span style={{ color: '#64748b' }}>Topic: </span>
                  <strong
                    dir={topicDir}
                    style={{
                      color: '#0f172a',
                      fontFamily: topicUrdu
                        ? '"Noto Naskh Arabic", "Noto Nastaliq Urdu", sans-serif'
                        : '"DM Sans", sans-serif',
                      unicodeBidi: 'isolate',
                    }}
                  >
                    {note.topic}
                  </strong>
                </span>
                {note.updatedAt && (
                  <span dir="ltr" style={{ color: '#64748b', fontSize: '12px' }}>
                    Updated {formatDisplayDate(note.updatedAt.slice(0, 10))}
                  </span>
                )}
              </div>

              <div>
                {blocks.map((block, bIdx) => {
                  if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
                    const fontSize = block.type === 'h1' ? '17px' : block.type === 'h2' ? '15px' : '14px';
                    return (
                      <h3
                        key={bIdx}
                        dir={block.dir}
                        className="print-avoid-break"
                        style={{
                          margin: '18px 0 8px 0',
                          fontSize,
                          fontWeight: 700,
                          color: '#0f172a',
                          lineHeight: block.isUrdu ? 2.0 : 1.35,
                          fontFamily: block.isUrdu
                            ? '"Noto Nastaliq Urdu", "Noto Naskh Arabic", serif'
                            : '"Plus Jakarta Sans", "DM Sans", sans-serif',
                          textAlign: block.dir === 'rtl' ? 'right' : 'left',
                        }}
                      >
                        {block.text}
                      </h3>
                    );
                  }
                  if (block.type === 'ul' || block.type === 'ol') {
                    const allRtl = block.items.every((item) => item.dir === 'rtl');
                    const ListTag = block.type === 'ul' ? 'ul' : 'ol';
                    return (
                      <ListTag
                        key={bIdx}
                        dir={allRtl ? 'rtl' : 'ltr'}
                        style={{
                          margin: '6px 0 12px 0',
                          paddingLeft: allRtl ? '0' : '22px',
                          paddingRight: allRtl ? '22px' : '0',
                          listStyleType: block.type === 'ul' ? 'disc' : 'decimal',
                          listStylePosition: 'outside',
                          color: '#1e293b',
                        }}
                      >
                        {block.items.map((item, i) => (
                          <li
                            key={i}
                            dir={item.dir}
                            style={{
                              fontSize: item.isUrdu ? '14px' : '13.5px',
                              lineHeight: item.isUrdu ? 2.05 : 1.65,
                              marginBottom: '5px',
                              fontFamily: item.isUrdu
                                ? '"Noto Naskh Arabic", "Noto Nastaliq Urdu", sans-serif'
                                : '"DM Sans", sans-serif',
                              textAlign: item.dir === 'rtl' ? 'right' : 'left',
                            }}
                          >
                            {item.text}
                          </li>
                        ))}
                      </ListTag>
                    );
                  }
                  return (
                    <p
                      key={bIdx}
                      dir={block.dir}
                      style={{
                        margin: '0 0 10px 0',
                        fontSize: block.isUrdu ? '14.5px' : '13.5px',
                        lineHeight: block.isUrdu ? 2.2 : 1.7,
                        color: '#1e293b',
                        fontFamily: block.isUrdu
                          ? '"Noto Nastaliq Urdu", "Noto Naskh Arabic", serif'
                          : '"DM Sans", sans-serif',
                        textAlign: block.dir === 'rtl' ? 'right' : 'left',
                      }}
                    >
                      {block.text}
                    </p>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Document Footer */}
      <div
        style={{
          marginTop: '36px',
          paddingTop: '12px',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '11px',
          color: '#64748b',
        }}
      >
        <span>{profile.name || 'Student'} · {payload.courseCode}</span>
        <span>Generated on {payload.dateLabel}</span>
      </div>
    </div>
  );
}

export function PdfPreviewModal({ open, payload, profile, onClose }: PdfPreviewModalProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || !payload) return null;

  const handleDownloadPdf = async () => {
    const node = sheetRef.current;
    if (!node) return;
    setDownloading(true);
    setError(null);

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const canvas = await html2canvas(node, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position -= pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pdfHeight;
      }

      pdf.save(buildPdfFilename(`${payload.courseCode}-${payload.title}`));
    } catch {
      setError('Could not generate the PDF file directly. You can use "Print / Save PDF" right next to it for crisp Urdu & English output.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 flex flex-col bg-slate-950/65 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label="PDF Preview"
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              PDF Preview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {profile.name} · {payload.courseCode} · {payload.notes.length}{' '}
              {payload.notes.length === 1 ? 'note' : 'notes'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="min-h-[40px] px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print / Save PDF</span>
              <span className="sm:hidden">Print</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="min-h-[40px] px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white inline-flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{downloading ? 'Generating…' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF preview"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="px-4 sm:px-6 py-2.5 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
            {error}
          </div>
        )}

        {/* Scrollable A4 Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center">
          <div
            ref={sheetRef}
            className="w-full max-w-[794px] bg-white shadow-2xl rounded-sm self-start overflow-hidden"
          >
            <PdfSheetDocument payload={payload} profile={profile} />
          </div>
        </div>
      </div>

      {/* Dedicated print portal for native vector PDF export */}
      {createPortal(
        <div id="print-root">
          <PdfSheetDocument payload={payload} profile={profile} />
        </div>,
        document.body
      )}
    </>
  );
}
