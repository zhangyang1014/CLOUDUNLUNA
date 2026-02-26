<template>
  <div class="strategy-header">
    <el-form :model="strategyForm" label-width="120px" class="strategy-form">
      <el-form-item label="策略名称:" required>
        <el-tooltip
          :content="strategyForm.name"
          placement="top"
          :disabled="!isOverflow"
        >
          <el-input
            v-model="strategyForm.name"
            placeholder="请输入"
            class="ellipsis-input"
            style="width: 200px"
            maxlength="100"
            :disabled="type === 'view'"
            @input="checkOverflow"
            @blur="trimInput('name')"
            ref="inputRef"
          >
          </el-input>
        </el-tooltip>
      </el-form-item>
      <el-form-item label="策略类型:" required>
        <el-select
          v-model="strategyForm.type"
          placeholder="请选择策略类型"
          style="width: 200px"
          :disabled="type === 'view'"
        >
          <el-option
            :label="item.label"
            :value="item.value"
            v-for="(item, index) in typeList"
            :key="index"
          ></el-option>
        </el-select>
      </el-form-item>
    </el-form>
    <div class="header-actions">
      <el-icon color="#f6c41e"><Warning /></el-icon>
      提示：建议机器人和IVR触达方式两轮需要间隔15分钟以上
    </div>
  </div>
</template>

<script>
import { trimInput } from "@/utils/inputUtils";

export default {
  name: "StrategyHeader",
  props: {
    strategyForm: {
      type: Object,
      required: true,
    },
    type: {
      type: String,
      default: "add",
    },
    typeList: {
      type: Array,
      default: () => [],
    },
  },
  data() {
    return {
      isOverflow: false,
    };
  },
  methods: {
    // 处理输入框空格trim - 使用公共方法
    trimInput(field) {
      trimInput(this.strategyForm, field);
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
  },
};
</script>

<style lang="scss" scoped>
.strategy-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  border-bottom: 1px solid #e4e7ed;
  background: #fafafa;

  .strategy-form {
    display: flex;
    align-items: center;

    .el-form-item {
      margin-bottom: 0;
      margin-right: 20px;
    }
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 15px;
  }
}

:deep() {
  .ellipsis-input {
    .el-input__inner {
      white-space: nowrap; /* 防止文本换行 */
      overflow: hidden; /* 隐藏溢出内容 */
      text-overflow: ellipsis; /* 溢出时显示省略号 */
    }
  }
}
</style>
