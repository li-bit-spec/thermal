# UPMS Feign接口学习文档

## 1. Feign接口作用与典型场景

- Feign是Spring Cloud体系下的声明式HTTP客户端，UPMS模块通过feign接口对外暴露用户、角色、日志、参数等服务，便于微服务间解耦调用。
- 典型场景：认证中心远程查询用户信息、日志中心记录操作日志、参数中心获取系统参数等。

## 2. 主要包结构与类说明

- 位置：`thermal-upms-api/src/main/java/com/szts/thermal/admin/api/feign/`
- 主要接口：
  - `RemoteUserService`：用户信息服务
  - `RemoteLogService`：日志服务
  - `RemoteDictService`：字典服务
  - `RemoteParamService`：参数服务
  - `RemoteTokenService`：令牌服务
  - `RemoteClientDetailsService`：客户端信息服务

## 3. 典型接口定义与注解说明

```java
@FeignClient(contextId = "remoteUserService", value = ServiceNameConstants.UMPS_SERVICE)
public interface RemoteUserService {
    @NoToken
    @GetMapping("/user/info/query")
    R<UserInfo> info(@SpringQueryMap UserDTO user);
}
```
- `@FeignClient`：声明为feign客户端，`value`为服务名，`contextId`区分不同接口
- `@NoToken`：跳过token校验，适用于未登录场景
- `@GetMapping`/`@PostMapping`：声明HTTP方法和路径
- `@SpringQueryMap`：将DTO参数自动拼接为查询参数

## 4. 请求参数、响应结构、异常处理、调用链路

- 请求参数：支持DTO、基本类型、Map等
- 响应结构：统一为`R<T>`，包含`code`、`msg`、`data`
- 异常处理：支持fallback、全局异常、超时重试
- 调用链路：调用方->feign接口->服务注册中心->目标服务->接口实现

## 5. 服务间调用流程图

```mermaid
graph LR
  A(调用方服务) -- feign接口 --> B(UPMS服务注册中心)
  B -- 负载均衡 --> C(UPMS目标服务实例)
  C -- 业务处理 --> D(数据库/缓存等)
  C -- 响应 --> A
```

## 6. 实战开发与调试技巧（结合本项目）

- 本地mock：可用`@Profile`或mock server模拟接口，或在`thermal-upms-biz`模块中实现mock controller进行联调。
- 接口联调：建议先用Postman调试UPMS的REST接口（如`/user/info/query`），再通过feign接口联调。
- 超时重试：可通过在`thermal_data_processor_admin/thermal-boot/src/main/resources/application.yml`或Nacos配置中心设置如下：

```yaml
feign:
  client:
    config:
      default:
        connectTimeout: 5000
        readTimeout: 10000
        loggerLevel: full
        retryer:
          period: 100
          maxPeriod: 1000
          maxAttempts: 3
```
- 日志：在`application.yml`中设置`logging.level.com.szts.thermal.admin.api.feign=DEBUG`，可输出feign请求详情，便于排查问题。
- 服务注册与发现：依赖Nacos，服务名需与`@FeignClient`的`value`保持一致，相关配置在`spring.cloud.nacos.discovery`下。
- 典型业务：如认证中心通过`RemoteUserService`远程获取用户信息，日志中心通过`RemoteLogService`记录操作日志。
- 代码路径：所有feign接口定义在`thermal-upms-api/src/main/java/com/szts/thermal/admin/api/feign/`，实际调用可在`thermal-upms-biz`的service、controller中追踪。

## 7. 常见问题与排查

| 问题类型         | 排查建议 |
|------------------|----------|
| 404/405错误      | 检查接口路径、HTTP方法、服务注册名 |
| 超时/无响应      | 检查目标服务健康、网络、超时配置 |
| token校验失败    | 检查@NoToken注解、token传递 |
| 参数丢失         | 检查DTO、@SpringQueryMap、参数名 |

## 8. 进阶用法（结合本项目扩展点）

- fallback实现：在`RemoteUserService`接口上加`fallback = RemoteUserServiceFallback.class`，并实现降级逻辑，提升系统容错性。
- 拦截器：可在`thermal-common-security`模块自定义feign拦截器，实现请求签名、日志、灰度流量等。
- 负载均衡：项目通过Nacos实现多实例负载均衡，相关配置可在`spring.cloud.nacos.discovery`下调整。
- 灰度发布：结合Nacos权重、路由规则实现流量灰度，适合大促、灰度升级等场景。

## 9. 参考文档
- [Spring Cloud OpenFeign官方文档](https://docs.spring.io/spring-cloud-openfeign/docs/current/reference/html/)
- [UPMS模块源码 feign目录] 