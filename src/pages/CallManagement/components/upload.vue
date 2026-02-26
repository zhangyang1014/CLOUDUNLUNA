<template>
  <el-dialog
    title="上传案件"
    v-model="show"
    width="60%"
    :modal-class="`right-slide-dialog ${show ? 'show' : ''}`"
    :before-close="handleClose"
    :modal="true"
    :close-on-click-modal="false"
    :close-on-press-escape="true"
    :show-close="true"
    :center="false"
    :append-to-body="true"
  >
    <div class="dialog-content1">
      <!-- 步骤指示器 -->
      <div
        class="steps"
        :style="{
          '--progress-width': `${
            ((currentStep - 1) / (steps.length - 1)) * 100
          }%`,
        }"
      >
        <div class="step-item" v-for="(step, index) in steps" :key="index">
          <div
            class="step-circle"
            :class="{ active: currentStep >= index + 1 }"
          >
            {{ index + 1 }}
          </div>
          <div class="step-name" :class="{ active: currentStep >= index + 1 }">
            {{ step }}
          </div>
        </div>
      </div>

      <!-- 导入名单步骤内容 -->
      <div class="upload-content" v-if="currentStep === 1" v-loading="loading">
        <!-- 下载模板区域 -->
        <div class="download-section" v-if="!importResult.total">
          <div class="section-title">
            1、下载模版并按照格式填写,每次最多上传10000行
          </div>
          <el-button
            type="primary"
            style="margin-left: 20px"
            @click="downloadTemplate"
          >
            <el-icon><Download /></el-icon>
            下载模版样例
          </el-button>
        </div>

        <!-- 上传区域 -->
        <div class="upload-section" v-if="!importResult.total">
          <div class="section-title">2、上传填写好的名单</div>
          <el-upload
            ref="uploadRef"
            class="upload-dragger"
            drag
            :auto-upload="false"
            :on-change="handleFileChange"
            :on-remove="handleFileRemove"
            :on-exceed="handleExceed"
            :file-list="fileList"
            :limit="1"
            :show-file-list="true"
            accept=".xlsx,.xls,.csv"
          >
            <el-icon class="el-icon--upload"><Upload /></el-icon>
            <div class="el-upload__text">选择或拖拽到此区域上传</div>
            <template #tip>
              <div class="el-upload__tip">支持 xlsx、xls、csv 格式文件</div>
            </template>
          </el-upload>
        </div>
      </div>
    </div>
    <div class="upload-content" v-if="currentStep === 2">
        <!-- 导入结果 -->
        <div class="result-section" v-if="importResult.total > 0">
          <div class="section-title">导入结果</div>
          <el-table :data="[importResult]" border style="width: 100%">
            <el-table-column prop="total" label="总名单量" />
            <el-table-column prop="success" label="成功" />
            <el-table-column prop="failure" label="失败" />
          </el-table>
        </div>

        <!-- 失败列表 -->
        <div class="failure-section" v-if="failureList.length > 0">
          <div class="section-title">
            失败列表
            <span v-if="importResult.failure > 50" class="failure-limit-tip">
              (最多展示50条，共{{ importResult.failure }}条失败)
            </span>
          </div>
          <el-table :data="failureList" border max-height="400px" style="width: 100%">
            <el-table-column prop="row" label="行数" width="120" />
            <el-table-column prop="error" label="错误内容" />
          </el-table>
          <div class="failure-tip">
            请修改错误数据或删除错误数据重新上传,名单校验成功才能提交
          </div>
        </div>
    </div>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button
          v-if="failureList.length > 0"
          type="primary"
          @click="reUpload"
        >
          <el-icon><Refresh /></el-icon>
          重新上传
        </el-button>
        <el-button
          v-if="currentStep > 1 && importResult && importResult.failure === 0"
          type="primary"
          @click="submit"
        >
          完成
        </el-button>
        <el-button
          v-if="currentStep === 1"
          type="primary"
          :disabled="fileList.length === 0 || loading"
          @click="nextStep"
        >
          下一步
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch, nextTick } from "vue";
import { ElMessage } from "element-plus";
import {
  downloadTemplate as downloadTemplateAPI,
  uploadCases,
} from "../taskDetail/lib";

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  taskGroupCollectId: {
    type: [String, Number],
    default: null,
  },
});

const emit = defineEmits(["update:modelValue", "submit-success"]);

const show = ref(false);
const currentStep = ref(1); // 当前在导入名单步骤
const steps = ref(["导入名单", "名单校验", "完成"]);
const uploadRef = ref(null);
const fileList = ref([]);
const importResult = ref({
  total: 0,
  success: 0,
  failure: 0,
});
const failureList = ref([]);
const loading = ref(false);

// 监听 modelValue 变化
watch(
  () => props.modelValue,
  (val) => {
    show.value = val;
  },
  { immediate: true }
);

