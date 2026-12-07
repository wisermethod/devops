# Skills

Capabilities a user invokes by name for their output; `wiser/standards/primitives.md` owns the type's definition, invocation rules, frontmatter, and the classifier seam every new typed file here, and any file whose seam changes, declares in its Context. The directory is flat, and the index below is grouped by category. Every skill here is owned by an expert whose `Owns:` line names it, or says in its own Context why it stands alone; the Owner column projects that rule. The column is not the declaration.

<!-- generated:index -->

### Operations

| Skill | Description | Owner |
|-------|-------------|-------|
| `prepare-vm/SKILL.md` | Enroll an existing machine into a fleet reached over a tailnet through a router the person already runs, merge that tailnet's access policy, register the machine, and report whether it joined, or take the machine back out | DevOps Expert |
| `vm-configure/SKILL.md` | Change one apt package or apply every pending upgrade, or change one systemd unit, or one package and then one unit, on one machine a person's router maps, running each package change as a tracked background job after inspecting that machine, and report whether it changed, through a router the person already runs | DevOps Expert |
| `vm-inventory/SKILL.md` | List every machine a person's router maps, or the machines they name, each with its role, whether it is reachable, and the facts the router returned, read through a router the person already runs | DevOps Expert |
| `vm-security-audit/SKILL.md` | Report listening ports, SSH configuration, pending updates and world-writable paths on one machine, flag the facts that match this skill's rules, and name what a guest cannot show, read through a router the person already runs | DevOps Expert |
| `deploy-workload/SKILL.md` | Deploy one container to one machine a person's router maps, behind a Caddy the skill runs there, through targeted admin-API updates, or remove one it deployed, and report the URL it serves and whether it answered, through a router the person already runs | DevOps Expert |
| `deploy-twenty/SKILL.md` | Install Twenty CRM v2.45.6 on one machine a person's router maps, behind the Caddy that machine already runs, including that install's mail relay when one is named, or add or remove one hostname route for an install this skill made, or remove that install, or take that install offline or bring it back online, or add, rotate or remove one relay login, replace one relay upstream token, add or remove one relay upstream, or write the relay to send or hold, and report the URL, what answered, the relay, and what is not configured. | DevOps Expert |
| `back-up-twenty/SKILL.md` | Set up scheduled, age-encrypted backups of an install Deploy Twenty made to a Cloudflare R2 bucket, back one up now, check the key's recovery copy, recover after an interrupted backup, stop scheduled backups, or restore a backup onto an install made for a restore, and report what was done. | DevOps Expert |
| `app-people/SKILL.md` | Add or remove one email on a Wiser app's Cloudflare Access sign-in list, or report where that list and the app's People list differ | DevOps Expert |
| `local-mac-vm/SKILL.md` | Make a clean, disposable macOS virtual machine on the person's own Apple silicon Mac through Tart, or keep a base one they set up by hand and copy it for each run, share a folder from the Mac into it at the same path, work in it by commands or by seeing and driving its screen without touching the Mac's own pointer, keyboard, clipboard or windows, and stop, throw away or remake it | DevOps Expert |

### CRM

| Skill | Description | Owner |
|-------|-------------|-------|
| `set-up-twenty-workspace/SKILL.md` | Set up one organisation's workspace on a Twenty install Deploy Twenty made, its address, admin, members and roles, pipeline, fields and objects, each member's mailbox, a shared inbox and branded email from the organisation's own domain, and a first import judged by CRM Expert, adopting the install's first workspace when it is the organisation's, or take an organisation off the install after reading its workspace's emptiness, and report what was set up or removed and what each person still does. | CRM Expert |

### Web

| Skill | Description | Owner |
|-------|-------------|-------|
| `site-author/SKILL.md` | Stand up, content-edit, file site code, check, wrap, upgrade a website, and refresh its envelope router, as a kit site envelope in sites/, in a folder named for its domain, or in the sites/ of a work folder when the site dies with that work, with the kit in site/, in an owning root that declares sites/ | Site Publisher |
| `cloudflare-pages/SKILL.md` | List and get a Cloudflare Pages project, list its deployments, create a project, add or remove a domain, read a custom domain's activation and retry its validation, delete a project, deploy the kit site/dist/ payload, carrying the kit's Function from site/dist-function/ when an article is scheduled, a foreign site's build output with its Pages Functions, or a plain static build output, switch on Cloudflare Web Analytics for a project by attaching an existing site or creating one, list and delete the account's Web Analytics sites, and create, migrate, query, bind and delete the D1 database such a site uses, with confirmation on every write | Site Publisher |
| `vercel-deploy/SKILL.md` | List and get a Vercel project, list its domains and deployments, remove a domain, and create a deployment from the isolated site/ payload, uploaded by reference, with confirmation always | Site Publisher |

<!-- /generated:index -->
