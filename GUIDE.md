# FORGE EnvCheck — Guide

Read-only developer environment checker for Linux.

## Run a check

- **Run check** asks a fixed list of tools for their version using direct
  process execution (no shell). Nothing is installed or modified.
- Results group tools by purpose and show the resolved path and version,
  or clearly mark the tool as not found.

## System and PATH

- OS, kernel, architecture, CPU count, memory, and home disk space.
- Every PATH entry is listed; duplicates and missing folders are flagged.
- Only safe session variables show values. Anything secret-like is shown
  as present/absent only.

## Report

- Copy or save a plain-text report for issues and team setup checks.
- The copied/saved report hides hostname and username.