// 监听 show 变化，同步到 modelValue
watch(show, (val) => {
  emit("update:modelValue", val);
});

const handleClose = () => {
  show.value = false;
  // 重置数据
  fileList.value = [];
  importResult.value = {
    total: 0,
    success: 0,
    failure: 0,
  };
  failureList.value = [];
  currentStep.value = 1;
};

const downloadTemplate = async () => {
  try {
    await downloadTemplateAPI();
    ElMessage.success("模板下载成功");
  } catch (error) {
    console.error("下载模板失败:", error);
  }
};

// 处理上传结果
const processUploadResult = (res, shouldGoToNextStep = false) => {
  if (res && res.code === "200" && res.data) {
    const total = res.data.length;
    if (total) {
      const allFailures = res.data.filter((item) => item.errorFields.length).map((item, index) => {
        return {
          row: index + 1,
          error: item.errorFields.join(',')
        }
      })
      // 失败列表最多只展示50条
      failureList.value = allFailures.slice(0, 50);
      importResult.value = {
        total,
        success: total - allFailures.length,
        failure: allFailures.length,
      };
      // 只有在点击下一步时才进入下一步
      if (shouldGoToNextStep) {
        currentStep.value = 2;
      }
    } else {
      ElMessage.info("无上传数据");
    }
  } else {
    importResult.value = { total: 0, success: 0, failure: 0 };
    failureList.value = [];
  }
};

// 执行文件上传
const executeUpload = async (file, shouldGoToNextStep = false) => {
  try {
    // ElMessage.info("正在上传文件...");
    loading.value = true;

    const res = await uploadCases(file, props.taskGroupCollectId);
    processUploadResult(res, shouldGoToNextStep);
    return res;
  } catch (error) {
    // console.error("上传文件失败:", error);
    // ElMessage.error("上传文件失败，请稍后重试");
    importResult.value = { total: 0, success: 0, failure: 0 };
    failureList.value = [];
    throw error; // 抛出错误，让调用者知道上传失败
  } finally {
    loading.value = false;
  }
};

const handleFileChange = async (file, uploadFileList) => {
  // 只处理新添加的文件，忽略删除操作
  if (!file.raw) {
    return;
  }

  // 如果 uploadFileList 长度超过1，说明有多个文件（可能是拖拽替换），只保留最新的
  if (uploadFileList.length > 1) {
    // 清空旧结果
    importResult.value = {
      total: 0,
      success: 0,
      failure: 0,
    };
    failureList.value = [];
    // 只保留最后一个文件（最新的）
    const latestFile = uploadFileList[uploadFileList.length - 1];
    // 设置文件状态为 success，让文件显示为绿色
    latestFile.status = 'success';
    fileList.value = [latestFile];
    // 不再自动上传，只保存文件
    return;
  }

  // 如果已经有文件且是新文件（uid不同），先清空旧结果
  const isNewFile = fileList.value.length === 0 || 
    (fileList.value.length > 0 && fileList.value[0].uid !== file.uid);
  
  if (isNewFile && fileList.value.length > 0) {
    // 清空旧结果
    importResult.value = {
      total: 0,
      success: 0,
      failure: 0,
    };
    failureList.value = [];
  }

  // 设置文件状态为 success，让文件第一次上传时就显示为绿色
  file.status = 'success';
  
  // 更新文件列表（只保留当前选择的文件），不再自动上传
  fileList.value = [file];
};

const handleExceed = async (files) => {
  // 当超过限制时，替换旧文件
  if (files.length > 0) {
    // 清空旧文件和结果
    importResult.value = {
      total: 0,
      success: 0,
      failure: 0,
    };
    failureList.value = [];
    if (uploadRef.value) {
      uploadRef.value.clearFiles();
    }
    // 等待清空后添加新文件
    await nextTick();
    const newFile = files[0];
    if (newFile) {
      // 创建文件对象
      const fileObj = {
        raw: newFile,
        uid: Date.now(),
        name: newFile.name,
        size: newFile.size,
        status: 'success', // 设置文件状态为 success，让文件显示为绿色
      };
      fileList.value = [fileObj];
      // 不再自动上传，只保存文件
    }
  }
};

const handleFileRemove = (file, uploadFileList) => {
  // 删除文件时，清空上传结果和文件列表
  importResult.value = {
    total: 0,
    success: 0,
    failure: 0,
  };
  failureList.value = [];
  fileList.value = [];
  // 清空 upload 组件的内部状态
  if (uploadRef.value) {
    uploadRef.value.clearFiles();
  }
  ElMessage.info("已删除文件，可以重新上传");
};

const prevStep = () => {
  if (currentStep.value > 1) {
    currentStep.value--;
  }
};

