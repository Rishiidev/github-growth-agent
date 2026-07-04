import fs from 'fs';
import path from 'path';

export async function applyFix(repoPath, repoFullName) {
    const workflowsDir = path.join(repoPath, '.github', 'workflows');
    const hasWorkflows = fs.existsSync(workflowsDir) && fs.readdirSync(workflowsDir).length > 0;
    
    // If they already have workflows, skip them. We only want to help repos with NO CI/CD.
    if (hasWorkflows) {
        return false; // Skip
    }

    // Try to guess the language. (Simplistic approach: check for package.json or requirements.txt)
    let workflowContent = '';
    
    if (fs.existsSync(path.join(repoPath, 'package.json'))) {
        workflowContent = `name: Node.js CI

on:
  push:
    branches: [ "main", "master" ]
  pull_request:
    branches: [ "main", "master" ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - name: Use Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20.x'
        cache: 'npm'
    - run: npm ci
    - run: npm run build --if-present
`;
    } else if (fs.existsSync(path.join(repoPath, 'requirements.txt')) || fs.existsSync(path.join(repoPath, 'setup.py'))) {
        workflowContent = `name: Python application

on:
  push:
    branches: [ "main", "master" ]
  pull_request:
    branches: [ "main", "master" ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - name: Set up Python
      uses: actions/setup-python@v4
      with:
        python-version: "3.10"
    - name: Install dependencies
      run: |
        python -m pip install --upgrade pip
        if [ -f requirements.txt ]; then pip install -r requirements.txt; fi
`;
    } else {
        // Fallback generic linter action if language is unknown
        workflowContent = `name: Super-Linter

on:
  push:
    branches: [ "main", "master" ]
  pull_request:
    branches: [ "main", "master" ]

jobs:
  build:
    name: Lint Code Base
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Code
        uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - name: Lint Code Base
        uses: github/super-linter@v5
        env:
          VALIDATE_ALL_CODEBASE: false
          DEFAULT_BRANCH: main
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}
`;
    }

    fs.mkdirSync(workflowsDir, { recursive: true });
    fs.writeFileSync(path.join(workflowsDir, 'ci.yml'), workflowContent);

    return true; // Applied
}

export function getPrDetails(promoUrl) {
    return {
        title: "ci: Add automated CI/CD workflow",
        body: `Hi there! 👋 I noticed this awesome project didn't have any automated CI/CD workflows set up yet. 

I've automatically generated a standard GitHub Action workflow for you that will run basic checks whenever someone pushes code or opens a PR. This helps catch errors early and saves you time reviewing PRs!

*(Note: This PR was automatically generated using [GitHub Growth Agent](${promoUrl}). If you found this helpful, I'd really appreciate a star on the tool! Keep up the great work!)*`
    };
}
