# Diagnostic Tab Bridge

A Chrome extension and Windows native messaging host that lets local applications check whether a web page is open. Applications can also request a background tab for an approved link after a VirusTotal reputation check.

[Setup](Setup.txt) · [Privacy policy](PRIVACY.md) · [Security](SECURITY.md) · [Integration protocol](PROTOCOL.md) · [Testing](TESTING.md) · [MIT license](LICENSE)

**2.0.1 source preview.** See [Setup.txt](Setup.txt) for installation and upgrade steps. Chrome must be running with the extension enabled in one regular profile. No game installation is required.

## AI transparency

OpenAI's ChatGPT assisted with the design and generated substantial portions of the Chrome extension, Windows native host, installer, example client, tests and documentation. Project requirements and user feedback guided the development. The bridge itself uses local URL matching and VirusTotal reputation reports. It does not call an AI model or send browsing data to OpenAI for analysis.

Automated tests simulate Chrome and VirusTotal. Live Windows installation, Chrome integration and real reputation lookups remain unverified for this release. No independent security audit has been performed as part of this release. Review the source and permissions before installation.

## Getting started

1. Download the repository ZIP from **Code → Download ZIP** and extract it to a permanent folder. Windows needs PowerShell and the .NET Framework C# compiler. Node.js is only needed for the example client and tests.
2. Review the scripts, then run `Install-Tab-Check.cmd` as your normal Windows user. This builds and registers the native host for your account.
3. Open `chrome://extensions`, enable Developer mode, select **Load unpacked** and choose the **Extension** directory. For upgrades use [the upgrade instructions](Setup.txt).
4. Click the extension icon and run `Check-Tab-Connection.cmd`. Approve a site for checks. No API key is needed for this step.
5. For optional automatic opening, read [the opening policy](#opening-policy) and approve a specific link. Enter a VirusTotal key only in the extension settings.

**Shared computer warning.** Any process under your Windows account can query approved sites and request approved links. Use check-only access if you do not want applications opening tabs.

## Try it

Run Check-Tab-Connection.cmd first. Click the extension icon and approve the site you want to test. The included client needs Node.js 22 or later and no additional packages. Other languages can use [the file protocol](PROTOCOL.md).

```sh
node client.cjs check "https://example.org/"
node client.cjs check "https://example.org/dashboard" page
node client.cjs ensure "https://example.org/"
```

An exact check compares the normalized URL, including query and fragment. Page mode ignores the query and fragment and still compares protocol, port, hostname and path. An ensure request only accepts exact mode. The example site needs explicit approval and an eligible report before opening.

```js
const {request} = require('./client.cjs');
async function showDashboard() {
  const status = await request('https://example.org/', {action:'ensure'});
  if (status === 'open' || status === 'opened') return;
  console.warn('Dashboard status', status);
}
```

Treat every failure as a reason to leave the tab closed. Never fall back to a shell command or launch a URL on a timeout. Applications that open links themselves bypass the bridge's navigation controls.

## Permissions and data

- The installation starts with no website approvals. Grant access to each scheme and hostname in the options page. Checks cover all ports on that host. Removing the site also removes its automatic opening permissions.
- Any process running under the same Windows account can ask about approved sites or request an approved link. There is no per-application authentication. Use one profile on a trusted account. Do not use this to make authorization decisions.
- The extension compares candidate URLs locally and returns status codes. It excludes private windows. There are no content scripts, page reads, history searches, arbitrary command handlers or localhost servers.
- The HTTP and HTTPS permissions are optional. Chrome host access is broader than the URL checks used here. Check-only mode does not call a reputation service. No check-only result is a safety verdict.
- The site list and exact links approved for opening are stored in plain text in Chrome local extension storage. The Windows exchange uses one-time digests. These reduce accidental disclosure but can be guessed for predictable URLs. Command-line arguments can appear in shell history. Use the programmatic client with private addresses.
- The VirusTotal key lives in Chrome session storage. Use Forget key to clear it. Enter it again after restarting Chrome or reloading the extension. The client and Windows host never receive the key.

## Opening policy

Only enable opening for trusted, non-sensitive destinations. Never approve a URL that signs in, grants access, downloads a file or performs an action. The extension accepts HTTPS on the standard port, exact approved URLs only. It rejects credentials, query strings, fragments, IP literals, single-label hosts, several private suffixes, punycode and common executable or archive path endings. These are conservative text checks. They do not resolve DNS, detect every download or prevent redirection to an internal network.

For a missing approved link, the bridge requires an existing VirusTotal report. The default sends only the hostname to the [domain report endpoint](https://docs.virustotal.com/reference/domain-info). This cannot assess the destination path. The full URL option sends the entire public link as reversible Base64 to the [URL report endpoint](https://docs.virustotal.com/reference/url-info). Enable it separately for each public link. Neither mode submits new scans. Requests disclose your IP and API account to VirusTotal.

The bridge requires a report no older than seven days, at least one harmless verdict and zero suspicious or malicious verdicts. Missing, malformed, unknown or stale reports, missing keys, quota errors and service failures leave the tab closed. Full URL mode also rejects a differing reported final URL. The bridge limits requests to four per minute and 500 per day within a Chrome session. Provider limits may also apply across sessions and applications. See [VirusTotal API terms](https://docs.virustotal.com/reference/public-vs-premium-api). The public API excludes commercial products and services.

An allowed result cannot guarantee safety or prevent remote code execution. Reports may be outdated. A compromised site, DNS change, browser vulnerability or later redirect remains possible. Keep Chrome and its built-in protections updated. Leave opening disabled for sensitive workflows.

## Compatibility

The Windows registration name and extension ID remain unchanged for upgrades from TCG Chrome Tab Check 1.0.1. The legacy adapter is separate from general URL matching. It requires both original site permissions and returns two match flags. TCG v0.1.25 decides whether to open its own links, so those actions do not use the new VirusTotal gate. To avoid those automatic actions, disable both Open options in the game.

## Verification

Run `node test.cjs` for simulated Chrome, reputation, legacy and concurrent client tests. The tests use mock data and a temporary directory. No live sites or keys are required.

On Windows, confirm the connection check passes. Check an approved URL with its tab open and closed. Try ensure without a key, then with an eligible public link and a valid key. Repeat while the tab is open and verify that only one tab exists. Remove approval and confirm the next check returns denied. Test the legacy adapter separately if used.


## Help and removal

If the connection test fails, check that Chrome is running, the extension is enabled in one profile and the native host is installed. Reload the extension and click its icon. Use [the status table](PROTOCOL.md) for application errors. A successful connection test only verifies messaging.

To uninstall, remove the extension in Chrome, then run `Remove-Tab-Check.cmd`. See [data retention](PRIVACY.md) for possible leftovers.

Read [the changelog](CHANGELOG.md) or [contributing guide](CONTRIBUTING.md). Use GitHub Issues for general support and [the security policy](SECURITY.md) for sensitive reports.

## License

The [MIT license](LICENSE) covers the project code. VirusTotal's service terms apply separately. This is an independent project. Chrome, VirusTotal and other product names belong to their respective owners.
