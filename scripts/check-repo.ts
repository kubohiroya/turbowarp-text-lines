// What only this extension needs. `turbowarp-extension-tools repo check` runs first and checks
// what the whole family shares.
import {readFile} from 'node:fs/promises';

interface RepoPolicy {
  extension: {
    bundle: string;
  };
  publishedLicenseDecision: {
    license: string;
  };
}

const errors: string[] = [];

const policy = JSON.parse(await readFile('repo-policy.json', 'utf8')) as RepoPolicy;
const readme = await readFile('README.md', 'utf8');
const bundle = await readFile(policy.extension.bundle, 'utf8');

checkPolicy();
checkReadme();
checkBundleMetadata();

if (errors.length > 0) {
  throw new Error(`Repository policy check failed:\n- ${errors.join('\n- ')}`);
}

process.stdout.write('Repository policy is aligned.\n');

function checkPolicy() {
  if (policy.publishedLicenseDecision?.license !== 'MPL-2.0') {
    errors.push('repo-policy.json must record MPL-2.0 as the forward license decision');
  }
}

function checkReadme() {
  if (!readme.includes('## License')) errors.push('README.md must include License');
  if (!readme.includes('SPDX-License-Identifier: MPL-2.0')) {
    errors.push('README.md License section must include the SPDX identifier');
  }
  if (!readme.includes('Node.js 24') || !readme.includes('pnpm')) {
    errors.push('README.md Development section must document the Node/pnpm baseline');
  }
}

function checkBundleMetadata() {
  for (const line of [
    '// Name: Text Lines',
    '// ID: kubohiroyatextlines',
    '// License: MPL-2.0'
  ]) {
    if (!bundle.includes(line)) errors.push(`dist/text-lines.js must include ${line}`);
  }
}
