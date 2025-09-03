# 热试验自动化管控系统

## 项目简介
本项目是一个热试验自动化管控系统，采用前后端分离架构，包含后端管理系统和前端Web应用。

## 技术架构

### 后端技术栈
- 核心框架：Spring Boot 2.7.18
- 微服务框架：Spring Cloud 2021.0.8
- 微服务治理：Spring Cloud Alibaba 2021.0.6.1
- 安全框架：Spring Security
- 数据库：MySQL
- 缓存：Redis
- 消息队列：RabbitMQ
- 文档工具：Knife4j 3.0.5
- 任务调度：XXL-Job 2.4.0
- 监控：Spring Boot Admin 2.7.15

### 前端技术栈
- 核心框架：Vue 3.5.12
- 构建工具：Vite 5.3.3
- UI框架：Element Plus 2.8.6
- 状态管理：Pinia 2.2.6
- 路由：Vue Router 4.4.5
- 国际化：Vue I18n 9.14.1
- 图表：ECharts 5.5.1
- 表格：VXE Table 4.10.5
- 样式：Tailwind CSS 3.4.14
- 编辑器：WangEditor 5.1.23

## 项目结构

### 后端结构 (thermal_data_processor_admin)
```
thermal_data_processor_admin/
├── thermal-auth/        # 认证中心
├── thermal-upms/        # 用户权限管理
├── thermal-common/      # 公共模块
├── thermal-boot/        # 启动模块
└── pom.xml             # Maven配置文件
```

### 前端结构 (thermal_data_processor_web)
```
thermal_data_processor_web/
├── src/                # 源代码目录
├── public/            # 静态资源
├── docker/            # Docker配置
├── vite.config.ts     # Vite配置
├── package.json       # 项目依赖配置
└── tsconfig.json      # TypeScript配置
```

## 功能模块

### 后端模块
1. 认证中心 (thermal-auth)
   - 用户认证
   - 权限验证
   - 安全控制

2. 用户权限管理 (thermal-upms)
   - 用户管理
   - 角色管理
   - 权限管理
   - 菜单管理

3. 公共模块 (thermal-common)
   - 通用工具类
   - 公共配置
   - 基础服务

4. 启动模块 (thermal-boot)
   - 应用启动配置
   - 服务注册与发现
   - 配置中心集成

### 前端模块
1. 用户界面
   - 登录认证
   - 权限控制
   - 国际化支持

2. 数据展示
   - 表格管理
   - 图表展示
   - 文档预览

3. 系统功能
   - 用户管理
   - 角色管理
   - 权限管理
   - 菜单管理

## 开发环境要求
- JDK 1.8+
- Node.js >= 18.0.0
- npm >= 8.0.0
- Maven 3.6+
- MySQL 5.7+
- Redis 6.0+
- Docker (可选)

## 快速开始
1. 克隆项目
2. 后端启动
   ```bash
   cd thermal_data_processor_admin
   mvn clean install
   ```
3. 前端启动
   ```bash
   cd thermal_data_processor_web
   npm install
   npm run dev
   ```

## 部署说明

### Docker 部署（推荐）
项目支持 Docker 容器化部署，包含完整的微服务架构：

#### 快速开始
```bash
# 1. 克隆项目
git clone [项目地址]
cd thermal_data_processor

# 2. 环境初始化（首次部署）
setup.bat

# 3. 一键部署（Windows）
deploy.bat

# 4. 访问服务
# 前端: http://localhost
# 后端: http://localhost:4000
```

#### 服务组件
- **前端服务**: Vue 3 + Nginx (端口: 80)
- **后端服务**: Spring Boot (端口: 4000)
- **数据库**: MySQL 8.0 (端口: 3306)
- **缓存**: Redis 7 (端口: 6379)
- **时序数据库**: InfluxDB 2.7 (端口: 8086)
- **消息队列**: RabbitMQ 3.12 (端口: 5672/15672)

#### 详细文档
- [Docker 部署完整教程](./DOCKER_DEPLOYMENT.md)
- [快速启动指南](./QUICK_START.md)

### 传统部署
项目也支持传统的独立部署方式，具体配置请参考docker目录下的配置文件。

## 许可证
Apache License 2.0 