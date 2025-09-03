@echo off
chcp 65001
echo.
echo ============================================
echo 热试验自动化管控系统 - Docker 环境初始化
echo ============================================
echo.

REM 检查Docker是否运行
echo [检查] Docker Desktop 状态...
docker version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] Docker Desktop 未运行，请先启动 Docker Desktop
    echo.
    echo [提示] 请按以下步骤操作：
    echo 1. 启动 Docker Desktop
    echo 2. 等待 Docker Desktop 完全启动（右下角图标不再转动）
    echo 3. 重新运行此脚本
    pause
    exit /b 1
)

echo [成功] Docker Desktop 运行正常
echo.

REM 检查网络连接
echo [检查] 网络连接...
ping -n 1 registry-1.docker.io >nul 2>&1
if %errorlevel% neq 0 (
    echo [警告] 无法连接到 Docker Hub，可能影响镜像下载速度
    echo [建议] 配置 Docker 镜像加速器或检查网络连接
    echo.
) else (
    echo [成功] 网络连接正常
    echo.
)

REM 显示当前 Docker 信息
echo [信息] Docker 系统信息：
docker system df
echo.

echo ============================================
echo 开始下载所需的 Docker 镜像
echo ============================================
echo.

echo [1/6] 下载 MySQL 8.0 镜像...
docker pull mysql:8.0
if %errorlevel% neq 0 (
    echo [错误] MySQL 镜像下载失败
    goto :error
) else (
    echo [成功] MySQL 镜像下载完成
)
echo.

echo [2/6] 下载 Redis 7 镜像...
docker pull redis:7-alpine
if %errorlevel% neq 0 (
    echo [错误] Redis 镜像下载失败
    goto :error
) else (
    echo [成功] Redis 镜像下载完成
)
echo.

echo [3/6] 下载 InfluxDB 2.7 镜像...
docker pull influxdb:2.7
if %errorlevel% neq 0 (
    echo [错误] InfluxDB 镜像下载失败
    goto :error
) else (
    echo [成功] InfluxDB 镜像下载完成
)
echo.

echo [4/6] 下载 RabbitMQ 管理版镜像...
docker pull rabbitmq:3.12-management
if %errorlevel% neq 0 (
    echo [错误] RabbitMQ 镜像下载失败
    goto :error
) else (
    echo [成功] RabbitMQ 镜像下载完成
)
echo.

echo [5/6] 下载 Nginx Alpine 镜像...
docker pull nginx:alpine
if %errorlevel% neq 0 (
    echo [错误] Nginx 镜像下载失败
    goto :error
) else (
    echo [成功] Nginx 镜像下载完成
)
echo.

echo [6/6] 下载 Node.js 18 Alpine 镜像（前端构建用）...
docker pull node:18-alpine
if %errorlevel% neq 0 (
    echo [错误] Node.js 镜像下载失败
    goto :error
) else (
    echo [成功] Node.js 镜像下载完成
)
echo.

echo [额外] 下载 Java 8 镜像（后端构建用）...
docker pull registry.cn-hangzhou.aliyuncs.com/dockerhub_mirror/java:1.8-full
if %errorlevel% neq 0 (
    echo [警告] Java 镜像下载失败，将在构建时自动下载
) else (
    echo [成功] Java 镜像下载完成
)
echo.

echo ============================================
echo 创建必要的目录结构
echo ============================================
echo.

echo [创建] 应用日志目录...
if not exist "logs" (
    mkdir logs
    echo [成功] 创建 logs 目录
) else (
    echo [存在] logs 目录已存在
)

echo [创建] 文件上传目录...
if not exist "uploads" (
    mkdir uploads
    echo [成功] 创建 uploads 目录
) else (
    echo [存在] uploads 目录已存在
)

echo [创建] Docker 配置目录...
if not exist "docker\mysql\init" (
    mkdir docker\mysql\init
    echo [成功] 创建 docker\mysql\init 目录
) else (
    echo [存在] docker\mysql\init 目录已存在
)

if not exist "docker\mysql\conf" (
    mkdir docker\mysql\conf
    echo [成功] 创建 docker\mysql\conf 目录
) else (
    echo [存在] docker\mysql\conf 目录已存在
)

if not exist "docker\redis" (
    mkdir docker\redis
    echo [成功] 创建 docker\redis 目录
) else (
    echo [存在] docker\redis 目录已存在
)

if not exist "docker\nginx\conf.d" (
    mkdir docker\nginx\conf.d
    echo [成功] 创建 docker\nginx\conf.d 目录
) else (
    echo [存在] docker\nginx\conf.d 目录已存在
)

if not exist "docker\ssl" (
    mkdir docker\ssl
    echo [成功] 创建 docker\ssl 目录
) else (
    echo [存在] docker\ssl 目录已存在
)

echo.

echo ============================================
echo 检查配置文件
echo ============================================
echo.

REM 检查关键配置文件是否存在
if exist "docker-compose.yml" (
    echo [存在] docker-compose.yml
) else (
    echo [缺失] docker-compose.yml - 请确保此文件存在
)

if exist "docker\mysql\conf\my.cnf" (
    echo [存在] MySQL 配置文件
) else (
    echo [缺失] MySQL 配置文件 - 请检查 docker/mysql/conf/my.cnf
)

if exist "docker\redis\redis.conf" (
    echo [存在] Redis 配置文件
) else (
    echo [缺失] Redis 配置文件 - 请检查 docker/redis/redis.conf
)

if exist "docker\nginx\nginx.conf" (
    echo [存在] Nginx 配置文件
) else (
    echo [缺失] Nginx 配置文件 - 请检查 docker/nginx/nginx.conf
)

echo.

echo ============================================
echo 验证镜像下载结果
echo ============================================
echo.

echo [验证] 已下载的镜像列表：
docker images | findstr -E "(mysql|redis|influxdb|rabbitmq|nginx|node|java)"
echo.

echo [信息] 磁盘使用情况：
docker system df
echo.

echo ============================================
echo 环境初始化完成！
echo ============================================
echo.
echo [成功] 所有必需的 Docker 镜像已下载完成
echo [成功] 目录结构已创建完成
echo.
echo [下一步] 现在可以运行部署脚本：
echo    deploy.bat
echo.
echo [提示] 如果遇到网络问题，可以配置 Docker 镜像加速器：
echo    Docker Desktop → Settings → Docker Engine
echo    添加镜像源配置：
echo    "registry-mirrors": [
echo      "https://mirror.ccs.tencentyun.com",
echo      "https://docker.mirrors.ustc.edu.cn"
echo    ]
echo.
goto :success

:error
echo.
echo [错误] 环境初始化失败！
echo [建议] 请检查：
echo 1. Docker Desktop 是否正常运行
echo 2. 网络连接是否正常
echo 3. 磁盘空间是否充足
echo.
pause
exit /b 1

:success
echo [完成] 按任意键继续...
pause 