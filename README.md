# dsh-generated-files

**AI 文件足迹 — 一个给 DeepSeek Harness 用的文件追踪插件**

按对话收好 AI 新建或修改过的每一个文件，记录它是哪次对话、什么时候生成、现在还在不在；需要时，一键预览、定位、另存、引用或清理。

`DSH 0.3.0-rc.5` · `MIT License` · `社区插件，非官方` · `Windows 桌面端已验证`

---

## 它解决什么问题？

在 DSH 里，AI 可能在一个对话里连续写十几个文件。过一会儿再想找：

- **哪一次对话**生成了哪些文件？
- 每个文件是**什么时候**生成、最后什么时候改的？
- 文件**还存在吗**？是在工作区里，还是已经被删了？
- 想打开、定位、另存或再引用到对话里，不想重新翻路径？

这个插件在左侧栏加一个「**AI 文件足迹**」入口（英文界面为 **AI File Trail**），把所有记录按对话分组收好：先看目录，再展开某一组查看文件；每个文件都带着时间、状态和可执行的操作。收起 / 展开只是界面折叠，不会删除或移动任何文件。

> 数据只保存在本机，不上传；只记录插件启用之后 DSH 中 AI 的写入，不追溯历史对话。

## 界面

以下为界面展示图，使用示例记录呈现。

![AI 文件足迹主面板](docs/list.png)

每个对话是一张卡片，默认全部收起；标题行始终显示文件数、新建 / 修改数量和最近生成时间，支持全部展开、全部收起并记住选择。

![文件「更多…」菜单](docs/actions.png)

每个仍存在且在工作区内的文件都有「更多…」菜单，把 7 项操作收在一处，不再把按钮排满一行。

![搜索：按关键词筛选并自动展开匹配的对话](docs/search.png)

搜索支持文件名、路径或对话标题。对话标题匹配时保留该组全部文件，其余按文件字段过滤，并自动展开匹配的对话。

![文件状态：新建、修改、文件已不存在、仅记录](docs/status.png)

每个文件行显示新建 / 修改、路径、生成时间、最后修改时间与工具。已不存在的文件标记「文件已不存在」；工作区外的文件标记「仅记录」；这两种情况只保留「移除记录」。

![删除文件前的二次确认](docs/delete-confirm.png)

「删除文件」会先显示二次确认，并说明删除的是整份文件、无法恢复；点「确认删除」才会真正删除，点「取消」不做任何改动。

![清空本对话的文件记录](docs/group-clear.png)

每个对话标题行右侧有「清空本对话」。确认后只移除这个对话下的全部归属记录，不会删除磁盘文件；同一文件若也在其他对话中出现，其他对话的记录保留。取消不做任何改动。

## 功能

- **按对话分组**：左侧栏入口 + 主面板，按对话列出文件；子代理的文件归到主对话组。
- **生成时间线**：每条记录包含文件名、完整路径、所属对话、新建 / 修改状态、首次生成时间、最后修改时间和最近使用的工具。
- **收起 / 展开**：默认全部收起；标题行显示文件数、新建 / 修改数量和最近生成时间；支持「全部展开 / 全部收起」；手动收放选择会记在当前浏览器里，搜索时自动展开有匹配文件的对话。升级到 1.2.1 后会忽略旧版的展开记忆，首次打开即为全部收起；之后仍会记住你手动展开或收起的选择。
- **搜索与刷新**：按文件名、路径或对话标题搜索；可手动刷新，面板打开时会自动轮询更新。
- **状态识别**：文件仍存在、已不存在、是否在工作区内都有标记；已不存在或工作区外的文件只保留「移除记录」。
- **7 项文件操作**：

  | 操作 | 说明 |
  |---|---|
  | 在侧边栏打开 | 切回文件所属对话，用 DSH 自带的文件预览在右侧栏打开 |
  | 在浮窗中打开 | 切回所属对话，用 DSH 自带的浮窗预览打开 |
  | 在文件夹中显示 | 调用系统文件资源管理器，定位到该文件；仅桌面端 |
  | 使用默认应用打开 | 用系统文件关联打开；仅桌面端 |
  | 另存为 / 下载 | 桌面端弹出系统「另存为」对话框；浏览器端自动降级为下载 |
  | 添加到对话 | 切回所属对话并把该文件作为 `@` 引用插入输入框，不自动发送 |
  | 复制路径 | 复制完整路径到剪贴板 |

