# Security Policy

## Scope

Grid Splitter Studio is a fully client-side image-processing tool. It does not collect, transmit, or store user data on any server. All processing happens in the browser using Web Workers and OffscreenCanvas.

Even so, the project takes security reports seriously, especially for issues such as:

- Cross-site scripting (XSS) through crafted image filenames or HTML injection.
- Denial of service through malformed inputs to the worker.
- Supply-chain risks in dependencies.

## Reporting a vulnerability

If you believe you have found a security issue, please do **not** open a public issue.

Instead, report it privately via GitHub's [Private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing/privately-reporting-a-security-vulnerability) on the repository, or contact the maintainer through the address listed on their GitHub profile.

When reporting, please include:

- A description of the issue and its potential impact.
- Steps to reproduce, or a minimal proof of concept.
- The affected version or commit, if known.

You can expect:

- An acknowledgement within a reasonable timeframe.
- A follow-up after triage with the planned fix or mitigation.
- Credit in the release notes if you would like to be named.

## Supported versions

This is a single-track project. Only the latest `main` branch receives security fixes.
