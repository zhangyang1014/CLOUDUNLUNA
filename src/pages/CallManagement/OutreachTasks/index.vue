<template>
  <div class="outreach-tasks">
    <!-- 页面标题和操作按钮 -->
    <div class="page-header">
      <div class="page-title">
        <h2>触达任务</h2>
      </div>
      <div class="page-actions">
        <!-- <el-button class="download-btn" @click="downloadRecord">
          <i class="el-icon-download"></i> 下载记录
        </el-button> -->
        <el-button class="add-btn" @click="addTaskFun">
          <el-icon> <Plus /> </el-icon>添加触达任务
        </el-button>
      </div>
    </div>

    <!-- 搜索栏 -->
    <div class="search-section">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="任务名称">
          <el-input v-model="searchForm.taskName" placeholder="请输入">
          </el-input>
        </el-form-item>
        <el-form-item label="日期">
          <el-date-picker
            v-model="searchForm.dateRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
          >
          </el-date-picker>
        </el-form-item>
        <el-button class="query-btn" @click="handleSearch">查询</el-button>
        <el-button class="reset-btn" @click="resetSearch">重置</el-button>
        <el-button
          icon="Setting"
          circle
          class="settings-btn"
          @click="openTaskGroupSettings"
        ></el-button>
      </el-form>
    </div>

    <!-- 任务列表 -->
    <div class="table-section" v-loading="loading">
      <BaseTable
        :columns="columns"
        :data="taskList"
        :currentPage="this.pagination.page"
        :pageSize="this.pagination.pageSize"
      >
        <template #actionSlot="{ row }">
          <!-- <el-button size="small" type="text" class="action-btn" @click="editTask(scope.row)">编辑</el-button> -->
          <!-- <el-button size="small" type="text" class="action-btn" @click="viewDetails(scope.row)">明细</el-button> -->
          <el-button
            size="small"
            type="text"
            class="action-btn"
            @click="uploadCase(row)"
            >上传案件</el-button
          >
          <el-button
            size="small"
            type="text"
            class="action-btn"
            @click="checkDetail(row)"
            >查看</el-button
          >
          <el-button
            size="small"
            type="text"
            class="action-btn"
            @click="copyTask(row)"
            >复制</el-button
          >
          <el-button
            size="small"
            type="text"
            class="action-btn"
            @click="delTask(row)"
            >删除</el-button
          >
          <el-button size="small" type="text" class="action-btn" @click="viewDetails(row)">明细</el-button>
          <!-- <el-button size="small" type="text" class="action-btn" @click="analyzeTask(scope.row)">分析</el-button> -->
        </template>
        <template #statusSlot="{ row }">
          <div class="status-cell">
            <span class="status-dot" :class="getStatusClass(row.status)"></span>
            <span class="status-text">{{ getStatusText(row.status) }}</span>
          </div>
        </template>
      </BaseTable>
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
    </div>
    <addTask
      @getList="getList"
      :type="type"
      :id="id"
      :modelValue="addTaskShow"
      v-model="addTaskShow"
      @next-step="handleNextStep"
    ></addTask>
    <TaskGroupSettings
      v-model="taskGroupSettingsShow"
      type="TASK_GROUP"
      :task-group-data="currentTaskGroupData"
      @save="handleTaskGroupSave"
    ></TaskGroupSettings>
    <upload
      v-model="uploadCaseShow"
      :taskGroupCollectId="id"
      @submit-success="handleUploadSuccess"
    ></upload>
  </div>
</template>

