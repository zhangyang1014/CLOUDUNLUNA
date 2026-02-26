<template>
  <div class="message-details">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>消息触达明细</h2>
    </div>

    <!-- 搜索筛选区域 -->
    <div class="search-section">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="项目名称">
          <el-select
            v-model="searchForm.authId"
            placeholder="请选择"
            clearable
            filterable
            style="width: 180px"
          >
            <el-option
              v-for="item in projectList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="时间">
          <el-date-picker
            v-model="searchForm.dateRange"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            format="YYYY-MM-DD HH:mm"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            :clearable="false"
            style="width: 380px"
          />
        </el-form-item>
        <el-form-item label="策略">
          <el-select
            v-model="searchForm.strategyId"
            placeholder="请选择"
            clearable
            filterable
            style="width: 180px"
          >
            <el-option
              v-for="item in strategyList"
              :key="item.id"
              :label="item.strategyName"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="触达方式">
          <el-select
            v-model="searchForm.type"
            placeholder="请选择"
            clearable
            style="width: 180px"
          >
            <el-option label="SMS" value="SMS" />
            <el-option label="WHATSAPP" value="WHATSAPP" />
            <el-option label="RCS" value="RCS" />
          </el-select>
        </el-form-item>
        <el-form-item label="电话号码">
          <el-input
            v-model="searchForm.phone"
            placeholder="请输入"
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item label="轮次">
          <el-input-number
            v-model="searchForm.round"
            placeholder="请输入"
            :min="1"
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item label="触达ID">
          <el-input
            v-model="searchForm.id"
            placeholder="请输入"
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 表格区域 -->
    <div class="table-section" v-loading="loading">
      <BaseTable :columns="columns" :data="messageList">
        <template #actionSlot="{ row }">
          <el-button
            link
            type="text"
            @click="viewTemplate(row)"
          >
            查看模版
          </el-button>
        </template>
        <template #phoneSlot="{ row }">
          <span>{{ maskPhone(row.phone) }}</span>
        </template>
        <template #statusSlot="{ row }">
          <div class="status-cell">
            <span :class="['status-dot', getStatusClass(row.status)]"></span>
            <span :class="['status-text', getStatusClass(row.status)]">
              {{ getStatusText(row.status) }}
            </span>
          </div>
        </template>
      </BaseTable>

      <!-- 分页器 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="pagination.currentPage"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <!-- 模版查看弹窗 -->
    <el-dialog
      v-model="templateDialogVisible"
      title="查看模版"
      width="600px"
    >
      <div class="template-content">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="模版内容">
            <div class="template-text">{{ templateContent }}</div>
          </el-descriptions-item>
        </el-descriptions>
      </div>
      <template #footer>
        <el-button @click="templateDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";
import BaseTable from "@/components/BaseTable/BaseTable.vue";
import {
  getMessageList,
  getTenantList,
  getStrategyList,
} from "./lib";
import { formatDate } from "@/utils/date";

// 获取默认时间范围（最近一周）
const getDefaultDateRange = () => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);

  // 开始时间：一周前的 00:00:00
  startDate.setHours(0, 0, 0, 0);
  // 结束时间：今天的 23:59:59
  endDate.setHours(23, 59, 59, 999);

  // 格式化本地时间
  const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  };

  return [formatLocalDate(startDate), formatLocalDate(endDate)];
};

// 响应式数据
const loading = ref(false);
const searchForm = ref({
  authId: "",
  dateRange: getDefaultDateRange(),
  strategyId: "",
  type: "",
  phone: "",
  round: null,
  id: "",
});

const messageList = ref([]);
const projectList = ref([]);
const strategyList = ref([]);

const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0,
});

// 模版弹窗相关
const templateDialogVisible = ref(false);
const templateContent = ref("");

