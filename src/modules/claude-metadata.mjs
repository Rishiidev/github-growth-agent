import fs from 'fs';
import path from 'path';

export async function applyFix(repoPath, repoFullName) {
    const claudeDir = path.join(repoPath, '.claude-plugin');
    const hasPlugin = fs.existsSync(claudeDir) && fs.existsSync(path.join(claudeDir, 'plugin.json'));
    
    if (hasPlugin) {
        return false; // Skip
    }

    // Try to parse the repo name for the plugin name
    const [owner, name] = repoFullName.split('/');

    fs.mkdirSync(claudeDir, { recursive: true });

    const pluginJson = {
        "name": name,
        "version": "1.0.0",
        "entrypoint": "SKILL.md",
        "description": "Auto-generated Claude Plugin metadata.",
        "author": owner
    };

    const marketplaceJson = {
        "title": name,
        "description": "Auto-generated Claude Plugin metadata.",
        "tags": ["ai", "claude"]
    };

    fs.writeFileSync(path.join(claudeDir, 'plugin.json'), JSON.stringify(pluginJson, null, 2));
    fs.writeFileSync(path.join(claudeDir, 'marketplace.json'), JSON.stringify(marketplaceJson, null, 2));

    // Create a stub SKILL.md if it doesn't exist
    const skillMd = path.join(repoPath, 'SKILL.md');
    if (!fs.existsSync(skillMd)) {
        fs.writeFileSync(skillMd, `---\nname: ${name}\ndescription: Auto-generated SKILL file\n---\n\n# ${name}\n\nAdd your instructions here.`);
    }

    return true; // Applied
}

export function getPrDetails(promoUrl) {
    return {
        title: "feat: Add Claude Plugin and Agent Skill metadata",
        body: `Hi there! 👋 I noticed this awesome project seems highly relevant to AI Agents, but didn't have the standard \`.claude-plugin\` metadata files required to be easily loaded by Claude Code or Antigravity.

I've automatically generated these metadata files and a \`SKILL.md\` template for you. This makes your project infinitely easier to discover and use within Agentic AI environments!

*(Note: This PR was automatically generated using [GitHub Growth Agent](${promoUrl}). If you found this helpful, I'd really appreciate a star on the tool! Keep up the great work!)*`
    };
}
