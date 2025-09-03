@echo off
echo =============================================
echo          Redis 数据库查询工具
echo =============================================
echo.

echo 🔍 查看 Redis 服务器信息...
docker-compose exec -T thermal-data-processor-redis redis-cli -a "123qwe!@#" --no-auth-warning info server | findstr "redis_version\|uptime_in_seconds\|connected_clients"

echo.
echo 📊 查看内存使用情况...
docker-compose exec -T thermal-data-processor-redis redis-cli -a "123qwe!@#" --no-auth-warning info memory | findstr "used_memory_human\|maxmemory_human"

echo.
echo 🗃️ 查看数据库信息...
docker-compose exec -T thermal-data-processor-redis redis-cli -a "123qwe!@#" --no-auth-warning info keyspace

echo.
echo 🔑 查看所有键（最多显示10个）...
docker-compose exec -T thermal-data-processor-redis redis-cli -a "123qwe!@#" --no-auth-warning --scan --count 10

echo.
echo 📈 查看统计信息...
docker-compose exec -T thermal-data-processor-redis redis-cli -a "123qwe!@#" --no-auth-warning info stats | findstr "total_commands_processed\|total_connections_received"

echo.
echo =============================================
echo          查询完成
echo =============================================
pause 