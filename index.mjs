import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import readline from 'readline';

const HISTORY_FILE = path.join(process.cwd(), 'data', 'history.json');

// Ensure history file exists
if (!fs.existsSync(path.dirname(HISTORY_FILE))) {
    fs.mkdirSync(path.dirname(HISTORY_FILE), { recursive: true });
}
if (!fs.existsSync(HISTORY_FILE)) {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify([]));
}

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (query) => new Promise(resolve => rl.question(query, resolve));

async function main() {
    console.log(`
=========================================
🚀 GITHUB GROWTH AGENT (Outbound PR Engine)
=========================================
`);

    const isDryRun = process.argv.includes('--dry-run');
    if (isDryRun) {
        console.log("🟡 RUNNING IN DRY-RUN MODE (No PRs will be opened)\n");
    } else {
        console.log("🔴 RUNNING IN LIVE MODE (PRs will be opened)\n");
    }

    console.log("Select the 'Gift' (Fix) you want to provide:");
    console.log("1. Add standard CI/CD GitHub Action (test.yml)");
    console.log("2. Add missing SEO topics/tags");
    console.log("3. Add Claude/MCP metadata (.claude-plugin/plugin.json)");
    
    const choice = await ask("\nEnter choice (1/2/3): ");
    const topic = await ask("Enter target GitHub topic to search for (e.g., 'mcp', 'react', 'cli'): ");
    const myRepoUrl = await ask("Enter YOUR repository URL to promote in the PR body: ");
    
    rl.close();

    let moduleName = '';
    if (choice === '1') moduleName = 'ci-action';
    else if (choice === '2') moduleName = 'seo-tags';
    else if (choice === '3') moduleName = 'claude-metadata';
    else {
        console.error("Invalid choice.");
        process.exit(1);
    }

    console.log(`\n🔍 Searching for repos with topic: ${topic}...`);
    // Note: To avoid rate limits, we just simulate the discovery in this orchestrator.
    // In a full run, we would call the discovery engine here.
    
    try {
        // Execute the discovery script
        const discoverCmd = `node src/discover.mjs --topic "${topic}"`;
        const discovered = execSync(discoverCmd).toString().trim();
        
        if (!discovered) {
            console.log("No new suitable repositories found.");
            return;
        }

        const repos = discovered.split('\n');
        console.log(`Found ${repos.length} potential targets.`);

        for (const repo of repos) {
            console.log(`\n⚙️ Processing ${repo}...`);
            const prBuilderCmd = `node src/pr-builder.mjs --repo "${repo}" --module "${moduleName}" --promo "${myRepoUrl}" ${isDryRun ? '--dry-run' : ''}`;
            
            try {
                execSync(prBuilderCmd, { stdio: 'inherit' });
                // Record in history
                const history = JSON.parse(fs.readFileSync(HISTORY_FILE));
                history.push(repo);
                fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
            } catch (err) {
                console.log(`❌ Failed to process ${repo}: ${err.message}`);
            }

            console.log("⏳ Waiting 30 seconds to respect API rate limits...");
            if (!isDryRun) await new Promise(r => setTimeout(r, 30000));
        }

    } catch (err) {
        console.error("Critical Error:", err.message);
    }
}

main();
