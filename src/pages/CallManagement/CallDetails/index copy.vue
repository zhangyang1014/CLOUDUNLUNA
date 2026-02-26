<template>
  <div class="call-details">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>通话明细</h2>
    </div>

    <!-- 搜索筛选区域 -->
    <div class="search-section">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="项目名称">
          <el-select
            v-model="searchForm.projectName"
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
            >
            </el-option>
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
            v-model="searchForm.strategy"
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
        <el-form-item label="标签">
          <el-select
            v-model="searchForm.tag"
            placeholder="请选择"
            clearable
            filterable
            multiple
            collapse-tags
            style="width: 180px"
          >
            <el-option
              v-for="item in tagList"
              :key="item.value || item.label"
              :label="item.name || item.label"
              :value="item.value || item.label"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="电话号码">
          <el-input
            v-model="searchForm.phoneNumber"
            placeholder="请输入"
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item label="呼叫ID">
          <el-input
            v-model="searchForm.callId"
            placeholder="请输入"
            style="width: 280px"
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
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 表格区域 -->
    <div class="table-section" v-loading="loading">
      <BaseTable :columns="columns" :data="callList">
        <template #actionSlot="{ row }">

          <span v-if="currentPlayingId === row.callId" style="margin-left: 8px; display: inline-flex; align-items: center; max-width: 320px;">
            <div ref="audioPlayerContainer"></div>
            <span v-if="isBuffering" style="margin-left: 8px; color: #999; font-size: 12px;">缓冲中...</span>
            <span v-if="isLoading" style="margin-left: 8px; color: #999; font-size: 12px;">加载中...</span>
          </span>
          <el-button
            link
            v-else
            :type="currentPlayingId === row.callId && isPlaying ? 'primary' : 'default'"
            @click="playRecording(row)"
            :disabled="!row.duration || !row.recordFile"
            :loading="currentPlayingId === row.callId && isLoading"
          >
            <el-icon><VideoPlay /></el-icon>
            {{ currentPlayingId === row.callId && isPlaying ? '播放中' : '播放录音' }}
          </el-button>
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
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { VideoPlay } from '@element-plus/icons-vue'
import BaseTable from '@/components/BaseTable/BaseTable.vue'
import { getList, getTenantList, getStrategyList, getLabelList, getAudioFile } from "./lib"
import { formatDate } from '@/utils/date'
import { ChunkAudioPlayer } from '@/utils/chunkAudioPlayer'

// 获取默认时间范围（最近一周）
const getDefaultDateRange = () => {
  const endDate = new Date()
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - 7)
  
  // 开始时间：一周前的 00:00:00
  startDate.setHours(0, 0, 0, 0)
  // 结束时间：今天的 23:59:59
  endDate.setHours(23, 59, 59, 999)
  
  return [
    formatDate(startDate, 'YYYY-MM-DD HH:mm:ss'),
    formatDate(endDate, 'YYYY-MM-DD HH:mm:ss')
  ]
}

// 响应式数据
const loading = ref(false)
const searchForm = ref({
  projectName: '',
  dateRange: getDefaultDateRange(),
  strategy: '',
  tag: [],
  phoneNumber: '',
  callId: '',
  round: null
})

const callList = ref([])
const projectList = ref([])
const strategyList = ref([])
const tagList = ref([])

// 音频播放相关
const audioEl = ref(null)
const audioSrc = ref('')
const currentPlayingId = ref(null)
const isPlaying = ref(false)
const isLoading = ref(false)
const isBuffering = ref(false)
const audioPlayerElement = ref(null)
const audioPlayerContainer = ref(null)
let chunkAudioPlayer = null

const pagination = ref({
  currentPage: 1,
  pageSize: 10,
  total: 0
})