const nextStep = async () => {
  // 如果在第一步，需要先上传文件
  if (currentStep.value === 1) {
    // 检查是否有文件
    if (fileList.value.length === 0 || !fileList.value[0].raw) {
      ElMessage.warning("请先选择要上传的文件");
      return;
    }

    try {
      // 执行上传，上传成功后自动进入下一步
      await executeUpload(fileList.value[0].raw, true);
    } catch (error) {
      // 上传失败，不进入下一步
      console.error("上传失败:", error);
    }
  } else if (currentStep.value < steps.value.length) {
    // 其他步骤直接进入下一步
    currentStep.value++;
  }
};

const reUpload = () => {
  fileList.value = [];
  currentStep.value = 1
  importResult.value = {
    total: 0,
    success: 0,
    failure: 0,
  };
  failureList.value = [];
  // 清空 upload 组件的内部状态
  if (uploadRef.value) {
    uploadRef.value.clearFiles();
  }
  // ElMessage.info("请重新上传文件");
};

const submit = async () => {
  try {
    // 如果上传时已经提交了，这里可能不需要再次提交
    // 如果需要再次确认提交，可以在这里调用确认接口
    ElMessage.success("提交成功");
    emit("submit-success", importResult.value);
    handleClose();
  } catch (error) {
    ElMessage.error("提交失败，请稍后重试");
    console.error("提交失败:", error);
  }
};
</script>

<style lang="scss" scoped>
.dialog-content1 {
  padding: 20px;
  // min-height: 500px;
}

.steps {
  display: flex;
  align-items: flex-start;
  margin-bottom: 40px;
  padding: 20px 40px;
  background: #fafafa;
  border-radius: 8px;
  position: relative;

  // 背景连接线
  &::before {
    content: "";
    position: absolute;
    left: 18px;
    right: 18px;
    top: 36px;
    height: 2px;
    background: #e8e8e8;
    z-index: 0;
  }

  // 激活的连接线
  &::after {
    content: "";
    position: absolute;
    left: 18px;
    top: 36px;
    height: 2px;
    background: #07816a;
    z-index: 1;
    transition: all 0.3s;
    width: calc((100% - 36px) * var(--progress-width, 0%) / 100);
  }

  .step-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex: 1;
    position: relative;
    z-index: 2;
    min-width: 0; // 允许文字换行

    .step-circle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 2px solid #d9d9d9;
      background: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      font-weight: 600;
      color: #999;
      margin-bottom: 8px;
      flex-shrink: 0;
      transition: all 0.3s;
      position: relative;
      z-index: 3;

      &.active {
        background: #07816a;
        border-color: #07816a;
        color: #fff !important;
        box-shadow: 0 2px 8px rgba(7, 129, 106, 0.3);
      }
    }

    .step-name {
      font-size: 14px;
      color: #333;
      transition: all 0.3s;
      text-align: center;
      line-height: 1.4;
      font-weight: 400;
      width: 100%;
      word-break: keep-all;
      white-space: normal;

      &.active {
        color: #07816a;
        background-color: #fafafa !important;
        font-weight: 600;
      }
    }
  }
}

.upload-content {
  .section-title {
    font-size: 14px;
    color: #333;
    margin-bottom: 16px;
    font-weight: 500;
  }

  .download-section {
    margin-bottom: 32px;

    .el-button {
      background: #07816a;
      border-color: #07816a;

      &:hover {
        background: #066b5a;
        border-color: #066b5a;
      }
    }
  }

  .upload-section {
    margin-bottom: 32px;

    .upload-dragger {
      width: 100%;

      :deep(.el-upload-dragger) {
        width: 100%;
        height: 200px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        border: 1px dashed #d9d9d9;
        border-radius: 6px;
        background: #fafafa;
        cursor: pointer;
        transition: all 0.3s;

        &:hover {
          border-color: #07816a;
        }

        .el-icon--upload {
          font-size: 48px;
          color: #8c939d;
          margin-bottom: 16px;
        }

        .el-upload__text {
          color: #606266;
          font-size: 14px;
          margin-bottom: 8px;
        }

        .el-upload__tip {
          color: #909399;
          font-size: 12px;
        }
      }
    }
  }

  .result-section {
    margin-bottom: 32px;

    :deep(.el-table) {
      border: 1px solid #ebeef5;
    }
  }

  .failure-section {
    margin-bottom: 32px;

    .failure-limit-tip {
      color: #909399;
      font-size: 12px;
      font-weight: normal;
      margin-left: 8px;
    }

    .failure-tip {
      margin-top: 16px;
      padding: 12px;
      background: #fff7e6;
      border: 1px solid #ffe58f;
      border-radius: 4px;
      color: #ad6800;
      font-size: 14px;
    }
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;

  .el-button {
    min-width: 100px;
  }
}
</style>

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
    padding: 20px !important;
    height: calc(100vh - 120px) !important;
    overflow-y: auto !important;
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
</style>
