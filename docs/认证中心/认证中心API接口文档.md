# 热数据处理器认证中心 API 接口文档

## 基础信息

- **服务名称**: thermal-auth
- **默认端口**: 3000
- **基础路径**: `/`

## 认证相关接口

### 1. 获取访问令牌

**接口地址**: `POST /oauth/token`

**接口描述**: 用于获取访问令牌，支持密码模式和短信验证码模式

#### 密码模式

**请求参数**:
```json
{
  "grant_type": "password",
  "client_id": "客户端ID",
  "client_secret": "客户端密钥",
  "username": "用户名",
  "password": "AES加密后的密码",
  "code": "验证码",
  "randomStr": "验证码随机字符串"
}
```

#### 短信验证码模式

**请求参数**:
```json
{
  "grant_type": "sms",
  "client_id": "客户端ID", 
  "client_secret": "客户端密钥",
  "mobile": "手机号",
  "code": "短信验证码"
}
```

**响应示例**:
```json
{
  "access_token": "访问令牌",
  "token_type": "Bearer",
  "refresh_token": "刷新令牌",
  "expires_in": 3600,
  "scope": "read write"
}
```

### 2. 刷新访问令牌

**接口地址**: `POST /oauth/token`

**请求参数**:
```json
{
  "grant_type": "refresh_token",
  "client_id": "客户端ID",
  "client_secret": "客户端密钥", 
  "refresh_token": "刷新令牌"
}
```

## 令牌管理接口

### 3. 验证令牌

**接口地址**: `GET /token/check_token`

**请求参数**:
- `token`: 待验证的访问令牌

**响应示例**:
```json
{
  "access_token": "访问令牌",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "read write",
  "client_id": "客户端ID",
  "user_name": "用户名"
}
```

### 4. 退出登录

**接口地址**: `DELETE /token/logout`

**请求头**:
- `Authorization`: `Bearer {access_token}`

**响应示例**:
```json
{
  "code": 0,
  "msg": "success",
  "data": true
}
```

### 5. 删除指定令牌 (内部接口)

**接口地址**: `DELETE /token/remove/{token}`

**说明**: 内部接口，需要 `@Inner` 注解权限

**响应示例**:
```json
{
  "code": 0,
  "msg": "success", 
  "data": true
}
```

### 6. 令牌列表查询 (内部接口)

**接口地址**: `POST /token/page`

**说明**: 内部接口，用于分页查询当前活跃的令牌列表

**请求参数**:
```json
{
  "current": 1,
  "size": 10
}
```

**响应示例**:
```json
{
  "code": 0,
  "msg": "success",
  "data": {
    "records": [
      {
        "id": "令牌ID",
        "clientId": "客户端ID",
        "username": "用户名",
        "accessToken": "访问令牌",
        "issuedAt": "2023-12-01 10:00:00",
        "expiresAt": "2023-12-01 11:00:00"
      }
    ],
    "total": 100,
    "size": 10,
    "current": 1
  }
}
```

## 验证码接口

### 7. 获取图形验证码

**接口地址**: `GET /code/image`

**请求参数**:
- `randomStr`: 随机字符串，用于标识验证码

**响应**: 返回验证码图片的二进制流

**说明**:
- 验证码类型：算术验证码
- 图片尺寸：100x40
- 验证码存储在Redis中，有效期为配置的时间（默认120秒）

## 认证页面

### 8. 登录页面

**接口地址**: `GET /token/login`

**请求参数**:
- `error`: 可选，登录失败时的错误信息

**响应**: 返回登录页面HTML

### 9. 授权确认页面

**接口地址**: `GET /token/confirm_access`

**请求参数**:
- `client_id`: 客户端ID
- `scope`: 请求的权限范围
- `state`: 状态参数

**响应**: 返回授权确认页面HTML

## 错误码说明

| 错误码 | 说明 |
|-------|------|
| `invalid_grant` | 无效的授权类型 |
| `invalid_client` | 无效的客户端 |
| `invalid_request` | 无效的请求 |
| `invalid_scope` | 无效的权限范围 |
| `unauthorized_client` | 客户端未授权 |
| `unsupported_grant_type` | 不支持的授权类型 |
| `username_not_found` | 用户名不存在 |
| `bad_credentials` | 凭证错误 |
| `user_locked` | 用户被锁定 |
| `user_disabled` | 用户被禁用 |
| `user_expired` | 用户已过期 |
| `credentials_expired` | 凭证已过期 |
| `invalid_bearer_token` | 无效的Bearer令牌 |
| `token_missing` | 缺少令牌 |

## 安全说明

1. **密码传输安全**: 
   - 前端密码需使用AES加密后传输
   - 使用CFB模式，密钥从配置文件获取

2. **验证码防护**:
   - 支持图形验证码和短信验证码
   - 可通过配置跳过特定客户端的验证码验证

3. **令牌安全**:
   - 访问令牌使用UUID生成，存储在Redis中
   - 支持令牌撤销和过期管理
   - 刷新令牌只有在客户端支持时才会生成

4. **客户端认证**:
   - 支持Basic认证和表单认证
   - 客户端信息可配置不同的认证策略

## 配置说明

### 安全配置

```yaml
security:
  micro: true                    # 是否微服务模式
  encode-key: "your-aes-key"     # AES加密密钥
  ignore-clients:                # 忽略验证码的客户端列表
    - "client1"
    - "client2"
```

### 服务发现配置

```yaml
spring:
  cloud:
    nacos:
      discovery:
        server-addr: ${NACOS_HOST:thermal-register}:${NACOS_PORT:8848}
      config:
        server-addr: ${spring.cloud.nacos.discovery.server-addr}
```

## 集成示例

### Java客户端示例

```java
// 密码模式获取令牌
RestTemplate restTemplate = new RestTemplate();
MultiValueMap<String, String> params = new LinkedMultiValueMap<>();
params.add("grant_type", "password");
params.add("client_id", "your-client-id");
params.add("client_secret", "your-client-secret");
params.add("username", "user@example.com");
params.add("password", encryptedPassword);

HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(params, headers);
ResponseEntity<TokenResponse> response = restTemplate.postForEntity(
    "http://thermal-auth:3000/oauth/token", 
    request, 
    TokenResponse.class
);
```

### JavaScript客户端示例

```javascript
// 获取访问令牌
const response = await fetch('/oauth/token', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
  },
  body: new URLSearchParams({
    grant_type: 'password',
    client_id: 'your-client-id',
    client_secret: 'your-client-secret',
    username: 'user@example.com',
    password: encryptedPassword,
    code: captchaCode,
    randomStr: randomString
  })
});

const tokenData = await response.json();
```

## 注意事项

1. 所有时间戳均使用ISO 8601格式
2. 内部接口需要相应的权限注解
3. 验证码在验证成功或失败后会被自动删除
4. 令牌的过期时间由客户端配置决定
5. 建议在生产环境中启用HTTPS 