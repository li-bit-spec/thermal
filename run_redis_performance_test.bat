@echo off
echo ===========================================
echo 🔥 热控数据处理系统 - Redis 性能测试
echo ===========================================
echo.

echo 📋 准备测试环境...
cd thermal_data_processor_admin

echo 🔍 检查项目状态...
if not exist "pom.xml" (
    echo ❌ 错误：未找到项目根目录
    pause
    exit /b 1
)

echo 🚀 启动 Redis 性能测试...
echo.
echo 📊 测试将包括以下场景：
echo    ✓ 基本 SET/GET 操作性能
echo    ✓ Pipeline 批量操作性能
echo    ✓ 哈希表操作性能
echo    ✓ 列表操作性能
echo    ✓ 热控数据场景测试
echo.

echo 🔧 编译并运行测试...
cd thermal-common/thermal-common-core
mvn clean test -Dtest=RedisPerformanceTest -q

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ 测试执行失败，请检查：
    echo    1. Docker 服务是否正常运行
    echo    2. Redis 是否可连接 localhost:6379
    echo    3. 密码是否正确：123qwe!@#
    echo.
    pause
    exit /b 1
)

echo.
echo ✅ 测试完成！
echo.

REM 检查并打开报告
if exist "..\..\..\thermal_redis_performance_report.html" (
    echo 📊 性能测试报告已生成：thermal_redis_performance_report.html
    echo 🌐 正在打开报告...
    start "" "..\..\..\thermal_redis_performance_report.html"
) else (
    echo ⚠️  报告文件未找到，请检查测试输出
)

echo.
echo 🎯 测试完成总结：
echo    📈 查看详细性能数据请打开 HTML 报告
echo    📚 性能优化建议参考 docs/配置学习/redis_study.md
echo    🔧 根据测试结果调整 Redis 配置参数
echo.

pause 