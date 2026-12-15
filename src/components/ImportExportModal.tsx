import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Upload, X } from 'lucide-react';
import { useGames } from '../context/GamesContext';
import type { GameFormValues, ImportAnalysis } from '../types/game';
import { analyzeImportJson, generateGameId, slugifyTitle } from '../utils/gameCalculations';

type ConflictStrategy = 'skip' | 'copy' | 'overwrite';

export function ImportExportModal() {
  const {
    importExportOpen,
    setImportExportOpen,
    games,
    firestoreGames,
    importGamesBatch,
    showToast,
  } = useGames();

  const [analysis, setAnalysis] = useState<ImportAnalysis | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [strategy, setStrategy] = useState<ConflictStrategy>('skip');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!importExportOpen) {
      setAnalysis(null);
      setParseError(null);
      setStrategy('skip');
    }
  }, [importExportOpen]);

  useEffect(() => {
    if (!importExportOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !importing) {
        setImportExportOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [importExportOpen, importing, setImportExportOpen]);

  if (!importExportOpen) return null;

  const handleExport = () => {
    const payload = {
      app: 'Leveled',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      totalGames: games.length,
      games,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leveled-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${games.length} games as JSON.`, 'success');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setAnalysis(null);

    try {
      const text = await file.text();
      const result = analyzeImportJson(text, firestoreGames);
      setAnalysis(result);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse JSON file.');
    }
  };

  const handleCommitImport = async () => {
    if (!analysis) return;
    setImporting(true);
    try {
      const existingSlugs = firestoreGames.map((g) => g.slug);
      const batchItems: {
        id: string;
        slug: string;
        values: GameFormValues;
        mode: 'create' | 'update';
      }[] = [];

      for (const entry of analysis.newGames) {
        const uniqueSlug = slugifyTitle(entry.slug || entry.title, existingSlugs);
        existingSlugs.push(uniqueSlug);
        batchItems.push({
          id: entry.id,
          slug: uniqueSlug,
          values: entry,
          mode: 'create',
        });
      }

      if (strategy === 'copy') {
        for (const conflict of analysis.conflicts) {
          const freshSlug = slugifyTitle(conflict.incoming.title, existingSlugs);
          existingSlugs.push(freshSlug);
          batchItems.push({
            id: generateGameId(freshSlug),
            slug: freshSlug,
            values: { ...conflict.incoming, isSample: false },
            mode: 'create',
          });
        }
      } else if (strategy === 'overwrite') {
        for (const conflict of analysis.conflicts) {
          batchItems.push({
            id: conflict.existing.id,
            slug: conflict.existing.slug,
            values: conflict.incoming,
            mode: 'update',
          });
        }
      }

      if (batchItems.length === 0) {
        showToast('No new entries to write with the selected strategy.', 'neutral');
        setImporting(false);
        return;
      }

      await importGamesBatch(batchItems);
      setImportExportOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed.', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-export-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!importing) setImportExportOpen(false);
      }}
    >
      <div
        className="glass-panel-strong w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <h2 id="import-export-title" className="font-display text-2xl font-medium text-[#F2F0EB]">
              Backup &amp; Restore Collection
            </h2>
            <p className="text-xs text-[#9BA3B0]">
              Export your complete Firestore collection as JSON or safely import a previous backup.
            </p>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={() => setImportExportOpen(false)}
            aria-label="Close modal"
            className="text-[#9BA3B0] hover:text-[#F2F0EB] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Export Section */}
        <section className="rounded-xl border border-white/[0.08] bg-[#0D1017]/80 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-medium text-[#F2F0EB]">Export JSON Backup</h3>
            <p className="text-xs text-[#9BA3B0]">
              Includes all {games.length} {games.length === 1 ? 'game' : 'games'} with reviews, ratings, moments, and artwork URLs.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#D4AF6A] px-4 py-2 text-xs font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download JSON</span>
          </button>
        </section>

        {/* Import Section */}
        <section className="space-y-4">
          <div>
            <h3 className="text-sm font-medium text-[#F2F0EB]">Import JSON Backup</h3>
            <p className="text-xs text-[#9BA3B0]">
              Files are validated and checked for duplicate IDs or slugs before anything is written to Firestore. Existing entries are never deleted.
            </p>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-[#0B0D12]/80 px-4 py-6 text-center hover:border-[#D4AF6A]/50 transition-colors">
            <Upload className="h-5 w-5 text-[#D4AF6A]" aria-hidden="true" />
            <span className="text-xs font-medium text-[#F2F0EB]">
              Choose a .json backup file to validate
            </span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>

          {parseError && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/35 p-4 text-xs text-rose-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{parseError}</span>
            </div>
          )}

          {analysis && (
            <div className="space-y-4 rounded-xl border border-white/10 bg-[#0D1017] p-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg bg-white/[0.03] p-3">
                  <p className="font-mono text-xl font-semibold text-[#D4AF6A]">
                    {analysis.newGames.length}
                  </p>
                  <p className="text-[11px] text-[#9BA3B0]">New Games</p>
                </div>
                <div className="rounded-lg bg-white/[0.03] p-3">
                  <p className="font-mono text-xl font-semibold text-[#F2F0EB]">
                    {analysis.conflicts.length}
                  </p>
                  <p className="text-[11px] text-[#9BA3B0]">Conflicts</p>
                </div>
                <div className="rounded-lg bg-white/[0.03] p-3">
                  <p className="font-mono text-xl font-semibold text-rose-300">
                    {analysis.invalidEntries.length}
                  </p>
                  <p className="text-[11px] text-[#9BA3B0]">Invalid</p>
                </div>
              </div>

              {analysis.invalidEntries.length > 0 && (
                <div className="space-y-1 text-xs text-rose-300">
                  <p className="font-medium">Invalid entries skipped automatically:</p>
                  <ul className="list-disc pl-5 space-y-0.5 text-rose-200/80">
                    {analysis.invalidEntries.slice(0, 5).map((inv) => (
                      <li key={inv.index}>
                        Row #{inv.index + 1}: {inv.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.conflicts.length > 0 && (
                <div className="space-y-3 border-t border-white/[0.07] pt-3">
                  <p className="text-xs font-medium text-[#E4C88E]">
                    {analysis.conflicts.length} conflicting{' '}
                    {analysis.conflicts.length === 1 ? 'entry' : 'entries'} detected (matching ID, slug, or title):
                  </p>
                  <ul className="max-h-28 overflow-y-auto space-y-1 text-xs text-[#9BA3B0]">
                    {analysis.conflicts.map((c, idx) => (
                      <li key={idx}>
                        &ldquo;{c.incoming.title}&rdquo; matches existing &ldquo;{c.existing.title}&rdquo; ({c.reason})
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-medium text-[#F2F0EB]">Choose conflict strategy:</p>
                    {(
                      [
                        ['skip', 'Skip conflicts — import only brand-new entries (Safest)'],
                        ['copy', 'Import conflicts as separate new copies with fresh slugs'],
                        ['overwrite', 'Update matching existing entries with imported data'],
                      ] as const
                    ).map(([val, label]) => (
                      <label key={val} className="flex items-center gap-2.5 text-xs text-[#C7CDD6] cursor-pointer">
                        <input
                          type="radio"
                          name="conflict-strategy"
                          checked={strategy === val}
                          onChange={() => setStrategy(val)}
                          className="accent-[#D4AF6A]"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => setAnalysis(null)}
                  className="rounded-lg border border-white/12 px-3.5 py-2 text-xs text-[#9BA3B0] hover:text-[#F2F0EB] cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={
                    importing ||
                    (analysis.newGames.length === 0 &&
                      (analysis.conflicts.length === 0 || strategy === 'skip'))
                  }
                  onClick={() => void handleCommitImport()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF6A] px-4 py-2 text-xs font-semibold text-[#0A0B0E] hover:bg-[#E4C88E] transition-colors cursor-pointer disabled:opacity-45"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{importing ? 'Importing to Firestore...' : 'Confirm Safe Import'}</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
