# WebSocket压力测试准备脚本
# 使用方法: .\websocket-load-test-setup.ps1

Write-Host "🚀 WebSocket压力测试环境准备" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green

# 检查Java环境
Write-Host "1. 检查Java环境..." -ForegroundColor Yellow
try {
    $javaVersion = java -version 2>&1 | Select-String "version"
    Write-Host "   ✅ Java环境: $javaVersion" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Java环境未找到，请安装JDK" -ForegroundColor Red
    exit 1
}

# 检查Node.js环境
Write-Host "2. 检查Node.js环境..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "   ✅ Node.js版本: $nodeVersion" -ForegroundColor Green
    
    # 安装ws依赖
    if (-not (Test-Path "node_modules\ws")) {
        Write-Host "   📦 安装WebSocket依赖..." -ForegroundColor Yellow
        npm install ws
        Write-Host "   ✅ 依赖安装完成" -ForegroundColor Green
    } else {
        Write-Host "   ✅ WebSocket依赖已存在" -ForegroundColor Green
    }
} catch {
    Write-Host "   ❌ Node.js环境未找到，请安装Node.js" -ForegroundColor Red
    Write-Host "   🔗 下载地址: https://nodejs.org/" -ForegroundColor Blue
}

# 检查项目状态
Write-Host "3. 检查项目状态..." -ForegroundColor Yellow
if (Test-Path "thermal_data_processor_admin\thermal-upms\thermal-upms-biz\pom.xml") {
    Write-Host "   ✅ 后端项目结构正常" -ForegroundColor Green
} else {
    Write-Host "   ❌ 后端项目结构异常" -ForegroundColor Red
}

# 检查服务器状态
Write-Host "4. 检查WebSocket服务器状态..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:4000/admin/actuator/health" -Method GET -TimeoutSec 5 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✅ 服务器运行正常" -ForegroundColor Green
    }
} catch {
    Write-Host "   ⚠️  服务器未启动或不可访问" -ForegroundColor Yellow
    Write-Host "   📝 请先启动后端服务" -ForegroundColor Blue
}

# 创建压测配置文件
Write-Host "5. 创建压测配置..." -ForegroundColor Yellow
$configContent = @"
# WebSocket压测配置
WS_URL=ws://localhost:8080/api/admin/ws/message
CONCURRENT_CONNECTIONS=50
TEST_DURATION_SECONDS=30
MESSAGE_INTERVAL_MS=2000

# 阶梯压测配置
STEPPED_CONNECTIONS=10,25,50,75,100
RAMP_UP_SECONDS=10

# 监控配置
ENABLE_MONITORING=true
MONITORING_INTERVAL_SECONDS=10
"@

$configContent | Out-File -FilePath "websocket-test-config.env" -Encoding UTF8
Write-Host "   ✅ 配置文件创建: websocket-test-config.env" -ForegroundColor Green

# 显示压测指南
Write-Host "`n📋 压测执行指南" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host "Java版本压测:" -ForegroundColor White
Write-Host "  mvn test -Dtest=WebSocketPerformanceTest#performLoadTest" -ForegroundColor Gray
Write-Host "  mvn test -Dtest=WebSocketPerformanceTest#testSteppedLoad" -ForegroundColor Gray
Write-Host ""
Write-Host "NodeJS版本压测:" -ForegroundColor White
Write-Host "  node websocket-load-test.js" -ForegroundColor Gray
Write-Host "  node websocket-load-test.js --simple" -ForegroundColor Gray
Write-Host ""
Write-Host "监控服务器性能:" -ForegroundColor White
Write-Host "  查看应用日志中的 '=== WebSocket性能监控报告 ==='" -ForegroundColor Gray
Write-Host ""

# 压测检查清单
Write-Host "🔍 压测前检查清单" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host "□ 服务器已启动" -ForegroundColor White
Write-Host "□ 数据库连接正常" -ForegroundColor White
Write-Host "□ Redis连接正常" -ForegroundColor White
Write-Host "□ WebSocket端点可访问" -ForegroundColor White
Write-Host "□ 系统资源充足 (CPU < 50%, 内存 < 60%)" -ForegroundColor White
Write-Host "□ 测试数据已准备 (卫星ID=1, 设备数据)" -ForegroundColor White
Write-Host ""

Write-Host "✅ 环境准备完成！" -ForegroundColor Green
Write-Host "请按照上述指南进行压力测试" -ForegroundColor Green 