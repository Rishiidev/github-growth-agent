import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const args = process.argv.slice(2);
let topic = 'mcp';
if (args.includes('--topic')) {
    topic = args[args.indexOf('--topic') + 1];
}

const HISTORY_FILE = path.join(process.cwd(), 'data', 'history.json');
let history = [];
if (fs.existsSync(HISTORY_FILE)) {
    history = JSON.parse(fs.readFileSync(HISTORY_FILE));
}

// Search for repositories matching the topic, created recently or updated recently
const query = `topic:${topic} sort:updated-desc`;
const url = `search/repositories?q=${encodeURIComponent(query)}&per_page=30`;

try {
    const output = execSync(`gh api ${url}`, { encoding: 'utf-8' });
    const data = JSON.parse(output);
    
    if (!data.items || data.items.length === 0) {
        process.exit(0);
    }

    // Filter out already processed repos and archived repos
    const validRepos = data.items.filter(repo => {
        if (repo.archived) return false;
        if (history.includes(repo.full_name)) return false;
        return true;
    });

    // Output top 5 repos to standard output so index.mjs can read them
    const topRepos = validRepos.slice(0, 5).map(r => r.full_name);
    console.log(topRepos.join('\n'));

} catch (err) {
    console.error(`Error during discovery: ${err.message}`);
    process.exit(1);
}
