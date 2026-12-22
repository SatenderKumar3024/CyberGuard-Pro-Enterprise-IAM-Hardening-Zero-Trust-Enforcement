# 🛡️ CyberGuard Pro

**A local IAM review lab for privileged users, workloads and AI agents.**

[▶ Open the interactive lab](https://satenderkumar3024.github.io/CyberGuard-Pro-Enterprise-IAM-Hardening-Zero-Trust-Enforcement/) · [Download skill ZIP](https://satenderkumar3024.github.io/CyberGuard-Pro-Enterprise-IAM-Hardening-Zero-Trust-Enforcement/cyberguard.zip) · [AI skill](docs/skills/cyberguard/SKILL.md) · [Security policy](SECURITY.md)

Start with the Azure AI agent. The sample has **4 safeguards met, 3 gaps and 2 unknowns**. Change the three gaps to Met. The result changes from BLOCK to REVIEW because two safeguards still need evidence.

```mermaid
flowchart TD
  A[Dashboard] --> C[Local review engine]
  B[CLI or AI skill] --> C
  C --> D{Confirmed gap?}
  D -->|Yes| E[BLOCK]
  D -->|No| F{Missing evidence?}
  F -->|Yes| G[REVIEW]
  F -->|No| H[CHECKS MET]
  style E fill:#92263e,color:#fff
  style G fill:#facc66,color:#132235
  style H fill:#096b57,color:#fff
  style C fill:#354db0,color:#fff
```

| Identity | Evidence beyond ownership, scoped permissions, short sessions and audit events |
|---|---|
| 🔵 Privileged user | Phishing-resistant MFA and time-limited elevation |
| 🟣 Workload | Dedicated identity and restricted trust |
| 🟢 AI agent | Workload safeguards plus external tool restrictions, independent approvals and separation of untrusted content |

**Scope:** Answers are self-reported. Both platforms use the same local rules. The tool does not inspect cloud tenants, enforce IAM policy, certify compliance or establish actual risk reduction. A passing checklist never grants access.

## Evidence workflow

1. Choose the platform and identity. **Missing evidence** starts a blank review. Other presets are synthetic.
2. Follow each evidence prompt. For AWS, check [Access Analyzer](https://docs.aws.amazon.com/IAM/latest/UserGuide/what-is-access-analyzer.html) and [CloudTrail data events](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/logging-data-events-with-cloudtrail.html). For Azure, distinguish [resource RBAC](https://learn.microsoft.com/en-us/azure/role-based-access-control/best-practices) from Entra roles and [management events](https://learn.microsoft.com/en-us/azure/azure-monitor/platform/activity-log) from resource logs.
3. **Export evidence** saves reusable answers. **Download findings** saves the verdict, checks and remediation guidance. Only evidence JSON can be imported. Both files are plaintext.
4. Imported or edited answers clear on platform or identity changes. Never treat preset responses as evidence.

## Run locally

Use Node.js 22 or 24. No npm dependencies, API keys or cloud permissions are needed.

```sh
npm test
node docs/skills/cyberguard/cli.mjs docs/skills/cyberguard/example.json
```

The example intentionally exits **2**. For the dashboard, serve the static directory with `python -m http.server 8080 --bind 127.0.0.1 --directory docs` and open [localhost](http://127.0.0.1:8080). Export your answers and replace the example path with the downloaded JSON file.

| Exit | Interpretation |
|---|---|
| 0 | 🟢 All applicable answers true |
| 1 | 🔴 Invalid input or read failure |
| 2 | 🔴 At least one confirmed gap |
| 3 | 🟠 Missing evidence without confirmed gaps |

## Add to an AI assistant

Extract the skill ZIP and review its four files before use. To rebuild from source run `python scripts/package_skill.py`. CI verifies the archive against source.

For tools supporting local SKILL.md packages, review and copy the **entire** [cyberguard folder](docs/skills/cyberguard) into the host's skill directory. For a Codex project, run from this checkout on macOS or Linux with an unused destination:

```sh
mkdir -p .agents/skills
test ! -e .agents/skills/cyberguard && cp -R docs/skills/cyberguard .agents/skills/
```

Start a fresh session and ask **“Use CyberGuard to review the bundled example, prioritize confirmed gaps and list missing evidence. Make no changes.”** If your client cannot run local code, run the CLI separately. Do not paste sensitive cloud data into an assistant.

## Official guidance and local policy

- [NIST SP 800-207](https://csrc.nist.gov/pubs/sp/800/207/final) describes Zero Trust architecture. [SP 800-53 controls](https://csrc.nist.gov/projects/risk-management/sp800-53-controls) inform the review labels. These are partial mappings, not an assessment of full controls.
- [AWS IAM guidance](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html) covers temporary credentials, least privilege and MFA. Review effective roles, resource policies and trust conditions separately.
- [Microsoft Entra roles](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/best-practices) and [workload identities](https://learn.microsoft.com/en-us/entra/workload-id/workload-identities-overview) inform the user and service checks. Review Azure resource assignments separately.
- Severity, verdicts and AI-specific requirements are project decisions. Test remediation outside production with a rollback plan and independent approval.

## Browser verification

Optional for contributors with Python Playwright and Chromium installed: run `python tests/browser.py`. Set `CHROMIUM_PATH` for a custom executable. Checks include mobile widths, rejected imports and browser-to-CLI report equivalence.

## Project history

The original Next.js design and case-study archive are preserved in [legacy](legacy/). They are excluded from the lab and its build. Prior performance percentages and endorsements are not used as evidence.

© Satender Kumar. All rights reserved. Contact the owner for redistribution or reuse permissions.
