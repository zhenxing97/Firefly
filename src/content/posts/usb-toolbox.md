---
title: U 盘工具箱 v1.0.0｜备份、格式化、改卷标和安全弹出
published: 2026-12-17
description: Windows 便携工具，把 U 盘文件打包成桌面 ZIP，支持大容量 FAT32、exFAT 和 NTFS。附操作截图、使用说明与开发记录。
image: ./images/usb-toolbox/02_main_two_drives.png
tags: [Windows, U 盘, Python, 独立开发]
category: 技术随笔
draft: false
slug: usb-toolbox
---

免安装、打开即用的 Windows 桌面小工具：**自动检测 U 盘 → 打包备份到桌面 → 格式化（含 >32GB FAT32）→ 修改卷标 → 安全弹出（被占用时可强制解除占用）**。界面简洁，全部操作在本机完成，不联网、不上传数据。

[下载 Windows 便携版（38.97 MiB）](/usb-toolbox/usb-toolbox-1.0.0.exe) · [查看软件介绍](/software/#usb-toolbox) · [跳到界面预览](#10-界面预览)

> 适用于 64 位 Windows 10 / 11，启动时会请求管理员权限。**格式化会清空所选 U 盘。** 请先核对盘符和容量，检查备份结果中的跳过项，并打开 ZIP 确认重要文件可读。强制弹出前请先保存文件、停止写入。

![主界面](./images/usb-toolbox/02_main_two_drives.png)

---

## 1. 交付产物

本文整理自项目 README。下表列出项目构建产物，本站提供便携版和 fat32format 配套源码包。文中的测试结果来自原项目记录。

| 产物 | 路径 | 大小 | SHA-256 |
|---|---|---|---|
| 单文件便携版（免安装，双击即用） | `release/U盘工具箱_v1.0.0_便携版.exe` | 38.97 MB | `48e6e1b506cf03b9c9c3fa5940bb14cc20661bddaf33e09f27908c5905157ae4` |
| 标准安装包（向导 + 快捷方式 + 卸载） | `release/U盘工具箱_v1.0.0_安装包.exe` | 38.85 MB | `2470eb4dc46556b5ca2417275d2734d282ab73cc2e65e541fa4c62fc5239dbea` |
| 大容量 FAT32 引擎（随 exe 内嵌） | `app/bin/fat32format.exe` | 158,208 B | `38d62a2236cad1bdc9868fdb4f619db069bd77f6a3c02491458962fdd43dbb19` |
| fat32format 对应源码与 GPL 许可证 | `docs/fat32format-源码与许可证.zip` | 23,357 B | `d93fb64804961ec41a651bc9e47c34eff4a491207130cdcdc751aa25b94404be` |

配套文档：`docs/使用说明.txt`、`docs/协议与免责声明.txt`、`docs/第三方组件声明.txt`、`docs/测试报告.md`、`./images/usb-toolbox/`。

> 程序带 `requireAdministrator` 清单：启动时 Windows 会弹出 UAC 提权确认（格式化/改卷标必须管理员权限）。便携版无需安装；安装包卸载后不会残留文件或注册表项（已实测）。

---

## 2. 技术选型

| 决策点 | 方案 | 理由 |
|---|---|---|
| 界面框架 | **Python 3.11 + PySide6 6.12（Qt Widgets，仅 Essentials）** | 原生高 DPI 支持、抗锯齿自绘、字体清晰；相比 Tkinter 视觉效果与可维护性明显更好；相比 C#/WinForms 无需额外运行时，配合 PyInstaller 仍可单文件交付 |
| 打包 | **PyInstaller 6.22（onefile + windowed + `--uac-admin`）** | 单 exe 便携；自动提取 Qt 插件与内嵌资源 |
| 磁盘检测/校验 | **Win32 API（ctypes）**：`GetDriveTypeW`、`IOCTL_STORAGE_QUERY_PROPERTY`、`IOCTL_VOLUME_GET_VOLUME_DISK_EXTENTS`、`GetVolumeInformationW` | 不依赖 WMI/PowerShell，扫描快（毫秒级），可在安全校验中使用设备总线类型与物理磁盘编号 |
| 备份 | Python 标准库 `zipfile` + 自实现流式分块打包 | ZIP64 支持大文件/大归档；按扩展名选择 Deflate/Stored；先写临时文件再原子替换 |
| 格式化（≤32GB 及 NTFS/exFAT） | Windows 自带 `System32\format.com`（`/FS: /Q /Y /V:`） | 系统原生、稳定，列表参数调用、不经过 shell |
| 格式化（>32GB FAT32） | **fat32format**（开源 GPL 修改版，使用 Zig 0.13 自源码编译为 x64 PE） | 突破 Windows 自带工具 32GB 限制，默认 32KB 簇，快速格式化，支持最大约 2TB；源码已做一处小改动：移除内部设备路径设置卷标步骤，统一由宿主程序 `SetVolumeLabelW` 设置，支持中文卷标并避免格式化成功却被误报失败 |
| 卷标修改 | `SetVolumeLabelW` + 读回校验 | 原生 Unicode 支持，不格式化、不删除文件 |
| 安装包 | **NSIS 3.11（Unicode，MUI2）** | 安装向导、许可页、组件选择（桌面快捷方式）、开始菜单、添加/删除程序卸载入口一应俱全；中文界面 |

---

## 3. 功能与确认流程

### 3.1 界面
- 深色侧栏（品牌、操作指引、安全校验状态、管理员权限状态）+ 浅色工作区。
- 顶部自动监测状态与「刷新设备」；U 盘列表行显示盘符、卷标、容量/可用空间/文件系统、硬件型号、安全校验徽标；未格式化设备显示「待格式化」。
- 四张操作卡片：备份到桌面、格式化 U 盘、修改卷标、弹出 U 盘；下方进度/结果面板：扫描/打包阶段、百分比、当前文件、字节进度、用时、取消按钮、完成结果与快捷操作。
- 空状态、RAW 设备、非管理员等状态均有对应提示与按钮禁用逻辑（RAW 设备可直接弹出）。

### 3.2 操作与确认矩阵

| 操作 | 第一步 | 二次确认（明确） | 可选修改卷标 |
|---|---|---|---|
| 备份到桌面 | 备份对话框：文件名、保存位置、范围说明、可选「备份完成后同时修改 U 盘卷标」 | 桌面存在同名文件时弹出 **「覆盖桌面上的同名备份？」** 危险确认；取消则回到备份对话框 | 勾选卷标后，开始前弹出**三选一**：`同时修改并备份` / `仅备份，不改卷标` / `返回`；不勾选则绝不触碰卷标 |
| 格式化 U 盘 | 格式化设置：文件系统（FAT32/exFAT/NTFS 卡片）、可选卷标、动态说明 | **二次确认页**：完整列出设备/容量/文件系统变化/卷标/引擎；确认按钮初始禁用并显示倒计时，**3 秒后自动启用**「确认格式化并清除数据」；返回可继续修改设置 | 设置页中「格式化后设置卷标」可勾选/取消；确认页会明确显示新卷标或「不设置（使用系统默认）」 |
| 修改卷标 | 卷标对话框：当前 → 新卷标、字符计数与规则 | 弹出 **「确认修改 U 盘卷标？」** 确认框，说明不会删除文件 | — |
| 弹出 U 盘 | 点击「弹出 U 盘」直接尝试安全弹出（锁定卷 → 卸载卷 → 通知设备弹出） | 未占用时安全弹出无需确认；**若提示 U 盘被占用**，弹出「U 盘正在被占用」确认框：`取消` 保持连接 / 红色 `强制解除占用并弹出` | — |

### 3.3 备份行为
- 默认文件名 `U盘备份_<卷标>_<盘符>_<YYYYMMDD_HHMMSS>.zip`，保存到 `SHGetKnownFolderPath(FOLDERID_Desktop)` 取得的真实桌面（兼容 OneDrive 重定向），可在对话框中修改文件名。
- 打包 U 盘全部用户文件与空文件夹；自动跳过根目录的 `System Volume Information`、`$RECYCLE.BIN`；不跟随符号链接/目录联接，避免循环；支持长路径前缀。
- 单文件打开失败（被占用/无权限）会记录跳过，其余文件继续；读取/写入中途失败则整体中止并清理临时文件。
- **原子替换**：先写 `.<name>.<pid>.<rand>.part`，校验归档中央目录条目数后再 `os.replace`；取消/失败不产生半截 ZIP，不破坏原同名备份。
- 结果面板显示备份文件名、文件数、原始大小、归档大小、用时；有跳过项时可「查看跳过项」；可「打开所在文件夹」直接选中备份文件。

### 3.4 格式化规则
- **FAT32**：`total_bytes > 32 GiB` 自动切换 `fat32format` 大容量引擎（默认 32KB 簇）；`total_bytes > FAT32_MAX_BYTES (≈2TiB-1KB)` 时禁用 FAT32 并提示选择 exFAT/NTFS；单文件最大 4GB 在界面与说明中提示。
- **exFAT / NTFS**：始终使用 `System32\format.com` 快速格式化；NTFS 卷标上限 32 字符，FAT32/exFAT 为 11 字符。
- 格式化后轮询 `GetVolumeInformationW` 确认文件系统切换成功；卷标未生效时用 `SetVolumeLabelW` 补设并读回校验；卷标失败仅作为警告，不否认已完成的格式化。
- `format.com` 与 `fat32format.exe` 均使用参数列表直接启动（`shell=False` 等价），不拼接 shell 命令。

### 3.5 弹出 U 盘与强制解除占用
- **普通安全弹出（`force=False`）**：打开卷句柄 → `FSCTL_LOCK_VOLUME`（重试 3 次；有任何打开的文件会失败）→ `FSCTL_DISMOUNT_VOLUME` → `IOCTL_STORAGE_MEDIA_REMOVAL(FALSE)` → `IOCTL_STORAGE_EJECT_MEDIA` → 关闭句柄并确认卷已消失；若卷级弹出后设备仍在，回退到设备级 `CM_Request_Device_EjectW`（通过 SetupAPI 按物理磁盘号定位设备节点）。
- **占用检测**：锁定/打开卷失败且错误为 `ERROR_ACCESS_DENIED(5)`、`ERROR_SHARING_VIOLATION(32)`、`ERROR_LOCK_VIOLATION(33)` 时，返回 `needs_force=True`，界面弹出「U 盘正在被占用」确认框（红色按钮「强制解除占用并弹出」/「取消」），不会自动中断正在使用 U 盘的程序。
- **强制解除占用并弹出（`force=True`）**：不检查打开的文件，直接 `FSCTL_DISMOUNT_VOLUME` 强制卸载卷（系统会中断占用该卷的句柄与缓存写入），再 `IOCTL_STORAGE_EJECT_MEDIA`；若卷级路径失败或无法打开卷，则回退到 `CM_Request_Device_EjectW` 请求 PnP 弹出。成功后显示“已强制弹出 U 盘”，并提示可能有未写入的未保存数据。
- **失败反馈**：仍无法弹出时显示“弹出 U 盘失败”，“查看详情”给出底层原因；若 PnP 弹出被否决，会尽量显示占用来源（如 `explorer.exe`、服务名等）。
- **安全边界**：弹出前同样调用 `revalidate_target()`；若盘符已被系统盘/固定磁盘占用或 U 盘身份变化则拒绝执行；仅当卷已不存在/未就绪时才视为“已弹出”。

---

## 4. 安全设计（磁盘类型校验与防误操作）

1. **盘符初筛**：仅处理 `GetDriveTypeW == DRIVE_REMOVABLE (2)` 且卷设备可打开的盘符；固定磁盘、网络盘、光驱、内存盘、未就绪盘符不进入列表（系统盘会作为被拒绝项内部记录）。
2. **总线校验**：通过 `IOCTL_STORAGE_QUERY_PROPERTY(StorageDeviceProperty)` 读取 `BusType`，要求 `BusTypeUsb (7)`；SD/MMC、SATA、NVMe、Virtual 等可移动盘符同样被屏蔽。
3. **系统盘屏蔽**：拒绝 `SystemDrive`、Windows 目录、系统目录、Program Files、ProgramData 等所在盘符（默认还包含 `C`）。
4. **物理磁盘比对**：读取系统盘所在物理磁盘编号，拒绝任何位于同一物理磁盘的候选卷；拒绝跨多个物理磁盘的卷（`IOCTL_VOLUME_GET_VOLUME_DISK_EXTENTS`）；拒绝无法确认磁盘/设备编号的设备。
5. **保留盘符**：`A:`、`B:` 直接拒绝。
6. **操作前二次校验（防 TOCTOU）**：`format_drive` 与 `change_volume_label` 在真正执行前重新读取目标并调用 `revalidate_target()`，比对 `identity_key = (盘符, 卷序列号, 容量, 物理磁盘号, 设备号)`；U 盘被拔出、更换或盘符被其他设备占用时立即中止。
7. **备份时可选改卷标**同样经过 `change_volume_label` 的权限、安全校验与读回校验；失败只产生警告，不回滚已完成的备份。
8. **弹出 U 盘**沿用 `revalidate_target()`：系统盘/固定磁盘/身份变化的盘符不会收到任何卸载卷或弹出请求；强制解除占用需用户在明确的红色确认框中确认后才执行。
9. **自动化测试覆盖**：固定磁盘、USB 固定硬盘、SD/MMC/SATA/NVMe/Virtual 总线、系统盘符、同系统物理磁盘、跨盘卷、RAW 设备、身份变化、权限不足、写保护、退出码失败、验证超时、弹出占用/强制弹出/设备级回退等场景。

---

## 5. 项目目录结构

```
usb-toolbox/
├─ app/
│  ├─ main.py                  # 入口：高 DPI、全局 QSS、--self-test 自检
│  ├─ diagnostics.py           # 打包后自检（资源/引擎/扫描/备份）
│  ├─ services.py              # 可注入的服务装配层
│  ├─ core/
│  │  ├─ models.py             # DriveInfo / Options / Result 数据模型与格式化函数
│  │  ├─ winapi.py             # Win32 API 封装（盘符、总线、卷标、桌面路径等）
│  │  ├─ drive_service.py      # 设备发现、安全校验、revalidate_target
│  │  ├─ validation.py         # 卷标/文件名/文件系统/容量的纯函数校验
│  │  ├─ backup_service.py     # 扫描 + ZIP 流式打包（原子替换/取消/跳过/进度）
│  │  ├─ format_service.py     # format.com / fat32format / SetVolumeLabelW 封装
│  │  ├─ eject_service.py      # 安全弹出、强制解除占用、SetupAPI/CM 设备级弹出
│  │  └─ resources.py          # 应用元信息与打包资源路径
│  ├─ ui/
│  │  ├─ theme.py              # 配色、字体、全局 QSS
│  │  ├─ icons.py              # QPainter 矢量线性图标
│  │  ├─ widgets.py            # Logo、复选框、进度条、U 盘行、空状态、文件系统卡片
│  │  ├─ dialogs.py            # 消息/确认/备份/三选一卷标/格式化/二次确认/改卷标对话框
│  │  └─ main_window.py        # 主窗口、侧栏、操作卡片、进度结果面板、后台线程调度
│  └─ bin/fat32format.exe      # 自源码编译的大容量 FAT32 引擎（x64）
├─ assets/                     # app.ico（多尺寸）、app.png、预览图
├─ build/                      # PyInstaller 入口、版本资源、中间产物
├─ installer/UsbToolbox.nsi    # NSIS 安装包脚本
├─ scripts/
│  ├─ make_icon.py             # 生成图标（Pillow，仅构建期）
│  ├─ build_exe.py             # 打包便携版
│  └─ build_installer.py       # 编译安装包
├─ docs/                       # 使用说明、协议、第三方声明、测试报告、截图、fat32format 源码包
├─ tests/                      # 104 个自动化测试
├─ tools/preview_ui.py         # 界面预览/截图脚本（不触碰真实磁盘）
├─ release/                    # 最终交付：便携版 exe + 安装包 exe
└─ README.md
```

完整源码即上述 `app/`、`tests/`、`scripts/`、`installer/`、`tools/` 文件；`vendor/fat32format/`（工作区上一级 `vendor/` 下）保存了 fat32format 的公开源码与许可证。

---

## 6. 开发运行步骤

环境：64 位 Windows 10/11、Python 3.11（需带 tkinter 之外无要求；示例环境已安装 `PySide6-Essentials 6.12.1`、`PyInstaller 6.22.3`、`Pillow`）。

```bat
cd usb-toolbox
python -m pip install PySide6-Essentials pyinstaller Pillow
python -m app.main
```

- 直接运行源码时如未提权：界面可用、备份可用，格式化/改卷标按钮禁用并在侧栏提示“未以管理员运行”。请以管理员身份打开终端后再 `python -m app.main` 进行完整功能测试。
- 源码自检：`python -m app.main --self-test shots\selftest_source.json`
- 自动化测试（104 个，约 18 秒；其中格式化二次确认测试包含真实等待 3 秒倒计时）：

```bat
set QT_QPA_PLATFORM=offscreen
python -m unittest discover -s tests -p "test_*.py"
```

---

## 7. 打包便携版

```bat
python scripts\build_exe.py
```

- 实际调用：`python -m PyInstaller --onefile --windowed --uac-admin --name "U盘工具箱_v1.0.0_便携版" --icon assets\app.ico --version-file build\version_info.txt --add-data "assets\app.ico;assets" --add-binary "app\bin\fat32format.exe;bin" ...`
- 资源嵌入：`assets/app.ico` → 运行时 `_MEIPASS/assets/app.ico`（窗口/对话框图标）；`app/bin/fat32format.exe` → `_MEIPASS/bin/fat32format.exe`（大容量 FAT32 引擎）。`resources.py` 兼容源码与冻结目录。
- 产物：`release/U盘工具箱_v1.0.0_便携版.exe`。常见坑：确保在仓库根目录执行（`--paths`、资源路径均为 `__file__` 推导的绝对路径）；`--uac-admin` 会让普通 `subprocess.Popen` 报 `WinError 740`，这是预期行为，Explorer 双击或 `Start-Process` 会正常触发 UAC；杀软/Defender 误报处理见第 9 节。

---

## 8. 制作安装包

```bat
python scripts\build_installer.py
```

- 脚本会自动为 `.nsi` 与中文文档补 UTF-8 BOM，再调用 `makensis.exe`（默认 `../vendor/nsis/nsis-3.11/makensis.exe`，可用环境变量 `MAKENSIS` 指定）。
- 安装向导（NSIS MUI2，简体中文）：欢迎页 → 许可与免责声明 → 组件选择（桌面快捷方式默认勾选）→ 安装目录（默认 `C:\Program Files\UsbToolbox`）→ 安装 → 完成页（可立即运行、打开使用说明）。
- 安装后写入：`C:\Program Files\UsbToolbox\U盘工具箱.exe`、使用说明、协议、第三方声明、`fat32format-源码与许可证.zip`、`uninstall.exe`；创建所有用户桌面快捷方式、开始菜单快捷方式与卸载入口；在 `HKLM\...\Uninstall\UsbToolbox` 注册卸载信息（DisplayName/Version/Publisher/DisplayIcon/UninstallString 等）。
- 卸载：设置 → 应用 → 已安装的应用 → U 盘工具箱 → 卸载；或开始菜单卸载入口；或 `uninstall.exe /S`。仅删除自己安装的文件、快捷方式与注册表项。
- 已实测：静默安装（退出码 0）→ 文件/快捷方式/注册表齐全 → 安装后的 exe 自检通过 → 静默卸载（退出码 0）→ 安装目录、桌面快捷方式、开始菜单与卸载注册表项全部清除。

---

## 9. 测试与排错

### 9.1 已完成的验证

- **104 个自动化测试全部通过**（`tests/`）：校验规则、设备安全判定、真实目录 ZIP 备份（含哈希逐字节比对、中文/空文件/空目录/被占用文件跳过、覆盖原子性、取消清理、空间不足、卷标回调）、格式化命令构建与状态机（>32GB FAT32 走 fat32format、命令参数、二次校验、退出码/超时/权限/写保护/验证超时/卷标失败降级）、**弹出 U 盘编排（安全弹出锁定/卸载/弹出序列、占用检测、强制卸载不锁定、设备级 `CM_Request_Device_Eject` 回退、失败与否决来源、权限/身份校验，及只读设备节点定位）**、界面全流程（真实窗口 + 真实对话框 + 真实备份服务；备份/覆盖取消与确认/三选一卷标/格式化 3 秒延迟确认/改卷标/**弹出成功/被占用取消/强制弹出/失败/异常**/非管理员/RAW/取消失败等）。
- **冻结产物自检**：便携版与安装后的 exe 均以管理员运行 `--self-test` 通过（退出码 0）：`frozen=true`、`is_admin=true`、图标存在、内嵌 `fat32format.exe` 可执行且构建出 `-y X:` 命令、备份引擎归档/CRC 校验通过、真实扫描正常；弹出组件 IOCTL 常量校验通过，SetupAPI 只读定位到系统磁盘（NVMe）与真实 U 盘（`USBSTOR\DISK&VEN_KINGSTON...`）的设备节点——自检不发送任何锁卷/卸载/弹出请求。
- **真实设备只读检测**：测试期间机器上插入了一块 **F: Kingston DataTraveler 3.0，57.7 GB，FAT32，USB 总线，物理磁盘 1**；源码与冻结 exe 均正确识别，且系统盘 C: 被拒绝；SetupAPI 只读定位到该盘设备节点 `USBSTOR\DISK&VEN_KINGSTON...`。**出于安全考虑，自动化未对该真实 U 盘执行格式化、写入、改卷标、备份到桌面或真实弹出；真实 format.com / fat32format 写盘与真实弹出需在界面中按要求确认后实测。**
- **安装包实测**：见第 8 节。
- 详细测试矩阵见 `docs/测试报告.md`。

### 9.2 需在目标环境/真机确认的边界
- 真实 U 盘上的格式化、改卷标与弹出（含占用时的强制弹出）：需在界面中完成确认流程后实测；尤其强制弹出前请保存占用程序中未保存的数据。建议先备份再做一次真实格式化验证。
- 不同品牌 U 盘主控/写保护开关/杀毒软件占用时的行为；>2TB 设备不支持 FAT32（UI 自动禁用）。
- 仅支持 64 位 Windows 10/11；32 位系统、Windows 7 未支持。
- 卷标字符限制为保守集合（`* ? / \ | . , ; : + = [ ] < > "` 及控制字符被拒绝），与 Windows 资源管理器行为一致或更严格。

### 9.3 Windows Defender / 杀软误报
PyInstaller onefile 与 NSIS 自解压/安装器是启发式误报高发形态，且本程序请求管理员权限，可能被 SmartScreen 提示“未知发布者”或被个别杀软拦截。建议：
1. 正式分发前使用受信任的代码签名证书（EV 代码签名可改善 SmartScreen 声誉）为 `U盘工具箱.exe` 与安装包签名；
2. 向 Microsoft Defender 提交误报（https://www.microsoft.com/en-us/wdsi/filesubmission）或其他厂商误报平台；
3. 企业内按需将程序与安装包加入白名单，并提供 SHA-256 校验值（见第 1 节）供用户核对；
4. 不要使用加壳、改名等方式规避，保持从官方渠道分发与可复现构建。

### 9.4 权限 / DLL / 路径排错清单
| 现象 | 排查 |
|---|---|
| 启动无反应或报 `WinError 740` | 程序要求管理员：用资源管理器双击或 `Start-Process` 启动；脚本中 `subprocess.Popen` 需改用 `ShellExecuteW("runas")` |
| 提示“需要管理员权限” | 右键 exe/快捷方式 → 以管理员身份运行；确认 UAC 未被策略禁用或拒绝 |
| 格式化提示卷被占用 | 关闭打开该 U 盘的资源管理器、播放器、同步盘、杀软扫描窗口后重试；检查写保护开关 |
| 提示缺少 `fat32format.exe` | 确认使用完整 release 产物；不要单独拷贝 PyInstaller 中间目录；重新运行 `scripts\build_exe.py` |
| 桌面备份找不到 | 程序使用 `SHGetKnownFolderPath(FOLDERID_Desktop)`，请检查是否被 OneDrive/组策略重定向；结果面板可点“打开所在文件夹” |
| 图标/界面异常 | 需要 Windows 自带字体 `Microsoft YaHei UI`；Qt 平台插件由 PyInstaller 自动收集，勿手工删除 `_MEIPASS` 内文件 |
| 中文路径/超长路径 | 备份采用扩展路径前缀读取；备份文件名限制 140 字符并校验非法字符与保留名（CON/NUL/COM1 等） |

---

## 10. 界面预览

| 空状态 | 大容量 U 盘选择 FAT32 |
|---|---|
| ![空状态](./images/usb-toolbox/01_main_empty.png) | ![格式化](./images/usb-toolbox/07_format_dialog_fat32_large.png) |

| 备份对话框（可选改卷标） | 三选一卷标确认 |
|---|---|
| ![备份](./images/usb-toolbox/05_backup_dialog.png) | ![卷标选择](./images/usb-toolbox/06_label_choice_dialog.png) |

| 格式化二次确认（3 秒倒计时后启用） | 修改卷标 |
|---|---|
| ![二次确认](./images/usb-toolbox/08_format_confirm_dialog.png) | ![改卷标](./images/usb-toolbox/09_label_dialog.png) |

| 弹出 U 盘：被占用时的强制确认 | 主界面（四张操作卡片） |
|---|---|
| ![占用确认](./images/usb-toolbox/14_eject_busy.png) | ![主界面](./images/usb-toolbox/02_main_two_drives.png) |

| 备份进度 | 备份结果 |
|---|---|
| ![进度](./images/usb-toolbox/03_backup_progress.png) | ![结果](./images/usb-toolbox/04_backup_result.png) |

---

## 11. 第三方组件与许可

[第三方组件声明](/usb-toolbox/credits.txt) · [协议与免责声明](/usb-toolbox/terms.txt) · [fat32format 源码与许可证](/usb-toolbox/fat32format-source.zip)

见 `docs/第三方组件声明.txt` 与 `docs/协议与免责声明.txt`。fat32format 的完整对应源码、GPL 许可证与构建说明随附于 `docs/fat32format-源码与许可证.zip` 与 `vendor/fat32format/`。