- **记录管理**：
  - 「清空本对话」：移除这个对话下的全部文件归属记录（含子代理归到本对话的记录），**不删除磁盘文件**；同一文件在其他对话中的关联保持不动，其他对话不受影响；需要二次确认，清空后无法恢复这些归属记录；
  - 「移除记录」：只从列表里移除，不删除文件；
  - 「删除文件」：仅对工作区内仍存在的文件可用，需要二次确认，永久删除且不进回收站；
  - 删除前会实时校验工作区根目录与真实路径，只允许删除工作区内的普通文件或符号链接本身。

## 安装

### 环境要求

- DeepSeek Harness（DSH）**0.3.0-rc.5** 桌面端；
- 在 Windows 桌面端完成验证；macOS / Linux 与纯浏览器访问尚未完整测试；
- 不需要 Node.js、不需要构建；本插件是纯 JavaScript bundle，克隆即可使用。

### 步骤

1. 克隆本仓库到本地任意目录：

   ```bash
   git clone https://github.com/Xing3561/dsh-generated-files.git
   ```

2. 在 DSH 中安装这个本地目录：

   - 打开左侧栏「**插件**」页面，通过添加 / 安装本地插件的入口，选择克隆下来的 `dsh-generated-files` 文件夹；
   - 或者让 DSH 里的智能体通过插件管理的 `install_bundle` 安装这个目录的绝对路径。

3. 在插件列表中启用「**AI 文件足迹**」，然后刷新 DSH 页面。

4. 左侧栏出现「**AI 文件足迹**」入口，点击即可使用。插件启用后开始记录，之后的 AI 文件写入会出现在列表里。

> 更新插件：`git pull` 后，在插件页把本插件**停用再启用**（让 DSH 重新加载），并刷新页面。

## 使用说明

### 文件列表

- 点击对话标题行展开 / 收起该对话。
- 「全部展开 / 全部收起」对当前可见（含搜索结果）的对话生效。
- 搜索框支持文件名、路径、对话标题；清空搜索后恢复之前的手动收放状态。
- 每个对话标题行有「清空本对话」：确认后只清空本对话的归属记录，不删除磁盘文件，也不影响其他对话；要删除单个文件请用该文件行的「删除文件」。
- 面板打开时每 5 秒自动刷新一次；也可以点「刷新」立即更新。
- 面板里只显示记录；文件被外部删除后，下一次刷新会标记为「仅记录」，打开类操作自动置灰。

### 「更多…」菜单

对仍存在且在工作区内的文件，点击「更多…」会弹出：

- 在侧边栏打开
- 在浮窗中打开
- 在文件夹中显示
- 使用默认应用打开
- 另存为…
- 添加到对话

菜单外保留常用的「复制路径」「移除记录」「删除文件」。点击空白处、按 `Esc` 或滚动页面会关闭菜单；菜单靠近窗口底部时会自动调整展开方向，避免被遮挡。

### 记录范围

- 从插件**安装并启用之后**开始记录，**不追溯**启用之前的历史对话。
- 只记录 DSH 内 AI 通过工具对文件系统造成的写入（新建 / 修改）。
- `write`、`edit`、`apply_patch` 优先使用工具结果直接识别；其他工具（如 `pwsh`、代码执行和 MCP 工具）通过对比执行前后工作区文件状态来补记。扫描会跳过 `node_modules`、虚拟环境和缓存目录；扫描超出上限时会跳过这一次对比，避免误记。
- 如果命令写到工作区之外，或文件生成后立刻被删除，**可能记录不到**。
- 记录保存在本机 `DSH_HOME`（默认 `~/.dsh`）下的 `generated-files-v1.json`；插件停用或卸载期间不记录。
- 记录不包含文件内容，也不会上传到任何服务器。

## 兼容性与已知边界

- **版本绑定**：适配 **DSH 0.3.0-rc.5**。侧边栏、浮窗、文件预览、另存为、默认应用打开等能力来自 DSH 内部接口；DSH 升级后如果这些接口发生变化，对应菜单项可能失效或需要适配。
- **平台**：当前只在 **Windows 桌面端**完成实测。macOS、Linux 及其他 DSH 版本尚未验证。
- **浏览器访问**：在纯浏览器中打开 DSH 时，「在文件夹中显示 / 使用默认应用打开」等桌面能力会禁用；「另存为」自动降级为下载；记录、搜索、收放、在侧边栏 / 浮窗打开、复制路径、移除记录仍可使用。
- **默认应用**：使用系统文件关联。若 Windows 对 `.js` 等脚本类型弹出「打开文件 - 安全警告」，这是操作系统行为，不是插件绕过或替代的环节。
- **永久删除**：「删除文件」会直接删除真实文件（不进回收站），需要在弹窗中二次确认；请先确认路径和内容。文件已不存在或不在工作区内时，只能「移除记录」。
- **只读下载接口**：`/dsh-generated-files/api/raw` 只允许读取插件已记录的文件，并且只读取普通文件；不会按任意路径读取磁盘。
- **不是官方插件**：本仓库是个人开发的社区项目，与 DeepSeek 官方无隶属、合作或背书关系。详见 [DISCLAIMER.md](DISCLAIMER.md)。

