import React, { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  FileCode,
  FolderGit2,
  Github,
  Menu,
  Play,
  X,
  Zap,
} from "lucide-react";
import PlugConnectedIcon from "@/components/ui/plug-connected-icon";

const faqs = [
  {
    question: "How is BlastRadius different from searching with grep or IDE 'Find Usages'?",
    answer:
      "Text grep and standard IDE search rely on string matching or single-file lexical analysis, so they miss re-exported modules, aliased imports, and transitive callers. BlastRadius builds an Abstract Syntax Tree (AST) and models callers, callees, classes, and HTTP route handlers as a directed graph in Neo4j.",
  },
  {
    question: "Does BlastRadius require running my code or executing test suites?",
    answer:
      "No. BlastRadius performs static AST analysis on TypeScript and JavaScript files without compiling, installing dependencies, or executing your code.",
  },
  {
    question: "How does Gemini assist without inventing dependencies?",
    answer:
      "Gemini never guesses codebase relationships. The deterministic graph engine computes the call chains and affected endpoints first, and Gemini summarizes only those verified graph facts.",
  },
  {
    question: "Can I analyze private repositories or local source folders?",
    answer:
      "Yes. You can paste a public GitHub repository URL, configure a GitHub personal access token for private repositories, or upload a local folder directly in the browser.",
  },
  {
    question: "What kinds of breaking changes can I simulate?",
    answer:
      "You can simulate five change types: modifying implementation, altering parameter signatures, changing return types, renaming symbols, or removing a function.",
  },
  {
    question: "Can BlastRadius be integrated into CI/CD for pull request checks?",
    answer:
      "Yes. BlastRadius exposes tRPC endpoints for repository analysis and change simulation so automated checks can evaluate upstream impact before merging.",
  },
];

