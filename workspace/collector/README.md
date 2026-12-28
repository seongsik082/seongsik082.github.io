# Workspace PC collector (Windows)

Upload nothing automatically. The script reads selected project manifests and local Git metadata only; it does not execute project code, fetch remotes, read credentials, or inspect .env files.

## 1. Discover existing projects
Open PowerShell in the folder containing this script. Choose a folder containing projects (not the entire drive).

```powershell
.\Scan-WorkspaceProject.ps1 -DiscoverRoot "C:\Projects" -Depth 2
```

The discovery list is local and contains paths. Do not import or share that list.

## 2. Create a local report
```powershell
.\Scan-WorkspaceProject.ps1 -ProjectPath "C:\Projects\my-app" -Alias "My app" -Device "Home PC" -Account "Personal" -OutputPath ".\my-app-scan.json"
```

Use short aliases, not account email addresses or URLs. Account is a manually chosen label, not authentication. Do not save reports inside publicly synced repositories. The script refuses to overwrite existing report files. Stable local checkout IDs are derived using a random key stored in LocalAppData/PersonalWorkspaceCollector; keep that key on the same PC. Do not share it. Different machines or folder locations generate different IDs, so explicitly link them to the existing project if appropriate. An alternate -StateDirectory is useful for local tests.

## 3. Import or refresh
Open Workspace > Projects > PC project import. Select the generated JSON, inspect the preview and choose either a new or existing project. A previously linked checkout ID will automatically suggest and enforce the same existing project. Different checkout IDs can be linked to one project; their histories stay separate. On subsequent scans, use a new report filename and import again. Repeated identical reports are deduplicated. The app saves only allowlisted fields and preserves existing notes and methodology records.

The latest scan compares with the previous scan from the same checkout. Last commit date, tracked file status count, manifest/tools and declarations are observations, not test results or a quality/security audit. Untracked files are excluded. The scanner does not publish source paths, remote URLs, branch names, commit messages, source, credentials or environment values. It does not support all languages; unknown technologies may be absent.

## 4. Current storage and privacy
Imports are deliberately enabled only in local mode. Data is saved in this browser. This is not private authentication, not a cloud sync, and not a backup. Export a Workspace backup and store it safely. Before enabling database sync, decide which summaries are permitted to leave each machine. Company code, private repository details, and credentials must never enter a public repo or personal cloud without authorization.

## 5. Home setup (deferred)
- Run the discovery command on your home PC, choose projects and aliases.
- Configure Supabase DB and the existing OTP server for the personal Workspace.
- Explicitly design local-to-cloud migration, permitted summaries, and account/repository access; do not copy company source or automatically sync existing local data.
- Verify OTP, authorization, rate limiting, import policy, cross-device integrity and recovery before using cloud data.
## V3 local monitoring and review

Download **Scan-WorkspaceProject.ps1** and **Watch-WorkspaceProject.ps1** into the same local folder. Use a report directory outside any Git checkout. On the same PC, keep the same StateDirectory as before so its source ID remains stable.

```powershell
.\Watch-WorkspaceProject.ps1 -ProjectPath "C:\Projects\my-app" -Alias "My app" -Device "Home PC" -Account "Personal" -ReportDirectory "C:\WorkspaceReports" -IntervalSeconds 60
```

The foreground polling loop runs only while PowerShell is open, and stops on Ctrl+C. It creates a new local JSON summary on the first scan and whenever the collected metadata changes. It does not create an OS scheduled task, run project scripts, use the network, or push data to Workspace. Import the generated summary using Projects > PC development status > Scan refresh. V3 detects HEAD changes even on the same date using a keyed fingerprint and tracks status changes. Repeated edits of the same already-modified file may not change the status fingerprint; untracked files are excluded. No source text or raw Git IDs are exported. README, lockfile, CI and lint/typecheck/build/test declarations are evidence of configuration only, not proof of quality or execution.

The quality panel turns observations into proposed improvements. Use the AI review prompt with an approved tool that can read the local project, then record authorized results manually. There is no AI API integration or automatic code audit.