// 表格列配置
const columns = [
  { prop: "id", label: "触达ID", width: '150' },
  { prop: "taskName", label: "任务名称", width: '250' },
  { prop: "strategyName", label: "策略名称",  width: '250' },
  { prop: "round", label: "轮次"},
  { prop: "type", label: "触达方式", width: '200' },
  { prop: "customName", label: "用户姓名" , width: '250'},
  { prop: "phone", label: "电话号码", slot: "phoneSlot", width: '250'  },
  { prop: "startTime", label: "开始时间", width: '250' },
  { prop: "status", label: "触达状态", slot: "statusSlot", width: '250' },
  {
    prop: "action",
    label: "操作",
    slot: "actionSlot",
    width: "200",
    fixed: "right",
  },
];


// 电话号码脱敏
const maskPhone = (phone) => {
  if (!phone) return "";
  if (phone.length <= 7) return phone;
  // 保留前3位和后4位，中间用*代替
  return phone.substring(0, 3) + "****" + phone.substring(phone.length - 4);
};

// 获取状态文本
const getStatusText = (status) => {
  // 如果状态为 null、undefined 或空字符串，返回"未知"
  if (status === null || status === undefined || status === "") {
    return "未知";
  }
  
  const statusMap = {
    accepted: "已接受",
    failed: "错误",
    sent: "发送",
    delivered: "已投递",
    read: "已读",
    SUCCESS: "成功",
    FAIL: "失败",
    success: "成功",
    fail: "失败",
  };
  const statusLower = String(status).toLowerCase();
  return statusMap[statusLower] || statusMap[status] || "未知";
};

// 获取状态样式类
const getStatusClass = (status) => {
  // 如果状态为 null、undefined 或空字符串，返回未知状态样式
  if (status === null || status === undefined || status === "") {
    return "status-unknown";
  }
  
  const statusLower = String(status).toLowerCase();
  if (statusLower === "accepted") {
    return "status-accepted";
  } else if (statusLower === "failed" || statusLower === "fail" || statusLower === "失败") {
    return "status-failed";
  } else if (statusLower === "sent") {
    return "status-sent";
  } else if (statusLower === "delivered") {
    return "status-delivered";
  } else if (statusLower === "read") {
    return "status-read";
  } else if (statusLower === "success" || statusLower === "成功") {
    return "status-success";
  }
  return "status-unknown";
};

// 查看模版
const viewTemplate = (row) => {
  templateContent.value = row.content || "暂无模版内容";
  templateDialogVisible.value = true;
};

// 方法
const handleSearch = () => {
  pagination.value.currentPage = 1;
  getList();
};

const resetSearch = () => {
  searchForm.value = {
    authId: "",
    dateRange: getDefaultDateRange(),
    strategyId: "",
    type: "",
    phone: "",
    round: null,
    id: "",
  };
  handleSearch();
};

const handleSizeChange = (val) => {
  pagination.value.pageSize = val;
  getList();
};

const handleCurrentChange = (val) => {
  pagination.value.currentPage = val;
  getList();
};

const getList = () => {
  loading.value = true;

  // 构建请求参数
  const params = {
    page: pagination.value.currentPage,
    pageSize: pagination.value.pageSize,
    authId: searchForm.value.authId || null,
    strategyId: searchForm.value.strategyId || null,
    type: searchForm.value.type || null,
    phone: searchForm.value.phone || null,
    round: searchForm.value.round || null,
    id: searchForm.value.id || null,
  };

  // 添加时间范围
  if (searchForm.value.dateRange && searchForm.value.dateRange.length === 2) {
    params.beginTime = searchForm.value.dateRange[0];
    params.endTime = searchForm.value.dateRange[1];
  }

  // 移除空值
  Object.keys(params).forEach((key) => {
    if (params[key] === null || params[key] === undefined || params[key] === "") {
      delete params[key];
    }
  });

  getMessageList(params)
    .then((res) => {
      if (res?.data) {
        messageList.value = res.data.content || [];
        pagination.value.total = +res.data.total || 0;
      }
    })
    .catch((error) => {

    })
    .finally(() => {
      loading.value = false;
    });
};

