# 轧钢时长分析 - 部署指南

## 当前状态

✅ 应用页面已创建完成
✅ 配置文件已准备
❌ 自动部署失败（API令牌权限不足）

## 手动部署步骤

### 方案一：使用 Cloudflare Dashboard（最简单）

1. 访问 https://dash.cloudflare.com/f50317882b5cb442b422d560725809c0/pages
2. 点击 "创建项目"
3. 选择 "直接上传"
4. 项目名称：`smsd2026129-demo`
5. 上传 `index.html` 文件
6. 部署完成后，访问 https://smsd2026129-demo.pages.dev

### 方案二：使用 Git 集成

1. 将项目上传到 GitHub
2. 在 Cloudflare Dashboard 中选择 "连接到 Git"
3. 选择你的 GitHub 仓库
4. 配置构建设置（静态页面，无需构建）
5. 部署

### 方案三：更新 API Token 权限

1. 访问 https://dash.cloudflare.com/f50317882b5cb442b422d560725809c0/api-tokens
2. 找到当前的 API Token
3. 编辑并添加以下权限：
   - Account: Read
   - User: Read
   - Workers Scripts: Read & Edit
   - Cloudflare Pages: Edit
   - Zone: Read
4. 保存后重新运行部署命令

### 方案四：重新登录（推荐）

由于系统环境变量冲突，请按以下步骤操作：

1. **关闭所有终端窗口和命令提示符**
2. 打开一个新的命令提示符（不是在这个对话中）
3. 运行以下命令：
   ```
   npx wrangler logout
   npx wrangler login
   ```
4. 在浏览器中完成 OAuth 授权
5. 授权完成后，运行：
   ```
   cd D:\threejs-cv-demo
   npx wrangler pages deploy . --project-name=smsd2026129-demo --branch=main
   ```

## 应用预览

您的应用包含：
- 银色和浅蓝色配料的现代界面
- 钢材大小、长度、总量的输入框
- 自动计算轧制时长
- 详细的计算说明和参数展示

部署完成后，您将可以访问：
https://smsd2026129-demo.pages.dev

## 注意事项

- 请确保 API Token 有足够的权限
- 项目名称 `smsd2026129-demo` 已预留
- 如果项目名称被占用，可以使用 `smsd2026129-demo-2` 或其他名称