const navLinks = [
  { href: "#problem", label: "Problem" },
  { href: "#solution", label: "Solution" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#features", label: "Features" },
  { href: "#faq", label: "FAQ" },
];

export default function LandingPage() {
  const [, setLocation] = useLocation();
  const [repoInput, setRepoInput] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("projectId") || params.has("repo")) {
      setLocation(`/app${window.location.search}`);
    }
  }, [setLocation]);

  const handleLaunch = (repo?: string) => {
    setMobileMenuOpen(false);
    if (repo && repo.trim()) {
      setLocation(`/app?repo=${encodeURIComponent(repo.trim())}`);
    } else {
      setLocation("/app");
    }
  };

  const handleCtaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLaunch(repoInput || "expressjs/express");
  };

  return (
    <div className="landing-root">
      <div className="landing-frame">
        {/* Floating Pill Navbar */}
        <div className="landing-nav-wrapper">
          <header className="landing-nav">
            <Link href="/" className="landing-brand" onClick={() => setMobileMenuOpen(false)}>
              <div className="brand-mark">
                <Zap size={16} fill="currentColor" />
              </div>
              <div className="landing-brand-name">
                blast<span>radius</span>
              </div>
            </Link>

            <nav aria-label="Primary navigation">
              <ul className="landing-links">
                {navLinks.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="landing-link">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="landing-nav-action">
              <a
                href="https://github.com/Shubhamm-02/BlastRadius"
                target="_blank"
                rel="noreferrer"
                className="nav-star-pill"
              >
                <Github size={14} />
                <span>Star</span>
              </a>
              <button onClick={() => handleLaunch()} className="landing-cta-pill">
                Launch App
              </button>
              <button
                type="button"
                className="nav-mobile-toggle"
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((open) => !open)}
              >
                {mobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
              </button>
            </div>
          </header>

          {mobileMenuOpen && (
            <div className="landing-mobile-menu" role="dialog" aria-label="Mobile navigation">
              <ul className="landing-mobile-links">
                {navLinks.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} onClick={() => setMobileMenuOpen(false)}>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="landing-mobile-actions">
                <a
                  href="https://github.com/Shubhamm-02/BlastRadius"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary-pill"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Github size={14} /> GitHub Star
                </a>
                <button
                  type="button"
                  onClick={() => handleLaunch()}
                  className="btn-primary-pill"
                >
                  Launch App
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Hero Section */}
        <section className="landing-hero">
          <h1>
            Know What Breaks <span className="hero-accent-word">Before</span> You Ship.
          </h1>

          <p className="landing-hero-desc">
            Map your repository into a living call graph. Pinpoint direct and transitive blast radius, detect broken API contracts, and verify every refactor with deterministic graph traversal and Gemini explanations.
          </p>

          <div className="landing-hero-actions">
            <button onClick={() => handleLaunch()} className="btn-primary-pill">
              Launch Workbench
            </button>
            <button
              onClick={() => handleLaunch("expressjs/express")}
              className="btn-secondary-pill"
            >
              <Play size={14} className="hero-play-icon" fill="currentColor" />
              Explore Express.js Demo
            </button>
          </div>

          <div className="hero-micro-note">
            <span>Works with public GitHub repositories and local folders without requiring signup.</span>
          </div>

          {/* Product Preview */}
          <div className="hero-visual-container">
            <div className="hero-visual-stage" aria-label="BlastRadius product interface preview">
              <div className="preview-window-bar">
                <div className="preview-window-left">
                  <span className="preview-window-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="preview-file-crumb">
                    <FileCode size={13} />
                    <span>auth-service</span>
                    <ChevronRight size={12} />
                    <strong>lib/auth/session.ts</strong>
                  </span>
                </div>
                <div className="preview-window-meta">
                  <span>Simulation: Change parameter signature</span>
                </div>
              </div>

              <div className="preview-workspace-grid">
                {/* Pane 1: Source File, Target Function & Callers */}
                <div className="preview-pane preview-source-pane">
                  <div className="preview-pane-head">
                    <span>Source &amp; Callers</span>
                    <span className="preview-pane-sub">line 42</span>
                  </div>

                  <div className="preview-code-viewer">
                    <div className="preview-code-line">
                      <span className="line-num">40</span>
                      <code>interface SessionCtx &#123; userId: string &#125;</code>
                    </div>
                    <div className="preview-code-line">
                      <span className="line-num">41</span>
                      <code className="code-comment">// Verify bearer token before checkout</code>
                    </div>
                    <div className="preview-code-line is-target">
                      <span className="line-num">42</span>
                      <code>
                        export function <strong>validateSessionToken</strong>(tok: string)
                      </code>
                    </div>
                    <div className="preview-code-line">
                      <span className="line-num">43</span>
                      <code>&nbsp;&nbsp;return verifyJwtSignature(tok);</code>
                    </div>
                  </div>

                  <div className="preview-caller-groups">
                    <div className="preview-group-label">Direct callers</div>
                    <div className="preview-caller-row">
                      <span className="caller-fn">handleCheckout()</span>
                      <span className="caller-loc">routes/checkout.ts:18</span>
                    </div>
                    <div className="preview-caller-row">
                      <span className="caller-fn">verifyBillingAuth()</span>
                      <span className="caller-loc">services/billing.ts:54</span>
                    </div>

                    <div className="preview-group-label" style={{ marginTop: "8px" }}>
                      Transitive callers
                    </div>
                    <div className="preview-caller-row">
                      <span className="caller-fn">requireAuthGuard()</span>
                      <span className="caller-loc">middleware/auth.ts:11</span>
                    </div>
                  </div>
                </div>

                {/* Pane 2: Dependency Graph Visualization */}
                <div className="preview-pane preview-graph-pane">
                  <div className="preview-pane-head">
                    <span className="inline-flex items-center gap-1.5">
                      <PlugConnectedIcon size={14} color="#D97706" />
                      Dependency Graph
                    </span>
                    <span className="preview-pane-sub">CALLS traversal</span>
                  </div>

                  <div className="preview-graph-surface">
                    <svg
                      viewBox="0 0 380 236"
                      className="preview-graph-svg"
                      role="img"
                      aria-label="Call graph from API endpoints through direct callers to validateSessionToken"
                    >
                      <defs>
                        <marker id="lp-arrow-1" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                          <path d="M 0 0.5 L 5.5 3 L 0 5.5 Z" fill="#64748B" />
                        </marker>
                        <marker id="lp-arrow-2" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                          <path d="M 0 0.5 L 5.5 3 L 0 5.5 Z" fill="#D97706" />
                        </marker>
                      </defs>

                      <text x="12" y="18" className="svg-tier-label">Transitive</text>
                      <text x="190" y="18" textAnchor="middle" className="svg-tier-label">Direct Callers</text>
                      <text x="368" y="18" textAnchor="end" className="svg-tier-label">Target</text>

                      {/* Edges */}
                      <path d="M 108 58 C 126 58, 126 78, 142 78" className="svg-edge-muted" markerEnd="url(#lp-arrow-1)" />
                      <path d="M 108 118 C 126 118, 126 84, 142 84" className="svg-edge-muted" markerEnd="url(#lp-arrow-1)" />
                      <path d="M 108 124 C 126 124, 126 156, 142 156" className="svg-edge-muted" markerEnd="url(#lp-arrow-1)" />
                      <path d="M 108 184 C 126 184, 126 164, 142 164" className="svg-edge-muted" markerEnd="url(#lp-arrow-1)" />

                      <path d="M 238 80 C 254 80, 252 108, 266 108" className="svg-edge-amber" markerEnd="url(#lp-arrow-2)" />
                      <path d="M 238 160 C 254 160, 252 122, 266 122" className="svg-edge-amber" markerEnd="url(#lp-arrow-2)" />
                      <path d="M 318 138 L 318 172" className="svg-edge-muted" markerEnd="url(#lp-arrow-1)" />

                      {/* Column 1: Transitive */}
                      <g transform="translate(8, 38)">
                        <rect width="100" height="40" rx="8" className="svg-node-box" />
                        <text x="10" y="16" className="svg-node-kicker">API Route</text>
                        <text x="10" y="31" className="svg-node-name">/api/checkout</text>
                      </g>
                      <g transform="translate(8, 100)">
                        <rect width="100" height="40" rx="8" className="svg-node-box" />
                        <text x="10" y="16" className="svg-node-kicker">Middleware</text>
                        <text x="10" y="31" className="svg-node-name">requireAuthGuard</text>
                      </g>
                      <g transform="translate(8, 164)">
                        <rect width="100" height="40" rx="8" className="svg-node-box" />
                        <text x="10" y="16" className="svg-node-kicker">API Route</text>
                        <text x="10" y="31" className="svg-node-name">/api/webhooks</text>
                      </g>

                      {/* Column 2: Direct Callers */}
                      <g transform="translate(142, 60)">
                        <rect width="96" height="42" rx="8" className="svg-node-box svg-node-caller" />
                        <text x="10" y="16" className="svg-node-kicker">Caller</text>
                        <text x="10" y="32" className="svg-node-name">handleCheckout</text>
                      </g>
                      <g transform="translate(142, 140)">
                        <rect width="96" height="42" rx="8" className="svg-node-box svg-node-caller" />
                        <text x="10" y="16" className="svg-node-kicker">Caller</text>
                        <text x="10" y="32" className="svg-node-name">verifyBillingAuth</text>
                      </g>

                      {/* Column 3: Target & Downstream Callee */}
                      <g transform="translate(266, 92)">
                        <rect width="106" height="46" rx="9" className="svg-node-box svg-node-target" />
                        <text x="10" y="17" className="svg-node-kicker is-amber">Target</text>
                        <text x="10" y="34" className="svg-node-name">validateSession</text>
                      </g>
                      <g transform="translate(266, 174)">
                        <rect width="106" height="38" rx="8" className="svg-node-box" />
                        <text x="10" y="15" className="svg-node-kicker">Callee</text>
                        <text x="10" y="29" className="svg-node-name">verifyJwtSig</text>
                      </g>
                    </svg>
                  </div>
                </div>

                {/* Pane 3: Blast Radius Analysis Results & Risk Indicators */}
                <div className="preview-pane preview-results-pane">
                  <div className="preview-pane-head">
                    <span>Impact Summary</span>
                    <span className="preview-pane-sub">Deterministic</span>
                  </div>

                  <div className="preview-target-summary">
                    <strong>validateSessionToken()</strong>
                    <span>Traces upstream callers, exposed routes, and connected test files.</span>
                  </div>

                  <div className="preview-risk-indicators">
                    <div className="risk-indicator-row">
                      <span>Exposed APIs</span>
                      <span className="risk-value">/api/checkout, /api/webhooks</span>
                    </div>
                    <div className="risk-indicator-row">
                      <span>Connected Tests</span>
                      <span className="risk-value">session.test.ts</span>
                    </div>
                    <div className="risk-indicator-row">
                      <span>Mutation Risk</span>
                      <span className="risk-value is-amber">Parameter signature break</span>
                    </div>
                  </div>

                  <div className="impact-ai-bubble">
                    <span>Gemini Risk Review</span>
                    Changing the parameter signature of <code>validateSessionToken</code> affects callers in <code>routes/checkout.ts</code> and <code>services/billing.ts</code>, reaching <code>/api/checkout</code> and <code>/api/webhooks</code>.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problem Section (Hairline Editorial Rows) */}
        <section id="problem" className="problem-section">
          <div className="section-header-center">
            <h2>Why Refactoring Keeps High-Performing Teams Anxious</h2>
            <p>
              Modern codebases are sprawling webs of dependencies where a small utility change ripples outward into unmonitored pathways.
            </p>
          </div>

          <div className="problem-list">
            <div className="problem-row">
              <h3>Silent Transitive Breakage</h3>
              <p>
                Local unit tests often pass because mocks isolate a single module, while downstream callers several hops away break at runtime when a signature or return contract shifts.
              </p>
            </div>

            <div className="problem-row">
              <h3>The Manual Grep Trap</h3>
              <p>
                Searching strings across a repository wastes hours and misses dynamic calls, aliased imports, and re-exported symbols across packages.
              </p>
            </div>

            <div className="problem-row">
              <h3>Pull Request Review Blindspots</h3>
              <p>
                Pull request diffs show which lines changed, but never reveal which upstream routes, database operations, or tests depend on those functions.
              </p>
            </div>
          </div>
        </section>

        {/* Solution Comparison Section */}
        <section id="solution" className="solution-section">
          <div className="section-header-center">
            <h2>Deterministic Math Over Hallucinated Guesswork</h2>
            <p>
              BlastRadius parses your AST into a directed graph, traverses dependencies deterministically, and passes verified graph facts to Gemini for explanation.
            </p>
          </div>

          <div className="comparison-box">
            <div className="comparison-col bad">
              <h3>Grep &amp; Manual Tracing</h3>
              <p>
                Relying on fragile mocks, text search, and hoping regression suites catch breaking changes before deployment.
              </p>
              <ul className="comparison-list">
                <li>
                  <AlertTriangle size={15} className="comparison-icon-muted" />
                  <span>Misses indirect calls across multiple package boundaries</span>
                </li>
                <li>
                  <AlertTriangle size={15} className="comparison-icon-muted" />
                  <span>Provides no visibility into affected HTTP endpoints</span>
                </li>
                <li>
                  <AlertTriangle size={15} className="comparison-icon-muted" />
                  <span>Requires manual call-stack tracing during code reviews</span>
                </li>
                <li>
                  <AlertTriangle size={15} className="comparison-icon-muted" />
                  <span>Increases risk of unexpected regressions after release</span>
                </li>
              </ul>
            </div>

            <div className="comparison-col good">
              <h3>Living Graph Intelligence</h3>
              <p>
                Full syntactic graph traversal combined with instant impact simulation and grounded explanations.
              </p>
              <ul className="comparison-list">
                <li>
                  <Check size={15} className="comparison-icon-accent" />
                  <span>Deterministic AST call graph traversal via Neo4j and in-memory fallback</span>
                </li>
                <li>
                  <Check size={15} className="comparison-icon-accent" />
                  <span>Identifies affected files, classes, APIs, database ops, and tests</span>
                </li>
                <li>
                  <Check size={15} className="comparison-icon-accent" />
                  <span>Simulates five change types before editing a single line of code</span>
                </li>
                <li>
                  <Check size={15} className="comparison-icon-accent" />
                  <span>Generates grounded Gemini risk summaries from computed graph facts</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* How It Works Section (Sequential Layer-Lift Pipeline) */}
        <section id="how-it-works" className="how-section">
          <div className="section-header-center">
            <h2>How BlastRadius Empowers Your Workflow</h2>
            <p>
              Go from source files to complete dependency visibility in four sequential stages.
            </p>
          </div>

          <div className="pipeline-grid">
            <div className="pipeline-card">
              <h4>Ingest Repository</h4>
              <p>
                Provide any public GitHub repository URL or upload a local folder containing TypeScript and JavaScript files.
              </p>
            </div>

            <div className="pipeline-card">
              <h4>AST Graph Extraction</h4>
              <p>
                The parser maps declarations, classes, imports, routes, tests, and call expressions into a directed graph.
              </p>
            </div>

            <div className="pipeline-card">
              <h4>Simulate Change</h4>
              <p>
                Select any function and choose a change type such as parameter edits, return type shifts, or removal to compute upstream impact.
              </p>
            </div>

            <div className="pipeline-card">
              <h4>Gemini Review</h4>
              <p>
                Review affected downstream APIs, connected test suites, and safe refactoring guidance grounded in the graph data.
              </p>
            </div>
          </div>
        </section>

        {/* Core Capabilities 2x2 Hairline Grid */}
        <section id="features" className="features-section">
          <div className="section-header-center">
            <h2>Built for Deep Codebase Understanding</h2>
            <p>
              Everything you need to inspect, trace, and refactor interconnected TypeScript and JavaScript systems.
            </p>
          </div>

          <div className="features-2x2-grid">
            <div className="feature-cell">
              <h3>Go deeper than text search into actual code structure</h3>
              <p>
                Our AST parser resolves functions, arrow callbacks, class methods, and import aliases across your entire repository tree.
              </p>
              <div className="feature-detail-box">
                <div className="feature-detail-row">
                  <strong>createAppServer()</strong>
                  <span>server.ts:18</span>
                </div>
                <div className="feature-detail-row">
                  <strong>handleAuthentication()</strong>
                  <span>auth.ts:54</span>
                </div>
              </div>
            </div>

            <div className="feature-cell">
              <h3>Deterministic upstream traversal across call chains</h3>
              <p>
                Compute direct callers, direct callees, and multi-hop transitive callers, then explore the call network in an interactive 3D graph.
              </p>
              <div className="feature-detail-box">
                <div className="feature-traversal-box">
                  <span>Direct Callers</span>
                  <ChevronRight size={14} className="feature-chevron" />
                  <span>Transitive Callers</span>
                  <ChevronRight size={14} className="feature-chevron" />
                  <span>HTTP Routes</span>
                </div>
              </div>
            </div>

            <div className="feature-cell">
              <h3>Simulate signature mutations before editing code</h3>
              <p>
                Evaluate parameter changes, return type shifts, implementation edits, symbol renames, or removals without modifying your Git working tree.
              </p>
              <div className="feature-detail-box">
                <div className="feature-detail-row">
                  <strong>Change parameters</strong>
                  <span>Evaluates signature &amp; call-site compatibility</span>
                </div>
              </div>
            </div>

            <div className="feature-cell">
              <h3>Grounded risk assessment with zero invented edges</h3>
              <p>
                Gemini summarizes verified graph metrics and call paths into concise, actionable review notes for developers and pull request reviewers.
              </p>
              <div className="feature-detail-box">
                <div className="feature-ai-quote">
                  Summary derived strictly from computed callers, exposed APIs, database operations, and TESTED_BY links.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section (Clean Hairline Accordion) */}
        <section id="faq" className="faq-section">
          <div className="section-header-center">
            <h2>Frequently Asked Questions</h2>
            <p>
              Common questions about AST parsing, language support, privacy, and team workflows.
            </p>
          </div>

          <div className="faq-accordion-wrap">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className={`faq-item ${isOpen ? "is-open" : ""}`}>
                  <button
                    className="faq-trigger"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      size={18}
                      className={`faq-chevron ${isOpen ? "is-rotated" : ""}`}
                    />
                  </button>
                  {isOpen && <div className="faq-content">{faq.answer}</div>}
                </div>
              );
            })}
          </div>
        </section>

        {/* Call To Action (CTA) Section */}
        <section className="cta-section">
          <div className="cta-banner">
            <h2>Map Your Dependencies Before You Ship</h2>
            <p>
              Enter any public GitHub repository to build its dependency call graph and simulate change impact before merging.
            </p>

            <form onSubmit={handleCtaSubmit} className="cta-input-box">
              <FolderGit2 size={16} className="cta-input-icon" />
              <input
                type="text"
                placeholder="owner/repository or GitHub URL (e.g. expressjs/express)"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                aria-label="GitHub repository URL or slug"
              />
              <button type="submit">Analyze Repository</button>
            </form>

            <div className="cta-presets">
              <span>Try popular repositories:</span>
              <button
                type="button"
                className="cta-preset-tag"
                onClick={() => handleLaunch("expressjs/express")}
              >
                expressjs/express
              </button>
              <button
                type="button"
                className="cta-preset-tag"
                onClick={() => handleLaunch("trpc/trpc")}
              >
                trpc/trpc
              </button>
              <button
                type="button"
                className="cta-preset-tag"
                onClick={() => handleLaunch("colinhacks/zod")}
              >
                colinhacks/zod
              </button>
            </div>
          </div>
        </section>

        {/* Minimalist Footer */}
        <footer className="landing-footer">
          <div className="footer-brand-lockup">
            <div className="brand-mark" style={{ width: "26px", height: "26px", borderRadius: "7px" }}>
              <Zap size={13} fill="currentColor" />
            </div>
            <div>
              <div className="landing-brand-name" style={{ fontSize: "15px" }}>
                blast<span>radius</span>
              </div>
              <div className="footer-tagline">
                Dependency intelligence for safer refactors.
              </div>
            </div>
          </div>

          <ul className="footer-nav-links">
            <li><a href="#problem">Problem</a></li>
            <li><a href="#solution">Solution</a></li>
            <li><a href="#how-it-works">How It Works</a></li>
            <li><a href="#features">Features</a></li>
            <li><a href="#faq">FAQ</a></li>
            <li>
              <a
                href="https://github.com/Shubhamm-02/BlastRadius"
                target="_blank"
                rel="noreferrer"
              >
                GitHub Source
              </a>
            </li>
          </ul>
        </footer>
      </div>
    </div>
  );
}
