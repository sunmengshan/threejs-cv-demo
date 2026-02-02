# 轧钢时长分析 - 完整部署指南

## 🎯 已完成的工作

✅ **应用页面已创建**：`index.html` - 轧钢时长分析系统
✅ **配色方案**：银色和浅蓝色，现代专业界面
✅ **功能完整**：输入钢材大小、长度、总量，自动计算轧制时长
✅ **配置文件已准备**：`wrangler.toml`

## 🚨 当前问题

自动部署失败：API Token 权限不足
- Token 缺少访问 `/memberships` 端点的权限
- 需要更新 Token 权限以支持 Cloudflare Pages 操作

## 📋 解决方案（请选择其一）

### 方案一：更新 API Token 权限（推荐，2分钟）

**步骤 1：访问 Token 管理页面**
```
https://dash.cloudflare.com/f50317882b5cb442b422d560725809c0/api-tokens
```

**步骤 2：编辑现有 Token**
- 找到当前使用的 API Token
- 点击 "编辑" 按钮

**步骤 3：添加必要权限**

| 权限类别 | 权限 | 设置 |
|---------|------|------|
| Account | Account | Read |
| User | User | Read |
| Workers | Workers Scripts | Edit |
| Cloudflare Pages | Cloudflare Pages | Edit |
| Zone | Zone | Read |

**步骤 4：保存 Token**
- 保存更新后的 Token

**步骤 5：重新部署**
```cmd
cd D:\threejs-cv-demo
deploy-with-token.bat
```

### 方案二：使用 Cloudflare Dashboard（最简单，3分钟）

**步骤 1：访问 Cloudflare Pages**
```
https://dash.cloudflare.com/f50317882b5cb442b422d560725809c0/pages
```

**步骤 2：创建新项目**
- 点击 "创建项目" 或 "Create a project"
- 选择 "直接上传" 或 "Upload assets"

**步骤 3：配置项目**
- 项目名称：`smsd2026129-demo`
- 或者：`smsd2026129-demo-2`（如果名称被占用）

**步骤 4：上传文件**
- 点击 "浏览文件" 或 "Browse files"
- 选择 `D:\threejs-cv-demo\index.html` 文件
- 点击 "部署" 或 "Deploy"

**步骤 5：访问应用**
- 部署完成后，访问：`https://smsd2026129-demo.pages.dev`
- 或自定义域名

### 方案三：使用 Git 集成（长期推荐，5分钟）

**步骤 1：初始化 Git 仓库**
```cmd
cd D:\threejs-cv-demo
git init
git add .
git commit -m "Initial commit: 轧钢时长分析应用"
```

**步骤 2：推送到 GitHub**
- 在 GitHub 创建新仓库
- 添加远程仓库
- 推送代码

**步骤 3：在 Cloudflare Dashboard 连接 Git**
1. 访问：https://dash.cloudflare.com/f50317882b5cb442b422d560725809c0/pages
2. 点击 "创建项目"
3. 选择 "连接到 Git" 或 "Connect to Git"
4. 授权 GitHub
5. 选择刚创建的仓库
6. 配置构建设置（静态页面，无需构建）
   - 构建命令：留空
   - 输出目录：`.`
7. 点击 "保存并部署"

### 方案四：使用 GitHub Actions（自动化部署，10分钟）

**步骤 1：创建 GitHub 仓库**
- 上传代码到 GitHub

**步骤 2：在 Cloudflare 生成新的 API Token**
1. 访问：https://dash.cloudflare.com/f50317882b5cb442b422d560725809c0/api-tokens
2. 创建新 Token，命名为 "GitHub Actions"
3. 权限：Account (Read), User (Read), Workers Scripts (Edit), Cloudflare Pages (Edit), Zone (Read)
4. 复制生成的 Token

**步骤 3：在 GitHub 配置 Secrets**
1. 访问 GitHub 仓库 Settings → Secrets and variables → Actions
2. 添加两个 Secrets：
   - `CLOUDFLARE_API_TOKEN`：刚才生成的 Token
   - `CLOUDFLARE_ACCOUNT_ID`：`f50317882b5cb442b422d560725809c0`

**步骤 4：创建 GitHub Actions Workflow**
- 我已经为您创建了 `.github/workflows/deploy.yml`
- 提交并推送到 GitHub

**步骤 5：自动部署**
- 每次推送代码到 main 分支，自动部署到 Cloudflare Pages

## 🎨 应用预览

### 功能特性
- ✨ 银色和浅蓝色渐变配色
- 📏 钢材大小输入（mm²）
- 📐 钢材长度输入（m）
- ⚖️ 生产总量输入（吨）
- ⚡ 自动计算轧制时长
- 📊 详细计算参数展示
- 🎯 智能系数调整

### 界面设计
- 现代化卡片式布局
- 响应式设计，支持移动端
- 流畅的动画效果
- 清晰的输入提示和单位显示

### 计算逻辑
```
轧制时长 = (总量 ÷ 单重) × 单件时间 × 效率系数

其中：
- 单重 = 截面面积 × 长度 × 钢材密度 (7850 kg/m³)
- 效率系数根据截面尺寸自动调整（0.5-2.0x）
- 单件时间 = 长度 ÷ 轧制速度 × 效率系数
```

## 📊 部署后的访问地址

部署成功后，您将可以通过以下地址访问：

**主域名：**
```
https://smsd2026129-demo.pages.dev
```

**如果主域名不可用，尝试：**
```
https://smsd2026129-demo-2.pages.dev
https://smsd2026129-demo-3.pages.dev
```

## 🔧 故障排除

### 如果遇到 "项目名称已存在" 错误
- 修改项目名称，例如：`smsd2026129-demo-2`
- 或使用随机名称，如：`smsd2026129-demo-abc123`

### 如果 Token 仍然权限不足
- 创建一个新的 API Token
- 确保包含所有必要的权限（见方案一步骤 3）

### 如果部署超时
- 检查网络连接
- 尝试使用不同的部署方法
- 联系 Cloudflare 支持

## 📞 需要帮助？

如果遇到任何问题，请：
1. 检查 API Token 权限
2. 查看 Cloudflare Dashboard 的错误信息
3. 尝试其他部署方案

---

**推荐使用方案一或方案二，最快最简单！**
