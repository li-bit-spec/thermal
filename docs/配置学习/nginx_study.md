## 一、Nginx 配置文件结构

Nginx 的主配置文件通常位于 `/etc/nginx/nginx.conf`，其结构由以下几个核心块组成：

1. **全局块**：定义 Nginx 全局设置，影响整个服务器的运行。
   - 示例：`worker_processes`, `user`, `pid` 等。
2. **events 块**：配置事件驱动模型，控制 Nginx 处理连接的方式。
   - 示例：`worker_connections`, `multi_accept`。
3. **http 块**：包含所有 HTTP 服务的配置。
   - 包含 `server` 块和全局 HTTP 设置（如 `gzip`, `log_format`）。
4. **server 块**：定义虚拟主机，处理特定域名或 IP 的请求。
   - 包含 `listen`, `server_name`, `location` 等。
5. **location 块**：定义特定路径的请求处理逻辑。
   - 示例：`root`, `proxy_pass`, `try_files`。

**示例配置文件**：
```nginx
user www-data;
worker_processes auto;
pid /run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    server {
        listen 80;
        server_name example.com;

        location / {
            root /var/www/html;
            index index.html;
        }
    }
}
```

**配置文件路径说明**：
- 主配置文件：`/etc/nginx/nginx.conf`
- 虚拟主机配置：`/etc/nginx/sites-available/`（启用配置需链接到 `/etc/nginx/sites-enabled/`）
- 日志文件：`/var/log/nginx/access.log` 和 `/var/log/nginx/error.log`

**检查配置语法**：
```bash
sudo nginx -t
```
**重载配置**：
```bash
sudo systemctl reload nginx
```

---

## 二、Nginx 常用配置指令

以下是 Nginx 配置中常用的指令，按功能分类，附带说明和示例。

### 2.1 全局配置
- **`worker_processes`**：设置工作进程数，通常设置为 CPU 核心数或 `auto`。
  ```nginx
  worker_processes auto;
  ```
- **`user`**：指定运行 Nginx 的用户和用户组。
  ```nginx
  user www-data;
  ```
- **`pid`**：指定 Nginx 进程 ID 文件路径。
  ```nginx
  pid /run/nginx.pid;
  ```

### 2.2 Events 块配置
- **`worker_connections`**：单个进程的最大连接数。
  ```nginx
  events {
      worker_connections 1024;
      multi_accept on; # 允许同时接受多个新连接
  }
  ```

### 2.3 HTTP 块配置
- **`include`**：引入其他配置文件，增强模块化。
  ```nginx
  include /etc/nginx/mime.types;
  ```
- **`log_format`**：自定义访问日志格式。
  ```nginx
  log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                  '$status $body_bytes_sent "$http_referer" '
                  '"$http_user_agent"';
  access_log /var/log/nginx/access.log main;
  ```
- **`sendfile`**：启用高效的文件传输。
  ```nginx
  sendfile on;
  ```

### 2.4 Server 块配置
- **`listen`**：指定监听的端口和地址。
  ```nginx
  listen 80; # 监听 IPv4 的 80 端口
  listen [::]:80; # 监听 IPv6 的 80 端口
  listen 443 ssl; # 启用 HTTPS
  ```
- **`server_name`**：指定域名或 IP，支持正则表达式和通配符。
  ```nginx
  server_name example.com www.example.com;
  server_name ~^www\.(.*)\.com$; # 正则匹配
  ```
- **`root`**：设置静态文件根目录。
  ```nginx
  root /var/www/html;
  ```
- **`index`**：指定默认首页文件。
  ```nginx
  index index.html index.htm;
  ```

### 2.5 Location 块配置
- **`location`**：匹配请求的 URI，定义处理逻辑。
  - 修饰符：
    - `=`：精确匹配。
    - `^~`：优先匹配前缀，忽略正则。
    - `~`：区分大小写的正则匹配。
    - `~*`：不区分大小写的正则匹配。
  ```nginx
  location = /index.html {
      root /var/www/html;
  }
  location ~* \.(jpg|png|gif)$ {
      root /var/www/images;
  }
  ```
- **`try_files`**：尝试查找文件，若不存在则执行指定操作。
  ```nginx
  location / {
      try_files $uri $uri/ /index.html; # 支持 SPA 应用
  }
  ```
- **`proxy_pass`**：将请求转发到后端服务器。
  ```nginx
  location /api/ {
      proxy_pass http://localhost:3000;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
  }
  ```
- **`rewrite`**：重写 URL 或重定向。
  ```nginx
  rewrite ^/old/(.*)$ /new/$1 permanent; # 301 重定向
  ```

---

## 三、实操案例：核心配置场景

以下是几个常见的 Nginx 配置场景，包含详细配置和操作步骤。

### 3.1 配置静态文件服务器
**目标**：将 `/var/www/html` 下的静态文件作为网站内容提供服务。

**步骤**：
1. 创建静态文件：
   ```bash
   sudo mkdir -p /var/www/html
   echo "<h1>Welcome to Nginx</h1>" | sudo tee /var/www/html/index.html
   ```
2. 创建配置文件 `/etc/nginx/sites-available/static`：
   ```nginx
   server {
       listen 80;
       server_name static.example.com;

       root /var/www/html;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }

       location ~* \.(jpg|png|css|js)$ {
           expires 30d; # 缓存静态资源 30 天
           add_header Cache-Control "public";
       }
   }
   ```
3. 启用配置：
   ```bash
   sudo ln -s /etc/nginx/sites-available/static /etc/nginx/sites-enabled/
   ```
4. 检查并重载：
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```
5. 访问 `http://static.example.com`，验证页面显示。

