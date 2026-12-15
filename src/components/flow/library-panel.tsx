import type { FlowKind, FlowProfile } from "@/lib/flow/types";
import { parseDatCoordinates } from "@/lib/flow/import-dat";
import { useState } from "react";

const KINDS: { id: FlowKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "airfoil", label: "Airfoils" },
  { id: "cylinder", label: "Cylinder" },
  { id: "ellipse", label: "Ellipse" },
  { id: "bluff", label: "Bluff" },
];

type Props = {
  profiles: FlowProfile[];
  selectedId: string | null;
  compareId: string | null;
  filter: FlowKind | "all";
  catalogSource: "catalog" | "local";
  onFilter: (k: FlowKind | "all") => void;
  onSelect: (p: FlowProfile) => void;
  onCompare: (p: FlowProfile | null) => void;
  onImport: (p: FlowProfile) => void;
  /** Opens the Custom shape modal (numbers or upload). */
  onCustomOpen?: () => void;
};

export function LibraryPanel({
  profiles,
  selectedId,
  compareId,
  filter,
  catalogSource,
  onFilter,
  onSelect,
  onCompare,
  onImport,
  onCustomOpen,
}: Props) {
  const list = filter === "all" ? profiles : profiles.filter((p) => p.kind === filter);
  const [importError, setImportError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    setImportError(null);
    try {
      const text = await file.text();
      onImport(parseDatCoordinates(text));
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Import failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flow-panel">
      <div className="flow-panel-head">
        <h3>Library</h3>
        <span className="flow-meta">
          {catalogSource === "catalog" ? "Supabase" : "Local"}
        </span>
      </div>
      <div className="flow-filters" role="tablist" aria-label="Shape kind">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            role="tab"
            aria-selected={filter === k.id}
            className={filter === k.id ? "is-active" : undefined}
            onClick={() => onFilter(k.id)}
          >
            {k.label}
          </button>
        ))}
      </div>
      <ul className="flow-library-list">
        {list.length === 0 ? (
          <li className="flow-empty">No shapes in this filter.</li>
        ) : (
          list.map((p) => (
            <li key={p.id}>
              <div
                className={
                  "flow-library-item" +
                  (selectedId === p.id ? " is-selected" : "") +
                  (compareId === p.id ? " is-compare" : "")
                }
              >
                <button type="button" className="flow-library-main" onClick={() => onSelect(p)}>
                  <span className="flow-library-name">{p.name}</span>
                  <span className="flow-library-kind">{p.kind}</span>
                  {p.description ? (
                    <span className="flow-library-desc">{p.description}</span>
                  ) : null}
                </button>
                <button
                  type="button"
                  className="flow-compare-btn"
                  title="Compare against primary"
                  onClick={() => onCompare(compareId === p.id ? null : p)}
                >
                  {compareId === p.id ? "B ✓" : "B"}
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
      <section className="flow-library-custom" aria-labelledby="flow-library-custom-title">
        <h4 id="flow-library-custom-title">Import or custom shape</h4>
        <p className="flow-note">
          Create or edit an airfoil from the library, or import a Selig / Lednicer <span className="mono">.dat</span> coordinate file.
        </p>
        <p className="flow-note flow-note-tight">
          <strong>Note:</strong> custom shapes are not saved.
        </p>
        <div className="flow-library-custom-actions">
          <button type="button" className="btn btn-sm" onClick={() => onCustomOpen?.()}>
            Custom shape
          </button>
          <label className="flow-import-btn flow-import-btn-sm">
            <input
              type="file"
              accept=".dat,.txt,.csv,text/plain"
              hidden
              disabled={busy}
              onChange={(event) => void handleFile(event.target.files?.[0] ?? null)}
            />
            {busy ? "Reading…" : "Import .dat"}
          </label>
        </div>
        {importError ? (
          <p className="flow-banner" role="alert">
            {importError}
          </p>
        ) : null}
      </section>
      <p className="flow-note">Primary shape is A. Tap B on another row to compare Cl–α.</p>
    </div>
  );
}
