@echo off
chcp 65001
echo.
echo ====================================
echo 热试验自动化管控系统 Docker 部署脚本
echo ====================================
echo.

REM 检查Docker是否运行
docker version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] Docker Desktop 未运行，请先启动 Docker Desktop
    pause
    exit /b 1
)

echo [信息] Docker 环境检查通过

REM 检查必需的镜像是否存在
echo [检查] 验证 Docker 镜像...
set missing_images=0

docker images mysql:8.0 --format "table" | findstr mysql >nul 2>&1
if %errorlevel% neq 0 (
    echo [缺失] MySQL 8.0 镜像
    set missing_images=1
)

docker images redis:7-alpine --format "table" | findstr redis >nul 2>&1
if %errorlevel% neq 0 (
    echo [缺失] Redis 7 镜像
    set missing_images=1
)

docker images influxdb:2.7 --format "table" | findstr influxdb >nul 2>&1
if %errorlevel% neq 0 (
    echo [缺失] InfluxDB 2.7 镜像
    set missing_images=1
)

docker images rabbitmq:3.12-management --format "table" | findstr rabbitmq >nul 2>&1
if %errorlevel% neq 0 (
    echo [缺失] RabbitMQ 3.12 镜像
    set missing_images=1
)

if %missing_images%==1 (
    echo.
    echo [警告] 检测到缺失的 Docker 镜像！
    echo [建议] 请先运行环境初始化脚本：
    echo    setup.bat
    echo.
    choice /C YN /M "是否继续部署（镜像将在部署时自动下载）"
    if %errorlevel%==2 (
        echo [取消] 部署已取消
        pause
        exit /b 1
    )
    echo [继续] 将在部署过程中自动下载镜像...
) else (
    echo [成功] 所有必需镜像都已就绪
)
echo.

REM 创建必要的目录
echo [信息] 创建必要的目录结构...
if not exist "logs" mkdir logs
if not exist "uploads" mkdir uploads

REM 检查后端jar包是否存在
if not exist "thermal_data_processor_admin\thermal-upms\thermal-upms-biz\target\thermal-upms-biz.jar" (
    echo [警告] 后端jar包不存在，开始构建...
    cd thermal_data_processor_admin
    call mvn clean package -DskipTests
    if %errorlevel% neq 0 (
        echo [错误] 后端构建失败
        cd ..
        pause
        exit /b 1
    )
    cd ..
    echo [信息] 后端构建完成
)

echo.
echo [信息] 开始部署服务...
echo.

REM 停止现有服务（如果存在）
echo [信息] 停止现有服务...
docker-compose down

REM 分步启动服务
echo [信息] 启动基础设施服务（MySQL, Redis, InfluxDB, RabbitMQ）...
docker-compose up -d thermal-data-processor-mysql thermal-data-processor-redis thermal-data-processor-influxdb thermal-data-processor-rabbitmq

echo [信息] 等待基础设施服务启动（120秒）...
timeout /t 120 /nobreak

echo [信息] 启动后端服务...
docker-compose up -d thermal-backend

echo [信息] 等待后端服务启动（60秒）...
timeout /t 60 /nobreak

echo [信息] 启动前端服务...
docker-compose up -d thermal-frontend

echo.
echo [信息] 等待所有服务完全启动（30秒）...
timeout /t 30 /nobreak

echo.
echo ====================================
echo 部署完成！服务访问地址：
echo ====================================
echo 前端应用:      http://localhost
echo 后端API:       http://localhost:4000
echo API文档:       http://localhost:4000/doc.html
echo MySQL:         localhost:3306
echo Redis:         localhost:6379
echo InfluxDB:      http://localhost:8086
echo RabbitMQ管理:  http://localhost:15672
echo ====================================
echo.

REM 显示服务状态
echo [信息] 服务状态：
docker-compose ps

echo.
echo [信息] 检查服务健康状态...
timeout /t 10 /nobreak

REM 检查前端服务
echo [检查] 前端服务...
curl -f http://localhost >nul 2>&1
if %errorlevel% equ 0 (
    echo [成功] 前端服务运行正常
) else (
    echo [警告] 前端服务可能还未完全启动，请稍后重试
)

REM 检查后端服务
echo [检查] 后端服务...
curl -f http://localhost:4000/actuator/health >nul 2>&1
if %errorlevel% equ 0 (
    echo [成功] 后端服务运行正常
) else (
    echo [警告] 后端服务可能还未完全启动，请稍后重试
)

echo.
echo [提示] 如需查看服务日志，请使用：docker-compose logs -f [服务名]
echo [提示] 如需停止所有服务，请使用：docker-compose down
echo.
pause 