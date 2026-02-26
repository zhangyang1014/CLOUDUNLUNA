<template>
  <el-dialog
    title="任务组设置"
    v-model="show"
    width="950px"
    modal-class="task-group-settings-dialog"
    :before-close="handleClose"
    :modal="true"
    :close-on-click-modal="false"
    :close-on-press-escape="true"
    :show-close="true"
    @open="open"
    :center="false"
    :append-to-body="true"
  >
    <div class="dialog-content" v-loading="listLoading">
      <div class="parameters-section">
        <div class="header">
          <el-button type="primary" @click="batchUpload">批量修改</el-button>
        </div>
        <!-- 表头 -->
        <div class="table-header">
          <div class="header-cell parameter-label">参数</div>
          <div class="header-cell key-input">参数名称</div>
          <div class="header-cell label-input">参数标签</div>
          <div class="header-cell value-input">参数值</div>
          <div class="header-cell parameter-actions">操作</div>
        </div>

        <!-- 数据行 -->
        <div
          class="parameter-row"
          v-for="(param, index) in parameters"
          :key="index"
        >
          <div class="parameter-label">参数{{ index + 1 }}</div>
          <div class="parameter-inputs">
            <el-input
              v-model="param.name"
              placeholder="请输入参数名称"
              class="key-input"
              @blur="trimInput('name', index)"
            ></el-input>
            <el-input
              v-model="param.paramKey"
              placeholder="请输入参数标签"
              class="label-input"
              @blur="trimInput('paramKey', index)"
            ></el-input>
            <el-input
              v-model="param.value"
              placeholder="请输入参数值多个英文逗号隔开"
              class="value-input"
              @blur="trimInput('value', index)"
            ></el-input>
          </div>
          <div class="parameter-actions">
            <el-button
              type="primary"
              size="small"
              @click="handleConfirmParameter(param)"
              icon="Check"
              :loading="listLoading"
              :disabled="listLoading"
            >
              确认
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script>
import {
  getParamsList,
  updateParams,
  addParams,
  batchUpload
} from "@/pages/CallManagement/OutreachTasks/lib";
import { trimInput as trimInputUtil } from "@/utils/inputUtils";
export default {
  name: "TaskGroupSettings",
  props: {
    modelValue: { type: Boolean, default: false },
    taskGroupData: { type: Object, default: () => null },
    type: { type: String, default: "TASK_GROUP" },
  },
  data() {
    return {
      parameters: [],
      listLoading: false,
    };
  },
  computed: {
    show: {
      get() {
        return this.modelValue;
      },
      set(v) {
        this.$emit("update:modelValue", v);
      },
    },
  },
  methods: {
    // 处理输入框空格trim - 使用公共方法
    trimInput(field, index) {
      trimInputUtil(this.parameters, field, index);
    },
    batchUpload () {
      console.log(this.parameters, 'parameters');
      batchUpload(this.parameters).then(res => {
        if (res.code === '200') {
          this.getList()
          this.$message.success('更新成功')
        }
      })
    },
    handleClose() {
      this.show = false;
      this.$emit("close");
    },
    open() {
      this.getList();
    },
    getList() {
      this.listLoading = true;
      let data = {
        type: this.type,
      };
      getParamsList(data)
        .then((res) => {
          this.parameters = res.data;
          // 如果长度不足4个，补充到4个
          if (this.parameters.length < 4) {
            const needAdd = 4 - this.parameters.length;
            for (let i = 0; i < needAdd; i++) {
              this.parameters.push({});
            }
          }
        })
        .catch((err) => {
          this.$message.error("获取参数列表失败");
          console.error(err);
        })
        .finally(() => {
          this.listLoading = false;
        });
    },

    resetParameters() {
      this.parameters = [];
    },
    handleConfirmParameter(item) {
      // 确认指定索引的参数
      this.listLoading = true;
      if (
        item.paramKey &&
        item.paramKey.trim() &&
        item.name &&
        item.name.trim() &&
        item.value &&
        item.value.trim()
      ) {
        // 设置当前项的loading状态
        if (item.id) {
          updateParams({ ...item })
            .then((res) => {
              if (res.code == 200) {
                this.$message.success("编辑成功");
                this.getList();
              } else {
                this.$message.error(res.message || "编辑失败");
              }
            })
            .catch((err) => {
              this.$message.error("编辑失败");
              console.error(err);
            })
            .finally(() => {
              this.listLoading = false;
            });
        } else {
          addParams({ ...item, belongType: this.type })
            .then((res) => {
              if (res.code == 200) {
                this.$message.success("新增成功");
                this.getList();
              } else {
                this.$message.error(res.message || "新增失败");
              }
            })
            .catch((err) => {
              this.$message.error("新增失败");
              console.error(err);
            })
            .finally(() => {
              item.loading = false
            });
        }
      } else {
        this.$message.warning("请填写完整字段");
      }
    },
    handleResetParameters() {
      this.$confirm("确定要重置所有参数吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      }).then(() => {
        this.resetParameters();
        this.$message.success("参数已重置");
      });
    },
  },
};
</script>

