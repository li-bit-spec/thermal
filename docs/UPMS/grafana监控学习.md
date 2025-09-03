# UPMS Grafana监控学习文档

## 1. Grafana监控作用与典型场景
- Grafana用于可视化系统运行状态，UPMS模块通过Prometheus采集Spring Boot Actuator等指标，支持服务健康、性能、业务等多维度监控。
- 典型场景：服务健康监控、接口性能分析、业务告警。

## 2. 主要监控指标与采集方式
- 采集方式：Spring Boot Actuator暴露/actuator/prometheus，Prometheus定时拉取
- 主要指标：JVM、内存、GC、线程、HTTP请求、数据库连接池、业务自定义指标

## 3. 监控集成配置
- Spring Boot配置：
```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  metrics:
    export:
      prometheus:
        enabled: true
```
- Prometheus配置：
```yaml
scrape_configs:
  - job_name: 'upms'
    static_configs:
      - targets: ['localhost:8080']
    metrics_path: '/actuator/prometheus'
```
- Grafana面板：导入官方或自定义大盘

## 4. 典型监控大盘与告警配置
- JVM/系统/HTTP/数据库/自定义业务大盘
- 告警：如接口响应时间、错误率、服务存活等

## 5. 实战开发与运维技巧
- 自定义指标：用`@Timed`、`MeterRegistry`采集业务指标
- 日志监控：可集成Loki等日志系统
- 性能分析：结合大盘、日志、链路追踪定位瓶颈

## 6. 常见问题与排查
| 问题类型         | 排查建议 |
|------------------|----------|
| 指标无数据       | 检查/actuator/prometheus暴露、Prometheus配置 |
| 大盘无显示       | 检查数据源、面板配置 |
| 告警不生效       | 检查告警规则、通知渠道 |

## 7. 进阶用法
- 多环境监控：按环境分组、标签区分
- 分布式追踪：集成Jaeger/Zipkin
- 业务指标采集：埋点、AOP、定时上报

## 8. 参考文档
- [Grafana官方文档](https://grafana.com/docs/)
- [Spring Boot Actuator官方文档](https://docs.spring.io/spring-boot/docs/current/reference/html/actuator.html)
- [Prometheus官方文档](https://prometheus.io/docs/) 