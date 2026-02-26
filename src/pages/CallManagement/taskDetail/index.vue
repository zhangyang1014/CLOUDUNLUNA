<template>
  <div class="task-detail">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>任务执行明细</h2>
    </div>

    <!-- 搜索筛选区域 -->
    <div class="search-section">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="日期">
          <el-date-picker
            v-model="searchForm.dateRange"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            format="YYYY-MM-DD HH:mm"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            style="width: 380px"
          />
        </el-form-item>
        <el-form-item label="项目名称">
          <el-select
            v-model="searchForm.projectName"
            placeholder="请选择"
            clearable
            filterable
            style="width: 180px"
            @change="handleProjectChange"
          >
            <el-option
              v-for="item in projectList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="任务名称">
          <el-input
            v-model="searchForm.taskName"
            placeholder="请输入"
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item label="策略名称">
          <el-select
            v-model="searchForm.strategyName"
            placeholder="请选择"
            clearable
            filterable
            style="width: 180px"
          >
            <el-option
              v-for="item in strategyList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="执行状态">
          <el-select
            v-model="searchForm.status"
            placeholder="请选择"
            clearable
            style="width: 180px"
          >
            <el-option
              v-for="item in statusOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="策略轮次">
          <el-input-number
            v-model="searchForm.round"
            :min="1"
            :max="999"
            controls-position="right"
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 批量操作区域 -->
      <div class="batch-actions">
        <el-button
          :type="isSelectMode ? 'primary' : 'default'"
          @click="handleSelect"
        >
          {{ isSelectMode ? "取消选择" : "选择" }}
        </el-button>
        <el-button
          type="primary"
          @click="handleBatchExecute"
          :disabled="!isSelectMode || selectedRows.length === 0"
        >
          批量执行失败案件
          <span v-if="selectedRows.length > 0"
            >({{ selectedRows.length }})</span
          >
        </el-button>
      </div>
    </div>

    <!-- 表格区域 -->
    <div class="table-section" v-loading="loading">
      <el-table
        ref="tableRef"
        :data="taskList"
        border
        stripe
        style="width: 100%"
        @selection-change="handleSelectionChange"
        :row-key="getRowKey"
        :header-cell-style="headerCellStyle"
        :cell-style="cellStyle"
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        :default-expand-all="false"
      >
        <el-table-column
          v-if="isSelectMode"
          type="selection"
          width="55"
          align="center"
          :reserve-selection="true"
          :selectable="isRowSelectable"
        />
        <el-table-column
          v-for="col in columns"
          :key="col.prop"
          :prop="col.prop"
          :label="col.label"
          :align="col.align || 'center'"
          :show-overflow-tooltip="col.showOverflowTooltip !== false"
          :fixed="col.fixed"
          :width="col.width"
        >
          <template #default="scope">
            <template v-if="col.slot === 'statusSlot'">
              <span :class="getStatusClass(scope.row.status)">{{
                getStatusText(scope.row.status)
              }}</span>
            </template>
            <template v-else-if="col.slot === 'failedSlot'">
              <span class="failed-count">{{
                scope.row.executeFailCount || scope.row.executeFailCount || 0
              }}</span>
            </template>
            <template v-else-if="col.prop === 'action'">
              <!-- 第一级（顶级）行显示操作按钮，第二级（子级）行不显示 -->
              <template v-if="isFirstLevelRow(scope.row)">
                <el-button
                  link
                  type="text"
                  class="action-btn"
                  @click="executeFailedCases(scope.row)"
                >
                  执行失败案件
                </el-button>
                <el-button  class="action-btn" link type="text" @click="executeAllCases(scope.row)">
                  全量执行
                </el-button>
              </template>
            </template>
            <span v-else>{{ scope.row[col.prop] }}</span>
          </template>
        </el-table-column>
      </el-table>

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
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { formatDate } from "@/utils/date";
import { getList, executeFailCases, executeFailCasesBatch, executeCompleteCases } from './lib'
import { getTenantList, getStrategyList } from '../CallDetails/lib'

const route = useRoute();
const router = useRouter();

// 获取默认时间范围（最近七天）
const getDefaultDateRange = () => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);

  // 开始时间：七天前的 00:00:00
  startDate.setHours(0, 0, 0, 0);
  // 结束时间：今天的 23:59:59
  endDate.setHours(23, 59, 59, 999);

  // 格式化日期为 YYYY-MM-DD HH:mm:ss 格式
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

// 执行状态选项
const statusOptions = [
  { label: '执行中', value: 'EXECUTING' },
  { label: '执行完成', value: 'FINISH' },
  { label: '待执行', value: 'WAIT' },
  { label: '执行错误', value: 'ERROR' },
  { label: '已取消', value: 'CANCEL' },
  { label: '执行暂停', value: 'PAUSE' },
  { label: '任务待添加', value: 'JOB_ADD' }
]