// 表格列配置
const columns = [
  { prop: 'callId', label: '呼叫ID', width: '300',fixed: 'left'  },
  { prop: 'taskName', label: '任务名称', width: '150' },
  { prop: 'strategyName', label: '策略名称', width: '300' },
  { prop: 'round', label: '轮次', width: '80' },
  { prop: 'customName', label: '用户姓名', width: '300' },
  { prop: 'customPhone', label: '电话号码', width: '160' },
  { prop: 'callStartTime', label: '开始呼叫时间', width: '300' },
  { prop: 'answerTime', label: '接通时间', width: '300' },
  { prop: 'duration', label: '通话时长(s)', width: '130' },
  { prop: 'labelDesc', label: '意向标签', width: '300' },
  { prop: 'action', label: '操作', slot: 'actionSlot', width: '250', wrap: false, fixed: 'right' }
]

// 方法
const handleSearch = () => {
  pagination.value.currentPage = 1
  getCallList()
}

const resetSearch = () => {
  searchForm.value = {
    projectName: '',
    dateRange: getDefaultDateRange(),
    strategy: '',
    tag: [],
    phoneNumber: '',
    callId: '',
    round: null
  }
  handleSearch()
}

const handleSizeChange = (val) => {
  pagination.value.pageSize = val
  getCallList()
}

const handleCurrentChange = (val) => {
  pagination.value.currentPage = val
  getCallList()
}

const revokeAudioUrl = () => {
  if (audioSrc.value) {
    URL.revokeObjectURL(audioSrc.value)
    audioSrc.value = ''
  }
}

// 清理分片播放器
const cleanupChunkPlayer = () => {
  if (chunkAudioPlayer) {
    chunkAudioPlayer.destroy()
    chunkAudioPlayer = null
  }
  if (audioPlayerContainer.value) {
    audioPlayerContainer.value.innerHTML = ''
  }
  audioPlayerElement.value = null
}

