<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Desktop architecture
- Keep native camera processing in a separate Python worker controlled by Electron, not SSR; OS camera APIs cannot run in the hosted runtime.
- Keep models and media as asset pointers and materialize them for offline desktop packaging; native libraries require real local files.
- Keep original effect implementations separate from new effect modules; preserving their rendering prevents migration regressions.
- Use bounded JSON-line commands/status and latest-frame delivery for the worker bridge; preview backpressure must not block video processing.
- Build the offline Electron client from electron/entry.tsx, reusing the workspace without SSR; camera processing stays in the local Python worker.
- Package embedded Windows Python with Windows wheels and materialized asset pointers; desktop users should not need Python or network downloads.
- Validate renderer commands in Electron and bind its static server to loopback with same-origin checks; renderer input must never choose executables.
- Disable ASAR for desktop packaging; embedded Python, models, and native DLLs require real filesystem paths.
- Keep model inference in a single bounded background task at reduced tracking resolution; video delivery must not wait on slow tracking or accumulate stale frames.
- Gate Windows release ZIPs on importing the worker with the staged embedded Python and checking linked workspace CSS; static imports and hosted previews do not validate Windows DLLs.
- Treat DroidCam Video as an external OBS-plugin output, not a pyvirtualcam backend; selecting an unsupported backend cannot implement its kernel-driver protocol.

- Keep carousel navigation and presentation preferences in the shared workspace renderer; camera commands and native rendering remain independent of theme and card shape.