// 响应式数据
const loading = ref(false);
const searchForm = ref({
  dateRange: getDefaultDateRange(),
  projectName: "",
  taskName: "",
  strategyName: "",
  status: "",
  round: null,
});

const taskList = ref([]);
const projectList = ref([]);
const strategyList = ref([]);
const selectedRows = ref([]);
const isSelectMode = ref(false);
const tableRef = ref(null);

const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0,
});

// 表格列配置
const columns = [
  { prop: "time", label: "日期", width: "200", fixed: "left" },
  { prop: "taskId", label: "task ID", width: "120", fixed: "left" },
  { prop: "taskName", label: "任务名称", width: "200", fixed: "left" },
  { prop: "uploadTotal", label: "上传案件数", width: "120" },
  { prop: "strategyName", label: "策略名称", width: "200" },
  { prop: "round", label: "策略轮次", width: "100" },
  { prop: "strategyId", label: "策略ID", width: "200" },
  { prop: "type", label: "触达方式", width: "200" },
  { prop: "beginTime", label: "开始时间", width: "200" },
  { prop: "endTime", label: "结束时间", width: "200" },
  { prop: "needExecuteCount", label: "轮次需执行案件数", width: "150" },
  { prop: "executeSuccessCount", label: "轮次执行成功数", width: "150" },
  {
    prop: "executeFailCount",
    label: "轮次执行失败数/超时未执行数",
    slot: "failedSlot",
    width: "200",
  },
  { prop: "supplementCount", label: "补充执行成功数", width: "150" },
  { prop: "status", label: "执行状态", slot: "statusSlot", width: "160" },
  { prop: "action", label: "操作", width: "300", fixed: "right" },
];

// 方法
const handleSearch = () => {
  pagination.value.currentPage = 1;
  getTaskList()
};

const resetSearch = () => {
  searchForm.value = {
    dateRange: getDefaultDateRange(),
    projectName: "",
    taskName: "",
    strategyName: "",
    status: "",
    round: null,
  };
  handleSearch();
};

const handleSizeChange = (val) => {
  taskList.value = []
  pagination.value.pageSize = val;
  getTaskList();
};

const handleCurrentChange = (val) => {
  taskList.value = []
  pagination.value.currentPage = val;
  getTaskList();
};

const handleSelect = () => {
  isSelectMode.value = !isSelectMode.value;
  if (!isSelectMode.value) {
    // 取消选择模式时，清空已选中的行和表格选中状态
    selectedRows.value = [];
    if (tableRef.value) {
      tableRef.value.clearSelection();
    }
  } else {
    // 进入选择模式时，过滤掉不符合条件的已选项（只保留失败数大于0的行）
    selectedRows.value = selectedRows.value.filter(row => {
      const failCount = row.executeFailCount || 0;
      return failCount > 0;
    });
  }
};

const handleSelectionChange = (selection) => {
  selectedRows.value = selection;
};

const getRowKey = (row) => {
  // 使用唯一标识作为row-key，优先使用id，如果没有则使用组合
  return row.id || `${row.taskId}_${row.round}_${row.strategyId}`;
};

// 判断是否为第一级（顶级）行
const isFirstLevelRow = (row) => {
  // 使用标记判断，如果没有标记则默认返回true（安全起见）
  return row._isFirstLevel !== false;
};

// 判断行是否可选择（只有失败数大于0的行可以选择）
const isRowSelectable = (row) => {
  // 只有轮次执行失败数/超时未执行数大于0的行可以选择
  const failCount = row.executeFailCount || 0;
  return failCount > 0;
};

const handleBatchExecute = async () => {
  if (!isSelectMode.value) {
    ElMessage.warning('请先点击"选择"按钮进入选择模式');
    return;
  }
  if (selectedRows.value.length === 0) {
    ElMessage.warning("请先选择要执行的任务");
    return;
  }
  ElMessageBox.confirm(
    `确定要批量执行 ${selectedRows.value.length} 个任务的失败案件吗？`,
    "提示",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    }
  )
    .then(async () => {
      try {
        loading.value = true
        // 批量执行所有选中任务的失败案件
        const jobIds = selectedRows.value.map(row => row.id)
        const res = await executeFailCasesBatch(jobIds)
        // 判断接口返回状态：成功时返回 response.data（code === '200'），失败时返回 response（res.data.code !== '200'）
        if (res && res.code === '200') {
          ElMessage.success("批量执行失败案件成功");
          // 重置选择状态
          selectedRows.value = [];
          isSelectMode.value = false;
          // 清空表格选中状态
          if (tableRef.value) {
            tableRef.value.clearSelection();
          }
          // 刷新列表
          getTaskList()
        } else {
          // 接口返回错误，拦截器已经显示了错误消息，这里不再重复显示
          console.error('批量执行失败:', res)
        }
      } catch (error) {
        console.error('批量执行失败:', error)
        ElMessage.error("批量执行失败案件失败，请稍后重试");
      } finally {
        loading.value = false
      }
    })
    .catch(() => {
      // 取消操作
    });
};

