# 智能语音系统部署说明

## 服务器信息
- **IP地址**: 139.196.41.220
- **部署路径**: /var/www/html/luna-voice-system
- **访问地址**: http://139.196.41.220/luna-voice-system/

## 自动部署（推荐）

### 前提条件
1. 确保本地已安装 SSH 客户端
2. 确保可以 SSH 连接到服务器
3. 确保服务器已安装 Nginx

### 执行部署
```bash
# 在项目根目录执行
./deploy.sh
```

## 手动部署

### 1. 构建项目
```bash
npm run build
```

### 2. 上传文件到服务器
```bash
# 压缩构建文件
cd dist
tar -czf ../luna-voice-system.tar.gz .
cd ..

# 上传到服务器
scp luna-voice-system.tar.gz root@139.196.41.220:/tmp/
```

### 3. 在服务器上部署
```bash
# SSH 连接到服务器
ssh root@139.196.41.220

# 创建部署目录
mkdir -p /var/www/html/luna-voice-system

# 解压文件
cd /var/www/html/luna-voice-system
tar -xzf /tmp/luna-voice-system.tar.gz

# 设置权限
chown -R www-data:www-data /var/www/html/luna-voice-system
chmod -R 755 /var/www/html/luna-voice-system

# 清理临时文件
rm /tmp/luna-voice-system.tar.gz
```

### 4. 配置 Nginx
```bash
# 复制 Nginx 配置文件
cp nginx.conf /etc/nginx/sites-available/luna-voice-system

# 创建软链接
ln -s /etc/nginx/sites-available/luna-voice-system /etc/nginx/sites-enabled/

# 测试 Nginx 配置
nginx -t

# 重启 Nginx
systemctl restart nginx
```

## 验证部署

1. 访问 http://139.196.41.220/luna-voice-system/
2. 检查页面是否正常加载
3. 检查控制台是否有错误

## 常见问题

### 1. 权限问题
```bash
# 设置正确的文件权限
chown -R www-data:www-data /var/www/html/luna-voice-system
chmod -R 755 /var/www/html/luna-voice-system
```

### 2. Nginx 配置问题
```bash
# 检查 Nginx 配置
nginx -t

# 查看 Nginx 错误日志
tail -f /var/log/nginx/error.log
```

### 3. 端口占用问题
```bash
# 检查端口占用
netstat -tlnp | grep :80

# 检查 Nginx 状态
systemctl status nginx
```

## 回滚操作

如果需要回滚到之前的版本：
```bash
# 查看备份目录
ls -la /var/www/html/luna-voice-system.backup.*

# 回滚到指定备份
rm -rf /var/www/html/luna-voice-system
mv /var/www/html/luna-voice-system.backup.20231201_143000 /var/www/html/luna-voice-system
```
