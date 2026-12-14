# Verification guide

Use a separate Chrome profile with no private data and only one active bridge installation. Use trusted sample pages. Never visit a malicious site to test blocking.

1. Run `node test.cjs` and `node test-options.cjs`. These use synthetic data and simulated browser interfaces. No external API key is needed.
2. On Windows, follow [Setup.txt](Setup.txt). Check that the connection test passes with no site granted. It verifies messaging only.
3. Open the toolbar settings and the offline privacy page. Confirm empty lists on a clean install. Before approving the site, run `node client.cjs check "https://example.org/"` and expect `denied`.
4. Approve the site for checks alone. Close its tabs and expect `missing`. Open the exact address and expect `open`. Confirm an incognito-only match does not count.
5. Close the tab and request `node client.cjs ensure "https://example.org/"`. Expect `denied` until the exact URL is approved for opening. With approval and no key, expect `unavailable` and no tab.
6. Optionally use a personal key with a trusted public URL eligible for a recent report. Check that an approved result opens one background tab. Repeat after loading and expect `open`. An unavailable report must leave the tab closed.
7. Remove the site. Both lists should update and future checks should return `denied`. Forget the key. Restart Chrome and verify the session key is absent.
8. For legacy use, enable the two sites separately through the legacy control and verify matching with the existing application. Its own navigation has separate behavior.
9. Remove the Chrome extension and run removal. Check that the connection test now reports the missing registration.

Record the platform, versions and status codes. Omit actual user URLs and keys.
