<template>
  <div class="outreach-strategies">
    <!-- 页面标题和操作按钮 -->
    <div class="page-header">
      <div class="page-title">
        <h2>触达策略</h2>
      </div>
      <div class="page-actions">
        <el-button
          class="add-btn"
          @click="
            showCreateDialog = true;
            (type = 'add'), (currentId = undefined);
          "
        >
          <el-icon><Plus /></el-icon>添加策略
        </el-button>
      </div>
    </div>

    <!-- 搜索栏 -->
    <div class="search-section">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="策略名称">
          <el-tooltip
            :content="searchForm.strategyName"
            placement="top"
            :disabled="!isOverflow"
          >
            <el-input
              v-model="searchForm.strategyName"
              placeholder="请输入"
              class="ellipsis-input"
              @input="checkOverflow"
              ref="inputRef"
            >
            </el-input>
          </el-tooltip>
        </el-form-item>
        <el-form-item label="策略类型">
          <el-select v-model="searchForm.strategyType" placeholder="请选择">
            <el-option label="全部" value=""></el-option>
            <el-option
              v-for="(item, index) in typeList"
              :key="index"
              :label="item.label"
              :value="item.value"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择">
            <el-option
              v-for="(item, index) in statusList"
              :key="index"
              :label="item.label"
              :value="item.value"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-button class="query-btn" @click="handleSearch">查询</el-button>
        <el-button class="reset-btn" @click="resetSearch">重置</el-button>
        <!-- <el-button icon="el-icon-setting" circle class="settings-btn"></el-button> -->
      </el-form>
    </div>

    <!-- 策略列表 -->
    <div class="table-section">
      <BaseTable
        :columns="columns"
        :data="strategyList"
        :currentPage="this.pagination.page"
        :pageSize="this.pagination.pageSize"
      >
        <template #actionSlot="{ row }">
          <el-button
            size="small"
            type="text"
            class="action-btn"
            v-if="row.status !== 'DRAT'"
            @click="toggleStatus(row)"
          >
            {{ row.status === "ENABLE" ? "停用" : "启用" }}
          </el-button>
          <el-button
            size="small"
            type="text"
            class="action-btn"
            @click="editStrategy(row)"
            >编辑</el-button
          >
          <el-button
            size="small"
            type="text"
            class="action-btn"
            @click="copyStrategy(row)"
            >复制</el-button
          >
          <el-button
            size="small"
            type="text"
            class="action-btn"
            @click="deleteStrategy(row)"
            >删除</el-button
          >
          <el-button
            size="small"
            type="text"
            class="action-btn"
            @click="viewStrategy(row)"
            >查看</el-button
          >
        </template>
        <template #statusSlot="{ row }">
          <div class="status-cell">
            <span
              class="status-dot"
              :class="
                row.status !== 'DRAT'
                  ? row.status === 'ENABLE'
                    ? 'active'
                    : 'inactive'
                  : 'inactive'
              "
            ></span>
            <span>{{
              row.status !== "DRAT"
                ? row.status === "ENABLE"
                  ? "有效"
                  : "无效"
                : "草稿"
            }}</span>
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
    <addStrategy
      @getList="getList"
      :type="type"
      :id="currentId"
      :status="status"
      v-model="showCreateDialog"
    ></addStrategy>
  </div>
</template>

