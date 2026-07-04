import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import os from 'os';

const args = process.argv.slice(2);
const getArg = (flag) => args.includes(flag) ? args[args.indexOf(flag) + 1] : null;

const repo = getArg('--repo');
const moduleName = getArg('--module');
const promoUrl = getArg('--promo') || 'https://github.com/Rishiidev';
const isDryRun = args.includes('--dry-run');

if (!repo || !moduleName) {
    console.error("Missing required arguments.");
    process.exit(1);
}

const tmpDir = path.join(os.tmpdir(), `gh-agent-${Date.now()}`);

try {
    console.log(`\n[${repo}] Forking and cloning repository...`);
    if (!isDryRun) {
        // In live mode, we fork so we can push to our fork and open a PR
        execSync(`gh repo fork ${repo} --clone --default-branch-only=true --remote=true`, { cwd: os.tmpdir(), stdio: 'pipe' });
    } else {
        // In dry-run, we just clone the original repo to view changes
        execSync(`gh repo clone ${repo} ${tmpDir}`, { stdio: 'pipe' });
    }

    const cloneDir = isDryRun ? tmpDir : path.join(os.tmpdir(), repo.split('/')[1]);
    
    console.log(`[${repo}] Applying module: ${moduleName}...`);
    
    // Import and execute the module dynamically
    // ES modules require file:// protocol for absolute paths on Windows, but we'll construct a standard path
    const modulePath = path.resolve(process.cwd(), 'src', 'modules', `${moduleName}.mjs`);
    const { applyFix, getPrDetails } = await import(`file://${modulePath}`);
    
    const wasApplied = await applyFix(cloneDir, repo);
    
    if (!wasApplied) {
        console.log(`[${repo}] Skipping: Fix not needed or not applicable.`);
        if (!isDryRun) execSync(`rm -rf ${cloneDir}`);
        process.exit(0);
    }

    const prDetails = getPrDetails(promoUrl);

    if (isDryRun) {
        console.log(`\n[${repo}] 🟢 DRY RUN SUCCESSFUL. Below is the git diff:`);
        const diff = execSync(`git diff`, { cwd: cloneDir, encoding: 'utf-8' });
        console.log(diff || "(No diff - changes were made via API or are untracked)");
        console.log(`\n[${repo}] PR Title: ${prDetails.title}`);
        console.log(`[${repo}] PR Body:\n${prDetails.body}`);
    } else {
        console.log(`[${repo}] Committing and pushing changes...`);
        const branchName = `feat/bot-${Date.now()}`;
        execSync(`git checkout -b ${branchName}`, { cwd: cloneDir });
        execSync(`git add -A`, { cwd: cloneDir });
        execSync(`git commit -m "${prDetails.title}"`, { cwd: cloneDir });
        execSync(`git push origin ${branchName}`, { cwd: cloneDir });
        
        console.log(`[${repo}] Opening Pull Request...`);
        
        // Write PR body to temp file to avoid quoting issues
        const bodyFile = path.join(os.tmpdir(), `pr-body-${Date.now()}.txt`);
        fs.writeFileSync(bodyFile, prDetails.body);
        
        const prUrl = execSync(`gh pr create --title "${prDetails.title}" --body-file "${bodyFile}" --head Rishiidev:${branchName} --base main`, { cwd: cloneDir, encoding: 'utf-8' });
        
        console.log(`[${repo}] 🚀 PR Opened successfully: ${prUrl.trim()}`);
    }

    // Cleanup
    execSync(`rm -rf ${cloneDir}`);

} catch (err) {
    console.error(`[${repo}] ❌ Error: ${err.message}`);
    process.exit(1);
}
