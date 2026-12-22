# 27. Auto-deploy to the VPS

Every merge into `main` is built and deployed by GitHub Actions ([deploy.yml](../.github/workflows/deploy.yml), [deploy.sh](../scripts/deploy.sh)).

1. **Pull request:** lint and build run in GitHub. Nothing is deployed.
2. **Merge into `main`:** the same checks run again. If they pass, GitHub connects to the VPS over SSH and runs `deploy.sh`.
3. **On the VPS:** the new version is installed and built in `~/.cache/insanedev-deploy` while the live site keeps running. The database and the uploaded images are backed up first ([30](30-backups.md)). The new version is then swapped into `~/web/insanedev.in/public_html`, and pm2 restarts `insanedev-next` only.
4. **Check:** if https://insanedev.in does not answer after the restart, the previous version is put back and the run is marked as failed.

`.env*` files and `.data` on the server are never changed.

## One-time setup

Do this before the first deploy, on the VPS as `powerhouse`.

**1. Find the address and port you connect to**

```bash
echo "$SSH_CONNECTION" | awk '{print "SSH_HOST=" $3, "SSH_PORT=" $4}'
```

Use the IPv4 address. GitHub's servers cannot connect over IPv6.

**2. Make a key only for GitHub Actions**

```bash
ssh-keygen -t ed25519 -N "" -C "github-actions-insanedev" -f ~/.ssh/github_actions
cat ~/.ssh/github_actions.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

**3. Add the secrets** in GitHub: Settings, Secrets and variables, Actions, New repository secret.

| Secret | Value |
|---|---|
| `SSH_HOST` | The IPv4 address from step 1 |
| `SSH_PORT` | The port from step 1 (can be left out if it is 22) |
| `SSH_USER` | `powerhouse` |
| `SSH_PRIVATE_KEY` | All of `cat ~/.ssh/github_actions`, including the BEGIN and END lines |
| `SSH_KNOWN_HOSTS` | All output of `ssh-keyscan -p PORT HOST` with your port and address. It proves GitHub is talking to your server |

Then delete the private key from the server: `rm ~/.ssh/github_actions`. Never put it in the repository or a chat.

This key can log in as `powerhouse`, which also runs the other pm2 apps. To revoke it, remove the `github-actions-insanedev` line from `~/.ssh/authorized_keys`.

**4. Check that the server copy is clean**

```bash
cd ~/web/insanedev.in/public_html
git status --short --untracked-files=no   # should print nothing
git fetch origin main                     # should not ask for a password
```

**5. Optional:** in the "Protect main" ruleset, turn on **Require status checks to pass** and add `check`, so a pull request that does not build cannot be merged.

## Using it

- **Deploy again without a merge:** Actions, Check and deploy, Run workflow.
- **Undo a release:** revert the pull request on GitHub and merge the revert.
- **Do not edit code on the server.** The deploy stops if tracked files were changed there, so that it never overwrites them.

## If a deploy fails

| Message | What to do |
|---|---|
| `secret is missing` | Add it (step 3), then re-run the job |
| `Permission denied (publickey)` | The public key is not in `authorized_keys`, or `SSH_USER` or `SSH_PRIVATE_KEY` is wrong |
| `Host key verification failed` | Redo `SSH_KNOWN_HOSTS` with exactly the same address and port |
| `Connection timed out` | Check that `SSH_HOST` is exactly the server's IPv4 address. If it is, the firewall must accept SSH from any address, because GitHub's addresses change |
| `Next.js needs Node 20.9 or newer` | Install a newer Node with nvm for `powerhouse`. The deploy uses the newest nvm version, preferring one that has pm2 |
| `edited on the server` | See the listed files on the server, and commit or undo those edits |
| `commits that are not in main` | Someone committed on the server. Push those commits through a pull request |
| `did not answer after the restart` | The previous version was put back. Check `pm2 logs insanedev-next` |
