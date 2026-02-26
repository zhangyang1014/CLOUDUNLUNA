<template>
  <div class="header">
    <div class="header-left">
      <div class="logo">
        <img
          src="../../assets/logo.png"
          alt="智能语音机器人"
          class="logo-img"
        />
        <span class="logo-text">智能语音机器人</span>
      </div>
    </div>
    <div class="header-right">
      <!-- <div class="language-selector">
        <el-dropdown @command="handleLanguageChange">
          <span class="language-text">
            {{ currentLanguage }}
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="zh">中文</el-dropdown-item>
              <el-dropdown-item command="en">English</el-dropdown-item>
              <el-dropdown-item command="es">Español</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>

      <div class="robot-selector">
        <el-dropdown @command="handleRobotChange">
          <span class="robot-text">
            智能机器人
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="robot1">机器人A</el-dropdown-item>
              <el-dropdown-item command="robot2">机器人B</el-dropdown-item>
              <el-dropdown-item command="robot3">机器人C</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div> -->

      <!-- <div class="notification">
        <el-icon class="notification-icon"><Bell /></el-icon>
        <span class="notification-badge" v-if="notificationCount > 0">{{
          notificationCount
        }}</span>
      </div> -->

      <div class="user-info">
        <el-dropdown @command="handleUserCommand">
          <span class="user-text">
            <el-icon><User /></el-icon>
            {{ userInfo.userName || "管理员" }}
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <!-- <el-dropdown-item command="profile">个人资料</el-dropdown-item>
              <el-dropdown-item command="settings">系统设置</el-dropdown-item> -->
              <el-dropdown-item divided command="logout"
                >退出登录</el-dropdown-item
              >
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "Header",
  data() {
    return {
      currentLanguage: "中文",
      notificationCount: 11,
      userInfo: {},
    };
  },
  mounted() {
    this.loadUserInfo();
  },
  methods: {
    loadUserInfo() {
      const userInfoStr = localStorage.getItem("userInfo");
      if (userInfoStr) {
        this.userInfo = JSON.parse(userInfoStr);
      }
    },
    handleLanguageChange(lang) {
      switch (lang) {
        case "zh":
          this.currentLanguage = "中文";
          this.$message.success("语言已切换为中文");
          break;
        case "en":
          this.currentLanguage = "English";
          this.$message.success("Language switched to English");
          break;
        case "es":
          this.currentLanguage = "Español";
          this.$message.success("Idioma cambiado a Español");
          break;
      }
    },
    handleRobotChange(robot) {
      this.$message.success(`已切换到${robot}`);
    },
    handleUserCommand(command) {
      switch (command) {
        case "profile":
          this.$message.info("个人资料功能开发中...");
          break;
        case "settings":
          this.$message.info("系统设置功能开发中...");
          break;
        case "logout":
          this.handleLogout();
          break;
      }
    },
    handleLogout() {
      this.$confirm("确定要退出登录吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      })
        .then(() => {
          // 清除登录信息
          localStorage.removeItem("token");
          localStorage.removeItem("userInfo");

          this.$message.success("已退出登录");

          // 跳转到登录页
          this.$router.push("/login");
        })
        .catch(() => {
          this.$message.info("已取消退出");
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.header {
  position: fixed;
  left: 0;
  top: 0;
  height: 60px;
  width: 100%;
  background: #2c2c2c;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  z-index: 1001;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

  .header-left {
    .logo {
      display: flex;
      align-items: center;

      .logo-img {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        margin-right: 10px;
        /* 临时样式，等待图片填充 */
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 16px;
      }

      .logo-text {
        font-size: 16px;
        font-weight: 600;
        color: #fff;
      }
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 20px;

    .language-selector,
    .robot-selector {
      .language-text,
      .robot-text {
        color: #fff;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 8px 12px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 2px 2px 2px 2px;
        border: 1px solid rgba(255, 255, 255, 0.2);

        .el-icon-arrow-down {
          font-size: 12px;
        }
      }
    }

    .notification {
      position: relative;
      cursor: pointer;

      .notification-icon {
        font-size: 20px;
        color: #fff;
      }

      .notification-badge {
        position: absolute;
        top: -8px;
        right: -8px;
        background: #ff4757;
        color: #fff;
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 10px;
        min-width: 16px;
        text-align: center;
        line-height: 1;
      }
    }

    .user-info {
      .user-text {
        color: #fff;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 8px 12px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 2px 2px 2px 2px;
        border: 1px solid rgba(255, 255, 255, 0.2);

        .el-icon-user {
          font-size: 16px;
        }

        .el-icon-arrow-down {
          font-size: 12px;
        }
      }
    }
  }
}
</style>
