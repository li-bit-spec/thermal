@echo off
chcp 65001
echo.
echo ====================================
echo 停止热试验自动化管控系统 Docker 服务
echo ====================================
echo.

REM 检查Docker是否运行
docker version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] Docker Desktop 未运行
    pause
    exit /b 1
)

echo [信息] 正在停止所有服务...

REM 停止所有服务
docker-compose down

REM 显示结果
if %errorlevel% equ 0 (
    echo [成功] 所有服务已停止
) else (
    echo [警告] 停止服务时出现问题
)

echo.
echo [信息] 当前容器状态：
docker-compose ps

echo.
echo [提示] 如需完全清理（包括数据卷），请使用：docker-compose down -v
echo [提示] 如需清理镜像，请使用：docker-compose down --rmi all
echo.
pause 