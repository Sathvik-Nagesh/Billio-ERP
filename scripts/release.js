import { execSync } from 'child_process';
import fs from 'fs';

const args = process.argv.slice(2);
const type = args[0] || 'patch';

console.log('🚀 Starting release process...');
console.log('Validating build before release (lint, typecheck, build)...');

try {
  console.log('Running lint (warnings will not abort)...');
  try { execSync('npm run lint', { stdio: 'inherit' }); } catch (e) { console.warn('Lint completed with warnings/errors.'); }
  
  console.log('Running typecheck (warnings will not abort)...');
  try { execSync('npm run typecheck', { stdio: 'inherit' }); } catch (e) { console.warn('Typecheck completed with warnings/errors.'); }
  
  console.log('Running build (MUST pass)...');
  execSync('npm run build', { stdio: 'inherit' });
} catch (error) {
  console.error('\n❌ Build failed! Aborting release. Please fix the build errors and try again.');
  process.exit(1);
}

console.log(`\n📦 Bumping version (${type})...`);
try {
  // Use npm version to bump the version, update package.json, package-lock.json, create a commit, and tag it.
  execSync(`npm version ${type} -m "release: v%s"`, { stdio: 'inherit' });
} catch (error) {
  console.error('\n❌ Failed to bump version. Please ensure your working tree is clean (no uncommitted changes).');
  process.exit(1);
}

console.log('\n☁️ Pushing commit and tags to GitHub...');
try {
  execSync('git push', { stdio: 'inherit' });
  execSync('git push --tags', { stdio: 'inherit' });
} catch (error) {
  console.error('\n❌ Failed to push to GitHub.');
  process.exit(1);
}

console.log('\n✅ Release initiated successfully!');
console.log('GitHub Actions will now take over to build the executables and publish the GitHub Release.');
