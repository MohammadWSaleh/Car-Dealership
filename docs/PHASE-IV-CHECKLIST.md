# Phase IV checklist — what the team still has to do on GitHub / OpenProject

The code is complete and all tests pass (checked 01/12/2026: 214 backend, 100 frontend, 75 system, CI green on `main`). These items **cannot be done inside the code**; each member has to do them from their own account.

## GitHub
- [x] Replace `OWNER/REPO` in `README.md` (badge, repository link, clone command) with the real repository.
- [x] Add the other four members as collaborators (**Settings → Collaborators**).
- [x] Protect `main`: **Settings → Branches** → require a pull request and 1 approval.
- [x] Edit the five usernames at the top of `scripts/create-github-issues.sh`, then run it (`gh auth login` first). It creates the labels, the 4 milestones and the issues, each assigned to its owner.
- [ ] Create a **Projects** board and add the issues (New → In progress → In review → Tested → Done).
- [ ] **Every member** makes at least one commit **and** opens at least one pull request from their own account, reviewed and merged by another member. Use their own issue (see the list in the script). Set `git config user.email` to the email on their GitHub account, or the commits will not count for them.
- [ ] Close each issue from its PR (write `Closes #N` in the PR description).
- [ ] Check **Insights → Contributors**: all five names must appear. Status 01/12/2026: Mohammad, Badih, Mariam and Ali (PR #43, Windows portability fixes) have merged work; Mustafa's contribution is still pending.
- [x] Check the **Actions** tab: the CI run on `main` is green (verified 01/12/2026).

## OpenProject
- [ ] One work package per task, assigned to the member who did it, status Done.
- [ ] Export the work-package report and screenshots into `docs/openproject/` (see the README there).

## Final submission (softcopy)
- [ ] Phases I–III revised per feedback + Phase IV as an appendix, listed in the table of contents.
- [ ] GitHub repository link.
- [ ] OpenProject task report.
- [ ] Presentation slides (`docs/PRESENTATION-PLAN.md`).