## 隐私

- 不包含遥测、统计或第三方网络请求；插件接口只是 DSH 本机宿主与你当前页面之间的本地通信。
- 所有记录保存在本机；公开的 GitHub 仓库只包含代码、文档和插件自身的界面截图，不包含任何用户对话或文件记录。
- 如需清除本机记录，可删除 `DSH_HOME` 下的 `generated-files-v1.json`（删除前请确认不再需要这些记录）。

## 项目结构

```text
.
├─ index.js            # 主机侧：记录、存储、HTTP 接口、删除校验
├─ client.js           # 客户端：侧边栏入口、面板 UI 与文件操作
├─ lib/core.js         # 记录规范化、持久化、工具与工作区辅助
├─ locale/             # 中文 / 英文界面文案
│  ├─ zh.json
│  └─ en.json
├─ cordis.patch.yml    # DSH 插件挂载入口
├─ package.json        # 包清单与 DSH bundle 声明
├─ icon.svg            # 插件图标
├─ screenshots.json    # 插件市场展示图清单（1–8 张，指向 docs/）
├─ docs/               # README 与插件市场展示图
├─ CHANGELOG.md        # 版本记录
├─ DISCLAIMER.md       # 免责声明
├─ LICENSE             # MIT
└─ README.md
```

## 版本

当前版本 **1.2.4**，更新内容见 [CHANGELOG.md](CHANGELOG.md)。

- **1.2.4**：每个对话新增「清空本对话」——只移除该对话的归属记录，不删除磁盘文件，不影响其他对话；子代理记录随主对话清空；新增展示图。
- **1.2.3**：补充插件市场展示图（搜索、文件状态、删除确认），新增 screenshots.json 展示图清单；功能不变。
- **1.2.2**：显示名称由「AI生成的文件」改为「AI 文件足迹」（英文 **AI File Trail**）；功能与数据格式保持不变。
- **1.2.1**：默认全部收起；手动收放、全部展开 / 全部收起、搜索自动展开保持不变；使用新版展开记忆键，升级后首次打开即全部收起。
- **1.2.0**：新增每个文件的 7 项操作；新增只读下载接口；菜单外保留复制路径、移除记录、删除文件。
- **1.1.0**：按对话收起 / 展开、全部展开 / 全部收起、记忆手动选择、搜索自动展开。
- **1.0.0**：按对话记录与展示 AI 生成 / 修改的文件。

## 贡献

欢迎提交 Issue 反馈问题或提出建议。由于 DSH 内部接口可能随版本变化，提交问题时请附上：

- DSH 版本与操作系统；
- 插件版本（见 `package.json`）；
- 复现步骤与预期结果；
- 如涉及报错，请附面板顶部提示或 DSH 控制台日志（请先去掉个人路径等敏感信息）。

提交 PR 前请确认：

- 不把个人路径、对话记录、token 或截图中的隐私信息带进仓库；
- 保持 `client.js` / `index.js` 可被 DSH 直接加载（无需构建步骤）；
- 同步更新 README / CHANGELOG（如行为或版本号变化）。

## English

**dsh-generated-files** is a community plugin for DeepSeek Harness (DSH). It adds an **AI File Trail** entry to the left sidebar, groups files created or modified by AI by conversation, records generation and last-modified times, and shows whether each file still exists. Conversations can be collapsed or expanded (all conversations are collapsed by default, with expand-all / collapse-all and remembered choices), and files can be searched.

For each existing file inside the workspace, the **More…** menu opens it in the sidebar or a floating window, reveals it in its folder, opens it with the default app, saves it as / downloads it, or adds it to the chat input as a reference. Copy path, remove record, and delete file (with confirmation) stay outside the menu. Missing files or files outside the workspace only keep the remove-record action.

Each conversation header also offers **Clear conversation**, which removes only that conversation’s attribution records after confirmation — files on disk and records in other conversations stay untouched. Subagent records are cleared together with their root conversation.

Tracking starts when the plugin is enabled and does not backfill old conversations. Records stay on this machine. Tested on **DSH 0.3.0-rc.5 (Windows desktop)**; other DSH versions and platforms are untested. This is not an official DeepSeek plugin: it relies on internal DSH APIs that may change, and is provided **as is** without warranty. See [DISCLAIMER.md](DISCLAIMER.md) and [LICENSE](LICENSE).

## 许可证

[MIT License](LICENSE) © 2026 Xing3561
