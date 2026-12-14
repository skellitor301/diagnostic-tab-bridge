# Security policy

The current 2.x source preview is the maintenance target. Earlier standalone versions are superseded. The legacy adapter remains for compatibility.

## Reporting a vulnerability

Use **Security → Report a vulnerability** on GitHub if available. If private reporting is unavailable, open a public issue requesting a private contact method without describing the vulnerability. Do not include exploit steps, private URLs, credentials, environment dumps or personal information in a public issue. Revoke exposed credentials directly with the provider.

## Trust boundaries

- Use a trusted Windows account and one regular Chrome profile. Multiple profiles can race to answer the same request.
- The host registration identifies the extension. Local file requests do not authenticate applications. Other processes under the same account may probe approved destinations, consume quotas or interfere with replies.
- A check is not a security verdict. A recent favorable report cannot rule out malicious paths, redirects, compromised sites or browser vulnerabilities. Domain mode cannot assess individual paths. The bridge does not inspect DNS responses or downloaded content.
- Only approve public, read-only pages for automatic opening. Background tabs use your normal Chrome profile. Avoid action URLs, authentication links, private shares and administrative interfaces.
- Legacy clients open their own URLs. Their navigation does not pass through the bridge's reputation checks.
- Do not execute unreviewed installation scripts or accept a binary sent through an issue. This project distributes native host source for local compilation.

If unexpected tabs appear, disable the extension, close requesting applications and review your approvals. Forget the key and revoke it at VirusTotal if disclosure is suspected.
