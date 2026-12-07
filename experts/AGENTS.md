# Experts

Personas that carry a perspective, judge work through it, and sequence the skills a chain of work needs; `wiser/standards/primitives.md` owns the type's definition, invocation rules, frontmatter, and the classifier seam every new typed file here, and any file whose seam changes, declares in its Context. The directory is flat, and the index below is grouped by category. Ownership is projected from each expert's `Owns:` line and from a skill's `Stands alone:`, per that standard's Indexes. This index is the routing table `wiser/AGENTS.md` Precedence and routing names once it has rows.

<!-- generated:index -->

### Operations

| Expert | Description | Owns |
|--------|-------------|------|
| `DevOps Expert/EXPERT.md` | Judge a proposed change to a running machine, a fleet of machines, a tailnet's access policy, or a cloud project a skill of this plugin changes, a workload deploy that also points a hostname at it included, for whether its reach passes its named target or it has no way back, gate the plan before anything is written, and hand the hostname or DNS part to IT Expert | `skills/prepare-vm/`; its gate runs on the plan, before the tailnet policy is saved or a machine is changed; `skills/vm-inventory/` is a read and takes no gate; `skills/vm-configure/`; its gate runs on the plan before any change call; `skills/vm-security-audit/` is a read and takes no gate; `skills/deploy-workload/`; its gate runs on the plan before any change call; `skills/deploy-twenty/`; its gate runs on the plan before any change call; `skills/back-up-twenty/`; its gate runs on the plan before any change call; `skills/app-people/`; its gate runs on the plan before any sign-in list change, on every covered hostname, and a read of who has access takes no gate; `skills/local-mac-vm/`; its gate runs only on a plan that deletes a VM that skill's tool did not create, shares a host folder into a VM, or uses bridged networking |

### CRM

| Expert | Description | Owns |
|--------|-------------|------|
| `CRM Expert/EXPERT.md` | Judge an organisation's CRM design and a contact import for whether the pipeline, objects, fields, roles and sign-in serve the decisions it makes and the people who maintain them, and whether the import stays clean, sourced and the organisation's own, and hand a machine, address, list or account question to the expert or skill that owns it | `skills/set-up-twenty-workspace/`; this expert's Jobs 2 and 3 are the gates that skill stops at, before configuration and before an import |

### Web

| Expert | Description | Owns |
|--------|-------------|------|
| `Site Publisher/EXPERT.md` | Judge a site's build and publish safety, sequence site authoring and hosting work, and gate a change before it goes live. | `skills/site-author/`, `skills/cloudflare-pages/`, `skills/vercel-deploy/`; Job 2 in a second context gates Stand-up, Wrap, Upgrade, a Cloudflare Pages deploy, with or without Pages Functions (and a create, add-domain or D1 binding that is part of it), and Vercel Deploy deployment creation before publish, not after every file write; content-only edits take Job 2 for a new URL, slug change, redirect, or addition or change to LeadForm or its linked privacy notice; Check and host list/get operations, including deployment lists and database reads, have no gate |
