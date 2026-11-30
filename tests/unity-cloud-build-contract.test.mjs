import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.env.ASTER_PROJECT_ROOT || process.cwd();
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

test('Unity editor version is consistent across project and workflows', () => {
  const versionFile = read('unity/AsterVrmExporter/ProjectSettings/ProjectVersion.txt');
  const match = versionFile.match(/^m_EditorVersion:\s*(\S+)/m);
  assert.ok(match, 'ProjectVersion.txt must pin an editor version');
  const version = match[1];
  const revision = versionFile.match(/^m_EditorVersionWithRevision:\s*([^\n]+)/m);
  assert.ok(revision, 'ProjectVersion.txt must pin the editor changeset');
  assert.equal(revision[1], '2022.3.62f1 (4af31df58517)', 'editor changeset mismatch');
  const buildWorkflow = read('.github/workflows/unity-webgl-cloud-build.yml');
  const activationWorkflow = read('.github/workflows/unity-license-request.yml');
  assert.ok(buildWorkflow.includes('unityVersion: ' + version), 'build workflow version drift');
  assert.ok(activationWorkflow.includes('unityVersion: ' + version), 'activation workflow version drift');
});

test('official UniVRM packages are pinned to the same release tag', () => {
  const manifest = JSON.parse(read('unity/AsterVrmExporter/Packages/manifest.json'));
  const dependencies = manifest.dependencies || {};
  const expected = {
    'com.vrmc.gltf': '/Packages/UniGLTF',
    'com.vrmc.univrm': '/Packages/VRM',
    'com.vrmc.vrm': '/Packages/VRM10'
  };
  const tags = [];
  for (const [name, packagePath] of Object.entries(expected)) {
    const url = dependencies[name];
    assert.equal(typeof url, 'string', name + ' is missing');
    assert.ok(url.includes('https://github.com/vrm-c/UniVRM.git?path=' + packagePath), name + ' URL path mismatch');
    const tag = url.match(/#([^#]+)$/);
    assert.ok(tag, name + ' must pin a Git tag');
    tags.push(tag[1]);
  }
  assert.equal(new Set(tags).size, 1, 'UniVRM package tags must match');
});

test('build entry point uses WebGL and writes a directory, not an index file path', () => {
  const source = read('unity/AsterVrmExporter/Assets/Editor/AsterCloudBuild.cs');
  assert.ok(source.includes('public static void BuildWebGL()'));
  assert.ok(source.includes('BuildTarget.WebGL'));
  assert.ok(source.includes('BuildPipeline.BuildPlayer'));
  assert.ok(source.includes('Path.GetFullPath(Path.Combine(Application.dataPath, "..", "build", "WebGL"))'));
  assert.ok(source.includes('locationPathName = outputPath'));
  assert.ok(!source.includes('locationPathName = "build/WebGL/index.html"'), 'WebGL output must be a directory');
});

test('workflow runs preflight checks on branch pushes and gates the licensed build', () => {
  const workflow = read('.github/workflows/unity-webgl-cloud-build.yml');
  assert.ok(workflow.includes('automation/unity-webgl-cloud-build'));
  assert.ok(workflow.includes('node --test tests/unity-cloud-build-contract.test.mjs'));
  assert.ok(workflow.includes('inputs.run_unity_build'));
  assert.ok(workflow.includes('buildMethod: AsterVrmExporter.Editor.AsterCloudBuild.BuildWebGL'));
  assert.ok(workflow.includes('path: unity/AsterVrmExporter/build/WebGL'));
  assert.ok(!workflow.includes('manualExit: true'), 'unsupported/unused manualExit input removed');
});

test('activation request workflow is version-matched and exports an ALF artifact', () => {
  const workflow = read('.github/workflows/unity-license-request.yml');
  assert.ok(workflow.includes('game-ci/unity-request-activation-file@v2'));
  assert.ok(workflow.includes('unityVersion:'));
  assert.ok(workflow.includes('actions/upload-artifact@v4'));
  assert.ok(workflow.includes('retention-days: 3'));
});
