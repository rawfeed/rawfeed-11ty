# Testing

Run the project test command from the repository root:

```sh
npm test
```

The npm script builds the site and then runs Node's test runner over `tests/`. Tests include generated-site and command behavior. Browser checks use Playwright Core and may require an installed Chromium or Chrome executable; consult the test files for their specific setup and coverage.

For rendering changes, inspect the generated `_site/` pages relevant to the change, including localized routes when affected. For CLI changes, exercise the corresponding command with a temporary or disposable site so sample content and settings are not unintentionally changed.
