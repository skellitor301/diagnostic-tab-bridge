# Diagnostic Tab Bridge privacy policy

Effective December 14, 2026 · Version 2.0.1

This policy covers the Chrome extension, Windows native host and included example client. Applications that use the bridge and websites you visit have their own data practices.

## What happens during a check?

A Windows application supplies a candidate address. The example client converts the site and address into one-time SHA-256 digests. The extension requests matching tab information from Chrome for an approved site and compares addresses locally. This can include current and pending URLs, paths, parameters, fragments and tab or window metadata. The legacy adapter checks both of its supported sites. Private windows are excluded.

The requesting application receives a status or legacy match flags. It does not receive a list of tabs, their titles, cookies or page contents. A process can infer whether a particular page is open by checking it. **Any process under your Windows account can make requests.** There is no per-application identity check.

The bridge does not access browser history, inject page scripts or send analytics to its maintainers. The maintainers do not receive, sell or use browsing activity for advertising, profiling or AI training.

## When data leaves the device

Ordinary checks do not contact VirusTotal. If a local application asks the bridge to open an approved missing link, the extension looks up an existing report over HTTPS using your VirusTotal API key. An app can trigger this lookup without a second prompt after approval.

- **Domain mode** sends the hostname. A hostname can itself identify an organization or private service.
- **Full URL mode** sends the entire normalized address encoded as reversible Base64. The path may identify a private document or conversation. This setting requires separate approval for each link. Never use it for sensitive destinations.
- VirusTotal receives your API key, IP address and normal network metadata. The bridge requests existing reports only. It does not submit files, initiate scans or request rescans. See the [VirusTotal privacy policy](https://docs.virustotal.com/docs/privacy-policy) for its practices.
- If Chrome opens a tab, the destination and any redirects receive a normal browser visit, potentially including your signed-in session. Chrome may keep history under your browser settings. Other applications, including legacy clients, may open links independently.

## What stays on your computer

| Data | Location and lifetime |
| --- | --- |
| Approved sites, exact links and lookup mode | Chrome extension local storage, in readable form, until removed or the extension is uninstalled. The extension does not use Chrome sync storage. |
| API key and lookup timestamps | Chrome session storage. Forget key removes the key. The request budget keeps timestamps for the session, filtering out entries older than a day on the next reservation. Restart Chrome to end the session. |
| Matching data and recent opens | The worker processes candidate addresses in memory. A three-second duplicate guard retains recent links until the next cleanup on an opening request or worker shutdown. |
| Request and reply files | Under the current user's local app data in DiagnosticTabBridge/v2 or the legacy TCGDiagnosticTabs directory. These contain random identifiers, digests and statuses. The included client attempts cleanup after each request. Crashes or other clients may leave files behind. Digests can be guessed for predictable addresses. |
| Native host registration | The installer stores a host executable, configuration and build receipt in TCGDiagnosticTabs and registers the host under the current Windows user. They persist until removal. |

The example command line can leave URLs in shell history. Avoid entering private links there. Local storage and temporary files are accessible to software with sufficient access to your account.

## Your controls

Start with check-only access. The extension asks for site permissions when you approve a site. A grant covers that scheme and hostname across ports. Granting an exact link permission also lets local apps request its opening. To change a link's lookup mode, approve it again with the desired choice.

Use Remove beside a link to stop automatic opening. Removing a site also removes its approved links. Use Forget key to stop future reputation requests using that key. Review Chrome's extension site controls to revoke any remaining permission, including VirusTotal access. Revocation cannot recall data already sent.

To uninstall, remove the extension in Chrome, then run Remove-Tab-Check.cmd. Close clients before checking the two application data folders for leftover files. Delete only files you recognize as bridge data. Uninstalling does not erase browser history, shell history or records held by other services.

## Questions and updates

The Diagnostic Tab Bridge maintainers publish changes in this repository with a revised effective date. For general privacy questions, open a GitHub issue in the project repository. Issues are public. Never post private addresses, screenshots of open tabs, API keys or diagnostic logs. Use the repository's private vulnerability reporting option when available for security concerns.
