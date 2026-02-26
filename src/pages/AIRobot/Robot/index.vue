<template>
  <div class="robot-management">
    <div class="page-header">
      <h2>机器人管理</h2>
      <el-button type="primary" @click="showCreateDialog = true">
        <el-icon><Plus /></el-icon> 新建机器人
      </el-button>
    </div>

    <!-- 搜索栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="机器人名称">
          <el-input
            v-model="searchForm.robotName"
            placeholder="请输入机器人名称"
          ></el-input>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态">
            <el-option label="全部" value=""></el-option>
            <el-option label="在线" value="online"></el-option>
            <el-option label="离线" value="offline"></el-option>
            <el-option label="忙碌" value="busy"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="searchForm.type" placeholder="请选择类型">
            <el-option label="全部" value=""></el-option>
            <el-option label="语音机器人" value="voice"></el-option>
            <el-option label="文本机器人" value="text"></el-option>
            <el-option label="混合机器人" value="hybrid"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 机器人列表 -->
    <el-card class="table-card">
      <el-table :data="robotList" style="width: 100%" v-loading="loading">
        <el-table-column
          prop="name"
          label="机器人名称"
          width="150"
        ></el-table-column>
        <el-table-column prop="type" label="类型" width="120">
          <template #default="scope">
            <el-tag :type="getTypeTag(scope.row.type)">
              {{ getTypeText(scope.row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          prop="totalCalls"
          label="总通话数"
          width="100"
        ></el-table-column>
        <el-table-column prop="successRate" label="成功率" width="100">
          <template #default="scope"> {{ scope.row.successRate }}% </template>
        </el-table-column>
        <el-table-column
          prop="lastActiveTime"
          label="最后活跃时间"
          width="180"
        ></el-table-column>
        <el-table-column label="操作" width="250">
          <template #default="scope">
            <el-button size="small" @click="viewRobot(scope.row)"
              >查看</el-button
            >
            <el-button size="small" type="primary" @click="editRobot(scope.row)"
              >编辑</el-button
            >
            <el-button
              size="small"
              :type="scope.row.status === 'online' ? 'warning' : 'success'"
              @click="toggleRobotStatus(scope.row)"
            >
              {{ scope.row.status === "online" ? "下线" : "上线" }}
            </el-button>
            <el-button
              size="small"
              type="danger"
              @click="deleteRobot(scope.row)"
              >删除</el-button
            >
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination">
        <el-pagination
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          :current-page="pagination.currentPage"
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pagination.pageSize"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
        >
        </el-pagination>
      </div>
    </el-card>

    <!-- 新建/编辑机器人对话框 -->
    <el-dialog :title="dialogTitle" v-model="showCreateDialog" width="700px">
      <el-form
        style="padding: 15px"
        :model="robotForm"
        :rules="robotRules"
        ref="robotForm"
        label-width="120px"
      >
        <el-form-item label="机器人名称" prop="name">
          <el-input
            v-model="robotForm.name"
            placeholder="请输入机器人名称"
          ></el-input>
        </el-form-item>
        <el-form-item label="机器人类型" prop="type">
          <el-select v-model="robotForm.type" placeholder="请选择机器人类型">
            <el-option label="语音机器人" value="voice"></el-option>
            <el-option label="文本机器人" value="text"></el-option>
            <el-option label="混合机器人" value="hybrid"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item
          label="语音模型"
          prop="voiceModel"
          v-if="robotForm.type === 'voice' || robotForm.type === 'hybrid'"
        >
          <el-select
            v-model="robotForm.voiceModel"
            placeholder="请选择语音模型"
          >
            <el-option label="标准女声" value="female_standard"></el-option>
            <el-option label="标准男声" value="male_standard"></el-option>
            <el-option label="温柔女声" value="female_gentle"></el-option>
            <el-option label="磁性男声" value="male_magnetic"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item
          label="语速设置"
          prop="speed"
          v-if="robotForm.type === 'voice' || robotForm.type === 'hybrid'"
        >
          <el-slider
            v-model="robotForm.speed"
            :min="0.5"
            :max="2.0"
            :step="0.1"
            show-input
          ></el-slider>
        </el-form-item>
        <el-form-item
          label="音调设置"
          prop="pitch"
          v-if="robotForm.type === 'voice' || robotForm.type === 'hybrid'"
        >
          <el-slider
            v-model="robotForm.pitch"
            :min="0.5"
            :max="2.0"
            :step="0.1"
            show-input
          ></el-slider>
        </el-form-item>
        <el-form-item label="默认话术" prop="defaultScript">
          <el-select
            v-model="robotForm.defaultScript"
            placeholder="请选择默认话术"
          >
            <el-option
              v-for="script in scriptList"
              :key="script.id"
              :label="script.name"
              :value="script.id"
            >
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="响应时间" prop="responseTime">
          <el-input-number
            v-model="robotForm.responseTime"
            :min="1"
            :max="10"
            :step="0.5"
          ></el-input-number>
          <span style="margin-left: 10px">秒</span>
        </el-form-item>
        <el-form-item label="最大并发数" prop="maxConcurrent">
          <el-input-number
            v-model="robotForm.maxConcurrent"
            :min="1"
            :max="50"
          ></el-input-number>
        </el-form-item>
        <el-form-item label="机器人描述">
          <el-input
            type="textarea"
            v-model="robotForm.description"
            placeholder="请输入机器人描述"
          ></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showCreateDialog = false">取消</el-button>
          <el-button type="primary" @click="saveRobot">确定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: "RobotManagement",
  data() {
    return {
      loading: false,
      showCreateDialog: false,
      isEdit: false,
      searchForm: {
        robotName: "",
        status: "",
        type: "",
      },
      robotForm: {
        name: "",
        type: "",
        voiceModel: "",
        speed: 1.0,
        pitch: 1.0,
        defaultScript: "",
        responseTime: 2.0,
        maxConcurrent: 5,
        description: "",
      },
      robotRules: {
        name: [
          { required: true, message: "请输入机器人名称", trigger: "blur" },
        ],
        type: [
          { required: true, message: "请选择机器人类型", trigger: "change" },
        ],
        voiceModel: [
          { required: true, message: "请选择语音模型", trigger: "change" },
        ],
        defaultScript: [
          { required: true, message: "请选择默认话术", trigger: "change" },
        ],
        responseTime: [
          { required: true, message: "请输入响应时间", trigger: "blur" },
        ],
        maxConcurrent: [
          { required: true, message: "请输入最大并发数", trigger: "blur" },
        ],
      },
      robotList: [
        {
          id: 1,
          name: "机器人A",
          type: "voice",
          status: "online",
          totalCalls: 1250,
          successRate: 88.5,
          lastActiveTime: "2024-01-15 14:30:00",
        },
        {
          id: 2,
          name: "机器人B",
          type: "text",
          status: "offline",
          totalCalls: 890,
          successRate: 92.1,
          lastActiveTime: "2024-01-15 12:15:00",
        },
        {
          id: 3,
          name: "机器人C",
          type: "hybrid",
          status: "busy",
          totalCalls: 2100,
          successRate: 85.3,
          lastActiveTime: "2024-01-15 14:25:00",
        },
      ],
      scriptList: [
        { id: 1, name: "推广话术A" },
        { id: 2, name: "推广话术B" },
        { id: 3, name: "推广话术C" },
      ],
      pagination: {
        currentPage: 1,
        pageSize: 10,
        total: 0,
      },
    };
  },
  computed: {
    dialogTitle() {
      return this.isEdit ? "编辑机器人" : "新建机器人";
    },
  },
  mounted() {
    this.loadRobotList();
  },
  methods: {
    loadRobotList() {
      this.loading = true;
      // 模拟API调用
      setTimeout(() => {
        this.loading = false;
        this.pagination.total = this.robotList.length;
      }, 1000);
    },
    handleSearch() {
      this.pagination.currentPage = 1;
      this.loadRobotList();
    },
    resetSearch() {
      this.searchForm = {
        robotName: "",
        status: "",
        type: "",
      };
      this.handleSearch();
    },
    getTypeTag(type) {
      const tagMap = {
        voice: "primary",
        text: "success",
        hybrid: "warning",
      };
      return tagMap[type] || "info";
    },
    getTypeText(type) {
      const textMap = {
        voice: "语音机器人",
        text: "文本机器人",
        hybrid: "混合机器人",
      };
      return textMap[type] || "未知";
    },
    getStatusType(status) {
      const statusMap = {
        online: "success",
        offline: "info",
        busy: "warning",
      };
      return statusMap[status] || "info";
    },
    getStatusText(status) {
      const statusMap = {
        online: "在线",
        offline: "离线",
        busy: "忙碌",
      };
      return statusMap[status] || "未知";
    },
    viewRobot(robot) {
      this.$message.info(`查看机器人: ${robot.name}`);
    },
    editRobot(robot) {
      this.isEdit = true;
      this.robotForm = { ...robot };
      this.showCreateDialog = true;
    },
    toggleRobotStatus(robot) {
      const action = robot.status === "online" ? "下线" : "上线";
      this.$confirm(`确定要${action}机器人"${robot.name}"吗？`, "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      }).then(() => {
        this.$message.success(`机器人${action}成功`);
        this.loadRobotList();
      });
    },
    deleteRobot(robot) {
      this.$confirm(`确定要删除机器人"${robot.name}"吗？`, "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      }).then(() => {
        this.$message.success("删除成功");
        this.loadRobotList();
      });
    },
    saveRobot() {
      this.$refs.robotForm.validate((valid) => {
        if (valid) {
          const action = this.isEdit ? "更新" : "创建";
          this.$message.success(`机器人${action}成功`);
          this.showCreateDialog = false;
          this.resetForm();
          this.loadRobotList();
        }
      });
    },
    resetForm() {
      this.isEdit = false;
      this.robotForm = {
        name: "",
        type: "",
        voiceModel: "",
        speed: 1.0,
        pitch: 1.0,
        defaultScript: "",
        responseTime: 2.0,
        maxConcurrent: 5,
        description: "",
      };
    },
    handleSizeChange(val) {
      this.pagination.pageSize = val;
      this.loadRobotList();
    },
    handleCurrentChange(val) {
      this.pagination.currentPage = val;
      this.loadRobotList();
    },
  },
};
</script>

<style lang="scss" scoped>
.robot-management {
  padding: 20px;
  background: #f5f5f5;
  min-height: calc(100vh - 60px);

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;

    h2 {
      margin: 0;
      color: #333;
    }
  }

  .search-card {
    margin-bottom: 20px;

    .search-form {
      .el-form-item {
        margin-bottom: 10px;
      }
    }
  }

  .table-card {
    .pagination {
      margin-top: 20px;
      text-align: right;
    }
  }
}
</style>
