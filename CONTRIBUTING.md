# Contributing

Use a small pull request for one change. Describe the behavior, permissions affected, tests performed and any limits. Use example.org and synthetic data. Remove account names, private paths, credentials and browser screenshots before posting.

Run these checks with Node.js 22 or newer from the project root.

```sh
node test.cjs
node test-options.cjs
```

For Windows or Chrome changes, follow [the manual test plan](TESTING.md). Distinguish simulations from live testing. Include failure cases for changes to permission or reputation handling. Keep the public policy and bundled privacy page consistent. Disclose material AI assistance in the pull request. Contributions are made under the [MIT license](LICENSE).

For security-sensitive reports, follow [SECURITY.md](SECURITY.md).