const executeFailedCases = (row) => {
  ElMessageBox.confirm(
    `确定要执行任务"${row.taskName}"的失败案件吗？`,
    "提示",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    }
  )
    .then(async () => {
      try {
        loading.value = true
        const res = await executeFailCases(row.id)
        // 判断接口返回状态：成功时返回 response.data（code === '200'），失败时返回 response（res.data.code !== '200'）
        if (res && res.code === '200') {
          ElMessage.success("执行失败案件成功");
          // 清空选中状态
          selectedRows.value = [];
          if (tableRef.value) {
            tableRef.value.clearSelection();
          }
          // 刷新列表
          getTaskList()
        } else {
          // 接口返回错误，拦截器已经显示了错误消息，这里不再重复显示
          console.error('执行失败案件失败:', res)
        }
      } catch (error) {
        console.error('执行失败案件失败:', error)
        ElMessage.error("执行失败案件失败，请稍后重试");
      } finally {
        loading.value = false
      }
    })
    .catch(() => {
      // 取消操作
    });
};

const executeAllCases = (row) => {
  ElMessageBox.confirm(`确定要全量执行任务"${row.taskName}"吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(async () => {
      try {
        loading.value = true
        const res = await executeCompleteCases(row.id)
        // 判断接口返回状态：成功时返回 response.data（code === '200'），失败时返回 response（res.data.code !== '200'）
        if (res && res.code === '200') {
          ElMessage.success("全量执行成功");
          // 清空选中状态
          selectedRows.value = [];
          if (tableRef.value) {
            tableRef.value.clearSelection();
          }
          // 刷新列表
          getTaskList()
        } else {
          // 接口返回错误，拦截器已经显示了错误消息，这里不再重复显示
          console.error('全量执行失败:', res)
        }
      } catch (error) {
        console.error('全量执行失败:', error)
        ElMessage.error("全量执行失败，请稍后重试");
      } finally {
        loading.value = false
      }
    })
    .catch(() => {
      // 取消操作
    });
};

const getStatusText = (status) => {
  const statusMap = {
    EXECUTING: "执行中",
    FINISH: "执行完成",
    WAIT: "待执行",
    ERROR: "执行错误",
    CANCEL: "已取消",
    PAUSE: "执行暂停",
    JOB_ADD: "任务待添加"
  };
  return statusMap[status] || status || "未知";
};

const getStatusClass = (status) => {
  const classMap = {
    EXECUTING: "status-executing",
    FINISH: "status-finish",
    WAIT: "status-pending",
    ERROR: "status-error",
    CANCEL: "status-cancel",
    PAUSE: "status-pause",
  };
  return classMap[status] || "status-default";
};

const headerCellStyle = () => {
  return {
    background: "#f5f5f5",
    color: "#333",
    fontWeight: 500,
    // fontSize: "14px",
    borderRight: "1px solid #d9d9d9",
    padding: "12px 16px",
    textAlign: "center",
  };
};

const cellStyle = ({ column }) => {
  return {
    padding: "12px 16px",
    // fontSize: "16px",
    color: "#333",
    textAlign: "center",
  };
};

// 获取任务列表
const getTaskList = () => {
  loading.value = true;
  const params = {
    page: pagination.value.currentPage,
    pageSize: pagination.value.pageSize
  }
  
  // 添加筛选参数
  if (searchForm.value.dateRange && searchForm.value.dateRange.length === 2) {
    params.beginTime = searchForm.value.dateRange[0]
    params.endTime = searchForm.value.dateRange[1]
  }
  
  if (searchForm.value.projectName) {
    params.authId = searchForm.value.projectName
  }
  
  if (searchForm.value.taskName) {
    params.taskName = searchForm.value.taskName
  }
  
  if (searchForm.value.strategyName) {
    params.strategyId = searchForm.value.strategyName
  }
  
  if (searchForm.value.status) {
    params.status = searchForm.value.status
  }
  
  if (searchForm.value.round) {
    params.round = searchForm.value.round
  }
  
  getList(params).then((res) => {
    if (res?.data) {
      const list = res.data.content || []
      // 标记第一级行
      list.forEach(item => {
        item._isFirstLevel = true
        // 递归标记children为第二级
        const markChildren = (children) => {
          if (children && children.length > 0) {
            children.forEach(child => {
              child._isFirstLevel = false
              if (child.children && child.children.length > 0) {
                markChildren(child.children)
              }
            })
          }
        }
        markChildren(item.children)
      })
      taskList.value = list
      pagination.value.total = +res.data.total || 0
    } else {
      taskList.value = []
      pagination.value.total = 0
    }
  }).catch((error) => {
    taskList.value = []
    pagination.value.total = 0
  }).finally(() => {
    loading.value = false
  })
};

// 获取项目列表
const initProjectList = () => {
  getTenantList().then(res => {
    if (res?.data) {
      projectList.value = res.data.map(item => ({
        id: item.id,
        name: item.name || item.partnerCode
      }))
    }
  })
}

// 项目改变时更新策略列表
const handleProjectChange = (projectId) => {
  // 清空策略选择
  searchForm.value.strategyName = ""
  // 更新策略列表
  initStrategyList(projectId)
}

// 获取策略列表
const initStrategyList = (authId) => {
  const projectId = authId || searchForm.value.projectName || localStorage.getItem('authId')
  if (!projectId) {
    strategyList.value = []
    return
  }
  
  getStrategyList({ authId: projectId }).then(res => {
    if (res?.data) {
      strategyList.value = res.data.map(item => ({
        id: item.id,
        name: item.strategyName || item.name
      }))
    } else {
      strategyList.value = []
    }
  }).catch(() => {
    strategyList.value = []
  })
};

// 生命周期
onMounted(() => {
  initProjectList();
  initStrategyList();
  
  // 如果是从触达任务跳转过来的，设置任务名称并查询
  if (route.name === 'call-management-task-details-from-outreach' && route.params.taskName) {
    searchForm.value.taskName = route.params.taskName;
    handleSearch();
  } else {
    // 否则执行默认查询
    getTaskList();
  }
});
</script>

<style lang="scss" scoped>
  td {
    font-size: 16px;
  }
.task-detail {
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

    .batch-actions {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid #f0f0f0;
      display: flex;
      gap: 12px;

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
}

// 状态样式
.status-executing {
  color: #52c41a;
}

.status-finish {
  color: #52c41a;
}

.status-pending {
  color: #1890ff;
}

.status-error {
  color: #ff4d4f;
}

.status-cancel {
  color: #ff4d4f;
}

.status-pause {
  color: #722ed1;
}

.status-default {
  color: #666;
}

// 失败数量样式（红色）
.failed-count {
  color: #ff4d4f;
  font-weight: 500;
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
      
      // 子级行样式：子级行的第一个单元格会有 .el-table__indent 元素
      // 使用 :has() 选择器来识别包含缩进的子级行
      &:has(td:first-child .el-table__indent) {
        background-color: #f0f9ff !important;
        
        &:hover {
          background-color: #e0f2fe !important;
        }
        
        td {
          background-color: #f0f9ff !important;
        }
      }

      td {
        padding: 12px 16px;
        font-size: 14px;
        color: #333;
        text-align: center !important;

        & > * {
          text-align: center;
        }

        .cell {
          text-align: center !important;
          // 对于文本内容，使用文本对齐而不是 flex，以支持省略号
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        // 确保复选框列也居中
        &:first-child {
          .cell {
            display: flex;
            justify-content: center;
            align-items: center;
          }
        }
        
        // 操作列使用 flex 居中
        &:has(.action-btn) {
          .cell {
            display: flex;
            justify-content: center;
            align-items: center;
          }
        }

        &:last-child {
          border-right: none;
        }
      }
    }
  }

  // 复选框列特殊样式
  .el-table__header-wrapper {
    .el-table__header {
      th:first-child {
        .cell {
          display: flex;
          justify-content: center;
          align-items: center;
        }
      }
    }
  }

  // 确保复选框在单元格中居中
  .el-checkbox {
    display: flex;
    justify-content: center;
    align-items: center;
    
    // 让可选择的复选框更明显
    .el-checkbox__inner {
      border-color: #07816a;
      border-width: 2px;
      
      &:hover {
        border-color: #07816a;
      }
    }
    
    // 选中状态
    &.is-checked .el-checkbox__inner {
      background-color: #07816a;
      border-color: #07816a;
    }
    
    // 禁用状态（不可选择的行）
    &.is-disabled {
      .el-checkbox__inner {
        border-color: #d9d9d9;
        background-color: #f5f5f5;
        cursor: not-allowed;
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
</style>
