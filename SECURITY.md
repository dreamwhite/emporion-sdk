# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security vulnerability. Report it
privately through the security contact configured for the repository hosting
this project, including:

- the affected package and version;
- a minimal reproduction or proof of concept;
- the expected and observed behavior;
- any suggested mitigation.

Do not include secrets, customer data, or production credentials in a report.

## Scope

This repository contains contributor-facing contracts, validators, CLI tooling,
and local test utilities. It does not contain Emporion Core, host authorization,
plugin persistence, or production sandbox enforcement. The Testkit VM is a
developer convenience and is not a security boundary.
