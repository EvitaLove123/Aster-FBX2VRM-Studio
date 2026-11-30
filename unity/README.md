# Aster Unity WebGL Export Engine

This folder is the Unity-side foundation for the agreed Hybrid architecture.

## Pinned baseline

- Unity Editor: 2022.3.62f1
- UniVRM: v0.131.4
- UniGLTF package: `com.vrmc.gltf`
- VRM 0.x package: `com.vrmc.univrm`
- VRM 1.0 package: `com.vrmc.vrm`

The package manifest pins the official UniVRM Git URLs and tag. This is dependency configuration only; it does not prove that runtime import/export is implemented.

## Cloud build and preflight

The workflow `.github/workflows/unity-webgl-cloud-build.yml` runs dependency-free Node preflight tests on pushes to the project branch and main. These tests verify the pinned Unity version, UniVRM package paths/tags, build method and output-path contract. They do not compile Unity.

The licensed build is a separate manual workflow option. It is off by default and only runs when **Run Unity build** is checked. The WebGL output is a directory at `unity/AsterVrmExporter/build/WebGL`, uploaded as the `aster-unity-webgl` artifact.

## Licensing blocker

GameCI's older activation guide describes generating an ALF request and submitting it to the Unity manual-activation portal. However, Unity's current official manual-activation documentation says manual activation does **not** support Unity Personal licenses. The ALF workflow only generates a request file; it does not guarantee that a Personal license can be issued.

For a Personal license, Unity currently directs users to activate through Unity Hub. This may require access to a desktop environment. Do not use unofficial UI/DOM workarounds, and do not commit or paste license files, passwords, or activation data into the repository or chat.

- [GameCI activation documentation](https://game.ci/docs/github/activation/)
- [Unity manual activation documentation](https://docs.unity.com/en-us/engine/6000.6/manual/get-started/install-and-upgrade/licenses-and-activation/manual-license-activation/manual-activation-guide)

Before enabling the licensed build, add the required credentials and license material as GitHub Actions secrets using the supported activation method. The build workflow checks for `UNITY_LICENSE`, `UNITY_EMAIL` and `UNITY_PASSWORD`. Never place them in repository files.

## Current scope

Implemented in this scaffold:

- A pinned Unity project version.
- Official UniVRM UPM package references for GLTF, VRM 0.x and VRM 1.0.
- A deterministic GameCI WebGL build entry point.
- A dependency-free preflight workflow and structural tests.
- A licensed build job gated behind a manual input.

Not implemented or validated yet:

- Runtime GLB byte import through UniGLTF.
- VRM 0.x and VRM 1.0 runtime exporter calls.
- JavaScript-to-Unity and Unity-to-JavaScript byte transfer.
- Browser download integration and structured validation reports.
- Deployment of the Unity build into GitHub Pages.
- Actual Unity compilation or WebGL build; no license has been configured.

The build entry point currently creates a minimal scene so the CI toolchain can be validated independently. It is not a functional VRM converter.

## Next implementation milestone

Implement the runtime GLB byte bridge and prove a small round trip:

`FBX → Three.js scene → GLB → UniGLTF import → UniVRM export → VRM bytes → browser download`

Test with a small humanoid that has one skinned mesh, one texture and at least one morph target before adding large-model optimizations. Keep VRM 0.x and VRM 1.0 as explicit export choices and validate each independently.