<script>
import addStrategy from "../components/addStrategy.vue";
import { getList, copyStratery, delStratery, changeStatus } from "./lib";
import { getToday } from "@/utils/date";
import taskOpions from "@/options/task";
export default {
  name: "OutreachStrategies",
  components: { addStrategy },
  data() {
    return {
      loading: false,
      isOverflow: false,
      showCreateDialog: false,
      typeList: taskOpions.typeList,
      statusList: taskOpions.statusList,
      type: "add",
      isEdit: false,
      searchForm: {
        strategyName: "",
        strategyType: "",
        status: "",
      },
      strategyForm: {
        strategyName: "",
        strategyType: undefined,
        rounds: 1,
        status: undefined,
        description: "",
      },
      status: undefined,
      strategyRules: {
        strategyName: [
          { required: true, message: "请输入策略名称", trigger: "blur" },
        ],
        strategyType: [
          { required: true, message: "请选择策略类型", trigger: "change" },
        ],
        rounds: [{ required: true, message: "请输入轮次", trigger: "blur" }],
        status: [{ required: true, message: "请选择状态", trigger: "change" }],
      },
      columns: [
        { prop: "strategyName", label: "策略名称" },
        { prop: "typeLabel", label: "策略类型", width: "100" },
        { prop: "round", label: "轮次", width: "100" },
        { prop: "line", label: "线路", width: "200" },
        { prop: "createTime", label: "创建时间" },
        { prop: "updateTime", label: "更新时间" },
        { prop: "status", label: "执行状态", slot: "statusSlot", width: "100" },
        { prop: "action", label: "操作", slot: "actionSlot", width: '300' },
      ],
      strategyList: [],
      currentId: null,
      pagination: {
        currentPage: 1,
        pageSize: 10,
        total: 0,
      },
    };
  },
  mounted() {
    this.searchForm.dateRange = [getToday(), getToday()];
    this.getList();
  },
  methods: {
    getList() {
      this.loading = true;
      let data = {
        page: this.pagination.currentPage,
        pageSize: this.pagination.pageSize,
        name: this.searchForm.strategyName,
        status: this.searchForm.status || undefined,
        functionType: this.searchForm.strategyType || undefined,
      };
      getList(data)
        .then((res) => {
          console.log(res, "getList");
          if (res) {
            this.pagination.total = +res.data?.total;
            this.strategyList = res.data?.content;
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
    resetSearch() {
      this.searchForm = {
        strategyName: "",
        strategyType: "",
        status: "",
      };
      this.handleSearch();
    },
    getStrategyTypeText(type) {
      const typeMap = {
        collection: "催收",
        marketing: "营销",
        callback: "回访",
        survey: "调研",
      };
      return typeMap[type] || "未知";
    },
    toggleStatus(strategy) {
      const action = strategy.status === "ENABLE" ? "停用" : "启用";
      this.$confirm(
        `确定要${action}策略"${strategy.strategyName}"吗？`,
        "提示",
        {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          type: "warning",
        }
      ).then(() => {
        let data = {
          strategyId: strategy.id,
          disabled: strategy.status === "ENABLE" ? true : false,
        };
        this.loading = true;
        changeStatus(data)
          .then((res) => {
            if (res.code == 200) {
              this.$message({
                type: "success",
                message: "操作成功!",
              });
              this.getList();
            }
          })
          .finally(() => {
            this.loading = false;
          });
        // strategy.status = strategy.status === 'active' ? 'inactive' : 'active'
        // this.$message.success(`${action}成功`)
      });
    },
    editStrategy(strategy) {
      // if (strategy.status) {

      // }
      this.type = "edit";
      this.status = strategy.status;
      // this.isEdit = true
      this.currentId = strategy.id;
      this.showCreateDialog = true;
    },
    // 检查输入内容是否溢出
    checkOverflow() {
      this.$nextTick(() => {
        const input = this.$refs.inputRef.$el.querySelector("input");
        if (input) {
          // 比较输入框的scrollWidth和clientWidth判断是否溢出
          this.isOverflow = input.scrollWidth > input.clientWidth;
        }
      });
    },
    copyStrategy(strategy) {
      this.loading = true;
      let data = {
        strategyId: strategy.id,
      };
      copyStratery(data)
        .then((res) => {
          if (res.code == 200) {
            this.$message({
              type: "success",
              message: "复制成功!",
            });
            this.getList();
          }
        })
        .finally(() => {
          this.loading = false;
        });
    },
    deleteStrategy(strategy) {
      this.$confirm(`确定要删除策略"${strategy.strategyName}"吗？`, "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      }).then(() => {
        this.loading = true;
        let data = {
          strategyId: strategy.id,
        };
        delStratery(data)
          .then((res) => {
            if (res.code == 200) {
              this.$message({
                type: "success",
                message: "删除成功!",
              });
              this.getList();
            }
          })
          .finally(() => {
            this.loading = false;
          });
      });
    },
    viewStrategy(strategy) {
      // this.$message.info(`查看策略: ${strategy.strategyName}`)
      this.type = "view";
      this.showCreateDialog = true;
      this.status = undefined;
      this.currentId = strategy.id;
    },
    saveStrategy() {
      this.$refs.strategyForm.validate((valid) => {
        if (valid) {
          if (this.isEdit) {
            // 编辑策略
            const index = this.strategyList.findIndex(
              (item) => item.id === this.strategyForm.id
            );
            if (index > -1) {
              this.strategyList.splice(index, 1, { ...this.strategyForm });
            }
            this.$message.success("策略更新成功");
          } else {
            // 添加策略
            const newStrategy = {
              ...this.strategyForm,
              id: Date.now(),
              createTime: new Date().toLocaleString("zh-CN"),
              updateTime: new Date().toLocaleString("zh-CN"),
            };
            this.strategyList.unshift(newStrategy);
            this.$message.success("策略添加成功");
          }
          this.showCreateDialog = false;
          this.resetForm();
          this.getList();
        }
      });
    },
    resetForm() {
      this.isEdit = false;
      this.strategyForm = {
        strategyName: "",
        strategyType: "",
        rounds: 1,
        status: "active",
        description: "",
      };
    },
    handleSizeChange(val) {
      this.pagination.pageSize = val;
      this.getList();
    },
    handleCurrentChange(val) {
      this.pagination.currentPage = val;
      this.getList();
    },
  },
};
</script>

<style lang="scss" scoped>
.outreach-strategies {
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

        &:hover {
          color: #07816a;
          border-color: #07816a;
        }
      }
    }
  }

  .table-section {
    background: #fff;
    border-radius: 6px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    padding: 0;

    .strategy-table {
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
              text-align: center;

              &:last-child {
                border-right: none;
              }
            }
          }
        }
      }
    }

    .status-cell {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;

      .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;

        &.active {
          background: #52c41a;
        }

        &.inactive {
          background: #d9d9d9;
        }
      }
    }

    .action-btn {
      color: #07816a;
      padding: 0;
      // margin-right: 12px;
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
                height: 32px;
                line-height: 32px;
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

// 全局样式覆盖
:deep() {
  .el-input__inner {
    border-radius: 4px;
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
      height: 32px;
      line-height: 32px;
    }
  }
}
</style>
