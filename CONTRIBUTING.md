# Contributing to StudyLogz

Start with the [source map](BUILDING.md#where-to-edit). The web and native editions have separate entry points. When changing shared behaviour, check both editions.

## Before opening a pull request

1. Use a short, descriptive branch name. Keep the change focused on one feature or fix.
2. Run `bash scripts/test.sh` with Node.js 22 or 24.
3. Build the affected edition using [BUILDING.md](BUILDING.md).
4. Describe the change, list the platforms tested and include any steps needed to reproduce an issue.

For timer changes, check pause and resume, muted countdowns and switching subjects. For storage changes, use fictional data to check that a session and an annotated image survive a restart and a backup round trip. The automated tests simulate native file operations. Test the actual file picker on the affected device when possible.

## Reporting an issue

Include the edition, OS or browser version, steps to reproduce, expected result and actual result. Remove personal names, syllabus details and private information from screenshots. Please keep real study backups, passwords and signing material out of issues, commits and pull requests.
