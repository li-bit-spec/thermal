# Docker 镜像加速器配置指南

## 为什么需要镜像加速器

由于网络原因，从 Docker Hub 直接下载镜像可能会比较慢。配置镜像加速器可以显著提升镜像下载速度。

## 配置方法

### 方法一：Docker Desktop 图形界面配置

1. **打开 Docker Desktop 设置**
   - 右键点击系统托盘中的 Docker 图标
   - 选择 "Settings"

2. **进入 Docker Engine 设置**
   - 在左侧菜单中选择 "Docker Engine"

3. **添加镜像源配置**
   在 JSON 配置中添加 `registry-mirrors` 字段：

   ```json
   {
     "builder": {
       "gc": {
         "defaultKeepStorage": "20GB",
         "enabled": true
       }
     },
     "experimental": false,
     "registry-mirrors": [
       "https://mirror.ccs.tencentyun.com",
       "https://docker.mirrors.ustc.edu.cn",
       "https://dockerhub.azk8s.cn",
       "https://reg-mirror.qiniu.com"
     ]
   }
   ```

4. **应用并重启**
   - 点击 "Apply & Restart" 按钮
   - 等待 Docker Desktop 重启完成

### 方法二：命令行配置（WSL2 环境）

如果使用 WSL2 后端，可以在 WSL2 中配置：

1. **创建或编辑 daemon.json**
   ```bash
   sudo mkdir -p /etc/docker
   sudo nano /etc/docker/daemon.json
   ```

2. **添加配置内容**
   ```json
   {
     "registry-mirrors": [
       "https://mirror.ccs.tencentyun.com",
       "https://docker.mirrors.ustc.edu.cn",
       "https://dockerhub.azk8s.cn",
       "https://reg-mirror.qiniu.com"
     ]
   }
   ```

3. **重启 Docker 服务**
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl restart docker
   ```

## 推荐的镜像源

### 国内镜像源

| 提供商 | 镜像源地址 | 说明 |
|--------|------------|------|
| 腾讯云 | `https://mirror.ccs.tencentyun.com` | 稳定性好，速度快 |
| 中科大 | `https://docker.mirrors.ustc.edu.cn` | 教育网友好 |
| Azure 中国 | `https://dockerhub.azk8s.cn` | 微软 Azure 提供 |
| 七牛云 | `https://reg-mirror.qiniu.com` | CDN 分发，速度较快 |
| 阿里云 | `https://[你的加速器地址].mirror.aliyuncs.com` | 需要注册获取个人地址 |

### 阿里云镜像加速器（推荐）

阿里云提供个人专属的镜像加速器，速度和稳定性都很好：

1. **注册阿里云账号**
   访问 [阿里云容器镜像服务](https://cr.console.aliyun.com/)

2. **获取加速器地址**
   - 登录后进入管理控制台
   - 左侧菜单选择 "镜像加速器"
   - 复制你的专属加速器地址

3. **使用专属地址**
   ```json
   {
     "registry-mirrors": [
       "https://[你的ID].mirror.aliyuncs.com"
     ]
   }
   ```

## 验证配置

### 检查配置是否生效

```bash
# 查看 Docker 信息
docker info

# 查找 Registry Mirrors 部分
docker info | grep -A 10 "Registry Mirrors"
```

### 测试下载速度

```bash
# 测试下载一个小镜像
docker pull hello-world

# 测试下载项目所需镜像
docker pull mysql:8.0
```

## 常见问题

### Q: 配置后仍然很慢怎么办？

**A: 可以尝试以下方法：**
1. 更换其他镜像源
2. 检查网络连接
3. 尝试使用多个镜像源（Docker 会自动选择最快的）

### Q: 某些镜像无法下载？

**A: 原因可能是：**
1. 镜像源可能不同步某些镜像
2. 可以临时移除 `registry-mirrors` 配置，直接从官方源下载
3. 使用多个镜像源作为备选

### Q: 如何临时禁用镜像加速器？

**A: 临时禁用方法：**
```bash
# 临时使用官方源下载
docker pull --disable-content-trust mysql:8.0
```

或者临时修改配置文件，注释掉 `registry-mirrors` 部分。

## 针对本项目的优化建议

### 预下载所需镜像

项目需要的镜像较多，建议使用加速器后运行：

```bash
# 运行环境初始化脚本
setup.bat
```

### 推荐配置

对于本项目，推荐使用以下配置（按优先级排序）：

```json
{
  "registry-mirrors": [
    "https://mirror.ccs.tencentyun.com",
    "https://docker.mirrors.ustc.edu.cn",
    "https://dockerhub.azk8s.cn"
  ]
}
```

## 总结

正确配置 Docker 镜像加速器可以显著提升镜像下载速度，特别是对于本项目这种需要多个镜像的场景。建议：

1. **首选腾讯云镜像源**：稳定性和速度平衡较好
2. **配置多个镜像源**：提供备选方案
3. **定期检查更新**：镜像源可能会有变化
4. **网络问题时切换**：不同时间段不同镜像源速度可能不同

配置完成后，运行 `setup.bat` 脚本下载项目所需的 Docker 镜像将会更加快速和稳定。 