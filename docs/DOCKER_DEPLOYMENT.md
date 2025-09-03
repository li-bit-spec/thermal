# 热试验自动化管控系统 Docker 部署教程

## 目录
- [1. 概述](#1-概述)
- [2. 环境要求](#2-环境要求)
- [3. 项目架构](#3-项目架构)
- [4. 部署前准备](#4-部署前准备)
- [5. Docker 配置](#5-docker-配置)
- [6. 部署步骤](#6-部署步骤)
- [7. 验证部署](#7-验证部署)
- [8. 常见问题](#8-常见问题)
- [9. 运维管理](#9-运维管理)

## 1. 概述

本教程详细介绍如何在 Windows Docker Desktop 环境下部署热试验自动化管控系统。该系统采用微服务架构，包含前端 Web 应用、后端 Spring Boot 服务以及相关中间件。

### 1.1 系统组件
- **前端**：Vue 3 + TypeScript + Element Plus
- **后端**：Spring Boot + Spring Cloud + Spring Security
- **数据库**：MySQL 8.0（关系型数据）+ InfluxDB 2.7（时序数据）
- **缓存**：Redis 7
- **消息队列**：RabbitMQ 3.12
- **反向代理**：Nginx

## 2. 环境要求

### 2.1 硬件要求
- **CPU**：4核及以上
- **内存**：8GB 及以上
- **磁盘**：50GB 可用空间
- **网络**：稳定的互联网连接

### 2.2 软件要求
- **操作系统**：Windows 10 专业版/企业版或 Windows 11
- **Docker Desktop**：4.20+ 版本
- **WSL2**：Windows Subsystem for Linux 2
- **Git**：版本控制工具

### 2.3 Docker Desktop 安装
1. 从 [Docker 官网](https://www.docker.com/products/docker-desktop/) 下载 Docker Desktop for Windows
2. 运行安装程序，确保启用 WSL2 集成
3. 重启计算机
4. 验证安装：
   ```powershell
   docker --version
   docker-compose --version
   ```

## 3. 项目架构

### 3.1 容器架构图
```
┌─────────────────────┐    ┌─────────────────────┐
│   Frontend (Vue3)   │    │  Backend (Spring)   │
│     Port: 80/443    │    │     Port: 4000      │
└─────────────────────┘    └─────────────────────┘
           │                          │
           └──────────┬─────────────────┘
                      │
    ┌─────────────────────────────────────────────┐
    │              中间件层                        │
    ├─────────────┬─────────────┬─────────────────┤
    │   MySQL     │   Redis     │   InfluxDB      │
    │  Port:3306  │  Port:6379  │   Port:8086     │
    └─────────────┴─────────────┴─────────────────┘
                      │
              ┌─────────────────┐
              │    RabbitMQ     │
              │  Port:5672/15672│
              └─────────────────┘
```

### 3.2 网络配置
- **网络名称**：thermal-network
- **网络类型**：bridge
- **IP 段**：172.18.0.0/16（Docker 自动分配）

## 4. 部署前准备

### 4.1 创建必要目录结构
在项目根目录下创建以下目录结构：

```
thermal_data_processor/
├── docker/
│   ├── mysql/
│   │   ├── init/          # 数据库初始化脚本
│   │   └── conf/          # MySQL 配置文件
│   ├── redis/
│   │   └── redis.conf     # Redis 配置文件
│   ├── nginx/
│   │   ├── nginx.conf     # Nginx 主配置
│   │   └── conf.d/        # 站点配置
│   └── ssl/               # SSL 证书（可选）
├── logs/                  # 应用日志
├── uploads/               # 文件上传目录
└── docker-compose.yml     # Docker Compose 配置
```

### 4.2 创建配置文件

#### 4.2.1 MySQL 配置
创建 `docker/mysql/conf/my.cnf`：
```ini
[mysqld]
character-set-server=utf8mb4
collation-server=utf8mb4_unicode_ci
default-time-zone='+8:00'
max_connections=1000
max_allowed_packet=64M
innodb_buffer_pool_size=1G
innodb_log_file_size=256M
slow_query_log=1
slow_query_log_file=/var/log/mysql/slow.log
long_query_time=2
```

#### 4.2.2 Redis 配置
创建 `docker/redis/redis.conf`：
```conf
# 基本配置
bind 0.0.0.0
port 6379
timeout 300
keepalive 60

# 内存配置
maxmemory 512mb
maxmemory-policy allkeys-lru

# 持久化配置
save 900 1
save 300 10
save 60 10000

# 日志配置
loglevel notice
logfile ""

# 安全配置
requirepass 123qwe!@#
```

#### 4.2.3 Nginx 配置
创建 `docker/nginx/nginx.conf`：
```nginx
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log notice;
pid /var/run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;
    
    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for"';
                    
    access_log /var/log/nginx/access.log main;
    
    sendfile on;
    keepalive_timeout 65;
    
    # 启用 gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript 
               application/javascript application/json;
    
    include /etc/nginx/conf.d/*.conf;
}
```

创建 `docker/nginx/conf.d/default.conf`：
```nginx
server {
    listen 80;
    server_name localhost;
    
    # 前端静态文件
    location / {
        root /usr/share/nginx/html;
        index index.html;
        try_files $uri $uri/ /index.html;
    }
    
    # 后端 API 代理
    location /api/ {
        proxy_pass http://thermal-backend:4000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 超时配置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # 文件上传代理
    location /upload/ {
        proxy_pass http://thermal-backend:4000/upload/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # 文件上传大小限制
        client_max_body_size 100M;
    }
}
```

### 4.3 数据库初始化脚本
创建 `docker/mysql/init/01-init.sql`：
```sql
-- 创建数据库
CREATE DATABASE IF NOT EXISTS thermal_data_processor 
    CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE thermal_data_processor;

-- 创建用户（如果不存在）
CREATE USER IF NOT EXISTS 'thermal'@'%' IDENTIFIED BY '123qwe!@#';
GRANT ALL PRIVILEGES ON thermal_data_processor.* TO 'thermal'@'%';
FLUSH PRIVILEGES;

-- 这里可以添加初始化表结构和数据的 SQL 语句
-- 例如：
-- SOURCE /docker-entrypoint-initdb.d/schema.sql;
-- SOURCE /docker-entrypoint-initdb.d/data.sql;
```

## 5. Docker 配置

### 5.1 Dockerfile 优化

#### 5.1.1 后端 Dockerfile 优化
编辑 `thermal_data_processor_admin/thermal-upms/thermal-upms-biz/Dockerfile`：
```dockerfile
FROM registry.cn-hangzhou.aliyuncs.com/dockerhub_mirror/java:1.8-full

# 设置工作目录
WORKDIR /app

# 复制 jar 文件
ARG JAR_FILE=target/thermal-upms-biz.jar
COPY ${JAR_FILE} app.jar

# 创建日志和上传目录
RUN mkdir -p /app/logs /app/upFiles

# 设置时区和 JVM 参数
ENV TZ=Asia/Shanghai
ENV JAVA_OPTS="-Xms512m -Xmx1024m -Djava.security.egd=file:/dev/./urandom"

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -f http://localhost:4000/actuator/health || exit 1

# 暴露端口
EXPOSE 4000

# 启动应用
CMD ["sh", "-c", "sleep 60 && java $JAVA_OPTS -jar app.jar"]
```

#### 5.1.2 前端 Dockerfile 优化
确保 `thermal_data_processor_web/docker/Dockerfile` 内容如下：
```dockerfile
# 构建阶段
FROM node:18-alpine AS build-stage

WORKDIR /app

# 复制依赖文件
COPY package*.json ./
RUN npm ci --only=production

# 复制源代码并构建
COPY . .
RUN npm run build

# 生产阶段
FROM nginx:alpine

# 复制构建文件
COPY --from=build-stage /app/dist /usr/share/nginx/html

# 复制 Nginx 配置
COPY docker/pig-ui.conf /etc/nginx/conf.d/default.conf

# 暴露端口
EXPOSE 80

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]
```

### 5.2 Docker Compose 配置详解

主要的 `docker-compose.yml` 文件已在项目根目录创建，包含以下服务：

1. **thermal-data-processor-mysql**：MySQL 8.0 数据库
2. **thermal-data-processor-redis**：Redis 7 缓存
3. **thermal-data-processor-influxdb**：InfluxDB 2.7 时序数据库
4. **thermal-data-processor-rabbitmq**：RabbitMQ 3.12 消息队列
5. **thermal-backend**：Spring Boot 后端服务
6. **thermal-frontend**：Vue 3 前端服务

## 6. 部署步骤

### 6.1 克隆项目
```powershell
git clone [项目地址]
cd thermal_data_processor
```

### 6.2 环境初始化（首次部署）
```powershell
# 下载必需的 Docker 镜像和创建目录结构
setup.bat
```
> **重要**：首次部署时必须运行此步骤，用于：
> - 下载所需的 Docker 镜像（MySQL、Redis、InfluxDB、RabbitMQ、Nginx、Node.js、Java）
> - 创建必要的目录结构
> - 验证配置文件完整性

### 6.3 构建后端应用
```powershell
cd thermal_data_processor_admin
mvn clean package -DskipTests
cd ..
```

### 6.4 安装前端依赖（可选，Docker 构建时会自动安装）
```powershell
cd thermal_data_processor_web
npm install
npm run build
cd ..
```

### 6.5 启动服务
```powershell
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看服务日志
docker-compose logs -f
```

### 6.6 分步启动（推荐）
为了更好地控制启动顺序，建议分步启动：

```powershell
# 1. 启动基础设施服务
docker-compose up -d thermal-data-processor-mysql thermal-data-processor-redis thermal-data-processor-influxdb thermal-data-processor-rabbitmq

# 2. 等待基础服务启动完成（约 2-3 分钟）
docker-compose logs -f thermal-data-processor-mysql

# 3. 启动后端服务
docker-compose up -d thermal-backend

# 4. 等待后端服务启动完成（约 1-2 分钟）
docker-compose logs -f thermal-backend

# 5. 启动前端服务
docker-compose up -d thermal-frontend
```

## 7. 验证部署

### 7.1 检查容器状态
```powershell
# 查看所有容器状态
docker-compose ps

# 预期输出示例：
#         Name                    Command               State                          Ports
# ------------------------------------------------------------------------------------------------
# thermal-backend           sh -c sleep 60 && java $J ...   Up (healthy)   0.0.0.0:4000->4000/tcp
# thermal-frontend          /docker-entrypoint.sh ngi ...   Up             0.0.0.0:443->443/tcp, 0.0.0.0:80->80/tcp
# thermal-data-processor-mysql    docker-entrypoint.sh mysqld   Up             0.0.0.0:3306->3306/tcp, 33060/tcp
# thermal-data-processor-redis    docker-entrypoint.sh redis ...   Up             0.0.0.0:6379->6379/tcp
# thermal-data-processor-influxdb influxd                      Up             0.0.0.0:8086->8086/tcp
# thermal-data-processor-rabbitmq docker-entrypoint.sh rabbi ...   Up             25672/tcp, 4369/tcp, 5671/tcp, 0.0.0.0:5672->5672/tcp, 0.0.0.0:15672->15672/tcp
```

### 7.2 访问服务

#### 7.2.1 前端应用
- **地址**：http://localhost
- **说明**：Vue 3 前端应用主页

#### 7.2.2 后端 API
- **地址**：http://localhost:4000
- **健康检查**：http://localhost:4000/actuator/health
- **API 文档**：http://localhost:4000/doc.html（Knife4j）

#### 7.2.3 数据库服务
- **MySQL**：localhost:3306
  - 用户名：root / thermal
  - 密码：123qwe!@#
  - 数据库：thermal_data_processor

- **Redis**：localhost:6379
  - 密码：123qwe!@#

- **InfluxDB**：http://localhost:8086
  - 用户名：admin
  - 密码：123qwe!@#
  - 组织：szts
  - 存储桶：model

#### 7.2.4 RabbitMQ 管理界面
- **地址**：http://localhost:15672
- **用户名**：admin
- **密码**：123456

### 7.3 功能验证
1. **前端功能**：
   - 访问 http://localhost，检查页面是否正常加载
   - 测试登录功能
   - 检查各功能模块是否可用

2. **后端功能**：
   - 访问健康检查端点：http://localhost:4000/actuator/health
   - 检查 API 文档：http://localhost:4000/doc.html
   - 测试主要 API 接口

3. **数据库连接**：
   - 使用数据库客户端连接 MySQL
   - 检查数据表是否正确创建
   - 验证数据读写功能

## 8. 常见问题

### 8.1 容器启动失败

**问题**：容器无法启动或启动后立即退出

**解决方案**：
```powershell
# 查看容器日志
docker-compose logs [service_name]

# 查看详细错误信息
docker logs [container_name]

# 重新构建并启动
docker-compose down
docker-compose up --build -d
```

### 8.2 端口冲突

**问题**：端口被占用导致容器启动失败

**解决方案**：
1. 修改 `docker-compose.yml` 中的端口映射
2. 或者关闭占用端口的服务

```powershell
# 查看端口占用
netstat -ano | findstr :80
netstat -ano | findstr :3306

# 修改 docker-compose.yml 中的端口映射
# 例如：将 "80:80" 改为 "8080:80"
```

### 8.3 数据库连接失败

**问题**：后端服务无法连接数据库

**解决方案**：
1. 确保 MySQL 容器已完全启动
2. 检查数据库配置文件
3. 验证网络连通性

```powershell
# 检查 MySQL 容器状态
docker-compose logs thermal-data-processor-mysql

# 测试数据库连接
docker-compose exec thermal-backend ping thermal-data-processor-mysql

# 检查数据库初始化
docker-compose exec thermal-data-processor-mysql mysql -uroot -p123qwe!@# -e "SHOW DATABASES;"
```

### 8.4 内存不足

**问题**：容器因内存不足被系统杀死

**解决方案**：
1. 增加系统内存
2. 调整 JVM 参数
3. 优化 Docker Desktop 设置

```powershell
# 修改 JVM 参数（在 Dockerfile 中）
ENV JAVA_OPTS="-Xms256m -Xmx512m ..."

# 查看系统资源使用情况
docker stats
```

### 8.5 文件权限问题

**问题**：挂载的文件或目录权限不正确

**解决方案**：
1. 在 Windows 上确保 Docker Desktop 有足够权限
2. 检查挂载目录是否存在
3. 使用 WSL2 时注意文件系统权限

```powershell
# 创建必要的目录
mkdir logs uploads

# 设置目录权限（在 WSL2 中）
chmod 755 logs uploads
```

### 8.6 网络连接问题

**问题**：容器间无法通信

**解决方案**：
1. 检查网络配置
2. 确保使用正确的服务名称
3. 验证防火墙设置

```powershell
# 查看网络配置
docker network ls
docker network inspect thermal_data_processor_thermal-network

# 测试容器间连通性
docker-compose exec thermal-backend ping thermal-data-processor-mysql
```

## 9. 运维管理

### 9.1 日常操作命令

#### 9.1.1 服务管理
```powershell
# 启动所有服务
docker-compose up -d

# 停止所有服务
docker-compose down

# 重启特定服务
docker-compose restart thermal-backend

# 查看服务状态
docker-compose ps

# 查看服务日志
docker-compose logs -f [service_name]
```

#### 9.1.2 数据备份
```powershell
# MySQL 数据备份
docker-compose exec thermal-data-processor-mysql mysqldump -uroot -p123qwe!@# thermal_data_processor > backup.sql

# Redis 数据备份
docker-compose exec thermal-data-processor-redis redis-cli --rdb backup.rdb

# InfluxDB 数据备份
docker-compose exec thermal-data-processor-influxdb influx backup /backup --token [your-token]
```

#### 9.1.3 服务更新
```powershell
# 更新代码后重新构建
git pull
docker-compose down
docker-compose up --build -d

# 仅更新特定服务
docker-compose up --build -d thermal-backend
```

### 9.2 监控和诊断

#### 9.2.1 资源监控
```powershell
# 查看容器资源使用情况
docker stats

# 查看系统资源
docker system df

# 清理未使用的资源
docker system prune -a
```

#### 9.2.2 健康检查
```powershell
# 检查所有服务健康状态
docker-compose ps

# 检查特定服务健康状态
docker inspect --format='{{.State.Health.Status}}' thermal-backend

# 手动执行健康检查
docker-compose exec thermal-backend curl -f http://localhost:4000/actuator/health
```

### 9.3 安全配置

#### 9.3.1 密码管理
- 生产环境中应修改所有默认密码
- 使用 Docker Secrets 或环境变量管理敏感信息
- 定期轮换密码

#### 9.3.2 网络安全
- 限制容器对外暴露的端口
- 使用防火墙规则控制访问
- 启用 SSL/TLS 加密

#### 9.3.3 数据安全
- 定期备份重要数据
- 启用数据库访问日志
- 监控异常访问行为

### 9.4 性能优化

#### 9.4.1 JVM 优化
```dockerfile
# 根据实际内存情况调整 JVM 参数
ENV JAVA_OPTS="-Xms1g -Xmx2g -XX:+UseG1GC -XX:MaxGCPauseMillis=200"
```

#### 9.4.2 数据库优化
- 根据业务需求调整 MySQL 配置参数
- 定期优化数据库索引
- 监控慢查询并优化

#### 9.4.3 缓存优化
- 合理配置 Redis 内存使用策略
- 监控缓存命中率
- 定期清理过期数据

## 10. 总结

本教程详细介绍了热试验自动化管控系统的 Docker 部署过程，包括：

1. **环境准备**：Windows Docker Desktop 安装和配置
2. **架构设计**：微服务容器化架构
3. **配置管理**：各组件配置文件详解
4. **部署实施**：分步部署和验证流程
5. **问题排查**：常见问题和解决方案
6. **运维管理**：日常运维和监控策略

通过遵循本教程，您可以成功地在 Windows Docker Desktop 环境中部署和运行热试验自动化管控系统。

### 10.1 最佳实践建议

1. **资源规划**：根据实际业务需求合理配置容器资源
2. **监控告警**：建立完善的监控和告警机制
3. **备份策略**：制定定期备份和灾难恢复计划
4. **安全管理**：定期更新系统和依赖包，加强安全配置
5. **文档维护**：及时更新部署文档和运维手册

### 10.2 后续改进

1. **高可用部署**：考虑使用 Docker Swarm 或 Kubernetes 实现高可用
2. **CI/CD 集成**：集成持续集成和持续部署流水线
3. **服务网格**：引入 Istio 等服务网格技术
4. **可观测性**：集成 Prometheus、Grafana 等监控工具

---

**技术支持**：如遇到部署问题，请参考项目文档或联系技术支持团队。 