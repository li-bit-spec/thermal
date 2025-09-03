# 热试验自动化管控系统 - Docker 快速启动指南

## 🚀 快速开始

### 前置要求
- Windows 10/11
- Docker Desktop 已安装并运行
- 8GB+ 内存，50GB+ 可用磁盘空间

### 一键部署

1. **克隆项目**
   ```bash
   git clone [项目地址]
   cd thermal_data_processor
   ```

2. **初始化环境（首次部署必需）**
   ```cmd
   # 下载 Docker 镜像和创建目录结构
   setup.bat
   ```

3. **运行部署脚本**
   ```cmd
   # 双击运行或在命令行执行
   deploy.bat
   ```

4. **等待部署完成**
   - 脚本会自动构建后端应用
   - 按顺序启动所有服务
   - 检查服务健康状态

### 访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端应用 | http://localhost | Vue 3 Web 应用 |
| 后端API | http://localhost:4000 | Spring Boot API |
| API文档 | http://localhost:4000/doc.html | Knife4j 接口文档 |
| MySQL | localhost:3306 | 数据库（用户: root, 密码: 123qwe!@#） |
| Redis | localhost:6379 | 缓存（密码: 123qwe!@#） |
| InfluxDB | http://localhost:8086 | 时序数据库 |
| RabbitMQ | http://localhost:15672 | 消息队列管理界面 |

### 停止服务

```cmd
# 双击运行或在命令行执行
stop.bat
```

## 🔧 手动部署

如果自动脚本不可用，可以手动执行以下步骤：

### 1. 环境初始化
```bash
# 下载 Docker 镜像
setup.bat
```

### 2. 构建后端
```bash
cd thermal_data_processor_admin
mvn clean package -DskipTests
cd ..
```

### 3. 创建目录
```bash
mkdir logs uploads
```

### 4. 启动服务
```bash
# 启动基础设施
docker-compose up -d thermal-data-processor-mysql thermal-data-processor-redis thermal-data-processor-influxdb thermal-data-processor-rabbitmq

# 等待 2 分钟后启动后端
docker-compose up -d thermal-backend

# 等待 1 分钟后启动前端
docker-compose up -d thermal-frontend
```

## 🐛 常见问题

### 端口被占用
如果遇到端口冲突，修改 `docker-compose.yml` 中的端口映射：
```yaml
ports:
  - "8080:80"  # 将80端口改为8080
```

### 内存不足
在 Docker Desktop 设置中增加内存分配：
- 右键 Docker Desktop 图标
- Settings → Resources → Memory
- 增加到 8GB 以上

### 服务启动失败
查看服务日志：
```bash
docker-compose logs [服务名]
```

常见服务名：
- `thermal-backend`
- `thermal-frontend`
- `thermal-data-processor-mysql`
- `thermal-data-processor-redis`

## 📝 数据库连接信息

### MySQL
- **主机**: localhost:3306
- **数据库**: thermal_data_processor
- **用户名**: root 或 thermal
- **密码**: 123qwe!@#

### Redis
- **主机**: localhost:6379
- **密码**: 123qwe!@#

### InfluxDB
- **地址**: http://localhost:8086
- **用户名**: admin
- **密码**: 123qwe!@#
- **组织**: szts
- **存储桶**: model

### RabbitMQ
- **管理界面**: http://localhost:15672
- **用户名**: admin
- **密码**: 123456

## 📊 监控和管理

### 查看服务状态
```bash
docker-compose ps
```

### 查看资源使用
```bash
docker stats
```

### 重启特定服务
```bash
docker-compose restart thermal-backend
```

### 查看服务日志
```bash
# 实时查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f thermal-backend
```

## 🔒 安全注意事项

⚠️ **重要**: 生产环境部署时请修改以下默认密码：
- MySQL root 密码: `123qwe!@#`
- Redis 密码: `123qwe!@#`
- InfluxDB 密码: `123qwe!@#`
- RabbitMQ 密码: `123456`

## 📚 更多信息

详细的部署教程请参考：[DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md)

## 🆘 技术支持

如遇到问题，请：
1. 查看详细部署文档
2. 检查 Docker Desktop 是否正常运行
3. 确认端口未被占用
4. 查看容器日志排查问题 