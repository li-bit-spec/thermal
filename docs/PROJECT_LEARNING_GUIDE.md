# 热试验自动化管控系统学习教程

---

## 目录
1. [项目简介与技术架构](#项目简介与技术架构)
2. [项目目录结构与模块说明](#项目目录结构与模块说明)
3. [开发环境准备与工具安装](#开发环境准备与工具安装)
4. [后端开发详解](#后端开发详解)
    - 4.1 [模块功能与结构](#41-模块功能与结构)
    - 4.2 [开发环境与依赖](#42-开发环境与依赖)
    - 4.3 [启动流程与调试](#43-启动流程与调试)
    - 4.4 [典型业务流程](#44-典型业务流程)
    - 4.5 [接口设计与文档](#45-接口设计与文档)
    - 4.6 [认证与安全机制](#46-认证与安全机制)
    - 4.7 [配置与环境管理](#47-配置与环境管理)
    - 4.8 [测试与常见问题](#48-测试与常见问题)
    - 4.9 [进阶开发建议](#49-进阶开发建议)
5. [前端开发详解](#前端开发详解)
6. [Docker与微服务部署](#docker与微服务部署)
7. [性能优化与运维](#性能优化与运维)
8. [常见问题与FAQ](#常见问题与faq)
9. [参考文档与进阶学习](#参考文档与进阶学习)
10. [贡献与协作指南](#贡献与协作指南)

---

## 1. 项目简介与技术架构

### 1.1 项目简介
热试验自动化管控系统采用前后端分离架构，支持热控数据的采集、处理、分析与可视化，适用于工业、航天等多场景。系统包含后端微服务集群和现代化Web前端。

### 1.2 技术架构
- **后端**：Spring Boot 2.7.18、Spring Cloud 2021.0.8、Spring Cloud Alibaba 2021.0.6.1、Spring Security、MySQL、Redis、RabbitMQ、Knife4j、XXL-Job、Spring Boot Admin
- **前端**：Vue 3.5.12、Vite 5.3.3、Element Plus 2.8.6、Pinia、Vue Router、Vue I18n、ECharts、VXE Table、Tailwind CSS、WangEditor
- **基础设施**：MySQL 8.0、Redis 7、InfluxDB 2.7、RabbitMQ 3.12、Nginx、Docker

---

## 2. 项目目录结构与模块说明

详见[项目结构文档](./PROJECT_STRUCTURE.md)。

### 2.1 顶层结构
- `thermal_data_processor_admin/`：后端多模块Maven工程
- `thermal_data_processor_web/`：前端Vite+Vue3工程
- `docs/`：项目文档
- `docker/`：Docker相关配置
- `logs/`、`uploads/`：运行日志与上传目录

### 2.2 后端模块
- `thermal-auth/`：认证中心，负责OAuth2认证、令牌管理、登录登出、验证码等
- `thermal-upms/`：用户权限管理，含用户、角色、权限、菜单、日志等
- `thermal-common/`：公共依赖，含工具包、数据源、日志、MyBatis、OSS、权限、Swagger、XSS等
- `thermal-boot/`：统一启动器，聚合所有服务，负责服务注册、配置中心、健康检查

### 2.3 前端模块
- `src/`：主源码目录，含API、组件、指令、hooks、i18n、layout、router、stores、theme、types、utils、views等
- `public/`：静态资源
- `docker/`：前端镜像打包脚本与配置

---

## 3. 开发环境准备与工具安装

### 3.1 基础环境
- JDK 1.8+（推荐OpenJDK 8/11）
- Node.js >= 18.0.0
- npm >= 8.0.0
- Maven 3.6+
- MySQL 5.7+/8.0+
- Redis 6.0+/7.0+
- Docker Desktop（推荐，含WSL2）

### 3.2 安装与配置
- [Docker 镜像加速配置](./DOCKER_MIRROR.md)
- [Nginx 配置学习](./配置学习/nginx_study.md)
- [MySQL 配置学习](./配置学习/mysql_study.md)
- [Redis 配置学习](./配置学习/redis_study.md)
- [Kafka 配置学习](./配置学习/kafka_study.md)

---

## 4. 后端开发详解

### 4.1 模块功能与结构

本项目后端采用Spring Boot多模块架构，分为认证中心（thermal-auth）、用户权限管理（thermal-upms）、公共模块（thermal-common）、启动模块（thermal-boot）等。各模块职责如下：

| 模块                | 主要职责                                                         | 典型包结构/说明 |
|---------------------|------------------------------------------------------------------|----------------|
| thermal-auth        | OAuth2认证、令牌管理、登录登出、验证码、认证安全扩展             | config, endpoint, support/base, support/core, support/handler, support/filter, support/password, support/sms |
| thermal-upms        | 用户、角色、权限、菜单、日志管理，RESTful接口、Feign、gRPC支持     | api/（DTO/VO/Feign）、biz/（controller/service/mapper/ws/graf等） |
| thermal-common      | 公共工具、全局异常、数据源、日志、MyBatis、OSS、权限、Swagger等   | core, datasource, feign, log, mybatis, oss, security, swagger, xss |
| thermal-boot        | 服务聚合、注册与发现、配置中心、健康检查、统一启动                | bootstrap/ThermalBootApplication.java |

#### 典型包结构示意：
```text
thermal-auth/
├── config/                     # Spring Security & OAuth2配置
├── endpoint/                   # 认证相关REST端点
├── support/
│   ├── base/                  # 通用常量、枚举
│   ├── core/                  # 令牌、验证码等
│   ├── handler/               # 认证增强、授权逻辑
│   ├── filter/                # 自定义过滤器
│   ├── password/              # 密码模式实现
│   └── sms/                   # 短信验证码模式
└── ThermalAuthApplication.java # 启动类
```

更多结构详见[项目结构文档](./PROJECT_STRUCTURE.md)。

---

### 4.2 开发环境与依赖

#### 4.2.1 依赖管理
- 统一使用Maven，父pom统一版本依赖，子模块继承。
- 主要依赖：Spring Boot、Spring Cloud、Spring Security、MyBatis-Plus、Knife4j、Lombok、Redis、RabbitMQ等。
- 依赖声明示例（pom.xml）：
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
<dependency>
    <groupId>com.baomidou</groupId>
    <artifactId>mybatis-plus-boot-starter</artifactId>
    <version>3.5.5</version>
</dependency>
```
- 详见各模块pom.xml。

#### 4.2.2 开发环境建议
- 推荐IDEA，安装Lombok、Spring、MyBatis等插件。
- JDK 1.8+，Maven 3.6+，MySQL 5.7+/8.0+，Redis 6.0+/7.0+。
- 推荐本地安装Nacos、RabbitMQ、InfluxDB等，或用docker-compose一键启动。

---

### 4.3 启动流程与调试

#### 4.3.1 启动后端服务
- 先编译：
```bash
cd thermal_data_processor_admin
mvn clean install
```
- 启动认证中心：
```bash
cd thermal-auth
mvn spring-boot:run
```
- 启动用户中心：
```bash
cd ../thermal-upms/thermal-upms-biz
mvn spring-boot:run
```
- 启动聚合服务（推荐生产）：
```bash
cd ../thermal-boot
mvn spring-boot:run
```
或打包后：
```bash
mvn clean package -DskipTests
java -jar target/thermal-boot.jar
```

#### 4.3.2 调试技巧
- 推荐用IDEA断点调试，配置好application-dev.yml。
- 可用Postman调试接口，或前端联调。
- 日志输出详见logs/目录，或控制台。
- 常用调试端口：4000（后端）、3000（认证中心）、3306/3307（MySQL）、6379（Redis）。

#### 4.3.3 热部署
- 可集成Spring DevTools实现热部署，开发效率更高。

---

### 4.4 典型业务流程

#### 4.4.1 用户登录流程
1. 前端提交用户名、密码（AES加密）到`/oauth/token`。
2. 认证中心（thermal-auth）解密密码，校验验证码，验证用户。
3. 认证通过，生成JWT令牌，返回前端。
4. 前端保存令牌，后续请求带上Authorization头。

流程图：
```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant A as 认证中心
    participant D as 用户中心
    U->>F: 输入账号密码
    F->>A: /oauth/token
    A->>A: 解密密码/校验验证码
    A->>D: 查询用户信息
    D-->>A: 返回用户信息
    A-->>F: 返回令牌
    F->>A: 携带令牌访问受保护接口
```

#### 4.4.2 权限校验流程
- 认证中心发放的令牌，后端各服务通过Spring Security和自定义注解进行权限校验。
- 典型注解：`@PreAuthorize`, `@Secured`, `@Inner`等。

#### 4.4.3 数据流转
- 业务数据通过RESTful接口流转，部分场景用RabbitMQ异步消息。
- 典型场景：用户操作日志、告警推送、定时任务（XXL-Job）。

---

### 4.5 接口设计与文档

- 统一RESTful风格，接口前缀如`/api/`、`/admin/`、`/oauth/`。
- 认证中心接口详见[认证中心API接口文档](./认证中心/认证中心API接口文档.md)。
- 典型接口示例：
```http
POST /oauth/token
Content-Type: application/json
{
  "grant_type": "password",
  "client_id": "client",
  "client_secret": "secret",
  "username": "user",
  "password": "加密密码",
  "code": "验证码",
  "randomStr": "随机串"
}
```
- 业务接口自动生成Knife4j文档，访问`http://localhost:4000/doc.html`。
- 建议接口开发遵循幂等性、状态码规范、错误码统一（详见thermal-common-core/constant/enums）。

---

### 4.6 认证与安全机制

#### 4.6.1 认证机制
- 基于Spring Security OAuth2，支持密码、短信验证码等多种模式。
- 认证流程详见[认证中心核心逻辑分析](./认证中心/认证中心核心逻辑分析.md)。
- 令牌存储支持JWT或Redis，支持刷新、登出、校验。

#### 4.6.2 安全扩展
- 图形验证码、短信验证码、密码加密传输（AES）。
- 自定义过滤器（如PasswordDecoderFilter、ValidateCodeFilter）。
- 细粒度权限控制，支持数据权限、接口权限、菜单权限。
- XSS防护、CSRF防护、接口限流（Sentinel）、日志审计等。

#### 4.6.3 认证配置示例
application.yml：
```yaml
security:
  oauth2:
    authorization:
      server:
        issuer: http://localhost:3000
    client:
      registration:
        thermal-client:
          client-id: thermal
          client-secret: thermal
          authorization-grant-type: authorization_code
          scope: read,write
```

---

### 4.7 配置与环境管理

- 推荐使用Nacos集中配置，支持多环境（dev/test/prod）。
- 典型配置项：数据库、Redis、RabbitMQ、服务注册、日志、认证参数等。
- 配置文件分层：application.yml（全局）+ application-dev.yml（环境）+ Nacos远程配置。
- 敏感信息建议加密（如jasypt-spring-boot-starter）。
- 详见[认证中心部署配置指南](./认证中心/认证中心部署配置指南.md)。

---

### 4.8 测试与常见问题

#### 4.8.1 单元测试与集成测试
- 推荐用JUnit5+MockMvc进行接口测试。
- 典型测试代码：
```java
@Test
void testLogin() throws Exception {
    mockMvc.perform(post("/oauth/token")
        .contentType(MediaType.APPLICATION_JSON)
        .content("{...}"))
        .andExpect(status().isOk());
}
```
- 可用Postman、curl等工具做接口回归。

#### 4.8.2 常见问题与排查
| 问题类型         | 排查建议 |
|------------------|----------|
| 端口冲突         | 检查application.yml和docker-compose.yml端口配置 |
| 数据库连接失败   | 检查MySQL服务、账号密码、网络、配置文件 |
| Redis未启动      | 检查Redis服务、密码、配置 |
| Nacos未配置      | 检查Nacos服务、配置文件、网络 |
| 认证失败         | 检查令牌、客户端ID/密钥、密码加密、验证码 |
| 接口跨域         | 检查前后端代理、CORS配置 |

---

### 4.9 进阶开发建议

- 善用IDEA导航、全局搜索、结构视图快速定位业务代码。
- 充分利用公共模块（thermal-common）复用工具、配置、异常、日志等。
- 业务开发优先走RESTful接口，复杂场景可用消息队列（RabbitMQ）或定时任务（XXL-Job）。
- 认证中心扩展可参考support/handler、support/filter等自定义实现。
- 配置管理建议用Nacos，敏感信息加密，环境变量区分。
- 性能调优建议见[性能优化与运维](#性能优化与运维)章节。
- 参考[认证中心核心逻辑分析](./认证中心/认证中心核心逻辑分析.md)、[配置学习](./配置学习/)等文档。

---

## 5. 前端开发详解

### 5.1 目录结构与模块说明
详见[项目结构文档](./PROJECT_STRUCTURE.md)

### 5.2 开发流程
```bash
cd thermal_data_processor_web
npm install
npm run dev
```
访问 http://localhost

### 5.3 构建与部署
```bash
npm run build
```
产物位于`dist/`目录，可用于Docker镜像打包

### 5.4 调试与接口联调
- 通过`vite.config.ts`配置代理，支持本地前后端联调
- API接口统一封装于`src/api/`目录

### 5.5 常见问题
- 依赖安装失败、端口占用、接口跨域、构建报错等
- 详见[FAQ章节](#常见问题与faq)

---

## 6. Docker与微服务部署

### 6.1 一键部署
```bash
# 环境初始化
setup.bat
# 一键部署
deploy.bat
```

### 6.2 docker-compose编排
详见`docker-compose.yml`，主要服务：
- MySQL、Redis、InfluxDB、RabbitMQ
- 后端服务（thermal-backend）
- 前端服务（thermal-frontend）

### 6.3 各服务说明
- 端口映射、依赖关系、健康检查、日志挂载、数据持久化
- 镜像加速详见[DOCKER_MIRROR.md](./DOCKER_MIRROR.md)
- Nginx配置详见[nginx_study.md](./配置学习/nginx_study.md)
- MySQL、Redis、InfluxDB、RabbitMQ配置详见对应学习文档

### 6.4 手动部署与调试
- 支持传统独立部署，详见[DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md)
- 各服务可单独启动与调试

---

## 7. 性能优化与运维

### 7.1 MySQL 优化
详见[mysql_study.md](./配置学习/mysql_study.md)

### 7.2 Redis 优化与性能测试
详见[redis_study.md](./配置学习/redis_study.md)、[redis_performance_testing_guide.md](./配置学习/redis_performance_testing_guide.md)

### 7.3 Kafka 优化
详见[kafka_study.md](./配置学习/kafka_study.md)

### 7.4 Nginx 优化
详见[nginx_study.md](./配置学习/nginx_study.md)

### 7.5 监控与日志
- 推荐使用Spring Boot Admin、Prometheus、Grafana等
- 日志统一挂载至`logs/`目录

---

## 8. 常见问题与FAQ

### 8.1 端口冲突
- 检查`docker-compose.yml`和本地端口占用，必要时修改端口映射

### 8.2 内存不足
- 增加Docker Desktop分配内存，建议8GB+

### 8.3 服务启动失败
- 查看容器日志`docker-compose logs [服务名]`
- 检查依赖服务是否正常启动

### 8.4 数据库连接问题
- 检查MySQL/Redis服务状态、账号密码、网络连通性

### 8.5 密码安全
- 生产环境请修改所有默认密码（MySQL、Redis、InfluxDB、RabbitMQ等）

### 8.6 其他
- 详见各模块README和docs目录FAQ

---

## 9. 参考文档与进阶学习
- [项目结构详解](./PROJECT_STRUCTURE.md)
- [Docker 部署完整教程](./DOCKER_DEPLOYMENT.md)
- [快速启动指南](./QUICK_START.md)
- [Docker 镜像加速器配置](./DOCKER_MIRROR.md)
- [认证中心API接口文档](./认证中心/认证中心API接口文档.md)
- [认证中心核心逻辑分析](./认证中心/认证中心核心逻辑分析.md)
- [认证中心部署配置指南](./认证中心/认证中心部署配置指南.md)
- [Nginx 配置学习](./配置学习/nginx_study.md)
- [MySQL 配置学习](./配置学习/mysql_study.md)
- [Redis 配置学习](./配置学习/redis_study.md)
- [Redis 性能测试指南](./配置学习/redis_performance_testing_guide.md)
- [Kafka 配置学习](./配置学习/kafka_study.md)

---

## 10. 贡献与协作指南
- 贡献代码请先阅读[项目结构文档](./PROJECT_STRUCTURE.md)
- 提交PR需附详细说明，保持文档同步
- 参与文档、配置、代码优化均欢迎

---

> 文档版本：v1.0  
> 更新时间：2024-06-25
