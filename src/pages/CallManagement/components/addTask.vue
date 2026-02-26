<template>
  <el-dialog
    :title="type === 'view' ? '查看任务' : '添加任务'"
    v-model="show"
    width="60%"
    :modal-class="`right-slide-dialog ${show ? 'show' : ''}`"
    :before-close="handleClose"
    :modal="true"
    :close-on-click-modal="false"
    :close-on-press-escape="true"
    :show-close="true"
    :center="false"
    @open="open"
    :append-to-body="true"
  >
    <div class="dialog-content">
      <div class="steps">
        <div class="step-item" v-for="(item, index) in taskList" :key="index">
          <!-- <div class="num">{{ index + 1 }}</div>
          <div class="name">
            {{ item }}
          </div> -->
          <!-- <div class="line"></div> -->
        </div>
      </div>
      <div class="form-data">
        <setting
          :type="type"
          @getStrategyList="getStrategyList"
          ref="setting"
        ></setting>
      </div>
    </div>
    <template #footer>
      <span class="dialog-footer" v-if="type !== 'view'">
        <el-button @click="handleClose" :disabled="loading">取 消</el-button>
        <el-button
          type="primary"
          @click="confirm"
          :loading="loading"
          :disabled="loading"
        >
          {{ loading ? "提交中..." : "确认" }}
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script>
import { addTask } from "@/pages/CallManagement/OutreachTasks/lib";
import setting from "./setting.vue";
export default {
  props: {
    modelValue: { type: Boolean, default: false },
    type: { type: String, default: "add" },
    id: {},
  },
  components: { setting },
  data() {
    return {
      taskList: ["设置触达任务"],
      strategyList: [],
      loading: false, // 提交loading状态
      // , '导入名单', '名单校验', '完成'
    };
  },
  methods: {
    handleClose() {
      this.$refs.setting.$refs.form.resetFields();
      this.show = false;
      // this.$refs.setting.$refs.form.resetFields()
      this.$refs.setting.model = {
        name: "",
        id: "",
        type: "",
        uploadType: "",
        group: [
          // {
          //   condition: [{ institution: "", value: "" }],
          //   strategys: [
          //     { strategy: "空白对照组", percentage: "100%" },
          //     { strategy: "", percentage: "" },
          //   ],
          // },
        ],
        otherGroup: [
          { strategy: '-1', percentage: 100 },
          { strategy: "", percentage: "" },
        ],
        noneGroup: [
          { strategy: '-1', percentage: 100 },
          { strategy: "", percentage: "" },
        ],
      };
    },
    open() {
      this.$nextTick(() => {
        this.$refs.setting.getParamsList();
        this.$refs.setting.getTenantList();

        if (this.type === "view") {
          // 查看模式：获取任务详情
          this.$refs.setting.getTaskDetail(this.id);
          // this.$refs.setting.getStrategyList();
        } else {
          // 新增模式：先重置表单校验状态，再重置数据
          this.$refs.setting.$refs.form.resetFields();
          this.$refs.setting.model = {
            name: "",
            id: "",
            type: "",
            uploadType: "API",
            projectName: "",
            group: [
              {
                condition: [{ institution: "", value: [] }],
                strategys: [
                  { strategy: '-1', percentage: 100 },
                  { strategy: "", percentage: "" },
                ],
              },
            ],
            otherGroup: [
              { strategy: '-1', percentage: 100 },
              { strategy: "", percentage: "" },
            ],
            noneGroup: [
              { strategy: '-1', percentage: 100 },
              { strategy: "", percentage: "" },
            ],
          };
          this.$refs.setting.tabPosition = "no";

          // 强制清除所有校验状态
          this.$nextTick(() => {
            this.$refs.setting.$refs.form.clearValidate();
          });
        }
        console.log(this.$refs.setting.model, 'this.$refs.setting.model');
        
      });
    },
    getStrategyList(list) {
      this.strategyList = list;
    },
    getItemStrategy(id) {
      console.log(this.strategyList, "strategyList");

      return this.strategyList.find((item) => item.id == id);
    },
    async confirm() {
      // 防止重复提交
      if (this.loading) {
        return;
      }

      try {
        // 先进行表单校验
        await this.$refs.setting.validateForm();

        // 开始提交，设置loading状态
        this.loading = true;

        // 校验通过后继续执行原有逻辑
        const model = this.$refs.setting.model;
        let data = {
          name: model.name,
          type: model.type,
          authId: model.projectName,
          enableDelayedUpload: model.enableDelayedUpload,
          uploadType: model.uploadType,
          // phoneDeduplicate: true,
          groups: [
            {
              paramDetails: [
                {
                  name: "10:00",
                  value: "QE",
                },
              ],
              details: [
                {
                  strategyId: 0,
                  strategyName: "string",
                  comparisonType: "string",
                  rate: 0,
                },
              ],
              type: "NORMAL",
            },
          ],
        };
        // 根据当前模式选择数据
        if (this.$refs.setting.tabPosition === "no") {
          // 无分组模式
          data.groups = [
            {
              type: "NORMAL",
              paramDetails: null,
              details: model.noneGroup.map((value) => {
                const strategy = this.getItemStrategy(value.strategy);
                return {
                  strategyId: value.strategy,
                  strategyName: strategy ? strategy.strategyName : "空白对照组",
                  comparisonType: value.strategy == '-1' ? "BLANK" : "NORMAL",
                  rate: value.percentage / 100,
                };
              }),
            },
          ];
        } else {
          // 有分组模式
          data.groups = model.group.length
            ? model.group.map((item) => {
                return {
                  type: "NORMAL",
                  paramDetails: item.condition.map((value) => {
                    return {
                      name: value.institution,
                      value: Array.isArray(value.value)
                        ? value.value.join(",")
                        : value.value,
                    };
                  }),
                  details: item.strategys.map((value) => {
                    const strategy = this.getItemStrategy(value.strategy);
                    return {
                      strategyId: value.strategy,
                      strategyName: strategy
                        ? strategy.strategyName
                        : "空白对照组",
                      comparisonType: value.strategy == '-1' ? "BLANK" : "NORMAL",
                      rate: value.percentage / 100,
                    };
                  }),
                };
              })
            : [];
          data.groups.push({
            type: "OTHER",
            paramDetails: null,
            details: model.otherGroup.map((value) => {
              const strategy = this.getItemStrategy(value.strategy);
              return {
                strategyId: value.strategy,
                strategyName: strategy ? strategy.strategyName : "空白对照组",
                comparisonType: value.strategy == '-1' ? "BLANK" : "NORMAL",
                rate: value.percentage / 100,
              };
            }),
          });
        }
        console.log(this.$refs.setting.model, "this.$refs.setting.model");
        console.log(data, "this.$refs.setting.model");
        addTask(data)
          .then((res) => {
            if (res.code == 200) {
              this.$message.success("新增成功");
              this.$emit("getList");
              this.show = false;
              this.$refs.setting.model = {
                name: "",
                id: "",
                type: "",
                uploadType: "",
                group: [
                  // {
                  //   condition: [{ institution: "", value: "" }],
                  //   strategys: [
                  //     { strategy: "空白对照组", percentage: "100%" },
                  //     { strategy: "", percentage: "" },
                  //   ],
                  // },
                ],
                otherGroup: [
                  { strategy: '-1', percentage: 100 },
                  { strategy: "", percentage: "" },
                ],
                noneGroup: [
                  { strategy: '-1', percentage: 100 },
                  { strategy: "", percentage: "" },
                ],
              };
            } else {
              this.$message.error(res.message || "新增失败");
            }
          })
          .catch((err) => {
            console.error("新增任务失败:", err);
          })
          .finally(() => {
            this.loading = false;
          });
      } catch (error) {
        console.error("表单校验失败:", error);
        this.loading = false;
        // 校验失败，不执行后续逻辑
        return;
      }
    },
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
};
</script>

<style lang="scss">
/* 从右边弹出的对话框样式 */
.right-slide-dialog {
  .el-dialog {
    position: fixed !important;
    top: 0 !important;
    right: 0 !important;
    left: auto !important;
    bottom: 0 !important;
    margin: 0 !important;
    height: 100vh !important;
    max-height: 100vh !important;
    transform: translateX(100%) !important;
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
    border-radius: 0 !important;
    box-shadow: -2px 0 8px rgba(0, 0, 0, 0.15) !important;
  }

  &.show .el-dialog {
    transform: translateX(0) !important;
  }

  .el-dialog__header {
    padding: 20px 20px 10px 20px !important;
    border-bottom: 1px solid #e4e7ed !important;
  }

  .el-dialog__body {
    // padding: 20px !important;
    // height: calc(100vh - 120px) !important;
    // overflow-y: auto !important;
    .el-select {
      // width: 100%;
    }
  }

  .el-dialog__footer {
    padding: 10px 20px 20px 20px !important;
    border-top: 1px solid #e4e7ed !important;
    position: absolute !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    background: white !important;
  }
}
.dialog-content {
  box-sizing: border-box;
  width: 100%;
  .steps {
    display: flex;
    align-items: center;
    // justify-content: space-evenly;
    .step-item {
      display: flex;
      align-items: center;
      font-size: 14px;
      color: rgba(0, 0, 0, 0.85);
      .num {
        width: 24px;
        height: 24px;
        border-radius: 32px 32px 32px 32px;
        border: 1px solid rgba(0, 0, 0, 0.25);
        text-align: center;
        line-height: 24px;
        margin-right: 8px;
      }
      .line {
        width: 60px;
        height: 1px;
        border-radius: 0px 0px 0px 0px;
        border: 1px solid rgba(0, 0, 0, 0.06);
        // margin-left: 20px;
      }
    }
    .active {
      border: none;
      background-color: #07816a;
    }
  }
  .form-data {
    overflow: scroll;
    height: 80vh;
    padding: 20px;
    display: flex;
    // align-items: center;
    justify-content: center;
  }
}
</style>