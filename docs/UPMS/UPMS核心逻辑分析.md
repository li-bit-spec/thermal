# 用户权限管理模块（UPMS）核心逻辑分析

## 1. 项目概述

UPMS（User Permission Management System）是热试验自动化管控系统的用户中心，负责用户、角色、权限、菜单、部门、日志等核心业务的管理，支撑微服务架构下的统一用户与权限体系。模块支持RESTful、Feign、gRPC等多种对外接口方式，具备良好的扩展性和安全性。

---

## 2. 架构设计

### 2.1 包结构

```
thermal-upms/
├── thermal-upms-api/     # 对外接口层（Feign/gRPC/DTO/VO/Entity/Enums）
│   └── src/main/java/com/szts/thermal/admin/api/
│       ├── feign/        # Feign接口
│       ├── grpc/         # gRPC接口
│       ├── dto/vo/entity # 数据传输/视图/实体对象
│       ├── enums/        # 业务枚举
│       └── annotation/   # API级注解
├── thermal-upms-biz/     # 业务实现层
│   └── src/main/java/com/szts/thermal/admin/
│       ├── controller/   # REST API控制器
│       ├── service/      # 业务接口与实现
│       ├── mapper/       # MyBatis-Plus Mapper
│       ├── ws/           # WebSocket服务
│       ├── graf/         # Grafana监控相关
│       ├── scheduler/    # 定时任务
│       └── util/         # 工具类
```

### 2.2 核心关系图

```mermaid
graph TD;
  UserController-->|调用|UserService;
  UserService-->|调用|UserMapper;
  UserService-->|调用|RoleService;
  UserService-->|调用|DeptService;
  UserController-->|Feign|RemoteUserService;
  UserController-->|WebSocket|UserWS;
  UserService-->|定时任务|Scheduler;
```

---

## 3. 核心配置

### 3.1 数据源与多环境

- 支持多数据源与动态切换，配置示例：
```yaml
spring:
  datasource:
    dynamic:
      primary: master
      datasource:
        master:
          url: jdbc:mysql://localhost:3306/thermal_db?useUnicode=true&characterEncoding=UTF-8&serverTimezone=Asia/Shanghai
          username: root
          password: password
          driver-class-name: com.mysql.cj.jdbc.Driver
```
- 推荐通过Nacos集中管理配置，支持dev/test/prod多环境。

### 3.2 Nacos配置中心

- 用户、角色、菜单等参数可通过Nacos动态下发，支持热更新。

### 3.3 依赖与插件

- 依赖Spring Boot、MyBatis-Plus、Spring Cloud、Feign、gRPC、RabbitMQ、Knife4j、Lombok等。
- 详见各模块pom.xml。

---

## 4. 主要业务流程

### 4.1 用户管理流程

1. 用户注册/导入 → 用户表写入 → 分配默认角色/部门
2. 用户登录 → 认证中心校验 → 查询用户信息、角色、权限
3. 用户信息修改 → 校验权限 → 更新用户表
4. 用户删除/锁定 → 校验权限 → 逻辑删除/状态变更

#### 伪代码示例
```java
// 用户注册
if (userService.exists(username)) {
  throw new BizException("用户名已存在");
}
userService.save(userDTO);
roleService.assignDefaultRole(userId);
```

### 4.2 角色与权限管理流程

1. 新建/编辑角色 → 角色表写入/更新
2. 分配权限 → 角色-权限关联表写入
3. 分配用户 → 用户-角色关联表写入
4. 权限校验 → 注解/拦截器自动校验

### 4.3 菜单与部门管理流程

- 菜单树结构维护，支持多级菜单、权限分配
- 部门支持多级组织架构，用户可归属多个部门

### 4.4 日志与操作审计

- 通过AOP自动记录操作日志，支持查询、导出

### 4.5 WebSocket与定时任务

- 实时推送（如告警、通知）
- 定时任务（如数据同步、定期清理）

---

## 5. 典型接口说明

### 5.1 Feign接口示例

```java
@FeignClient(contextId = "remoteUserService", value = ServiceNameConstants.UMPS_SERVICE)
public interface RemoteUserService {
    @NoToken
    @GetMapping("/user/info/query")
    R<UserInfo> info(@SpringQueryMap UserDTO user);
}
```

### 5.2 REST接口示例

```java
@RestController
@RequestMapping("/user")
public class SysUserController {
    @GetMapping("/info")
    public R info() { ... }

    @PostMapping
    public R user(@RequestBody UserDTO userDto) { ... }

    @PutMapping
    public R updateUser(@Valid @RequestBody UserDTO userDto) { ... }

    @DeleteMapping
    public R userDel(@RequestBody Long[] ids) { ... }

    @GetMapping("/page")
    public R getUserPage(@ParameterObject Page page, @ParameterObject UserDTO userDTO) { ... }
}
```

#### 请求/响应示例

- 请求：
```http
POST /user
Content-Type: application/json
{
  "username": "test",
  "password": "123456",
  "phone": "13800000000"
}
```
- 响应：
```json
{
  "code": 0,
  "msg": "success",
  "data": true
}
```

### 5.3 gRPC接口

- 支持gRPC服务，适合高性能场景，接口定义见`grpc/`目录。

---

## 6. 安全与权限机制

### 6.1 注解与拦截器

- `@PreAuthorize`：方法级权限校验
- `@Inner`：内部接口跳过认证
- `@Secured`：角色校验
- `@SysLog`：操作日志自动记录

### 6.2 数据权限

- 支持数据权限注解，自动拼接SQL条件
- 典型场景：用户仅能访问本部门数据

### 6.3 接口权限

- 权限点与菜单、角色关联，前端根据权限点动态渲染菜单

---

## 7. 扩展性与插件化

### 7.1 gRPC扩展
- 支持gRPC接口，便于多语言/高性能调用

### 7.2 WebSocket
- 实时推送业务消息，如告警、通知

### 7.3 定时任务
- 集成XXL-Job/Spring Scheduler，支持定时业务

### 7.4 监控与运维
- 集成Grafana/Prometheus，支持业务监控

---

## 8. 监控与运维

### 8.1 日志管理
- 操作日志、登录日志自动记录，支持查询、导出

### 8.2 健康检查
- 支持Spring Boot Actuator健康检查
- 典型端点：`/actuator/health`、`/actuator/info`

### 8.3 接口文档
- 集成Knife4j/SpringDoc，自动生成API文档，访问`/doc.html`

### 8.4 常见问题
| 问题类型         | 排查建议 |
|------------------|----------|
| 用户无法登录     | 检查认证中心与UPMS服务联通、数据库用户状态 |
| 权限不生效       | 检查角色-权限-菜单配置、缓存刷新 |
| 数据库连接失败   | 检查多数据源配置、网络连通性 |
| WebSocket异常    | 检查前端连接、服务端端口 |

---

## 9. 总结

UPMS模块为系统提供了强大、灵活的用户与权限管理能力，支持多种接口协议、丰富的扩展点和完善的安全机制。开发者可基于本模块快速实现企业级权限体系、组织架构、操作审计等功能。

> 文档版本：v1.0  
> 更新时间：2024-06-25 