### 3.2 配置反向代理
**目标**：将请求转发到后端服务（如 Node.js 应用，运行在 `localhost:3000`）。

**步骤**：
1. 确保后端服务运行（如 Node.js 监听 3000 端口）。
2. 编辑 `/etc/nginx/sites-available/proxy`：
   ```nginx
   server {
       listen 80;
       server_name api.example.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
3. 启用配置并重载：
   ```bash
   sudo ln -s /etc/nginx/sites-available/proxy /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```
4. 访问 `http://api.example.com`，验证是否显示后端服务内容。

### 3.3 配置负载均衡
**目标**：将请求分发到多个后端服务器。

**步骤**：
1. 编辑 `/etc/nginx/sites-available/balancer`：
   ```nginx
   upstream backend {
       least_conn; # 使用最少连接算法
       server 192.168.1.101:3000;
       server 192.168.1.102:3000;
   }

   server {
       listen 80;
       server_name balancer.example.com;

       location / {
           proxy_pass http://backend;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }
   }
   ```
2. 启用配置并重载：
   ```bash
   sudo ln -s /etc/nginx/sites-available/balancer /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```
3. 访问 `http://balancer.example.com`，验证请求是否分发到不同后端。

**负载均衡策略**：
- `round-robin`（默认）：轮询。
- `least_conn`：选择连接数最少的服务器。
- `ip_hash`：基于客户端 IP 分配服务器。
- `hash $request_uri`：基于 URI 分配服务器。

### 3.4 配置 HTTPS
**目标**：使用 Let’s Encrypt 配置 HTTPS。

**步骤**：
1. 安装 Certbot：
   ```bash
   sudo apt install certbot python3-certbot-nginx
   ```
2. 获取证书：
   ```bash
   sudo certbot --nginx -d example.com -d www.example.com
   ```
3. Certbot 自动修改配置，生成类似以下内容：
   ```nginx
   server {
       listen 80;
       server_name example.com www.example.com;
       return 301 https://$server_name$request_uri;
   }

   server {
       listen 443 ssl;
       server_name example.com www.example.com;

       ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

       root /var/www/html;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }
   }
   ```
4. 检查并重载：
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```
5. 访问 `https://example.com`，验证 HTTPS 是否生效。

### 3.5 配置 WebSocket
**目标**：支持 WebSocket 连接。

**步骤**：
1. 编辑 `/etc/nginx/sites-available/websocket`：
   ```nginx
   server {
       listen 80;
       server_name ws.example.com;

       location /ws/ {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "upgrade";
           proxy_set_header Host $host;
       }
   }
   ```
2. 启用并重载：
   ```bash
   sudo ln -s /etc/nginx/sites-available/websocket /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```
3. 测试 WebSocket 连接。

---

## 四、高级配置技巧

### 4.1 启用 Gzip 压缩
减少传输数据量，提升加载速度：
```nginx
http {
    gzip on;
    gzip_types text/plain text/css application/json application/javascript;
    gzip_min_length 256;
    gzip_vary on;
}
```

### 4.2 配置缓存
为静态资源设置缓存：
```nginx
location ~* \.(jpg|jpeg|png|css|js)$ {
    expires 30d;
    add_header Cache-Control "public, immutable";
}
```

### 4.3 限制请求速率
防止 DDoS 攻击：
```nginx
limit_req_zone $binary_remote_addr zone=mylimit:10m rate=10r/s;

server {
    location / {
        limit_req zone=mylimit burst=20 nodelay;
    }
}
```

### 4.4 URL 重写和重定向
- **重定向**：
  ```nginx
  rewrite ^/old-page$ /new-page permanent; # 301 重定向
  ```
- **重写**：
  ```nginx
  rewrite ^/user/(\d+)$ /profile?id=$1 last;
  ```

### 4.5 配置 Basic 认证
保护特定路径：
1. 安装 `apache2-utils` 生成密码文件：
   ```bash
   sudo apt install apache2-utils
   sudo htpasswd -c /etc/nginx/.htpasswd user1
   ```
2. 配置 Nginx：
   ```nginx
   location /admin {
       auth_basic "Restricted Area";
       auth_basic_user_file /etc/nginx/.htpasswd;
   }
   ```

---

## 五、故障排查与调试

### 5.1 查看日志
- 访问日志：`/var/log/nginx/access.log`
- 错误日志：`/var/log/nginx/error.log`
- 启用调试日志：
  ```nginx
  error_log /var/log/nginx/error.log debug;
  ```

### 5.2 常见问题
- **403 Forbidden**：检查文件权限（`chmod 644` 文件，`chown www-data:www-data`）。
- **502 Bad Gateway**：检查后端服务是否正常运行。
- **504 Gateway Timeout**：增加 `proxy_read_timeout` 或检查后端性能。

### 5.3 调试命令
- 检查配置：`sudo nginx -t`
- 查看 Nginx 版本和模块：`nginx -V`
- 重启服务：`sudo systemctl restart nginx`

---

## 六、实践建议
1. **模块化配置**：将不同站点配置拆分到 `/etc/nginx/sites-available/`，通过 `include` 引入。
2. **备份配置文件**：修改前备份 `nginx.conf` 和其他配置文件。
3. **使用版本控制**：将配置文件夹纳入 Git 管理。
4. **测试环境**：在本地或虚拟机上测试配置，避免直接在生产环境修改。

---

## 七、学习资源
- 官方文档：https://nginx.org/en/docs/
- Nginx 配置示例：https://www.nginx.com/resources/wiki/start/topics/examples/
- Let’s Encrypt 教程：https://letsencrypt.org/
- 社区论坛：https://forum.nginx.org/