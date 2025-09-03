# WebSocket压力测试工具

这是一个用于测试WebSocket服务性能和稳定性的工具。它支持多种测试场景，并能生成详细的测试报告。

## 功能特点

1. 支持多种测试场景：
   - 正常负载测试
   - 高并发测试
   - 高频消息测试
   - 长连接稳定性测试
   - 突发流量测试
   - 断线重连测试
   - 大消息测试
   - 混合负载测试

2. 完整的性能指标统计：
   - 连接成功率和时间
   - 消息吞吐量
   - 消息延迟
   - 错误统计
   - 资源使用情况

3. 可视化报告：
   - 图表展示
   - 详细日志
   - 性能指标汇总

## 安装

```bash
cd websocket-test
npm install
```

## 配置

在 `test-scenarios.js` 文件中配置测试场景参数：

- WS_URL：WebSocket服务地址
- CONCURRENT_CONNECTIONS：并发连接数
- TEST_DURATION_SECONDS：测试持续时间
- MESSAGE_INTERVAL_MS：消息发送间隔
- 其他场景特定参数

## 运行测试

1. 运行单个测试场景：

```bash
# 运行正常负载测试
npm run test:normal

# 运行高并发测试
npm run test:concurrency

# 运行高频消息测试
npm run test:frequency

# 运行长连接测试
npm run test:long

# 运行突发流量测试
npm run test:burst

# 运行断线重连测试
npm run test:reconnect

# 运行大消息测试
npm run test:large

# 运行混合负载测试
npm run test:mixed
```

2. 运行所有测试场景：

```bash
npm run test:all
```

3. 自定义测试场景：

```bash
node run-test.js <场景名称>
```

## 测试报告

测试完成后会在 `websocket-test` 目录下生成HTML格式的测试报告，包含：

1. 基本信息：
   - 测试时间
   - 测试配置
   - 测试场景描述

2. 性能指标：
   - 连接统计
   - 消息统计
   - 延迟统计
   - 错误统计

3. 可视化图表：
   - 连接时间分布图
   - 消息吞吐量趋势图
   - 消息延迟分布图

4. 详细日志：
   - 测试过程日志
   - 错误和异常记录

## 注意事项

1. 运行大规模测试前，请确保：
   - 系统资源充足
   - 网络带宽足够
   - 目标服务器能承受测试负载

2. 测试参数调优：
   - 根据实际场景调整并发数
   - 合理设置消息大小和发送频率
   - 注意测试持续时间的设置

3. 结果分析：
   - 关注错误率和异常情况
   - 分析性能瓶颈
   - 对比不同场景的测试结果

## 贡献

欢迎提交问题和改进建议！

## 许可证

MIT 