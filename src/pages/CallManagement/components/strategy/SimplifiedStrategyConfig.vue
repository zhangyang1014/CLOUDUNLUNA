<template>
  <div class="simplified-strategy-config">
    <div class="table-panel">
        <div class="table-header">
          <el-button
            type="primary"
            @click="handleAddRound"
            v-if="type !== 'view'"
          >
            + 添加轮次
          </el-button>
        </div>
        <div class="table-container">
          <el-table
            :data="sortedNodes"
            border
            style="width: 100%"
            @row-click="handleRowClick"
            :row-class-name="getRowClassName"
          >
            <el-table-column prop="index" label="单轮名称" width="120">
              <template #default="{ row, $index }">
                <div style="display: flex; align-items: center; gap: 5px;">
                  <span>Round {{ $index + 1 }}</span>
                  <el-tooltip
                    v-if="hasRowValidationError(row)"
                    :content="getRowValidationError(row)"
                    placement="top"
                    effect="dark"
                  >
                    <el-icon style="color: #f56c6c; cursor: pointer;">
                      <Warning />
                    </el-icon>
                  </el-tooltip>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="lunaLabel" label="选择标签" width="200">
              <template #default="{ row }">
                <el-select
                  v-model="row.data.lunaLabel"
                  multiple
                  size="small"
                  :disabled="type === 'view' || row.index === 1"
                  @change="handleNodeFieldChange(row, 'lunaLabel', $event)"
                >
                  <el-option
                    v-for="(item, index) in getAvailableLunaLabels"
                    :key="index"
                    :label="item.name"
                    :value="item.label"
                  ></el-option>
                </el-select>
              </template>
            </el-table-column>
            <el-table-column prop="phoneType" label="触达电话" width="200">
              <template #default="{ row }">
                <el-select
                  v-model="row.data.phoneType"
                  size="small"
                  :disabled="type === 'view'"
                  @change="handleNodeFieldChange(row, 'phoneType', $event)"
                >
                  <el-option
                    :label="item.label"
                    :value="item.value"
                    v-for="(item, index) in phoneList"
                    :key="index"
                  ></el-option>
                </el-select>
              </template>
            </el-table-column>
            <el-table-column prop="method" label="触达方式" width="200">
              <template #default="{ row }">
                <el-select
                  v-model="row.data.method"
                  size="small"
                  :disabled="type === 'view'"
                  @change="handleMethodChange(row, $event)"
                >
                  <el-option
                    :label="item.label"
                    :value="item.value"
                    v-for="(item, index) in methodsList"
                    :key="index"
                  ></el-option>
                </el-select>
              </template>
            </el-table-column>
            <el-table-column prop="robotName" label="机器人/短信名称" width="200">
              <template #default="{ row }">
                <el-select
                  v-model="row.data.robotName"
                  filterable
                  size="small"
                  :disabled="type === 'view' || !strategyForm.projectName"
                  @change="handleNodeFieldChange(row, 'robotName', $event)"
                >
                  <el-option
                    :label="item.name"
                    :value="item.id"
                    v-for="(item, index) in robotList"
                    :key="index"
                  ></el-option>
                </el-select>
              </template>
            </el-table-column>
            <el-table-column prop="script" label="话术/文案" width="200">
              <template #default="{ row }">
                <!-- IVR 话术选择 -->
                <el-select
                  v-if="row.data.method === 'ivr'"
                  v-model="row.data.ivrTmplId"
                  filterable
                  size="small"
                  placeholder="请选择"
                  :disabled="type === 'view' || !strategyForm.projectName"
                  @change="handleNodeFieldChange(row, 'ivrTmplId', $event)"
                >
                  <el-option
                    :label="item.name"
                    :value="item.id"
                    v-for="(item, index) in ivrList"
                    :key="index"
                  >
                    <el-tooltip 
                      :content="item.name" 
                      placement="top" 
                      :show-after="0"
                      :hide-after="0"
                    >
                      <span style="display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer;">
                        {{ item.name }}
                      </span>
                    </el-tooltip>
                  </el-option>
                </el-select>
                <!-- WhatsApp 话术选择 -->
                <el-select
                  v-else-if="row.data.method === 'whatapps'"
                  v-model="row.data.waba"
                  filterable
                  size="small"
                  placeholder="请选择"
                  :disabled="type === 'view' || !strategyForm.projectName"
                  value-key="templateName"
                  @change="handleNodeFieldChange(row, 'waba', $event)"
                >
                  <el-option
                    :label="item.templateName"
                    :value="item"
                    v-for="(item, index) in wabaList"
                    :key="index"
                  >
                    <el-tooltip 
                      :content="item.templateName" 
                      placement="top" 
                      :show-after="0"
                      :hide-after="0"
                    >
                      <span style="display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer;">
                        {{ item.templateName }}
                      </span>
                    </el-tooltip>
                  </el-option>
                </el-select>
                <!-- 其他情况显示提示 -->
                <span v-else style="color: #999;">-</span>
              </template>
            </el-table-column>
            <el-table-column prop="timeType" label="时间类型" width="200">
              <template #default="{ row }">
                <el-select
                  v-model="row.data.timeType"
                  size="small"
                  :disabled="type === 'view' || row.index > 1"
                  @change="handleTimeTypeChange(row, $event)"
                >
                  <el-option
                    :label="item.label"
                    :value="item.value"
                    v-for="(item, index) in timeList"
                    :key="index"
                  ></el-option>
                </el-select>
              </template>
            </el-table-column>
            <!-- 固定时间类型：显示开始时间和结束时间 -->
            <el-table-column 
              v-if="strategyForm.timeType === 'fixed'"
              prop="startTime" 
              label="开始时间" 
              width="150"
            >
              <template #default="{ row }">
                <el-time-picker
                  v-model="row.data.startTime"
                  value-format="HH:mm:ss"
                  format="HH:mm"
                  size="small"
                  style="width: 100%"
                  :disabled="type === 'view'"
                  @change="handleTimeChange(row, 'startTime', $event)"
                ></el-time-picker>
              </template>
            </el-table-column>
            <el-table-column 
              v-if="strategyForm.timeType === 'fixed'"
              prop="endTime" 
              label="结束时间" 
              width="150"
            >
              <template #default="{ row }">
                <el-time-picker
                  v-model="row.data.endTime"
                  value-format="HH:mm:ss"
                  format="HH:mm"
                  size="small"
                  style="width: 100%"
                  :disabled="type === 'view'"
                  @change="handleTimeChange(row, 'endTime', $event)"
                ></el-time-picker>
              </template>
            </el-table-column>
            <!-- 间隔时间类型：显示开始时间（下拉选择）- 策略级别，只在第一行显示 -->
            <el-table-column 
              v-if="strategyForm.timeType === 'interval_f'"
              prop="startTimeList" 
              label="开始时间" 
              width="180"
            >
              <template #default="{ row }">
                <el-select
                  v-if="row.index === 1"
                  v-model="strategyForm.startTimeList"
                  size="small"
                  style="width: 100%"
                  :disabled="type === 'view'"
                  @change="handleStrategyFormChange('startTimeList', $event)"
                >
                  <el-option
                    :label="item.label"
                    :value="item.value"
                    v-for="(item, index) in startTimeList"
                    :key="index"
                  ></el-option>
                </el-select>
                <span v-else style="color: #999;">-</span>
              </template>
            </el-table-column>
            <!-- 间隔时间类型：显示间隔时间（分钟数）- 策略级别，只在第一行显示 -->
            <el-table-column 
              v-if="strategyForm.timeType === 'interval_f'"
              prop="startTime" 
              label="间隔时间" 
              width="140"
            >
              <template #default="{ row }">
                <div v-if="row.index === 1" style="display: flex; align-items: center; gap: 5px;">
                  <el-input
                    v-model="strategyForm.startTime"
                    type="number"
                    :precision="0"
                    :step="1"
                    size="small"
                    style="width: 80px"
                    :disabled="type === 'view'"
                    @input="handleStrategyFormNumberInput('startTime', $event)"
                    @blur="handleStrategyFormNumberBlur('startTime')"
                  ></el-input>
                  <span style="font-size: 12px; color: #666;">分钟</span>
                </div>
                <span v-else style="color: #999;">-</span>
              </template>
            </el-table-column>
            <!-- 间隔时间类型：显示有效时段开始时间 - 策略级别，只在第一行显示 -->
            <el-table-column 
              v-if="strategyForm.timeType === 'interval_f'"
              prop="invalidStartTime" 
              label="有效时段开始时间" 
              width="150"
            >
              <template #default="{ row }">
                <el-time-picker
                  v-if="row.index === 1"
                  v-model="strategyForm.invalidStartTime"
                  value-format="HH:mm:ss"
                  format="HH:mm"
                  size="small"
                  style="width: 100%"
                  :disabled="type === 'view'"
                  @change="handleInvalidTimeChange('invalidStartTime', $event)"
                ></el-time-picker>
                <span v-else style="color: #999;">-</span>
              </template>
            </el-table-column>
            <!-- 间隔时间类型：显示有效时段结束时间 - 策略级别，只在第一行显示 -->
            <el-table-column 
              v-if="strategyForm.timeType === 'interval_f'"
              prop="invalidEndTime" 
              label="有效时段结束时间" 
              width="150"
            >
              <template #default="{ row }">
                <el-time-picker
                  v-if="row.index === 1"
                  v-model="strategyForm.invalidEndTime"
                  value-format="HH:mm:ss"
                  format="HH:mm"
                  size="small"
                  style="width: 100%"
                  :disabled="type === 'view'"
                  @change="handleInvalidTimeChange('invalidEndTime', $event)"
                ></el-time-picker>
                <span v-else style="color: #999;">-</span>
              </template>
            </el-table-column>
            <!-- 间隔时间类型：显示延迟呼叫 - 策略级别，只在第一行显示 -->
            <el-table-column 
              v-if="strategyForm.timeType === 'interval_f'"
              prop="invalidDelayCall" 
              label="延迟呼叫" 
              width="120"
            >
              <template #default="{ row }">
                <el-switch
                  v-if="row.index === 1"
                  v-model="strategyForm.invalidDelayCall"
                  :disabled="type === 'view'"
                  @change="handleStrategyFormChange('invalidDelayCall', $event)"
                ></el-switch>
                <span v-else style="color: #999;">-</span>
              </template>
            </el-table-column>
            <el-table-column prop="interval" label="重拨间隔(分钟)" width="140">
              <template #default="{ row }">
                <el-input
                  v-model="row.data.interval"
                  type="number"
                  :precision="0"
                  :step="1"
                  size="small"
                  :disabled="type === 'view'"
                  @input="handleNumberInput(row, 'interval', $event)"
                  @blur="handleNumberBlur(row, 'interval')"
                ></el-input>
              </template>
            </el-table-column>
            <el-table-column prop="maxCount" label="最大重拨数" width="120">
              <template #default="{ row }">
                <el-input
                  v-model="row.data.maxCount"
                  type="number"
                  :precision="0"
                  :step="1"
                  size="small"
                  :disabled="type === 'view'"
                  @input="handleNumberInput(row, 'maxCount', $event)"
                  @blur="handleNumberBlur(row, 'maxCount')"
                ></el-input>
              </template>
            </el-table-column>
            <el-table-column prop="point" label="选择范围" width="200">
              <template #default="{ row, $index }">
                <!-- 第一轮固定显示 ALL，不显示下拉框 -->
                <span v-if="row.index === 1" style="color: #666;">All the numbers</span>
                <!-- 其他轮次显示下拉框（只能选前面的轮次，不能再选 ALL） -->
                <el-select
                  v-else
                  :model-value="getPointValue(row)"
                  size="small"
                  multiple
                  :disabled="type === 'view'"
                  placeholder="请选择"
                  @change="handlePointChange(row, $event)"
                  style="width: 100%"
                  collapse-tags
                  collapse-tags-tooltip
                  :max-collapse-tags="3"
                >
                  <!-- 显示所有前面的轮次（index < currentRow.index），用于选择 -->
                  <el-option
                    v-for="node in getAvailableRoundsForPoint(row, $index)"
                    :key="node.id || node.index"
                    :label="`Round ${node.index}`"
                    :value="node.identity"
                  ></el-option>
                </el-select>
              </template>
            </el-table-column>
            <el-table-column prop="sameNumberNotSimultaneous" label="号码打散" width="200">
              <template #default="{ row }">
                <el-select
                  v-model="row.data.sameNumberNotSimultaneous"
                  size="small"
                  :disabled="type === 'view' || row.index > 1"
                  @change="handleNodeFieldChange(row, 'sameNumberNotSimultaneous', $event)"
                >
                  <el-option label="是" :value="true"></el-option>
                  <el-option label="否" :value="false"></el-option>
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="操作" v-if="type !== 'view'" fixed="right">
              <template #default="{ row }">
                <el-button
                  type="danger"
                  size="small"
                  icon="Delete"
                  :disabled="type === 'view' || row.index === 1"
                  @click.stop="handleDeleteRound(row)"
                >
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </div>
</template>

