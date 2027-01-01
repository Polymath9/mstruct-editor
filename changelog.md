# 更新日志 / Changelog

这里从桌面版 `v1.1.7` 和独立 MStruct Skill `skill-v1.0.5` 之后的版本开始记录。两个产品分别按发布标签列出，最新版本在前。

This log covers desktop releases after `v1.1.7` and standalone MStruct Skill releases after `skill-v1.0.5`. Each release has its own tag, with the newest entries first.

[下载 / Downloads](https://github.com/Polymath9/mstruct-editor/releases)

## v1.1.9

### 简体中文

- 在 MAIN 源码中按住 Ctrl（Windows）或 Command（Mac）并单击鼠标左键，谱面会定位并短暂高亮对应槽位。
- 修正次要和弦后独立延续线的位置。延续线显示在 Roman 行，避免与和弦重叠。
- 修复连续渲染报错后丢失谱面滚动位置的问题。更正错误后会恢复到原谱面位置。
- 修复桌面版打开已保存曲目时，加载背景音乐或时间轴期间误报有未保存更改的问题。载入期间的编辑和需要保存的规则迁移仍会提示保存。
- 提供 Windows x64、Apple 芯片 Mac 和 Intel Mac 的 ZIP 下载及 `SHA256SUMS.txt` 校验文件。Mac 应用使用 ad-hoc 签名，未经 Apple 公证。

### English

- Ctrl-click (Windows) or Command-click (Mac) in the MAIN source to jump to and briefly highlight the corresponding slot in the score.
- Fixed the placement of a standalone continuation line after a secondary chord. The line appears in the Roman numeral row to avoid overlapping the chord.
- Fixed loss of the score's scroll position after repeated rendering errors. The previous position is restored when the errors are corrected.
- Fixed a false unsaved-changes indicator when opening a saved song in the desktop editor while background audio or a timeline is loading. Edits made during loading and ruleset migrations that require saving are still marked as unsaved.
- ZIP downloads are available for Windows x64, Apple silicon Macs, and Intel Macs, with checksums in `SHA256SUMS.txt`. The Mac apps are ad-hoc signed and have not been notarized by Apple.

## v1.1.8

### 简体中文

- 修复桌面版打开已保存曲目时，背景音乐或时间轴载入期间误报有未保存更改的问题。载入期间做出的编辑，以及需要保存的规则迁移，仍会正确显示为未保存。
- 提供 Windows x64、Apple 芯片 Mac 和 Intel Mac 的 ZIP 下载及 `SHA256SUMS.txt` 校验文件。Mac 应用使用 ad-hoc 签名，未经 Apple 公证。

### English

- Fixed a false unsaved-changes indicator when opening a saved song in the desktop editor while background audio or a timeline is loading. Edits made during loading and ruleset migrations that require saving are still marked as unsaved.
- ZIP downloads are available for Windows x64, Apple silicon Macs, and Intel Macs, with checksums in `SHA256SUMS.txt`. The Mac apps are ad-hoc signed and have not been notarized by Apple.
