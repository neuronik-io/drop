<p align="center">
  <a href="https://drop.neuronik.io">
    <img src="https://drop.neuronik.io/og.png" alt="drop — your AI writes the page, drop gives it a link" width="640">
  </a>
</p>

<h1 align="center">drop</h1>

<p align="center">
  <strong>Publish web pages straight from your AI assistant — and share them with a link.</strong><br>
  <a href="https://drop.neuronik.io">drop.neuronik.io</a> · MCP-native · works with Claude, Cursor &amp; any MCP client
</p>

---

Your AI assistant writes great HTML — reports, dashboards, prototypes, docs. **drop** is a remote [MCP](https://modelcontextprotocol.io) server that publishes it as a real, hosted web page the moment you say *"drop this"*. No copy-paste, no hosting setup, no redeploys on edits.

This repo is drop's public home: setup instructions, the [`drop-upload`](#drop-upload-cli) CLI source, and the [issue tracker](https://github.com/neuronik-io/drop/issues) for feedback and bug reports. (The drop cloud service itself is not open source.)

## Quick start

1. **Sign in** at [drop.neuronik.io](https://drop.neuronik.io) — Google or email magic link. You get a workspace; teammates on the same email domain share one.
2. **Connect your assistant** to the MCP server:

   ```
   https://drop.neuronik.io/mcp
   ```

   <details><summary><strong>Claude Code</strong></summary>

   ```sh
   claude mcp add --transport http drop https://drop.neuronik.io/mcp
   ```

   Then run `/mcp`, select **drop**, and complete the browser sign-in.
   </details>

   <details><summary><strong>Claude Desktop / Claude.ai</strong></summary>

   Settings → **Connectors** → **Add custom connector** → paste the URL → **Connect** → sign in with Google.
   </details>

   <details><summary><strong>Cursor</strong></summary>

   Settings → **MCP** → **Add new MCP server**, or use:

   ```json
   {
     "mcpServers": {
       "drop": { "command": "npx", "args": ["mcp-remote", "https://drop.neuronik.io/mcp"] }
     }
   }
   ```
   </details>

   <details><summary><strong>Any other MCP client</strong></summary>

   Native remote MCP: use the URL directly (streamable HTTP, OAuth). Otherwise: `npx mcp-remote https://drop.neuronik.io/mcp`.
   </details>

3. **Say "drop this"** — your assistant publishes the page and hands you back a URL.

## What your assistant can do

| Tool | What it does |
|---|---|
| `publish_page` | Publish a full HTML page, get a shareable URL |
| `update_page` | Edit a page in place — same URL, refreshed preview |
| `list_pages` | List the workspace's pages |
| `get_page` | Fetch a page's HTML + metadata before editing |
| `delete_page` | Delete a page |

Pages can be **public** (anyone with the link, with proper Open Graph previews on Discord/Slack/WhatsApp/X) or **private** (signed-in workspace members only, encrypted at rest).

## drop-upload CLI

A remote MCP server can't read files on your machine. [`@neuronik/drop-upload`](https://www.npmjs.com/package/@neuronik/drop-upload) ([source](./cli)) is the tiny local helper that bridges the gap — upload a screenshot, PDF or any file and get back an HTTPS URL your assistant can embed in a page:

```sh
npx @neuronik/drop-upload@latest ./screenshot.png
npx @neuronik/drop-upload@latest --clipboard   # macOS: whatever image is on the clipboard
```

One-time setup: generate an upload token in drop under **Connect assistant**, then `npx @neuronik/drop-upload@latest login --token <token>`. Full docs in [cli/README.md](./cli/README.md).

## Feedback

Found a bug, want a feature, or built something cool with drop? [Open an issue](https://github.com/neuronik-io/drop/issues) — we read everything.

## License

The contents of this repository (CLI + docs) are [MIT](./LICENSE). The drop cloud service is © [Neuronik](https://neuronik.io).
