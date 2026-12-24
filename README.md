# 期末备考台 · 手机版 v1.4

[下载 Android 安装包](../../raw/mobile/outputs/StudyDesk-1.4.apk) · [下载单文件网页预览](../../raw/mobile/outputs/Mobile-Preview.html)

支持 Android 8.0 及以上。网页预览下载后用浏览器打开。在设置里选择自定义模式，可以整理卡片、合并文件夹、长按排序。练习记录保存在本机。

## 源码

手机网页在 [work/android/site](work/android/site)。在仓库根目录运行 `node work/android/preview-build.cjs` 更新预览。

Android 工程位于 [work/android](work/android)。在 Windows 上安装 JDK 21、Android SDK 35、Build Tools 36.0.0 和 uv，按本机路径调整 build.ps1 后在工程目录运行它。首次构建会生成本地签名，使用新签名无法覆盖安装原签名版本。
