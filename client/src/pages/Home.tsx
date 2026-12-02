import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Link } from "wouter";
import {
  Activity,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleDot,
  FileCode2,
  Github,
  Layers3,
  Loader2,
  Network,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import ThreeGraphCanvas from "@/components/ThreeGraphCanvas";
import type { ChangeType, FunctionNode, ImpactResult } from "../../../server/analysis";

type ViewMode = "blast" | "full";
const changeOptions: Array<{ value: ChangeType; label: string }> = [
  { value: "modify_implementation", label: "Modify implementation" },
  { value: "change_parameters", label: "Change parameters" },
  { value: "change_return_type", label: "Change return type" },
  { value: "rename", label: "Rename function" },
  { value: "remove", label: "Remove function" },
];

function shortFile(file: string) { return file.split("/").slice(-2).join("/"); }
function isFunction(node: FunctionNode) { return node.label === "Function" || ["function", "method", "route", "handler", "job", "utility"].includes(node.kind); }


function StatPill({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) {
  return (
    <div className="stat-pill">
      <div className="stat-icon">{icon}</div>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function emptyImpact(selectedId: string, changeType: ChangeType): ImpactResult {
  return {
    selectedId,
    selected: null,
    changeType,
    directCallers: [],
    directCallees: [],
    directImpactIds: [],
    transitiveImpactIds: [],
    affectedIds: [],
    affectedFunctions: [],
    affectedFiles: [],
    affectedClasses: [],
    affectedApis: [],
    affectedDatabases: [],
    affectedTests: [],
    impactPaths: [],
    riskFactors: {
      affectedFunctions: 0,
      affectedFiles: 0,
      dependencyDepth: 0,
      fanIn: 0,
      fanOut: 0,
      apiExposure: 0,
      databaseUsage: 0,
      testRelationships: 0,
      testCoverageRatio: 0,
    },
    before: { nodes: [], links: [], note: "" },
    after: { nodes: [], links: [], note: "" },
    noTestsDetected: true,
    totals: { functions: 0, files: 0, classes: 0, apis: 0, databases: 0, tests: 0 },
    deterministicSummary: "",
  };
}

function ImpactList({ nodes, onFocus, empty }: { nodes: FunctionNode[]; onFocus: (id: string) => void; empty: string }) {
  return (
    <div className="affected-list">
      {nodes.slice(0, 8).map((node) => (
        <button key={node.id} onClick={() => onFocus(node.id)}>
          <span className="caller-dot" />
          <span>
            <strong>{node.name}</strong>
            <small>{shortFile(node.file)} Â· {node.label}</small>
          </span>
          <ArrowDownRight size={14} />
        </button>
      ))}
      {!nodes.length && <span className="no-callers">{empty}</span>}
    </div>
  );
}

function ImpactDetails({ result, onFocus }: { result: ImpactResult; onFocus: (id: string) => void }) {
  const [pathId, setPathId] = useState<string | null>(result.impactPaths[0]?.id ?? null);
  useEffect(() => { setPathId(result.impactPaths[0]?.id ?? null); }, [result.impactPaths]);
  const activePath = result.impactPaths.find((path) => path.id === pathId) ?? result.impactPaths[0] ?? null;
  const factors = result.riskFactors;

  return (
    <>
      <div className="impact-section">
        <div className="section-title">
          <span>Direct impact</span>
          <span className="muted-count">{result.directCallers.length} callers Â· {result.directCallees.length} callees</span>
        </div>
        <div className="impact-dual">
          <div>
            <small>DIRECT CALLERS</small>
            <ImpactList nodes={result.directCallers} onFocus={onFocus} empty="No direct callers detected." />
          </div>
          <div>
            <small>DIRECT CALLEES</small>
            <ImpactList nodes={result.directCallees} onFocus={onFocus} empty="No direct callees detected." />
          </div>
        </div>
      </div>

      <div className="impact-section">
        <div className="section-title">
          <span>Transitive impact</span>
          <span className="muted-count">{result.transitiveImpactIds.length} nodes</span>
        </div>
        <p>All upstream functions reached by the Neo4j <code>CALLS*</code> traversal, beyond the direct caller boundary.</p>
        <ImpactList
          nodes={result.affectedFunctions.filter((node) => result.transitiveImpactIds.includes(node.id))}
          onFocus={onFocus}
          empty="No transitive callers detected."
        />
      </div>

      <div className="impact-section">
        <div className="section-title">
          <span>Impact path</span>
          <span className="muted-count">{result.impactPaths.length}</span>
        </div>
        {result.impactPaths.length ? (
          <>
            <div className="path-list">
              {result.impactPaths.slice(0, 5).map((path) => (
                <button
                  key={path.id}
                  className={path.id === (activePath?.id ?? pathId) ? "active" : ""}
                  onClick={() => setPathId(path.id)}
                  title={path.label}
                >
                  {path.label || path.nodes.map((n) => n.name).join(" â†’ ") || `Path ${path.id}`}
                </button>
              ))}
            </div>
            {activePath && activePath.nodes && activePath.nodes.length > 0 && (
              <div className="path-detail">
                <span>WHY AFFECTED</span>
                <div>
                  {activePath.nodes.map((node, index) => (
                    <span key={node.id || index}>
                      <button onClick={() => onFocus(node.id)}>{node.name || "Unknown"}</button>
                      {index < activePath.nodes.length - 1 && <b>â†’</b>}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <span className="no-callers">No transitive path was detected.</span>
        )}
      </div>

      <div className="impact-section">
        <div className="section-title">
          <span>Surface area</span>
          <span className="muted-count">{result.totals.files + result.totals.classes + result.totals.apis + result.totals.databases}</span>
        </div>
        <div className="surface-grid">
          <span><strong>{result.totals.files}</strong>files</span>
          <span><strong>{result.totals.classes}</strong>classes</span>
          <span><strong>{result.totals.apis}</strong>APIs</span>
          <span><strong>{result.totals.databases}</strong>DB ops</span>
        </div>
      </div>

      <div className="impact-section">
        <div className="section-title">
          <span>Test impact</span>
          <span className={result.noTestsDetected ? "warning-pill" : "success-pill"}>
            {result.noTestsDetected ? "none detected" : `${result.totals.tests} rerun`}
          </span>
        </div>
        <p>
          {result.noTestsDetected
            ? "No TESTED_BY relationship was detected for the affected functions. Add or verify coverage before shipping."
            : "Recommended tests to rerun after this change:"}
        </p>
        <ImpactList nodes={result.affectedTests} onFocus={onFocus} empty="No connected tests to rerun." />
      </div>

      <div className="impact-section">
        <div className="section-title">
          <span>Why is this risky?</span>
          <span className="warning-pill"><Activity size={12} /> graph facts</span>
        </div>
        <div className="risk-grid">
          <span><strong>{factors.fanIn}</strong>fan-in</span>
          <span><strong>{factors.fanOut}</strong>fan-out</span>
          <span><strong>{factors.dependencyDepth}</strong>depth</span>
          <span><strong>{Math.round(factors.testCoverageRatio * 100)}%</strong>test ratio</span>
          <span><strong>{factors.apiExposure}</strong>API exposure</span>
          <span><strong>{factors.databaseUsage}</strong>DB usage</span>
        </div>
      </div>

      <div className="impact-section">
        <div className="section-title">
          <span>Before vs after</span>
          <span className="muted-count">{result.changeType.replaceAll("_", " ")}</span>
        </div>
        <div className="snapshot-grid">
          <div>
            <small>BEFORE</small>
            <strong>{result.before.nodes.length} nodes</strong>
            <span>{result.before.links.length} relationships</span>
          </div>
          <div>
            <small>AFTER</small>
            <strong>{result.after.nodes.length} nodes</strong>
            <span>{result.after.links.length} relationships</span>
          </div>
        </div>
        <p>{result.after.note}</p>
      </div>

      <div className="run-tests-card">
        <div>
          <Check size={14} />
          <strong>Run tests before shipping</strong>
        </div>
        <p>
          {result.noTestsDetected
            ? "No test relationship is available; run the repository test suite manually."
            : `Rerun ${result.totals.tests} connected test${result.totals.tests === 1 ? "" : "s"} plus any broader suite required by your CI policy.`}
        </p>
      </div>
    </>
  );
}

export default function Home() {
  const [repoInput, setRepoInput] = useState("");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("blast");
  const [changeType, setChangeType] = useState<ChangeType>("modify_implementation");
  const [mobilePanel, setMobilePanel] = useState<"functions" | "impact" | null>(null);
  const [repositories, setRepositories] = useState<Array<{ id: string; name: string }>>([]);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const initialRepoRef = useRef<boolean>(
    typeof window !== "undefined" && Boolean(new URLSearchParams(window.location.search).get("repo"))
  );

  const utils = trpc.useUtils();
  const demoQuery = trpc.blast.demo.useQuery(undefined, { staleTime: Infinity });
  const analyzeMutation = trpc.blast.analyze.useMutation({
    onSuccess: (data) => {
      initialRepoRef.current = false;
      utils.blast.graph.setData({ projectId: data.projectId }, data.graph);
      setProjectId(data.projectId);
      setRepositories((current) => [
        { id: data.projectId, name: data.graph.slug },
        ...current.filter((repo) => repo.id !== data.projectId),
      ]);
      setSelectedId(null);
      setViewMode("blast");
      toast.success(`Mapped ${data.graph.stats.functions} functions from ${data.graph.slug}`);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("repo");
        url.searchParams.set("projectId", data.projectId);
        window.history.replaceState({}, "", url.toString());
      }
    },
    onError: (error) => {
      initialRepoRef.current = false;
      toast.error(error.message);
    },
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("projectId");
    const repoFromUrl = params.get("repo");
    if (fromUrl) {
      setProjectId(fromUrl);
    } else if (repoFromUrl) {
      setRepoInput(repoFromUrl);
      analyzeMutation.mutate({ repo: repoFromUrl });
    }
  }, []);

  useEffect(() => {
    if (initialRepoRef.current && (analyzeMutation.isPending || !analyzeMutation.isError)) {
      return;
    }
    if (!projectId && demoQuery.data?.projectId) {
      setProjectId(demoQuery.data.projectId);
      if (demoQuery.data.graph.slug) {
        setRepositories([{ id: demoQuery.data.projectId, name: demoQuery.data.graph.slug }]);
      }
    }
  }, [demoQuery.data, projectId, analyzeMutation.isPending, analyzeMutation.isError]);

  const graphQuery = trpc.blast.graph.useQuery(
    { projectId: projectId ?? "" },
    { enabled: Boolean(projectId), staleTime: Infinity }
  );
  const graph = graphQuery.data ?? demoQuery.data?.graph;

  const simulationQuery = trpc.blast.simulate.useQuery(
    { projectId: projectId ?? "", selectedId: selectedId ?? "", changeType },
    { enabled: Boolean(projectId && selectedId), staleTime: Infinity }
  );
  const simulationResult = simulationQuery.data;
  const affectedIds = useMemo(
    () => new Set<string>(simulationResult?.affectedIds ?? []),
    [simulationResult?.affectedIds]
  );
  const explanationInput = simulationResult ?? emptyImpact(selectedId ?? "", changeType);
  const explanationQuery = trpc.blast.explain.useQuery(
    { result: explanationInput },
    { enabled: Boolean(simulationResult), staleTime: Infinity }
  );
  const selectedNode = graph?.nodes.find((node) => node.id === selectedId);

  const functionNodes = useMemo(() => graph?.nodes.filter(isFunction) ?? [], [graph?.nodes]);
  const matches = useMemo(() => {
    const value = query.trim().toLowerCase();
    return functionNodes
      .filter((node) => !value || node.name.toLowerCase().includes(value) || node.file.toLowerCase().includes(value))
      .slice(0, 100);
  }, [functionNodes, query]);

  const selectNode = useCallback((id: string) => {
    setSelectedId(id);
    setViewMode("blast");
    setMobilePanel("impact");
  }, []);

  function analyzeRepo() {
    if (!repoInput.trim() || analyzeMutation.isPending) return;
    analyzeMutation.mutate({ repo: repoInput.trim() });
  }

  async function handleFolder(fileList: FileList) {
    try {
      const files = Array.from(fileList).filter(
        (file) => /\.(tsx?|jsx?|mts|cts|mjs|cjs)$/i.test(file.name) && !file.name.endsWith(".d.ts")
      );
      if (!files.length) return toast.error("No TypeScript or JavaScript files found.");
      const sourceFiles = await Promise.all(
        files.slice(0, 160).map(async (file) => ({
          path: file.webkitRelativePath.split("/").slice(1).join("/") || file.name,
          content: await file.text(),
        }))
      );
      analyzeMutation.mutate({
        files: sourceFiles,
        slug: fileList[0]?.webkitRelativePath.split("/")[0] || "uploaded-repo",
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read the selected folder.");
    }
  }

  if (demoQuery.isLoading || (graphQuery.isLoading && !graph)) {
    return (
      <div className="loading-shell">
        <Loader2 className="spin" size={28} />
        <span>Loading your graph workspaceâ€¦</span>
      </div>
    );
  }

  if (demoQuery.error || graphQuery.error) {
    return (
      <div className="loading-shell">
        <CircleDot size={28} />
        <strong>Graph unavailable</strong>
        <span>{demoQuery.error?.message || graphQuery.error?.message}</span>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            className="retry-button"
            onClick={() => {
              void demoQuery.refetch();
              if (projectId) void graphQuery.refetch();
            }}
          >
            Retry analysis
          </button>
          {projectId && (
            <button
              className="retry-button"
              onClick={() => {
                setProjectId(null);
                setSelectedId(null);
                if (typeof window !== "undefined") {
                  const url = new URL(window.location.href);
                  url.searchParams.delete("projectId");
                  window.history.replaceState({}, "", url.toString());
                }
              }}
            >
              Start fresh
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!graph) {
    return (
      <div className="loading-shell">
        <Network size={28} />
        <strong>No repository analyzed</strong>
        <span>Analyze a public repository or upload a local folder to begin.</span>
      </div>
    );
  }

  const totals = simulationResult?.totals ?? { functions: 0, files: 0, classes: 0, apis: 0, databases: 0, tests: 0 };

  return (
    <main className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <Link href="/" className="brand-lockup cursor-pointer hover:opacity-90 transition-opacity" title="Back to Landing Page">
          <div className="brand-mark">
            <Zap size={17} fill="currentColor" />
          </div>
          <div>
            <div className="brand-name">
              blast<span>radius</span>
            </div>
            <div className="brand-subtitle">dependency intelligence</div>
          </div>
        </Link>

        <div className="topbar-meta">
          <Link href="/" className="inline-flex items-center gap-1.5 text-slate-400 hover:text-slate-100 text-xs transition-colors" style={{ textTransform: "none", letterSpacing: 0 }}>
            <ArrowLeft size={13} /> Landing Page
          </Link>
          <span className="meta-divider" />
          <span className="live-dot" /> graph engine online
          <span className="meta-divider" />
          <span className="model-chip">
            <Sparkles size={13} /> Gemini assisted
          </span>
        </div>

        <a
          className="github-link"
          href="https://github.com/Shubhamm-02/BlastRadius"
          target="_blank"
          rel="noreferrer"
        >
          <Github size={16} /> source <ArrowUpRight size={13} />
        </a>
      </header>

      {/* Command & Repository Input Row */}
      <section className="command-row">
        <div className="command-copy">
          <span className="eyebrow">CHANGE IMPACT ANALYSIS</span>
          <h1>
            Know what breaks<br />
            <em>before</em> you ship.
          </h1>
          <p>Map your repository into a living call graph. Pick any function to trace its upstream blast radius.</p>
        </div>

        <div className="repo-command">
          <div className="command-label">
            <span>Start with a repository</span>
            <span className="command-hint">âŒ˜ K</span>
          </div>

          <div className="repo-input-wrap">
            <Github size={17} />
            <input
              value={repoInput}
              onChange={(event) => setRepoInput(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && analyzeRepo()}
              placeholder="owner / repository or GitHub URL"
              aria-label="GitHub repository"
            />
            <button onClick={analyzeRepo} disabled={analyzeMutation.isPending}>
              {analyzeMutation.isPending ? (
                <Loader2 className="spin" size={16} />
              ) : (
                <>
                  <span>Analyze repo</span>
                  <ArrowUpRight size={15} />
                </>
              )}
            </button>
          </div>

          <div className="command-foot">
            <button className="upload-button" onClick={() => folderInputRef.current?.click()}>
              <Upload size={14} /> upload local folder
            </button>
            <input
              ref={folderInputRef}
              type="file"
              multiple
              hidden
              onChange={(event) => {
                if (event.target.files) void handleFolder(event.target.files);
                event.target.value = "";
              }}
            />
            <span>
              {graph.source === "neo4j"
                ? "Neo4j AuraDB graph active"
                : graph.source === "memory"
                ? "In-memory AST graph active"
                : "demo fallback Â· configure Neo4j for persistence"}
            </span>
          </div>
        </div>
      </section>

      {/* Main Workspace Container */}
      <section className="workspace-shell">
        <div className="workspace-header">
          <div className="repo-summary">
            <div className="repo-avatar">
              <Layers3 size={17} />
            </div>
            <div>
              <strong>{graph.slug || "repository graph"}</strong>
              <span>
                main Â· TypeScript / JavaScript Â·{" "}
                {graph.source === "neo4j"
                  ? "Neo4j AuraDB"
                  : graph.source === "memory"
                  ? "In-memory AST"
                  : "demo graph"}
              </span>
            </div>
            <span className="analyzed-badge">
              <Check size={12} />{" "}
              {graph.source === "neo4j"
                ? "persisted"
                : graph.source === "memory"
                ? "analyzed"
                : "demo"}
            </span>
            {repositories.length > 1 && (
              <select
                className="repo-selector"
                aria-label="Switch analyzed repository"
                value={projectId ?? ""}
                onChange={(event) => {
                  setProjectId(event.target.value);
                  setSelectedId(null);
                }}
              >
                {repositories.map((repo) => (
                  <option key={repo.id} value={repo.id}>
                    {repo.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="workspace-stats">
            <StatPill icon={<FileCode2 size={15} />} value={graph.stats.files} label="files" />
            <StatPill icon={<CircleDot size={15} />} value={graph.stats.functions} label="functions" />
            <StatPill icon={<ArrowUpRight size={15} />} value={graph.stats.calls} label="calls" />
            <button
              className="icon-button"
              aria-label="Reset graph selection"
              onClick={() => {
                setSelectedId(null);
                setViewMode("blast");
              }}
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* Mobile View Navigation Tabs */}
        <div className="mobile-tabs">
          <button
            className={mobilePanel === "functions" ? "active" : ""}
            onClick={() => setMobilePanel(mobilePanel === "functions" ? null : "functions")}
          >
            Functions
          </button>
          <button
            className={mobilePanel === "impact" ? "active" : ""}
            onClick={() => setMobilePanel(mobilePanel === "impact" ? null : "impact")}
          >
            Impact {selectedNode && <span>{totals.functions}</span>}
          </button>
        </div>

        {/* 3-Column Fixed Workspace: 640px height */}
        <div className="workspace-grid">
          {/* Column 1: Function Index */}
          <aside className={`panel function-panel ${mobilePanel === "functions" ? "mobile-open" : ""}`}>
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">FUNCTION INDEX</span>
                <h2>
                  Functions <span>{functionNodes.length}</span>
                </h2>
              </div>
              <button className="panel-close" onClick={() => setMobilePanel(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="search-wrap">
              <Search size={14} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search functionsâ€¦"
              />
              {query && (
                <button
                  className="search-clear-btn"
                  onClick={() => setQuery("")}
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="function-list">
              {matches.map((node, index) => (
                <button
                  key={node.id}
                  className={`function-row ${selectedId === node.id ? "selected" : ""}`}
                  onClick={() => selectNode(node.id)}
                >
                  <span className="function-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="function-copy">
                    <strong>{node.name}</strong>
                    <small>
                      {shortFile(node.file)} <span>:{node.line}</span>
                    </small>
                  </span>
                  <ChevronRight size={14} className="row-chevron" />
                </button>
              ))}

              {!matches.length && (
                <div className="empty-list">
                  <Search size={20} />
                  <span>No functions match â€œ{query}â€</span>
                </div>
              )}
            </div>

            <div className="panel-footer">
              <span><kbd>â†‘</kbd><kbd>â†“</kbd> navigate</span>
              <span><kbd>â†µ</kbd> inspect</span>
            </div>
          </aside>

          {/* Column 2: 3D Three.js Call Graph Canvas */}
          <section className="graph-panel">
            <ThreeGraphCanvas
              graph={graph}
              selectedId={selectedId}
              affectedIds={affectedIds}
              viewMode={viewMode}
              onSelect={selectNode}
              onToggleViewMode={setViewMode}
              selectedNodeName={selectedNode?.name}
            />
          </section>

          {/* Column 3: Impact Inspector */}
          <aside className={`panel impact-panel ${mobilePanel === "impact" ? "mobile-open" : ""}`}>
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">IMPACT INSPECTOR</span>
                <h2>Selected function</h2>
              </div>
              <button className="panel-close" onClick={() => setMobilePanel(null)}>
                <X size={16} />
              </button>
            </div>

            {selectedNode ? (
              <div className="impact-content">
                <div className="selected-function">
                  <div className="selected-symbol">
                    <CircleDot size={19} />
                  </div>
                  <div>
                    <strong>{selectedNode.name}</strong>
                    <span>{selectedNode.file}:{selectedNode.line}</span>
                  </div>
                </div>

                <div className="simulator-control">
                  <div className="section-title">
                    <span>Simulate change</span>
                    <span className="simulator-badge">Cypher</span>
                  </div>
                  <select
                    aria-label="Change type"
                    value={changeType}
                    onChange={(event) => setChangeType(event.target.value as ChangeType)}
                  >
                    {changeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <p>Deterministic upstream traversal from the persisted graph.</p>
                </div>

                {simulationQuery.isLoading && (
                  <div className="inline-state">
                    <Loader2 className="spin" size={14} /> Traversing Neo4j relationshipsâ€¦
                  </div>
                )}

                {simulationQuery.error && (
                  <div className="inline-state error-state">
                    <CircleDot size={14} /> {simulationQuery.error.message}
                    <button onClick={() => void simulationQuery.refetch()}>Retry</button>
                  </div>
                )}

                {simulationResult && (
                  <>
                    <div className="impact-number">
                      <strong>{totals.functions}</strong>
                      <span>all affected upstream functions</span>
                      <div className="impact-bar">
                        <i
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(8, (totals.functions / Math.max(graph.stats.functions, 1)) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="impact-metrics">
                      <div>
                        <strong>{totals.files}</strong>
                        <span>files</span>
                      </div>
                      <div>
                        <strong>{totals.classes}</strong>
                        <span>classes</span>
                      </div>
                      <div>
                        <strong>{totals.apis}</strong>
                        <span>APIs</span>
                      </div>
                      <div>
                        <strong>{totals.tests}</strong>
                        <span>tests</span>
                      </div>
                    </div>

                    <div className="impact-section">
                      <div className="section-title">
                        <span>Change impact</span>
                        <span className="warning-pill">
                          <Activity size={12} /> {totals.functions ? "review" : "clear"}
                        </span>
                      </div>
                      <p>{simulationResult.deterministicSummary}</p>
                    </div>

                    <ImpactDetails result={simulationResult} onFocus={selectNode} />

                    <div className="ai-card">
                      <div className="ai-card-title">
                        <span className="ai-spark">
                          <Sparkles size={14} />
                        </span>
                        <span>Gemini review</span>
                        <span className="ai-label">
                          {explanationQuery.data?.provider === "gemini" ? "LIVE" : "READY"}
                        </span>
                      </div>
                      {explanationQuery.isLoading ? (
                        <div className="ai-loading">
                          <Loader2 className="spin" size={15} /> writing a risk summaryâ€¦
                        </div>
                      ) : (
                        <p>{explanationQuery.data?.text || "Gemini will explain only the deterministic graph facts above."}</p>
                      )}
                      <div className="ai-card-foot">
                        <span>grounded in deterministic graph results</span>
                        <Sparkles size={12} />
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="inspector-empty">
                <div className="empty-orbit">
                  <CircleDot size={25} />
                </div>
                <strong>Pick a function</strong>
                <p>
                  Click any node or choose a function from the index to simulate a change and inspect direct, transitive, test, and API impact.
                </p>
                <div className="empty-shortcut">
                  <kbd>âŒ˜</kbd>
                  <span>search from the function index</span>
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* Footer */}
      <footer className="app-footer">
        <span>Built for safer refactors.</span>
        <span>TS / JS today <i /> language-agnostic tomorrow</span>
        <span className="footer-right">
          Gemini explains deterministic results <Sparkles size={13} />
        </span>
      </footer>
    </main>
  );
}

