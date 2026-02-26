# 环境配置说明

## 概述

项目已配置多环境支持，包括开发环境、测试环境和生产环境。每个环境都有独立的API地址配置。

## 环境文件

### 开发环境 (.env.development)
- **API地址**: `/api` (通过代理转发)
- **代理目标**: `http://10.24.24.89:8086/api/`
- **用途**: 本地开发调试

### 测试环境 (.env.test)
- **API地址**: `/api`
- **完整URL**: `https://test-api.luna-system.com/api`
- **用途**: 测试环境部署

### 生产环境 (.env.production)
- **API地址**: `/prod`
- **完整URL**: `https://api.luna-system.com/prod`
- **用途**: 生产环境部署

## 使用方法

### 开发环境
```bash
# 启动开发服务器
npm run dev
# 或
npm run serve
```

### 测试环境
```bash
# 构建测试版本
npm run build:test
```

### 生产环境
```bash
# 构建生产版本
npm run build:prod
# 或
npm run build
```

## 环境变量说明

| 变量名 | 说明 | 开发环境 | 测试环境 | 生产环境 |
|--------|------|----------|----------|----------|
| VUE_APP_BASE_API | API基础路径 | `/api` | `/api` | `/prod` |
| VUE_APP_API_URL | 完整API地址 | - | `https://test-api.luna-system.com/api` | `https://api.luna-system.com/prod` |
| VUE_APP_PROXY_TARGET | 代理目标地址 | `http://10.24.24.89:8086/api/` | - | - |
| VUE_APP_PROXY_ENABLED | 是否启用代理 | `true` | `false` | `false` |
| VUE_APP_TITLE | 应用标题 | `Luna 智能语音系统 - 开发环境` | `Luna 智能语音系统 - 测试环境` | `Luna 智能语音系统` |
| VUE_APP_TIMEZONE | 时区配置 | `America/Mexico_City` | `America/Mexico_City` | `America/Mexico_City` |

## 配置文件

### src/config/env.js
统一的环境配置管理文件，提供：
- 环境配置对象
- 环境判断方法 (`isDev`, `isTest`, `isProd`)
- 所有环境配置的导出

### src/http/axios.js
HTTP请求配置，自动根据环境选择：
- 开发环境：使用代理路径
- 生产/测试环境：使用完整URL

## 自定义配置

如需修改API地址，请编辑对应的环境文件：

1. **修改开发环境代理目标**：
   编辑 `.env.development` 中的 `VUE_APP_PROXY_TARGET`

2. **修改测试环境API地址**：
   编辑 `.env.test` 中的 `VUE_APP_API_URL`

3. **修改生产环境API地址**：
   编辑 `.env.production` 中的 `VUE_APP_API_URL`

## 时区配置

项目支持通过环境变量配置时区，用于 `formatDate` 等日期格式化方法。不同项目/分支可以配置不同的时区。

### 配置方法

在对应的环境文件中（如 `.env.development`、`.env.test`、`.env.production`）添加：

```bash
VUE_APP_TIMEZONE=America/Mexico_City
```

### 支持的时区格式

使用 IANA 时区标识符，常见示例：
- `America/Mexico_City` - 墨西哥城时区
- `America/New_York` - 纽约时区
- `Asia/Shanghai` - 上海时区
- `Europe/London` - 伦敦时区
- `UTC` - 协调世界时

### 使用示例

```javascript
import { formatDate } from '@/utils/date'

// 使用环境配置的时区
const dateStr = formatDate(new Date(), 'YYYY-MM-DD HH:mm:ss')

// 临时使用其他时区（覆盖环境配置）
const dateStr2 = formatDate(new Date(), 'YYYY-MM-DD HH:mm:ss', 'Asia/Shanghai')
```

## 注意事项

1. 环境变量必须以 `VUE_APP_` 开头才能在客户端代码中访问
2. 修改环境配置后需要重启开发服务器
3. 生产环境构建时会自动使用对应的环境配置
4. 代理配置仅在开发环境生效
5. 时区配置默认为 `America/Mexico_City`，可在各环境文件中覆盖

