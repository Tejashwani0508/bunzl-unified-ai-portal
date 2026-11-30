export default function Help() {
  return (
    <>
      <section className="welcome"><span className="eyebrow">WE'RE HERE TO HELP</span><h1>Help &amp; Support</h1><p>Learn how to get started with the Unified AI Portal.</p></section>
      <div className="help-grid dashboard-section">
        <section className="workspace-card help-card"><h2>Portal overview</h2><p>The portal brings your assigned AI applications together in one place. Each application has a simulated workspace for this demo.</p></section>
        <section className="workspace-card help-card"><h2>Access AI applications</h2><p>From Home, select an application and enter a request in its workspace. Select Exit session and return to the portal tab.</p></section>
        <section className="workspace-card help-card"><h2>Token allocation</h2><p>Your demo allocation is 1,000,000 tokens. Each valid request uses 2,500 tokens, and requests are blocked when fewer than 2,500 remain.</p></section>
        <section className="workspace-card help-card"><h2>Monitor usage</h2><p>Visit Usage to view your remaining quota, application breakdown, and recent requests. The dashboard also shows your current totals.</p></section>
      </div>
      <section className="workspace-card faq-card">
        <h2>Frequently asked questions</h2>
        <details><summary>Are the AI responses real?</summary><p>No. Responses are simulated and no AI service is contacted.</p></details>
        <details><summary>Where is my demo data stored?</summary><p>Token usage, recent requests, and preferences are stored in this browser's localStorage. Avoid entering sensitive information.</p></details>
      </section>
      <div className="dashboard-note"><span className="footer-dot" /> Demo environment only. Employee details and responses are simulated; no real authentication or notifications are enabled.</div>
    </>
  )
}