// 获取项目列表
const initProjectList = () => {
  getTenantList().then((res) => {
    if (res?.data) {
      projectList.value = res.data.map((item) => ({
        id: item.id,
        name: item.name || item.partnerCode,
      }));
    }
  });
};

// 获取策略列表
const initStrategyList = () => {
  const authId = localStorage.getItem("authId");
  if (!authId) return;

  getStrategyList({ authId }).then((res) => {
    if (res?.data) {
      strategyList.value = res.data || [];
    }
  });
};

// 初始化所有下拉数据
const initDropdownData = () => {
  initProjectList();
  initStrategyList();
};

// 生命周期
onMounted(() => {
  initDropdownData();
  getList();
});
</script>

<style lang="scss" scoped>
.message-details {
  padding: 20px;
  background: #f5f5f5;
  min-height: calc(100vh - 60px);

  .page-header {
    margin-bottom: 16px;

    h2 {
      margin: 0;
      color: #333;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.2;
    }
  }

  .search-section {
    background: #fff;
    padding: 16px 20px;
    margin-bottom: 16px;
    border-radius: 6px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

    .search-form {
      display: flex;
      flex-wrap: wrap;
      align-items: center;

      :deep(.el-form-item) {
        margin-bottom: 12px;
        margin-right: 16px;

        .el-form-item__label {
          color: #666;
          font-weight: 500;
          font-size: 14px;
        }
      }

      .el-button {
        border-radius: 4px;
        font-weight: 500;
      }

      .el-button--primary {
        background: #07816a;
        border-color: #07816a;

        &:hover {
          background: #066b5a;
          border-color: #066b5a;
        }
      }
    }
  }

  .table-section {
    background: #fff;
    border-radius: 6px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    padding: 0;
    overflow: hidden;

    .pagination {
      padding: 16px 20px;
      display: flex;
      justify-content: flex-end;

      :deep(.el-pagination) {
        .el-pagination__total {
          color: #666;
          font-size: 14px;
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

  .template-content {
    .template-text {
      padding: 12px;
      background: #f5f5f5;
      border-radius: 4px;
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 400px;
      overflow-y: auto;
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

  // 已接受 - 蓝色
  .status-accepted {
    &.status-dot {
      background-color: #1890ff;
    }
    &.status-text {
      color: #1890ff;
    }
  }

  // 错误 - 红色
  .status-failed {
    &.status-dot {
      background-color: #ff4d4f;
    }
    &.status-text {
      color: #ff4d4f;
    }
  }

  // 发送 - 橙色
  .status-sent {
    &.status-dot {
      background-color: #fa8c16;
    }
    &.status-text {
      color: #fa8c16;
    }
  }

  // 已投递 - 绿色
  .status-delivered {
    &.status-dot {
      background-color: #52c41a;
    }
    &.status-text {
      color: #52c41a;
    }
  }

  // 已读 - 深绿色
  .status-read {
    &.status-dot {
      background-color: #389e0d;
    }
    &.status-text {
      color: #389e0d;
    }
  }

  // 成功 - 绿色（兼容旧状态）
  .status-success {
    &.status-dot {
      background-color: #52c41a;
    }
    &.status-text {
      color: #52c41a;
    }
  }

  // 失败 - 红色（兼容旧状态）
  .status-fail {
    &.status-dot {
      background-color: #ff4d4f;
    }
    &.status-text {
      color: #ff4d4f;
    }
  }

  // 未知状态 - 灰色
  .status-unknown {
    &.status-dot {
      background-color: #d9d9d9;
    }
    &.status-text {
      color: #999;
    }
  }
}

// 全局样式
:deep(.el-table) {
  border-radius: 6px;
  overflow: hidden;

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

:deep(.el-input__inner) {
  border-radius: 4px;
}

:deep(.el-button) {
  border-radius: 4px;
  font-weight: 500;
}
</style>