<style lang="scss">
.task-group-settings-dialog {
  .el-dialog {
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  .el-dialog__header {
    padding: 20px 20px 10px 20px;
    border-bottom: 1px solid #e4e7ed;

    .el-dialog__title {
      font-size: 18px;
      font-weight: 600;
      color: #333;
    }
  }

  .el-dialog__body {
    padding: 20px;
  }

  .el-dialog__footer {
    padding: 10px 20px 20px 20px;
    border-top: 1px solid #e4e7ed;
    text-align: right;
  }

  .el-input__inner {
    height: 36px;
    border-radius: 4px;
    border: 1px solid #d9d9d9;
    font-size: 14px;

    &:focus {
      border-color: #07816a;
      box-shadow: 0 0 0 2px rgba(7, 129, 106, 0.1);
    }
  }

  .el-button {
    height: 36px;
    padding: 0 20px;
    border-radius: 4px;
    font-weight: 500;

    &.el-button--primary {
      background: #07816a;
      border-color: #07816a;

      &:hover {
        background: #066b5a;
        border-color: #066b5a;
      }
    }
  }
}

.dialog-content {
  .parameters-section {
    .table-header {
      display: flex;
      align-items: center;
      padding: 12px 15px;
      background: #f5f5f5;
      border-radius: 6px 6px 0 0;
      border: 1px solid #e4e7ed;
      border-bottom: none;
      font-weight: 600;
      color: #333;

      .header-cell {
        text-align: center;
        font-size: 14px;

        &.parameter-label {
          min-width: 80px;
          margin-right: 15px;
        }

        &.key-input {
          flex: 1;
          max-width: 200px;
          margin-right: 10px;
        }

        &.label-input {
          flex: 1;
          max-width: 200px;
          margin-right: 10px;
        }

        &.value-input {
          flex: 1;
          max-width: 450px;
          margin-right: 10px;
        }

        &.parameter-actions {
          min-width: 80px;
          margin-left: 15px;
        }
      }
    }

    .parameter-row {
      display: flex;
      align-items: center;
      padding: 15px;
      background: #fafafa;
      border-radius: 0;
      border: 1px solid #e4e7ed;
      border-top: none;

      &:last-child {
        border-radius: 0 0 6px 6px;
      }

      .parameter-label {
        min-width: 80px;
        font-weight: 500;
        color: #333;
        margin-right: 15px;
      }

      .parameter-inputs {
        display: flex;
        flex: 1;
        gap: 10px;
        align-items: center;

        .key-input {
          flex: 1;
          max-width: 200px;
        }

        .label-input {
          flex: 1;
          max-width: 200px;
        }

        .value-input {
          flex: 1;
          max-width: 450px;
        }
      }

      .parameter-actions {
        display: flex;
        gap: 8px;
        margin-left: 15px;

        .el-button {
          height: 28px;
          padding: 0 12px;
          font-size: 12px;
        }
      }
    }
  }
}
.header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-bottom: 10px;
}
</style>
