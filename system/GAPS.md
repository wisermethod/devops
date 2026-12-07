# Gaps

What this plugin does not do, declared by the primitive that names it.

A gap is a capability this root does not provide that a primitive's own body names as missing (`wiser/standards/primitives.md`). This file collects every declared `gaps` entry, by hand, and is corrected whenever a primitive's gaps change. It carries capability gaps only, and names what is missing, never where it went.

Counted 2026-11-25: 85 gaps across 15 primitives, App People 0.3.0 reading a Wiser CRM's People list through its connection.

Counted 2026-11-24: 86 gaps across 15 primitives, with Tart VM 0.2.0.

Counted 2026-11-23: 82 gaps across 15 primitives, with Tart VM.

Counted 2026-11-23: 75 gaps across 14 primitives.

Counted 2026-11-22: 75 gaps across 14 primitives.

Counted 2026-11-20: 66 gaps across 13 primitives.

Counted 2026-11-13: 61 gaps across 13 primitives. Bullet count: `grep -E '^- ' system/GAPS.md | wc -l` returned 61 at that count, matching the primitives' own `gaps:` frontmatter. On 2026-11-13, three skills joined this plugin with their thirteen gaps. Counted 2026-10-15: 48 gaps across 10 primitives.

## Experts

### DevOps Expert

- changing a configuration file on a machine
- reading any state of a machine or the fleet beyond the role, reachability and facts an inventory returns, and beyond the exposure a guest audit reads
- a security review of a machine or workload change, which this expert names as a question and does not answer

### CRM Expert

- exporting an organisation's workspace, or taking an organisation off the install while its workspace holds records
- setting up or changing a CRM platform other than Twenty

## Skills

### Prepare VM

- a router this plugin does not ship, which enrollment requires the person to already run

### VM Configure

- a router this plugin does not ship, which every change goes through
- a package manager other than apt
- an upgrade that newly installs or removes a package, a kept-back kernel and a dist-upgrade included
- rebooting a machine, the reboot a new kernel needs included
- repairing a package database left mid-change
- a unit change that also stops, restarts or conflicts with another unit
- enabling or disabling a unit
- a package change on a machine whose systemd is older than 254, which a background job needs

### VM Inventory

- a router this plugin does not ship, which the inventory reads through

### VM Security Audit

- a router this plugin does not ship, which the audit reads through
- security lists, network security groups, public IP assignment, IAM policy and encryption at rest, which are not visible from inside a guest

### Deploy Workload

- a router this plugin does not ship, which every deploy goes through
- a workload on the router host, where Caddy has not been measured beside the router's own public origin
- a workload that needs a secret, a private registry login, a host directory, or more than one container
- changing a deployed workload's image or settings in place
- the provider firewall rule and the DNS record a public URL needs, which no guest can set
- installing Docker on a distribution other than Ubuntu, or on a machine that already forwards IPv4 traffic
- IPv6 ingress
- installing Docker or pulling an image on a machine whose systemd is older than 254, which a background job needs

### Deploy Twenty

- installing a Twenty release other than v2.45.6, or upgrading an install to another release
- a machine with no Docker, or with no Caddy running in the shape `skills/deploy-workload/` runs it
- connecting Google or Microsoft mailboxes, which needs an OAuth client and the provider's approval
- Cloudflare for SaaS's custom-hostname setting and fallback origin on a zone, which the person turns on in Cloudflare's dashboard
- creating the bucket, the API tokens and the sending accounts the install uses, which the person does with each vendor
- the inbound domain's MX record and the sending service's receiving and webhook settings, which the person sets with the vendor
- changing an existing install's emailing-domain driver
- sending through the relay from an organisation whose Cloudflare account is not on Workers Paid

### Back Up Twenty

- authenticating a set's origin, and object lock
- alerting on an overdue backup, a failed backup, or a failed restart after one
- Redis's queued and delayed work
- incremental backups
- deleting sets by hand
- making a restored install public (routes, custom domains)
- serving a restored workspace's custom domain from another install
- a release other than v2.45.6
- creating the buckets and the tokens, which is the person's with the vendor
- scheduled backups of a second install on the same machine
- a backup or restore whose archive the machine's available memory cannot hold, since the helper holds it whole

### App People

- admitting a person to sign-in from inside a Wiser app's People screen
- giving or changing a person's role in a Wiser app
- changing a sign-in list without a Cloudflare connection able to edit Access
- a sign-in list that admits people by anything other than explicit email rules
- more than 50 emails on one sign-in list
- changing a Wiser app's first owner
- changing a sign-in list whose application links or covered hostnames cannot be established
- a sign-in list on a policy that is not reusable, carries settings the connector does not support, or has a name the connector refuses

### Local Mac VM

- apps that cannot run commands on the person's Mac
- a Mac without Apple silicon
- a third macOS virtual machine running at once
- driving the screen of a Linux virtual machine
- the Option and Control keys and other modifiers, not yet measured
- characters a US keyboard layout cannot type
- a virtual machine on bridged networking
- a screen larger than the image's own 1024x768
- installing apps or signing in to accounts inside a virtual machine for the person
- keeping a kept base's apps and sign-ins up to date by itself
- a shared folder inside a Linux virtual machine

### Set Up Twenty Workspace

- connecting Google or Microsoft mailboxes, which needs an OAuth client and the provider's approval
- taking an organisation off the install while its workspace holds records, which needs an export first
- exporting an organisation's workspace
- a mail host on a private network, which needs the install's allow-list

### Site Author

- a site whose engine is not the shipped kit
- application, authenticated, or database-backed sites
- creating a nested git repository for the site
- a scheduled article in the site's own search before the first build after its instant
- a scheduled article that goes live at its instant on a host other than Cloudflare Pages, or through a Wrangler deploy
- every scheduled article carried at once when their pages exceed the kit Function's 1.5 MiB budget
- filing a public contact form on a site whose engine is not the shipped kit
- accepting a file upload in LeadForm
- adding a captcha to LeadForm
- member-designed fields in LeadForm
- changing the wording of LeadForm's field labels or actions

### Cloudflare Pages

- bindings other than D1 on a Pages project, such as KV, R2, environment variables and secrets
- removing a D1 binding from a Pages project
- a foreign site whose Functions are one advanced-mode _worker.js file rather than a functions/ folder
- switching a Pages project's Web Analytics to another site, or off

### Vercel Deploy

- read or modify environment variables
- delete a Vercel project
- add a domain to a Vercel project