const playRecording = async (row) => {
  try {
    // 如果点击的是同一个录音，停止播放
    if (currentPlayingId.value === row.callId && isPlaying.value) {
      cleanupChunkPlayer()
      currentPlayingId.value = null
      isPlaying.value = false
      isLoading.value = false
      isBuffering.value = false
      return
    }

    // 如果正在播放其他录音，先停止
    if (chunkAudioPlayer) {
      cleanupChunkPlayer()
    }

    // 清理旧的音频URL
    revokeAudioUrl()

    // 设置当前播放ID（先设置，确保容器可以渲染）
    currentPlayingId.value = row.callId
    isLoading.value = true
    isBuffering.value = false
    isPlaying.value = false

    // 等待DOM更新，确保容器已渲染
    await nextTick()

    // 创建分片播放器
    chunkAudioPlayer = new ChunkAudioPlayer(row.callId, {
      onLoading: (loading) => {
        isLoading.value = loading
      },
      onPlaying: () => {
        isPlaying.value = true
        isLoading.value = false
        isBuffering.value = false
      },
      onPaused: () => {
        isPlaying.value = false
      },
      onEnded: () => {
        isPlaying.value = false
        currentPlayingId.value = null
        cleanupChunkPlayer()
      },
      onError: (error) => {
        console.error('播放错误:', error)
        ElMessage.error('播放音频失败')
        isPlaying.value = false
        isLoading.value = false
        isBuffering.value = false
        currentPlayingId.value = null
        cleanupChunkPlayer()
      },
      onBuffering: (buffering) => {
        isBuffering.value = buffering
      },
      onProgress: (currentTime, duration) => {
        // 可以在这里更新进度条等UI
      }
    })

    // 确保容器存在
    if (!audioPlayerContainer.value) {
      console.error('[CallDetails] audioPlayerContainer 不存在，等待DOM更新...')
      await nextTick()
      // 再次等待，确保渲染完成
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    // 初始化播放器
    try {
      await chunkAudioPlayer.init()
    } catch (initError) {
      console.error('初始化播放器失败:', initError)
      // 初始化失败时，清理播放器
      cleanupChunkPlayer()
      throw initError
    }
    
    // 获取audio元素并添加到DOM
    await nextTick()
    const audioEl = chunkAudioPlayer?.audioElement
    if (audioEl) {
      console.log('[CallDetails] audio元素已创建:', audioEl)
      console.log('[CallDetails] audio src:', audioEl.src)
      console.log('[CallDetails] audio readyState:', audioEl.readyState)
      
      // 确保容器存在
      if (!audioPlayerContainer.value) {
        console.error('[CallDetails] audioPlayerContainer 仍然不存在，尝试查找...')
        // 再次等待
        await nextTick()
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      
      if (audioPlayerContainer.value) {
        // 先检查是否已经包含这个audio元素
        if (audioPlayerContainer.value.contains(audioEl)) {
          console.log('[CallDetails] audio元素已在DOM中')
        } else {
          // 清空容器（但保留audio元素引用）
          const existingAudio = audioPlayerContainer.value.querySelector('audio')
          if (existingAudio && existingAudio !== audioEl) {
            existingAudio.remove()
          }
          audioPlayerContainer.value.appendChild(audioEl)
        }
        audioPlayerElement.value = audioEl
        console.log('[CallDetails] audio元素已添加到DOM')
        
        // 确保audio元素可见且可交互
        audioEl.style.display = 'block'
        audioEl.style.width = '200px'
      } else {
        console.error('[CallDetails] audioPlayerContainer 仍然不存在，无法添加audio元素')
        ElMessage.warning('播放器容器未找到，请刷新页面重试')
      }
    } else {
      console.error('[CallDetails] audio元素不存在')
    }

  } catch (error) {
    console.error('播放录音失败:', error)
    ElMessage.error('播放音频失败: ' + (error.message || '未知错误'))
    isPlaying.value = false
    isLoading.value = false
    isBuffering.value = false
    currentPlayingId.value = null
    cleanupChunkPlayer()
  }
}

const getCallList = () => {
  loading.value = true
  
  // 构建请求参数
  const params = {
    page: pagination.value.currentPage,
    pageSize: pagination.value.pageSize,
    authId: searchForm.value.projectName,
    strategyId: searchForm.value.strategy,
    phone: searchForm.value.phoneNumber,
    callId: searchForm.value.callId,
    round: searchForm.value.round
  }
  
  // 处理多选标签，转换为逗号分隔的字符串
  if (searchForm.value.tag && Array.isArray(searchForm.value.tag) && searchForm.value.tag.length > 0) {
    params.label = searchForm.value.tag.join(',')
  }
  
  // 添加时间范围
  if (searchForm.value.dateRange && searchForm.value.dateRange.length === 2) {
    params.startTime = searchForm.value.dateRange[0]
    params.endTime = searchForm.value.dateRange[1]
  }
  
  getList(params).then(res => {
    if (res?.data) {
      callList.value = res.data.content || []
      pagination.value.total = +res.data.total || 0
    }
  }).finally(() => {
    loading.value = false
  })
}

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

// 获取策略列表
const initStrategyList = () => {
  const authId = localStorage.getItem('authId')
  if (!authId) return
  
  // 获取所有类型的策略
  getStrategyList({authId}).then(res => {
      if (res?.data) {
        // 合并所有策略
        strategyList.value = [...strategyList.value, ...res.data]
      }
    })
}

// 获取标签列表
const initTagList = () => {
  const authId = localStorage.getItem('authId')
  if (!authId) return
  
  getLabelList({
    authId: authId
  }).then(res => {
    if (res?.data) {
      tagList.value = res.data.map(item => ({
        name: item.name,
        label: item.label,
        value: item.label
      }))
    }
  })
}

// 初始化所有下拉数据
const initDropdownData = () => {
  initProjectList()
  initStrategyList()
  initTagList()
}

// 生命周期
onMounted(() => {
  initDropdownData()
  getCallList()
})

// 组件卸载时清理音频资源
onUnmounted(() => {
  if (audioEl.value) {
    audioEl.value.pause()
  }
  revokeAudioUrl()
  cleanupChunkPlayer()
})
</script>

<style lang="scss" scoped>
.call-details {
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
audio {
  width: 200px;
}
</style>
