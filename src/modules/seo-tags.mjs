import fs from 'fs';
import path from 'path';

export async function applyFix(repoPath, repoFullName) {
    const templateDir = path.join(repoPath, '.github', 'ISSUE_TEMPLATE');
    const hasTemplates = fs.existsSync(templateDir) && fs.readdirSync(templateDir).length > 0;
    
    if (hasTemplates) {
        return false; // Skip
    }

    fs.mkdirSync(templateDir, { recursive: true });

    const bugReport = `name: Bug Report
description: File a bug report
title: "[Bug]: "
labels: ["bug"]
body:
  - type: textarea
    id: description
    attributes:
      label: Describe the bug
      description: A clear and concise description of what the bug is.
    validations:
      required: true
  - type: textarea
    id: steps
    attributes:
      label: Steps to reproduce
      description: How do we reproduce this?
    validations:
      required: true
`;

    const featureRequest = `name: Feature Request
description: Suggest an idea for this project
title: "[Feature]: "
labels: ["enhancement"]
body:
  - type: textarea
    id: description
    attributes:
      label: Is your feature request related to a problem?
      description: A clear and concise description of what the problem is.
    validations:
      required: true
  - type: textarea
    id: solution
    attributes:
      label: Describe the solution you'd like
      description: A clear and concise description of what you want to happen.
    validations:
      required: true
`;

    fs.writeFileSync(path.join(templateDir, 'bug-report.yml'), bugReport);
    fs.writeFileSync(path.join(templateDir, 'feature-request.yml'), featureRequest);

    return true; // Applied
}

export function getPrDetails(promoUrl) {
    return {
        title: "docs: Add standard Issue Templates",
        body: `Hi there! 👋 I noticed this awesome project didn't have standard GitHub Issue Templates set up yet. 

I've automatically generated highly-structured Bug Report and Feature Request templates using GitHub's modern YAML format. This will help you get much better, more actionable bug reports from your users!

*(Note: This PR was automatically generated using [GitHub Growth Agent](${promoUrl}). If you found this helpful, I'd really appreciate a star on the tool! Keep up the great work!)*`
    };
}
