#!/bin/bash

# 部署脚本 - 智能语音系统
# 目标服务器: 139.196.41.220

echo "开始部署智能语音系统到测试环境..."

# 服务器信息
SERVER_IP="139.196.41.220"
SERVER_USER="root"  # 根据实际情况修改用户名
SERVER_PATH="/var/www/html/luna-voice-system"  # 根据实际情况修改部署路径

# 本地构建目录
LOCAL_DIST="./dist"

# 检查本地构建文件是否存在
if [ ! -d "$LOCAL_DIST" ]; then
    echo "错误: 本地构建文件不存在，请先运行 npm run build"
    exit 1
fi

echo "1. 压缩构建文件..."
cd $LOCAL_DIST
tar -czf ../luna-voice-system.tar.gz .
cd ..

echo "2. 上传文件到服务器..."
scp luna-voice-system.tar.gz $SERVER_USER@$SERVER_IP:/tmp/

echo "3. 在服务器上部署..."
ssh $SERVER_USER@$SERVER_IP << 'EOF'
    # 创建部署目录
    mkdir -p /var/www/html/luna-voice-system
    
    # 备份现有文件（如果存在）
    if [ -d "/var/www/html/luna-voice-system" ]; then
        mv /var/www/html/luna-voice-system /var/www/html/luna-voice-system.backup.$(date +%Y%m%d_%H%M%S)
    fi
    
    # 创建新的部署目录
    mkdir -p /var/www/html/luna-voice-system
    
    # 解压文件
    cd /var/www/html/luna-voice-system
    tar -xzf /tmp/luna-voice-system.tar.gz
    
    # 设置权限
    chown -R www-data:www-data /var/www/html/luna-voice-system
    chmod -R 755 /var/www/html/luna-voice-system
    
    # 清理临时文件
    rm /tmp/luna-voice-system.tar.gz
    
    echo "部署完成！"
    echo "访问地址: http://139.196.41.220/luna-voice-system/"
EOF

# 清理本地临时文件
rm luna-voice-system.tar.gz

echo "部署完成！"
echo "访问地址: http://139.196.41.220/luna-voice-system/"
