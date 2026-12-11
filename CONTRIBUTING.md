# Contributing to Sonora

Thank you for contributing. Please follow these rules.

## Core

- Git architecture: master / dev.
- Use feature branches and milestones.
- Pull Requests require human approval.
- Mandatory TDD (Test-Driven Development).
- Atomic commits.
- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, ...).
- Direct pushes to the master branch are prohibited.
- Automatic merges without authorization are prohibited.
- Do not overwrite human-made changes.
- Do not delete code without verifying dependencies.
- Do not introduce unnecessary dependencies.
- Check for regressions before finalizing.

## Engineering

- Clean Code and separation of concerns.
- Apply DRY, KISS, and SOLID principles where appropriate.
- Type safety, where supported by the language.
- Explicit error handling.
- Security by design.
- WCAG accessibility compliance.
- Performance optimization.
- Avoid duplicate code and unnecessary features.

## Testing

- Unit testing.
- Integration testing.
- E2E (End-to-End) testing where appropriate.
- Regression testing.
- Tests for edge cases and error scenarios.
- Do not falsify test results to achieve a positive outcome.
- Do not modify tests to conceal implementation errors.

## AI Agents

- Read instructions before modifying code.
- Analyze the project before proposing changes.
- Do not make assumptions about architecture or dependencies.
- Do not fabricate test results.
- Do not modify files outside the requested scope.
- Explain significant technical decisions.
- Do not close tasks that are only partially implemented.
- Request authorization before performing destructive operations.

## Documentation

Required files: AGENTS.md, ROADMAP.md, CHANGELOG.md, CONTRIBUTING.md, Pull Request template, Issue template, and architectural documentation as needed.

## Workflow

1. Branch from `dev` (or `master` for hotfixes).
2. Write tests first (TDD).
3. Make atomic commits with Conventional Commit messages.
4. Open a Pull Request using the template.
5. Wait for human approval before merge.
