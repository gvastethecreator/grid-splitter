# Security Policy

## Scope

Grid Splitter is a client-only image-processing tool. It does not collect, transmit, or store user data on a server. All processing happens in the browser with Web Workers and OffscreenCanvas.

The project still takes security reports seriously, especially for:

- Cross-site scripting (XSS) through crafted image filenames or HTML injection.
- Denial of service through malformed inputs to the worker.
- Supply-chain risks in dependencies.

## Reporting a vulnerability

If you believe you have found a security issue, do **not** open a public issue.

Report it privately through GitHub [Private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing/privately-reporting-a-security-vulnerability) on this repository, or contact the maintainer through the address on their GitHub profile.

When you report, include:

- A description of the issue and its potential impact.
- Steps to reproduce, or a minimal reproduction.
- The affected version or commit, if known.

You can expect:

- An acknowledgment within a reasonable timeframe.
- A follow-up after triage with the planned fix or mitigation.
- Credit in the release notes if you want to be named.

## Supported versions

This is a single-track project. Only the latest `main` branch receives security fixes.