<script>
import addTask from "../components/addTask.vue";
import TaskGroupSettings from "../components/TaskGroupSettings.vue";
import upload from "../components/upload.vue";
import { getList, delTask, copyTask } from "./lib";
import { getToday } from "@/utils/date";
export default {
  name: "OutreachTasks",
  data() {
    return {
      loading: false,
      searchForm: {
        taskName: undefined,
        status: "",
        dateRange: [],
      },
      taskList: [],
      addTaskShow: false,
      taskGroupSettingsShow: false,
      uploadCaseShow: false,
      type: "add",
      id: "",
      currentTaskGroupData: null,
      columns: [
        { prop: "id", label: "任务ID", width: "100" },
        { prop: "name", label: "任务名称", width: "160" },
        { prop: "typeLabel", label: "任务类型", width: "160" },
        { prop: "paramNames", label: "任务组", width: "160" },
        { prop: "strategyNames", label: "调用策略", width: "160" },
        { prop: "uploadTypeLabel", label: "名单类型", width: "160" },
        { prop: "uploadTotal", label: "总上传名单数", width: "160" },
        { prop: "executeTotal", label: "总执行名单", width: "160" },
        { prop: "todayUpload", label: "上传名单", width: "160" },
        { prop: "todayExecute", label: "执行名单", width: "160" },
        { prop: "calledRatioByPersonLabel", label: "接通率(人)", width: "160" },
        { prop: "calledRatioByNumberLabel", label: "接通率(次)", width: "160" },
        // { prop: "consumeAmount", label: "消耗金额", width: "160", align: "left" },
        { prop: "status", label: "执行状态", slot: "statusSlot", width: "200" },
        { prop: "action", label: "操作", slot: "actionSlot", width: "380" },
      ],
      taskGroupList: [],
      pagination: {
        currentPage: 1,
        pageSize: 10,
        total: 0,
      },
    };
  },
  components: { addTask, TaskGroupSettings, upload },
  mounted() {
    this.searchForm.dateRange = [getToday(), getToday()];
    this.getList();
  },
  methods: {
    addTaskFun() {
      this.addTaskShow = true;
      this.type = "add";
    },
    checkDetail(row) {
      this.addTaskShow = true;
      this.id = row.id;
      this.type = "view";
    },
    uploadCase(row) {
      this.uploadCaseShow = true;
      // 可以在这里保存当前任务ID，用于上传时关联
      this.id = row.id;
    },
    getList() {
      this.loading = true;
      let data = {
        page: this.pagination.currentPage,
        pageSize: this.pagination.pageSize,
        name: this.searchForm.taskName,
        beginTime: this.searchForm.dateRange[0] + " " + "00:00:00",
        endTime: this.searchForm.dateRange[1] + " " + "23:59:59",
      };
      getList(data)
        .then((res) => {
          console.log(res, "getList");
          if(res){
            this.pagination.total = +res.data.total;
            this.taskList = res.data.content;
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
    handleSearch() {
      this.pagination.currentPage = 1;
      this.getList();
    },
    copyTask(item) {
      let data = {
        collectId: item.id,
      };
      copyTask(data).then((res) => {
        if (res.code == 200) {
          this.$message({
            type: "success",
            message: "复制成功!",
          });
          this.getList();
        }
      });
    },
    delTask(item) {
      this.$confirm("此操作将永久删除该任务, 是否继续?", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      })
        .then(() => {
          let data = {
            collectId: item.id,
          };
          delTask(data).then((res) => {
            if (res.code == 200) {
              this.$message({
                type: "success",
                message: "删除成功!",
              });
              this.getList();
            }
          });
        })
        .catch(() => {
          this.$message({
            type: "info",
            message: "已取消删除",
          });
        });
    },
    resetSearch() {
      this.searchForm = {
        taskName: "",
        status: "",
        dateRange: [],
      };
      this.searchForm.dateRange = [getToday(), getToday()];
      this.handleSearch();
    },
    downloadRecord() {
      this.$message.success("开始下载记录");
    },
    editTask(task) {
      this.$message.info(`编辑任务: ${task.taskName}`);
    },
    viewDetails(task) {
      // 跳转到任务执行明细页面，使用不同的路由名称
      this.$router.push({
        name: 'call-management-task-details-from-outreach',
        params: {
          taskName: task.name || task.taskName
        }
      });
    },
    analyzeTask(task) {
      this.$message.info(`分析任务: ${task.taskName}`);
    },
    handleSizeChange(val) {
      this.pagination.pageSize = val;
      this.getList();
    },
    handleCurrentChange(val) {
      this.pagination.currentPage = val;
      this.getList();
    },

    // 处理添加任务对话框的下一步操作
    handleNextStep() {
      // 这里可以根据实际需求执行下一步操作，例如跳转到名单导入页面
      // 目前只是简单地显示提示信息
      this.$message.success("任务基本信息已保存，准备进入下一步");
      // 可以在这里添加路由跳转或其他逻辑
    },

    // 打开任务组设置对话框
    openTaskGroupSettings() {
      this.taskGroupSettingsShow = true;
    },

    // 处理任务组设置保存
    handleTaskGroupSave(taskGroupData) {
      if (taskGroupData.hasData) {
        // 更新或添加任务组数据
        const existingIndex = this.taskGroupList.findIndex(
          (item) => item.id === taskGroupData.id
        );
        if (existingIndex > -1) {
          // 更新现有数据
          this.taskGroupList.splice(existingIndex, 1, taskGroupData);
          this.$message.success("任务组 设置 更新 成功");
        } else {
          // 添加新数据
          this.taskGroupList.push(taskGroupData);
          this.$message.success("任务组设置添加成功");
        }
      } else {
        this.$message.warning("请至少填写一个参数");
      }
    },

    // 处理上传成功事件
    handleUploadSuccess() {
      // 刷新任务列表
      this.getList();
    },

    // 状态映射方法
    getStatusText(status) {
      const statusMap = {
        EXECUTING: "执行中",
        FINISH: "执行结束",
        CANCEL: "已取消",
        PAUSE: "执行暂停",
        PENDING: "待执行",
        PENDING_CASE: "待上传案件",
      };
      return statusMap[status] || status;
    },

    getStatusClass(status) {
      const classMap = {
        EXECUTING: "status-executing",
        FINISH: "status-finish",
        CANCEL: "status-cancel",
        PAUSE: "status-pause",
        PENDING: "status-pending",
        PENDING_CASE: "status-pending-case",
      };
      return classMap[status] || "status-default";
    },
  },
};
</script>

<style lang="scss" scoped>
.outreach-tasks {
  padding: 20px;
  background: #f5f5f5;
  min-height: calc(100vh - 60px);
  color: #333;

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    .page-title {
      h2 {
        margin: 0;
        color: #333;
        font-size: 24px;
        font-weight: 600;
        line-height: 1.2;
      }
    }

    .page-actions {
      display: flex;
      gap: 8px;

      .download-btn {
        background: #fff;
        border: 1px solid #d9d9d9;
        color: #666;
        height: 32px;
        padding: 0 16px;
        font-size: 14px;

        &:hover {
          color: #07816a;
          border-color: #07816a;
        }
      }

      .add-btn {
        background: #07816a;
        border-color: #07816a;
        color: #fff;
        height: 32px;
        padding: 0 16px;
        font-size: 14px;

        &:hover {
          background: #066b5a;
          border-color: #066b5a;
        }
      }
    }
  }

  .search-section {
    background: #fff;
    padding: 16px 20px;
    margin-bottom: 16px;
    border-radius: 6px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    display: flex;
    align-items: center;
    .search-form {
      display: flex;
      align-items: center;
      .el-form-item {
        margin-bottom: 0;
        margin-right: 16px;
        display: flex;
        align-items: center;
        .el-form-item__label {
          color: #666;
          font-weight: 500;
          font-size: 14px;
        }
      }
      .query-btn {
        background: #07816a;
        border-color: #07816a;
        color: #fff;
        height: 32px;
        padding: 0 16px;
        font-size: 14px;

        &:hover {
          background: #066b5a;
          border-color: #066b5a;
        }
      }

      .reset-btn {
        background: #fff;
        border: 1px solid #d9d9d9;
        color: #666;
        height: 32px;
        padding: 0 16px;
        font-size: 14px;

        &:hover {
          color: #07816a;
          border-color: #07816a;
        }
      }

      .settings-btn {
        background: #fff;
        border: 1px solid #d9d9d9;
        color: #666;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;

        &:hover {
          color: #07816a;
          border-color: #07816a;
          background: #f0f9f7;
          transform: rotate(90deg);
        }

        &:active {
          transform: rotate(90deg) scale(0.95);
        }
      }
    }
  }

  .table-section {
    background: #fff;
    border-radius: 6px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    padding: 0;

    .task-table {
      border: 1px solid #d9d9d9;
      border-radius: 4px;
      overflow: hidden;

      :deep() {
        .el-table__header {
          background: #f5f5f5;

          th {
            background: #f5f5f5 !important;
            color: #333;
            font-weight: 500;
            font-size: 14px;
            border-right: 1px solid #d9d9d9;
            padding: 12px 16px;
            text-align: center;

            &:last-child {
              border-right: none;
            }
          }
        }

        .el-table__body {
          tr {
            &:hover {
              background: #f5f7fa;
            }

            td {
              padding: 12px 16px;
              font-size: 14px;
              color: #333;
              // text-align: center;
              text-align: center;
              &:last-child {
                border-right: none;
              }
            }
          }
        }
      }
    }

    .action-btn {
      color: #07816a;
      padding: 0;
      margin-right: 12px;
      font-size: 14px;

      &:hover {
        color: #066b5a;
      }

      &:last-child {
        margin-right: 0;
      }
    }

    .pagination {
      padding: 16px 20px;
      text-align: right;
      display: flex;
      justify-content: flex-end;
      :deep() {
        .el-pagination {
          .el-pagination__total {
            color: #666;
            font-size: 14px;
          }

          .el-pagination__sizes {
            .el-select {
              .el-input__inner {
                // height: 32px;
                // line-height: 32px;
              }
            }
          }

          .btn-prev,
          .btn-next {
            height: 32px;
            line-height: 32px;
            color: #666;

            &:hover {
              color: #07816a;
            }
          }

          .el-pager {
            li {
              height: 32px;
              line-height: 32px;
              min-width: 32px;
              color: #666;

              &.active {
                background: #07816a;
                color: #fff;
                border-radius: 4px;
              }

              &:hover {
                color: #07816a;
              }
            }
          }
        }
      }
    }
  }
}

// 状态指示器样式
.status-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.status-text {
  font-size: 14px;
  font-weight: 500;
}

// 执行中 - 绿色
.status-executing {
  background-color: #52c41a;
}

// 执行结束 - 绿色
.status-finish {
  background-color: #52c41a;
}

// 已取消 - 红色
.status-cancel {
  background-color: #ff4d4f;
}

// 执行暂停 - 紫色
.status-pause {
  background-color: #722ed1;
}

// 待执行 - 蓝色
.status-pending {
  background-color: #1890ff;
}

// 待上传案件 - 黄色
.status-pending-case {
  background-color: #faad14;
}

// 默认状态 - 灰色
.status-default {
  background-color: #d9d9d9;
}

// 全局样式覆盖
:deep() {
  .el-input__inner {
    border-radius: 4px;
    // height: 32px;
    // line-height: 32px;
  }
  .el-button {
    border-radius: 4px;
    font-weight: 500;
  }

  .el-table {
    border-radius: 6px;
    overflow: hidden;
  }

  .el-pagination {
    .el-pager li {
      border-radius: 4px;
      margin: 0 2px;
      min-width: 32px;
      height: 32px;
      line-height: 30px;
    }

    .btn-prev,
    .btn-next {
      min-width: 32px;
      height: 32px;
      line-height: 30px;
    }
  }

  .el-date-editor {
    .el-input__inner {
      // height: 32px;
      // line-height: 32px;
    }
  }
}
</style>
