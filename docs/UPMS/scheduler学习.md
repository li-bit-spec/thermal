# UPMS 定时任务（Scheduler）学习文档

## 1. 定时任务作用与典型场景
- 定时任务用于自动化周期性业务处理，UPMS模块通过XXL-Job或Spring Scheduler实现数据同步、定期清理、统计分析等。
- 典型场景：定时同步外部数据、定期清理历史数据、定时统计报表。

## 2. 主要包结构与类说明
- 位置：`thermal-upms-biz/src/main/java/com/szts/thermal/admin/scheduler/`
- 主要类：如`DataSyncJob`、`CleanHistoryJob`等

## 3. 典型定时任务实现
- XXL-Job：分布式任务调度平台，支持任务注册、分片、失败重试
- Spring Scheduler：轻量级定时任务，适合单体/简单场景

## 4. 任务注册、调度、执行流程
- XXL-Job：任务注册到调度中心，调度中心分发到执行器，执行器回报结果
- Spring Scheduler：通过`@Scheduled`注解注册，Spring容器自动调度

## 5. 任务参数、日志、失败重试、告警机制
- 支持任务参数配置、执行日志记录、失败自动重试、异常告警

## 6. 实战开发与调试技巧
- 本地调试：可用mock数据、手动触发任务
- 任务测试：建议单元测试+集成测试
- 分布式调度：建议用XXL-Job，支持多实例、分片

## 7. 常见问题与排查
| 问题类型         | 排查建议 |
|------------------|----------|
| 任务未执行       | 检查调度中心、执行器、任务注册 |
| 日志无记录       | 检查日志配置、任务实现 |
| 失败未重试       | 检查重试配置、异常处理 |

## 8. 进阶用法
- 动态任务：支持任务动态注册、修改、删除
- 分布式任务：多实例分片、负载均衡
- 任务依赖：任务链路、前后置依赖
- 任务监控：集成Prometheus、Grafana监控任务状态

## 9. 参考文档
- [XXL-Job官方文档](https://www.xuxueli.com/xxl-job/)
- [Spring Scheduler官方文档](https://docs.spring.io/spring-framework/docs/current/reference/html/integration.html#scheduling)
- [UPMS模块源码 scheduler目录] 