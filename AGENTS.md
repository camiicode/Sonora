# AGENTS.md

Rules for AI agents working on the Sonora repository.
Source: https://github.com/Camiicode/Camiicoderules

## Core

- Git architecture: master / dev.
- Use feature branches and milestones.
- Pull Requests require human approval.
- Mandatory TDD (Test-Driven Development).
- Atomic commits.
- Conventional Commits.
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

- AGENTS.md
- ROADMAP.md
- CHANGELOG.md
- CONTRIBUTING.md
- Pull Request template.
- Issue template.
- Architectural documentation, as needed.