<script>
export default {
  name: 'SimplifiedStrategyConfig',
  props: {
    nodes: {
      type: Array,
      required: true
    },
    strategyForm: {
      type: Object,
      required: true
    },
    type: {
      type: String,
      default: 'add'
    },
    labelList: {
      type: Array,
      default: () => []
    },
    paramsList: {
      type: Array,
      default: () => []
    },
    robotList: {
      type: Array,
      default: () => []
    },
    ivrList: {
      type: Array,
      default: () => []
    },
    wabaList: {
      type: Array,
      default: () => []
    },
    phoneList: {
      type: Array,
      default: () => []
    },
    nodeValidationErrors: {
      type: Object,
      default: () => ({})
    },
    methodsList: {
      type: Array,
      default: () => []
    },
    timeList: {
      type: Array,
      default: () => []
    },
    startTimeList: {
      type: Array,
      default: () => []
    },
    currentRound: {
      type: Number,
      default: 1
    },
    selectedNodeId: {
      type: Number,
      default: null
    },
    customConnections: {
      type: Array,
      default: () => []
    },
  },
  emits: [
    'node-select',
    'node-update',
    'add-round',
    'delete-round',
    'point-change',
    'view-complex',
    'set-params',
    'strategy-form-change'
  ],
  computed: {
    sortedNodes() {
      // 按照原始顺序显示所有节点，不去重，不排序
      // 保持 nodes 数组的原始顺序（添加顺序）
      return this.nodes || [];
    },
    getAvailableLunaLabels() {
      return this.labelList;
    }
  },
  methods: {
    handleRowClick(row) {
      this.$emit('node-select', row);
    },
    handleNodeFieldChange(row, field, value) {
      if (!row.data) {
        row.data = {};
      }
      row.data[field] = value;
      this.$emit('node-update', { node: row, field, value });
    },
    // 处理时间类型切换，延迟触发更新以避免组件卸载错误
    handleTimeTypeChange(row, value) {
      // 使用 nextTick 确保在 DOM 更新前处理，避免时间选择器组件卸载时的空引用错误
      this.$nextTick(() => {
        this.handleNodeFieldChange(row, 'timeType', value);
      });
    },
    handleTimeChange(row, field, value) {
      if (!row.data) {
        row.data = {};
      }
      
      // 格式化时间，确保秒数为 00（与复杂版一致）
      const formatTimeWithZeroSeconds = (val) => {
        if (!val) return val;
        // 如果已经是 HH:mm:00 格式，直接返回
        if (typeof val === 'string' && /^\d{2}:\d{2}:00$/.test(val)) {
          return val;
        }
        // 如果是 HH:mm:ss 格式，替换秒数为 00
        if (typeof val === 'string' && /^\d{2}:\d{2}:\d{2}$/.test(val)) {
          return val.replace(/:\d{2}$/, ':00');
        }
        // 如果是 HH:mm 格式，添加 :00
        if (typeof val === 'string' && /^\d{2}:\d{2}$/.test(val)) {
          return val + ':00';
        }
        return val;
      };
      
      const formattedValue = formatTimeWithZeroSeconds(value);
      row.data[field] = formattedValue;
      
      // 校验开始时间不能大于结束时间（固定时间类型）
      if (field === 'startTime' && row.data.endTime) {
        if (formattedValue && row.data.endTime && formattedValue > row.data.endTime) {
          this.$message.error('开始时间不能大于结束时间');
          row.data.startTime = '';
          return;
        }
      } else if (field === 'endTime' && row.data.startTime) {
        if (formattedValue && row.data.startTime && row.data.startTime > formattedValue) {
          this.$message.error('结束时间不能小于开始时间');
          row.data.endTime = '';
          return;
        }
      }
      
      // 校验有效时段开始时间不能大于结束时间（间隔时间类型）
      if (field === 'invalidStartTime' && row.data.invalidEndTime) {
        if (formattedValue && row.data.invalidEndTime && formattedValue > row.data.invalidEndTime) {
          this.$message.error('有效时段开始时间不能大于结束时间');
          row.data.invalidStartTime = '';
          return;
        }
      } else if (field === 'invalidEndTime' && row.data.invalidStartTime) {
        if (formattedValue && row.data.invalidStartTime && row.data.invalidStartTime > formattedValue) {
          this.$message.error('有效时段结束时间不能小于开始时间');
          row.data.invalidEndTime = '';
          return;
        }
      }
      
      this.$emit('node-update', { node: row, field, value: formattedValue });
    },
    handleMethodChange(row, value) {
      if (!row.data) {
        row.data = {};
      }
      const oldMethod = row.data.method;
      row.data.method = value;
      
      // 当触达方式改变时，清空相关的话术字段
      if (oldMethod !== value) {
        if (oldMethod === 'ivr') {
          row.data.ivrTmplId = '';
        } else if (oldMethod === 'whatapps') {
          row.data.waba = null;
        }
        // 清空新方式不需要的字段
        if (value !== 'ivr') {
          row.data.ivrTmplId = '';
        }
        if (value !== 'whatapps') {
          row.data.waba = null;
        }
      }
      
      this.$emit('node-update', { node: row, field: 'method', value });
    },
    handleAddRound() {
      this.$emit('add-round');
    },
    handleDeleteRound(row) {
      this.$emit('delete-round', row);
    },
    getPointValue(row) {
      // 第一轮固定为 'ALL'，不显示下拉框
      if (row.index === 1) {
        return [];
      }
      
      // 将 point 字段转换为数组格式，用于下拉框的显示
      if (!row.point || row.point === 'ALL') {
        // Round 2+ 如果 point 是 'ALL'，应该指向父节点（前一个轮次）
        const parentNode = this.nodes.find(n => n.index === row.index - 1);
        if (parentNode) {
          return [parentNode.identity];
        }
        return [];
      }
      
      // 解析 point 字段（可能是逗号分隔的 identity 字符串）
      const pointParts = row.point.split(',').filter(p => p && p.trim() && p !== 'ALL');
      
      if (pointParts.length === 0) {
        // 如果没有有效的选择，指向父节点（前一个轮次）
        const parentNode = this.nodes.find(n => n.index === row.index - 1);
        if (parentNode) {
          return [parentNode.identity];
        }
        return [];
      }
      
      // 获取所有可选的轮次（前面的轮次：index < currentRow.index）
      const availableRounds = this.getAvailableRoundsForPoint(row);
      const availableIdentities = availableRounds.map(n => n.identity);
      
      // 只返回在可选列表中的 identity（这样可以确保 el-select 能找到对应的 label）
      // 注意：在简化版中，point 字段应该只包含通过下拉框选择的轮次，不包含父节点
      const validParts = pointParts.filter(p => availableIdentities.includes(p));
      
      // 如果过滤后没有有效选择，指向父节点（前一个轮次）
      if (validParts.length === 0) {
        const parentNode = this.nodes.find(n => n.index === row.index - 1);
        if (parentNode) {
          return [parentNode.identity];
        }
      }
      
      return validParts;
    },
    getAvailableRoundsForPoint(currentRow, tableIndex) {
      // 返回所有可选的轮次（排除自身）
      // 只能选择前面的轮次（index < currentRow.index）
      // 注意：包含 Round 1（index === 1），因为 Round 2 可以选择 Round 1
      
      if (!currentRow || !this.sortedNodes || this.sortedNodes.length === 0) {
        return [];
      }
      
      // 使用表格索引（tableIndex）作为当前行的位置，确保正确
      // tableIndex 从 0 开始，所以第三行是 2，第二行是 1，第一行是 0
      // 如果 tableIndex 未传递，尝试从 sortedNodes 中找到当前行的位置
      let currentTableIndex = tableIndex;
      if (currentTableIndex === undefined || currentTableIndex === null) {
        // 如果 tableIndex 未传递，从 sortedNodes 中查找当前行的位置
        const rowIndexInArray = this.sortedNodes.findIndex(n => n.id === currentRow.id);
        if (rowIndexInArray >= 0) {
          currentTableIndex = rowIndexInArray;
        } else {
          // 如果找不到，使用 currentRow.index - 1（因为 index 从 1 开始）
          currentTableIndex = currentRow.index ? currentRow.index - 1 : 0;
        }
      }
      
      console.log('getAvailableRoundsForPoint 调试:', {
        currentRowId: currentRow.id,
        currentRowIndex: currentRow.index,
        tableIndex参数: tableIndex,
        currentTableIndex计算后: currentTableIndex,
        sortedNodes长度: this.sortedNodes.length,
        sortedNodes详情: this.sortedNodes.map((n, i) => ({ 
          表格位置: i, 
          id: n.id, 
          index: n.index, 
          identity: n.identity 
        }))
      });
      
      if (currentTableIndex <= 0) {
        return [];
      }
      
      // 直接使用 sortedNodes（表格数据源），按表格顺序获取前面的所有行
      // 关键：只过滤表格索引，不依赖节点的 index 字段
      // 使用 slice 获取前面的所有行，然后为每个节点设置正确的 index（基于表格位置）
      const availableNodes = this.sortedNodes
        .slice(0, currentTableIndex) // 直接使用 slice 获取前面的所有行
        .map((node, arrayIndex) => {
          // 确保节点有效
          if (!node || !node.id || !node.identity) {
            return null;
          }
          
          // 为每个节点设置正确的 index（基于在 sortedNodes 中的位置，从1开始）
          // arrayIndex 是在 slice 后的数组中的索引，就是原始索引（因为 slice(0, n) 保持原顺序）
          const displayIndex = arrayIndex + 1; // 显示用的 index（从1开始，Round 1, 2, 3...）
          
          // 返回节点，强制使用计算出的 index（确保每个节点都有唯一且正确的 index）
          return {
            ...node,
            index: displayIndex // 强制使用基于表格位置的 index，确保唯一性
          };
        })
        .filter(node => node !== null); // 过滤掉无效节点
      
      console.log('过滤后的 availableNodes:', availableNodes.map((n, i) => ({
        在数组中的位置: i,
        id: n.id,
        index: n.index,
        identity: n.identity
      })));
      
      // 不去重，直接返回所有节点（因为每个节点在表格中的位置是唯一的）
      // 按 index 排序确保顺序正确
      const result = availableNodes.sort((a, b) => {
        const indexA = a.index || 0;
        const indexB = b.index || 0;
        return indexA - indexB;
      });
      
      console.log('最终返回的 result:', result.map(n => ({
        id: n.id,
        index: n.index,
        identity: n.identity,
        label: `Round ${n.index}`
      })));
      
      return result;
    },
    handlePointChange(row, value) {
      // 处理选择范围的变化
      if (!row.data) {
        row.data = {};
      }
      
      // Round 2+ 不能选择 'ALL'，如果包含 'ALL' 则过滤掉
      const filteredValue = Array.isArray(value) ? value.filter(v => v !== 'ALL') : [];
      
      if (filteredValue.length > 0) {
        // 多个选择，用逗号连接
        row.point = filteredValue.join(',');
        if (row.data) {
          row.data.point = row.point;
        }
      } else {
        // 如果没有选择，指向父节点（前一个轮次），而不是 'ALL'
        const parentNode = this.nodes.find(n => n.index === row.index - 1);
        if (parentNode) {
          row.point = parentNode.identity;
          if (row.data) {
            row.data.point = parentNode.identity;
          }
        } else {
          // 如果找不到父节点，保持原值或设置为第一轮的 identity
          const firstRoundNode = this.nodes.find(n => n.index === 1);
          if (firstRoundNode) {
            row.point = firstRoundNode.identity;
            if (row.data) {
              row.data.point = firstRoundNode.identity;
            }
          }
        }
      }
      
      // 同步更新 customConnections
      this.$emit('point-change', { node: row, point: row.point });
    },
    handleViewComplex() {
      this.$emit('view-complex');
    },
    // 处理策略级别表单字段变化
    handleStrategyFormChange(field, value) {
      this.$emit('strategy-form-change', { field, value });
    },
    // 处理策略级别时间字段变化（带校验）
    handleStrategyFormTimeChange(field, value) {
      // 格式化时间，确保秒数为 00（与复杂版一致）
      const formatTimeWithZeroSeconds = (val) => {
        if (!val) return val;
        // 如果已经是 HH:mm:00 格式，直接返回
        if (typeof val === 'string' && /^\d{2}:\d{2}:00$/.test(val)) {
          return val;
        }
        // 如果是 HH:mm:ss 格式，替换秒数为 00
        if (typeof val === 'string' && /^\d{2}:\d{2}:\d{2}$/.test(val)) {
          return val.replace(/:\d{2}$/, ':00');
        }
        // 如果是 HH:mm 格式，添加 :00
        if (typeof val === 'string' && /^\d{2}:\d{2}$/.test(val)) {
          return val + ':00';
        }
        return val;
      };
      
      const formattedValue = formatTimeWithZeroSeconds(value);
      
      // 校验有效时段开始时间不能大于结束时间
      if (field === 'invalidStartTime' && this.strategyForm.invalidEndTime) {
        if (formattedValue && this.strategyForm.invalidEndTime && formattedValue > this.strategyForm.invalidEndTime) {
          this.$message.error('有效时段开始时间不能大于结束时间');
          return;
        }
      } else if (field === 'invalidEndTime' && this.strategyForm.invalidStartTime) {
        if (formattedValue && this.strategyForm.invalidStartTime && this.strategyForm.invalidStartTime > formattedValue) {
          this.$message.error('有效时段结束时间不能小于开始时间');
          return;
        }
      }
      this.$emit('strategy-form-change', { field, value: formattedValue });
    },
    // 处理数字输入（节点级别）- 参考复杂版的 validatePositiveNumber
    handleNumberInput(row, field, value) {
      if (!row.data) {
        row.data = {};
      }
      const str = String(value ?? '');
      // 允许清空
      if (str === '') {
        row.data[field] = '';
        return;
      }
      // 过滤非数字字符
      const clean = str.replace(/[^0-9]/g, '');
      if (clean === '') {
        row.data[field] = '';
        return;
      }
      // 即时保持为整数，但不强制最小值
      row.data[field] = parseInt(clean, 10);
      this.$emit('node-update', { node: row, field, value: row.data[field] });
    },
    // 处理数字失焦（节点级别）- 参考复杂版的 enforcePositiveNumber
    handleNumberBlur(row, field) {
      if (!row.data) {
        row.data = {};
      }
      const raw = row.data[field];
      if (raw === '' || raw === undefined || raw === null) {
        row.data[field] = null;
      } else {
        const num = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
        if (isNaN(num) || num <= 0) {
          row.data[field] = 1;
        } else {
          row.data[field] = num;
        }
      }
      this.$emit('node-update', { node: row, field, value: row.data[field] });
    },
    // 处理数字输入（策略级别）- 参考复杂版的 validatePositiveNumber
    handleStrategyFormNumberInput(field, value) {
      const str = String(value ?? '');
      // 允许清空
      if (str === '') {
        this.strategyForm[field] = '';
        return;
      }
      // 过滤非数字字符
      const clean = str.replace(/[^0-9]/g, '');
      if (clean === '') {
        this.strategyForm[field] = '';
        return;
      }
      // 即时保持为整数，但不强制最小值
      this.strategyForm[field] = parseInt(clean, 10);
      this.$emit('strategy-form-change', { field, value: this.strategyForm[field] });
    },
    // 处理数字失焦（策略级别）- 参考复杂版的 enforcePositiveNumber
    handleStrategyFormNumberBlur(field) {
      const raw = this.strategyForm[field];
      if (raw === '' || raw === undefined || raw === null) {
        this.strategyForm[field] = null;
      } else {
        const num = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
        if (isNaN(num) || num <= 0) {
          this.strategyForm[field] = 1;
        } else {
          this.strategyForm[field] = num;
        }
      }
      this.$emit('strategy-form-change', { field, value: this.strategyForm[field] });
    },
    // 获取表格行的类名，用于添加红色边框
    getRowClassName({ row, rowIndex }) {
      // 检查该节点是否有校验错误
      if (this.hasRowValidationError(row)) {
        return 'row-validation-error';
      }
      return '';
    },
    // 检查行是否有校验错误
    hasRowValidationError(row) {
      if (this.nodeValidationErrors && this.nodeValidationErrors[row.id]) {
        const error = this.nodeValidationErrors[row.id];
        return error && error.hasError;
      }
      return false;
    },
    // 获取行的校验错误信息
    getRowValidationError(row) {
      if (this.nodeValidationErrors && this.nodeValidationErrors[row.id]) {
        const error = this.nodeValidationErrors[row.id];
        return error && error.message ? error.message : '存在校验错误';
      }
      return '';
    },
    // 处理间隔时间的有效时段时间变化（不格式化秒数，保持原样）
    handleInvalidTimeChange(field, value) {
      // 间隔时间的有效时段时间不格式化秒数，保持原样
      // 校验有效时段开始时间不能大于结束时间
      if (field === 'invalidStartTime' && this.strategyForm.invalidEndTime) {
        if (value && this.strategyForm.invalidEndTime && value > this.strategyForm.invalidEndTime) {
          this.$message.error('有效时段开始时间不能大于结束时间');
          return;
        }
      } else if (field === 'invalidEndTime' && this.strategyForm.invalidStartTime) {
        if (value && this.strategyForm.invalidStartTime && this.strategyForm.invalidStartTime > value) {
          this.$message.error('有效时段结束时间不能小于开始时间');
          return;
        }
      }
      this.$emit('strategy-form-change', { field, value });
    }
  }
};
</script>

<style lang="scss" scoped>
.simplified-strategy-config {
  display: flex;
  flex-direction: column;
  height: 100%;
  
  // 表格行校验错误样式（更美观的提示）
  :deep(.row-validation-error) {
    background-color: #fef0f0 !important;
    position: relative;
    
    td {
      border-left: 3px solid #f56c6c !important;
      border-right: 1px solid #ebeef5;
      border-top: 1px solid #ebeef5;
      border-bottom: 1px solid #ebeef5;
      
      &:first-child {
        border-left: 3px solid #f56c6c !important;
        padding-left: 8px;
      }
    }
    
    &:hover {
      background-color: #fde2e2 !important;
    }
  }

  .config-header {
    padding: 10px;
    border-bottom: 1px solid #e8e8e8;
    background: #fff;
  }

  .table-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: #fff;

    .table-header {
      padding: 10px;
      border-bottom: 1px solid #e8e8e8;
    }

    .table-container {
      flex: 1;
      overflow: auto;
      padding: 10px;

      .connection-cell {
        display: flex;
        gap: 5px;
        align-items: center;
      }
    }
  }
}
::v-deep .el-select {
  width: 100%;
}
</style>

